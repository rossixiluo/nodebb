# NodeBB Google Cloud Platform 部署指南 / GCP Deployment Guide

## 📋 概述 / Overview

本指南将帮助您将定制化的 NodeBB 论坛从本地 macOS 开发环境部署到 Google Cloud Platform (GCP) 的 Linux 服务器上。

### 当前定制功能 / Current Customizations

- ✅ 微信登录集成 / WeChat Login Integration
- ✅ 中文语言支持 / Chinese Language Support
- ✅ 投票功能增强 / Enhanced Poll Functionality
- ✅ 业主信息管理 / Residential Info Management
- ✅ 地址显示功能 / Address Display Features

## 🏗️ 部署架构 / Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Google Cloud Platform                    │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   Compute Engine │  │   Cloud Storage │  │  Cloud Firewall │ │
│  │                 │  │                 │  │                 │ │
│  │ • Ubuntu 22.04  │  │ • File Uploads  │  │ • HTTP(S) Rules │ │
│  │ • Node.js 18+   │  │ • Static Assets │  │ • SSH Access    │ │
│  │ • MongoDB 6.0+  │  │ • Backups       │  │ • Custom Ports  │ │
│  │ • Nginx Proxy   │  │                 │  │                 │ │
│  │ • SSL (Let's    │  │                 │  │                 │ │
│  │   Encrypt)      │  │                 │  │                 │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Step 1: 设置 Google Cloud VM / Set up GCP VM Instance

### 1.1 创建虚拟机实例 / Create VM Instance

```bash
# 设置项目 ID / Set Project ID
export PROJECT_ID="your-project-id"
export VM_NAME="nodebb-forum"
export ZONE="asia-southeast1-a"  # 选择距离用户最近的区域

# 创建 VM 实例 / Create VM Instance
gcloud compute instances create $VM_NAME \
    --project=$PROJECT_ID \
    --zone=$ZONE \
    --machine-type=e2-standard-2 \
    --network-interface=network-tier=PREMIUM,stack-type=IPV4_ONLY,subnet=default \
    --maintenance-policy=MIGRATE \
    --provisioning-model=STANDARD \
    --service-account=your-service-account@$PROJECT_ID.iam.gserviceaccount.com \
    --scopes=https://www.googleapis.com/auth/devstorage.read_only,https://www.googleapis.com/auth/logging.write,https://www.googleapis.com/auth/monitoring.write,https://www.googleapis.com/auth/servicecontrol,https://www.googleapis.com/auth/service.management.readonly,https://www.googleapis.com/auth/trace.append \
    --create-disk=auto-delete=yes,boot=yes,device-name=$VM_NAME,image=projects/ubuntu-os-cloud/global/images/ubuntu-2204-jammy-v20231213,mode=rw,size=50,type=projects/$PROJECT_ID/zones/$ZONE/diskTypes/pd-balanced \
    --no-shielded-secure-boot \
    --shielded-vtpm \
    --shielded-integrity-monitoring \
    --labels=environment=production,app=nodebb \
    --reservation-affinity=any
```

### 1.2 配置防火墙规则 / Configure Firewall Rules

```bash
# 允许 HTTP 流量 / Allow HTTP traffic
gcloud compute firewall-rules create allow-http-nodebb \
    --allow tcp:80 \
    --source-ranges 0.0.0.0/0 \
    --description "Allow HTTP access to NodeBB"

# 允许 HTTPS 流量 / Allow HTTPS traffic
gcloud compute firewall-rules create allow-https-nodebb \
    --allow tcp:443 \
    --source-ranges 0.0.0.0/0 \
    --description "Allow HTTPS access to NodeBB"

# 允许 NodeBB 默认端口 / Allow NodeBB default port
gcloud compute firewall-rules create allow-nodebb-port \
    --allow tcp:4567 \
    --source-ranges 0.0.0.0/0 \
    --description "Allow direct access to NodeBB port"
```

### 1.3 获取外部 IP / Get External IP

```bash
# 获取实例外部 IP / Get instance external IP
gcloud compute instances describe $VM_NAME --zone=$ZONE --format='get(networkInterfaces[0].accessConfigs[0].natIP)'

# 设置静态 IP (可选) / Set static IP (optional)
gcloud compute addresses create nodebb-static-ip --region=asia-southeast1
gcloud compute instances set-external-ip $VM_NAME --zone=$ZONE --address nodebb-static-ip
```

