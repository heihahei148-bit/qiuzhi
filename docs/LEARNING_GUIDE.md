# 学习路线

当前日期是 2026 年 5 月 19 日，如果你的目标是 2026 年 6 月底面试，这个项目可以按 6 周节奏复盘。

## 第 1 周：跑通项目

目标：

- 能说清楚前端、后端、数据库分别在哪里。
- 能自己启动 `npm run dev`。
- 能注册账号并创建一条投递记录。

重点文件：

- `README.md`
- `client/src/App.vue`
- `server/src/server.js`

## 第 2 周：理解后端接口

目标：

- 能解释 `GET`、`POST`、`PUT`、`DELETE` 分别适合做什么。
- 能说清楚为什么登录接口返回 Token。
- 能用浏览器 Network 面板观察接口请求。

重点问题：

- 为什么创建数据用 `POST`？
- 为什么编辑数据用 `PUT`？
- 为什么删除成功返回 `204`？
- 为什么后端不能相信前端传来的用户 id？

## 第 3 周：理解数据库

目标：

- 能画出三张表：`users`、`applications`、`study_tasks`。
- 能解释外键 `user_id` 的作用。
- 能写出最基本的 `SELECT`、`INSERT`、`UPDATE`、`DELETE`。

重点 SQL：

```sql
SELECT * FROM applications WHERE user_id = ?;
INSERT INTO study_tasks (user_id, title, category, difficulty) VALUES (?, ?, ?, ?);
UPDATE applications SET status = ? WHERE id = ? AND user_id = ?;
DELETE FROM study_tasks WHERE id = ? AND user_id = ?;
```

## 第 4 周：理解 Vue 状态

目标：

- 能解释 `ref` 和 `reactive` 的区别。
- 能解释 `computed` 为什么适合做完成率。
- 能说清楚表单如何通过 `v-model` 更新状态。

重点代码：

- `user`
- `applications`
- `tasks`
- `dashboard`
- `submitApplication`
- `submitTask`

## 第 5 周：准备面试表达

可以这样介绍项目：

> 我做了一个面试准备与求职进度管理系统。前端使用 Vue 3 和 Vite，后端使用 Node.js/Express，数据库使用 SQLite。项目包含注册登录、Token 鉴权、投递记录 CRUD、学习任务 CRUD 和统计看板。我重点练习了前后端接口联调、数据库表设计、权限校验和 Vue 组合式 API。

面试官追问时，你可以展开：

- 登录不是只存在前端，而是后端验证密码后签发 Token。
- 密码没有明文保存，而是使用 `scrypt` 加盐哈希。
- 每个业务表都有 `user_id`，接口里也会带 `user_id` 查询，避免越权访问。
- 前端把请求统一封装到 `api.js`，减少重复代码。

## 第 6 周：扩展亮点

可以选择 1 到 2 个功能继续加：

- 搜索和筛选投递记录
- 学习任务按分类统计
- 分页加载
- 表单字段校验优化
- 部署到云服务器
- 添加单元测试或接口测试

不要一次加太多。面试项目最重要的是你能讲清楚，而不是堆功能。
