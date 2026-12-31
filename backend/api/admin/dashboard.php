<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';
require_once dirname(__DIR__, 2) . '/helpers/auth.php';

apply_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_error('Method not allowed.', 405);
}

require_admin();

try {
    $pdo = get_db();
    $today = date('Y-m-d');

    $stats = [
        'total_vendors' => (int)$pdo->query('SELECT COUNT(*) FROM vendors')->fetchColumn(),
        'active_vendors' => (int)$pdo->query('SELECT COUNT(*) FROM vendors WHERE is_active = 1')->fetchColumn(),
        'total_sectors' => (int)$pdo->query('SELECT COUNT(*) FROM sectors WHERE is_active = 1')->fetchColumn(),
        'total_airlines' => (int)$pdo->query('SELECT COUNT(*) FROM airlines WHERE is_active = 1')->fetchColumn(),
        'available_fares' => (int)$pdo->query("SELECT COUNT(*) FROM flight_fares WHERE booking_status = 'available'")->fetchColumn(),
        'completed_bookings' => (int)$pdo->query("SELECT COUNT(*) FROM flight_fares WHERE booking_status = 'completed'")->fetchColumn(),
    ];

    $stmtToday = $pdo->prepare("SELECT COUNT(*) FROM flight_fares WHERE travel_date = ? AND booking_status = 'available'");
    $stmtToday->execute([$today]);
    $stats['today_available_fares'] = (int)$stmtToday->fetchColumn();

    // Recent fares added (including vendor info for admin)
    $recent = $pdo->query("
        SELECT
            f.id,
            f.travel_date,
            f.flight_number,
            f.base_price,
            v.margin_amount,
            ROUND(f.base_price + v.margin_amount, 2) AS display_price,
            f.currency,
            f.booking_status,
            v.vendor_name,
            v.vendor_code,
            v.logo_path,
            v.color_hex AS vendor_color,
            s.origin,
            s.destination,
            a.airline_name,
            a.airline_code,
            a.color_hex,
            a.logo_path AS airline_logo,
            f.updated_at
        FROM flight_fares f
        INNER JOIN vendors v ON v.id = f.vendor_id
        INNER JOIN sectors s ON s.id = f.sector_id
        INNER JOIN airlines a ON a.id = f.airline_id
        ORDER BY f.updated_at DESC, f.id DESC
        LIMIT 8
    ")->fetchAll();

    foreach ($recent as &$r) {
        $r['id'] = (int)$r['id'];
        $r['base_price'] = (float)$r['base_price'];
        $r['margin_amount'] = (float)$r['margin_amount'];
        $r['display_price'] = (float)$r['display_price'];
    }
    unset($r);

    // Best price currently shown per sector for today
    $stmtBest = $pdo->prepare("
        SELECT
            s.id AS sector_id,
            s.origin,
            s.destination,
            s.origin_code,
            s.destination_code,
            MIN(ROUND(f.base_price + v.margin_amount, 2)) AS lowest_display_price,
            COUNT(*) AS options_count
        FROM flight_fares f
        INNER JOIN vendors v ON v.id = f.vendor_id
        INNER JOIN sectors s ON s.id = f.sector_id
        WHERE f.travel_date = ?
          AND f.booking_status = 'available'
          AND v.is_active = 1
          AND s.is_active = 1
        GROUP BY s.id, s.origin, s.destination, s.origin_code, s.destination_code
        ORDER BY lowest_display_price ASC
    ");
    $stmtBest->execute([$today]);
    $todayBest = $stmtBest->fetchAll();

    foreach ($todayBest as &$b) {
        $b['sector_id'] = (int)$b['sector_id'];
        $b['lowest_display_price'] = (float)$b['lowest_display_price'];
        $b['options_count'] = (int)$b['options_count'];
    }
    unset($b);

    json_success([
        'today' => $today,
        'stats' => $stats,
        'today_best_by_sector' => $todayBest,
        'recent_fares' => $recent,
    ]);
} catch (Throwable $e) {
    json_error('Failed to load dashboard summary.', 500);
}
