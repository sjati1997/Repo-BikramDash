<?php
/*
 * Contact form endpoint. assets/js/contact-form.js posts the form here.
 *
 * Validates the submission again on the server, drops obvious bots,
 * rate-limits each visitor, and emails the enquiry through Resend with
 * Reply-To set to the visitor. Settings: config/mail.php (.env).
 *
 * Responses (JSON):
 *   200 {success: true}
 *   422 {success: false, message, errors: {field: message}}
 *   403 / 405 / 429 / 502 / 503 {success: false, message}
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

const NOT_ACCEPTING = "Our contact form isn't accepting messages yet. Please try again later.";
const SEND_FAILED = "Sorry, your message couldn't be sent right now. Please try again in a few minutes.";

/* ---------- Request checks ---------- */

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST');
    respond(405, ['success' => false, 'message' => 'Method not allowed.']);
}

// Browsers send Origin with a fetch POST; only accept this site's own pages.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = strtolower((string) parse_url($origin, PHP_URL_HOST));
    $serverHost = strtolower((string) preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
    if ($originHost === '' || $originHost !== $serverHost) {
        respond(403, ['success' => false, 'message' => 'Forbidden.']);
    }
}

$config = require __DIR__ . '/../config/mail.php';

/* ---------- Read and clean fields ---------- */

// Single-line fields: no control characters at all (no header tricks).
$line = static function (string $key, int $max): string {
    $value = (string) ($_POST[$key] ?? '');
    $value = preg_replace('/\p{C}+/u', ' ', $value) ?? '';
    return mb_substr(trim(preg_replace('/\s+/u', ' ', $value) ?? ''), 0, $max + 1);
};

// Message: keep line breaks, drop other control characters.
$message = (string) ($_POST['message'] ?? '');
$message = str_replace(["\r\n", "\r"], "\n", $message);
$message = trim(preg_replace('/[^\P{C}\n\t]+/u', '', $message) ?? '');

$name = $line('name', 100);
$email = $line('email', 254);
$phone = $line('phone', 30);
$topic = $line('topic', 100);

/* ---------- Bots: accept silently, send nothing ---------- */

$honeypot = trim((string) ($_POST['company_website'] ?? ''));
$elapsed = (int) ($_POST['elapsed_seconds'] ?? 0);
if ($honeypot !== '' || $elapsed < 3) {
    respond(200, ['success' => true]);
}

/* ---------- Validation (mirrors the browser rules) ---------- */

$errors = [];
if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
    $errors['name'] = 'Please enter your name.';
}
if ($email === '' || mb_strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    $errors['email'] = 'Please enter a valid email address.';
}
if ($phone !== '' && !preg_match('/^[+()\d\s-]{7,20}$/', $phone)) {
    $errors['phone'] = 'Please enter a valid phone number, or leave it empty.';
}
if ($topic === '' || mb_strlen($topic) > 100) {
    $errors['topic'] = 'Please choose what we can help you with.';
}
if (mb_strlen($message) < 10) {
    $errors['message'] = 'Please write a short message (at least 10 characters).';
} elseif (mb_strlen($message) > 5000) {
    $errors['message'] = 'Please keep your message under 5,000 characters.';
}

if ($errors) {
    respond(422, ['success' => false, 'message' => 'Please check the highlighted fields and try again.', 'errors' => $errors]);
}

/* ---------- Configuration ---------- */

$recipients = array_values(array_filter(
    array_map('trim', explode(',', $config['admin_email'])),
    static fn ($a) => filter_var($a, FILTER_VALIDATE_EMAIL) !== false
));

if ($config['resend_api_key'] === '' || !$recipients || filter_var($config['contact_from_email'], FILTER_VALIDATE_EMAIL) === false) {
    error_log('[contact] Mail is not configured: set RESEND_API_KEY, ADMIN_EMAIL and CONTACT_FROM_EMAIL.');
    respond(503, ['success' => false, 'message' => NOT_ACCEPTING]);
}

/* ---------- Rate limit: per visitor IP, stored in the temp folder ---------- */

$dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'metaxur-contact';
if (!is_dir($dir)) {
    @mkdir($dir, 0700, true);
}
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = $dir . DIRECTORY_SEPARATOR . hash('sha256', $ip . '|' . $config['resend_api_key']) . '.json';
$handle = @fopen($bucket, 'c+');
if ($handle !== false && flock($handle, LOCK_EX)) {
    $now = time();
    $stamps = json_decode(stream_get_contents($handle) ?: '[]', true);
    $stamps = array_values(array_filter(
        is_array($stamps) ? $stamps : [],
        static fn ($t) => is_int($t) && $t > $now - $config['rate_limit_window']
    ));
    if (count($stamps) >= $config['rate_limit_max']) {
        flock($handle, LOCK_UN);
        fclose($handle);
        header('Retry-After: ' . $config['rate_limit_window']);
        respond(429, ['success' => false, 'message' => "You've sent several messages in a short time. Please wait a few minutes and try again."]);
    }
    $stamps[] = $now;
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($stamps));
    flock($handle, LOCK_UN);
    fclose($handle);
}

/* ---------- Compose ---------- */

$subject = "New enquiry: {$topic} — {$name}";
$siteHost = (string) (parse_url($config['site_url'], PHP_URL_HOST) ?: $config['site_url']);

$text = implode("\n", [
    "New message from the contact form on {$siteHost}.",
    '',
    "Name:  {$name}",
    "Email: {$email}",
    'Phone: ' . ($phone !== '' ? $phone : '—'),
    "Topic: {$topic}",
    '',
    'Message:',
    $message,
    '',
    '—',
    'Reply to this email to answer ' . $name . ' directly.',
]);

$h = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$row = static fn (string $label, string $value): string =>
    '<tr><td style="padding:6px 16px 6px 0;color:#5f554e;font-size:13px;text-transform:uppercase;letter-spacing:.08em;vertical-align:top">'
    . $label . '</td><td style="padding:6px 0;font-size:15px;color:#1f1610">' . $value . '</td></tr>';

$html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#1f1610">'
    . '<div style="height:4px;background:linear-gradient(90deg,#fe7620 50%,#b5460b 50%,#b5460b 83%,#ffb27a 83%)"></div>'
    . '<h1 style="font-size:20px;margin:24px 0 4px">New enquiry from ' . $h($name) . '</h1>'
    . '<p style="margin:0 0 20px;color:#5f554e;font-size:14px">Sent from the contact form on ' . $h($siteHost) . '.</p>'
    . '<table style="border-collapse:collapse;margin-bottom:20px">'
    . $row('Name', $h($name))
    . $row('Email', '<a href="mailto:' . $h($email) . '" style="color:#b5460b">' . $h($email) . '</a>')
    . $row('Phone', $phone !== '' ? $h($phone) : '—')
    . $row('Topic', $h($topic))
    . '</table>'
    . '<div style="padding:16px 20px;background:#f6f2ef;border-left:3px solid #b5460b;font-size:15px;line-height:1.6">'
    . nl2br($h($message)) . '</div>'
    . '<p style="margin-top:20px;color:#5f554e;font-size:13px">Reply to this email to answer ' . $h($name) . ' directly.</p>'
    . '</div>';

/* ---------- Send through Resend ---------- */

$payload = json_encode([
    'from' => sprintf('%s <%s>', $config['contact_from_name'], $config['contact_from_email']),
    'to' => $recipients,
    'reply_to' => $email,
    'subject' => $subject,
    'text' => $text,
    'html' => $html,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

$curl = curl_init($config['resend_api_url']);
curl_setopt_array($curl, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $config['resend_api_key'],
        'Content-Type: application/json',
        'Accept: application/json',
    ],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 15,
]);
$responseBody = curl_exec($curl);
$status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
$curlError = curl_error($curl);
unset($curl);

if ($responseBody === false || $status < 200 || $status >= 300) {
    // Log the provider's reply (never the visitor's message) for debugging.
    error_log(sprintf('[contact] Resend send failed: HTTP %d %s %s', $status, $curlError, substr((string) $responseBody, 0, 300)));
    respond(502, ['success' => false, 'message' => SEND_FAILED]);
}

respond(200, ['success' => true]);
