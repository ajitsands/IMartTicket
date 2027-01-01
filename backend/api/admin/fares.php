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

function format_admin_fare(array $row): array
{
    $row['id'] = (int)$row['id'];
    $row['vendor_id'] = (int)$row['vendor_id'];
    $row['sector_id'] = (int)$row['sector_id'];
    $row['airline_id'] = (int)$row['airline_id'];
    $row['base_price'] = (float)$row['base_price'];
    $row['margin_amount'] = (float)$row['margin_amount'];
    $row['display_price'] = (float)$row['display_price'];
    return $row;
}

try {
    if ($method === 'GET') {
        $date = trim((string)($_GET['date'] ?? ''));
        $dateFrom = trim((string)($_GET['date_from'] ?? ''));
        $dateTo = trim((string)($_GET['date_to'] ?? ''));
        $sectorId = isset($_GET['sector_id']) && $_GET['sector_id'] !== '' ? (int)$_GET['sector_id'] : null;
        $originFilter = trim((string)($_GET['origin'] ?? ''));
        $destFilter = trim((string)($_GET['destination'] ?? ''));
        $vendorId = isset($_GET['vendor_id']) && $_GET['vendor_id'] !== '' ? (int)$_GET['vendor_id'] : null;
        $status = trim((string)($_GET['status'] ?? ''));
        $search = trim((string)($_GET['search'] ?? ''));

        $where = ['1=1'];
        $params = [];

        if ($dateFrom !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateFrom)) {
            $where[] = 'f.travel_date >= ?';
            $params[] = $dateFrom;
        }
        if ($dateTo !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateTo)) {
            $where[] = 'f.travel_date <= ?';
            $params[] = $dateTo;
        }
        if ($dateFrom === '' && $dateTo === '' && $date !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $where[] = 'f.travel_date = ?';
            $params[] = $date;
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
        if ($vendorId !== null && $vendorId > 0) {
            $where[] = 'f.vendor_id = ?';
            $params[] = $vendorId;
        }
        if (in_array($status, ['available', 'completed'], true)) {
            $where[] = 'f.booking_status = ?';
            $params[] = $status;
        }
        if ($search !== '') {
            $like = '%' . $search . '%';
            $where[] = '(s.origin LIKE ? OR s.destination LIKE ? OR a.airline_name LIKE ? OR v.vendor_name LIKE ? OR v.vendor_code LIKE ? OR f.flight_number LIKE ?)';
            array_push($params, $like, $like, $like, $like, $like, $like);
        }

        $sql = '
            SELECT
                f.*,
                v.vendor_name,
                v.vendor_code,
                v.mobile AS vendor_mobile,
                v.logo_path AS vendor_logo,
                v.color_hex AS vendor_color,
                v.margin_amount,
                ROUND(f.base_price + v.margin_amount, 2) AS display_price,
                s.origin,
                s.destination,
                s.origin_code,
                s.destination_code,
                a.airline_name,
                a.airline_code,
                a.color_hex,
                a.logo_path AS airline_logo
            FROM flight_fares f
            INNER JOIN vendors v ON v.id = f.vendor_id
            INNER JOIN sectors s ON s.id = f.sector_id
            INNER JOIN airlines a ON a.id = f.airline_id
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY f.travel_date DESC, s.origin ASC, s.destination ASC, (f.base_price + v.margin_amount) ASC
        ';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = array_map('format_admin_fare', $stmt->fetchAll());
        json_success($rows);
    }

    if ($method === 'POST') {
        $data = read_json_body();
        $vendorId = (int)($data['vendor_id'] ?? 0);
        $sectorId = (int)($data['sector_id'] ?? 0);
        $airlineId = (int)($data['airline_id'] ?? 0);
        $travelDate = trim((string)($data['travel_date'] ?? ''));
        $flightNumber = strtoupper(trim((string)($data['flight_number'] ?? '')));
        $departureTime = trim((string)($data['departure_time'] ?? ''));
        $basePrice = isset($data['base_price']) ? (float)$data['base_price'] : -1;
        $currency = strtoupper(trim((string)($data['currency'] ?? 'INR')));
        $seatsInfo = trim((string)($data['seats_info'] ?? ''));
        $notes = trim((string)($data['notes'] ?? ''));

        if ($vendorId <= 0 || $sectorId <= 0 || $airlineId <= 0) {
            json_error('Vendor, Sector, and Airline are required.', 422);
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $travelDate)) {
            json_error('Valid travel date (YYYY-MM-DD) is required.', 422);
        }
        if ($basePrice <= 0) {
            json_error('Ticket base price must be greater than zero.', 422);
        }
        if ($currency === '') {
            $currency = 'INR';
        }

        $stmt = $pdo->prepare('
            INSERT INTO flight_fares
                (vendor_id, sector_id, airline_id, travel_date, flight_number, departure_time, base_price, currency, seats_info, notes, booking_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'available\')
        ');
        $stmt->execute([
            $vendorId,
            $sectorId,
            $airlineId,
            $travelDate,
            $flightNumber !== '' ? $flightNumber : null,
            $departureTime !== '' ? $departureTime : null,
            $basePrice,
            $currency,
            $seatsInfo !== '' ? $seatsInfo : null,
            $notes !== '' ? $notes : null,
        ]);
        $id = (int)$pdo->lastInsertId();

        $fetch = $pdo->prepare('
            SELECT f.*, v.vendor_name, v.vendor_code, v.mobile AS vendor_mobile, v.logo_path AS vendor_logo,
                   v.color_hex AS vendor_color,
                   v.margin_amount, ROUND(f.base_price + v.margin_amount, 2) AS display_price,
                   s.origin, s.destination, s.origin_code, s.destination_code,
                   a.airline_name, a.airline_code, a.color_hex, a.logo_path AS airline_logo
            FROM flight_fares f
            INNER JOIN vendors v ON v.id = f.vendor_id
            INNER JOIN sectors s ON s.id = f.sector_id
            INNER JOIN airlines a ON a.id = f.airline_id
            WHERE f.id = ?
        ');
        $fetch->execute([$id]);
        json_success(format_admin_fare($fetch->fetch()), 'Flight fare added successfully.', 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $data = read_json_body();
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if ($id <= 0) {
            json_error('Fare ID is required.', 422);
        }

        $stmt = $pdo->prepare('SELECT * FROM flight_fares WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            json_error('Flight fare not found.', 404);
        }

        // Fast status toggle (Mark as Booking Completed / Reopen)
        $action = trim((string)($data['action'] ?? ''));
        if ($action === 'mark_completed' || $action === 'mark_available') {
            $newStatus = $action === 'mark_completed' ? 'completed' : 'available';
            $completedAt = $newStatus === 'completed' ? date('Y-m-d H:i:s') : null;
            $upd = $pdo->prepare('UPDATE flight_fares SET booking_status = ?, completed_at = ? WHERE id = ?');
            $upd->execute([$newStatus, $completedAt, $id]);
        } else {
            $vendorId = isset($data['vendor_id']) ? (int)$data['vendor_id'] : (int)$existing['vendor_id'];
            $sectorId = isset($data['sector_id']) ? (int)$data['sector_id'] : (int)$existing['sector_id'];
            $airlineId = isset($data['airline_id']) ? (int)$data['airline_id'] : (int)$existing['airline_id'];
            $travelDate = trim((string)($data['travel_date'] ?? $existing['travel_date']));
            $flightNumber = array_key_exists('flight_number', $data) ? strtoupper(trim((string)$data['flight_number'])) : ($existing['flight_number'] ?? '');
            $departureTime = array_key_exists('departure_time', $data) ? trim((string)$data['departure_time']) : ($existing['departure_time'] ?? '');
            $basePrice = array_key_exists('base_price', $data) ? (float)$data['base_price'] : (float)$existing['base_price'];
            $currency = array_key_exists('currency', $data) ? strtoupper(trim((string)$data['currency'])) : $existing['currency'];
            $seatsInfo = array_key_exists('seats_info', $data) ? trim((string)$data['seats_info']) : ($existing['seats_info'] ?? '');
            $notes = array_key_exists('notes', $data) ? trim((string)$data['notes']) : ($existing['notes'] ?? '');
            $status = isset($data['booking_status']) && in_array($data['booking_status'], ['available', 'completed'], true)
                ? $data['booking_status']
                : $existing['booking_status'];
            $completedAt = $status === 'completed' ? ($existing['completed_at'] ?: date('Y-m-d H:i:s')) : null;

            if ($basePrice <= 0) {
                json_error('Ticket base price must be greater than zero.', 422);
            }
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $travelDate)) {
                json_error('Valid travel date (YYYY-MM-DD) is required.', 422);
            }

            $upd = $pdo->prepare('
                UPDATE flight_fares
                SET vendor_id = ?, sector_id = ?, airline_id = ?, travel_date = ?, flight_number = ?,
                    departure_time = ?, base_price = ?, currency = ?, seats_info = ?, notes = ?,
                    booking_status = ?, completed_at = ?
                WHERE id = ?
            ');
            $upd->execute([
                $vendorId,
                $sectorId,
                $airlineId,
                $travelDate,
                $flightNumber !== '' ? $flightNumber : null,
                $departureTime !== '' ? $departureTime : null,
                $basePrice,
                $currency !== '' ? $currency : 'INR',
                $seatsInfo !== '' ? $seatsInfo : null,
                $notes !== '' ? $notes : null,
                $status,
                $completedAt,
                $id,
            ]);
        }

        $fetch = $pdo->prepare('
            SELECT f.*, v.vendor_name, v.vendor_code, v.mobile AS vendor_mobile, v.logo_path AS vendor_logo,
                   v.color_hex AS vendor_color,
                   v.margin_amount, ROUND(f.base_price + v.margin_amount, 2) AS display_price,
                   s.origin, s.destination, s.origin_code, s.destination_code,
                   a.airline_name, a.airline_code, a.color_hex, a.logo_path AS airline_logo
            FROM flight_fares f
            INNER JOIN vendors v ON v.id = f.vendor_id
            INNER JOIN sectors s ON s.id = f.sector_id
            INNER JOIN airlines a ON a.id = f.airline_id
            WHERE f.id = ?
        ');
        $fetch->execute([$id]);
        $updated = format_admin_fare($fetch->fetch());

        $msg = $updated['booking_status'] === 'completed'
            ? 'Marked as Booking Completed. Next least price is now shown to users.'
            : 'Flight fare updated and available to users.';

        json_success($updated, $msg);
    }

    if ($method === 'DELETE') {
        $data = read_json_body();
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        $vendorId = isset($_GET['vendor_id']) ? (int)$_GET['vendor_id'] : (int)($data['vendor_id'] ?? 0);
        $ids = $data['ids'] ?? [];
        $date = trim((string)($_GET['date'] ?? ($data['date'] ?? '')));
        $dateFrom = trim((string)($_GET['date_from'] ?? ($data['date_from'] ?? '')));
        $dateTo = trim((string)($_GET['date_to'] ?? ($data['date_to'] ?? '')));
        $clearAll = (isset($_GET['clear_all']) && ($_GET['clear_all'] === '1' || $_GET['clear_all'] === 'true'))
            || !empty($data['clear_all']);

        // 0. Clear ALL flight fares at once
        if ($clearAll) {
            $count = (int)$pdo->query('SELECT COUNT(*) FROM flight_fares')->fetchColumn();
            $pdo->exec('DELETE FROM flight_fares');
            $pdo->exec('ALTER TABLE flight_fares AUTO_INCREMENT = 1');
            json_success(['deleted' => $count], "Cleared all {$count} flight fare" . ($count === 1 ? '' : 's') . ' from database.');
        }

        // 1. Bulk delete by explicit fare IDs
        if (is_array($ids) && count($ids) > 0) {
            $cleanIds = array_values(array_unique(array_filter(array_map('intval', $ids), function ($v) {
                return $v > 0;
            })));
            if (count($cleanIds) === 0) {
                json_error('No valid fare IDs provided.', 422);
            }
            $placeholders = implode(',', array_fill(0, count($cleanIds), '?'));
            $del = $pdo->prepare("DELETE FROM flight_fares WHERE id IN ($placeholders)");
            $del->execute($cleanIds);
            $count = $del->rowCount();
            json_success(['deleted' => $count], "Deleted {$count} flight fare" . ($count === 1 ? '' : 's') . ' successfully.');
        }

        // 2. Delete all fares for a particular vendor (optionally scoped to a date or date range)
        if ($vendorId > 0) {
            $delWhere = ['vendor_id = ?'];
            $delParams = [$vendorId];
            if ($dateFrom !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateFrom)) {
                $delWhere[] = 'travel_date >= ?';
                $delParams[] = $dateFrom;
            }
            if ($dateTo !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateTo)) {
                $delWhere[] = 'travel_date <= ?';
                $delParams[] = $dateTo;
            }
            if ($dateFrom === '' && $dateTo === '' && $date !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                $delWhere[] = 'travel_date = ?';
                $delParams[] = $date;
            }
            $del = $pdo->prepare('DELETE FROM flight_fares WHERE ' . implode(' AND ', $delWhere));
            $del->execute($delParams);
            $count = $del->rowCount();
            json_success(['deleted' => $count], "Deleted {$count} flight fare" . ($count === 1 ? '' : 's') . ' for the selected vendor.');
        }

        // 3. Single delete by ID
        if ($id <= 0) {
            json_error('Fare ID, list of IDs, or Vendor ID is required.', 422);
        }
        $del = $pdo->prepare('DELETE FROM flight_fares WHERE id = ?');
        $del->execute([$id]);
        if ($del->rowCount() === 0) {
            json_error('Flight fare not found.', 404);
        }
        json_success(['deleted' => 1], 'Flight fare deleted successfully.');
    }

    json_error('Method not allowed.', 405);
} catch (PDOException $e) {
    json_error('Database error while managing flight fares.', 500);
}
