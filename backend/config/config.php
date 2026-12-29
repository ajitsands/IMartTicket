<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Kolkata');

// Database configuration
define('DB_HOST', getenv('IMART_DB_HOST') ?: 'localhost');
define('DB_PORT', (int)(getenv('IMART_DB_PORT') ?: 3306));
define('DB_NAME', getenv('IMART_DB_NAME') ?: 'imart_flight_charges');
define('DB_USER', getenv('IMART_DB_USER') ?: 'root');
define('DB_PASS', getenv('IMART_DB_PASS') ?: 'S@nds1@b');

// Auth token secret (override via environment variable in production)
define('AUTH_SECRET', getenv('IMART_AUTH_SECRET') ?: 'imart_flight_pricing_secret_key_2026_change_me');
define('TOKEN_TTL_SECONDS', 60 * 60 * 24 * 7); // 7 days

// Uploads directory
define('UPLOAD_DIR', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'vendors');
define('MAX_UPLOAD_BYTES', 2 * 1024 * 1024); // 2 MB

// CORS headers
function apply_cors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    header('Access-Control-Allow-Origin: ' . ($origin !== '' ? $origin : '*'));
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}
