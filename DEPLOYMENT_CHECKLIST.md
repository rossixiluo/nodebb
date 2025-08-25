# NodeBB GCP 部署检查清单 / Deployment Checklist

## 📋 部署前准备 / Pre-Deployment

- [ ] **Google Cloud 账户设置 / GCP Account Setup**

  - [ ] 创建或选择 Google Cloud 项目
  - [ ] 启用 Compute Engine API
  - [ ] 设置计费账户
  - [ ] 安装并配置 gcloud CLI

- [ ] **域名准备 / Domain Preparation**

  - [ ] 购买域名 (如 yanlord-forum.com)
  - [ ] 准备 DNS 配置

- [ ] **本地环境检查 / Local Environment Check**
  - [ ] 确认所有定制功能正常工作
  - [ ] 备份本地数据库
  - [ ] 测试配置文件

## 🚀 服务器设置 / Server Setup

- [ ] **GCP VM 创建 / VM Creation**

  - [ ] 创建 e2-standard-2 实例 (或更高配置)
  - [ ] 选择 Ubuntu 22.04 LTS
  - [ ] 配置 50GB SSD 存储
  - [ ] 设置静态外部 IP

- [ ] **防火墙配置 / Firewall Configuration**

  - [ ] 允许 HTTP (端口 80)
  - [ ] 允许 HTTPS (端口 443)
  - [ ] 允许 SSH (端口 22)
  - [ ] 允许 NodeBB (端口 4567) - 临时

- [ ] **SSH 连接测试 / SSH Connection Test**
  - [ ] 使用 gcloud compute ssh 连接
  - [ ] 测试 sudo 权限

## 🔧 环境安装 / Environment Installation

- [ ] **系统更新 / System Update**

  ```bash
  sudo apt update && sudo apt upgrade -y
  ```

- [ ] **Node.js 18.x 安装 / Node.js Installation**

  ```bash
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt install -y nodejs
  node --version  # 验证
  ```

- [ ] **MongoDB 6.0 安装 / MongoDB Installation**

  ```bash
  # 添加仓库并安装
  sudo systemctl start mongod
  sudo systemctl enable mongod
  ```

- [ ] **Nginx 安装 / Nginx Installation**

  ```bash
  sudo apt install -y nginx
  sudo systemctl enable nginx
  ```

- [ ] **其他工具 / Other Tools**
  ```bash
  sudo apt install -y git build-essential python3-pip ufw certbot python3-certbot-nginx
  ```

## 📦 代码部署 / Code Deployment

- [ ] **创建 NodeBB 用户 / Create NodeBB User**

  ```bash
  sudo adduser --system --shell /bin/bash --home /opt/nodebb --group nodebb
  ```

- [ ] **代码传输 / Code Transfer**

  - [ ] 本地打包 (排除 node_modules、.git 等)
  - [ ] 使用 gcloud scp 传输到服务器
  - [ ] 在服务器解压到 /opt/nodebb

- [ ] **依赖安装 / Dependencies Installation**

  ```bash
  cd /opt/nodebb
  npm install --production
  ```

- [ ] **文件权限设置 / File Permissions**
  ```bash
  sudo chown -R nodebb:nodebb /opt/nodebb
  ```

## 🗄️ 数据库配置 / Database Configuration

- [ ] **MongoDB 安全设置 / MongoDB Security**

  - [ ] 创建管理员用户
  - [ ] 创建 NodeBB 数据库用户
  - [ ] 启用认证

- [ ] **数据迁移 / Data Migration**

  - [ ] 从本地导出数据 (mongodump)
  - [ ] 传输到服务器
  - [ ] 导入到服务器 MongoDB (mongorestore)

- [ ] **连接测试 / Connection Test**
  ```bash
  mongosh --username nodebb --password your-password --authenticationDatabase nodebb
  ```

## ⚙️ NodeBB 配置 / NodeBB Configuration

- [ ] **配置文件更新 / Configuration File Update**

  - [ ] 更新 config.json 中的 URL
  - [ ] 配置 MongoDB 连接
  - [ ] 设置生产环境密钥

- [ ] **环境变量 / Environment Variables**

  - [ ] 创建 .env 文件
  - [ ] 设置 NODE_ENV=production

- [ ] **构建测试 / Build Test**
  ```bash
  ./nodebb build
  ./nodebb start  # 临时测试
  ```

## 🔒 SSL 和 Nginx / SSL and Nginx

- [ ] **域名 DNS 配置 / Domain DNS Configuration**

  - [ ] A 记录指向服务器 IP
  - [ ] 等待 DNS 传播 (可能需要几小时)

- [ ] **SSL 证书获取 / SSL Certificate**

  ```bash
  sudo certbot --nginx -d your-domain.com
  ```

