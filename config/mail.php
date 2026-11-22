<?php
/*
 * Mail settings for api/contact.php.
 *
 * Values come from environment variables. If a .env file exists in the
 * project root, it is read first (variables already set by the host win).
 * Never commit .env — it holds the API key. See .env.example.
 */

(static function (): void {
    $file = dirname(__DIR__) . '/.env';
    if (!is_readable($file)) {
        return;
    }
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = array_map('trim', explode('=', $line, 2));
        $value = trim($value, "\"'");
        if ($key !== '' && getenv($key) === false) {
            putenv("$key=$value");
        }
    }
})();

$env = static function (string $key, string $default = ''): string {
    $value = getenv($key);
    return ($value === false || $value === '') ? $default : $value;
};

return [
    // Resend (https://resend.com) API key, starting "re_".
    'resend_api_key' => $env('RESEND_API_KEY'),
    'resend_api_url' => $env('RESEND_API_URL', 'https://api.resend.com/emails'),

    // Where enquiries are delivered. Several addresses: separate with commas.
    'admin_email' => $env('ADMIN_EMAIL'),

    // Sender. Must be on a domain verified in Resend, e.g. noreply@metaxur.info.
    'contact_from_email' => $env('CONTACT_FROM_EMAIL'),
    'contact_from_name' => $env('CONTACT_FROM_NAME', 'Metaxur website'),

    'site_url' => $env('SITE_URL', 'https://metaxur.info'),

    // Abuse limits: at most this many messages per visitor per window.
    'rate_limit_max' => (int) $env('CONTACT_RATE_LIMIT', '5'),
    'rate_limit_window' => 600,
];
