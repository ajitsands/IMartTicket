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

try {
    if ($method === 'GET') {
        $rows = $pdo->query('
            SELECT s.*, (SELECT COUNT(*) FROM flight_fares f WHERE f.sector_id = s.id) AS fare_count
            FROM sectors s
            ORDER BY s.is_active DESC, s.origin ASC, s.destination ASC
        ')->fetchAll();
        foreach ($rows as &$r) {
            $r['id'] = (int)$r['id'];
            $r['is_active'] = (int)$r['is_active'];
            $r['fare_count'] = (int)$r['fare_count'];
        }
        unset($r);
        json_success($rows);
    }

    if ($method === 'POST') {
        $data = read_json_body();
        $origin = trim((string)($data['origin'] ?? ''));
        $destination = trim((string)($data['destination'] ?? ''));
        $originCode = strtoupper(trim((string)($data['origin_code'] ?? '')));
        $destCode = strtoupper(trim((string)($data['destination_code'] ?? '')));
        if ($origin === '' || $destination === '') {
            json_error('Origin and Destination are required.', 422);
        }
        $stmt = $pdo->prepare('INSERT INTO sectors (origin, destination, origin_code, destination_code, is_active) VALUES (?, ?, ?, ?, 1)');
        $stmt->execute([$origin, $destination, $originCode !== '' ? $originCode : null, $destCode !== '' ? $destCode : null]);
        $id = (int)$pdo->lastInsertId();
        json_success([
            'id' => $id,
            'origin' => $origin,
            'destination' => $destination,
            'origin_code' => $originCode !== '' ? $originCode : null,
            'destination_code' => $destCode !== '' ? $destCode : null,
            'is_active' => 1,
            'fare_count' => 0,
        ], 'Sector added successfully.', 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $data = read_json_body();
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if ($id <= 0) {
            json_error('Sector ID is required.', 422);
        }
        $stmt = $pdo->prepare('SELECT * FROM sectors WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            json_error('Sector not found.', 404);
        }
        $origin = trim((string)($data['origin'] ?? $existing['origin']));
        $destination = trim((string)($data['destination'] ?? $existing['destination']));
        $originCode = strtoupper(trim((string)($data['origin_code'] ?? ($existing['origin_code'] ?? ''))));
        $destCode = strtoupper(trim((string)($data['destination_code'] ?? ($existing['destination_code'] ?? ''))));
        $isActive = array_key_exists('is_active', $data) ? ((int)$data['is_active'] ? 1 : 0) : (int)$existing['is_active'];

        $upd = $pdo->prepare('UPDATE sectors SET origin = ?, destination = ?, origin_code = ?, destination_code = ?, is_active = ? WHERE id = ?');
        $upd->execute([$origin, $destination, $originCode !== '' ? $originCode : null, $destCode !== '' ? $destCode : null, $isActive, $id]);
        json_success([
            'id' => $id,
            'origin' => $origin,
            'destination' => $destination,
            'origin_code' => $originCode ?: null,
            'destination_code' => $destCode ?: null,
            'is_active' => $isActive,
        ], 'Sector updated successfully.');
    }

    if ($method === 'DELETE') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if ($id <= 0) {
            json_error('Sector ID is required.', 422);
        }
        $cnt = $pdo->prepare('SELECT COUNT(*) FROM flight_fares WHERE sector_id = ?');
        $cnt->execute([$id]);
        if ((int)$cnt->fetchColumn() > 0) {
            json_error('Cannot delete a sector that has flight fares. Mark it inactive instead.', 409);
        }
        $pdo->prepare('DELETE FROM sectors WHERE id = ?')->execute([$id]);
        json_success(null, 'Sector deleted successfully.');
    }

    json_error('Method not allowed.', 405);
} catch (PDOException $e) {
    if ((int)$e->getCode() === 23000) {
        json_error('This sector already exists.', 409);
    }
    json_error('Database error while saving sector.', 500);
}
