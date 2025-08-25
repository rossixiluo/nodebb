# 用户地址显示功能增强 / User Address Display Enhancement

## 🏠 功能概述 / Feature Overview

在现有的业主信息系统基础上，新增了两个重要的地址显示功能：

1. **用户资料页面地址显示** - User Profile Address Display
2. **投票详情中的地址显示** - Address Display in Poll Voting Details

## ✨ 新增功能 / New Features

### 1. 用户资料页面地址显示 / User Profile Address Display

#### 功能描述 / Description

在用户的个人资料页面（如 `/user/username`）中，现在会显示用户的业主地址信息。

#### 显示位置 / Display Location

- 位于用户统计卡片区域
- 在邮箱信息之后，年龄信息之前
- 仅在用户设置了地址时显示

#### 显示样式 / Display Style

```html
<!-- 如果用户有地址 -->
<div class="stat">
  <div
    class="align-items-center justify-content-center card card-header p-3 border-0 rounded-1 h-100 gap-2"
  >
    <span class="stat-label text-xs fw-semibold">
      <i class="text-muted fa-solid fa-home"></i>
      <span>业主地址 / Address</span>
    </span>
    <span
      class="text-sm text-center text-break w-100 px-2 ff-secondary badge text-bg-primary"
    >
      3-07-0301
    </span>
  </div>
</div>
```

#### 示例显示 / Example Display

- 📍 **业主地址 / Address**: `3-07-0301` (蓝色徽章)
- 🏠 图标: 家图标 (fa-home)
- 🎨 样式: 主题色徽章，居中显示

### 2. 投票详情中的地址显示 / Address Display in Poll Voting Details

#### 功能描述 / Description

在投票详情弹窗中，每个投票用户的信息现在包含其业主地址。

#### 显示位置 / Display Location

- 投票详情弹窗 ("投票详情" 对话框)
- 每个投票用户的信息卡片中
- 在用户名和显示名之下

#### 显示样式 / Display Style

```html
<!-- 如果用户有地址 -->
<div class="d-flex align-items-center mt-1">
  <i class="fa fa-home text-muted me-1" style="font-size: 0.75rem;"></i>
  <span class="badge text-bg-primary" style="font-size: 0.7rem;"
    >3-07-0301</span
  >
</div>
```

#### 示例显示 / Example Display

```
👤 用户头像
   admin
   admin
   🏠 3-07-0301

👤 用户头像
   mango1
   mango1
   🏠 1-15-1205
```

## 🔧 技术实现 / Technical Implementation

### 文件修改清单 / Modified Files

#### 1. 用户资料页面 / User Profile Page

- **文件 1**: `node_modules/nodebb-theme-harmony/templates/account/profile.tpl`

  - **修改**: 在邮箱和年龄统计之间添加地址显示区块
  - **条件**: 仅在 `{{{ if address }}}` 时显示

- **文件 2**: `src/user/data.js`
  - **修改**: 在 `fieldWhitelist` 数组中添加 `'address'` 字段
  - **目的**: 确保地址字段在用户数据加载时被包含

#### 2. 投票详情功能 / Poll Details Feature

- **文件 1**: `node_modules/nodebb-plugin-poll/templates/poll/view/details.tpl`

  - **修改**: 在投票者信息中添加地址显示
  - **条件**: 仅在 `<!-- IF votes.address -->` 时显示

- **文件 2**: `node_modules/nodebb-plugin-poll/lib/sockets.js`
  - **修改**: 在 `getOptionDetails` 函数中添加 'address' 和 'displayname' 字段
  - **变更**: 用户字段从 `['uid', 'username', 'userslug', 'picture']` 扩展为 `['uid', 'username', 'userslug', 'picture', 'displayname', 'address']`

### 数据流 / Data Flow

#### 用户资料页面数据流 / User Profile Data Flow

1. **控制器**: `src/controllers/accounts/profile.js` → `profileController.get()`
2. **数据获取**: `res.locals.userData` (已包含地址信息)
3. **模板渲染**: `account/profile.tpl` 使用 `{address}` 变量
4. **条件显示**: `{{{ if address }}}...{{{ end }}}`

#### 投票详情数据流 / Poll Details Data Flow

1. **前端请求**: 用户点击投票数量 → `socket.emit('plugins.poll.getOptionDetails')`
2. **后端处理**: `sockets.js` → `getOptionDetails()` 函数
3. **数据查询**: `NodeBB.User.getUsersFields()` 包含 'address' 字段
4. **模板渲染**: `poll/view/details.tpl` 使用 `{votes.address}` 变量
5. **条件显示**: `<!-- IF votes.address -->...<!-- ENDIF votes.address -->`

## 🎨 样式设计 / Styling Design

### 用户资料页面样式 / Profile Page Styling

- **卡片布局**: 与其他统计信息保持一致
- **图标**: FontAwesome `fa-solid fa-home` 家图标
- **颜色**: 使用主题色 (`text-bg-primary`)
- **响应式**: 自适应网格布局

### 投票详情样式 / Poll Details Styling

- **小型徽章**: 相对较小的字体大小 (0.7rem)
- **图标**: FontAwesome `fa-home` 家图标 (0.75rem)
- **颜色**: 蓝色徽章 (`text-bg-primary`)
- **对齐**: 左对齐，与用户信息保持一致