## 🔧 Step 2: 服务器环境准备 / Server Environment Setup

### 2.1 连接到服务器 / Connect to Server

```bash
# SSH 连接到服务器 / SSH to server
gcloud compute ssh $VM_NAME --zone=$ZONE

# 或使用 IP 地址直接连接 / Or connect directly with IP
# ssh -i ~/.ssh/your-key username@external-ip
```

### 2.2 系统更新和基础软件安装 / System Update and Basic Software

```bash
# 更新系统 / Update system
sudo apt update && sudo apt upgrade -y

# 安装基础工具 / Install basic tools
sudo apt install -y curl wget git build-essential python3-pip nginx ufw

# 安装 Node.js 18.x / Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 验证安装 / Verify installation
node --version  # 应该显示 v18.x.x
npm --version
```

### 2.3 MongoDB 安装 / MongoDB Installation

```bash
# 导入 MongoDB 公钥 / Import MongoDB public key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# 添加 MongoDB 仓库 / Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# 更新包列表并安装 MongoDB / Update and install MongoDB
sudo apt update
sudo apt install -y mongodb-org

# 启动并启用 MongoDB / Start and enable MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# 验证 MongoDB 状态 / Verify MongoDB status
sudo systemctl status mongod
```

### 2.4 创建 NodeBB 用户 / Create NodeBB User

```bash
# 创建专用用户 / Create dedicated user
sudo adduser --system --shell /bin/bash --home /opt/nodebb --group nodebb

# 切换到 NodeBB 用户 / Switch to NodeBB user
sudo su - nodebb
```

## 📦 Step 3: GitHub 代码仓库设置 / GitHub Repository Setup

### 3.1 在本地创建 GitHub 仓库 / Create GitHub Repository on Local

在**本地 macOS 机器**上执行：

```bash
# 进入 NodeBB 目录 / Enter NodeBB directory
cd /Users/luoxi/Desktop/DevPlayGround/YanlordForum/nodebb

# 初始化 Git 仓库 / Initialize Git repository
git init

# 创建 .gitignore 文件 / Create .gitignore file
cat > .gitignore << 'EOF'
# Dependencies
node_modules/
npm-debug.log*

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

# Config files (will be created separately on server)
config.json
.env

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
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
EOF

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

# 创建 GitHub 仓库 (使用 GitHub CLI) / Create GitHub repository (using GitHub CLI)
# 安装 GitHub CLI: brew install gh
gh auth login
gh repo create yanlord-nodebb-forum --private --description "Customized NodeBB forum for Yanlord residential community"

# 或者手动在 GitHub 网站创建私有仓库 / Or manually create private repository on GitHub website
# 然后添加远程仓库 / Then add remote repository:
git remote add origin https://github.com/yourusername/yanlord-nodebb-forum.git

# 推送到 GitHub / Push to GitHub
git branch -M main
git push -u origin main
```

### 3.2 在服务器设置 Git 和克隆仓库 / Setup Git and Clone Repository on Server

在**服务器**上执行：

```bash
# 安装 Git / Install Git
sudo apt install -y git

# 配置 Git 用户 / Configure Git user
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"

# 为自动部署创建 SSH 密钥 / Create SSH key for automated deployment
ssh-keygen -t ed25519 -C "nodebb-deploy@your-domain.com" -f ~/.ssh/nodebb_deploy -N ""

# 显示公钥 / Display public key
echo "Copy this key to GitHub Deploy Keys:"
cat ~/.ssh/nodebb_deploy.pub

# 配置 SSH 使用部署密钥 / Configure SSH to use deploy key
cat >> ~/.ssh/config << 'EOF'
Host github.com
  HostName github.com
  User git
  IdentityFile ~/.ssh/nodebb_deploy
  IdentitiesOnly yes
EOF

chmod 600 ~/.ssh/config

# 切换到 NodeBB 用户 / Switch to NodeBB user
sudo su - nodebb

# 克隆仓库 / Clone repository
cd /opt
sudo git clone git@github.com:yourusername/yanlord-nodebb-forum.git nodebb

# 如果 SSH 不工作，使用 HTTPS (需要 Personal Access Token) / If SSH doesn't work, use HTTPS
# sudo git clone https://github.com/yourusername/yanlord-nodebb-forum.git nodebb

# 设置权限 / Set permissions
sudo chown -R nodebb:nodebb /opt/nodebb

# 进入目录 / Enter directory
cd /opt/nodebb

# 创建生产环境配置 / Create production configuration
cp config.production.json config.json

# 编辑实际的生产配置 / Edit actual production config
nano config.json
# 替换所有 REPLACE_WITH_* 占位符为实际值 / Replace all REPLACE_WITH_* placeholders with actual values

# 安装依赖 / Install dependencies
npm install --production
```

