<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config/config.php';
require_once dirname(__DIR__) . '/config/database.php';

$pdo = get_db();

// 1. Seed default admin user (admin@imart.com / Admin@123)
$adminEmail = 'admin@imart.com';
$stmt = $pdo->prepare('SELECT id FROM admins WHERE email = ? LIMIT 1');
$stmt->execute([$adminEmail]);
if (!$stmt->fetch()) {
    $insertAdmin = $pdo->prepare('INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)');
    $insertAdmin->execute([
        'IMart Admin',
        $adminEmail,
        password_hash('Admin@123', PASSWORD_DEFAULT),
    ]);
    echo "Created default admin: {$adminEmail}\n";
} else {
    echo "Admin already exists: {$adminEmail}\n";
}

// 1b. Seed superadmin user (superadmin / superadmin@imart.com / S@nds1@b)
$superEmail = 'superadmin@imart.com';
$stmtSuper = $pdo->prepare('SELECT id FROM admins WHERE email = ? LIMIT 1');
$stmtSuper->execute([$superEmail]);
if (!$stmtSuper->fetch()) {
    $insertSuper = $pdo->prepare('INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)');
    $insertSuper->execute([
        'Super Admin',
        $superEmail,
        password_hash('S@nds1@b', PASSWORD_DEFAULT),
    ]);
    echo "Created superadmin: {$superEmail}\n";
} else {
    $updateSuper = $pdo->prepare('UPDATE admins SET name = ?, password_hash = ? WHERE email = ?');
    $updateSuper->execute([
        'Super Admin',
        password_hash('S@nds1@b', PASSWORD_DEFAULT),
        $superEmail,
    ]);
    echo "Updated superadmin password: {$superEmail}\n";
}

// 2. Seed sample flight fares only if table is empty
$fareCount = (int)$pdo->query('SELECT COUNT(*) FROM flight_fares')->fetchColumn();
if ($fareCount === 0) {
    $vendors = $pdo->query('SELECT id, vendor_code FROM vendors')->fetchAll();
    $vMap = [];
    foreach ($vendors as $v) {
        $vMap[$v['vendor_code']] = (int)$v['id'];
    }

    $airlines = $pdo->query('SELECT id, airline_name FROM airlines')->fetchAll();
    $aMap = [];
    foreach ($airlines as $a) {
        $aMap[$a['airline_name']] = (int)$a['id'];
    }

    $sectors = $pdo->query('SELECT id, origin, destination FROM sectors')->fetchAll();
    $sMap = [];
    foreach ($sectors as $s) {
        $sMap[strtoupper($s['origin'] . '-' . $s['destination'])] = (int)$s['id'];
    }

    $today = date('Y-m-d');
    $tomorrow = date('Y-m-d', strtotime('+1 day'));
    $exampleDate = '2027-01-10';

    $samples = [
        // Today's fares - COCHIN to Bahrain (Vendor 1 margin 300 -> 10300, Vendor 2 margin 600 -> 10600, Vendor 3 margin 450 -> 11450)
        [$vMap['VND-001'], $sMap['COCHIN-BAHRAIN'], $aMap['IndiGo'], $today, '6E-1421', '09:30', 10000, 'INR', '3 Seats', 'WhatsApp morning update'],
        [$vMap['VND-002'], $sMap['COCHIN-BAHRAIN'], $aMap['Air India Express'], $today, 'IX-473', '14:15', 10000, 'INR', '2 Seats', 'Fixed group fare'],
        [$vMap['VND-003'], $sMap['COCHIN-BAHRAIN'], $aMap['Gulf Air'], $today, 'GF-271', '21:40', 11000, 'INR', 'Available', 'Direct flight'],

        // Today's fares - COCHIN to Dubai
        [$vMap['VND-001'], $sMap['COCHIN-DUBAI'], $aMap['Air India Express'], $today, 'IX-433', '07:50', 8900, 'INR', '4 Seats', 'Direct COK-DXB'],
        [$vMap['VND-002'], $sMap['COCHIN-DUBAI'], $aMap['IndiGo'], $today, '6E-1475', '18:20', 9200, 'INR', 'Available', 'Evening departure'],
        [$vMap['VND-003'], $sMap['COCHIN-DUBAI'], $aMap['Emirates'], $today, 'EK-531', '10:05', 12500, 'INR', '5 Seats', '30kg baggage'],

        // Today's fares - KOZHIKODE to Sharjah
        [$vMap['VND-001'], $sMap['KOZHIKODE-SHARJAH'], $aMap['Air Arabia'], $today, 'G9-455', '04:15', 8400, 'INR', '2 Seats', 'Non-stop'],
        [$vMap['VND-002'], $sMap['KOZHIKODE-SHARJAH'], $aMap['Air India Express'], $today, 'IX-351', '22:10', 8600, 'INR', 'Available', 'Late night'],

        // Today's fares - KANNUR to Doha
        [$vMap['VND-003'], $sMap['KANNUR-DOHA'], $aMap['IndiGo'], $today, '6E-1343', '02:55', 11200, 'INR', '3 Seats', 'Direct'],
        [$vMap['VND-001'], $sMap['KANNUR-DOHA'], $aMap['Air India Express'], $today, 'IX-773', '16:30', 10900, 'INR', '1 Seat Left', 'Call before confirm'],

        // Tomorrow's fares
        [$vMap['VND-001'], $sMap['COCHIN-BAHRAIN'], $aMap['IndiGo'], $tomorrow, '6E-1421', '09:30', 10200, 'INR', '4 Seats', 'WhatsApp update'],
        [$vMap['VND-002'], $sMap['COCHIN-DUBAI'], $aMap['flydubai'], $tomorrow, 'FZ-452', '12:45', 9400, 'INR', 'Available', 'Hand + check-in'],
        [$vMap['VND-003'], $sMap['COCHIN-RIYADH'], $aMap['Air India Express'], $tomorrow, 'IX-419', '20:00', 13500, 'INR', '2 Seats', 'Direct flight'],

        // 10-Jan-2027 (User's exact example!)
        [$vMap['VND-001'], $sMap['COCHIN-BAHRAIN'], $aMap['IndiGo'], $exampleDate, '6E-1421', '09:30', 10000, 'INR', '3 Seats', 'Vendor 1 base 10000 + margin 300 = 10300'],
        [$vMap['VND-002'], $sMap['COCHIN-BAHRAIN'], $aMap['Air India Express'], $exampleDate, 'IX-473', '14:15', 10000, 'INR', '4 Seats', 'Vendor 2 base 10000 + margin 600 = 10600'],
        [$vMap['VND-003'], $sMap['COCHIN-BAHRAIN'], $aMap['IndiGo'], $exampleDate, '6E-1425', '21:10', 11550, 'INR', 'Available', 'Vendor 3 base 11550 + margin 450 = 12000'],
        [$vMap['VND-001'], $sMap['COCHIN-DUBAI'], $aMap['Air Arabia'], $exampleDate, 'G9-426', '08:10', 9100, 'INR', 'Available', 'Promo fare'],
    ];

    $ins = $pdo->prepare('
        INSERT INTO flight_fares
          (vendor_id, sector_id, airline_id, travel_date, flight_number, departure_time, base_price, currency, seats_info, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ');

    foreach ($samples as $row) {
        $ins->execute($row);
    }
    echo "Inserted " . count($samples) . " sample flight fares.\n";
} else {
    echo "Flight fares already exist ({$fareCount} rows).\n";
}
