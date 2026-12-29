@echo off
title IMart Flight Pricing - PHP Backend (Port 8000)
cd /d "%~dp0backend"
echo Starting PHP API server at http://localhost:8000 ...
php -S localhost:8000
pause
