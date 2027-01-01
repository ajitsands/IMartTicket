<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';
require_once dirname(__DIR__, 2) . '/helpers/auth.php';

apply_cors();
require_admin();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = get_db();

function ensure_settings_table(PDO $pdo): void
{
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `settings` (
          `setting_key` VARCHAR(100) NOT NULL PRIMARY KEY,
          `setting_value` TEXT DEFAULT NULL,
          `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");
}

function clean_digits(string $raw): string
{
    return preg_replace('/\D+/', '', $raw) ?? '';
}

function default_site_settings(): array
{
    return [
        'whatsapp_booking_number' => '918590260420',
        'emergency_support_phone' => '+919895491290',
        'fare_update_mon_sat' => '10 AM - 8 PM',
        'fare_update_sun' => '10 AM - 5 PM',
        'company_name' => 'I MART TOURS & TRAVELS',
        'company_address' => 'Parappanangadi Road, Near Citypark Hotel, Ground floor, Kunnummal Complex, Chemmad, Malappuram Dt 676306',
        'company_email' => 'imart.travels@gmail.com',
        'instagram_url' => 'https://www.instagram.com/imart.travels?fqnt=ejI3aTZneGU4MGY0',
        'facebook_url' => 'https://www.facebook.com/share/1FVTcjzFBz/',
    ];
}

function load_all_settings(PDO $pdo): array
{
    $defaults = default_site_settings();
    $rows = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
    foreach ($rows as $r) {
        $key = (string)$r['setting_key'];
        if (array_key_exists($key, $defaults) && $r['setting_value'] !== null && trim((string)$r['setting_value']) !== '') {
            $defaults[$key] = trim((string)$r['setting_value']);
        }
    }
    $defaults['whatsapp_booking_number'] = clean_digits($defaults['whatsapp_booking_number']) ?: '918590260420';
    return $defaults;
}

try {
    ensure_settings_table($pdo);

    if ($method === 'GET') {
        json_success(load_all_settings($pdo));
    }

    if ($method === 'PUT' || $method === 'PATCH' || $method === 'POST') {
        $data = read_json_body();
        $defaults = default_site_settings();
        $current = load_all_settings($pdo);

        $toSave = [];
        foreach (array_keys($defaults) as $key) {
            if (!array_key_exists($key, $data)) {
                continue;
            }
            $val = trim((string)$data[$key]);
            if ($key === 'whatsapp_booking_number') {
                $val = clean_digits($val);
                if ($val === '' || strlen($val) < 8 || strlen($val) > 15) {
                    json_error('Please enter a valid Booking WhatsApp number with country code (e.g. 918590260420).', 422);
                }
            }
            $toSave[$key] = $val;
        }

        if (count($toSave) === 0) {
            json_error('No settings provided to update.', 422);
        }

        $stmt = $pdo->prepare('
            INSERT INTO settings (setting_key, setting_value)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ');
        foreach ($toSave as $k => $v) {
            $stmt->execute([$k, $v]);
        }

        json_success(load_all_settings($pdo), 'Settings updated successfully.');
    }

    json_error('Method not allowed.', 405);
} catch (Throwable $e) {
    json_error('Database error while managing settings.', 500);
}