## 📱 响应式设计 / Responsive Design

### 桌面端 / Desktop

- 地址信息完整显示
- 图标和文字清晰可见
- 卡片布局整齐排列

### 移动端 / Mobile

- 地址徽章自动换行
- 字体大小适配小屏幕
- 保持可读性

## 🔍 数据验证 / Data Validation

### 地址格式验证 / Address Format Validation

- **格式**: `期-楼-室` (如: `3-07-0301`)
- **验证**: 仅显示有效的地址格式
- **空值处理**: 无地址时不显示相关区块

### 权限控制 / Permission Control

- **用户资料**: 根据隐私设置显示
- **投票详情**: 仅登录用户可查看
- **数据保护**: 遵循现有的用户数据保护策略

## 🌐 国际化支持 / Internationalization

### 用户资料页面 / Profile Page

- **标签**: "业主地址 / Address" (双语显示)
- **工具提示**: 支持多语言

### 投票详情页面 / Poll Details

- **弹窗标题**: "投票详情: [选项名] / Voting Details: [Option Name]"
- **地址标识**: 使用通用的房屋图标，无需翻译

## 🧪 测试指南 / Testing Guide

### 用户资料页面测试 / Profile Page Testing

#### 测试场景 1: 有地址的用户

1. 访问已设置地址的用户资料页 (如: `/user/testuser001`)
2. 检查是否显示地址卡片
3. 验证地址格式是否正确 (如: `3-07-0301`)
4. 确认图标和样式正确

#### 测试场景 2: 无地址的用户

1. 访问未设置地址的用户资料页
2. 确认不显示地址卡片
3. 其他统计信息正常显示

### 投票详情测试 / Poll Details Testing

#### 测试场景 1: 查看投票详情

1. 创建或找到一个有投票的帖子
2. 点击投票选项的票数
3. 在弹出的详情对话框中检查：
   - 显示投票用户列表
   - 每个用户显示头像、用户名
   - 有地址的用户显示地址徽章
   - 无地址的用户不显示地址信息

#### 测试场景 2: 不同地址格式

1. 测试不同的地址格式:
   - `1-01-0101` (1 期 1 号楼 101 室)
   - `2-15-1205` (2 期 15 号楼 1205 室)
   - `3-40-3204` (3 期 40 号楼 3204 室)
2. 确认所有格式都正确显示

## 🐛 故障排除 / Troubleshooting

### 问题 1: 用户资料页不显示地址

**可能原因**:

- 用户未设置地址
- 模板缓存问题
- **地址字段未在白名单中** (最常见)
- 数据权限问题

**解决方案**:

```bash
# 1. 确保地址字段在白名单中 (src/user/data.js)
# 检查 fieldWhitelist 数组是否包含 'address'

# 2. 重新构建和重启
./nodebb build
./nodebb restart

# 3. 检查用户数据
node -e "
const db = require('./src/database');
db.init().then(() => {
  return db.getObjectField('user:3', 'address');
}).then(console.log);
"

# 4. 验证字段白名单
grep -n "address" src/user/data.js
```

### 问题 2: 投票详情不显示地址

**可能原因**:

- 插件未正确更新
- 用户字段配置问题
- 模板缓存问题

**解决方案**:

```bash
# 重新构建插件
./nodebb build
./nodebb restart

# 检查插件是否已激活
node -e "
const db = require('./src/database');
db.init().then(() => {
  return db.getSortedSetRange('plugins:active', 0, -1);
}).then(console.log);
"
```

### 问题 3: 地址格式显示异常

**可能原因**:

- 数据格式不正确
- 样式冲突
- 国际化问题

**解决方案**:

1. 检查地址数据格式
2. 清除浏览器缓存
3. 检查 CSS 样式是否正确加载

## 📊 功能对比 / Feature Comparison

### 增强前 vs 增强后 / Before vs After

| 功能       | 增强前     | 增强后                |
| ---------- | ---------- | --------------------- |
| 用户资料页 | 无地址显示 | ✅ 显示业主地址       |
| 投票详情   | 仅用户名   | ✅ 用户名 + 地址      |
| 社区识别   | 困难       | ✅ 通过地址快速识别   |
| 邻居发现   | 不支持     | ✅ 可通过地址找到邻居 |

## 🔄 后续扩展 / Future Enhancements

### 可能的改进 / Potential Improvements

1. **地址聚合统计**

   - 按期、楼统计用户分布
   - 显示各区域活跃度

2. **邻居推荐功能**

   - 基于地址推荐同楼层邻居
   - 同期业主交流群组

3. **地址验证增强**

   - 与实际房产数据库对接
   - 地址真实性验证

4. **隐私控制**
   - 用户可选择隐藏地址
   - 分级显示 (如只显示期数)

## 🎉 总结 / Summary

✅ **用户资料增强**: 个人页面现在显示业主地址信息
✅ **投票详情增强**: 投票详情中可查看投票者地址
✅ **社区识别**: 便于识别同期、同楼业主
✅ **无缝集成**: 与现有系统完美融合
✅ **响应式设计**: 支持所有设备类型
✅ **国际化支持**: 中英文双语显示

这些增强功能将大大提升仁恒河滨城业主论坛的社区互动体验，让业主更容易识别和联系邻居，促进社区凝聚力的建设！🏠✨
