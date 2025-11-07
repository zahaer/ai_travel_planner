# Reset Docker Desktop
# Run as Administrator

Write-Host "Docker Desktop Reset Tool" -ForegroundColor Cyan
Write-Host "=========================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

Write-Host "[1] Stopping Docker Desktop processes..." -ForegroundColor Green
$dockerProcesses = Get-Process -Name "*docker*" -ErrorAction SilentlyContinue
if ($dockerProcesses) {
    $dockerProcesses | Stop-Process -Force
    Write-Host "  [OK] Stopped $($dockerProcesses.Count) process(es)" -ForegroundColor Green
} else {
    Write-Host "  [INFO] No Docker processes found" -ForegroundColor Yellow
}

Write-Host "[2] Shutting down WSL..." -ForegroundColor Green
wsl --shutdown
Start-Sleep -Seconds 2
Write-Host "  [OK] WSL shutdown complete" -ForegroundColor Green

Write-Host "[3] Removing Docker Desktop WSL distributions..." -ForegroundColor Green
$distros = @("docker-desktop", "docker-desktop-data")
foreach ($distro in $distros) {
    $result = wsl --unregister $distro 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  [OK] Unregistered $distro" -ForegroundColor Green
    } else {
        Write-Host "  [INFO] $distro not found (already removed)" -ForegroundColor Yellow
    }
}

Write-Host "[4] Removing lock files..." -ForegroundColor Green
$lockFiles = @(
    "$env:LOCALAPPDATA\Docker\backend.lock",
    "$env:LOCALAPPDATA\Docker\run\*.pid"
)

foreach ($lockFile in $lockFiles) {
    if (Test-Path $lockFile) {
        Remove-Item -Force $lockFile -ErrorAction SilentlyContinue
        Write-Host "  [OK] Removed $lockFile" -ForegroundColor Green
    }
}

# Remove all files in run directory except directories
$runDir = "$env:LOCALAPPDATA\Docker\run"
if (Test-Path $runDir) {
    Get-ChildItem $runDir -File | Remove-Item -Force -ErrorAction SilentlyContinue
    Write-Host "  [OK] Cleaned run directory" -ForegroundColor Green
}

Write-Host "[5] Verifying virtualization status..." -ForegroundColor Green
$cpu = Get-CimInstance Win32_Processor
if ($cpu.VirtualizationFirmwareEnabled) {
    Write-Host "  [OK] CPU virtualization enabled" -ForegroundColor Green
} else {
    Write-Host "  [FAIL] CPU virtualization disabled" -ForegroundColor Red
}

$vmms = Get-Service vmms -ErrorAction SilentlyContinue
if ($vmms -and $vmms.Status -eq 'Running') {
    Write-Host "  [OK] VMMS service running" -ForegroundColor Green
} else {
    Write-Host "  [FAIL] VMMS service not running" -ForegroundColor Red
    Write-Host "  Attempting to start VMMS service..." -ForegroundColor Yellow
    try {
        Start-Service vmms
        Write-Host "  [OK] VMMS service started" -ForegroundColor Green
    } catch {
        Write-Host "  [ERROR] Failed to start VMMS: $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "=========================" -ForegroundColor Cyan
Write-Host "Reset complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Restart your computer (HIGHLY RECOMMENDED)" -ForegroundColor White
Write-Host "2. After restart, run Docker Desktop as Administrator" -ForegroundColor White
Write-Host "   Right-click 'Docker Desktop.exe' -> Run as administrator" -ForegroundColor White
Write-Host "3. Wait for Docker Desktop to start (may take 2-5 minutes)" -ForegroundColor White
Write-Host "4. Check Settings -> General -> Use WSL 2 based engine" -ForegroundColor White
Write-Host ""
Write-Host "If you want to start Docker Desktop now (without restart):" -ForegroundColor Yellow
Write-Host "  Start-Process -FilePath 'C:\Program Files\Docker\Docker\Docker Desktop.exe' -Verb RunAs" -ForegroundColor Cyan
Write-Host ""

$response = Read-Host "Do you want to start Docker Desktop now? (Y/N)"
if ($response -eq 'Y' -or $response -eq 'y') {
    Write-Host "Starting Docker Desktop as Administrator..." -ForegroundColor Green
    Start-Process -FilePath "C:\Program Files\Docker\Docker\Docker Desktop.exe" -Verb RunAs
    Write-Host "Docker Desktop is starting. Please wait..." -ForegroundColor Yellow
} else {
    Write-Host "Please restart your computer first, then start Docker Desktop as Administrator." -ForegroundColor Yellow
}

