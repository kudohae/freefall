@echo off
title GitHub
cd /d "%~dp0"
node tools\upload.mjs
echo.
pause
