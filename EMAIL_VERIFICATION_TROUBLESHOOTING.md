# NodeBB 邮件验证问题解决指南 / Email Verification Troubleshooting Guide

## 🔍 问题诊断 / Problem Diagnosis

**当前问题 / Current Issue**: 用户注册时系统提示需要邮件验证，但用户收不到验证邮件。

**根本原因 / Root Cause**: NodeBB 的 SMTP 邮件服务器未配置，系统无法发送邮件。

## ✅ 已确认的配置状态 / Confirmed Configuration Status

经过诊断脚本检查，发现：

### ✅ 正常的设置 / Working Settings

- 📤 验证邮件发送已启用 (sendValidationEmail: 1)
- ⏰ 邮件确认间隔: 10 分钟
- ⌛ 邮件确认过期: 24 小时

### ❌ 缺失的配置 / Missing Configuration

- 🔧 SMTP 传输未启用
- 🏠 SMTP 主机未设置
- 👤 SMTP 用户认证未配置
- 📧 发件人邮箱地址未设置

## 🚀 解决方案 / Solutions

### 方案 1：通过管理面板配置 (推荐) / Option 1: Configure via Admin Panel (Recommended)

#### 步骤 / Steps:

1. **访问管理面板 / Access Admin Panel**

   ```
   http://localhost:4567/admin
   ```

2. **导航到邮件设置 / Navigate to Email Settings**

   ```
   设置 (Settings) -> 邮件 (Email)
   ```

3. **配置 SMTP 设置 / Configure SMTP Settings**

   根据您的邮箱提供商填写以下信息：

   **QQ 邮箱示例 / QQ Mail Example:**

   ```
   SMTP Transport: 启用 (Enable)
   SMTP Host: smtp.qq.com
   SMTP Port: 587
   SMTP Security: STARTTLS
   SMTP Username: your-email@qq.com
   SMTP Password: 您的授权码 (Your authorization code)
   From Name: 仁恒河滨城业主论坛
   From Email Address: your-email@qq.com
   ```

   **163 邮箱示例 / 163 Mail Example:**

   ```
   SMTP Transport: 启用 (Enable)
   SMTP Host: smtp.163.com
   SMTP Port: 587
   SMTP Security: STARTTLS
   SMTP Username: your-email@163.com
   SMTP Password: 您的授权码 (Your authorization code)
   From Name: 仁恒河滨城业主论坛
   From Email Address: your-email@163.com
   ```

   **Gmail 示例 / Gmail Example:**

   ```
   SMTP Transport: 启用 (Enable)
   SMTP Service: Gmail
   SMTP Username: your-email@gmail.com
   SMTP Password: 应用专用密码 (App-specific password)
   From Name: 仁恒河滨城业主论坛
   From Email Address: your-email@gmail.com
   ```

4. **保存设置 / Save Settings**
   点击"保存"按钮

5. **测试邮件 / Test Email**
   在邮件设置页面使用"发送测试邮件"功能

### 方案 2：使用配置脚本 / Option 2: Use Configuration Script

修改 `setup-email-config.js` 文件，取消注释相应的配置并填入您的邮箱信息：

```javascript
// 取消注释并修改以下配置之一
// Uncomment and modify one of the following configurations

// QQ邮箱配置
const qqConfig = {
  "email:smtpTransport:enabled": 1,
  "email:smtpTransport:host": "smtp.qq.com",
  "email:smtpTransport:port": 587,
  "email:smtpTransport:security": "STARTTLS",
  "email:smtpTransport:user": "your-email@qq.com",
  "email:smtpTransport:pass": "your-authorization-code",
  "email:from:address": "your-email@qq.com",
};

// 应用配置
await db.setObject("config", qqConfig);
```

然后运行：

```bash
node setup-email-config.js
./nodebb restart
```

## 📧 获取邮箱授权码 / Getting Email Authorization Codes

### QQ 邮箱 / QQ Mail

