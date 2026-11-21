<?php
/*
 * Contact form endpoint (assets/js/contact-form.js posts here).
 *
 * Mail delivery is not set up yet, so every message is answered with
 * 503 and a friendly message, and the form keeps what the visitor typed.
 * TODO(owner): deliver the message (e.g. via config/mail.php settings)
 * and return {"success": true} with status 200.
 */
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

http_response_code(503);
echo json_encode([
    'success' => false,
    'message' => "Our contact form isn't accepting messages yet. Please try again later.",
]);
