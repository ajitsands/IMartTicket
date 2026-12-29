<?php
declare(strict_types=1);

/**
 * ADMIN API: Bulk Import Flight Fares from parsed WhatsApp messages.
 * Automatically creates missing sectors and airlines inside a transaction.
 */

require_once dirname(__DIR__, 2) . '/config/config.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/response.php';
require_once dirname(__DIR__, 2) . '/helpers/auth.php';

apply_cors();
require_admin();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_error('Method not allowed.', 405);
}

$body = read_json_body();
$vendorId = (int)($body['vendor_id'] ?? 0);
$fares = $body['fares'] ?? [];

if ($vendorId <= 0) {
    json_error('Please select a vendor before importing.', 422);
}
if (!is_array($fares) || count($fares) === 0) {
    json_error('No flight fares provided for import.', 422);
}

$pdo = get_db();

try {
    // Verify vendor exists
    $vStmt = $pdo->prepare('SELECT id, vendor_name FROM vendors WHERE id = ? LIMIT 1');
    $vStmt->execute([$vendorId]);
    $vendor = $vStmt->fetch();
    if (!$vendor) {
        json_error('Selected vendor not found.', 404);
    }

    // Load existing sectors and airlines into memory maps
    $sectorByCode = [];
    $sectorByName = [];
    foreach ($pdo->query('SELECT id, origin, destination, origin_code, destination_code FROM sectors') as $s) {
        if (!empty($s['origin_code']) && !empty($s['destination_code'])) {
            $sectorByCode[strtoupper($s['origin_code'] . '-' . $s['destination_code'])] = (int)$s['id'];
        }
        $sectorByName[strtoupper($s['origin'] . '-' . $s['destination'])] = (int)$s['id'];
    }

    $airlineByCode = [];
    $airlineByName = [];
    foreach ($pdo->query('SELECT id, airline_name, airline_code FROM airlines') as $a) {
        if (!empty($a['airline_code'])) {
            $airlineByCode[strtoupper($a['airline_code'])] = (int)$a['id'];
        }
        $airlineByName[strtoupper($a['airline_name'])] = (int)$a['id'];
    }

    $pdo->beginTransaction();

    $insSector = $pdo->prepare('
        INSERT INTO sectors (origin, destination, origin_code, destination_code, is_active)
        VALUES (?, ?, ?, ?, 1)
    ');
    $insAirline = $pdo->prepare('
        INSERT INTO airlines (airline_name, airline_code, color_hex, is_active)
        VALUES (?, ?, ?, 1)
    ');
    $insFare = $pdo->prepare("
        INSERT INTO flight_fares
            (vendor_id, sector_id, airline_id, travel_date, flight_number, departure_time, base_price, currency, seats_info, notes, booking_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available')
    ");

    $importedCount = 0;
    $skippedCount = 0;
    $createdSectors = 0;
    $createdAirlines = 0;

    foreach ($fares as $item) {
        $originCode = strtoupper(trim((string)($item['origin_code'] ?? '')));
        $destCode = strtoupper(trim((string)($item['destination_code'] ?? '')));
        $origin = trim((string)($item['origin'] ?? $originCode));
        $dest = trim((string)($item['destination'] ?? $destCode));
        $airlineCode = strtoupper(trim((string)($item['airline_code'] ?? '')));
        $airlineName = trim((string)($item['airline_name'] ?? $airlineCode));
        $airlineColor = trim((string)($item['airline_color'] ?? '#0284c7'));
        $travelDate = trim((string)($item['travel_date'] ?? ''));
        $flightNumber = strtoupper(trim((string)($item['flight_number'] ?? '')));
        $departureTime = trim((string)($item['departure_time'] ?? ''));
        $basePrice = isset($item['base_price']) ? (float)$item['base_price'] : 0;
        $currency = strtoupper(trim((string)($item['currency'] ?? 'INR')));
        $seatsInfo = trim((string)($item['seats_info'] ?? ''));
        $notes = trim((string)($item['notes'] ?? ''));

        if ($origin === '' || $dest === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $travelDate) || $basePrice <= 0) {
            $skippedCount++;
            continue;
        }
        if ($currency === '') {
            $currency = 'INR';
        }
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $airlineColor)) {
            $airlineColor = '#0284c7';
        }

        // Resolve or auto-create Sector
        $sectorId = null;
        $codeKey = ($originCode !== '' && $destCode !== '') ? ($originCode . '-' . $destCode) : '';
        $nameKey = strtoupper($origin . '-' . $dest);
        if ($codeKey !== '' && isset($sectorByCode[$codeKey])) {
            $sectorId = $sectorByCode[$codeKey];
        } elseif (isset($sectorByName[$nameKey])) {
            $sectorId = $sectorByName[$nameKey];
        } else {
            $insSector->execute([
                $origin,
                $dest,
                $originCode !== '' ? $originCode : null,
                $destCode !== '' ? $destCode : null,
            ]);
            $sectorId = (int)$pdo->lastInsertId();
            if ($codeKey !== '') {
                $sectorByCode[$codeKey] = $sectorId;
            }
            $sectorByName[$nameKey] = $sectorId;
            $createdSectors++;
        }

        // Resolve or auto-create Airline
        if ($airlineName === '') {
            $airlineName = $airlineCode !== '' ? $airlineCode : 'Other Airline';
        }
        $airlineId = null;
        $aNameKey = strtoupper($airlineName);
        if ($airlineCode !== '' && isset($airlineByCode[$airlineCode])) {
            $airlineId = $airlineByCode[$airlineCode];
        } elseif (isset($airlineByName[$aNameKey])) {
            $airlineId = $airlineByName[$aNameKey];
        } else {
            $insAirline->execute([
                $airlineName,
                $airlineCode !== '' ? $airlineCode : null,
                $airlineColor,
            ]);
            $airlineId = (int)$pdo->lastInsertId();
            if ($airlineCode !== '') {
                $airlineByCode[$airlineCode] = $airlineId;
            }
            $airlineByName[$aNameKey] = $airlineId;
            $createdAirlines++;
        }

        $insFare->execute([
            $vendorId,
            $sectorId,
            $airlineId,
            $travelDate,
            $flightNumber !== '' ? $flightNumber : null,
            $departureTime !== '' ? $departureTime : null,
            $basePrice,
            $currency,
            $seatsInfo !== '' ? $seatsInfo : null,
            $notes !== '' ? substr($notes, 0, 255) : null,
        ]);
        $importedCount++;
    }

    $pdo->commit();

    $extras = [];
    if ($createdSectors > 0) {
        $extras[] = "{$createdSectors} new sector" . ($createdSectors === 1 ? '' : 's');
    }
    if ($createdAirlines > 0) {
        $extras[] = "{$createdAirlines} new airline" . ($createdAirlines === 1 ? '' : 's');
    }
    $extraText = count($extras) > 0 ? ' (auto-created ' . implode(', ', $extras) . ')' : '';

    json_success([
        'imported' => $importedCount,
        'skipped' => $skippedCount,
        'created_sectors' => $createdSectors,
        'created_airlines' => $createdAirlines,
    ], "Imported {$importedCount} flight fare" . ($importedCount === 1 ? '' : 's') . " for {$vendor['vendor_name']}{$extraText}.", 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    json_error('Failed to bulk import flight fares.', 500);
}
