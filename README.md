# Fullstack Interview Hub

这是一个为全栈岗位面试准备的练手项目，技术栈是 `Vue 3 + Node.js/Express + SQLite`。

项目功能：

- 用户注册、登录、退出
- 基于 Token 的接口鉴权
- 求职投递记录 CRUD
- 面试学习任务 CRUD
- 数据看板统计
- SQLite 本地数据库持久化

## 为什么适合面试

你可以用它讲清楚这些全栈知识点：

- 前端如何管理登录态和页面状态
- Vue 如何通过 `ref`、`reactive`、`computed` 管理数据
- 前端如何调用后端 REST API
- Node/Express 如何设计路由、中间件和错误处理
- SQLite 表结构、外键、SQL 查询和 CRUD
- 密码哈希、Token 签名、接口鉴权的基本流程

## 启动方式

先安装依赖：

```bash
npm install
```

同时启动前后端：

```bash
npm run dev
```

默认地址：

- 前端：<http://localhost:5173>
- 后端：<http://localhost:3001>

## 项目结构

```text
client/            Vue 前端项目
server/            Node/Express 后端项目
server/data/       SQLite 数据库文件，首次启动自动创建
docs/              学习说明和面试复盘资料
```

## 建议学习顺序

1. 先读 [server/src/db.js](server/src/db.js)，理解数据库表结构。
2. 再读 [server/src/auth.js](server/src/auth.js)，理解密码哈希和 Token。
3. 然后读 [server/src/server.js](server/src/server.js)，理解接口怎么写。
4. 接着读 [client/src/api.js](client/src/api.js)，理解前端怎么请求后端。
5. 最后读 [client/src/App.vue](client/src/App.vue)，理解页面状态和交互。
