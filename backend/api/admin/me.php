<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';
require_once dirname(__DIR__, 2) . '/helpers/auth.php';

apply_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_error('Method not allowed.', 405);
}

$admin = require_admin();
json_success([
    'admin' => [
        'id' => (int)$admin['id'],
        'name' => $admin['name'],
        'email' => $admin['email'],
    ],
]);