### 3.3 创建自动化部署脚本 / Create Automated Deployment Script

```bash
# 创建脚本目录 / Create scripts directory
sudo mkdir -p /opt/scripts

# 创建部署脚本 / Create deployment script
sudo nano /opt/scripts/deploy-nodebb.sh
```

添加以下内容到部署脚本 / Add the following content to deployment script:

```bash
#!/bin/bash
# NodeBB GitHub Auto-Deployment Script

set -e  # 出错时退出 / Exit on error

# 配置 / Configuration
REPO_DIR="/opt/nodebb"
BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BRANCH="main"

# 颜色输出 / Colored output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

# 拉取最新代码 / Pull latest code
log "📥 Pulling latest code from GitHub..."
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
git reset --hard origin/$BRANCH

# 检查并安装依赖 / Check and install dependencies
if [ "package-lock.json" -nt "node_modules" ] || [ ! -d "node_modules" ]; then
    log "📚 Installing/updating dependencies..."
    npm ci --production
    success "Dependencies updated"
else
    log "📚 Dependencies are up to date"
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
    if curl -f -s -o /dev/null http://localhost:4567; then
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
ls -t nodebb-pre-deploy-*.tar.gz 2>/dev/null | tail -n +6 | xargs -r rm

success "🎯 Deployment process completed!"
EOF

# 使脚本可执行 / Make script executable
sudo chmod +x /opt/scripts/deploy-nodebb.sh
sudo chown nodebb:nodebb /opt/scripts/deploy-nodebb.sh

# 为 nodebb 用户添加部署别名 / Add deployment alias for nodebb user
sudo su - nodebb -c "echo 'alias deploy=\"/opt/scripts/deploy-nodebb.sh\"' >> ~/.bashrc"
```

## 🗄️ Step 4: 数据库设置 / Database Setup

### 4.1 MongoDB 安全配置 / MongoDB Security Configuration

```bash
# 连接到 MongoDB / Connect to MongoDB
mongosh

# 创建管理员用户 / Create admin user
use admin
db.createUser({
  user: "admin",
  pwd: "your-strong-admin-password",
  roles: [ { role: "userAdminAnyDatabase", db: "admin" } ]
})

# 创建 NodeBB 数据库用户 / Create NodeBB database user
use nodebb
db.createUser({
  user: "nodebb",
  pwd: "your-strong-nodebb-password",
  roles: [ { role: "readWrite", db: "nodebb" } ]
})

# 退出 MongoDB / Exit MongoDB
exit
```

### 4.2 启用 MongoDB 认证 / Enable MongoDB Authentication

```bash
# 编辑 MongoDB 配置 / Edit MongoDB configuration
sudo nano /etc/mongod.conf

# 添加以下内容 / Add the following content:
security:
  authorization: enabled

# 重启 MongoDB / Restart MongoDB
sudo systemctl restart mongod
```

### 4.3 数据迁移 / Data Migration

在**本地机器**上：

```bash
# 导出本地数据 / Export local data
mongodump --db nodebb --out /tmp/nodebb-backup

# 传输数据到服务器 / Transfer data to server
tar -czf nodebb-data.tar.gz -C /tmp nodebb-backup
gcloud compute scp nodebb-data.tar.gz $VM_NAME:/tmp/ --zone=$ZONE
```

在**服务器**上：

```bash
# 解压并导入数据 / Extract and import data
cd /tmp
tar -xzf nodebb-data.tar.gz

# 导入数据 / Import data
mongorestore --username nodebb --password your-strong-nodebb-password --authenticationDatabase nodebb --db nodebb nodebb-backup/nodebb/

# 清理临时文件 / Clean up temp files
rm -rf /tmp/nodebb-backup /tmp/nodebb-data.tar.gz
```

## ⚙️ Step 5: NodeBB 配置 / NodeBB Configuration

### 5.1 修改配置文件 / Modify Configuration File

