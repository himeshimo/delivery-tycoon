@echo off
setlocal EnableExtensions DisableDelayedExpansion
title REAL CITY Kawasaki 0.3.1
pushd "%~dp0" || exit /b 1
if not exist "city\index.html" goto incomplete
if not exist "serve.py" goto incomplete
echo REAL CITY 0.3.1 - Personal preview
echo Keep this window open while exploring. Press Ctrl+C to stop.
py -3 -B -c "import sys; sys.exit(sys.version_info < (3,9))" >nul 2>&1
if not errorlevel 1 goto usepy
python -B -c "import sys; sys.exit(sys.version_info < (3,9))" >nul 2>&1
if not errorlevel 1 goto usepython
echo Install Python 3.9 or newer from https://www.python.org/downloads/
goto failed
:usepy
py -3 -B "serve.py"
goto done
:usepython
python -B "serve.py"
:done
if errorlevel 1 goto failed
popd
exit /b 0
:incomplete
echo Extract the entire ZIP before starting REAL CITY.
:failed
pause
popd
exit /b 1
