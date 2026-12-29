# IMart Flight Pricing Application

A mobile-responsive flight pricing web application built with **ReactJS (Vite + Tailwind CSS)**, **PHP 8 REST API**, and **MySQL** (`imart_flight_charges`).

## Key Features

- **Public Open Link (`/`)**
  - No login required — share the URL directly with customers/agents.
  - Defaults to **today's date** with a quick horizontal date strip, calendar picker, and "All Upcoming Dates" mode.
  - Filter by **Sector**, **Airline**, or search text.
  - Automatically sorted from **lowest to highest price** with a "Best / Lowest Price" badge.
  - **Strict Privacy**: Never displays vendor names, codes, phone numbers, logos, base prices, or profit margins.
  - **Default White/Light Theme** with a one-click **Dark Theme** toggle.
- **Admin Panel (`/admin`)**
  - Manage **Vendors** (Compulsory: Name, Code, Mobile Number; Optional: Logo upload, Details) and **per-vendor ticket margin**.
  - Dynamic price calculation: `Display Price = Base Price + Vendor Margin` (e.g. `10000 + 300 = 10300` vs `10000 + 600 = 10600`).
  - Manage **Sectors** and **Airlines**.
  - Add/Edit/Delete **Flight Prices** received via WhatsApp.
  - **Mark as Booking Completed**: Instantly hides the booked fare from the public link so the **next least price** automatically moves to the top. Can be reopened anytime.

## Default Credentials

- **Database**: `imart_flight_charges` on `localhost:3306` (`root` / `S@nds1@b`)
- **Admin Login**: `admin@imart.com` / `Admin@123`

## How to Run Locally

1. Ensure MySQL (`mysql8` service) is running on `localhost:3306`.
2. Start the PHP backend server:
   - Double-click `start-backend.bat` (or run `cd backend && php -S localhost:8000`).
3. Start the React frontend server:
   - Double-click `start-frontend.bat` (or run `cd frontend && npm run dev`).
4. Open:
   - Public User View: `http://localhost:5173/`
   - Admin Panel: `http://localhost:5173/admin`

## Re-initializing the Database

```powershell
Get-Content backend\database\schema.sql -Raw | mysql -u root -pS@nds1@b -h localhost -P 3306
php backend\database\seed.php
```
