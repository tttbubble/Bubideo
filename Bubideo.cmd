@echo off
setlocal
pushd "%~dp0"
"resources\node.exe" "resources\start.mjs"
if errorlevel 1 pause
popd
