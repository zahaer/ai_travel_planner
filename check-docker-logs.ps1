# Docker Desktop Log Checker
# Run as Administrator

Write-Host "Docker Desktop Log Checker" -ForegroundColor Cyan
Write-Host "==========================" -ForegroundColor Cyan
Write-Host ""

# Check common log locations
$logPaths = @(
    "$env:LOCALAPPDATA\Docker\log.txt",
    "$env:APPDATA\Docker\log.txt",
    "$env:PROGRAMDATA\Docker\log.txt",
    "$env:LOCALAPPDATA\Docker\service.txt",
    "$env:APPDATA\Docker\service.txt"
)

Write-Host "Checking for Docker logs..." -ForegroundColor Green
$found = $false
foreach ($path in $logPaths) {
    if (Test-Path $path) {
        Write-Host "  [FOUND] $path" -ForegroundColor Green
        Write-Host "  Last 30 lines:" -ForegroundColor Yellow
        Get-Content $path -Tail 30
        Write-Host ""
        $found = $true
    }
}

if (-not $found) {
    Write-Host "  [INFO] No log files found in common locations" -ForegroundColor Yellow
    Write-Host "  This usually means Docker Desktop hasn't started successfully yet" -ForegroundColor Yellow
}

# Check Docker Desktop installation
Write-Host "Checking Docker Desktop installation..." -ForegroundColor Green
$dockerPaths = @(
    "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
    "${env:ProgramFiles(x86)}\Docker\Docker\Docker Desktop.exe",
    "$env:LOCALAPPDATA\Programs\Docker\Docker\Docker Desktop.exe"
)

$dockerInstalled = $false
foreach ($path in $dockerPaths) {
    if (Test-Path $path) {
        Write-Host "  [FOUND] Docker Desktop at: $path" -ForegroundColor Green
        $dockerInstalled = $true
        break
    }
}

if (-not $dockerInstalled) {
    Write-Host "  [WARN] Docker Desktop executable not found" -ForegroundColor Yellow
}

# Check if Docker Desktop process is running
Write-Host "Checking Docker Desktop processes..." -ForegroundColor Green
$processes = Get-Process -Name "*docker*" -ErrorAction SilentlyContinue
if ($processes) {
    Write-Host "  [FOUND] Docker processes running:" -ForegroundColor Green
    $processes | Format-Table Name, Id, Path -AutoSize
} else {
    Write-Host "  [INFO] No Docker processes found" -ForegroundColor Yellow
}

# Check Windows Event Logs for Docker errors
Write-Host "Checking Windows Event Logs for Docker errors..." -ForegroundColor Green
try {
    $events = Get-WinEvent -LogName Application -MaxEvents 50 -ErrorAction SilentlyContinue | 
        Where-Object { $_.ProviderName -like "*Docker*" -or $_.Message -like "*Docker*" -or $_.Message -like "*virtualization*" }
    
    if ($events) {
        Write-Host "  [FOUND] Recent Docker-related events:" -ForegroundColor Green
        $events | Select-Object -First 5 | ForEach-Object {
            Write-Host "    [$($_.TimeCreated)] $($_.LevelDisplayName): $($_.Message.Substring(0, [Math]::Min(100, $_.Message.Length)))..." -ForegroundColor Yellow
        }
    } else {
        Write-Host "  [INFO] No Docker-related events found in recent logs" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [WARN] Could not check event logs: $_" -ForegroundColor Yellow
}

# Check WSL status
Write-Host "Checking WSL status..." -ForegroundColor Green
try {
    $wslStatus = wsl --status 2>&1
    Write-Host "  WSL Status:" -ForegroundColor Cyan
    Write-Host $wslStatus
} catch {
    Write-Host "  [WARN] Could not check WSL status" -ForegroundColor Yellow
}

# Check Docker Desktop data directory
Write-Host "Checking Docker Desktop data directories..." -ForegroundColor Green
$dataPaths = @(
    "$env:LOCALAPPDATA\Docker",
    "$env:APPDATA\Docker",
    "$env:PROGRAMDATA\Docker"
)

foreach ($path in $dataPaths) {
    if (Test-Path $path) {
        Write-Host "  [FOUND] $path" -ForegroundColor Green
        $items = Get-ChildItem $path -ErrorAction SilentlyContinue
        if ($items) {
            Write-Host "    Contents:" -ForegroundColor Cyan
            $items | Select-Object -First 10 Name, LastWriteTime | Format-Table -AutoSize
        }
    }
}

Write-Host ""
Write-Host "==========================" -ForegroundColor Cyan
Write-Host "Diagnosis complete!" -ForegroundColor Green
Write-Host ""

