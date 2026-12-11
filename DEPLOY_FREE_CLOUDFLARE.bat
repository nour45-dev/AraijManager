@echo off
chcp 65001 >nul
title Araij Manager Pro - 100%% Free Cloudflare Cloud Deployment
cd /d "%~dp0"
echo ================================================================
echo   سنتر الأرائج التعليمي - النشر السحابي المجاني مدى الحياة
echo   Cloudflare Workers + D1 Cloud SQLite + Live WebSockets ($0/mo)
echo ================================================================
echo.
node cloudflare/deploy-free.js
echo.
pause
