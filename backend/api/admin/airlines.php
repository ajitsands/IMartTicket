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
            SELECT a.*, (SELECT COUNT(*) FROM flight_fares f WHERE f.airline_id = a.id) AS fare_count
            FROM airlines a
            ORDER BY a.is_active DESC, a.airline_name ASC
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
        $name = trim((string)($data['airline_name'] ?? ''));
        $code = strtoupper(trim((string)($data['airline_code'] ?? '')));
        $color = trim((string)($data['color_hex'] ?? '#0284c7'));
        if ($name === '') {
            json_error('Airline name is required.', 422);
        }
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
            $color = '#0284c7';
        }
        $stmt = $pdo->prepare('INSERT INTO airlines (airline_name, airline_code, color_hex, is_active) VALUES (?, ?, ?, 1)');
        $stmt->execute([$name, $code !== '' ? $code : null, $color]);
        $id = (int)$pdo->lastInsertId();
        json_success([
            'id' => $id,
            'airline_name' => $name,
            'airline_code' => $code !== '' ? $code : null,
            'color_hex' => $color,
            'is_active' => 1,
            'fare_count' => 0,
        ], 'Airline added successfully.', 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $data = read_json_body();
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if ($id <= 0) {
            json_error('Airline ID is required.', 422);
        }
        $stmt = $pdo->prepare('SELECT * FROM airlines WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            json_error('Airline not found.', 404);
        }
        $name = trim((string)($data['airline_name'] ?? $existing['airline_name']));
        $code = strtoupper(trim((string)($data['airline_code'] ?? ($existing['airline_code'] ?? ''))));
        $color = trim((string)($data['color_hex'] ?? $existing['color_hex']));
        $isActive = array_key_exists('is_active', $data) ? ((int)$data['is_active'] ? 1 : 0) : (int)$existing['is_active'];
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
            $color = '#0284c7';
        }
        $upd = $pdo->prepare('UPDATE airlines SET airline_name = ?, airline_code = ?, color_hex = ?, is_active = ? WHERE id = ?');
        $upd->execute([$name, $code !== '' ? $code : null, $color, $isActive, $id]);
        json_success(['id' => $id, 'airline_name' => $name, 'airline_code' => $code ?: null, 'color_hex' => $color, 'is_active' => $isActive], 'Airline updated successfully.');
    }

    if ($method === 'DELETE') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if ($id <= 0) {
            json_error('Airline ID is required.', 422);
        }
        $cnt = $pdo->prepare('SELECT COUNT(*) FROM flight_fares WHERE airline_id = ?');
        $cnt->execute([$id]);
        if ((int)$cnt->fetchColumn() > 0) {
            json_error('Cannot delete an airline that has flight fares. Mark it inactive instead.', 409);
        }
        $pdo->prepare('DELETE FROM airlines WHERE id = ?')->execute([$id]);
        json_success(null, 'Airline deleted successfully.');
    }

    json_error('Method not allowed.', 405);
} catch (PDOException $e) {
    if ((int)$e->getCode() === 23000) {
        json_error('An airline with that name already exists.', 409);
    }
    json_error('Database error while saving airline.', 500);
}
