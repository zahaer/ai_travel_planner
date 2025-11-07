# Enable Windows Hypervisor Platform
# Run as Administrator

Write-Host "Enabling Windows Hypervisor Platform" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

# Check current status
Write-Host "[1] Checking current status..." -ForegroundColor Green
$hypervisorPlatform = Get-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -ErrorAction SilentlyContinue

if ($hypervisorPlatform) {
    if ($hypervisorPlatform.State -eq 'Enabled') {
        Write-Host "  [OK] Windows Hypervisor Platform is already enabled" -ForegroundColor Green
        exit
    } else {
        Write-Host "  [INFO] Windows Hypervisor Platform is disabled" -ForegroundColor Yellow
    }
} else {
    Write-Host "  [WARN] Could not find HypervisorPlatform feature" -ForegroundColor Yellow
    Write-Host "  Trying alternative method..." -ForegroundColor Yellow
}

# Enable the feature
Write-Host "[2] Enabling Windows Hypervisor Platform..." -ForegroundColor Green
try {
    Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -All -NoRestart
    Write-Host "  [OK] Windows Hypervisor Platform enabled successfully" -ForegroundColor Green
    Write-Host ""
    Write-Host "IMPORTANT: You need to restart your computer for the changes to take effect!" -ForegroundColor Yellow
    Write-Host ""
    
    $response = Read-Host "Do you want to restart now? (Y/N)"
    if ($response -eq 'Y' -or $response -eq 'y') {
        Write-Host "Restarting computer in 10 seconds..." -ForegroundColor Yellow
        Start-Sleep -Seconds 10
        Restart-Computer
    } else {
        Write-Host "Please restart your computer manually, then try starting Docker Desktop." -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [ERROR] Failed to enable: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Alternative: Enable it manually:" -ForegroundColor Yellow
    Write-Host "1. Press Win+R, type 'optionalfeatures', press Enter" -ForegroundColor White
    Write-Host "2. Check 'Windows Hypervisor Platform'" -ForegroundColor White
    Write-Host "3. Click OK and restart" -ForegroundColor White
}

