@echo off
setlocal
pushd "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File ".\scripts\build.ps1"
set "result=%errorlevel%"
popd
if "%result%"=="0" (echo Done. Open the dist folder.) else (echo Build failed. See the error above.)
pause
exit /b %result%
