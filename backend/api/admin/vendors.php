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

function handle_vendor_logo_upload($existingPath = null)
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
        json_error($errMap[$file['error']] ?? 'Logo upload failed.', 400);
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
        // Extension fallback if MIME detection unavailable
        $origExt = strtolower(pathinfo((string)($file['name'] ?? ''), PATHINFO_EXTENSION));
        if (in_array($origExt, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            $ext = $origExt === 'jpeg' ? 'jpg' : $origExt;
        }
    }
    if ($ext === null) {
        json_error('Logo must be a JPG, PNG, WEBP, or GIF image.', 422);
    }

    if (!is_dir(UPLOAD_DIR)) {
        if (!@mkdir(UPLOAD_DIR, 0755, true) && !is_dir(UPLOAD_DIR)) {
            json_error('Could not create uploads/vendors directory. Check server folder permissions.', 500);
        }
    }
    if (!is_writable(UPLOAD_DIR)) {
        @chmod(UPLOAD_DIR, 0755);
        if (!is_writable(UPLOAD_DIR)) {
            json_error('uploads/vendors directory is not writable. Set permission to 755 or 775.', 500);
        }
    }

    $filename = 'vendor_' . uniqid('', true) . '.' . $ext;
    $dest = UPLOAD_DIR . DIRECTORY_SEPARATOR . $filename;
    if (!@move_uploaded_file($file['tmp_name'], $dest)) {
        json_error('Could not save uploaded logo on server.', 500);
    }

    // Delete old local uploaded file if replacing
    if ($existingPath && strpos($existingPath, '/uploads/vendors/') === 0) {
        $oldFile = UPLOAD_DIR . DIRECTORY_SEPARATOR . basename($existingPath);
        if (is_file($oldFile)) {
            @unlink($oldFile);
        }
    }

    return '/uploads/vendors/' . $filename;
}

function format_vendor(array $row): array
{
    $row['id'] = (int)$row['id'];
    $row['margin_amount'] = (float)$row['margin_amount'];
    $row['is_active'] = (int)$row['is_active'];
    $row['color_hex'] = !empty($row['color_hex']) ? $row['color_hex'] : '#6366f1';
    if (isset($row['fare_count'])) {
        $row['fare_count'] = (int)$row['fare_count'];
    }
    return $row;
}

function normalize_color_hex(string $color, string $fallback = '#6366f1'): string
{
    $c = trim($color);
    return preg_match('/^#[0-9a-fA-F]{6}$/', $c) ? strtoupper($c) : $fallback;
}

