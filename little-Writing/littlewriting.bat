@echo off
cd /d "%~dp0"
echo Starting Little Writing...
start "" http://localhost:8080

where node >nul 2>nul
if %errorlevel%==0 (
  node server.js
  goto :end
)

where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8080
  goto :end
)

echo Error: Please install Node.js or Python to run the local server.
pause

:end
