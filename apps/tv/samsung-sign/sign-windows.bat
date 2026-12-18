@echo off
REM Signs TilawaSpace for Samsung TV. Double-click after finishing steps 1-3 in README.
set PROFILE=TilawaSpace
set TIZEN=C:\tizen-studio\tools\ide\bin\tizen.bat
if not exist "%TIZEN%" set TIZEN=%USERPROFILE%\tizen-studio\tools\ide\bin\tizen.bat
if not exist "%TIZEN%" (echo Tizen Studio not found. Install it first - see README.txt & pause & exit /b 1)
cd /d "%~dp0"
if exist TilawaSpace\TilawaSpace.wgt del TilawaSpace\TilawaSpace.wgt
call "%TIZEN%" package -t wgt -s %PROFILE% -- "%~dp0TilawaSpace"
if exist TilawaSpace\TilawaSpace.wgt (
  copy /y TilawaSpace\TilawaSpace.wgt TilawaSpace.wgt >nul
  echo.
  echo DONE: %~dp0TilawaSpace.wgt  -- upload this file in Seller Office, App Package page.
) else (
  echo FAILED - check that the certificate profile is named exactly "TilawaSpace" and is set Active.
)
pause
