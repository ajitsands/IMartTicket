-- IMart Flight Pricing Database Schema
-- Database: imart_flight_charges

CREATE DATABASE IF NOT EXISTS `imart_flight_charges`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `imart_flight_charges`;

CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vendors` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `vendor_name` VARCHAR(150) NOT NULL,
  `vendor_code` VARCHAR(50) NOT NULL UNIQUE,
  `mobile` VARCHAR(30) NOT NULL,
  `logo_path` VARCHAR(255) DEFAULT NULL,
  `color_hex` VARCHAR(10) NOT NULL DEFAULT '#6366f1',
  `margin_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `details` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `airlines` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `airline_name` VARCHAR(100) NOT NULL UNIQUE,
  `airline_code` VARCHAR(20) DEFAULT NULL,
  `logo_path` VARCHAR(255) DEFAULT NULL,
  `color_hex` VARCHAR(10) NOT NULL DEFAULT '#0284c7',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sectors` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `origin` VARCHAR(100) NOT NULL,
  `destination` VARCHAR(100) NOT NULL,
  `origin_code` VARCHAR(10) DEFAULT NULL,
  `destination_code` VARCHAR(10) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_sector` (`origin`, `destination`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `flight_fares` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `vendor_id` INT NOT NULL,
  `sector_id` INT NOT NULL,
  `airline_id` INT NOT NULL,
  `travel_date` DATE NOT NULL,
  `flight_number` VARCHAR(30) DEFAULT NULL,
  `departure_time` VARCHAR(20) DEFAULT NULL,
  `base_price` DECIMAL(10,2) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `seats_info` VARCHAR(50) DEFAULT NULL,
  `notes` VARCHAR(255) DEFAULT NULL,
  `booking_status` ENUM('available', 'completed') NOT NULL DEFAULT 'available',
  `completed_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_fares_date_status` (`travel_date`, `booking_status`),
  INDEX `idx_fares_sector_date` (`sector_id`, `travel_date`, `booking_status`),
  CONSTRAINT `fk_fares_vendor` FOREIGN KEY (`vendor_id`) REFERENCES `vendors` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_fares_sector` FOREIGN KEY (`sector_id`) REFERENCES `sectors` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_fares_airline` FOREIGN KEY (`airline_id`) REFERENCES `airlines` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `settings` (
  `setting_key` VARCHAR(100) NOT NULL PRIMARY KEY,
  `setting_value` TEXT DEFAULT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default application settings
INSERT IGNORE INTO `settings` (`setting_key`, `setting_value`) VALUES
('whatsapp_booking_number', '919895491290');

-- Seed default airlines
INSERT IGNORE INTO `airlines` (`airline_name`, `airline_code`, `color_hex`) VALUES
('IndiGo', '6E', '#1d4ed8'),
('Air India Express', 'IX', '#dc2626'),
('Air Arabia', 'G9', '#e11d48'),
('Gulf Air', 'GF', '#b45309'),
('Emirates', 'EK', '#b91c1c'),
('flydubai', 'FZ', '#ea580c');

-- Seed default sectors
INSERT IGNORE INTO `sectors` (`origin`, `destination`, `origin_code`, `destination_code`) VALUES
('COCHIN', 'Bahrain', 'COK', 'BAH'),
('COCHIN', 'Dubai', 'COK', 'DXB'),
('KOZHIKODE', 'Sharjah', 'CCJ', 'SHJ'),
('KANNUR', 'Doha', 'CNN', 'DOH'),
('COCHIN', 'Riyadh', 'COK', 'RUH');

-- Seed default vendors (with different margins and color codes for demonstration)
INSERT IGNORE INTO `vendors` (`vendor_name`, `vendor_code`, `mobile`, `color_hex`, `margin_amount`, `details`, `is_active`) VALUES
('SkyLine Travels', 'VND-001', '9847011223', '#0284c7', 300.00, 'WhatsApp Group: Gulf Direct Fares', 1),
('Horizon Air Desk', 'VND-002', '9895044556', '#7c3aed', 600.00, 'Contact: Rahul - Fixed series fares', 1),
('Al Noor Ticketing', 'VND-003', '9745077889', '#059669', 450.00, 'Instant confirmation via WhatsApp', 1);
