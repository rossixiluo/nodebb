# NodeBB 代码更新指南 / Code Update Guide

## 📋 概述 / Overview

当您在本地 macOS 开发环境中更新了 NodeBB 代码后，您**不需要重复完整的部署流程**。这个指南将帮助您快速、安全地将代码更新部署到生产服务器。

## 🔄 更新类型 / Update Types

### 📝 **轻微更新 / Minor Updates**

- 模板文件修改 (`.tpl` 文件)
- 样式文件修改 (`.scss`, `.css` 文件)
- 客户端 JavaScript 修改
- 语言文件修改 (`.json` 文件)
- 配置文件小幅调整

**所需步骤**: 代码传输 → 构建 → 重启

### ⚙️ **中等更新 / Medium Updates**

- 服务器端逻辑修改 (`.js` 文件)
- 插件更新或安装
- 数据库结构变更
- 依赖包更新

**所需步骤**: 代码传输 → 依赖安装 → 构建 → 重启

### 🔧 **重大更新 / Major Updates**

- NodeBB 版本升级
- 系统配置变更
- 新增系统服务
- 数据库迁移

**所需步骤**: 可能需要参考完整部署流程

## 🚀 快速更新流程 / Quick Update Process

### Step 1: 本地准备 / Local Preparation

```bash
# 在本地 macOS 上 / On local macOS
cd /Users/luoxi/Desktop/DevPlayGround/YanlordForum

# 测试更新 / Test updates
cd nodebb
npm test  # 如果有测试
./nodebb build  # 确保构建成功
./nodebb start  # 测试启动

# 创建更新包 (只包含必要文件) / Create update package
tar --exclude='node_modules' \
    --exclude='.git' \
    --exclude='logs/*' \
    --exclude='public/uploads/*' \
    --exclude='build/*' \
    --exclude='config.json' \
    -czf nodebb-update-$(date +%Y%m%d_%H%M%S).tar.gz nodebb/
```

### Step 2: 传输代码 / Transfer Code

```bash
# 设置变量 / Set variables
export VM_NAME="nodebb-forum"
export ZONE="asia-southeast1-a"
UPDATE_FILE="nodebb-update-$(date +%Y%m%d_%H%M%S).tar.gz"

# 传输到服务器 / Transfer to server
gcloud compute scp $UPDATE_FILE $VM_NAME:/tmp/ --zone=$ZONE
```

### Step 3: 服务器端更新 / Server-side Update

```bash
# SSH 到服务器 / SSH to server
gcloud compute ssh $VM_NAME --zone=$ZONE

# 停止 NodeBB 服务 / Stop NodeBB service
sudo systemctl stop nodebb

# 备份当前版本 / Backup current version
sudo su - nodebb
cd /opt/nodebb
tar -czf /opt/backups/nodebb-current-backup-$(date +%Y%m%d_%H%M%S).tar.gz \
    --exclude='node_modules' \
    --exclude='public/uploads' \
    .

# 解压新代码 / Extract new code
cd /tmp
tar -xzf nodebb-update-*.tar.gz

# 使用 rsync 同步文件 (更安全) / Sync files with rsync
sudo rsync -av --delete \
    --exclude='node_modules' \
    --exclude='config.json' \
    --exclude='public/uploads' \
    --exclude='logs' \
    nodebb/ /opt/nodebb/

# 确保权限正确 / Ensure correct permissions
sudo chown -R nodebb:nodebb /opt/nodebb
```

### Step 4: 依赖和构建 / Dependencies and Build

```bash
# 切换到 NodeBB 用户 / Switch to NodeBB user
sudo su - nodebb
cd /opt/nodebb

# 检查是否需要更新依赖 / Check if dependencies need update
if [ -f "package-lock.json" ]; then
    echo "Checking for dependency updates..."
    npm ci --production  # 更安全的安装方式
else
    npm install --production
fi

# 构建 NodeBB / Build NodeBB
./nodebb build

# 退出 NodeBB 用户 / Exit NodeBB user
exit
```

### Step 5: 重启服务 / Restart Services

