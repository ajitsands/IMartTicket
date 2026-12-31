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

define('AIRLINE_UPLOAD_DIR', dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'airlines');

function ensure_airline_logo_column(PDO $pdo): void
{
    try {
        $cols = $pdo->query("SHOW COLUMNS FROM airlines LIKE 'logo_path'")->fetchAll();
        if (count($cols) === 0) {
            $pdo->exec("ALTER TABLE airlines ADD COLUMN logo_path VARCHAR(255) DEFAULT NULL AFTER airline_code");
        }
    } catch (Throwable $ignored) {
        // Ignore if user lacks ALTER permission; column may already exist
    }
}

function handle_airline_logo_upload($existingPath = null)
{
    if (!isset($_FILES['logo']) || $_FILES['logo']['error'] === UPLOAD_ERR_NO_FILE) {
        return $existingPath;
    }

    $file = $_FILES['logo'];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        $errMap = [
            UPLOAD_ERR_INI_SIZE => 'Logo exceeds server upload_max_filesize limit.',
            UPLOAD_ERR_FORM_SIZE => 'Logo exceeds form file size limit.',
            UPLOAD_ERR_PARTIAL => 'Logo was only partially uploaded.',
            UPLOAD_ERR_NO_TMP_DIR => 'Server missing temporary upload directory.',
            UPLOAD_ERR_CANT_WRITE => 'Server failed to write uploaded logo.',
        ];
        json_error($errMap[$file['error']] ?? 'Airline logo upload failed.', 400);
    }

    if ($file['size'] > MAX_UPLOAD_BYTES) {
        json_error('Logo image must be 2 MB or smaller.', 422);
    }

    $allowed = [
        'image/jpeg' => 'jpg',
        'image/pjpeg' => 'jpg',
        'image/png' => 'png',
        'image/x-png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    $mime = '';
    if (class_exists('finfo')) {
        $finfo = @new finfo(FILEINFO_MIME_TYPE);
        if ($finfo) {
            $detected = @$finfo->file($file['tmp_name']);
            if (is_string($detected)) {
                $mime = strtolower($detected);
            }
        }
    }
    if ($mime === '' && function_exists('getimagesize')) {
        $info = @getimagesize($file['tmp_name']);
        if (is_array($info) && !empty($info['mime'])) {
            $mime = strtolower((string)$info['mime']);
        }
    }
    if ($mime === '' && !empty($file['type'])) {
        $mime = strtolower((string)$file['type']);
    }

    $ext = $allowed[$mime] ?? null;
    if ($ext === null) {
        $origExt = strtolower(pathinfo((string)($file['name'] ?? ''), PATHINFO_EXTENSION));
        if (in_array($origExt, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            $ext = $origExt === 'jpeg' ? 'jpg' : $origExt;
        }
    }
    if ($ext === null) {
        json_error('Logo must be a JPG, PNG, WEBP, or GIF image.', 422);
    }

    if (!is_dir(AIRLINE_UPLOAD_DIR)) {
        if (!@mkdir(AIRLINE_UPLOAD_DIR, 0755, true) && !is_dir(AIRLINE_UPLOAD_DIR)) {
            json_error('Could not create uploads/airlines directory. Check server folder permissions.', 500);
        }
    }
    if (!is_writable(AIRLINE_UPLOAD_DIR)) {
        @chmod(AIRLINE_UPLOAD_DIR, 0755);
        if (!is_writable(AIRLINE_UPLOAD_DIR)) {
            json_error('uploads/airlines directory is not writable. Set permission to 755 or 775.', 500);
        }
    }

    $filename = 'airline_' . uniqid('', true) . '.' . $ext;
    $dest = AIRLINE_UPLOAD_DIR . DIRECTORY_SEPARATOR . $filename;
    if (!@move_uploaded_file($file['tmp_name'], $dest)) {
        json_error('Could not save uploaded airline logo on server.', 500);
    }

    if ($existingPath && strpos($existingPath, '/uploads/airlines/') === 0) {
        $oldFile = AIRLINE_UPLOAD_DIR . DIRECTORY_SEPARATOR . basename($existingPath);
        if (is_file($oldFile)) {
            @unlink($oldFile);
        }
    }

    return '/uploads/airlines/' . $filename;
}

function format_airline(array $row): array
{
    $row['id'] = (int)$row['id'];
    $row['is_active'] = (int)$row['is_active'];
    $row['logo_path'] = isset($row['logo_path']) ? $row['logo_path'] : null;
    if (isset($row['fare_count'])) {
        $row['fare_count'] = (int)$row['fare_count'];
    }
    return $row;
}

try {
    ensure_airline_logo_column($pdo);

    if ($method === 'GET') {
        $rows = $pdo->query('
            SELECT a.*, (SELECT COUNT(*) FROM flight_fares f WHERE f.airline_id = a.id) AS fare_count
            FROM airlines a
            ORDER BY a.is_active DESC, a.airline_name ASC
        ')->fetchAll();
        $rows = array_map('format_airline', $rows);
        json_success($rows);
    }

    // Allow POST with _method=PUT for multipart logo uploads on update
    $effectiveMethod = $method;
    if ($method === 'POST' && isset($_POST['_method'])) {
        $override = strtoupper(trim((string)$_POST['_method']));
        if (in_array($override, ['PUT', 'PATCH', 'DELETE'], true)) {
            $effectiveMethod = $override;
        }
    }

    if ($effectiveMethod === 'POST') {
        $data = read_json_body();
        $name = trim((string)($data['airline_name'] ?? ''));
        $code = strtoupper(trim((string)($data['airline_code'] ?? '')));
        $color = trim((string)($data['color_hex'] ?? '#0284c7'));
        $logoUrl = trim((string)($data['logo_url'] ?? ''));
        $isActive = isset($data['is_active']) ? ((int)$data['is_active'] ? 1 : 0) : 1;

        if ($name === '') {
            json_error('Airline name is required.', 422);
        }
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
            $color = '#0284c7';
        }

        $logoPath = handle_airline_logo_upload($logoUrl !== '' ? $logoUrl : null);

        $stmt = $pdo->prepare('INSERT INTO airlines (airline_name, airline_code, logo_path, color_hex, is_active) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$name, $code !== '' ? $code : null, $logoPath, $color, $isActive]);
        $id = (int)$pdo->lastInsertId();

        json_success([
            'id' => $id,
            'airline_name' => $name,
            'airline_code' => $code !== '' ? $code : null,
            'logo_path' => $logoPath,
            'color_hex' => $color,
            'is_active' => $isActive,
            'fare_count' => 0,
        ], 'Airline added successfully.', 201);
    }

    if ($effectiveMethod === 'PUT' || $effectiveMethod === 'PATCH') {
        $data = ($method === 'POST') ? $_POST : read_json_body();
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

        if ($name === '') {
            json_error('Airline name is required.', 422);
        }
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
            $color = '#0284c7';
        }

        $logoPath = $existing['logo_path'] ?? null;
        if (!empty($data['remove_logo']) && ($data['remove_logo'] === '1' || $data['remove_logo'] === true)) {
            if ($logoPath && strpos($logoPath, '/uploads/airlines/') === 0) {
                $oldFile = AIRLINE_UPLOAD_DIR . DIRECTORY_SEPARATOR . basename($logoPath);
                if (is_file($oldFile)) {
                    @unlink($oldFile);
                }
            }
            $logoPath = null;
        } elseif (isset($data['logo_url']) && trim((string)$data['logo_url']) !== '') {
            $logoPath = trim((string)$data['logo_url']);
        }
        $logoPath = handle_airline_logo_upload($logoPath);

        $upd = $pdo->prepare('UPDATE airlines SET airline_name = ?, airline_code = ?, logo_path = ?, color_hex = ?, is_active = ? WHERE id = ?');
        $upd->execute([$name, $code !== '' ? $code : null, $logoPath, $color, $isActive, $id]);

        $fetch = $pdo->prepare('SELECT a.*, (SELECT COUNT(*) FROM flight_fares f WHERE f.airline_id = a.id) AS fare_count FROM airlines a WHERE a.id = ?');
        $fetch->execute([$id]);
        json_success(format_airline($fetch->fetch()), 'Airline updated successfully.');
    }

    if ($effectiveMethod === 'DELETE') {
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
