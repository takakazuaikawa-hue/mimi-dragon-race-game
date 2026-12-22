@echo off
setlocal
node "%~dp0play_chapter5.cjs" --open --tour
if errorlevel 1 pause
