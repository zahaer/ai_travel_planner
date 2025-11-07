# Disable VMware Auto-Startup
# Run as Administrator

Write-Host "Disable VMware Auto-Startup" -ForegroundColor Cyan
Write-Host "===========================" -ForegroundColor Cyan
Write-Host ""

# Check admin privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run as Administrator!" -ForegroundColor Red
    exit
}

# 1. Disable VMware Services
Write-Host "[1] Disabling VMware Services..." -ForegroundColor Green
$services = Get-Service | Where-Object { $_.DisplayName -like "*vmware*" -or $_.Name -like "*vmware*" }
if ($services) {
    foreach ($service in $services) {
        if ($service.StartType -eq 'Automatic' -or $service.StartType -eq 'AutomaticDelayedStart') {
            Write-Host "  Disabling $($service.Name)..." -ForegroundColor Yellow
            try {
                Set-Service -Name $service.Name -StartupType Disabled -ErrorAction Stop
                Write-Host "    [OK] Disabled" -ForegroundColor Green
            } catch {
                Write-Host "    [ERROR] Failed: $_" -ForegroundColor Red
            }
        } else {
            Write-Host "  [SKIP] $($service.Name) is already $($service.StartType)" -ForegroundColor Cyan
        }
    }
} else {
    Write-Host "  [OK] No VMware services found" -ForegroundColor Green
}

# 2. Disable Scheduled Tasks
Write-Host "`n[2] Disabling VMware Scheduled Tasks..." -ForegroundColor Green
$tasks = Get-ScheduledTask | Where-Object { $_.TaskName -like "*vmware*" -or $_.TaskPath -like "*vmware*" }
if ($tasks) {
    foreach ($task in $tasks) {
        if ($task.Settings.Enabled) {
            Write-Host "  Disabling $($task.TaskName)..." -ForegroundColor Yellow
            try {
                Disable-ScheduledTask -TaskName $task.TaskName -TaskPath $task.TaskPath -ErrorAction Stop
                Write-Host "    [OK] Disabled" -ForegroundColor Green
            } catch {
                Write-Host "    [ERROR] Failed: $_" -ForegroundColor Red
            }
        } else {
            Write-Host "  [SKIP] $($task.TaskName) is already disabled" -ForegroundColor Cyan
        }
    }
} else {
    Write-Host "  [OK] No VMware scheduled tasks found" -ForegroundColor Green
}

# 3. Remove Registry Startup Items
Write-Host "`n[3] Removing Registry Startup Items..." -ForegroundColor Green
$regPaths = @(
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run"
)

$removedCount = 0
foreach ($path in $regPaths) {
    if (Test-Path $path) {
        $items = Get-ItemProperty $path -ErrorAction SilentlyContinue | 
            Get-Member -MemberType NoteProperty | 
            Where-Object { $_.Name -notlike "PS*" }
        
        foreach ($item in $items) {
            $value = (Get-ItemProperty $path).$($item.Name)
            if ($value -like "*vmware*") {
                Write-Host "  Removing $($item.Name) from $path..." -ForegroundColor Yellow
                try {
                    Remove-ItemProperty -Path $path -Name $item.Name -ErrorAction Stop
                    Write-Host "    [OK] Removed" -ForegroundColor Green
                    $removedCount++
                } catch {
                    Write-Host "    [ERROR] Failed: $_" -ForegroundColor Red
                }
            }
        }
    }
}

if ($removedCount -eq 0) {
    Write-Host "  [OK] No VMware registry items found" -ForegroundColor Green
}

# 4. Stop Currently Running VMware Processes
Write-Host "`n[4] Stopping Running VMware Processes..." -ForegroundColor Green
$vmwareProcesses = Get-Process -Name "*vmware*" -ErrorAction SilentlyContinue
if ($vmwareProcesses) {
    Write-Host "  Found $($vmwareProcesses.Count) process(es)" -ForegroundColor Cyan
    $response = Read-Host "  Do you want to stop them now? (Y/N)"
    if ($response -eq 'Y' -or $response -eq 'y') {
        foreach ($process in $vmwareProcesses) {
            Write-Host "    Stopping $($process.Name)..." -ForegroundColor Yellow
            try {
                Stop-Process -Id $process.Id -Force -ErrorAction Stop
                Write-Host "      [OK] Stopped" -ForegroundColor Green
            } catch {
                Write-Host "      [ERROR] Failed: $_" -ForegroundColor Red
            }
        }
    }
} else {
    Write-Host "  [OK] No VMware processes running" -ForegroundColor Green
}

# Summary
Write-Host "`n===========================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "===========================" -ForegroundColor Cyan
Write-Host ""
Write-Host "[OK] VMware auto-startup items have been disabled" -ForegroundColor Green
Write-Host ""
Write-Host "Note:" -ForegroundColor Yellow
Write-Host "  - VMware services are now disabled" -ForegroundColor White
Write-Host "  - Scheduled tasks are disabled" -ForegroundColor White
Write-Host "  - Registry startup items are removed" -ForegroundColor White
Write-Host ""
Write-Host "  VMware will NOT start automatically on next boot" -ForegroundColor Green
Write-Host "  You can still start it manually when needed" -ForegroundColor Cyan
Write-Host ""
Write-Host "IMPORTANT: Restart your computer for changes to take full effect" -ForegroundColor Red
Write-Host ""

