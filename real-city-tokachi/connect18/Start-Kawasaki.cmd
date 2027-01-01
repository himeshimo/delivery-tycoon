@echo off
setlocal DisableDelayedExpansion
title REAL CITY - TOKACHI to KAWASAKI
cd /d "%SystemRoot%\System32" || exit /b 1
set "mode=--launch"
if /i "%~1"=="--check" set "mode=--check"
py.exe -3 -I -B -c "import sys; sys.exit(sys.version_info[:2] < (3,11))" >nul 2>&1
if errorlevel 1 (
  python.exe -I -B -X utf8 "%~dp0start.py" %mode%
) else (
  py.exe -3 -I -B -X utf8 "%~dp0start.py" %mode%
)
if not errorlevel 1 exit /b 0
echo Check Python 3.11+, the TOKACHI HTML and the extracted Kawasaki city folder.
if "%mode%"=="--launch" pause
exit /b 1
