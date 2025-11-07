# Docker 虚拟化支持问题排查指南

## 问题描述
Docker Desktop 启动失败，提示："Virtualization support not detected"（未检测到虚拟化支持）

## 解决方案

### 步骤 1：检查 BIOS/UEFI 虚拟化设置

这是最常见的原因。需要在 BIOS 中启用虚拟化功能。

#### 1.1 进入 BIOS/UEFI 设置
1. 重启电脑
2. 在启动时按以下按键之一（取决于您的电脑品牌）：
   - **Dell/HP/Lenovo**: `F2` 或 `F12`
   - **ASUS**: `F2` 或 `Delete`
   - **Acer**: `F2` 或 `Delete`
   - **MSI**: `Delete`
   - **Surface**: 按住音量+键，然后按电源键

#### 1.2 启用虚拟化功能
在 BIOS 设置中查找并启用以下选项（名称可能因主板而异）：

**Intel 处理器：**
- ✅ **`Intel Virtualization Technology (Intel VT-x)`** - **这是必需的！Docker 需要这个**
- `Intel VT-d`（可选，用于 I/O 虚拟化，但 VT-x 是基础）

**重要区别：**
- **VT-x**：CPU 虚拟化技术，Docker 必需
- **VT-d**：I/O 虚拟化技术，用于直接设备访问，不是 Docker 必需的

**位置通常在：**
- `Advanced` → `CPU Configuration` → `Intel Virtualization Technology`
- 或 `Configuration` → `Intel Virtualization Technology`
- 或 `Security` → `Virtualization`

**联想拯救者Y9000P 特定路径：**
1. 进入 BIOS（开机按 `F2`）
2. 按 `F7` 进入高级模式（Advanced Mode）
3. 导航到：`Advanced` → `CPU Configuration`
4. 查找并启用：
   - ✅ `Intel Virtualization Technology`（VT-x）- **必须启用**
   - ✅ `Intel VT-d`（可选，但建议也启用）
5. 按 `F10` 保存并退出

**AMD 处理器：**
- `AMD-V` 或 `SVM Mode`
- `IOMMU`（如果可用）
- 位置通常在：`Advanced` → `CPU Configuration`

#### 1.3 保存并退出
- 按 `F10` 保存并退出
- 或选择 `Save & Exit` 选项

### 步骤 2：检查 Windows 功能

#### 2.1 启用 Hyper-V（Windows 专业版/企业版/教育版）

1. 打开"控制面板" → "程序" → "启用或关闭 Windows 功能"
2. 勾选以下选项：
   - ✅ **Hyper-V**（包括所有子选项）
   - ✅ **虚拟机平台**（Virtual Machine Platform）
   - ✅ **Windows 子系统 Linux**（WSL）
   - ✅ **容器**（Containers）
   - ✅ **Windows 虚拟机监控程序平台**（Windows Hypervisor Platform）- **强烈推荐！**

3. 点击"确定"，重启电脑

**注意**：Windows 家庭版不支持 Hyper-V，但可以启用"Windows 虚拟机监控程序平台"，需要使用 WSL2 后端。

#### 2.2 Windows 家庭版用户

如果您的系统是 Windows 家庭版，需要：

1. 启用 WSL2：
   ```powershell
   # 以管理员身份运行 PowerShell
   wsl --install
   ```

2. 在 Docker Desktop 设置中：
   - 打开 Docker Desktop
   - 进入 `Settings` → `General`
   - 取消勾选 `Use the WSL 2 based engine`（如果已勾选，先取消再重新勾选）
   - 或确保已勾选 `Use the WSL 2 based engine`

### 步骤 3：验证虚拟化是否已启用

#### 3.1 使用任务管理器检查

1. 按 `Ctrl + Shift + Esc` 打开任务管理器
2. 切换到"性能"标签
3. 选择"CPU"
4. 查看右下角的"虚拟化"状态：
   - ✅ **已启用**：说明虚拟化已启用
   - ❌ **已禁用**：需要返回步骤 1 启用 BIOS 设置

#### 3.2 使用 PowerShell 检查

以管理员身份运行 PowerShell，执行：

```powershell
# 检查虚拟化状态
systeminfo | findstr /C:"Hyper-V 要求"

# 或使用以下命令
Get-ComputerInfo | Select-Object -Property "HyperV*"
```

### 步骤 4：更新 WSL2（如果使用 WSL2 后端）

```powershell
# 以管理员身份运行 PowerShell
wsl --update
wsl --set-default-version 2
```

### 步骤 5：重启 Docker Desktop

完成以上步骤后：

