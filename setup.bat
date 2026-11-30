@echo off
echo ============================================
echo    ERP System - Setup Script
echo ============================================
echo.

echo [1/3] Installing Backend dependencies...
cd /d "d:\HR SYSTEM\backend"
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Backend npm install failed!
    pause
    exit /b 1
)
echo Backend dependencies installed successfully!
echo.

echo [2/3] Installing Frontend dependencies...
cd /d "d:\HR SYSTEM\frontend"
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Frontend npm install failed!
    pause
    exit /b 1
)
echo Frontend dependencies installed successfully!
echo.

echo [3/3] Seeding Database (requires MongoDB running)...
cd /d "d:\HR SYSTEM\backend"
call npm run seed
echo.

echo ============================================
echo    Setup Complete!
echo ============================================
echo.
echo To start the system:
echo   Backend:  cd "d:\HR SYSTEM\backend" then npm run dev
echo   Frontend: cd "d:\HR SYSTEM\frontend" then npm run dev
echo.
echo Default credentials:
echo   Admin: admin@erp.com / admin123
echo   HR:    hr@erp.com / hr1234
echo.
pause
