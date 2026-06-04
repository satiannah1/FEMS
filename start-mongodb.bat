@echo off
echo Starting MongoDB for TWZ Fire Safety System...
echo.

echo Checking if MongoDB service is running...
sc query MongoDB >nul 2>&1
if %errorlevel% == 0 (
    echo MongoDB service found. Starting...
    net start MongoDB
    if %errorlevel% == 0 (
        echo ✅ MongoDB service started successfully
        goto :start_server
    )
)

echo MongoDB service not found. Trying to start MongoDB manually...
echo Looking for MongoDB installation...

if exist "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" (
    echo Found MongoDB 7.0. Starting...
    start "MongoDB" "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath="C:\data\db"
    goto :wait_and_start
)

if exist "C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe" (
    echo Found MongoDB 6.0. Starting...
    start "MongoDB" "C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe" --dbpath="C:\data\db"
    goto :wait_and_start
)

if exist "C:\Program Files\MongoDB\Server\5.0\bin\mongod.exe" (
    echo Found MongoDB 5.0. Starting...
    start "MongoDB" "C:\Program Files\MongoDB\Server\5.0\bin\mongod.exe" --dbpath="C:\data\db"
    goto :wait_and_start
)

echo ❌ MongoDB not found. Please install MongoDB Community Server:
echo    https://www.mongodb.com/try/download/community
echo.
pause
exit /b 1

:wait_and_start
echo Waiting for MongoDB to start...
timeout /t 3 /nobreak >nul

:start_server
echo.
echo ✅ MongoDB should be running now!
echo Starting the API server...
cd server
node index.js