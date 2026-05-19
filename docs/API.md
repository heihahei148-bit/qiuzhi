# API 说明

后端默认地址：`http://localhost:3001/api`

需要登录的接口都要带请求头：

```http
Authorization: Bearer 你的-token
```

## 认证

### 注册

`POST /auth/register`

请求体：

```json
{
  "name": "Moon",
  "email": "moon@example.com",
  "password": "123456"
}
```

### 登录

`POST /auth/login`

请求体：

```json
{
  "email": "moon@example.com",
  "password": "123456"
}
```

### 当前用户

`GET /me`

用途：刷新页面后恢复登录状态。

## 看板

### 获取统计

`GET /dashboard`

返回投递总数、学习任务总数、已完成任务数和投递状态分布。

## 投递记录

### 获取列表

`GET /applications`

### 创建投递

`POST /applications`

请求体：

```json
{
  "company": "OpenAI",
  "role": "Fullstack Engineer",
  "status": "已投递",
  "interview_date": "2026-06-10",
  "notes": "准备 Vue、Node、数据库项目表达"
}
```

### 更新投递

`PUT /applications/:id`

### 删除投递

`DELETE /applications/:id`

## 学习任务

### 获取列表

`GET /tasks`

### 创建任务

`POST /tasks`

请求体：

```json
{
  "title": "复盘 Vue 响应式原理",
  "category": "Vue",
  "difficulty": "中等",
  "due_date": "2026-06-01"
}
```

### 更新任务

`PUT /tasks/:id`

### 删除任务

`DELETE /tasks/:id`
