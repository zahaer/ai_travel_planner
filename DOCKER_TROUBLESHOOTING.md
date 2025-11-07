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
- `Intel Virtualization Technology (Intel VT-x)`
- `Intel VT-d`（如果可用）
- 位置通常在：`Advanced` → `CPU Configuration` 或 `System Configuration`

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
   - ✅ **虚拟机平台**
   - ✅ **Windows 子系统 Linux**（WSL）
   - ✅ **容器**

3. 点击"确定"，重启电脑

**注意**：Windows 家庭版不支持 Hyper-V，需要使用 WSL2 后端。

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

