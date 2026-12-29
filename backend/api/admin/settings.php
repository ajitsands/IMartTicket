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

function clean_whatsapp_number(string $raw): string
{
    return preg_replace('/\D+/', '', $raw) ?? '';
}

try {
    ensure_settings_table($pdo);

    if ($method === 'GET') {
        $stmt = $pdo->prepare('SELECT setting_value FROM settings WHERE setting_key = ? LIMIT 1');
        $stmt->execute(['whatsapp_booking_number']);
        $val = $stmt->fetchColumn();
        $number = ($val !== false && trim((string)$val) !== '') ? clean_whatsapp_number((string)$val) : '919895491290';

        json_success([
            'whatsapp_booking_number' => $number,
        ]);
    }

    if ($method === 'PUT' || $method === 'PATCH' || $method === 'POST') {
        $data = read_json_body();
        $number = clean_whatsapp_number((string)($data['whatsapp_booking_number'] ?? ''));

        if ($number === '' || strlen($number) < 8 || strlen($number) > 15) {
            json_error('Please enter a valid WhatsApp number with country code (e.g. 919895491290).', 422);
        }

        $stmt = $pdo->prepare('
            INSERT INTO settings (setting_key, setting_value)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ');
        $stmt->execute(['whatsapp_booking_number', $number]);

        json_success([
            'whatsapp_booking_number' => $number,
        ], 'WhatsApp booking number updated successfully.');
    }

    json_error('Method not allowed.', 405);
} catch (Throwable $e) {
    json_error('Database error while managing settings.', 500);
}
