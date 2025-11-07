# Fix Hyper-V Network Configuration Issue
# Run as Administrator

Write-Host "Hyper-V Network Configuration Fix" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

# 1. Check Hyper-V module
Write-Host "[1] Checking Hyper-V module..." -ForegroundColor Green
if (Get-Module -ListAvailable -Name Hyper-V) {
    Write-Host "  [OK] Hyper-V module available" -ForegroundColor Green
    Import-Module Hyper-V -ErrorAction SilentlyContinue
} else {
    Write-Host "  [ERROR] Hyper-V module not found" -ForegroundColor Red
    Write-Host "  Please enable Hyper-V feature first" -ForegroundColor Yellow
    exit
}

# 2. Check existing virtual switches
Write-Host "`n[2] Checking existing virtual switches..." -ForegroundColor Green
$switches = Get-VMSwitch -ErrorAction SilentlyContinue
if ($switches) {
    Write-Host "  [INFO] Found $($switches.Count) virtual switch(es):" -ForegroundColor Cyan
    $switches | Format-Table Name, SwitchType, NetAdapterInterfaceDescription -AutoSize
    
    $externalSwitch = $switches | Where-Object { $_.SwitchType -eq 'External' }
    if ($externalSwitch) {
        Write-Host "  [OK] External virtual switch found" -ForegroundColor Green
    } else {
        Write-Host "  [WARN] No external virtual switch found" -ForegroundColor Yellow
    }
} else {
    Write-Host "  [WARN] No virtual switches found" -ForegroundColor Yellow
}

# 3. Check network adapters
Write-Host "`n[3] Checking network adapters..." -ForegroundColor Green
$adapters = Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' }
if ($adapters) {
    Write-Host "  [INFO] Found $($adapters.Count) active physical adapter(s):" -ForegroundColor Cyan
    $adapters | Select-Object Name, InterfaceDescription, Status | Format-Table -AutoSize
} else {
    Write-Host "  [WARN] No active physical adapters found" -ForegroundColor Yellow
}

