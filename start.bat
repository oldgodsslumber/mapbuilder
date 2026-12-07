@echo off
rem Starts the local server and opens Map Builder in Chrome.
cd /d "%~dp0"
start "" "http://localhost:8317"
node serve.mjs