```bash
# 切换到 NodeBB 用户 / Switch to NodeBB user
sudo su - nodebb
cd /opt/nodebb

# 复制配置模板 / Copy configuration template
cp config.json config.json.backup

# 编辑配置文件 / Edit configuration file
nano config.json
```

更新 `config.json`：

```json
{
  "url": "https://your-domain.com",
  "secret": "your-very-long-random-secret-key",
  "database": "mongo",
  "port": 4567,
  "mongo": {
    "host": "127.0.0.1",
    "port": 27017,
    "username": "nodebb",
    "password": "your-strong-nodebb-password",
    "database": "nodebb"
  },
  "bcrypt_rounds": 12,
  "upload_path": "/opt/nodebb/public/uploads",
  "sessionStore": {
    "name": "mongo",
    "host": "127.0.0.1",
    "port": 27017,
    "username": "nodebb",
    "password": "your-strong-nodebb-password",
    "database": "nodebb"
  }
}
```

### 5.2 环境变量设置 / Environment Variables

```bash
# 创建环境变量文件 / Create environment file
nano /opt/nodebb/.env

# 添加内容 / Add content:
NODE_ENV=production
PORT=4567
NODEBB_SECRET=your-very-long-random-secret-key
MONGO_USERNAME=nodebb
MONGO_PASSWORD=your-strong-nodebb-password
MONGO_DATABASE=nodebb
```

## 🔒 Step 6: SSL 和 Nginx 配置 / SSL and Nginx Configuration

### 6.1 安装 Certbot / Install Certbot

```bash
# 安装 Certbot / Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取 SSL 证书 / Get SSL certificate
sudo certbot --nginx -d your-domain.com
```

### 6.2 配置 Nginx / Configure Nginx

```bash
# 创建 Nginx 配置 / Create Nginx configuration
sudo nano /etc/nginx/sites-available/nodebb

# 添加配置内容 / Add configuration content:
```

```nginx
# NodeBB Nginx Configuration
map $http_upgrade $connection_upgrade {
    default upgrade;
    '' close;
}

server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/xml+rss
        application/json;

    # Upload size limit
    client_max_body_size 50M;

    # Static files
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        root /opt/nodebb/public;
        expires 30d;
        add_header Cache-Control "public, immutable";
        try_files $uri @nodebb;
    }

    # Proxy to NodeBB
    location / {
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Host $http_host;
        proxy_set_header X-NginX-Proxy true;

        proxy_pass http://127.0.0.1:4567;
        proxy_redirect off;

        # Socket.IO Support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }

    location @nodebb {
        proxy_pass http://127.0.0.1:4567;
    }
}
```

### 6.3 启用 Nginx 配置 / Enable Nginx Configuration

```bash
# 启用站点 / Enable site
sudo ln -s /etc/nginx/sites-available/nodebb /etc/nginx/sites-enabled/

# 测试 Nginx 配置 / Test Nginx configuration
sudo nginx -t

# 重启 Nginx / Restart Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx
```

## 🚀 Step 7: 启动服务 / Start Services

### 7.1 创建 Systemd 服务 / Create Systemd Service

```bash
# 创建 NodeBB 服务文件 / Create NodeBB service file
sudo nano /etc/systemd/system/nodebb.service
```

```ini
[Unit]
Description=NodeBB Forum
Documentation=https://docs.nodebb.org
After=network.target mongod.service
Wants=mongod.service

[Service]
Type=simple
User=nodebb
Group=nodebb
WorkingDirectory=/opt/nodebb
Environment=NODE_ENV=production
Environment=daemon=false
ExecStart=/usr/bin/node loader.js
Restart=always
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=nodebb

[Install]
WantedBy=multi-user.target
```

### 7.2 启动 NodeBB / Start NodeBB

```bash
# 重新加载 systemd / Reload systemd
sudo systemctl daemon-reload

# 构建 NodeBB / Build NodeBB
sudo su - nodebb
cd /opt/nodebb
./nodebb build
exit

# 启动 NodeBB 服务 / Start NodeBB service
sudo systemctl start nodebb
sudo systemctl enable nodebb

# 检查服务状态 / Check service status
sudo systemctl status nodebb

# 查看日志 / View logs
sudo journalctl -u nodebb -f
```

## 🔥 Step 8: 防火墙配置 / Firewall Configuration

