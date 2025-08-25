# NodeBB GitHub 部署工作流 / GitHub Deployment Workflow

## 📋 概述 / Overview

使用 GitHub 进行代码同步和部署是最佳实践，提供版本控制、协作能力和自动化部署选项。本指南将帮助您建立专业的 Git 工作流。

## 🏗️ GitHub 工作流架构 / GitHub Workflow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    GitHub Repository                        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │     main        │  │   development   │  │    feature/*    │ │
│  │   (production)  │  │     branch      │  │    branches     │ │
│  │                 │  │                 │  │                 │ │
│  │ • 生产就绪代码   │  │ • 开发中的功能   │  │ • 新功能开发     │ │
│  │ • 稳定版本      │  │ • 集成测试      │  │ • 实验性改动     │ │
│  │ • 自动部署      │  │ • 代码审查      │  │ • Pull Request  │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 Google Cloud Server                         │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ git pull origin main → build → restart → verify        │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Step 1: 创建 GitHub 仓库 / Create GitHub Repository

### 1.1 初始化本地仓库 / Initialize Local Repository

```bash
# 在本地 NodeBB 目录中 / In local NodeBB directory
cd /Users/luoxi/Desktop/DevPlayGround/YanlordForum/nodebb

# 初始化 Git 仓库 / Initialize Git repository
git init

# 创建 .gitignore 文件 / Create .gitignore file
cat > .gitignore << 'EOF'
# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Logs
logs/
*.log

# Build output
build/
public/uploads/
public/src/modules/
public/vendor/

# Config files (security)
config.json
.env

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE files
.vscode/
.idea/
*.swp
*.swo

# Backup files
*.backup
*.bak

# Cache
.cache/
.tmp/

# PM2
ecosystem.config.js
EOF

# 添加文件到 Git / Add files to Git
git add .

# 创建初始提交 / Create initial commit
git commit -m "Initial commit: NodeBB with custom features

Features included:
- Chinese language support
- WeChat login integration (placeholder)
- Enhanced poll functionality with voting details
- Residential info management (Phase-Building-Room)
- Address display on profile and poll details
"
```

### 1.2 创建 GitHub 仓库 / Create GitHub Repository

```bash
# 使用 GitHub CLI (推荐) / Using GitHub CLI (recommended)
# 安装 GitHub CLI: brew install gh
gh auth login
gh repo create yanlord-nodebb-forum --private --description "Customized NodeBB forum for Yanlord residential community"

# 或者手动在 GitHub 网站创建私有仓库
# Or manually create private repository on GitHub website
```

### 1.3 连接远程仓库 / Connect Remote Repository

```bash
# 添加远程仓库 / Add remote repository
git remote add origin https://github.com/yourusername/yanlord-nodebb-forum.git

# 创建并切换到 main 分支 / Create and switch to main branch
git branch -M main

# 推送到 GitHub / Push to GitHub
git push -u origin main
```

## 🔧 Step 2: 配置文件管理 / Configuration File Management

### 2.1 创建配置模板 / Create Configuration Templates

```bash
# 创建生产环境配置模板 / Create production config template
cat > config.production.json << 'EOF'
{
  "url": "https://your-domain.com",
  "secret": "REPLACE_WITH_PRODUCTION_SECRET",
  "database": "mongo",
  "port": 4567,
  "mongo": {
    "host": "127.0.0.1",
    "port": 27017,
    "username": "nodebb",
    "password": "REPLACE_WITH_PRODUCTION_PASSWORD",
    "database": "nodebb"
  },
  "bcrypt_rounds": 12,
  "upload_path": "/opt/nodebb/public/uploads",
  "sessionStore": {
    "name": "mongo",
    "host": "127.0.0.1",
    "port": 27017,
    "username": "nodebb",
    "password": "REPLACE_WITH_PRODUCTION_PASSWORD",
    "database": "nodebb"
  }
}
EOF

# 创建开发环境配置模板 / Create development config template
cat > config.development.json << 'EOF'
{
  "url": "http://localhost:4567",
  "secret": "your-development-secret-key",
  "database": "mongo",
  "port": 4567,
  "mongo": {
    "host": "127.0.0.1",
    "port": 27017,
    "database": "nodebb-dev"
  },
  "bcrypt_rounds": 10,
  "upload_path": "./public/uploads"
}
EOF

# 提交配置模板 / Commit config templates
git add config.*.json
git commit -m "Add configuration templates for different environments"
git push
```

