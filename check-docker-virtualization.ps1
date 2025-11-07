# Docker 虚拟化支持诊断脚本
# 以管理员身份运行此脚本

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Docker 虚拟化支持诊断工具" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查管理员权限
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "⚠️  警告：请以管理员身份运行此脚本！" -ForegroundColor Red
    Write-Host "右键点击 PowerShell，选择'以管理员身份运行'" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "按 Enter 键退出"
    exit
}

# 1. 检查虚拟化状态（任务管理器方式）
Write-Host "=== 1. CPU 虚拟化状态检查 ===" -ForegroundColor Green
$cpu = Get-CimInstance Win32_Processor
$virtualizationEnabled = $cpu.VirtualizationFirmwareEnabled
Write-Host "CPU 虚拟化（BIOS）: " -NoNewline
if ($virtualizationEnabled) {
    Write-Host "✅ 已启用" -ForegroundColor Green
} else {
    Write-Host "❌ 未启用 - 需要在 BIOS 中启用 VT-x" -ForegroundColor Red
}

# 2. 检查 VMMS 服务
Write-Host "`n=== 2. Hyper-V 服务检查 ===" -ForegroundColor Green
$vmms = Get-Service vmms -ErrorAction SilentlyContinue
if ($vmms) {
    Write-Host "VMMS 服务状态: " -NoNewline
    if ($vmms.Status -eq 'Running') {
        Write-Host "✅ 正在运行" -ForegroundColor Green
    } else {
        Write-Host "❌ $($vmms.Status) - 尝试启动..." -ForegroundColor Yellow
        try {
            Start-Service vmms
            Write-Host "✅ 服务已启动" -ForegroundColor Green
        } catch {
            Write-Host "❌ 无法启动服务: $_" -ForegroundColor Red
        }
    }
} else {
    Write-Host "❌ VMMS 服务未找到 - 需要启用 Hyper-V 或虚拟机平台" -ForegroundColor Red
}

# 3. 检查 Windows 功能
Write-Host "`n=== 3. Windows 功能检查 ===" -ForegroundColor Green

$features = @{
    "Microsoft-Hyper-V-All" = "Hyper-V"
    "VirtualMachinePlatform" = "虚拟机平台"
    "Microsoft-Windows-Subsystem-Linux" = "Windows 子系统 Linux"
    "Containers" = "容器"
}

$missingFeatures = @()

foreach ($featureName in $features.Keys) {
    try {
        $feature = Get-WindowsOptionalFeature -Online -FeatureName $featureName -ErrorAction SilentlyContinue
        if ($feature) {
            $status = if ($feature.State -eq 'Enabled') { "✅ 已启用" } else { "❌ 未启用" }
            $color = if ($feature.State -eq 'Enabled') { "Green" } else { "Red" }
            Write-Host "$($features[$featureName]): " -NoNewline
            Write-Host $status -ForegroundColor $color
            
            if ($feature.State -ne 'Enabled') {
                $missingFeatures += $featureName
            }
        } else {
            Write-Host "$($features[$featureName]): ❌ 未找到" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "$($features[$featureName]): ⚠️  检查失败" -ForegroundColor Yellow
    }
}

# 4. 检查 WSL 状态
Write-Host "`n=== 4. WSL 状态检查 ===" -ForegroundColor Green
try {
    $wslStatus = wsl --status 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "WSL 版本信息:" -ForegroundColor Cyan
        Write-Host $wslStatus
    } else {
        Write-Host "⚠️  WSL 可能未正确安装" -ForegroundColor Yellow
        Write-Host "建议运行: wsl --install" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  无法检查 WSL 状态" -ForegroundColor Yellow
}

# 5. 检查系统信息
Write-Host "`n=== 5. 系统虚拟化信息 ===" -ForegroundColor Green
$systemInfo = systeminfo | Select-String "Hyper-V"
if ($systemInfo) {
    Write-Host $systemInfo
} else {
    Write-Host "⚠️  未找到 Hyper-V 相关信息" -ForegroundColor Yellow
}

# 6. 检查 Docker Desktop WSL 发行版
Write-Host "`n=== 6. Docker Desktop WSL 发行版检查 ===" -ForegroundColor Green
$dockerDistros = @("docker-desktop", "docker-desktop-data")
foreach ($distro in $dockerDistros) {
    $distroInfo = wsl -l -v | Select-String $distro
    if ($distroInfo) {
        Write-Host "$distro : ✅ 已安装" -ForegroundColor Green
        Write-Host "  $distroInfo" -ForegroundColor Gray
    } else {
        Write-Host "$distro : ⚠️  未找到" -ForegroundColor Yellow
    }
}

# 总结和建议
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "诊断总结" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

if (-not $virtualizationEnabled) {
    Write-Host "❌ 主要问题：BIOS 中虚拟化未启用" -ForegroundColor Red
    Write-Host "   解决方案：进入 BIOS，启用 Intel Virtualization Technology (VT-x)" -ForegroundColor Yellow
}

if ($missingFeatures.Count -gt 0) {
    Write-Host "`n❌ 缺失的 Windows 功能：" -ForegroundColor Red
    foreach ($feature in $missingFeatures) {
        Write-Host "   - $($features[$feature])" -ForegroundColor Yellow
    }
    Write-Host "`n解决方案：" -ForegroundColor Yellow
    Write-Host "1. 按 Win+R，输入 optionalfeatures，回车" -ForegroundColor White
    Write-Host "2. 勾选所有缺失的功能" -ForegroundColor White
    Write-Host "3. 重启电脑" -ForegroundColor White
    Write-Host ""
    Write-Host "或使用 PowerShell 命令启用：" -ForegroundColor Yellow
    foreach ($feature in $missingFeatures) {
        Write-Host "   Enable-WindowsOptionalFeature -Online -FeatureName $feature" -ForegroundColor Cyan
    }
}

if ($virtualizationEnabled -and $missingFeatures.Count -eq 0 -and $vmms.Status -eq 'Running') {
    Write-Host "✅ 所有检查通过！" -ForegroundColor Green
    Write-Host ""
    Write-Host "如果 Docker Desktop 仍然无法启动，请尝试：" -ForegroundColor Yellow
    Write-Host "1. 完全退出 Docker Desktop" -ForegroundColor White
    Write-Host "2. 运行: wsl --shutdown" -ForegroundColor White
    Write-Host "3. 以管理员身份重新启动 Docker Desktop" -ForegroundColor White
    Write-Host ""
    Write-Host "如果问题仍然存在，可能需要重置 Docker Desktop：" -ForegroundColor Yellow
    Write-Host "   wsl --unregister docker-desktop" -ForegroundColor Cyan
    Write-Host "   wsl --unregister docker-desktop-data" -ForegroundColor Cyan
}

Write-Host ""
Read-Host "按 Enter 键退出"