### 8.1 配置 UFW / Configure UFW

```bash
# 启用 UFW / Enable UFW
sudo ufw enable

# 允许 SSH / Allow SSH
sudo ufw allow ssh

# 允许 HTTP 和 HTTPS / Allow HTTP and HTTPS
sudo ufw allow 'Nginx Full'

# 如果需要直接访问 NodeBB 端口 / If direct NodeBB access needed
sudo ufw allow 4567

# 检查状态 / Check status
sudo ufw status
```

## 📊 Step 9: 监控和维护 / Monitoring and Maintenance

### 9.1 日志管理 / Log Management

```bash
# 查看 NodeBB 日志 / View NodeBB logs
sudo journalctl -u nodebb -f

# 查看 Nginx 日志 / View Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# 查看 MongoDB 日志 / View MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log
```

### 9.2 备份脚本 / Backup Script

创建自动备份脚本：

```bash
# 创建备份目录 / Create backup directory
sudo mkdir -p /opt/backups

# 创建备份脚本 / Create backup script
sudo nano /opt/backups/backup-nodebb.sh
```

```bash
#!/bin/bash
# NodeBB Backup Script

BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="nodebb_backup_$DATE"

# 创建备份目录 / Create backup directory
mkdir -p "$BACKUP_DIR/$BACKUP_NAME"

# 备份数据库 / Backup database
mongodump --username nodebb --password your-strong-nodebb-password \
          --authenticationDatabase nodebb --db nodebb \
          --out "$BACKUP_DIR/$BACKUP_NAME/db"

# 备份文件 / Backup files
tar -czf "$BACKUP_DIR/$BACKUP_NAME/files.tar.gz" \
    -C /opt/nodebb public/uploads config.json

# 清理旧备份 (保留 7 天) / Clean old backups (keep 7 days)
find $BACKUP_DIR -name "nodebb_backup_*" -type d -mtime +7 -exec rm -rf {} \;

echo "Backup completed: $BACKUP_NAME"
```

```bash
# 使脚本可执行 / Make script executable
sudo chmod +x /opt/backups/backup-nodebb.sh

# 添加 cron 任务 (每日备份) / Add cron job (daily backup)
sudo crontab -e
# 添加: 0 2 * * * /opt/backups/backup-nodebb.sh >> /var/log/nodebb-backup.log 2>&1
```

## ✅ Step 10: 部署验证和日常使用 / Deployment Verification and Daily Usage

### 10.1 GitHub 工作流测试 / GitHub Workflow Testing

**首次部署验证 / Initial Deployment Verification:**

```bash
# 在服务器上测试部署脚本 / Test deployment script on server
sudo su - nodebb
cd /opt/nodebb

# 运行部署脚本 / Run deployment script
deploy

# 检查是否正常工作 / Check if working properly
sudo systemctl status nodebb
curl -I http://localhost:4567
```

**日常开发更新流程 / Daily Development Update Workflow:**

```bash
# 在本地 macOS 上 / On local macOS
cd /Users/luoxi/Desktop/DevPlayGround/YanlordForum/nodebb

# 进行开发 / Make changes
# ... 编辑代码 ...

# 提交更改 / Commit changes
git add .
git commit -m "feat: improve address validation and display"
git push

# 在服务器上部署 / Deploy on server
gcloud compute ssh nodebb-forum --zone=asia-southeast1-a
sudo su - nodebb
deploy  # 一个命令完成部署! / One command deployment!
```

### 10.2 功能测试清单 / Functionality Test Checklist

- [ ] **GitHub 工作流 / GitHub Workflow**

  - [ ] 本地 Git 仓库正常推送到 GitHub
  - [ ] 服务器可以拉取最新代码
  - [ ] 部署脚本自动备份和回滚功能正常
  - [ ] `deploy` 命令一键部署成功

- [ ] **基础访问 / Basic Access**

  - [ ] HTTP 重定向到 HTTPS 正常工作
  - [ ] 网站可通过域名正常访问
  - [ ] 首页加载正常

- [ ] **用户功能 / User Features**

  - [ ] 用户注册功能正常
  - [ ] 邮箱验证功能正常
  - [ ] 业主信息 (地址) 功能正常
  - [ ] 用户资料页显示地址

- [ ] **论坛功能 / Forum Features**

  - [ ] 分类浏览正常
  - [ ] 帖子创建和回复正常
  - [ ] 投票功能正常
  - [ ] 投票详情显示地址

