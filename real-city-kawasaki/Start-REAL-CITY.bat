@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || goto badpath
title REAL CITY - Local preview
set "openOption="
if /I "%~1"=="--no-open" set "openOption=--no-open"
echo REAL CITY 0.2.3 - Windows
echo Project folder
cd
if not exist "index.html" goto missing
if not exist "serve.py" goto missing
if not exist "vendor\three.min.js" goto missing
py -3 -c "import sys;sys.exit(sys.version_info < (3,9))" >nul 2>&1
if not errorlevel 1 goto usepy
python -c "import sys;sys.exit(sys.version_info < (3,9))" >nul 2>&1
if not errorlevel 1 goto usepython
echo Python 3.9+ was not detected. Opening browser-only mode.
echo Install Python from https://www.python.org/downloads/windows/ for the server.
if not exist "REAL-CITY-0.2.3-Play.html" goto missing
start "" "%CD%\REAL-CITY-0.2.3-Play.html"
popd
exit /b 0
:usepy
py -3 -X utf8 -B "serve.py" %openOption%
goto done
:usepython
python -X utf8 -B "serve.py" %openOption%
:done
set "rc=%errorlevel%"
if not "%rc%"=="0" pause
popd
exit /b %rc%
:missing
echo Please extract the entire ZIP into a new folder.
popd
:badpath
echo Cannot open the project directory.
pause
exit /b 1