### 2.2 环境变量文件模板 / Environment Variables Template

```bash
# 创建环境变量模板 / Create environment template
cat > .env.example << 'EOF'
# Environment
NODE_ENV=production

# Application
PORT=4567
NODEBB_SECRET=your-very-long-random-secret-key

# Database
MONGO_HOST=127.0.0.1
MONGO_PORT=27017
MONGO_USERNAME=nodebb
MONGO_PASSWORD=your-strong-password
MONGO_DATABASE=nodebb

# Email (Optional)
EMAIL_SMTP_HOST=smtp.example.com
EMAIL_SMTP_PORT=587
EMAIL_SMTP_USER=noreply@your-domain.com
EMAIL_SMTP_PASS=your-email-password

# WeChat Login (Optional)
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret
EOF

git add .env.example
git commit -m "Add environment variables template"
git push
```

## 🖥️ Step 3: 服务器端 Git 设置 / Server-side Git Setup

### 3.1 在服务器安装 Git / Install Git on Server

```bash
# SSH 到服务器 / SSH to server
gcloud compute ssh nodebb-forum --zone=asia-southeast1-a

# 安装 Git / Install Git
sudo apt update
sudo apt install -y git

# 配置 Git 用户 / Configure Git user
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 3.2 在服务器克隆仓库 / Clone Repository on Server

```bash
# 切换到 NodeBB 用户 / Switch to NodeBB user
sudo su - nodebb

# 备份现有代码 (如果存在) / Backup existing code (if exists)
if [ -d "/opt/nodebb" ]; then
    sudo mv /opt/nodebb /opt/nodebb-backup-$(date +%Y%m%d_%H%M%S)
fi

# 克隆仓库 / Clone repository
cd /opt
sudo git clone https://github.com/yourusername/yanlord-nodebb-forum.git nodebb

# 设置权限 / Set permissions
sudo chown -R nodebb:nodebb /opt/nodebb

# 切换到目录 / Change to directory
cd /opt/nodebb

# 创建生产环境配置 / Create production configuration
sudo cp config.production.json config.json

# 编辑实际的生产配置 / Edit actual production config
sudo nano config.json
# 替换所有 REPLACE_WITH_* 占位符为实际值
```

### 3.3 设置部署密钥 / Setup Deploy Key

```bash
# 为自动部署创建 SSH 密钥 / Create SSH key for automated deployment
ssh-keygen -t ed25519 -C "nodebb-deploy@your-domain.com" -f ~/.ssh/nodebb_deploy

# 显示公钥 / Display public key
cat ~/.ssh/nodebb_deploy.pub

# 将公钥添加到 GitHub 仓库的 Deploy Keys
# Go to GitHub: Settings > Deploy keys > Add deploy key
```

## 🔄 Step 4: 自动化部署脚本 / Automated Deployment Script

### 4.1 创建部署脚本 / Create Deployment Script

```bash
# 在服务器创建部署脚本 / Create deployment script on server
sudo mkdir -p /opt/scripts
sudo nano /opt/scripts/deploy-nodebb.sh
```

```bash
#!/bin/bash
# NodeBB GitHub Deployment Script

set -e  # 出错时退出 / Exit on error

# 配置 / Configuration
REPO_DIR="/opt/nodebb"
BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BRANCH="main"  # 或者 "production" / or "production"

# 颜色输出 / Colored output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️ $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

log "🚀 Starting NodeBB deployment from GitHub..."

# 检查是否为 nodebb 用户 / Check if running as nodebb user
if [ "$USER" != "nodebb" ]; then
    error "This script must be run as the nodebb user"
    exit 1
fi

# 进入仓库目录 / Enter repository directory
cd $REPO_DIR

# 检查 Git 状态 / Check Git status
log "📋 Checking Git status..."
git status

# 备份当前版本 / Backup current version
log "💾 Creating backup..."
mkdir -p $BACKUP_DIR
tar -czf $BACKUP_DIR/nodebb-pre-deploy-$DATE.tar.gz \
    --exclude='node_modules' \
    --exclude='public/uploads' \
    --exclude='logs' \
    --exclude='.git' \
    .

success "Backup created: nodebb-pre-deploy-$DATE.tar.gz"

# 停止 NodeBB 服务 / Stop NodeBB service
log "🛑 Stopping NodeBB service..."
sudo systemctl stop nodebb

