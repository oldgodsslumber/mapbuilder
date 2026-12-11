@echo off
rem Turn a detailed model (Hunyuan3D GLB, OBJ, FBX, PLY, STL) into a light Map Builder asset.
rem Drag a model onto this file, or run:  make-asset.bat model.glb --length 4.6 --replaces car
rem All options: see the top of asset_pipeline.py.
setlocal
set "BLENDER=%MB_BLENDER%"
if not defined BLENDER if exist "C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" set "BLENDER=C:\Program Files\Blender Foundation\Blender 5.1\blender.exe"
if not defined BLENDER if exist "C:\Program Files\Blender Foundation\Blender 4.5\blender.exe" set "BLENDER=C:\Program Files\Blender Foundation\Blender 4.5\blender.exe"
if not defined BLENDER set "BLENDER=blender"
if "%~1"=="" (
  echo Drag a model file onto make-asset.bat, or give its path.
  pause
  exit /b 1
)
"%BLENDER%" -b --factory-startup -P "%~dp0asset_pipeline.py" -- %*
pause
