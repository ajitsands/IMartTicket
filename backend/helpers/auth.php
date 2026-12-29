<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config/config.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/response.php';

function base64url_encode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode(string $data): string|false
{
    $remainder = strlen($data) % 4;
    if ($remainder !== 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'), true);
}

function issue_admin_token(array $admin): string
{
    $payload = [
        'sub' => (int)$admin['id'],
        'email' => $admin['email'],
        'name' => $admin['name'],
        'iat' => time(),
        'exp' => time() + TOKEN_TTL_SECONDS,
    ];
    $encoded = base64url_encode(json_encode($payload, JSON_UNESCAPED_UNICODE));
    $signature = base64url_encode(hash_hmac('sha256', $encoded, AUTH_SECRET, true));
    return $encoded . '.' . $signature;
}

function get_bearer_token(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower($k) === 'authorization') {
                $header = $v;
                break;
            }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', trim($header), $matches)) {
        return trim($matches[1]);
    }
    return null;
}

function require_admin(): array
{
    $token = get_bearer_token();
    if (!$token) {
        json_error('Authentication required.', 401);
    }

    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        json_error('Invalid token format.', 401);
    }

    [$encoded, $signature] = $parts;
    $expected = base64url_encode(hash_hmac('sha256', $encoded, AUTH_SECRET, true));
    if (!hash_equals($expected, $signature)) {
        json_error('Invalid or tampered token.', 401);
    }

    $decodedRaw = base64url_decode($encoded);
    $payload = $decodedRaw ? json_decode($decodedRaw, true) : null;
    if (!is_array($payload) || empty($payload['sub']) || empty($payload['exp'])) {
        json_error('Invalid token payload.', 401);
    }

    if ((int)$payload['exp'] < time()) {
        json_error('Session expired. Please sign in again.', 401);
    }

    $pdo = get_db();
    $stmt = $pdo->prepare('SELECT id, name, email FROM admins WHERE id = ? LIMIT 1');
    $stmt->execute([(int)$payload['sub']]);
    $admin = $stmt->fetch();

    if (!$admin) {
        json_error('Admin account not found.', 401);
    }

    return $admin;
}
