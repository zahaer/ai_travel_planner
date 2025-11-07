# Check Docker Desktop Status
Write-Host "Checking Docker Desktop Status..." -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
Write-Host "[1] Docker Process Status" -ForegroundColor Green
$dockerProcesses = Get-Process -Name "*docker*" -ErrorAction SilentlyContinue
if ($dockerProcesses) {
    Write-Host "  [OK] Docker processes are running" -ForegroundColor Green
    $dockerProcesses | Format-Table Name, Id, Path -AutoSize
} else {
    Write-Host "  [INFO] No Docker processes found" -ForegroundColor Yellow
}

# Check if Docker daemon is accessible
Write-Host "`n[2] Docker Daemon Check" -ForegroundColor Green
try {
    $dockerVersion = docker --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  [OK] Docker is accessible!" -ForegroundColor Green
        Write-Host "  $dockerVersion" -ForegroundColor Cyan
        
        Write-Host "`n[3] Testing Docker" -ForegroundColor Green
        $testResult = docker ps 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  [OK] Docker is working!" -ForegroundColor Green
            Write-Host "  Docker containers:" -ForegroundColor Cyan
            Write-Host $testResult
        } else {
            Write-Host "  [WARN] Docker command failed: $testResult" -ForegroundColor Yellow
        }
    } else {
        Write-Host "  [FAIL] Docker command failed: $dockerVersion" -ForegroundColor Red
    }
} catch {
    Write-Host "  [FAIL] Docker is not accessible: $_" -ForegroundColor Red
    Write-Host "  Docker Desktop may not be fully started yet" -ForegroundColor Yellow
}

# Check Docker Desktop UI
Write-Host "`n[4] Docker Desktop UI Status" -ForegroundColor Green
$dockerDesktop = Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
if ($dockerDesktop) {
    Write-Host "  [OK] Docker Desktop UI is running" -ForegroundColor Green
    Write-Host "  Process ID: $($dockerDesktop.Id)" -ForegroundColor Cyan
} else {
    Write-Host "  [INFO] Docker Desktop UI not found" -ForegroundColor Yellow
}

Write-Host ""

