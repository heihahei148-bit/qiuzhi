const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'; // 后端接口基础地址。
const TOKEN_KEY = 'fullstack-interview-hub-token'; // localStorage 里的 Token key，单独命名避免和别的项目冲突。

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''; // 从浏览器本地存储读取 Token。
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token); // 登录成功后保存 Token，刷新页面也能保持登录。
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY); // 退出登录时清掉 Token。
}

async function request(path, options = {}) {
  const token = getToken(); // 每次请求前都读取最新 Token。
  const hasBody = options.body !== undefined; // 判断这次请求是否需要发送 JSON 数据。

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options, // 展开调用方传入的 method、body 等配置。
    headers: {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}), // 有请求体时告诉后端这是 JSON。
      ...(token ? { Authorization: `Bearer ${token}` } : {}), // 有 Token 时自动带上鉴权头。
      ...options.headers // 允许调用方覆盖或补充 header。
    },
    body: hasBody ? JSON.stringify(options.body) : undefined // fetch 只能发送字符串，所以把对象转成 JSON。
  });

  if (response.status === 204) {
    return null; // 删除成功通常没有响应体，直接返回 null。
  }

  const data = await response.json(); // 后端统一返回 JSON，所以这里解析 JSON。

  if (!response.ok) {
    throw new Error(data.message || '请求失败，请稍后重试。'); // 非 2xx 状态统一抛错，让页面显示提示。
  }

  return data; // 成功时把后端数据返回给页面。
}

export const api = {
  register(payload) {
    return request('/auth/register', { method: 'POST', body: payload }); // 注册接口。
  },
  login(payload) {
    return request('/auth/login', { method: 'POST', body: payload }); // 登录接口。
  },
  me() {
    return request('/me'); // 获取当前登录用户。
  },
  dashboard() {
    return request('/dashboard'); // 获取看板统计。
  },
  listApplications() {
    return request('/applications'); // 获取投递列表。
  },
  createApplication(payload) {
    return request('/applications', { method: 'POST', body: payload }); // 新增投递。
  },
  updateApplication(id, payload) {
    return request(`/applications/${id}`, { method: 'PUT', body: payload }); // 更新投递。
  },
  deleteApplication(id) {
    return request(`/applications/${id}`, { method: 'DELETE' }); // 删除投递。
  },
  listTasks() {
    return request('/tasks'); // 获取学习任务列表。
  },
  createTask(payload) {
    return request('/tasks', { method: 'POST', body: payload }); // 新增学习任务。
  },
  updateTask(id, payload) {
    return request(`/tasks/${id}`, { method: 'PUT', body: payload }); // 更新学习任务。
  },
  deleteTask(id) {
    return request(`/tasks/${id}`, { method: 'DELETE' }); // 删除学习任务。
  },
  listNotes() {
    return request('/notes'); // 获取笔记列表。
  },
  createNote(payload) {
    return request('/notes', { method: 'POST', body: payload }); // 新增笔记。
  },
  updateNote(id, payload) {
    return request(`/notes/${id}`, { method: 'PUT', body: payload }); // 更新笔记。
  },
  deleteNote(id) {
    return request(`/notes/${id}`, { method: 'DELETE' }); // 删除笔记。
  }
};
