<?php
declare(strict_types=1);

require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/helpers/response.php';

apply_cors();

json_success([
    'service' => 'IMart Flight Pricing API',
    'status' => 'running',
    'server_date' => date('Y-m-d'),
    'server_time' => date('H:i:s'),
    'timezone' => date_default_timezone_get(),
], 'API is healthy');
