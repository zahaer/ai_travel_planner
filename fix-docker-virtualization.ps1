# Docker Virtualization Fix Script
# Run as Administrator

Write-Host "Docker Virtualization Fix Tool" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

Write-Host "[1] Checking virtualization status..." -ForegroundColor Green
$cpu = Get-CimInstance Win32_Processor
if ($cpu.VirtualizationFirmwareEnabled) {
    Write-Host "  [OK] CPU virtualization enabled" -ForegroundColor Green
} else {
    Write-Host "  [FAIL] CPU virtualization disabled in BIOS" -ForegroundColor Red
    exit
}

Write-Host "[2] Checking VMMS service..." -ForegroundColor Green
$vmms = Get-Service vmms -ErrorAction SilentlyContinue
if ($vmms -and $vmms.Status -eq 'Running') {
    Write-Host "  [OK] VMMS service is running" -ForegroundColor Green
} else {
    Write-Host "  [FAIL] VMMS service not running" -ForegroundColor Red
    exit
}

Write-Host "[3] Checking Windows features..." -ForegroundColor Green
$features = @(
    @{Name="VirtualMachinePlatform"; Display="虚拟机平台"},
    @{Name="Microsoft-Windows-Subsystem-Linux"; Display="Windows 子系统 Linux"},
    @{Name="Containers"; Display="容器"},
    @{Name="HypervisorPlatform"; Display="Windows 虚拟机监控程序平台"}
)
$allEnabled = $true
foreach ($featureInfo in $features) {
    $feature = Get-WindowsOptionalFeature -Online -FeatureName $featureInfo.Name -ErrorAction SilentlyContinue
    if ($feature -and $feature.State -eq 'Enabled') {
        Write-Host "  [OK] $($featureInfo.Display) enabled" -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] $($featureInfo.Display) not enabled" -ForegroundColor Red
        $allEnabled = $false
    }
}

if (-not $allEnabled) {
    Write-Host "[ERROR] Some features are missing. Please enable them first." -ForegroundColor Red
    exit
}

Write-Host "[4] Updating WSL2..." -ForegroundColor Green
try {
    wsl --update
    Write-Host "  [OK] WSL2 updated" -ForegroundColor Green
} catch {
    Write-Host "  [WARN] WSL update failed: $_" -ForegroundColor Yellow
}

Write-Host "[5] Setting WSL2 as default..." -ForegroundColor Green
try {
    wsl --set-default-version 2
    Write-Host "  [OK] WSL2 set as default" -ForegroundColor Green
} catch {
    Write-Host "  [WARN] Failed to set WSL2 default: $_" -ForegroundColor Yellow
}

Write-Host "[6] Shutting down WSL..." -ForegroundColor Green
wsl --shutdown
Start-Sleep -Seconds 2
Write-Host "  [OK] WSL shutdown complete" -ForegroundColor Green

Write-Host "[7] Checking Docker Desktop WSL distributions..." -ForegroundColor Green
$dockerDistros = @("docker-desktop", "docker-desktop-data")
foreach ($distro in $dockerDistros) {
    $exists = wsl -l -v | Select-String $distro
    if ($exists) {
        Write-Host "  [OK] $distro found" -ForegroundColor Green
    } else {
        Write-Host "  [INFO] $distro not found (will be created by Docker Desktop)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Fix complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Restart your computer (recommended)" -ForegroundColor White
Write-Host "2. Start Docker Desktop as Administrator" -ForegroundColor White
Write-Host "3. Go to Settings > General" -ForegroundColor White
Write-Host "4. Ensure Use the WSL 2 based engine is checked" -ForegroundColor White
Write-Host ""
Write-Host "If still not working, try:" -ForegroundColor Yellow
Write-Host "  wsl --unregister docker-desktop" -ForegroundColor Cyan
Write-Host "  wsl --unregister docker-desktop-data" -ForegroundColor Cyan
Write-Host "  Then restart Docker Desktop" -ForegroundColor White
Write-Host ""