1. 完全退出 Docker Desktop（右键系统托盘图标 → 退出）
2. 以管理员身份重新启动 Docker Desktop
3. 等待 Docker 引擎启动

### 步骤 6：检查 Docker Desktop 设置

1. 打开 Docker Desktop
2. 进入 `Settings` → `General`
3. 确保以下选项已启用：
   - ✅ `Use the WSL 2 based engine`（如果使用 WSL2）
   - ✅ `Start Docker Desktop when you log in`（可选）

### 步骤 7：验证 Docker 是否正常工作

打开 PowerShell 或命令提示符，运行：

```bash
docker --version
docker run hello-world
```

如果命令成功执行，说明 Docker 已正确安装和配置。

## 常见问题

### Q1: 我的电脑是 Windows 家庭版，无法启用 Hyper-V

**解决方案**：
- Windows 家庭版不支持 Hyper-V，但可以使用 WSL2 后端
- 确保已安装 WSL2（见步骤 2.2）
- 在 Docker Desktop 设置中确保使用 WSL2 引擎

### Q2: BIOS 中没有找到虚拟化选项

**可能原因**：
1. 选项名称不同（可能是 `Virtualization`、`VT-x`、`AMD-V` 等）
2. 您的 CPU 不支持虚拟化（较老的处理器）
3. 选项在其他菜单中

**解决方案**：
- 查看主板/电脑制造商文档
- 尝试在 BIOS 中搜索 "Virtual"、"VT"、"SVM" 等关键词
- 如果 CPU 不支持虚拟化，可能需要升级硬件

### Q5: 我只看到 VT-d 是打开的，但 Docker 还是报错

**问题原因**：
- VT-d 和 VT-x 是不同的技术
- **VT-x** 是 CPU 虚拟化（Docker 必需）
- **VT-d** 是 I/O 虚拟化（可选）
- 只启用 VT-d 是不够的，必须启用 VT-x

**解决方案（联想拯救者Y9000P）：**
1. 重启电脑，按 `F2` 进入 BIOS
2. 按 `F7` 进入高级模式
3. 导航到：`Advanced` → `CPU Configuration`
4. 查找 `Intel Virtualization Technology`（不是 VT-d）
5. 将其设置为 `Enabled`
6. 保存并退出（F10）
7. 重启后检查任务管理器中的"虚拟化"状态

**如果 BIOS 中找不到 VT-x 选项：**
- 可能被隐藏，尝试按 `Ctrl + Alt + F1` 或 `Ctrl + Alt + F2` 显示隐藏选项
- 检查是否有 BIOS 更新可用
- 某些联想笔记本需要在 BIOS 中禁用"安全启动"（Secure Boot）才能看到所有选项

### Q3: 启用虚拟化后电脑变慢

这是正常现象，虚拟化会占用少量系统资源，但通常影响很小。

### Q4: Docker Desktop 仍然无法启动

尝试以下操作：

1. **完全卸载并重新安装 Docker Desktop**
   ```powershell
   # 卸载 Docker Desktop
   # 然后从官网重新下载安装
   ```

2. **清理 Docker 数据**（谨慎操作）
   ```powershell
   # 删除 WSL2 中的 Docker 数据
   wsl --unregister docker-desktop
   wsl --unregister docker-desktop-data
   ```

3. **检查 Windows 更新**
   - 确保 Windows 系统已更新到最新版本

4. **检查防病毒软件**
   - 某些防病毒软件可能阻止虚拟化
   - 尝试临时禁用防病毒软件测试

### Q6: 虚拟化已启用，但 Docker Desktop 仍然报错"Virtualization support not detected"

**这是最常见的情况！** 即使 BIOS 中虚拟化已启用，Windows 功能可能没有正确配置。

#### 步骤 1：检查并启用 Windows 功能（最重要！）

1. 按 `Win + R`，输入 `optionalfeatures`，回车
2. 在"Windows 功能"窗口中，确保以下选项**全部勾选**：
   - ✅ **虚拟机平台**（Virtual Machine Platform）- **必需**
   - ✅ **Windows 子系统 Linux**（Windows Subsystem for Linux）- **必需**
   - ✅ **容器**（Containers）- **必需**
   - ✅ **Hyper-V**（如果是 Windows 专业版/企业版）- **推荐**
   - ✅ **Windows 虚拟机监控程序平台**（Windows Hypervisor Platform）- **强烈推荐！**

**重要说明：**
- **Windows 虚拟机监控程序平台**（Windows Hypervisor Platform）是一个独立的功能，与 Hyper-V 不同
- 它允许第三方虚拟化软件（如 Docker Desktop）使用 Windows 的虚拟化平台
- 即使使用 WSL2 后端，启用此功能也可能有助于 Docker Desktop 正确检测虚拟化支持
- 如果 Docker Desktop 使用 Hyper-V 后端，这个功能是必需的

