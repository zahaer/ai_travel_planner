# Comprehensive Docker Desktop Diagnosis
# Run as Administrator

Write-Host "Comprehensive Docker Desktop Diagnosis" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

# 1. Check Windows Version
Write-Host "[1] Windows Version Check" -ForegroundColor Green
$os = Get-CimInstance Win32_OperatingSystem
Write-Host "  OS: $($os.Caption)" -ForegroundColor Cyan
Write-Host "  Version: $($os.Version)" -ForegroundColor Cyan
Write-Host "  Build: $($os.BuildNumber)" -ForegroundColor Cyan

$buildNumber = [int]$os.BuildNumber
if ($buildNumber -lt 19041) {
    Write-Host "  [WARN] Windows 10 build $buildNumber may not fully support WSL2" -ForegroundColor Yellow
    Write-Host "  Recommended: Windows 10 build 19041+ or Windows 11" -ForegroundColor Yellow
} else {
    Write-Host "  [OK] Windows version is compatible" -ForegroundColor Green
}

# 2. Check CPU Virtualization
Write-Host "`n[2] CPU Virtualization Check" -ForegroundColor Green
$cpu = Get-CimInstance Win32_Processor
Write-Host "  CPU: $($cpu.Name)" -ForegroundColor Cyan
Write-Host "  Virtualization Enabled (BIOS): " -NoNewline
if ($cpu.VirtualizationFirmwareEnabled) {
    Write-Host "[OK]" -ForegroundColor Green
} else {
    Write-Host "[FAIL]" -ForegroundColor Red
}

# 3. Check Task Manager Virtualization Status
Write-Host "`n[3] Task Manager Virtualization Status" -ForegroundColor Green
Write-Host "  Please check Task Manager -> Performance -> CPU -> Virtualization" -ForegroundColor Yellow
Write-Host "  Should show: 'Virtualization: Enabled'" -ForegroundColor Yellow

# 4. Check All Windows Features
Write-Host "`n[4] Windows Features Check" -ForegroundColor Green
$requiredFeatures = @(
    @{Name="VirtualMachinePlatform"; Display="Virtual Machine Platform"; Required=$true},
    @{Name="Microsoft-Windows-Subsystem-Linux"; Display="Windows Subsystem for Linux"; Required=$true},
    @{Name="Containers"; Display="Containers"; Required=$true},
    @{Name="HypervisorPlatform"; Display="Windows Hypervisor Platform"; Required=$true},
    @{Name="Microsoft-Hyper-V-All"; Display="Hyper-V"; Required=$false}
)

$missingFeatures = @()
foreach ($featureInfo in $requiredFeatures) {
    $feature = Get-WindowsOptionalFeature -Online -FeatureName $featureInfo.Name -ErrorAction SilentlyContinue
    if ($feature) {
        $status = if ($feature.State -eq 'Enabled') { "[OK]" } else { "[FAIL]" }
        $color = if ($feature.State -eq 'Enabled') { "Green" } else { "Red" }
        Write-Host "  $($featureInfo.Display): $status" -ForegroundColor $color
        if ($feature.State -ne 'Enabled' -and $featureInfo.Required) {
            $missingFeatures += $featureInfo
        }
    } else {
        Write-Host "  $($featureInfo.Display): [NOT FOUND]" -ForegroundColor Yellow
        if ($featureInfo.Required) {
            $missingFeatures += $featureInfo
        }
    }
}

if ($missingFeatures.Count -gt 0) {
    Write-Host "`n  [ACTION REQUIRED] Missing required features:" -ForegroundColor Red
    foreach ($feature in $missingFeatures) {
        Write-Host "    - $($feature.Display)" -ForegroundColor Yellow
        Write-Host "      Enable with: Enable-WindowsOptionalFeature -Online -FeatureName $($feature.Name) -All" -ForegroundColor Cyan
    }
}

# 5. Check Hyper-V Services
Write-Host "`n[5] Hyper-V Services Check" -ForegroundColor Green
$services = @("vmms", "vmcompute", "vmicheartbeat", "vmicshutdown", "vmictimesync")
foreach ($serviceName in $services) {
    $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
    if ($service) {
        $status = if ($service.Status -eq 'Running') { "[RUNNING]" } else { "[STOPPED]" }
        $color = if ($service.Status -eq 'Running') { "Green" } else { "Yellow" }
        Write-Host "  $serviceName : $status" -ForegroundColor $color
    } else {
        Write-Host "  $serviceName : [NOT FOUND]" -ForegroundColor Yellow
    }
}