- [ ] **Nginx 配置 / Nginx Configuration**

  - [ ] 创建站点配置文件
  - [ ] 配置反向代理
  - [ ] 启用 gzip 压缩
  - [ ] 设置静态文件缓存

- [ ] **配置测试 / Configuration Test**
  ```bash
  sudo nginx -t
  sudo systemctl reload nginx
  ```

## 🚀 服务启动 / Service Startup

- [ ] **Systemd 服务创建 / Systemd Service**

  - [ ] 创建 /etc/systemd/system/nodebb.service
  - [ ] 配置自动重启

- [ ] **服务启动 / Service Start**

  ```bash
  sudo systemctl daemon-reload
  sudo systemctl start nodebb
  sudo systemctl enable nodebb
  ```

- [ ] **状态检查 / Status Check**
  ```bash
  sudo systemctl status nodebb
  sudo journalctl -u nodebb -f
  ```

## 🔥 安全配置 / Security Configuration

- [ ] **UFW 防火墙 / UFW Firewall**

  ```bash
  sudo ufw enable
  sudo ufw allow ssh
  sudo ufw allow 'Nginx Full'
  ```

- [ ] **MongoDB 防火墙 / MongoDB Firewall**

  - [ ] 确保 MongoDB 只监听本地
  - [ ] 禁用外部 MongoDB 访问

- [ ] **定期更新设置 / Automatic Updates**
  ```bash
  sudo apt install unattended-upgrades
  sudo dpkg-reconfigure unattended-upgrades
  ```

## ✅ 功能验证 / Functionality Verification

- [ ] **基础访问测试 / Basic Access Test**

  - [ ] https://your-domain.com 可正常访问
  - [ ] HTTP 自动重定向到 HTTPS
  - [ ] 首页加载速度正常

- [ ] **用户功能测试 / User Features Test**

  - [ ] 用户注册功能
  - [ ] 邮箱验证功能
  - [ ] 业主信息 (地址) 输入
  - [ ] 用户资料页地址显示

- [ ] **论坛功能测试 / Forum Features Test**

  - [ ] 创建分类和帖子
  - [ ] 回复功能
  - [ ] 投票功能
  - [ ] 投票详情地址显示

- [ ] **定制功能测试 / Custom Features Test**
  - [ ] 中文界面正常
  - [ ] 插件功能正常
  - [ ] 管理员面板可访问

## 📊 监控和备份 / Monitoring and Backup

- [ ] **日志配置 / Log Configuration**

  - [ ] 检查 NodeBB 日志
  - [ ] 检查 Nginx 日志
  - [ ] 检查 MongoDB 日志

- [ ] **备份脚本 / Backup Script**

  - [ ] 创建自动备份脚本
  - [ ] 设置 cron 任务
  - [ ] 测试备份恢复

- [ ] **监控设置 / Monitoring Setup**
  - [ ] 设置 uptime 监控
  - [ ] 配置告警通知
  - [ ] 监控服务器资源

## 🎯 性能优化 / Performance Optimization

- [ ] **缓存优化 / Cache Optimization**

  - [ ] Nginx 静态文件缓存
  - [ ] 考虑 Redis 缓存 (可选)

- [ ] **数据库优化 / Database Optimization**

  - [ ] MongoDB 内存配置
  - [ ] 索引优化

- [ ] **网络优化 / Network Optimization**
  - [ ] 考虑 CDN (可选)
  - [ ] Gzip 压缩

## 🔧 故障排除准备 / Troubleshooting Preparation

- [ ] **日志访问 / Log Access**

  - [ ] 知道如何查看各种日志
  - [ ] 设置日志轮转

- [ ] **备份恢复测试 / Backup Recovery Test**

  - [ ] 测试数据库恢复
  - [ ] 测试文件恢复

- [ ] **回滚计划 / Rollback Plan**
  - [ ] 保留本地环境作为备用
  - [ ] 文档化回滚步骤

---

## 📞 紧急联系 / Emergency Contacts

- **Google Cloud 支持**: [Cloud Support](https://cloud.google.com/support)
- **NodeBB 社区**: [Community Forum](https://community.nodebb.org)
- **MongoDB 文档**: [MongoDB Docs](https://docs.mongodb.com)

## 🎉 部署完成确认 / Deployment Completion

- [ ] **所有功能正常**
- [ ] **SSL 证书有效**
- [ ] **域名解析正确**
- [ ] **备份脚本运行**
- [ ] **监控配置完成**
- [ ] **文档已更新**

**部署完成时间**: ****\_\_\_****  
**部署人员**: ****\_\_\_****  
**域名**: ****\_\_\_****  
**服务器 IP**: ****\_\_\_****

祝贺！您的 NodeBB 论坛已成功部署到生产环境！🎉
