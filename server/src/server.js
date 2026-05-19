import "dotenv/config"; // 自动读取 server/.env 中的环境变量。
import cors from "cors"; // 允许前端跨端口访问后端接口。
import express from "express"; // Express 是 Node 里最常见的 Web 框架之一。
import {
  createToken,
  hashPassword,
  requireAuth,
  verifyPassword,
} from "./auth.js"; // 引入鉴权相关工具函数。
import { db, mapBooleanRow } from "./db.js"; // 引入 SQLite 连接和数据转换函数。

const app = express(); // 创建 Express 应用实例。
const PORT = Number(process.env.PORT || 3001); // 后端端口，默认 3001。
const allowedOrigins = (
  process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",") // 支持用逗号配置多个前端地址。
  .map((origin) => origin.trim()) // 去掉配置项前后的空格。
  .filter(Boolean); // 过滤空字符串，避免误配置影响判断。
const localDevOriginPattern = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/; // 开发期允许本机任意端口，解决 Vite 自动换端口导致的 CORS 问题。

const applicationStatuses = [
  "已投递",
  "笔试",
  "一面",
  "二面",
  "HR面",
  "Offer",
  "已拒绝",
]; // 投递状态枚举，前后端保持一致。
const taskCategories = [
  "JavaScript",
  "Vue",
  "Node",
  "数据库",
  "算法",
  "项目表达",
]; // 学习任务分类枚举。
const taskDifficulties = ["入门", "中等", "困难"]; // 学习任务难度枚举。

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        localDevOriginPattern.test(origin)
      ) {
        return callback(null, true); // 允许浏览器前端、Postman 或同源请求访问接口。
      }

      return callback(new Error("这个前端地址没有被 CORS 白名单允许。")); // 不在白名单里就拒绝跨域请求。
    },
  }),
); // CORS 中间件要放在路由前面，这样所有接口都能被前端访问。
app.use(express.json()); // 让 Express 自动解析 JSON 请求体。

function cleanText(value) {
  return String(value ?? "").trim(); // 把空值转成空字符串，并去掉首尾空格。
}

function parseOptionalDate(value) {
  const date = cleanText(value); // 先统一清理输入。
  return date || null; // 空日期存成 null，避免数据库里出现空字符串。
}

function sendBadRequest(res, message) {
  return res.status(400).json({ message }); // 400 表示前端传参不符合要求。
}

function publicUser(row) {
  return {
    id: row.id, // 只返回安全字段，不把 password_hash 发给前端。
    name: row.name,
    email: row.email,
  };
}

function findApplication(userId, id) {
  return db
    .prepare("SELECT * FROM applications WHERE id = ? AND user_id = ?")
    .get(id, userId); // 只查当前用户自己的投递记录。
}

function findTask(userId, id) {
  return db
    .prepare("SELECT * FROM study_tasks WHERE id = ? AND user_id = ?")
    .get(id, userId); // 只查当前用户自己的学习任务。
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "Fullstack Interview Hub API" }); // 健康检查接口，用来确认后端是否启动成功。
});

app.post("/api/auth/register", (req, res) => {
  const name = cleanText(req.body.name); // 读取并清理用户名。
  const email = cleanText(req.body.email).toLowerCase(); // 邮箱统一转小写，避免重复注册。
  const password = cleanText(req.body.password); // 读取密码。

  if (!name || !email || password.length < 6) {
    return sendBadRequest(res, "请填写用户名、邮箱，并保证密码至少 6 位。"); // 最基础的注册校验。
  }

  const existed = db.prepare("SELECT id FROM users WHERE email = ?").get(email); // 查询邮箱是否已注册。

  if (existed) {
    return sendBadRequest(res, "这个邮箱已经注册过了。"); // 邮箱唯一，重复时给出明确提示。
  }

  const result = db
    .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
    .run(name, email, hashPassword(password)); // 保存用户，密码只存哈希，不存明文。

  const user = db
    .prepare("SELECT id, name, email FROM users WHERE id = ?")
    .get(result.lastInsertRowid); // 取出刚注册的用户。
  const token = createToken(user); // 注册成功后直接生成 Token，让用户自动登录。

  return res.status(201).json({ user: publicUser(user), token }); // 201 表示资源创建成功。
});

app.post("/api/auth/login", (req, res) => {
  const email = cleanText(req.body.email).toLowerCase(); // 登录时也统一处理邮箱格式。
  const password = cleanText(req.body.password); // 获取用户输入的密码。
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email); // 根据邮箱查用户。

  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ message: "邮箱或密码不正确。" }); // 不区分邮箱还是密码错，避免泄露账号信息。
  }

  return res.json({ user: publicUser(user), token: createToken(user) }); // 登录成功后返回用户信息和 Token。
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) }); // 前端刷新页面时用这个接口恢复登录用户。
});

