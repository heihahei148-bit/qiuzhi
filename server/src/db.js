import { mkdirSync } from 'node:fs'; 
import { dirname, join } from 'node:path'; 
import { fileURLToPath } from 'node:url'; 
import { DatabaseSync } from 'node:sqlite'; 

const currentFile = fileURLToPath(import.meta.url); 
const dataDir = join(currentDir, '..', 'data'); 
const dbPath = join(dataDir, 'interview-hub.sqlite'); 

mkdirSync(dataDir, { recursive: true }); 

export const db = new DatabaseSync(dbPath); 

db.exec('PRAGMA foreign_keys = ON;');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`); // 用户表：保存账号、邮箱和加密后的密码。

db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    interview_date TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`); // 投递表：每条投递记录都属于一个用户。

db.exec(`
  CREATE TABLE IF NOT EXISTS study_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`); // 学习任务表：用 completed 的 0/1 表示未完成/已完成。

export function mapBooleanRow(row) {
  return {
    ...row, // 保留数据库查询出来的原始字段。
    completed: Boolean(row.completed) // 把 SQLite 的 0/1 转成前端更好理解的 true/false。
  };
}