# 4. Check DockerDesktopVM
Write-Host "`n[4] Checking DockerDesktopVM..." -ForegroundColor Green
try {
    $dockerVM = Get-VM -Name "DockerDesktopVM" -ErrorAction SilentlyContinue
    if ($dockerVM) {
        Write-Host "  [INFO] DockerDesktopVM found" -ForegroundColor Cyan
        Write-Host "  State: $($dockerVM.State)" -ForegroundColor Cyan
        
        # Check VM network adapter
        $vmAdapters = Get-VMNetworkAdapter -VMName "DockerDesktopVM" -ErrorAction SilentlyContinue
        if ($vmAdapters) {
            Write-Host "  Network adapters:" -ForegroundColor Cyan
            $vmAdapters | Format-Table Name, SwitchName, MacAddress -AutoSize
        } else {
            Write-Host "  [WARN] No network adapters found on DockerDesktopVM" -ForegroundColor Yellow
        }
        
        # Try to remove the VM if it's in a bad state
        if ($dockerVM.State -eq 'Off') {
            Write-Host "  [INFO] DockerDesktopVM is stopped" -ForegroundColor Cyan
        }
    } else {
        Write-Host "  [INFO] DockerDesktopVM not found (will be created by Docker Desktop)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [WARN] Could not check DockerDesktopVM: $_" -ForegroundColor Yellow
}

# 5. Try to create a default external switch if needed
Write-Host "`n[5] Checking if we need to create a virtual switch..." -ForegroundColor Green
$externalSwitch = Get-VMSwitch -ErrorAction SilentlyContinue | Where-Object { $_.SwitchType -eq 'External' }
if (-not $externalSwitch) {
    Write-Host "  [WARN] No external virtual switch found" -ForegroundColor Yellow
    Write-Host "  Docker Desktop needs an external virtual switch" -ForegroundColor Yellow
    
    $adapters = Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' }
    if ($adapters) {
        $adapter = $adapters | Select-Object -First 1
        Write-Host "  [INFO] Found adapter: $($adapter.Name)" -ForegroundColor Cyan
        
        $response = Read-Host "`nDo you want to create a virtual switch named 'DockerNAT'? (Y/N)"
        if ($response -eq 'Y' -or $response -eq 'y') {
            try {
                # Try to create an internal switch first (safer)
                Write-Host "  Creating internal switch 'DockerNAT'..." -ForegroundColor Yellow
                New-VMSwitch -Name "DockerNAT" -SwitchType Internal -ErrorAction Stop
                Write-Host "  [OK] Internal switch created" -ForegroundColor Green
                
                # Configure NAT
                Write-Host "  Configuring NAT..." -ForegroundColor Yellow
                $adapter = Get-NetAdapter -Name "vEthernet (DockerNAT)" -ErrorAction SilentlyContinue
                if ($adapter) {
                    $existingNat = Get-NetNat -Name "DockerNAT" -ErrorAction SilentlyContinue
                    if (-not $existingNat) {
                        New-NetIPAddress -IPAddress 192.168.0.1 -PrefixLength 24 -InterfaceIndex $adapter.ifIndex -ErrorAction SilentlyContinue
                        New-NetNat -Name "DockerNAT" -InternalIPInterfaceAddressPrefix "192.168.0.0/24" -ErrorAction SilentlyContinue
                        Write-Host "  [OK] NAT configured" -ForegroundColor Green
                    } else {
                        Write-Host "  [INFO] NAT already exists" -ForegroundColor Cyan
                    }
                }
            } catch {
                Write-Host "  [ERROR] Failed to create switch: $_" -ForegroundColor Red
                Write-Host "  You may need to create it manually in Hyper-V Manager" -ForegroundColor Yellow
            }
        }
    } else {
        Write-Host "  [ERROR] No active network adapters found" -ForegroundColor Red
        Write-Host "  Cannot create virtual switch automatically" -ForegroundColor Yellow
    }
} else {
    Write-Host "  [OK] External virtual switch exists" -ForegroundColor Green
}

# 6. Remove corrupted DockerDesktopVM if it exists
Write-Host "`n[6] Checking for corrupted DockerDesktopVM..." -ForegroundColor Green
try {
    $dockerVM = Get-VM -Name "DockerDesktopVM" -ErrorAction SilentlyContinue
    if ($dockerVM) {
        if ($dockerVM.State -ne 'Running') {
            Write-Host "  [INFO] DockerDesktopVM exists but is not running" -ForegroundColor Cyan
            
            $response = Read-Host "`nDo you want to remove the corrupted DockerDesktopVM? (Y/N)"
            if ($response -eq 'Y' -or $response -eq 'y') {
                try {
                    Remove-VM -Name "DockerDesktopVM" -Force
                    Write-Host "  [OK] DockerDesktopVM removed" -ForegroundColor Green
                    Write-Host "  Docker Desktop will create a new one on next start" -ForegroundColor Cyan
                } catch {
                    Write-Host "  [ERROR] Failed to remove: $_" -ForegroundColor Red
                }
            }
        }
    }
} catch {
    Write-Host "  [INFO] Could not check DockerDesktopVM" -ForegroundColor Yellow
}

# 7. Check Hyper-V services
Write-Host "`n[7] Checking Hyper-V services..." -ForegroundColor Green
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
                Write-Host "  [ERROR] Failed to start: $_" -ForegroundColor Red
            }
        }
    }
}

# Summary
Write-Host "`n=================================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "The error '序列不包含任何元素' usually means:" -ForegroundColor Yellow
Write-Host "  - Hyper-V cannot find a suitable virtual switch" -ForegroundColor White
Write-Host "  - DockerDesktopVM network configuration is corrupted" -ForegroundColor White
Write-Host ""
Write-Host "Solutions:" -ForegroundColor Yellow
Write-Host "1. Use WSL2 backend instead of Hyper-V:" -ForegroundColor White
Write-Host "   - Docker Desktop Settings -> General" -ForegroundColor Cyan
Write-Host "   - Check 'Use the WSL 2 based engine'" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Create a virtual switch manually:" -ForegroundColor White
Write-Host "   - Open Hyper-V Manager" -ForegroundColor Cyan
Write-Host "   - Virtual Switch Manager -> New virtual network switch" -ForegroundColor Cyan
Write-Host "   - Create an External or Internal switch" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. Remove corrupted DockerDesktopVM:" -ForegroundColor White
Write-Host "   - Run this script and choose to remove it" -ForegroundColor Cyan
Write-Host "   - Docker Desktop will create a new one" -ForegroundColor Cyan
Write-Host ""
Write-Host "4. RESTART YOUR COMPUTER after making changes" -ForegroundColor Red
Write-Host ""


