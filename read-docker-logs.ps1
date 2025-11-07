# Read Docker Desktop Logs
Write-Host "Reading Docker Desktop Logs..." -ForegroundColor Cyan
Write-Host "===============================" -ForegroundColor Cyan
Write-Host ""

# Check log directory
$logDir = "$env:LOCALAPPDATA\Docker\log"
if (Test-Path $logDir) {
    Write-Host "[1] Log directory found: $logDir" -ForegroundColor Green
    $logFiles = Get-ChildItem $logDir -Filter "*.log" -ErrorAction SilentlyContinue
    if ($logFiles) {
        Write-Host "  Found $($logFiles.Count) log file(s):" -ForegroundColor Yellow
        foreach ($file in $logFiles | Sort-Object LastWriteTime -Descending | Select-Object -First 3) {
            Write-Host "`n  === $($file.Name) (Last modified: $($file.LastWriteTime)) ===" -ForegroundColor Cyan
            Get-Content $file.FullName -Tail 30 -ErrorAction SilentlyContinue
        }
    } else {
        Write-Host "  No .log files found" -ForegroundColor Yellow
    }
} else {
    Write-Host "[1] Log directory not found" -ForegroundColor Yellow
}

# Check install log
Write-Host "`n[2] Install log:" -ForegroundColor Green
$installLog = "$env:LOCALAPPDATA\Docker\install-log.txt"
if (Test-Path $installLog) {
    Write-Host "  Found install log" -ForegroundColor Green
    Write-Host "  Last 30 lines:" -ForegroundColor Yellow
    Get-Content $installLog -Tail 30 -ErrorAction SilentlyContinue
} else {
    Write-Host "  Install log not found" -ForegroundColor Yellow
}

# Check reports log
Write-Host "`n[3] Reports log:" -ForegroundColor Green
$reportsLog = "$env:APPDATA\Docker\reports.log"
if (Test-Path $reportsLog) {
    Write-Host "  Found reports log" -ForegroundColor Green
    Write-Host "  Last 30 lines:" -ForegroundColor Yellow
    Get-Content $reportsLog -Tail 30 -ErrorAction SilentlyContinue
} else {
    Write-Host "  Reports log not found" -ForegroundColor Yellow
}

# Check backend.lock
Write-Host "`n[4] Backend lock file:" -ForegroundColor Green
$lockFile = "$env:LOCALAPPDATA\Docker\backend.lock"
if (Test-Path $lockFile) {
    Write-Host "  Lock file exists (Docker may be starting or crashed)" -ForegroundColor Yellow
    $lockContent = Get-Content $lockFile -ErrorAction SilentlyContinue
    if ($lockContent) {
        Write-Host "  Content: $lockContent" -ForegroundColor Cyan
    }
} else {
    Write-Host "  No lock file (Docker is not running)" -ForegroundColor Green
}

Write-Host ""

