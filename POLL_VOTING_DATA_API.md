# NodeBB Poll Voting Data Retrieval API Guide

## 📊 概述 (Overview)

本指南详细说明如何获取 NodeBB 投票数据，包括谁投票了什么选项、投票时间、统计信息等。

## 🔍 实际投票数据示例 (Real Poll Data Example)

从您的论坛中，我们可以看到以下实际数据：

```
投票 ID: 1
标题: "投票标题"
创建者: admin (用户ID 1)
创建时间: 2025/8/24 14:38:24
选项: ["选项1", "选项2", "选项3"]

投票结果:
- 选项1: 1票 (admin 在 14:38:29 投票)
- 选项2: 0票
- 选项3: 0票
```

## 🛠️ API 方法 (API Methods)

### 1. 获取所有投票列表

```javascript
// 获取所有投票ID
const pollsList = await db.getListRange("polls", 0, -1);
console.log(pollsList); // ['1']
```

### 2. 获取投票基本信息

```javascript
// 投票基本信息
const pollInfo = await db.getObject("poll:1");
/*
返回: {
  pollId: 1,
  uid: 1,           // 创建者
  tid: 2,           // 主题ID
  pid: 2,           // 帖子ID
  deleted: 0,
  ended: 0,
  timestamp: 1756067904557,
  version: 2
}
*/

// 投票设置
const pollSettings = await db.getObject("poll:1:settings");
/*
返回: {
  title: "投票标题",
  maxvotes: 1,
  disallowVoteUpdate: 0,
  allowAnonVoting: 0,
  end: 0
}
*/
```

### 3. 获取投票选项

```javascript
// 获取所有选项ID
const optionIds = await db.getSetMembers("poll:1:options");
console.log(optionIds); // ['0', '1', '2']

// 获取特定选项详情
const option = await db.getObject("poll:1:options:0");
/*
返回: {
  id: 0,
  title: "选项1"
}
*/

// 批量获取所有选项
const allOptions = {};
for (const optionId of optionIds) {
  allOptions[optionId] = await db.getObject(`poll:1:options:${optionId}`);
}
```

### 4. 获取投票者信息

```javascript
// 获取所有投票者（带时间戳）
const allVoters = await db.getSortedSetRangeWithScores("poll:1:voters", 0, -1);
/*
返回: [
  {
    value: '1',     // 用户ID
    score: 1756067909123  // 投票时间戳
  }
]
*/

// 获取投票者数量
const voterCount = await db.sortedSetCard("poll:1:voters");
console.log(voterCount); // 1

// 检查特定用户是否投票
const hasVoted = await db.isSortedSetMember("poll:1:voters", 1);
console.log(hasVoted); // true

// 获取用户投票时间
const voteTimestamp = await db.sortedSetScore("poll:1:voters", 1);
console.log(new Date(parseInt(voteTimestamp))); // 投票时间
```

### 5. 获取选项投票详情

```javascript
// 获取特定选项的所有投票者
const optionVoters = await db.getSortedSetRangeWithScores(
  "poll:1:options:0:votes",
  0,
  -1
);
/*
返回: [
  {
    value: '1',     // 用户ID
    score: 1756067909123  // 投票时间戳
  }
]
*/

// 获取选项得票数
const voteCount = await db.sortedSetCard("poll:1:options:0:votes");
console.log(voteCount); // 1

// 检查用户是否投票给特定选项
const votedForOption = await db.isSortedSetMember("poll:1:options:0:votes", 1);
console.log(votedForOption); // true
```

### 6. 获取用户信息

```javascript
// 获取投票用户的详细信息
const userData = await db.getObjectFields("user:1", [
  "username",
  "email",
  "fullname",
]);
/*
返回: {
  username: "admin",
  email: "admin@example.com",
  fullname: "Administrator"
}
*/
```

## 🔄 完整查询示例 (Complete Query Examples)

### 示例 1: 获取投票的完整统计

```javascript
async function getPollStatistics(pollId) {
  // 基本信息
  const [pollInfo, settings] = await Promise.all([
    db.getObject(`poll:${pollId}`),
    db.getObject(`poll:${pollId}:settings`),
  ]);

  // 选项信息
  const optionIds = await db.getSetMembers(`poll:${pollId}:options`);
  const options = {};
  const statistics = {};

  for (const optionId of optionIds) {
    const option = await db.getObject(`poll:${pollId}:options:${optionId}`);
    const voteCount = await db.sortedSetCard(
      `poll:${pollId}:options:${optionId}:votes`
    );

    options[optionId] = option;
    statistics[optionId] = {
      title: option.title,
      votes: voteCount,
    };
  }

  // 总投票人数
  const totalVoters = await db.sortedSetCard(`poll:${pollId}:voters`);

  return {
    info: pollInfo,
    settings: settings,
    options: options,
    statistics: statistics,
    totalVoters: totalVoters,
  };
}
```

### 示例 2: 获取特定用户的投票选择