# 获取最新代码 / Fetch latest code
log "📥 Fetching latest code from GitHub..."
git fetch origin $BRANCH

# 检查是否有更新 / Check if there are updates
LOCAL_COMMIT=$(git rev-parse HEAD)
REMOTE_COMMIT=$(git rev-parse origin/$BRANCH)

if [ "$LOCAL_COMMIT" = "$REMOTE_COMMIT" ]; then
    warning "No new commits found. Current version is up to date."
    log "🚀 Starting NodeBB service..."
    sudo systemctl start nodebb
    success "Deployment completed (no changes)"
    exit 0
fi

log "📊 Updating from commit $LOCAL_COMMIT to $REMOTE_COMMIT"

# 拉取最新代码 / Pull latest code
log "🔄 Pulling latest code..."
git reset --hard origin/$BRANCH

# 检查是否需要更新依赖 / Check if dependencies need update
if [ -f "package-lock.json" ]; then
    if [ "package-lock.json" -nt "node_modules" ] || [ ! -d "node_modules" ]; then
        log "📚 Installing dependencies..."
        npm ci --production
        success "Dependencies updated"
    else
        log "📚 Dependencies are up to date"
    fi
else
    log "📚 Installing dependencies..."
    npm install --production
    success "Dependencies installed"
fi

# 构建 NodeBB / Build NodeBB
log "🔨 Building NodeBB..."
./nodebb build

success "Build completed"

# 启动 NodeBB 服务 / Start NodeBB service
log "🚀 Starting NodeBB service..."
sudo systemctl start nodebb

# 等待服务启动 / Wait for service to start
log "⏳ Waiting for NodeBB to start..."
sleep 15

# 检查服务状态 / Check service status
if sudo systemctl is-active --quiet nodebb; then
    success "NodeBB service is running"

    # 测试网站访问 / Test website access
    log "🌐 Testing website access..."
    if curl -f -s -o /dev/null https://your-domain.com; then
        success "Website is accessible"
    else
        warning "Website test failed, but service is running"
    fi

    success "🎉 Deployment completed successfully!"
    log "📊 Deployment summary:"
    log "   From: $LOCAL_COMMIT"
    log "   To:   $REMOTE_COMMIT"
    log "   Time: $(date)"

else
    error "NodeBB service failed to start!"
    log "🔄 Attempting rollback..."

    # 回滚 / Rollback
    sudo systemctl stop nodebb
    tar -xzf $BACKUP_DIR/nodebb-pre-deploy-$DATE.tar.gz
    ./nodebb build
    sudo systemctl start nodebb

    if sudo systemctl is-active --quiet nodebb; then
        warning "🔙 Rollback completed successfully"
    else
        error "🚨 Rollback failed! Manual intervention required!"
    fi

    exit 1
fi

# 清理旧备份 (保留最近5个) / Cleanup old backups (keep last 5)
log "🧹 Cleaning up old backups..."
cd $BACKUP_DIR
ls -t nodebb-pre-deploy-*.tar.gz | tail -n +6 | xargs -r rm

success "🎯 Deployment process completed!"
```

```bash
# 使脚本可执行 / Make script executable
sudo chmod +x /opt/scripts/deploy-nodebb.sh
sudo chown nodebb:nodebb /opt/scripts/deploy-nodebb.sh
```

### 4.2 创建部署别名 / Create Deployment Alias

```bash
# 为 nodebb 用户添加部署别名 / Add deployment alias for nodebb user
sudo su - nodebb
echo 'alias deploy="/opt/scripts/deploy-nodebb.sh"' >> ~/.bashrc
source ~/.bashrc
exit
```

## 🔄 Step 5: 开发工作流 / Development Workflow

### 5.1 功能开发流程 / Feature Development Flow

```bash
# 在本地 macOS 上 / On local macOS

# 1. 创建功能分支 / Create feature branch
git checkout -b feature/new-voting-options
git push -u origin feature/new-voting-options

# 2. 进行开发 / Make changes
# ... 编辑代码 ...

# 3. 提交更改 / Commit changes
git add .
git commit -m "feat: add new voting options functionality

- Add multiple choice voting
- Improve vote validation
- Update Chinese translations
"

# 4. 推送到 GitHub / Push to GitHub
git push

# 5. 创建 Pull Request / Create Pull Request
gh pr create --title "Add new voting options" --body "This PR adds multiple choice voting functionality"