app.get("/api/dashboard", requireAuth, (req, res) => {
  const userId = req.user.id; // 从鉴权中间件拿当前用户 id。
  const applicationTotal = db
    .prepare("SELECT COUNT(*) AS total FROM applications WHERE user_id = ?")
    .get(userId).total; // 投递总数。
  const taskTotal = db
    .prepare("SELECT COUNT(*) AS total FROM study_tasks WHERE user_id = ?")
    .get(userId).total; // 任务总数。
  const taskDone = db
    .prepare(
      "SELECT COUNT(*) AS total FROM study_tasks WHERE user_id = ? AND completed = 1",
    )
    .get(userId).total; // 已完成任务数。
  const statusRows = db
    .prepare(
      "SELECT status, COUNT(*) AS total FROM applications WHERE user_id = ? GROUP BY status",
    )
    .all(userId); // 按状态统计投递。

  res.json({
    applicationTotal,
    taskTotal,
    taskDone,
    statusRows,
  }); // 返回看板所需的所有统计数据。
});

app.get("/api/applications", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      "SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC",
    )
    .all(req.user.id); // 查询当前用户的全部投递记录，新的排前面。

  res.json({ applications: rows }); // 用对象包一层，方便以后扩展分页字段。
});

app.post("/api/applications", requireAuth, (req, res) => {
  const company = cleanText(req.body.company); // 公司名。
  const role = cleanText(req.body.role); // 岗位名。
  const status = cleanText(req.body.status) || applicationStatuses[0]; // 没传状态时默认“已投递”。
  const interviewDate = parseOptionalDate(req.body.interview_date); // 面试日期可以为空。
  const notes = cleanText(req.body.notes); // 备注可以为空。

  if (!company || !role || !applicationStatuses.includes(status)) {
    return sendBadRequest(res, "请填写公司、岗位，并选择正确的投递状态。"); // 校验必填和枚举。
  }

  const result = db
    .prepare(
      "INSERT INTO applications (user_id, company, role, status, interview_date, notes) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(req.user.id, company, role, status, interviewDate, notes); // 插入一条新投递。

  const created = findApplication(req.user.id, result.lastInsertRowid); // 查出刚创建的完整数据。

  return res.status(201).json({ application: created }); // 返回创建后的记录，前端可直接更新列表。
});

app.put("/api/applications/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id); // 路由参数默认是字符串，转成数字更适合数据库 id。
  const existed = findApplication(req.user.id, id); // 先确认这条记录属于当前用户。

  if (!existed) {
    return res.status(404).json({ message: "没有找到这条投递记录。" }); // 404 表示资源不存在。
  }

  const company = cleanText(req.body.company); // 更新后的公司名。
  const role = cleanText(req.body.role); // 更新后的岗位名。
  const status = cleanText(req.body.status); // 更新后的状态。
  const interviewDate = parseOptionalDate(req.body.interview_date); // 更新后的日期。
  const notes = cleanText(req.body.notes); // 更新后的备注。

  if (!company || !role || !applicationStatuses.includes(status)) {
    return sendBadRequest(res, "请填写公司、岗位，并选择正确的投递状态。"); // 更新时同样要校验。
  }

  db.prepare(
    "UPDATE applications SET company = ?, role = ?, status = ?, interview_date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
  ).run(company, role, status, interviewDate, notes, id, req.user.id); // 只更新当前用户自己的记录。

  return res.json({ application: findApplication(req.user.id, id) }); // 返回更新后的最新记录。
});

app.delete("/api/applications/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id); // 取出要删除的记录 id。
  const result = db
    .prepare("DELETE FROM applications WHERE id = ? AND user_id = ?")
    .run(id, req.user.id); // 删除时也带 user_id 防越权。

  if (!result.changes) {
    return res.status(404).json({ message: "没有找到这条投递记录。" }); // changes 为 0 表示没有删到数据。
  }

  return res.status(204).send(); // 204 表示删除成功且无需返回内容。
});

app.get("/api/tasks", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      "SELECT * FROM study_tasks WHERE user_id = ? ORDER BY completed ASC, due_date ASC, created_at DESC",
    )
    .all(req.user.id)
    .map(mapBooleanRow); // 先显示未完成任务，再按日期排序。

  res.json({ tasks: rows }); // 返回学习任务列表。
});

