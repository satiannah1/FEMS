@echo off
echo Starting TWZ Ltd Fire Safety Management System...
echo.

echo Starting API Server on port 5000...
cd server
start cmd /c "npm run dev"

echo.
echo Waiting 3 seconds before starting documentation server...
timeout 3 > nul

echo Starting API Documentation Server on port 8000...
start cmd /c "npm run docs:dev"

echo.
echo Starting Frontend Development Server...
cd ..\client
start cmd /c "npm run dev"

echo.
echo ========================================
echo   TWZ Ltd Fire Safety System Started
echo ========================================
echo.
echo API Server:          http://localhost:5000
echo API Documentation:   http://localhost:8000
echo Frontend:            http://localhost:5173
echo.
echo Press any key to exit...
pause > nul