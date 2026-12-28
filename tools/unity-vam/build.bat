@echo off
rem Make a Virt-A-Mate asset from a section saved by Map Builder's "Export to VaM" (a .mbup file).
rem   build.bat "my street.mbup"    (or drop the file on it): the .assetbundle is written beside the file
rem Unity 2018.1.9f1, the version VaM runs on, is needed. UNITY says where, if not the usual place.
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
"%UNITY%" -batchmode -quit -projectPath "%~dp0project" -executeMethod BuildVam.Run -logFile "%TEMP%\mb-unity.log" -mbPack "%~f1" -mbOut "%OUT%" -mbName "%~n1"
if errorlevel 1 (
  echo It failed. Unity's log: %TEMP%\mb-unity.log
  exit /b 1
)
echo Done: %~dpn1.assetbundle
echo Put it in VaM's Custom\Assets folder.
