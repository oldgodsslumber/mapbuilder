@echo off
rem Make a Unity 2018.1 asset bundle from a section saved by Map Builder's "Unity 18 export" (a .mbup file).
rem   build.bat "my street.mbup"    (or drop the file on it): the .assetbundle is written beside the file
rem Unity 2018.1.9f1 is needed. UNITY says where, if not the usual place.
setlocal
if "%~1"=="" (
  echo usage: build.bat ^<section.mbup^>
  exit /b 1
)
if "%UNITY%"=="" set "UNITY=C:\Program Files\Unity\Editor\Unity.exe"
if not exist "%UNITY%" (
  echo Unity was not found: %UNITY%
  exit /b 1
)
set "OUT=%~dp1."
where node >nul 2>nul && node "%~dp0port-shaders.mjs"
echo Building "%~n1" ...
"%UNITY%" -batchmode -quit -projectPath "%~dp0project" -executeMethod BuildSection.Run -logFile "%TEMP%\mb-unity.log" -mbPack "%~f1" -mbOut "%OUT%" -mbName "%~n1"
if errorlevel 1 (
  echo It failed. Unity's log: %TEMP%\mb-unity.log
  exit /b 1
)
echo Done: %~dpn1.assetbundle
echo It loads in apps that run on Unity 2018.1.
