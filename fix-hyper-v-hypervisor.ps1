# Fix Hyper-V Hypervisor Issue
# Run as Administrator

Write-Host "Hyper-V Hypervisor Fix Tool" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

# 1. Check if VMware is still running
Write-Host "[1] Checking for conflicting software..." -ForegroundColor Green
$vmwareProcesses = Get-Process -Name "*vmware*" -ErrorAction SilentlyContinue
if ($vmwareProcesses) {
    Write-Host "  [WARN] VMware processes are still running!" -ForegroundColor Red
    Write-Host "  Please close VMware completely before continuing." -ForegroundColor Yellow
    Write-Host "  Found processes:" -ForegroundColor Yellow
    $vmwareProcesses | Format-Table Name, Id -AutoSize
    Write-Host ""
    $response = Read-Host "Do you want to stop VMware processes now? (Y/N)"
    if ($response -eq 'Y' -or $response -eq 'y') {
        $vmwareProcesses | Stop-Process -Force
        Write-Host "  [OK] VMware processes stopped" -ForegroundColor Green
    } else {
        Write-Host "  [ERROR] Please close VMware manually and run this script again" -ForegroundColor Red
        exit
    }
} else {
    Write-Host "  [OK] No conflicting processes found" -ForegroundColor Green
}

# 2. Check Hyper-V services
Write-Host "`n[2] Checking Hyper-V services..." -ForegroundColor Green
$services = @("vmms", "vmcompute")
foreach ($serviceName in $services) {
    $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
    if ($service) {
        if ($service.Status -eq 'Running') {
            Write-Host "  [OK] $serviceName is running" -ForegroundColor Green
        } else {
            Write-Host "  [WARN] $serviceName is stopped, starting..." -ForegroundColor Yellow
            try {
                Start-Service $serviceName
                Write-Host "  [OK] $serviceName started" -ForegroundColor Green
            } catch {
                Write-Host "  [ERROR] Failed to start $serviceName : $_" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "  [ERROR] $serviceName not found" -ForegroundColor Red
    }
}

# 3. Check hypervisor launch type
Write-Host "`n[3] Checking Hypervisor launch type..." -ForegroundColor Green
$bcdOutput = bcdedit /enum | Select-String "hypervisorlaunchtype"
if ($bcdOutput) {
    Write-Host "  Current setting:" -ForegroundColor Cyan
    Write-Host "  $bcdOutput" -ForegroundColor Cyan
    
    if ($bcdOutput -match "auto") {
        Write-Host "  [OK] Hypervisor launch type is set to auto" -ForegroundColor Green
    } else {
        Write-Host "  [WARN] Hypervisor launch type is not set to auto" -ForegroundColor Yellow
        Write-Host "  Setting to auto..." -ForegroundColor Yellow
        try {
            bcdedit /set hypervisorlaunchtype auto
            Write-Host "  [OK] Hypervisor launch type set to auto" -ForegroundColor Green
            Write-Host "  [IMPORTANT] You need to restart your computer for this to take effect!" -ForegroundColor Yellow
        } catch {
            Write-Host "  [ERROR] Failed to set hypervisor launch type: $_" -ForegroundColor Red
        }
    }
} else {
    Write-Host "  [WARN] Could not find hypervisorlaunchtype setting" -ForegroundColor Yellow
    Write-Host "  Setting to auto..." -ForegroundColor Yellow
    try {
        bcdedit /set hypervisorlaunchtype auto
        Write-Host "  [OK] Hypervisor launch type set to auto" -ForegroundColor Green
        Write-Host "  [IMPORTANT] You need to restart your computer for this to take effect!" -ForegroundColor Yellow
    } catch {
        Write-Host "  [ERROR] Failed to set hypervisor launch type: $_" -ForegroundColor Red
    }
}

# 4. Check if hypervisor is actually running
Write-Host "`n[4] Checking if hypervisor is running..." -ForegroundColor Green
$systemInfo = systeminfo | Select-String "Hyper-V"
if ($systemInfo) {
    Write-Host "  System info:" -ForegroundColor Cyan
    Write-Host "  $systemInfo" -ForegroundColor Cyan
    
    if ($systemInfo -match "是|Yes") {
        Write-Host "  [OK] Hypervisor appears to be running" -ForegroundColor Green
    } else {
        Write-Host "  [WARN] Hypervisor may not be running" -ForegroundColor Yellow
    }
} else {
    Write-Host "  [WARN] Could not determine hypervisor status" -ForegroundColor Yellow
}

# 5. Check DockerDesktopVM
Write-Host "`n[5] Checking DockerDesktopVM..." -ForegroundColor Green
try {
    $vm = Get-VM -Name "DockerDesktopVM" -ErrorAction SilentlyContinue
    if ($vm) {
        Write-Host "  [INFO] DockerDesktopVM found" -ForegroundColor Cyan
        Write-Host "  State: $($vm.State)" -ForegroundColor Cyan
        
        if ($vm.State -eq 'Running') {
            Write-Host "  [OK] DockerDesktopVM is running" -ForegroundColor Green
        } else {
            Write-Host "  [WARN] DockerDesktopVM is not running" -ForegroundColor Yellow
            Write-Host "  Attempting to start..." -ForegroundColor Yellow
            try {
                Start-VM -Name "DockerDesktopVM"
                Write-Host "  [OK] DockerDesktopVM started" -ForegroundColor Green
            } catch {
                Write-Host "  [ERROR] Failed to start DockerDesktopVM: $_" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "  [INFO] DockerDesktopVM not found (will be created by Docker Desktop)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [WARN] Could not check DockerDesktopVM: $_" -ForegroundColor Yellow
}

# 6. Check privileged helper service
Write-Host "`n[6] Checking Docker privileged helper service..." -ForegroundColor Green
$dockerService = Get-Service -Name "com.docker.service" -ErrorAction SilentlyContinue
if ($dockerService) {
    Write-Host "  [INFO] Docker service found" -ForegroundColor Cyan
    Write-Host "  State: $($dockerService.Status)" -ForegroundColor Cyan
    
    if ($dockerService.Status -eq 'Running') {
        Write-Host "  [OK] Docker service is running" -ForegroundColor Green
    } else {
        Write-Host "  [WARN] Docker service is stopped, starting..." -ForegroundColor Yellow
        try {
            Start-Service -Name "com.docker.service"
            Write-Host "  [OK] Docker service started" -ForegroundColor Green
        } catch {
            Write-Host "  [ERROR] Failed to start Docker service: $_" -ForegroundColor Red
        }
    }
} else {
    Write-Host "  [INFO] Docker service not found (may be created on first start)" -ForegroundColor Yellow
}

# Summary
Write-Host "`n============================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. RESTART YOUR COMPUTER (required if hypervisorlaunchtype was changed)" -ForegroundColor Red
Write-Host "2. Make sure VMware is completely closed" -ForegroundColor White
Write-Host "3. After restart, start Docker Desktop as Administrator" -ForegroundColor White
Write-Host "4. If using Hyper-V backend, ensure VMware is not running" -ForegroundColor White
Write-Host ""
Write-Host "Alternative: Use WSL2 backend instead of Hyper-V" -ForegroundColor Yellow
Write-Host "  - Go to Docker Desktop Settings -> General" -ForegroundColor White
Write-Host "  - Check 'Use the WSL 2 based engine'" -ForegroundColor White
Write-Host "  - This may work better with VMware installed" -ForegroundColor White
Write-Host ""