```bash
# 启动 NodeBB 服务 / Start NodeBB service
sudo systemctl start nodebb

# 检查服务状态 / Check service status
sudo systemctl status nodebb

# 查看启动日志 / View startup logs
sudo journalctl -u nodebb -f --lines=50
```

### Step 6: 验证更新 / Verify Update

```bash
# 测试网站访问 / Test website access
curl -I https://your-domain.com

# 检查关键功能 / Check key functions
# - 用户注册和登录
# - 投票功能
# - 地址显示
# - 中文界面
```

## 🔄 智能更新脚本 / Smart Update Script

创建一个自动化更新脚本：

```bash
# 在服务器上创建更新脚本 / Create update script on server
sudo nano /opt/scripts/update-nodebb.sh
```

```bash
#!/bin/bash
# NodeBB Smart Update Script

set -e  # 出错时退出

# 配置 / Configuration
NODEBB_DIR="/opt/nodebb"
BACKUP_DIR="/opt/backups"
UPDATE_FILE="/tmp/nodebb-update-*.tar.gz"
DATE=$(date +%Y%m%d_%H%M%S)

echo "🚀 Starting NodeBB update process..."

# 检查更新文件 / Check update file
if ! ls $UPDATE_FILE 1> /dev/null 2>&1; then
    echo "❌ No update file found in /tmp/"
    exit 1
fi

UPDATE_FILE=$(ls $UPDATE_FILE | head -1)
echo "📦 Found update file: $UPDATE_FILE"

# 创建备份 / Create backup
echo "💾 Creating backup..."
sudo su - nodebb -c "
cd $NODEBB_DIR
tar -czf $BACKUP_DIR/nodebb-pre-update-$DATE.tar.gz \
    --exclude='node_modules' \
    --exclude='public/uploads' \
    --exclude='logs' \
    .
"

# 停止服务 / Stop service
echo "🛑 Stopping NodeBB service..."
sudo systemctl stop nodebb

# 解压更新 / Extract update
echo "📂 Extracting update..."
cd /tmp
tar -xzf $(basename $UPDATE_FILE)

# 同步文件 / Sync files
echo "🔄 Syncing files..."
sudo rsync -av --delete \
    --exclude='node_modules' \
    --exclude='config.json' \
    --exclude='public/uploads' \
    --exclude='logs' \
    nodebb/ $NODEBB_DIR/

# 修复权限 / Fix permissions
sudo chown -R nodebb:nodebb $NODEBB_DIR

# 更新依赖 / Update dependencies
echo "📚 Updating dependencies..."
sudo su - nodebb -c "
cd $NODEBB_DIR
if [ -f package-lock.json ]; then
    npm ci --production
else
    npm install --production
fi
"

# 构建 / Build
echo "🔨 Building NodeBB..."
sudo su - nodebb -c "
cd $NODEBB_DIR
./nodebb build
"

# 启动服务 / Start service
echo "🚀 Starting NodeBB service..."
sudo systemctl start nodebb

# 等待启动 / Wait for startup
sleep 10

# 检查状态 / Check status
if sudo systemctl is-active --quiet nodebb; then
    echo "✅ NodeBB update completed successfully!"
    echo "🌐 Website should be available at: https://your-domain.com"
else
    echo "❌ NodeBB failed to start after update!"
    echo "🔄 Rolling back..."

    # 回滚 / Rollback
    sudo systemctl stop nodebb
    sudo su - nodebb -c "
    cd $NODEBB_DIR
    tar -xzf $BACKUP_DIR/nodebb-pre-update-$DATE.tar.gz
    ./nodebb build
    "
    sudo systemctl start nodebb

    echo "🔙 Rollback completed. Check logs for issues."
    exit 1
fi

# 清理 / Cleanup
echo "🧹 Cleaning up..."
rm -f /tmp/nodebb-update-*.tar.gz
rm -rf /tmp/nodebb

echo "🎉 Update process completed!"
```

```bash
# 使脚本可执行 / Make script executable
sudo chmod +x /opt/scripts/update-nodebb.sh
sudo mkdir -p /opt/scripts
```

