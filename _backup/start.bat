@echo off
title FlightFinder Server
color 0B

echo.
echo  Starting FlightFinder Server...
echo.

if not exist "node_modules" (
    echo Dependencies not installed. Running setup...
    call setup.bat
)

node server.js
pause