try {
    if ($method === 'GET') {
        $search = trim((string)($_GET['search'] ?? ''));
        $params = [];
        $sql = '
            SELECT v.*,
                   (SELECT COUNT(*) FROM flight_fares f WHERE f.vendor_id = v.id) AS fare_count
            FROM vendors v
        ';
        if ($search !== '') {
            $like = '%' . $search . '%';
            $sql .= ' WHERE v.vendor_name LIKE ? OR v.vendor_code LIKE ? OR v.mobile LIKE ?';
            $params = [$like, $like, $like];
        }
        $sql .= ' ORDER BY v.is_active DESC, v.vendor_name ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = array_map('format_vendor', $stmt->fetchAll());
        json_success($rows);
    }

    // Allow POST with _method=PUT for multipart file uploads on update
    $effectiveMethod = $method;
    if ($method === 'POST' && isset($_POST['_method'])) {
        $override = strtoupper(trim((string)$_POST['_method']));
        if (in_array($override, ['PUT', 'PATCH', 'DELETE'], true)) {
            $effectiveMethod = $override;
        }
    }

    if ($effectiveMethod === 'POST') {
        $data = read_json_body();
        $name = trim((string)($data['vendor_name'] ?? ''));
        $code = strtoupper(trim((string)($data['vendor_code'] ?? '')));
        $mobile = trim((string)($data['mobile'] ?? ''));
        $margin = isset($data['margin_amount']) && $data['margin_amount'] !== '' ? (float)$data['margin_amount'] : 0.0;
        $details = trim((string)($data['details'] ?? ''));
        $logoUrl = trim((string)($data['logo_url'] ?? ''));
        $colorHex = normalize_color_hex((string)($data['color_hex'] ?? '#6366f1'));
        $isActive = isset($data['is_active']) ? ((int)$data['is_active'] ? 1 : 0) : 1;

        if ($name === '' || $code === '' || $mobile === '') {
            json_error('Vendor Name, Vendor Code, and Mobile Number are required.', 422);
        }
        if ($margin < 0) {
            json_error('Margin amount cannot be negative.', 422);
        }

        $logoPath = handle_vendor_logo_upload($logoUrl !== '' ? $logoUrl : null);

        $stmt = $pdo->prepare('
            INSERT INTO vendors (vendor_name, vendor_code, mobile, logo_path, color_hex, margin_amount, details, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([$name, $code, $mobile, $logoPath, $colorHex, $margin, $details !== '' ? $details : null, $isActive]);
        $id = (int)$pdo->lastInsertId();

        $fetch = $pdo->prepare('SELECT v.*, 0 AS fare_count FROM vendors v WHERE v.id = ?');
        $fetch->execute([$id]);
        json_success(format_vendor($fetch->fetch()), 'Vendor added successfully.', 201);
    }

    if ($effectiveMethod === 'PUT' || $effectiveMethod === 'PATCH') {
        $data = ($method === 'POST') ? $_POST : read_json_body();
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if ($id <= 0) {
            json_error('Vendor ID is required.', 422);
        }

        $stmt = $pdo->prepare('SELECT * FROM vendors WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            json_error('Vendor not found.', 404);
        }

        $name = trim((string)($data['vendor_name'] ?? $existing['vendor_name']));
        $code = strtoupper(trim((string)($data['vendor_code'] ?? $existing['vendor_code'])));
        $mobile = trim((string)($data['mobile'] ?? $existing['mobile']));
        $margin = array_key_exists('margin_amount', $data) ? (float)$data['margin_amount'] : (float)$existing['margin_amount'];
        $colorHex = array_key_exists('color_hex', $data)
            ? normalize_color_hex((string)$data['color_hex'], (string)($existing['color_hex'] ?? '#6366f1'))
            : normalize_color_hex((string)($existing['color_hex'] ?? '#6366f1'));
        $details = array_key_exists('details', $data) ? trim((string)$data['details']) : (string)($existing['details'] ?? '');
        $isActive = array_key_exists('is_active', $data) ? ((int)$data['is_active'] ? 1 : 0) : (int)$existing['is_active'];

        if ($name === '' || $code === '' || $mobile === '') {
            json_error('Vendor Name, Vendor Code, and Mobile Number are required.', 422);
        }
        if ($margin < 0) {
            json_error('Margin amount cannot be negative.', 422);
        }

        $logoPath = $existing['logo_path'];
        if (!empty($data['remove_logo']) && ($data['remove_logo'] === '1' || $data['remove_logo'] === true)) {
            if ($logoPath && strpos($logoPath, '/uploads/vendors/') === 0) {
                $oldFile = UPLOAD_DIR . DIRECTORY_SEPARATOR . basename($logoPath);
                if (is_file($oldFile)) {
                    @unlink($oldFile);
                }
            }
            $logoPath = null;
        } elseif (isset($data['logo_url']) && trim((string)$data['logo_url']) !== '') {
            $logoPath = trim((string)$data['logo_url']);
        }
        $logoPath = handle_vendor_logo_upload($logoPath);

        $update = $pdo->prepare('
            UPDATE vendors
            SET vendor_name = ?, vendor_code = ?, mobile = ?, logo_path = ?, color_hex = ?, margin_amount = ?, details = ?, is_active = ?
            WHERE id = ?
        ');
        $update->execute([$name, $code, $mobile, $logoPath, $colorHex, $margin, $details !== '' ? $details : null, $isActive, $id]);

        $fetch = $pdo->prepare('
            SELECT v.*, (SELECT COUNT(*) FROM flight_fares f WHERE f.vendor_id = v.id) AS fare_count
            FROM vendors v WHERE v.id = ?
        ');
        $fetch->execute([$id]);
        json_success(format_vendor($fetch->fetch()), 'Vendor updated successfully.');
    }

    if ($effectiveMethod === 'DELETE') {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if ($id <= 0) {
            json_error('Vendor ID is required.', 422);
        }

        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM flight_fares WHERE vendor_id = ?');
        $countStmt->execute([$id]);
        if ((int)$countStmt->fetchColumn() > 0) {
            json_error('Cannot delete a vendor that has flight fares. Mark it inactive instead.', 409);
        }

        $del = $pdo->prepare('DELETE FROM vendors WHERE id = ?');
        $del->execute([$id]);
        if ($del->rowCount() === 0) {
            json_error('Vendor not found.', 404);
        }

        json_success(null, 'Vendor deleted successfully.');
    }

    json_error('Method not allowed.', 405);
} catch (PDOException $e) {
    if ((int)$e->getCode() === 23000) {
        json_error('A vendor with that Vendor Code already exists.', 409);
    }
    json_error('Database error while saving vendor.', 500);
}
