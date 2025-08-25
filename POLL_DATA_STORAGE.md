# NodeBB Poll 数据存储结构 (Poll Data Storage Structure)

## 📊 概述 (Overview)

NodeBB 投票插件的数据存储在 NodeBB 的数据库中，使用多个键值对结构来组织不同类型的投票数据。所有数据都存储在您配置的数据库中（MongoDB、Redis 或 PostgreSQL）。

## 🗄️ 数据库存储结构 (Database Storage Structure)

### 1. 全局投票计数器 (Global Poll Counter)

```
键: global
字段: nextPollId
用途: 生成唯一的投票ID
```

### 2. 投票基本信息 (Poll Basic Information)

```
键: poll:{pollId}
存储内容:
- pollId: 投票ID
- uid: 创建者用户ID
- tid: 所属主题ID
- pid: 所属帖子ID
- deleted: 是否删除 (0/1)
- ended: 是否结束 (0/1)
- timestamp: 创建时间戳
- version: 数据版本号
```

### 3. 投票设置 (Poll Settings)

```
键: poll:{pollId}:settings
存储内容:
- title: 投票标题
- maxvotes: 最大投票数
- disallowVoteUpdate: 是否禁止修改投票
- end: 结束时间 (可选)
- 其他自定义设置
```

### 4. 投票选项列表 (Poll Options List)

```
键: poll:{pollId}:options
类型: Set (集合)
存储: 选项ID列表 [0, 1, 2, ...]
```

### 5. 投票选项详情 (Poll Option Details)

```
键: poll:{pollId}:options:{optionId}
存储内容:
- id: 选项ID
- title: 选项标题/内容
```

### 6. 投票记录 (Vote Records)

```
键: poll:{pollId}:voters
类型: Sorted Set (有序集合)
存储: 投票用户ID，按时间戳排序
格式: {timestamp: uid}
```

### 7. 选项投票记录 (Option Vote Records)

```
键: poll:{pollId}:options:{optionId}:votes
类型: Sorted Set (有序集合)
存储: 选择该选项的用户ID，按时间戳排序
格式: {timestamp: uid}
```

### 8. 匿名投票记录 (Anonymous Vote Records)

```
键: poll:{pollId}:anon:voters
类型: Sorted Set (有序集合)
存储: 匿名投票的用户ID
```

### 9. 投票列表 (Polls List)

```
键: polls
类型: List (列表)
存储: 所有投票ID的列表
```

### 10. 定时投票 (Scheduled Polls)

```
键: polls:scheduled
类型: Set (集合)
存储: 需要定时结束的投票ID
```

### 11. 主题关联 (Topic Association)

```
键: topic:{tid}
字段: pollId
存储: 主题关联的投票ID
```

### 12. 帖子关联 (Post Association)

```
键: post:{pid}
字段: pollId
存储: 帖子关联的投票ID
```

## 🔍 数据存储示例 (Data Storage Example)

假设创建了一个投票 "你最喜欢的编程语言？"，投票 ID 为 1：

### 基本信息存储：

```javascript
// poll:1
{
  "pollId": 1,
  "uid": 1,        // 管理员创建
  "tid": 5,        // 主题ID
  "pid": 10,       // 帖子ID
  "deleted": 0,
  "ended": 0,
  "timestamp": 1703123456789,
  "version": 2
}

// poll:1:settings
{
  "title": "你最喜欢的编程语言？",
  "maxvotes": 1,
  "disallowVoteUpdate": 0
}
```

### 选项存储：

```javascript
// poll:1:options (Set)
[0, 1, 2, 3]

// poll:1:options:0
{ "id": 0, "title": "JavaScript" }

// poll:1:options:1
{ "id": 1, "title": "Python" }

// poll:1:options:2
{ "id": 2, "title": "Java" }

// poll:1:options:3
{ "id": 3, "title": "Go" }
```

### 投票记录：

```javascript
// poll:1:voters (Sorted Set)
{
  1703123500000: 2,  // 用户2在这个时间投票
  1703123600000: 3,  // 用户3在这个时间投票
  1703123700000: 4   // 用户4在这个时间投票
}

// poll:1:options:0:votes (JavaScript的投票)
{
  1703123500000: 2,  // 用户2选择了JavaScript
  1703123700000: 4   // 用户4选择了JavaScript
}

// poll:1:options:1:votes (Python的投票)
{
  1703123600000: 3   // 用户3选择了Python
}
```

## 🔧 数据访问方法 (Data Access Methods)

### 查询投票信息：

```javascript
// 获取投票基本信息
const pollInfo = await db.getObject("poll:1");

// 获取投票设置
const pollSettings = await db.getObject("poll:1:settings");

// 获取选项列表
const optionIds = await db.getSetMembers("poll:1:options");

// 获取特定选项信息
const option = await db.getObject("poll:1:options:0");

// 获取投票统计
const voteCount = await db.sortedSetCard("poll:1:options:0:votes");
```

### 投票操作：

```javascript
// 用户投票
await db.sortedSetAdd("poll:1:voters", timestamp, uid);
await db.sortedSetAdd("poll:1:options:0:votes", timestamp, uid);

// 检查用户是否已投票
const hasVoted = await db.isSortedSetMember("poll:1:voters", uid);
```

## 🗂️ 数据库类型兼容性 (Database Compatibility)

投票插件使用 NodeBB 的数据库抽象层，因此支持所有 NodeBB 支持的数据库：

### MongoDB

- 使用 MongoDB 的文档结构存储
- 利用索引提高查询性能

### Redis

- 使用 Redis 的原生数据类型
- 充分利用 Redis 的高性能特性

### PostgreSQL

- 转换为关系型数据库结构
- 保持数据完整性和 ACID 特性

## 📈 性能优化 (Performance Optimization)

### 1. 索引优化

- 投票 ID 作为主键
- 用户 ID 和时间戳建立复合索引

### 2. 缓存策略

- 投票结果会被缓存
- 减少数据库查询次数

### 3. 分页查询

- 大量投票数据分页处理
- 避免一次性加载过多数据

## 🛠️ 数据维护 (Data Maintenance)

### 备份投票数据

投票数据包含在 NodeBB 的常规数据库备份中，按照您的数据库备份策略进行备份。

### 清理过期投票

可以通过 NodeBB 管理面板或自定义脚本清理过期的投票数据。

### 数据迁移

如果需要迁移到不同的数据库，投票数据会随 NodeBB 数据一起迁移。

## 🔍 调试和监控 (Debugging and Monitoring)

### 查看投票数据

您可以通过 NodeBB 的数据库管理工具或直接访问数据库来查看投票数据：

```bash
# Redis 示例
redis-cli
> HGETALL poll:1
> SMEMBERS poll:1:options
> ZRANGE poll:1:voters 0 -1 WITHSCORES

# MongoDB 示例
db.objects.find({_key: "poll:1"})
db.objects.find({_key: {$regex: "^poll:1:"}})
```

这个数据结构确保了投票功能的高效运行，同时保持了数据的完整性和可扩展性。