1. 登录 [QQ 邮箱网页版](https://mail.qq.com)
2. 点击"设置" -> "账户"
3. 找到"POP3/IMAP/SMTP/Exchange/CardDAV/CalDAV 服务"
4. 开启"POP3/SMTP 服务"
5. 根据提示发送短信到指定号码
6. 获取授权码（16 位字母数字组合）
7. 使用授权码作为 SMTP 密码

### 163 邮箱 / 163 Mail

1. 登录 [163 邮箱网页版](https://mail.163.com)
2. 点击"设置" -> "POP3/SMTP/IMAP"
3. 开启"SMTP 服务"
4. 根据提示获取授权码
5. 使用授权码作为 SMTP 密码

### Gmail

1. 在 Google 账户中开启两步验证
2. 生成应用专用密码
3. 使用应用专用密码作为 SMTP 密码

## 🔧 配置后的验证步骤 / Verification Steps After Configuration

1. **重启 NodeBB / Restart NodeBB**

   ```bash
   ./nodebb restart
   ```

2. **检查配置 / Check Configuration**

   ```bash
   node check-email-config.js
   ```

3. **测试邮件发送 / Test Email Sending**

   - 访问管理面板邮件设置页面
   - 使用"发送测试邮件"功能
   - 检查您的邮箱是否收到测试邮件

4. **测试用户注册 / Test User Registration**
   - 注册一个新的测试账户
   - 检查邮箱（包括垃圾邮件文件夹）
   - 点击验证链接

## 🐛 常见问题解决 / Common Issues & Solutions

### 问题 1：配置后仍收不到邮件 / Issue 1: Still Not Receiving Emails

**可能原因 / Possible Causes:**

- 邮箱授权码错误
- SMTP 设置不正确
- 邮件被标记为垃圾邮件
- 防火墙阻止 SMTP 连接

**解决方法 / Solutions:**

1. 重新获取邮箱授权码
2. 检查 SMTP 设置是否正确
3. 检查垃圾邮件文件夹
4. 检查 NodeBB 日志错误信息

### 问题 2：SMTP 认证失败 / Issue 2: SMTP Authentication Failed

**解决方法 / Solutions:**

1. 确认使用授权码而不是登录密码
2. 确认邮箱服务商的 SMTP 设置
3. 检查网络连接

### 问题 3：邮件发送超时 / Issue 3: Email Sending Timeout

**解决方法 / Solutions:**

1. 检查网络连接
2. 尝试不同的 SMTP 端口 (587, 465, 25)
3. 检查防火墙设置

## 📋 完整的测试清单 / Complete Testing Checklist

- [ ] SMTP 配置已保存
- [ ] NodeBB 已重启
- [ ] 配置检查脚本显示正常
- [ ] 管理面板测试邮件成功
- [ ] 新用户注册测试成功
- [ ] 验证邮件正常接收
- [ ] 邮件链接点击验证成功

## 📞 进一步支持 / Further Support

如果按照以上步骤仍然无法解决问题，请：

1. **检查 NodeBB 日志 / Check NodeBB Logs**

   ```bash
   ./nodebb log
   ```

2. **检查邮件服务提供商文档**

   - QQ 邮箱: https://service.mail.qq.com/cgi-bin/help
   - 163 邮箱: https://help.163.com/
   - Gmail: https://support.google.com/gmail/

3. **查看 NodeBB 邮件配置文档**
   - https://docs.nodebb.org/configuring/emailer/

## 🎯 推荐的邮件提供商 / Recommended Email Providers

对于中国用户，推荐以下邮件服务商：

1. **QQ 邮箱** - 配置简单，稳定可靠
2. **163 邮箱** - 企业版功能丰富
3. **阿里云邮** - 适合企业使用
4. **腾讯企业邮箱** - 适合企业使用

## ⚠️ 安全提醒 / Security Reminders

- 使用授权码而不是密码
- 定期更换授权码
- 不要在代码中明文存储密码
- 在生产环境中使用企业邮箱
- 配置 SPF 和 DKIM 记录（如果使用自定义域名）

配置完成后，您的用户就能正常接收到验证邮件了！🎉
