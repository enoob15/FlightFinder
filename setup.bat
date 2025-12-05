@echo off
title FlightFinder Setup
color 0A

echo.
echo  ============================================
echo   FlightFinder - Multi-Provider Flight Search
echo  ============================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js found: 
node --version

echo.
echo [1/3] Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [2/3] Setting up environment...
if not exist ".env" (
    copy .env.example .env >nul
    echo [INFO] Created .env file from template
    echo [INFO] Edit .env to add your API keys for real flight data
) else (
    echo [INFO] .env file already exists
)

echo.
echo [3/3] Setup complete!
echo.
echo  ============================================
echo   To start: npm start
echo   Then open: http://localhost:3000
echo  ============================================
echo.
pause