```javascript
async function getUserVoteChoices(userId, pollId) {
  // 检查用户是否投票
  const hasVoted = await db.isSortedSetMember(`poll:${pollId}:voters`, userId);
  if (!hasVoted) {
    return { hasVoted: false, choices: [] };
  }

  // 获取投票时间
  const voteTimestamp = await db.sortedSetScore(
    `poll:${pollId}:voters`,
    userId
  );

  // 获取所有选项
  const optionIds = await db.getSetMembers(`poll:${pollId}:options`);
  const choices = [];

  for (const optionId of optionIds) {
    const votedForOption = await db.isSortedSetMember(
      `poll:${pollId}:options:${optionId}:votes`,
      userId
    );

    if (votedForOption) {
      const option = await db.getObject(`poll:${pollId}:options:${optionId}`);
      choices.push({
        optionId: optionId,
        title: option.title,
      });
    }
  }

  return {
    hasVoted: true,
    voteTime: new Date(parseInt(voteTimestamp)),
    choices: choices,
  };
}
```

### 示例 3: 获取投票的详细报告

```javascript
async function generateVotingReport(pollId) {
  const report = await getPollStatistics(pollId);

  // 获取每个选项的投票者详情
  const detailedVotes = {};

  for (const optionId of Object.keys(report.options)) {
    const voters = await db.getSortedSetRangeWithScores(
      `poll:${pollId}:options:${optionId}:votes`,
      0,
      -1
    );

    const voterDetails = [];
    for (const voter of voters) {
      const userData = await db.getObjectFields(`user:${voter.value}`, [
        "username",
      ]);
      voterDetails.push({
        userId: voter.value,
        username: userData.username || `用户${voter.value}`,
        voteTime: new Date(parseInt(voter.score)),
      });
    }

    detailedVotes[optionId] = voterDetails;
  }

  return {
    ...report,
    detailedVotes: detailedVotes,
  };
}
```

## 🗄️ 直接数据库查询 (Direct Database Queries)

### MongoDB 查询示例

```bash
# 连接到 MongoDB
mongo mongodb://nodebb:12345678@127.0.0.1:27017/nodebb

# 查看投票基本信息
db.objects.find({_key: "poll:1"})

# 查看投票设置
db.objects.find({_key: "poll:1:settings"})

# 查看投票选项
db.objects.find({_key: /^poll:1:options:\d+$/})

# 查看投票者列表
db.objects.find({_key: "poll:1:voters"})

# 查看特定选项的投票
db.objects.find({_key: "poll:1:options:0:votes"})

# 查看用户信息
db.objects.find({_key: "user:1"}, {username: 1, email: 1})
```

### Redis 查询示例（如果使用 Redis）

```bash
# 连接到 Redis
redis-cli

# 投票基本信息
HGETALL poll:1

# 投票设置
HGETALL poll:1:settings

# 选项列表
SMEMBERS poll:1:options

# 投票者（带分数/时间戳）
ZRANGE poll:1:voters 0 -1 WITHSCORES

# 特定选项的投票
ZRANGE poll:1:options:0:votes 0 -1 WITHSCORES

# 检查用户是否投票
ZSCORE poll:1:voters 1
```

## 📊 数据分析示例 (Data Analysis Examples)

### 投票参与率分析

```javascript
async function analyzeParticipation(pollId) {
  const totalVoters = await db.sortedSetCard(`poll:${pollId}:voters`);
  const optionIds = await db.getSetMembers(`poll:${pollId}:options`);

  let totalVotes = 0;
  const optionStats = {};

  for (const optionId of optionIds) {
    const votes = await db.sortedSetCard(
      `poll:${pollId}:options:${optionId}:votes`
    );
    totalVotes += votes;
    optionStats[optionId] = votes;
  }

  return {
    totalVoters: totalVoters,
    totalVotes: totalVotes,
    averageVotesPerUser: totalVoters > 0 ? totalVotes / totalVoters : 0,
    optionDistribution: optionStats,
  };
}
```

### 投票时间分析

```javascript
async function analyzeVotingTimes(pollId) {
  const voters = await db.getSortedSetRangeWithScores(
    `poll:${pollId}:voters`,
    0,
    -1
  );

  const times = voters.map((voter) => parseInt(voter.score));
  times.sort();

  const firstVote = new Date(times[0]);
  const lastVote = new Date(times[times.length - 1]);
  const duration = lastVote - firstVote;

  return {
    firstVoteTime: firstVote,
    lastVoteTime: lastVote,
    votingDuration: duration,
    votingDurationHours: duration / (1000 * 60 * 60),
  };
}
```

## 🔒 权限和安全考虑

### 检查用户权限

```javascript
async function canUserViewVotingDetails(userId, pollId) {
  // 检查用户是否是管理员
  const isAdmin = await db.isSortedSetMember("administrators", userId);

  // 检查用户是否是投票创建者
  const pollInfo = await db.getObject(`poll:${pollId}`);
  const isCreator = pollInfo.uid === userId;

  // 检查投票是否允许查看结果
  const settings = await db.getObject(`poll:${pollId}:settings`);
  const allowViewResults = !settings.hideResults;

  return isAdmin || isCreator || allowViewResults;
}
```

## 🎯 最佳实践 (Best Practices)

1. **批量查询**: 使用 Promise.all() 并行查询多个数据
2. **缓存结果**: 对于复杂查询，考虑缓存结果
3. **权限检查**: 始终验证用户是否有权限查看投票详情
4. **错误处理**: 包含适当的错误处理逻辑
5. **分页**: 对于大量数据，使用分页查询

这些 API 方法让您能够完全访问和分析 NodeBB 投票系统中的所有数据！