- [ ] **定制功能 / Custom Features**
  - [ ] 中文界面显示正常
  - [ ] 微信登录功能正常 (如果配置)
  - [ ] 所有定制插件正常工作

### 10.3 GitHub 部署流程演示 / GitHub Deployment Workflow Demo

**功能开发示例 / Feature Development Example:**

```bash
# 1. 在本地创建功能分支 / Create feature branch locally
git checkout -b feature/improve-poll-ui
git push -u origin feature/improve-poll-ui

# 2. 进行开发 / Make changes
# ... 修改投票界面 ...

# 3. 提交到功能分支 / Commit to feature branch
git add .
git commit -m "feat: improve poll voting interface

- Add better visual indicators for voting options
- Improve mobile responsiveness
- Update Chinese translations
"
git push

# 4. 合并到主分支 / Merge to main branch
git checkout main
git merge feature/improve-poll-ui
git push

# 5. 服务器部署 / Deploy on server
# SSH 到服务器并运行: deploy
```

**紧急修复示例 / Hotfix Example:**

```bash
# 在本地快速修复 / Quick fix locally
git checkout main
git pull
# ... 修复关键问题 ...
git add .
git commit -m "hotfix: fix critical address validation bug"
git push

# 立即部署到生产环境 / Immediate deployment to production
# SSH 到服务器: deploy
```

### 10.2 性能测试 / Performance Testing

```bash
# 测试网站响应时间 / Test website response time
curl -w "Time: %{time_total}s\n" -o /dev/null -s https://your-domain.com

# 检查服务器资源使用 / Check server resource usage
htop
free -h
df -h
```

## 🔧 故障排除 / Troubleshooting

### 常见问题 / Common Issues

1. **NodeBB 无法启动 / NodeBB Won't Start**

   ```bash
   # 检查日志 / Check logs
   sudo journalctl -u nodebb -n 50

   # 检查配置 / Check configuration
   cd /opt/nodebb && npm run setup
   ```

2. **MongoDB 连接问题 / MongoDB Connection Issues**

   ```bash
   # 测试 MongoDB 连接 / Test MongoDB connection
   mongosh --username nodebb --password your-password --authenticationDatabase nodebb
   ```

3. **Nginx 配置问题 / Nginx Configuration Issues**

   ```bash
   # 测试 Nginx 配置 / Test Nginx configuration
   sudo nginx -t

   # 重新加载配置 / Reload configuration
   sudo systemctl reload nginx
   ```

4. **SSL 证书问题 / SSL Certificate Issues**
   ```bash
   # 更新证书 / Renew certificate
   sudo certbot renew --dry-run
   ```

## 📈 性能优化 / Performance Optimization

### 数据库优化 / Database Optimization

```bash
# MongoDB 性能调优 / MongoDB performance tuning
sudo nano /etc/mongod.conf

# 添加 / Add:
storage:
  wiredTiger:
    engineConfig:
      cacheSizeGB: 2  # 根据服务器内存调整
```

### 缓存配置 / Cache Configuration

在 NodeBB 管理后台配置 Redis 缓存 (可选)：

```bash
# 安装 Redis / Install Redis
sudo apt install -y redis-server

# 配置 Redis / Configure Redis
sudo systemctl enable redis-server
sudo systemctl start redis-server
```

## 🔮 后续优化建议 / Future Optimization Suggestions

1. **CDN 集成 / CDN Integration**

   - 使用 Google Cloud CDN 加速静态资源
   - 配置图片压缩和优化

2. **负载均衡 / Load Balancing**

   - 多实例部署 (如需要)
   - 数据库主从复制

3. **监控和告警 / Monitoring and Alerts**

   - Google Cloud Monitoring
   - Uptime 监控
   - 邮件/短信告警

4. **自动部署 / Automated Deployment**
   - CI/CD 管道设置
   - 自动测试和部署

---

## 🚀 GitHub 工作流的优势 / Advantages of GitHub Workflow

### 与传统部署方式对比 / Comparison with Traditional Deployment

