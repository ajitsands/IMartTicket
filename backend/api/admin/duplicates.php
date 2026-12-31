<?php
declare(strict_types=1);

/**
 * ADMIN API: Find Duplicate Flight Fares in the Database
 * Groups fares by (travel_date, sector_id, airline_id, normalized flight_number)
 * where COUNT(*) > 1, flagging whether prices and/or vendors match.
 */

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';
require_once dirname(__DIR__, 2) . '/helpers/auth.php';

apply_cors();
require_admin();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_error('Method not allowed.', 405);
}

$dateFilter = trim((string)($_GET['date'] ?? ''));
$samePriceOnly = isset($_GET['same_price_only']) && ($_GET['same_price_only'] === '1' || $_GET['same_price_only'] === 'true');

try {
    $pdo = get_db();

    $where = ['1=1'];
    $params = [];
    if ($dateFilter !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateFilter)) {
        $where[] = 'f.travel_date = ?';
        $params[] = $dateFilter;
    }

    $sql = '
        SELECT
            f.*,
            v.vendor_name,
            v.vendor_code,
            v.mobile AS vendor_mobile,
            v.color_hex AS vendor_color,
            v.margin_amount,
            ROUND(f.base_price + v.margin_amount, 2) AS display_price,
            s.origin,
            s.destination,
            s.origin_code,
            s.destination_code,
            a.airline_name,
            a.airline_code,
            a.color_hex AS airline_color,
            a.logo_path AS airline_logo
        FROM flight_fares f
        INNER JOIN vendors v ON v.id = f.vendor_id
        INNER JOIN sectors s ON s.id = f.sector_id
        INNER JOIN airlines a ON a.id = f.airline_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY f.travel_date ASC, s.origin ASC, s.destination ASC, a.airline_name ASC, f.base_price ASC, f.id ASC
    ';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    // Group by SAME vendor + date + sector + airline + normalized flight number
    // Different vendors offering the same flight are NOT duplicates.
    $grouped = [];
    foreach ($rows as $row) {
        $normFlight = strtoupper(preg_replace('/[\s\-]/', '', (string)($row['flight_number'] ?? '')) ?? '');
        $key = $row['vendor_id'] . '|' . $row['travel_date'] . '|' . $row['sector_id'] . '|' . $row['airline_id'] . '|' . $normFlight;

        $entry = [
            'id' => (int)$row['id'],
            'vendor_id' => (int)$row['vendor_id'],
            'vendor_name' => $row['vendor_name'],
            'vendor_code' => $row['vendor_code'],
            'vendor_mobile' => $row['vendor_mobile'],
            'vendor_color' => !empty($row['vendor_color']) ? $row['vendor_color'] : '#6366f1',
            'margin_amount' => (float)$row['margin_amount'],
            'base_price' => (float)$row['base_price'],
            'display_price' => (float)$row['display_price'],
            'currency' => $row['currency'],
            'flight_number' => $row['flight_number'],
            'departure_time' => $row['departure_time'],
            'seats_info' => $row['seats_info'],
            'notes' => $row['notes'],
            'booking_status' => $row['booking_status'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
        ];

        if (!isset($grouped[$key])) {
            $grouped[$key] = [
                'group_key' => $key,
                'travel_date' => $row['travel_date'],
                'sector_id' => (int)$row['sector_id'],
                'origin' => $row['origin'],
                'destination' => $row['destination'],
                'origin_code' => $row['origin_code'],
                'destination_code' => $row['destination_code'],
                'airline_id' => (int)$row['airline_id'],
                'airline_name' => $row['airline_name'],
                'airline_code' => $row['airline_code'],
                'airline_color' => $row['airline_color'],
                'airline_logo' => isset($row['airline_logo']) ? $row['airline_logo'] : null,
                'flight_number' => $row['flight_number'],
                'entries' => [],
            ];
        }
        $grouped[$key]['entries'][] = $entry;
    }

    $duplicateGroups = [];
    $totalExtraRows = 0;
    $samePriceGroupCount = 0;

    foreach ($grouped as $g) {
        if (count($g['entries']) < 2) {
            continue;
        }
        $prices = array_map(function ($e) {
            return number_format($e['base_price'], 2, '.', '');
        }, $g['entries']);
        $uniquePrices = array_unique($prices);
        $isSamePrice = count($uniquePrices) === 1;

        $vendorIds = array_unique(array_map(function ($e) {
            return $e['vendor_id'];
        }, $g['entries']));
        $isSameVendor = count($vendorIds) === 1;

        if ($samePriceOnly && !$isSamePrice) {
            continue;
        }

        if ($isSamePrice) {
            $samePriceGroupCount++;
        }
        $totalExtraRows += count($g['entries']) - 1;

        $basePrices = array_map(function ($e) {
            return $e['base_price'];
        }, $g['entries']);
        $g['entry_count'] = count($g['entries']);
        $g['is_same_price'] = $isSamePrice;
        $g['is_same_vendor'] = $isSameVendor;
        $g['min_base_price'] = min($basePrices);
        $g['max_base_price'] = max($basePrices);
        $duplicateGroups[] = $g;
    }

    // Sort exact same-price groups to the top, then by date
    usort($duplicateGroups, function ($a, $b) {
        if ($a['is_same_price'] !== $b['is_same_price']) {
            return $a['is_same_price'] ? -1 : 1;
        }
        if ($a['travel_date'] !== $b['travel_date']) {
            return strcmp($a['travel_date'], $b['travel_date']);
        }
        return strcmp($a['origin'] . $a['destination'], $b['origin'] . $b['destination']);
    });

    json_success([
        'summary' => [
            'group_count' => count($duplicateGroups),
            'same_price_groups' => $samePriceGroupCount,
            'extra_duplicate_rows' => $totalExtraRows,
        ],
        'groups' => $duplicateGroups,
    ]);
} catch (Throwable $e) {
    json_error('Failed to scan duplicate flight fares.', 500);
}
