@echo off
setlocal
node "%~dp0play_chapter5.cjs" --open --ruins
if errorlevel 1 pause
