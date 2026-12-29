<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';
require_once dirname(__DIR__, 2) . '/helpers/auth.php';

apply_cors();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_error('Method not allowed.', 405);
}

$body = read_json_body();
$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');

if ($email === '' || $password === '') {
    json_error('Email and password are required.', 422);
}

try {
    $pdo = get_db();
$stmt = $pdo->prepare('
        SELECT id, name, email, password_hash
        FROM admins
        WHERE LOWER(email) = ? OR LOWER(email) = ?
        LIMIT 1
    ');
    $stmt->execute([$email, $email . '@imart.com']);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        json_error('Invalid email or password.', 401);
    }

    $token = issue_admin_token($admin);

    json_success([
        'token' => $token,
        'admin' => [
            'id' => (int)$admin['id'],
            'name' => $admin['name'],
            'email' => $admin['email'],
        ],
    ], 'Signed in successfully.');
} catch (Throwable $e) {
    json_error('Unable to sign in right now.', 500);
}