# 6. 合并到 main / Merge to main (after review)
gh pr merge --squash
```

### 5.2 生产部署流程 / Production Deployment Flow

```bash
# 在本地确保 main 分支最新 / Ensure main branch is up to date locally
git checkout main
git pull origin main

# 在服务器部署 / Deploy on server
gcloud compute ssh nodebb-forum --zone=asia-southeast1-a
sudo su - nodebb
deploy  # 使用我们创建的别名 / Use the alias we created
```

## 📊 Step 6: CI/CD 自动化 (可选) / CI/CD Automation (Optional)

### 6.1 GitHub Actions 工作流 / GitHub Actions Workflow

```bash
# 创建 GitHub Actions 配置 / Create GitHub Actions configuration
mkdir -p .github/workflows
cat > .github/workflows/deploy.yml << 'EOF'
name: Deploy to Production

on:
  push:
    branches: [ main ]
  workflow_dispatch: # 允许手动触发 / Allow manual trigger

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
    - name: Deploy to server
      uses: appleboy/ssh-action@v0.1.5
      with:
        host: ${{ secrets.HOST }}
        username: ${{ secrets.USERNAME }}
        key: ${{ secrets.SSH_KEY }}
        script: |
          sudo su - nodebb -c "cd /opt/nodebb && /opt/scripts/deploy-nodebb.sh"
EOF

# 提交 CI/CD 配置 / Commit CI/CD configuration
git add .github/
git commit -m "Add GitHub Actions deployment workflow"
git push
```

### 6.2 设置 GitHub Secrets / Setup GitHub Secrets

在 GitHub 仓库设置中添加以下 Secrets:

- `HOST`: 服务器 IP 地址
- `USERNAME`: SSH 用户名 (通常是你的 GCP 用户名)
- `SSH_KEY`: SSH 私钥内容

## 🔧 Step 7: 常用 Git 操作 / Common Git Operations

### 7.1 日常开发操作 / Daily Development Operations

```bash
# 检查状态 / Check status
git status

# 查看更改 / View changes
git diff

# 暂存所有更改 / Stage all changes
git add .

# 提交更改 / Commit changes
git commit -m "fix: resolve address display issue on mobile devices"

# 推送到远程 / Push to remote
git push

# 拉取最新更改 / Pull latest changes
git pull

# 查看提交历史 / View commit history
git log --oneline

# 查看分支 / View branches
git branch -a
```

### 7.2 紧急修复流程 / Hotfix Flow

```bash
# 创建紧急修复分支 / Create hotfix branch
git checkout main
git pull
git checkout -b hotfix/urgent-security-fix

# 进行修复 / Make fix
# ... 编辑代码 ...

# 提交和推送 / Commit and push
git add .
git commit -m "hotfix: fix critical security vulnerability"
git push -u origin hotfix/urgent-security-fix

# 创建 PR 并快速合并 / Create PR and merge quickly
gh pr create --title "URGENT: Security fix" --body "Critical security patch"
gh pr merge --squash

# 立即部署 / Deploy immediately
# 在服务器上: sudo su - nodebb && deploy
```

## 📋 Git 工作流最佳实践 / Git Workflow Best Practices

### 1. **分支策略 / Branching Strategy**

- `main`: 生产就绪代码
- `feature/*`: 新功能开发
- `hotfix/*`: 紧急修复
- `release/*`: 发布准备 (可选)

### 2. **提交信息规范 / Commit Message Convention**

```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式化
refactor: 代码重构
test: 测试相关
chore: 构建工具或辅助工具的变动
```

### 3. **部署流程 / Deployment Process**

1. 本地测试通过
2. 推送到功能分支
3. 创建 Pull Request
4. 代码审查 (可选)
5. 合并到 main
6. 自动或手动部署到生产环境

## 🎯 总结 / Summary

使用 GitHub 的优势：

✅ **版本控制**: 完整的代码历史和变更追踪  
✅ **协作开发**: 多人开发和代码审查  
✅ **自动备份**: 代码安全存储在云端  
✅ **回滚简单**: 一键回到任何历史版本  
✅ **部署自动化**: 一个命令完成部署  
✅ **CI/CD 集成**: 自动测试和部署

现在您可以：

1. **本地开发** → `git push`
2. **服务器部署** → `deploy` (一个命令!)
3. **问题回滚** → `git reset` + `deploy`

这比手动文件传输要专业、安全、高效得多！🚀✨