## 📋 更新检查清单 / Update Checklist

### 🧪 **更新前检查 / Pre-Update Checks**

- [ ] **本地测试通过 / Local testing passed**
- [ ] **备份当前生产环境 / Backup current production**
- [ ] **检查服务器磁盘空间 / Check server disk space**
- [ ] **确认更新时间窗口 / Confirm maintenance window**

### 🚀 **执行更新 / Execute Update**

- [ ] **停止 NodeBB 服务 / Stop NodeBB service**
- [ ] **传输新代码 / Transfer new code**
- [ ] **同步文件 / Sync files**
- [ ] **更新依赖 / Update dependencies**
- [ ] **构建应用 / Build application**
- [ ] **启动服务 / Start service**

### ✅ **更新后验证 / Post-Update Verification**

- [ ] **服务状态正常 / Service status OK**
- [ ] **网站可访问 / Website accessible**
- [ ] **关键功能测试 / Key functions testing**
  - [ ] 用户注册和登录
  - [ ] 投票功能
  - [ ] 地址显示
  - [ ] 管理员面板
- [ ] **性能检查 / Performance check**
- [ ] **日志检查 / Log review**

## 🚨 回滚程序 / Rollback Procedure

如果更新出现问题：

```bash
# 紧急回滚 / Emergency rollback
sudo systemctl stop nodebb

# 恢复备份 / Restore backup
sudo su - nodebb
cd /opt/nodebb
LATEST_BACKUP=$(ls -t /opt/backups/nodebb-pre-update-*.tar.gz | head -1)
tar -xzf $LATEST_BACKUP
./nodebb build
exit

# 重启服务 / Restart service
sudo systemctl start nodebb

# 检查状态 / Check status
sudo systemctl status nodebb
```

## 🔄 不同类型更新的具体步骤 / Specific Steps for Different Update Types

### 📝 **纯前端更新 / Frontend-only Updates**

(模板、样式、客户端 JS)

```bash
# 只需要构建和重启 / Only need build and restart
sudo systemctl stop nodebb
sudo su - nodebb -c "cd /opt/nodebb && ./nodebb build"
sudo systemctl start nodebb
```

### ⚙️ **插件更新 / Plugin Updates**

```bash
# 如果是 npm 插件 / If npm plugin
sudo su - nodebb -c "cd /opt/nodebb && npm install plugin-name@latest"

# 如果是自定义插件文件 / If custom plugin files
# 按照正常更新流程，确保插件文件被传输
```

### 🗄️ **数据库相关更新 / Database-related Updates**

```bash
# 如果有数据库迁移 / If there are database migrations
sudo su - nodebb -c "cd /opt/nodebb && ./nodebb upgrade"
```

## 💡 最佳实践 / Best Practices

### 1. **版本控制 / Version Control**

- 使用 Git 标签标记发布版本
- 维护变更日志
- 记录每次更新的内容

### 2. **安全更新 / Safe Updates**

- 在低流量时间更新
- 始终先备份
- 测试回滚程序

### 3. **监控 / Monitoring**

- 更新后监控错误日志
- 检查性能指标
- 用户反馈收集

### 4. **自动化 / Automation**

- 使用脚本减少人为错误
- 设置更新通知
- 定期备份自动化

## 📞 紧急情况 / Emergency Situations

如果遇到严重问题：

1. **立即回滚** / Immediate rollback
2. **检查日志** / Check logs
3. **联系技术支持** / Contact technical support
4. **记录问题** / Document issues

---

## 🎯 总结 / Summary

**常规代码更新只需要**：

1. 📦 **传输代码** (5-10 分钟)
2. 🔨 **构建应用** (2-5 分钟)
3. 🔄 **重启服务** (1-2 分钟)

**总停机时间**: 通常只需要 **10-20 分钟**，而不是重新部署的几小时！

通过使用智能更新脚本，您可以让这个过程变得更加自动化和可靠。记住：**备份、测试、部署、验证** 是安全更新的四个关键步骤！ 🛡️✨