# 6. Check System Info
Write-Host "`n[6] System Virtualization Info" -ForegroundColor Green
$systemInfo = systeminfo | Select-String "Hyper-V"
if ($systemInfo) {
    Write-Host "  $systemInfo" -ForegroundColor Cyan
} else {
    Write-Host "  [WARN] No Hyper-V info found" -ForegroundColor Yellow
}

# 7. Check WSL Status
Write-Host "`n[7] WSL Status Check" -ForegroundColor Green
try {
    $wslStatus = wsl --status 2>&1
    Write-Host "  WSL Status:" -ForegroundColor Cyan
    Write-Host $wslStatus
    if ($wslStatus -match "2") {
        Write-Host "  [OK] WSL2 is the default version" -ForegroundColor Green
    } else {
        Write-Host "  [WARN] WSL2 may not be set as default" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [ERROR] Could not check WSL status" -ForegroundColor Red
}

# 8. Check for Conflicting Virtualization Software
Write-Host "`n[8] Conflicting Software Check" -ForegroundColor Green
$conflictingSoftware = @(
    @{Name="vmware"; Display="VMware"},
    @{Name="virtualbox"; Display="VirtualBox"},
    @{Name="qemu"; Display="QEMU"},
    @{Name="hyper-v"; Display="Hyper-V Manager"}
)

$foundConflicts = @()
foreach ($software in $conflictingSoftware) {
    $process = Get-Process -Name "*$($software.Name)*" -ErrorAction SilentlyContinue
    if ($process) {
        Write-Host "  [WARN] $($software.Display) is running" -ForegroundColor Yellow
        $foundConflicts += $software.Display
    }
}

# Check installed programs
$installedPrograms = Get-ItemProperty HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* -ErrorAction SilentlyContinue | 
    Where-Object { $_.DisplayName -like "*VMware*" -or $_.DisplayName -like "*VirtualBox*" -or $_.DisplayName -like "*QEMU*" }

if ($installedPrograms) {
    Write-Host "  [INFO] Found virtualization software:" -ForegroundColor Yellow
    foreach ($program in $installedPrograms) {
        Write-Host "    - $($program.DisplayName)" -ForegroundColor Cyan
    }
    Write-Host "  [TIP] Try disabling or uninstalling conflicting software temporarily" -ForegroundColor Yellow
}

# 9. Check Docker Desktop Installation
Write-Host "`n[9] Docker Desktop Installation Check" -ForegroundColor Green
$dockerPaths = @(
    "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
    "${env:ProgramFiles(x86)}\Docker\Docker\Docker Desktop.exe",
    "$env:LOCALAPPDATA\Programs\Docker\Docker\Docker Desktop.exe"
)

$dockerFound = $false
foreach ($path in $dockerPaths) {
    if (Test-Path $path) {
        Write-Host "  [OK] Docker Desktop found at: $path" -ForegroundColor Green
        $version = (Get-Item $path).VersionInfo.FileVersion
        Write-Host "  Version: $version" -ForegroundColor Cyan
        $dockerFound = $true
        break
    }
}

if (-not $dockerFound) {
    Write-Host "  [ERROR] Docker Desktop not found" -ForegroundColor Red
}

# 10. Check Docker Desktop Processes
Write-Host "`n[10] Docker Desktop Processes" -ForegroundColor Green
$dockerProcesses = Get-Process -Name "*docker*" -ErrorAction SilentlyContinue
if ($dockerProcesses) {
    Write-Host "  [INFO] Docker processes running:" -ForegroundColor Yellow
    $dockerProcesses | Format-Table Name, Id, Path -AutoSize
} else {
    Write-Host "  [INFO] No Docker processes running" -ForegroundColor Yellow
}

# 11. Check Docker Desktop Logs
Write-Host "`n[11] Docker Desktop Logs" -ForegroundColor Green
$logDir = "$env:LOCALAPPDATA\Docker\log"
if (Test-Path $logDir) {
    $logFiles = Get-ChildItem $logDir -Filter "*.log" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($logFiles) {
        Write-Host "  Latest log: $($logFiles.Name)" -ForegroundColor Cyan
        Write-Host "  Last 10 lines:" -ForegroundColor Yellow
        Get-Content $logFiles.FullName -Tail 10 -ErrorAction SilentlyContinue
    } else {
        Write-Host "  [INFO] No log files found" -ForegroundColor Yellow
    }
} else {
    Write-Host "  [INFO] Log directory not found" -ForegroundColor Yellow
}

# 12. Check Windows Event Logs
Write-Host "`n[12] Recent Docker-Related Errors" -ForegroundColor Green
try {
    $errors = Get-WinEvent -LogName Application -MaxEvents 50 -ErrorAction SilentlyContinue | 
        Where-Object { 
            ($_.ProviderName -like "*Docker*" -or $_.Message -like "*Docker*" -or $_.Message -like "*virtualization*" -or $_.Message -like "*WSL*") -and 
            $_.LevelDisplayName -eq 'Error' 
        } | Select-Object -First 5
    
    if ($errors) {
        Write-Host "  [FOUND] Recent errors:" -ForegroundColor Red
        foreach ($error in $errors) {
            Write-Host "    [$($error.TimeCreated)] $($error.Message.Substring(0, [Math]::Min(150, $_.Message.Length)))..." -ForegroundColor Yellow
        }
    } else {
        Write-Host "  [OK] No recent Docker-related errors found" -ForegroundColor Green
    }
} catch {
    Write-Host "  [WARN] Could not check event logs" -ForegroundColor Yellow
}

# 13. Check Registry for Virtualization Settings
Write-Host "`n[13] Registry Virtualization Settings" -ForegroundColor Green
$regPath = "HKLM:\SYSTEM\CurrentControlSet\Services\vmms"
if (Test-Path $regPath) {
    Write-Host "  [OK] VMMS registry key exists" -ForegroundColor Green
} else {
    Write-Host "  [WARN] VMMS registry key not found" -ForegroundColor Yellow
}

# 14. Check if running in VM
Write-Host "`n[14] Running in Virtual Machine Check" -ForegroundColor Green
$isVM = $false
try {
    $computerSystem = Get-CimInstance Win32_ComputerSystem
    if ($computerSystem.Model -like "*Virtual*" -or $computerSystem.Manufacturer -like "*VMware*" -or $computerSystem.Manufacturer -like "*Microsoft Corporation*") {
        $isVM = $true
        Write-Host "  [WARN] System may be running in a VM" -ForegroundColor Yellow
        Write-Host "  Model: $($computerSystem.Model)" -ForegroundColor Cyan
        Write-Host "  Manufacturer: $($computerSystem.Manufacturer)" -ForegroundColor Cyan
        Write-Host "  [TIP] Nested virtualization may need to be enabled" -ForegroundColor Yellow
    } else {
        Write-Host "  [OK] Running on physical hardware" -ForegroundColor Green
    }
} catch {
    Write-Host "  [WARN] Could not determine" -ForegroundColor Yellow
}

# Summary
Write-Host "`n=======================================" -ForegroundColor Cyan
Write-Host "Diagnosis Summary" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan

$issues = @()

if (-not $cpu.VirtualizationFirmwareEnabled) {
    $issues += "CPU virtualization not enabled in BIOS"
}

if ($missingFeatures.Count -gt 0) {
    $issues += "$($missingFeatures.Count) Windows feature(s) not enabled"
}

if ($buildNumber -lt 19041) {
    $issues += "Windows version may be too old"
}

if ($foundConflicts.Count -gt 0) {
    $issues += "Conflicting virtualization software detected"
}

if ($issues.Count -eq 0) {
    Write-Host "`n[OK] All basic checks passed!" -ForegroundColor Green
    Write-Host "`nIf Docker Desktop still fails, try:" -ForegroundColor Yellow
    Write-Host "1. Completely uninstall and reinstall Docker Desktop" -ForegroundColor White
    Write-Host "2. Check Docker Desktop version (try latest version)" -ForegroundColor White
    Write-Host "3. Try Docker Desktop with Hyper-V backend instead of WSL2" -ForegroundColor White
    Write-Host "4. Check if Windows updates are pending" -ForegroundColor White
    Write-Host "5. Contact Docker support with these logs" -ForegroundColor White
} else {
    Write-Host "`n[ISSUES FOUND]:" -ForegroundColor Red
    foreach ($issue in $issues) {
        Write-Host "  - $issue" -ForegroundColor Yellow
    }
}

Write-Host ""