app.post("/api/tasks", requireAuth, (req, res) => {
  const title = cleanText(req.body.title); // 任务标题。
  const category = cleanText(req.body.category) || taskCategories[0]; // 默认分类是 JavaScript。
  const difficulty = cleanText(req.body.difficulty) || taskDifficulties[0]; // 默认难度是入门。
  const dueDate = parseOptionalDate(req.body.due_date); // 截止日期可以为空。

  if (
    !title ||
    !taskCategories.includes(category) ||
    !taskDifficulties.includes(difficulty)
  ) {
    return sendBadRequest(res, "请填写任务标题，并选择正确的分类和难度。"); // 校验任务表单。
  }

  const result = db
    .prepare(
      "INSERT INTO study_tasks (user_id, title, category, difficulty, due_date) VALUES (?, ?, ?, ?, ?)",
    )
    .run(req.user.id, title, category, difficulty, dueDate); // 插入新任务。

  const created = mapBooleanRow(findTask(req.user.id, result.lastInsertRowid)); // 查询并转换 completed 字段。

  return res.status(201).json({ task: created }); // 返回新任务。
});

app.put("/api/tasks/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id); // 获取任务 id。
  const existed = findTask(req.user.id, id); // 检查任务是否存在且属于当前用户。

  if (!existed) {
    return res.status(404).json({ message: "没有找到这个学习任务。" }); // 找不到就返回 404。
  }

  const title = cleanText(req.body.title); // 更新后的标题。
  const category = cleanText(req.body.category); // 更新后的分类。
  const difficulty = cleanText(req.body.difficulty); // 更新后的难度。
  const dueDate = parseOptionalDate(req.body.due_date); // 更新后的截止日期。
  const completed = req.body.completed ? 1 : 0; // 前端传 true/false，数据库存 1/0。

  if (
    !title ||
    !taskCategories.includes(category) ||
    !taskDifficulties.includes(difficulty)
  ) {
    return sendBadRequest(res, "请填写任务标题，并选择正确的分类和难度。"); // 防止无效数据进入数据库。
  }

  db.prepare(
    "UPDATE study_tasks SET title = ?, category = ?, difficulty = ?, completed = ?, due_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
  ).run(title, category, difficulty, completed, dueDate, id, req.user.id); // 更新任务。

  return res.json({ task: mapBooleanRow(findTask(req.user.id, id)) }); // 返回更新后的任务。
});

app.delete("/api/tasks/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id); // 要删除的任务 id。
  const result = db
    .prepare("DELETE FROM study_tasks WHERE id = ? AND user_id = ?")
    .run(id, req.user.id); // 带 user_id 防止删除别人数据。

  if (!result.changes) {
    return res.status(404).json({ message: "没有找到这个学习任务。" }); // 没删到数据就告诉前端。
  }

  return res.status(204).send(); // 删除成功。
});

app.get("/api/notes", requireAuth, (req, res) => {
  const rows = db
    .prepare("SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.user.id); // 查询当前用户的全部笔记，新的排前面。

  res.json({ notes: rows }); // 返回笔记列表。
});

app.post("/api/notes", requireAuth, (req, res) => {
  const title = cleanText(req.body.title); // 笔记标题。
  const content = cleanText(req.body.content); // 笔记内容。

  if (!title) {
    return sendBadRequest(res, "请填写笔记标题。"); // 校验必填字段。
  }

  const result = db
    .prepare("INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)")
    .run(req.user.id, title, content); // 插入新笔记。

  const created = db
    .prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?")
    .get(result.lastInsertRowid, req.user.id); // 查询刚创建的笔记。

  return res.status(201).json({ note: created }); // 返回新创建的笔记。
});

app.put("/api/notes/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id); // 获取笔记 id。
  const existed = db
    .prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?")
    .get(id, req.user.id); // 检查笔记是否存在且属于当前用户。

  if (!existed) {
    return res.status(404).json({ message: "没有找到这条笔记。" }); // 找不到就返回 404。
  }

  const title = cleanText(req.body.title); // 更新后的标题。
  const content = cleanText(req.body.content); // 更新后的内容。

  if (!title) {
    return sendBadRequest(res, "请填写笔记标题。"); // 校验必填字段。
  }

  db.prepare(
    "UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
  ).run(title, content, id, req.user.id); // 更新笔记。

  const updated = db
    .prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?")
    .get(id, req.user.id); // 查询更新后的笔记。

  return res.json({ note: updated }); // 返回更新后的笔记。
});

app.delete("/api/notes/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id); // 要删除的笔记 id。
  const result = db
    .prepare("DELETE FROM notes WHERE id = ? AND user_id = ?")
    .run(id, req.user.id); // 带 user_id 防止删除别人数据。

  if (!result.changes) {
    return res.status(404).json({ message: "没有找到这条笔记。" }); // 没删到数据就告诉前端。
  }

  return res.status(204).send(); // 删除成功。
});

db.prepare(
  `
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`,
).run(); // 启动时检查并创建 notes 表。

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`); // 启动成功后在终端打印后端地址。
});
