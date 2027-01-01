<?php
declare(strict_types=1);

/**
 * PUBLIC API: Metadata (active sectors, airlines, upcoming dates with available fares)
 * PRIVACY GUARANTEE: NEVER returns any vendor information.
 */

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';

apply_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_error('Method not allowed.', 405);
}

try {
    $pdo = get_db();

    $sectors = $pdo->query('
        SELECT id, origin, destination, origin_code, destination_code
        FROM sectors
        WHERE is_active = 1
        ORDER BY origin ASC, destination ASC
    ')->fetchAll();

    foreach ($sectors as &$s) {
        $s['id'] = (int)$s['id'];
    }
    unset($s);

    $airlines = $pdo->query('
        SELECT id, airline_name, airline_code, color_hex, logo_path AS airline_logo
        FROM airlines
        WHERE is_active = 1
        ORDER BY airline_name ASC
    ')->fetchAll();

    foreach ($airlines as &$a) {
        $a['id'] = (int)$a['id'];
    }
    unset($a);

    $stmt = $pdo->prepare("
        SELECT f.travel_date, COUNT(*) AS fare_count, MIN(ROUND(f.base_price + v.margin_amount, 2)) AS min_price
        FROM flight_fares f
        INNER JOIN vendors v ON v.id = f.vendor_id
        INNER JOIN sectors s ON s.id = f.sector_id
        INNER JOIN airlines a ON a.id = f.airline_id
        WHERE f.booking_status = 'available'
          AND v.is_active = 1
          AND s.is_active = 1
          AND a.is_active = 1
          AND f.travel_date >= ?
        GROUP BY f.travel_date
        ORDER BY f.travel_date ASC
        LIMIT 30
    ");
    $stmt->execute([date('Y-m-d')]);
    $availableDates = $stmt->fetchAll();

    foreach ($availableDates as &$d) {
        $d['fare_count'] = (int)$d['fare_count'];
        $d['min_price'] = (float)$d['min_price'];
    }
    unset($d);

    // Public site & contact info configured by admin
    $siteInfo = [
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
    try {
        $sRows = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
        foreach ($sRows as $sr) {
            $sk = (string)$sr['setting_key'];
            if (array_key_exists($sk, $siteInfo) && $sr['setting_value'] !== null && trim((string)$sr['setting_value']) !== '') {
                $siteInfo[$sk] = trim((string)$sr['setting_value']);
            }
        }
        $digits = preg_replace('/\D+/', '', $siteInfo['whatsapp_booking_number']);
        if ($digits !== '') {
            $siteInfo['whatsapp_booking_number'] = $digits;
        }
    } catch (Throwable $ignored) {
        // fallback to defaults
    }

    json_success([
        'today' => date('Y-m-d'),
        'whatsapp_booking_number' => $siteInfo['whatsapp_booking_number'],
        'site_info' => $siteInfo,
        'sectors' => $sectors,
        'airlines' => $airlines,
        'available_dates' => $availableDates,
    ]);
} catch (Throwable $e) {
    json_error('Failed to load filter options.', 500);
}
