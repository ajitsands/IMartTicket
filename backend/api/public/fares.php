<?php
declare(strict_types=1);

/**
 * PUBLIC API: Flight Fares
 * PRIVACY GUARANTEE: NEVER returns vendor_id, vendor_name, vendor_code,
 * mobile, logo_path, base_price, margin_amount, or internal admin notes.
 * Returns ONLY available (booking_status = 'available') fares from active
 * vendors, sectors, and airlines, sorted by display_price ASC (least price first).
 */

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';

apply_cors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_error('Method not allowed.', 405);
}

$date = trim((string)($_GET['date'] ?? date('Y-m-d')));
$showAllDates = isset($_GET['all_dates']) && ($_GET['all_dates'] === '1' || $_GET['all_dates'] === 'true');
$sectorId = isset($_GET['sector_id']) && $_GET['sector_id'] !== '' ? (int)$_GET['sector_id'] : null;
$originFilter = trim((string)($_GET['origin'] ?? ''));
$destFilter = trim((string)($_GET['destination'] ?? ''));
$airlineId = isset($_GET['airline_id']) && $_GET['airline_id'] !== '' ? (int)$_GET['airline_id'] : null;
$search = trim((string)($_GET['search'] ?? ''));

$today = date('Y-m-d');
if (!$showAllDates && (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || $date < $today)) {
    $date = $today;
}

try {
    $pdo = get_db();

    $where = [
        "f.booking_status = 'available'",
        'v.is_active = 1',
        's.is_active = 1',
        'a.is_active = 1',
    ];
    $params = [];

    if (!$showAllDates) {
        $where[] = 'f.travel_date = ?';
        $params[] = $date;
    } else {
        $where[] = 'f.travel_date >= ?';
        $params[] = date('Y-m-d');
    }

    if ($sectorId !== null && $sectorId > 0) {
        $where[] = 'f.sector_id = ?';
        $params[] = $sectorId;
    }

    if ($originFilter !== '') {
        $where[] = '(UPPER(s.origin) = UPPER(?) OR UPPER(COALESCE(s.origin_code, \'\')) = UPPER(?))';
        $params[] = $originFilter;
        $params[] = $originFilter;
    }

    if ($destFilter !== '') {
        $where[] = '(UPPER(s.destination) = UPPER(?) OR UPPER(COALESCE(s.destination_code, \'\')) = UPPER(?))';
        $params[] = $destFilter;
        $params[] = $destFilter;
    }

    if ($airlineId !== null && $airlineId > 0) {
        $where[] = 'f.airline_id = ?';
        $params[] = $airlineId;
    }

    if ($search !== '') {
        $like = '%' . $search . '%';
        $where[] = '(s.origin LIKE ? OR s.destination LIKE ? OR s.origin_code LIKE ? OR s.destination_code LIKE ? OR a.airline_name LIKE ? OR a.airline_code LIKE ? OR f.flight_number LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like, $like, $like);
    }

    $sql = '
        SELECT
            f.id,
            f.travel_date,
            f.flight_number,
            f.departure_time,
            f.currency,
            f.seats_info,
            f.notes AS description,
            s.id AS sector_id,
            s.origin,
            s.destination,
            s.origin_code,
            s.destination_code,
            a.id AS airline_id,
            a.airline_name,
            a.airline_code,
            a.color_hex,
            a.logo_path AS airline_logo,
            ROUND(f.base_price + v.margin_amount, 2) AS display_price,
            f.updated_at
        FROM flight_fares f
        INNER JOIN vendors v ON v.id = f.vendor_id
        INNER JOIN sectors s ON s.id = f.sector_id
        INNER JOIN airlines a ON a.id = f.airline_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY (f.base_price + v.margin_amount) ASC, f.travel_date ASC, f.departure_time ASC, f.id ASC
    ';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    // Rows are already sorted by display_price ASC.
    // Deduplicate so public users see ONLY ONE (the lowest price) per
    // travel_date + sector + airline + normalized flight_number.
    $seenFlights = [];
    $lowestPerGroup = [];
    $fares = [];
    foreach ($rows as $row) {
        $normFlight = strtoupper(preg_replace('/[\s\-]/', '', (string)($row['flight_number'] ?? '')) ?? '');
        $dedupKey = $row['travel_date'] . '|' . $row['sector_id'] . '|' . $row['airline_id'] . '|' . $normFlight;
        if (isset($seenFlights[$dedupKey])) {
            continue;
        }
        $seenFlights[$dedupKey] = true;

        $price = (float)$row['display_price'];
        $groupKey = $row['sector_id'] . '|' . $row['travel_date'];
        if (!isset($lowestPerGroup[$groupKey]) || $price < $lowestPerGroup[$groupKey]) {
            $lowestPerGroup[$groupKey] = $price;
        }
        $row['display_price'] = $price;
        $row['sector_id'] = (int)$row['sector_id'];
        $row['airline_id'] = (int)$row['airline_id'];
        $row['id'] = (int)$row['id'];
        $fares[] = $row;
    }

    foreach ($fares as &$fare) {
        $groupKey = $fare['sector_id'] . '|' . $fare['travel_date'];
        $fare['is_lowest_for_sector'] = ($fare['display_price'] <= $lowestPerGroup[$groupKey]);
    }
    unset($fare);

    // Overall lowest price in filtered list
    $overallLowest = count($fares) > 0 ? $fares[0]['display_price'] : null;

    json_success([
        'date' => $showAllDates ? null : $date,
        'today' => date('Y-m-d'),
        'all_dates' => $showAllDates,
        'count' => count($fares),
        'lowest_price' => $overallLowest,
        'fares' => $fares,
    ]);
} catch (Throwable $e) {
    json_error('Failed to load flight fares.', 500);
}
