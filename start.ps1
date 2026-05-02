# TieZ Local MQTT Server 启动脚本 (PowerShell)
$Host.UI.RawUI.WindowTitle = "TieZ Local MQTT Server"

Set-Location -Path $PSScriptRoot

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   TieZ Local MQTT Server" -ForegroundColor Cyan
Write-Host "   局域网剪贴板同步服务器" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查 Node.js
$nodeVersion = & node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[错误] 未检测到 Node.js，请先安装 Node.js" -ForegroundColor Red
    Write-Host "       下载地址: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "按 Enter 键退出"
    exit 1
}

Write-Host "[OK] Node.js 版本: $nodeVersion" -ForegroundColor Green
Write-Host ""

# 首次运行安装依赖
if (-not (Test-Path "node_modules")) {
    Write-Host "[INFO] 首次运行，正在安装依赖（可能需要 1-2 分钟）..." -ForegroundColor Yellow
    & npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[错误] 依赖安装失败" -ForegroundColor Red
        Read-Host "按 Enter 键退出"
        exit 1
    }
    Write-Host "[OK] 依赖安装完成" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "[OK] 依赖已安装" -ForegroundColor Green
    Write-Host ""
}

Write-Host "[INFO] 正在启动 MQTT 服务器..." -ForegroundColor Cyan
Write-Host "[INFO] 如果 Windows 防火墙弹窗，请点击【允许访问】" -ForegroundColor Cyan
Write-Host ""

try {
    & node index.js
} finally {
    Write-Host ""
    Write-Host "[INFO] 服务器已停止" -ForegroundColor Cyan
    Read-Host "按 Enter 键退出"
}