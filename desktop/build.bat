@echo off
cd /d "%~dp0"
echo [1/3] Checking Python...
python --version || (echo Python 3.10+ is required: https://www.python.org/downloads/ & pause & exit /b 1)
if not exist .venv python -m venv .venv
call .venv\Scripts\activate.bat
echo [2/3] Installing packages...
python -m pip install --upgrade pip
pip install -r requirements.txt pyinstaller || (pause & exit /b 1)
echo [3/3] Building exe...
pyinstaller --noconfirm --clean --onefile --windowed --name SpriteAnimChecker --icon app.ico main.py || (pause & exit /b 1)
echo.
echo Done: dist\SpriteAnimChecker.exe
explorer dist
pause
