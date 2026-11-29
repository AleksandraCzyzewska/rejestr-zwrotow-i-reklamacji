@echo off
rem Uruchamia lokalny serwer i otwiera aplikacje w przegladarce.
cd /d "%~dp0"
set PORT=8000

set PY=
python --version >nul 2>&1 && set PY=python
if not defined PY ( py --version >nul 2>&1 && set PY=py )
if not defined PY (
  echo Nie znaleziono Pythona. Zainstaluj go ze strony python.org/downloads
  echo i zaznacz "Add python.exe to PATH". Potem uruchom ten plik ponownie.
  pause
  exit /b 1
)

echo Aplikacja dziala pod adresem http://localhost:%PORT%
echo Nie zamykaj tego okna podczas pracy. Aby zakonczyc, zamknij to okno.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%"
%PY% -m http.server %PORT%
pause