| 特性         | 传统文件传输     | GitHub 工作流         |
| ------------ | ---------------- | --------------------- |
| **部署命令** | 10+ 个复杂命令   | `git push` + `deploy` |
| **版本控制** | ❌ 无历史记录    | ✅ 完整版本历史       |
| **回滚能力** | ⚠️ 需要手动备份  | ✅ 一键回滚到任何版本 |
| **协作开发** | ❌ 困难          | ✅ 专业团队协作       |
| **代码安全** | ⚠️ 容易丢失      | ✅ 云端安全备份       |
| **部署时间** | 20-30 分钟       | 5-10 分钟             |
| **出错风险** | ⚠️ 高 (人为错误) | ✅ 低 (自动化)        |

### 🎯 实际使用体验 / Real Usage Experience

**开发新功能 / Developing New Features:**

```bash
# 本地开发 / Local development
vim src/controllers/accounts/profile.js  # 修改代码
git add . && git commit -m "feat: improve address display"
git push

# 服务器部署 / Server deployment
ssh server "sudo su - nodebb -c 'deploy'"  # 一行命令!
```

**紧急修复 / Emergency Fixes:**

```bash
# 发现问题 -> 本地修复 -> 推送 -> 部署
# 整个过程只需要 5-10 分钟!
```

**版本回滚 / Version Rollback:**

```bash
# 如果新版本有问题
git log --oneline  # 查看历史
git reset --hard abc123  # 回滚到稳定版本
deploy  # 重新部署
```

## 🎉 部署完成 / Deployment Complete!

恭喜！您的定制化 NodeBB 论坛现在已经成功部署到 Google Cloud Platform 上，并且配置了专业的 GitHub 工作流！

### 📍 访问信息 / Access Information

- **网站地址**: https://your-domain.com
- **管理后台**: https://your-domain.com/admin
- **GitHub 仓库**: https://github.com/yourusername/yanlord-nodebb-forum
- **服务器 IP**: `gcloud compute instances describe $VM_NAME --zone=$ZONE --format='get(networkInterfaces[0].accessConfigs[0].natIP)'`

### 🔄 日常维护命令 / Daily Maintenance Commands

**在本地开发 / Local Development:**

```bash
cd /Users/luoxi/Desktop/DevPlayGround/YanlordForum/nodebb
# 进行开发...
git add . && git commit -m "描述更改"
git push
```

**在服务器部署 / Server Deployment:**

```bash
gcloud compute ssh nodebb-forum --zone=asia-southeast1-a
sudo su - nodebb
deploy  # 一键部署!
```

**查看服务状态 / Check Service Status:**

```bash
sudo systemctl status nodebb
sudo journalctl -u nodebb -f  # 查看实时日志
```

### 🎯 下一步 / Next Steps

1. **域名配置 / Domain Configuration**

   - 配置域名 DNS A 记录指向服务器 IP
   - 等待 DNS 传播 (通常 1-24 小时)

2. **SSL 证书 / SSL Certificate**

   - 域名解析生效后运行: `sudo certbot --nginx -d your-domain.com`

3. **GitHub 工作流熟悉 / Familiarize with GitHub Workflow**

   - 练习使用 `git add`, `git commit`, `git push`
   - 熟悉 `deploy` 命令的使用

4. **功能测试 / Feature Testing**

   - 测试所有定制功能是否正常
   - 验证地址显示、投票功能、中文界面

5. **备份和监控 / Backup and Monitoring**
   - 确认自动备份脚本运行正常
   - 设置网站监控和告警

### 🔥 特色功能总结 / Custom Features Summary

您的论坛现在具备以下定制功能：

✅ **业主信息管理** - Phase-Building-Room 地址系统  
✅ **投票功能增强** - 详细投票者信息和地址显示  
✅ **中文界面支持** - 完整的中文语言包  
✅ **地址显示功能** - 用户资料和投票详情中显示地址  
✅ **专业部署流程** - GitHub 版本控制和自动化部署

### 💡 日常使用技巧 / Daily Usage Tips

1. **开发新功能** - 创建功能分支，开发完成后合并到 main
2. **紧急修复** - 直接在 main 分支修复并立即部署
3. **版本管理** - 使用有意义的提交信息，便于后续追踪
4. **定期备份** - 自动备份脚本每天运行，也可手动备份
5. **监控日志** - 定期检查服务日志，及时发现潜在问题

记住，现在您只需要两个命令就能完成部署：

1. 本地: `git push`
2. 服务器: `deploy`

专业、简单、可靠！🚀✨

---

**🏠 专为仁恒河滨城业主打造的社区论坛现已就绪！**
