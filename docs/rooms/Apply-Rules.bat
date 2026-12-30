@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
py -3 -c "import sys; sys.exit(sys.version_info < (3,9))" >nul 2>&1
if errorlevel 1 goto python
py -3 -B -X utf8 apply.py
goto end
:python
python -B -X utf8 apply.py
:end
set "RESULT=%errorlevel%"
popd
pause
exit /b %RESULT%
