@echo off
title PKL UT untuk HP (tutup jendela ini untuk berhenti)
cd /d "%~dp0"
set "PHP=php"
for /d %%d in ("%~dp0..\..\..\bin\php\*") do if exist "%%d\php.exe" set "PHP=%%d\php.exe"
echo HP dan laptop harus memakai WiFi yang sama. Buka salah satu alamat ini di HP:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do for /f "tokens=1" %%b in ("%%a") do echo    http://%%b:8130
echo.
"%PHP%" -S 0.0.0.0:8130 -t public public/index.php >nul 2>&1
