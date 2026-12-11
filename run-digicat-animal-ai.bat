@echo off
setlocal
cd /d "%~dp0"
py -3.14 --version >nul 2>nul
if errorlevel 1 (
  echo Python 3.14 bulunamadi. Animal-AI 6.2 icin Python 3.14 gerekiyor.
  echo Python 3.14 kurulduktan sonra bu dosyayi yeniden calistir.
  pause
  exit /b 1
)
if not exist .venv py -3.14 -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
python -m pip install -r requirements-animal-ai.txt
python integrations\animal_ai\run_digicat.py
pause