3. 点击"确定"，**必须重启电脑**（不能跳过重启）

#### 步骤 2：验证 Hyper-V 服务状态

以**管理员身份**运行 PowerShell，执行：

```powershell
# 检查 Hyper-V 服务状态
Get-Service vmms

# 如果服务未运行，启动它
Start-Service vmms

# 检查虚拟化要求
systeminfo | findstr /C:"Hyper-V 要求"
```

应该看到：
- `Hyper-V 要求: 检测到虚拟机监控程序。将不显示 Hyper-V 所需的功能。`

#### 步骤 3：安装/更新 WSL2

以**管理员身份**运行 PowerShell：

```powershell
# 安装 WSL2（如果未安装）
wsl --install

# 更新 WSL2 到最新版本
wsl --update

# 设置 WSL2 为默认版本
wsl --set-default-version 2

# 检查 WSL 状态
wsl --status
```

#### 步骤 4：检查 Docker Desktop 设置

1. 完全退出 Docker Desktop（右键系统托盘图标 → 退出）
2. 以**管理员身份**重新启动 Docker Desktop
3. 进入 `Settings` → `General`
4. 确保：
   - ✅ `Use the WSL 2 based engine` 已勾选
   - ✅ `Start Docker Desktop when you log in`（可选）

#### 步骤 5：清理并重置 Docker Desktop

如果以上步骤都不行，尝试完全重置：

```powershell
# 以管理员身份运行 PowerShell

# 1. 完全退出 Docker Desktop

# 2. 停止所有 WSL 发行版
wsl --shutdown

# 3. 注销 Docker 相关的 WSL 发行版
wsl --unregister docker-desktop
wsl --unregister docker-desktop-data

# 4. 重新启动 Docker Desktop（以管理员身份）
```

#### 步骤 6：检查 Windows 版本和更新

```powershell
# 检查 Windows 版本
winver

# 检查系统信息
systeminfo | findstr /B /C:"OS Name" /C:"OS Version"
```

**重要**：
- Windows 10 版本 1903 或更高版本
- Windows 11 所有版本
- 确保 Windows 已更新到最新版本

#### 步骤 7：使用 PowerShell 诊断脚本

以**管理员身份**运行 PowerShell，执行以下诊断：

```powershell
# 检查虚拟化状态
Write-Host "=== 虚拟化检查 ===" -ForegroundColor Green
$vmms = Get-Service vmms -ErrorAction SilentlyContinue
if ($vmms) {
    Write-Host "VMMS 服务状态: $($vmms.Status)" -ForegroundColor $(if ($vmms.Status -eq 'Running') {'Green'} else {'Red'})
} else {
    Write-Host "VMMS 服务未找到" -ForegroundColor Red
}

# 检查 Hyper-V 功能
Write-Host "`n=== Hyper-V 功能检查 ===" -ForegroundColor Green
$hyperv = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-All
Write-Host "Hyper-V 状态: $($hyperv.State)" -ForegroundColor $(if ($hyperv.State -eq 'Enabled') {'Green'} else {'Yellow'})

# 检查虚拟机平台
Write-Host "`n=== 虚拟机平台检查 ===" -ForegroundColor Green
$vmp = Get-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform
Write-Host "虚拟机平台状态: $($vmp.State)" -ForegroundColor $(if ($vmp.State -eq 'Enabled') {'Green'} else {'Red'})

# 检查 WSL
Write-Host "`n=== WSL 检查 ===" -ForegroundColor Green
$wsl = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux
Write-Host "WSL 状态: $($wsl.State)" -ForegroundColor $(if ($wsl.State -eq 'Enabled') {'Green'} else {'Red'})

# 检查容器
Write-Host "`n=== 容器检查 ===" -ForegroundColor Green
$containers = Get-WindowsOptionalFeature -Online -FeatureName Containers
Write-Host "容器状态: $($containers.State)" -ForegroundColor $(if ($containers.State -eq 'Enabled') {'Green'} else {'Red'})

# 检查 Windows 虚拟机监控程序平台
Write-Host "`n=== Windows 虚拟机监控程序平台检查 ===" -ForegroundColor Green
$hypervisorPlatform = Get-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -ErrorAction SilentlyContinue
if ($hypervisorPlatform) {
    Write-Host "Windows 虚拟机监控程序平台状态: $($hypervisorPlatform.State)" -ForegroundColor $(if ($hypervisorPlatform.State -eq 'Enabled') {'Green'} else {'Red'})
} else {
    Write-Host "Windows 虚拟机监控程序平台: 未找到（可能需要手动检查）" -ForegroundColor Yellow
}

