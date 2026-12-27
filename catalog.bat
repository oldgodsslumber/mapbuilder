@echo off
rem Opens the catalog (everything Map Builder has) and the queue of what to build next.
cd /d "%~dp0"
node tools\catalog-server.mjs --open
if errorlevel 1 pause
