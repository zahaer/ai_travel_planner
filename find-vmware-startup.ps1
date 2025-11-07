# Find VMware Startup Items
# Run as Administrator for full access

Write-Host "Finding VMware Startup Items" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host ""

# 1. Check Task Manager Startup Apps
Write-Host "[1] Checking Task Manager Startup Apps..." -ForegroundColor Green
$startupApps = Get-CimInstance Win32_StartupCommand | Where-Object { $_.Command -like "*vmware*" -or $_.Name -like "*vmware*" }
if ($startupApps) {
    Write-Host "  [FOUND] VMware in startup apps:" -ForegroundColor Yellow
    $startupApps | Format-Table Name, Command, Location -AutoSize
} else {
    Write-Host "  [OK] No VMware in startup apps" -ForegroundColor Green
}

# 2. Check Windows Services
Write-Host "`n[2] Checking Windows Services..." -ForegroundColor Green
$services = Get-Service | Where-Object { $_.DisplayName -like "*vmware*" -or $_.Name -like "*vmware*" }
if ($services) {
    Write-Host "  [FOUND] VMware services:" -ForegroundColor Yellow
    $services | Format-Table Name, DisplayName, Status, StartType -AutoSize
    
    $autoServices = $services | Where-Object { $_.StartType -eq 'Automatic' -or $_.StartType -eq 'AutomaticDelayedStart' }
    if ($autoServices) {
        Write-Host "  [WARN] These services start automatically:" -ForegroundColor Red
        $autoServices | Format-Table Name, DisplayName, StartType -AutoSize
    }
} else {
    Write-Host "  [OK] No VMware services found" -ForegroundColor Green
}

# 3. Check Scheduled Tasks
Write-Host "`n[3] Checking Scheduled Tasks..." -ForegroundColor Green
$tasks = Get-ScheduledTask | Where-Object { $_.TaskName -like "*vmware*" -or $_.TaskPath -like "*vmware*" } | 
    Where-Object { $_.State -eq 'Ready' -and $_.Settings.Enabled -eq $true }
if ($tasks) {
    Write-Host "  [FOUND] VMware scheduled tasks:" -ForegroundColor Yellow
    $tasks | Format-Table TaskName, TaskPath, State, @{Label="Enabled"; Expression={$_.Settings.Enabled}} -AutoSize
    
    $startupTasks = $tasks | Where-Object { 
        $_.Triggers.TriggerType -contains 'AtStartup' -or 
        $_.Triggers.TriggerType -contains 'AtLogOn' -or
        $_.TaskPath -like "*\Startup*"
    }
    if ($startupTasks) {
        Write-Host "  [WARN] These tasks run at startup/logon:" -ForegroundColor Red
        $startupTasks | Format-Table TaskName, TaskPath -AutoSize
    }
} else {
    Write-Host "  [OK] No VMware scheduled tasks found" -ForegroundColor Green
}

# 4. Check Registry Startup Items
Write-Host "`n[4] Checking Registry Startup Items..." -ForegroundColor Green
$regPaths = @(
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\RunOnce",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce"
)

$foundRegItems = @()
foreach ($path in $regPaths) {
    if (Test-Path $path) {
        $items = Get-ItemProperty $path -ErrorAction SilentlyContinue | 
            Get-Member -MemberType NoteProperty | 
            Where-Object { $_.Name -notlike "PS*" }
        
        foreach ($item in $items) {
            $value = (Get-ItemProperty $path).$($item.Name)
            if ($value -like "*vmware*") {
                $foundRegItems += [PSCustomObject]@{
                    Path = $path
                    Name = $item.Name
                    Value = $value
                }
            }
        }
    }
}

if ($foundRegItems) {
    Write-Host "  [FOUND] VMware in registry:" -ForegroundColor Yellow
    $foundRegItems | Format-Table Path, Name, Value -AutoSize
} else {
    Write-Host "  [OK] No VMware in registry startup" -ForegroundColor Green
}

# 5. Check Startup Folder
Write-Host "`n[5] Checking Startup Folders..." -ForegroundColor Green
$startupFolders = @(
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup",
    "$env:ALLUSERSPROFILE\Microsoft\Windows\Start Menu\Programs\Startup"
)

$foundStartupFiles = @()
foreach ($folder in $startupFolders) {
    if (Test-Path $folder) {
        $files = Get-ChildItem $folder -ErrorAction SilentlyContinue | 
            Where-Object { $_.Name -like "*vmware*" }
        if ($files) {
            $foundStartupFiles += $files
        }
    }
}

if ($foundStartupFiles) {
    Write-Host "  [FOUND] VMware in startup folders:" -ForegroundColor Yellow
    $foundStartupFiles | Format-Table Name, FullName -AutoSize
} else {
    Write-Host "  [OK] No VMware in startup folders" -ForegroundColor Green
}

# 6. Check Running VMware Processes
Write-Host "`n[6] Checking Currently Running VMware Processes..." -ForegroundColor Green
$vmwareProcesses = Get-Process -Name "*vmware*" -ErrorAction SilentlyContinue
if ($vmwareProcesses) {
    Write-Host "  [FOUND] Currently running VMware processes:" -ForegroundColor Yellow
    $vmwareProcesses | Format-Table Name, Id, Path, StartTime -AutoSize
} else {
    Write-Host "  [OK] No VMware processes currently running" -ForegroundColor Green
}

# 7. Check VMware Installation
Write-Host "`n[7] Checking VMware Installation..." -ForegroundColor Green
$vmwareInstall = Get-ItemProperty HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* -ErrorAction SilentlyContinue | 
    Where-Object { $_.DisplayName -like "*VMware*" }
if ($vmwareInstall) {
    Write-Host "  [INFO] VMware installed:" -ForegroundColor Cyan
    $vmwareInstall | Format-Table DisplayName, DisplayVersion, InstallLocation -AutoSize
} else {
    Write-Host "  [INFO] VMware installation not found in registry" -ForegroundColor Yellow
}

# Summary
Write-Host "`n=============================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host ""

$issues = @()
if ($autoServices) { $issues += "$($autoServices.Count) VMware service(s) set to auto-start" }
if ($startupTasks) { $issues += "$($startupTasks.Count) VMware scheduled task(s) run at startup" }
if ($foundRegItems) { $issues += "$($foundRegItems.Count) VMware registry startup item(s)" }
if ($foundStartupFiles) { $issues += "$($foundStartupFiles.Count) VMware file(s) in startup folders" }

if ($issues.Count -eq 0) {
    Write-Host "[OK] No obvious VMware startup items found" -ForegroundColor Green
    Write-Host "However, VMware may still start through:" -ForegroundColor Yellow
    Write-Host "  - Services that start on demand" -ForegroundColor White
    Write-Host "  - Background processes triggered by other events" -ForegroundColor White
    Write-Host "  - Integration with other software" -ForegroundColor White
} else {
    Write-Host "[FOUND] VMware startup items:" -ForegroundColor Red
    foreach ($issue in $issues) {
        Write-Host "  - $issue" -ForegroundColor Yellow
    }
}

Write-Host "`nTo disable VMware auto-start:" -ForegroundColor Yellow
Write-Host "1. Run: .\disable-vmware-startup.ps1" -ForegroundColor Cyan
Write-Host "2. Or manually disable the items found above" -ForegroundColor Cyan
Write-Host ""