# 检查系统信息
Write-Host "`n=== 系统虚拟化信息 ===" -ForegroundColor Green
systeminfo | Select-String "Hyper-V"
```

根据输出结果，启用缺失的功能。

### Q7: 所有功能都已启用，但 Docker Desktop 仍然报错

如果所有功能都已启用，但仍然报错，可能的原因包括：

#### 原因 1：Windows 版本过旧

**检查方法：**
```powershell
winver
```

**要求：**
- Windows 10 版本 1903 (Build 18362) 或更高
- Windows 11 所有版本
- 推荐：Windows 10 Build 19041+ 或 Windows 11

**解决方案：**
- 更新 Windows 到最新版本
- 检查 Windows Update 是否有待安装的更新

#### 原因 2：Docker Desktop 版本问题

**解决方案：**
1. 完全卸载当前版本的 Docker Desktop
2. 从官网下载最新版本：https://www.docker.com/products/docker-desktop
3. 重新安装

#### 原因 3：其他虚拟化软件冲突

某些软件可能与 Docker Desktop 冲突：
- VMware Workstation/Player
- VirtualBox
- QEMU
- 某些游戏加速器（如腾讯游戏加速器）
- 某些安全软件

**解决方案：**
1. 临时禁用或卸载冲突软件
2. 重启电脑
3. 尝试启动 Docker Desktop

#### 原因 4：Docker Desktop 需要完全重置

**解决方案：**
```powershell
# 1. 完全退出 Docker Desktop

# 2. 清理所有 Docker 数据
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Docker" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "$env:APPDATA\Docker" -ErrorAction SilentlyContinue

# 3. 清理 WSL 发行版
wsl --unregister docker-desktop -ErrorAction SilentlyContinue
wsl --unregister docker-desktop-data -ErrorAction SilentlyContinue

# 4. 重启电脑

# 5. 重新安装 Docker Desktop
```

#### 原因 5：Windows 更新未完成

**检查方法：**
```powershell
Get-WindowsUpdate
```

**解决方案：**
- 完成所有待安装的 Windows 更新
- 重启电脑

#### 原因 6：在虚拟机中运行（嵌套虚拟化）

如果您在虚拟机中运行 Windows，需要：
1. 在宿主机的虚拟化软件中启用"嵌套虚拟化"
2. VMware: 虚拟机设置 → 处理器 → 虚拟化引擎 → 启用
3. Hyper-V: 在宿主机上运行：`Set-VMProcessor -VMName "YourVM" -ExposeVirtualizationExtensions $true`

#### 原因 7：Docker Desktop 设置问题

**解决方案：**
1. 启动 Docker Desktop（如果可能）
2. 进入 `Settings` → `General`
3. 尝试切换后端：
   - 如果使用 WSL2，尝试取消勾选 `Use the WSL 2 based engine`（使用 Hyper-V）
   - 如果使用 Hyper-V，尝试勾选 `Use the WSL 2 based engine`（使用 WSL2）

#### 原因 8：运行全面诊断

运行全面诊断脚本检查所有可能的问题：

```powershell
.\comprehensive-docker-diagnosis.ps1
```

这个脚本会检查：
- Windows 版本
- 所有 Windows 功能
- Hyper-V 服务状态
- WSL 配置
- 冲突软件
- Docker Desktop 安装
- 系统日志
- 等等...

## 快速检查清单

- [ ] BIOS 中已启用虚拟化（Intel VT-x 或 AMD-V）
- [ ] Windows 功能中已启用相关选项（Hyper-V/WSL2/容器）
- [ ] 任务管理器中显示"虚拟化：已启用"
- [ ] WSL2 已正确安装和更新
- [ ] Docker Desktop 设置中选择了正确的后端引擎
- [ ] 已重启电脑
- [ ] 以管理员身份运行 Docker Desktop

## 需要帮助？

如果以上步骤都无法解决问题，请：
1. 检查您的 CPU 型号是否支持虚拟化
2. 查看主板制造商文档
3. 联系技术支持或提交 Issue

## 参考资源

- [Docker Desktop for Windows 官方文档](https://docs.docker.com/desktop/windows/)
- [WSL2 安装指南](https://learn.microsoft.com/zh-cn/windows/wsl/install)
- [Hyper-V 系统要求](https://learn.microsoft.com/zh-cn/virtualization/hyper-v-on-windows/quick-start/enable-hyper-v)

