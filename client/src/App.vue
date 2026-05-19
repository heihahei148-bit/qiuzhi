<script setup>
import { computed, onMounted, reactive, ref } from "vue"; // Vue 组合式 API：状态、计算属性、生命周期。
import { api, clearToken, getToken, saveToken } from "./api.js"; // 引入统一封装好的后端请求方法。

const applicationStatuses = [
  "已投递",
  "笔试",
  "一面",
  "二面",
  "HR面",
  "Offer",
  "已拒绝",
]; // 投递状态选项。
const taskCategories = [
  "JavaScript",
  "Vue",
  "Node",
  "数据库",
  "算法",
  "项目表达",
]; // 学习分类选项。
const taskDifficulties = ["入门", "中等", "困难"]; // 难度选项。

const user = ref(null); // 当前登录用户；null 表示未登录。
const authMode = ref("login"); // 登录/注册模式切换。
const activeTab = ref("dashboard"); // 当前显示的主页面。
const darkMode = ref(false); // 暗色主题模式。
const notes = ref([]); // 笔记列表。
const editingNoteId = ref(null); // 正在编辑的笔记 id。
const selectedNote = ref(null); // 当前选中的笔记。

const noteForm = reactive({
  title: "", // 笔记标题。
  content: "", // 笔记内容。
});
const loading = ref(false); // 全局加载状态，用于禁用按钮。
const errorMessage = ref(""); // 错误提示。
const successMessage = ref(""); // 成功提示。

const dashboard = ref({
  applicationTotal: 0,
  taskTotal: 0,
  taskDone: 0,
  statusRows: [],
}); // 看板统计数据。
const applications = ref([]); // 投递记录列表。
const tasks = ref([]); // 学习任务列表。

const authForm = reactive({
  name: "", // 注册时使用的用户名。
  email: "", // 登录和注册都需要邮箱。
  password: "", // 登录和注册都需要密码。
});

const applicationForm = reactive({
  company: "", // 公司名称。
  role: "", // 岗位名称。
  status: applicationStatuses[0], // 默认投递状态。
  interview_date: "", // 面试日期，使用 input[type=date]。
  notes: "", // 备注。
});

const taskForm = reactive({
  title: "", // 学习任务标题。
  category: taskCategories[0], // 默认学习分类。
  difficulty: taskDifficulties[0], // 默认难度。
  due_date: "", // 截止日期。
  completed: false, // 是否完成。
});

const editingApplicationId = ref(null); // 正在编辑的投递 id；null 表示新增模式。
const editingTaskId = ref(null); // 正在编辑的任务 id；null 表示新增模式。

const taskCompletionRate = computed(() => {
  if (!dashboard.value.taskTotal) {
    return 0; // 没有任务时进度为 0，避免除以 0。
  }

  return Math.round(
    (dashboard.value.taskDone / dashboard.value.taskTotal) * 100,
  ); // 计算学习任务完成百分比。
});

const nextInterview = computed(() => {
  return applications.value
    .filter((item) => item.interview_date) // 只保留有面试日期的记录。
    .sort((a, b) => a.interview_date.localeCompare(b.interview_date))[0]; // 日期字符串是 yyyy-mm-dd，可以直接比较。
});

function showError(message) {
  errorMessage.value = message; // 设置错误提示。
  successMessage.value = ""; // 错误出现时清空成功提示。
}

function showSuccess(message) {
  successMessage.value = message; // 设置成功提示。
  errorMessage.value = ""; // 成功出现时清空错误提示。
}

function resetApplicationForm() {
  editingApplicationId.value = null; // 回到新增模式。
  applicationForm.company = ""; // 清空公司。
  applicationForm.role = ""; // 清空岗位。
  applicationForm.status = applicationStatuses[0]; // 状态恢复默认。
  applicationForm.interview_date = ""; // 清空日期。
  applicationForm.notes = ""; // 清空备注。
}

function resetTaskForm() {
  editingTaskId.value = null; // 回到新增模式。
  taskForm.title = ""; // 清空标题。
  taskForm.category = taskCategories[0]; // 分类恢复默认。
  taskForm.difficulty = taskDifficulties[0]; // 难度恢复默认。
  taskForm.due_date = ""; // 清空截止日期。
  taskForm.completed = false; // 默认未完成。
}

function resetNoteForm() {
  editingNoteId.value = "new"; // 设置为'new'表示新建模式。
  selectedNote.value = null; // 取消选中。
  noteForm.title = ""; // 清空标题。
  noteForm.content = ""; // 清空内容。
}

async function refreshNotes() {
  const data = await api.listNotes(); // 请求笔记列表。
  notes.value = data.notes; // 更新笔记列表。
}

async function submitNote() {
  loading.value = true; // 保存期间禁用按钮。

  try {
    if (editingNoteId.value !== null && editingNoteId.value !== "new") {
      await api.updateNote(editingNoteId.value, noteForm); // 编辑模式调用 PUT。
      showSuccess("笔记已更新"); // 更新成功提示。
    } else {
      await api.createNote(noteForm); // 新增模式调用 POST。
      showSuccess("笔记已创建"); // 新增成功提示。
    }

    editingNoteId.value = null; // 保存后退出编辑模式。
    noteForm.title = ""; // 清空标题。
    noteForm.content = ""; // 清空内容。
    await refreshNotes(); // 重新加载笔记列表。
  } catch (error) {
    showError(error.message); // 显示失败原因。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

function editNote(item) {
  editingNoteId.value = item.id; // 记录正在编辑哪条笔记。
  noteForm.title = item.title; // 填充标题。
  noteForm.content = item.content || ""; // 填充内容。
  activeTab.value = "notes"; // 切换到笔记页面。
}

function selectNote(item) {
  if (
    editingNoteId.value !== null &&
    editingNoteId.value !== "new" &&
    editingNoteId.value === item.id
  ) {
    return; // 正在编辑当前笔记时不切换
  }
  editingNoteId.value = null;
  selectedNote.value = item;
}

function cancelEdit() {
  editingNoteId.value = null;
  noteForm.title = "";
  noteForm.content = "";
  if (selectedNote.value) {
    selectedNote.value = notes.value.find(
      (n) => n.id === selectedNote.value.id,
    );
  }
}

async function confirmDelete() {
  if (!selectedNote.value) return;

  if (confirm(`确定要删除笔记「${selectedNote.value.title}」吗？`)) {
    loading.value = true;
    try {
      await api.deleteNote(selectedNote.value.id);
      showSuccess("笔记已删除");
      selectedNote.value = null;
      await refreshNotes();
    } catch (error) {
      showError(error.message);
    } finally {
      loading.value = false;
    }
  }
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

async function removeNote(id) {
  loading.value = true; // 删除期间禁用按钮。

  try {
    await api.deleteNote(id); // 调用笔记删除接口。
    showSuccess("笔记已删除"); // 删除成功提示。
    await refreshNotes(); // 删除后刷新页面数据。
    if (selectedNote.value?.id === id) {
      selectedNote.value = null;
    }
  } catch (error) {
    showError(error.message); // 删除失败提示。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

function toggleDarkMode() {
  darkMode.value = !darkMode.value; // 切换暗色模式。
  document.documentElement.classList.toggle("dark", darkMode.value); // 切换 HTML 元素的 dark 类。
}

async function refreshData() {
  const [dashboardData, applicationData, taskData, noteData] =
    await Promise.all([
      api.dashboard(), // 请求看板统计。
      api.listApplications(), // 请求投递列表。
      api.listTasks(), // 请求学习任务列表。
      api.listNotes(), // 请求笔记列表。
    ]);

  dashboard.value = dashboardData; // 更新看板数据。
  applications.value = applicationData.applications; // 更新投递列表。
  tasks.value = taskData.tasks; // 更新任务列表。
  notes.value = noteData.notes; // 更新笔记列表。
}

async function restoreSession() {
  if (!getToken()) {
    return; // 没有 Token 就不请求 /me。
  }

  try {
    const data = await api.me(); // 让后端确认 Token 是否仍然有效。
    user.value = data.user; // Token 有效时恢复登录用户。
    await refreshData(); // 登录态恢复后加载业务数据。
  } catch (error) {
    clearToken(); // Token 失效时清掉本地登录态。
    showError(error.message); // 展示后端返回的错误。
  }
}

async function submitAuth() {
  loading.value = true; // 请求开始，按钮进入加载态。
  errorMessage.value = ""; // 清空旧错误。

  try {
    const action = authMode.value === "login" ? api.login : api.register; // 根据模式选择登录或注册接口。
    const data = await action(authForm); // 发送表单数据到后端。
    saveToken(data.token); // 保存后端返回的 Token。
    user.value = data.user; // 保存当前用户。
    authForm.password = ""; // 登录后清空密码输入。
    await refreshData(); // 登录后加载看板和列表。
    showSuccess(`欢迎，${data.user.name}`); // 给用户一个成功反馈。
  } catch (error) {
    showError(error.message); // 显示接口错误。
  } finally {
    loading.value = false; // 无论成功失败，都解除加载态。
  }
}

function logout() {
  clearToken(); // 删除浏览器里的 Token。
  user.value = null; // 清空用户状态，页面回到登录页。
  applications.value = []; // 清空投递列表。
  tasks.value = []; // 清空任务列表。
  dashboard.value = {
    applicationTotal: 0,
    taskTotal: 0,
    taskDone: 0,
    statusRows: [],
  }; // 重置看板。
  showSuccess("已退出登录"); // 退出后给出反馈。
}

function editApplication(item) {
  editingApplicationId.value = item.id; // 记录正在编辑哪条投递。
  applicationForm.company = item.company; // 把列表数据填回表单。
  applicationForm.role = item.role; // 填充岗位。
  applicationForm.status = item.status; // 填充状态。
  applicationForm.interview_date = item.interview_date || ""; // null 转成空字符串，适配日期输入框。
  applicationForm.notes = item.notes || ""; // null 转成空字符串。
  activeTab.value = "applications"; // 确保页面切到投递管理。
}

async function submitApplication() {
  loading.value = true; // 保存期间禁用按钮。

  try {
    if (editingApplicationId.value) {
      await api.updateApplication(editingApplicationId.value, applicationForm); // 编辑模式调用 PUT。
      showSuccess("投递记录已更新"); // 更新成功提示。
    } else {
      await api.createApplication(applicationForm); // 新增模式调用 POST。
      showSuccess("投递记录已创建"); // 新增成功提示。
    }

    resetApplicationForm(); // 保存后清空表单。
    await refreshData(); // 重新拉取列表和统计。
  } catch (error) {
    showError(error.message); // 保存失败时显示错误。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

async function removeApplication(id) {
  loading.value = true; // 删除期间禁用按钮。

  try {
    await api.deleteApplication(id); // 调用 DELETE 接口。
    showSuccess("投递记录已删除"); // 删除成功提示。
    await refreshData(); // 删除后刷新数据。
  } catch (error) {
    showError(error.message); // 删除失败提示。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

function editTask(item) {
  editingTaskId.value = item.id; // 记录正在编辑哪条任务。
  taskForm.title = item.title; // 填充标题。
  taskForm.category = item.category; // 填充分类。
  taskForm.difficulty = item.difficulty; // 填充难度。
  taskForm.due_date = item.due_date || ""; // 处理空日期。
  taskForm.completed = item.completed; // 填充完成状态。
  activeTab.value = "tasks"; // 切换到学习任务页。
}

async function submitTask() {
  loading.value = true; // 保存期间禁用按钮。

  try {
    if (editingTaskId.value) {
      await api.updateTask(editingTaskId.value, taskForm); // 编辑模式调用 PUT。
      showSuccess("学习任务已更新"); // 更新成功提示。
    } else {
      await api.createTask(taskForm); // 新增模式调用 POST。
      showSuccess("学习任务已创建"); // 新增成功提示。
    }

    resetTaskForm(); // 保存后清空表单。
    await refreshData(); // 重新加载列表和统计。
  } catch (error) {
    showError(error.message); // 显示失败原因。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

async function toggleTask(item) {
  loading.value = true; // 切换完成状态时进入加载态。

  try {
    await api.updateTask(item.id, { ...item, completed: !item.completed }); // 复用更新接口，只反转 completed。
    await refreshData(); // 更新后刷新列表和看板。
  } catch (error) {
    showError(error.message); // 出错时提示。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

async function removeTask(id) {
  loading.value = true; // 删除期间禁用按钮。

  try {
    await api.deleteTask(id); // 调用任务删除接口。
    showSuccess("学习任务已删除"); // 删除成功提示。
    await refreshData(); // 删除后刷新页面数据。
  } catch (error) {
    showError(error.message); // 删除失败提示。
  } finally {
    loading.value = false; // 解除加载态。
  }
}

onMounted(restoreSession); // Vue 组件挂载后尝试恢复登录态。
</script>

<template>
  <main v-if="!user" class="auth-page">
    <section class="auth-panel">
      <div class="brand-block">
        <h1>准备工作台</h1>
      </div>

      <div class="mode-switch" aria-label="切换登录或注册">
        <button
          :class="{ active: authMode === 'login' }"
          type="button"
          @click="authMode = 'login'"
        >
          登录
        </button>
        <button
          :class="{ active: authMode === 'register' }"
          type="button"
          @click="authMode = 'register'"
        >
          注册
        </button>
      </div>

      <form class="auth-form" @submit.prevent="submitAuth">
        <label v-if="authMode === 'register'">
          用户名
          <input
            v-model="authForm.name"
            autocomplete="name"
            placeholder="你的名字"
          />
        </label>

        <label>
          邮箱
          <input
            v-model="authForm.email"
            autocomplete="email"
            placeholder="you@example.com"
            type="email"
          />
        </label>

        <label>
          密码
          <input
            v-model="authForm.password"
            autocomplete="current-password"
            placeholder="至少 6 位"
            type="password"
          />
        </label>

        <p v-if="errorMessage" class="message error">{{ errorMessage }}</p>
        <p v-if="successMessage" class="message success">
          {{ successMessage }}
        </p>

        <button class="primary-action" :disabled="loading" type="submit">
          {{
            loading
              ? "处理中..."
              : authMode === "login"
                ? "进入工作台"
                : "创建账号"
          }}
        </button>
      </form>
    </section>
  </main>

  <main v-else class="app-shell">
    <aside class="sidebar">
      <div class="brand-center">
        <h1>求职工作台</h1>
        <p class="user-line">{{ user.name }} · {{ user.email }}</p>
      </div>

      <nav class="nav-list" aria-label="主导航">
        <button
          :class="{ active: activeTab === 'dashboard' }"
          type="button"
          @click="activeTab = 'dashboard'"
        >
          看板
        </button>
        <button
          :class="{ active: activeTab === 'applications' }"
          type="button"
          @click="activeTab = 'applications'"
        >
          投递
        </button>
        <button
          :class="{ active: activeTab === 'tasks' }"
          type="button"
          @click="activeTab = 'tasks'"
        >
          学习
        </button>
        <button
          :class="{ active: activeTab === 'notes' }"
          type="button"
          @click="activeTab = 'notes'"
        >
          笔记
        </button>
      </nav>

      <div class="sidebar-bottom">
        <button class="ghost-action" type="button" @click="toggleDarkMode">
          {{ darkMode ? "浅色模式" : "深色模式" }}
        </button>
        <button class="ghost-action" type="button" @click="logout">退出</button>
      </div>
    </aside>

    <section class="workspace">
      <header class="topbar">
        <div>
          <h2>
            {{
              activeTab === "dashboard"
                ? "数据看板"
                : activeTab === "applications"
                  ? "投递管理"
                  : activeTab === "tasks"
                    ? "学习任务"
                    : "我的笔记"
            }}
          </h2>
        </div>

        <button
          class="secondary-action"
          :disabled="loading"
          type="button"
          @click="refreshData"
        >
          刷新
        </button>
      </header>

      <p v-if="errorMessage" class="message error">{{ errorMessage }}</p>
      <p v-if="successMessage" class="message success">{{ successMessage }}</p>

      <section v-if="activeTab === 'dashboard'" class="dashboard-grid">
        <article class="metric-card">
          <span>投递总数</span>
          <strong>{{ dashboard.applicationTotal }}</strong>
        </article>

        <article class="metric-card">
          <span>学习任务</span>
          <strong>{{ dashboard.taskDone }} / {{ dashboard.taskTotal }}</strong>
        </article>

        <article class="metric-card">
          <span>完成率</span>
          <strong>{{ taskCompletionRate }}%</strong>
        </article>

        <article class="metric-card">
          <span>下一场面试</span>
          <strong>{{
            nextInterview ? nextInterview.interview_date : "待安排"
          }}</strong>
        </article>

        <section class="wide-panel">
          <div class="section-heading">
            <h3>投递状态</h3>
          </div>

          <div v-if="dashboard.statusRows.length" class="status-list">
            <div
              v-for="row in dashboard.statusRows"
              :key="row.status"
              class="status-row"
            >
              <span>{{ row.status }}</span>
              <div class="status-track">
                <div
                  class="status-fill"
                  :style="{
                    width: `${Math.max(8, (row.total / Math.max(1, dashboard.applicationTotal)) * 100)}%`,
                  }"
                ></div>
              </div>
              <strong>{{ row.total }}</strong>
            </div>
          </div>

          <p v-else class="empty-state">暂无投递记录</p>
        </section>

        <section class="wide-panel">
          <div class="section-heading">
            <h3>近期投递</h3>
            <button
              class="text-action"
              type="button"
              @click="activeTab = 'applications'"
            >
              管理
            </button>
          </div>

          <div v-if="applications.length" class="compact-list">
            <article
              v-for="item in applications.slice(0, 4)"
              :key="item.id"
              class="compact-item"
            >
              <span>{{ item.company }}</span>
              <strong>{{ item.role }}</strong>
              <em>{{ item.status }}</em>
            </article>
          </div>

          <p v-else class="empty-state">暂无投递记录</p>
        </section>
      </section>

      <section v-if="activeTab === 'applications'" class="split-layout">
        <form class="editor-panel" @submit.prevent="submitApplication">
          <div class="section-heading">
            <h3>{{ editingApplicationId ? "编辑投递" : "新增投递" }}</h3>
            <button
              v-if="editingApplicationId"
              class="text-action"
              type="button"
              @click="resetApplicationForm"
            >
              取消
            </button>
          </div>

          <label>
            公司
            <input
              v-model="applicationForm.company"
              placeholder="例如 OpenAI"
            />
          </label>

          <label>
            岗位
            <input
              v-model="applicationForm.role"
              placeholder="例如 全栈工程师"
            />
          </label>

          <label>
            状态
            <select v-model="applicationForm.status">
              <option
                v-for="status in applicationStatuses"
                :key="status"
                :value="status"
              >
                {{ status }}
              </option>
            </select>
          </label>

          <label>
            面试日期
            <input v-model="applicationForm.interview_date" type="date" />
          </label>

          <label>
            备注
            <textarea
              v-model="applicationForm.notes"
              rows="4"
              placeholder="记录面试轮次、反馈或准备重点"
            ></textarea>
          </label>

          <button class="primary-action" :disabled="loading" type="submit">
            {{ editingApplicationId ? "保存修改" : "创建投递" }}
          </button>
        </form>

        <section class="list-panel">
          <article
            v-for="item in applications"
            :key="item.id"
            class="record-card"
          >
            <div>
              <p class="record-kicker">{{ item.status }}</p>
              <h3>{{ item.company }}</h3>
              <p>{{ item.role }}</p>
              <small>{{ item.interview_date || "日期待定" }}</small>
            </div>

            <p v-if="item.notes" class="note-text">{{ item.notes }}</p>

            <div class="row-actions">
              <button
                class="secondary-action"
                type="button"
                @click="editApplication(item)"
              >
                编辑
              </button>
              <button
                class="danger-action"
                type="button"
                @click="removeApplication(item.id)"
              >
                删除
              </button>
            </div>
          </article>

          <p v-if="!applications.length" class="empty-state">暂无投递记录</p>
        </section>
      </section>

      <section v-if="activeTab === 'tasks'" class="split-layout">
        <form class="editor-panel" @submit.prevent="submitTask">
          <div class="section-heading">
            <h3>{{ editingTaskId ? "编辑任务" : "新增任务" }}</h3>
            <button
              v-if="editingTaskId"
              class="text-action"
              type="button"
              @click="resetTaskForm"
            >
              取消
            </button>
          </div>

          <label>
            标题
            <input
              v-model="taskForm.title"
              placeholder="例如 复盘 Vue 响应式原理"
            />
          </label>

          <label>
            分类
            <select v-model="taskForm.category">
              <option
                v-for="category in taskCategories"
                :key="category"
                :value="category"
              >
                {{ category }}
              </option>
            </select>
          </label>

          <label>
            难度
            <select v-model="taskForm.difficulty">
              <option
                v-for="difficulty in taskDifficulties"
                :key="difficulty"
                :value="difficulty"
              >
                {{ difficulty }}
              </option>
            </select>
          </label>

          <label>
            截止日期
            <input v-model="taskForm.due_date" type="date" />
          </label>

          <label class="check-line">
            <input v-model="taskForm.completed" type="checkbox" />
            已完成
          </label>

          <button class="primary-action" :disabled="loading" type="submit">
            {{ editingTaskId ? "保存修改" : "创建任务" }}
          </button>
        </form>

        <section class="list-panel">
          <article
            v-for="item in tasks"
            :key="item.id"
            class="record-card"
            :class="{ done: item.completed }"
          >
            <div>
              <p class="record-kicker">
                {{ item.category }} · {{ item.difficulty }}
              </p>
              <h3>{{ item.title }}</h3>
              <small>{{ item.due_date || "无截止日期" }}</small>
            </div>

            <div class="row-actions">
              <button
                class="secondary-action"
                type="button"
                @click="toggleTask(item)"
              >
                {{ item.completed ? "标为未完成" : "完成" }}
              </button>
              <button
                class="secondary-action"
                type="button"
                @click="editTask(item)"
              >
                编辑
              </button>
              <button
                class="danger-action"
                type="button"
                @click="removeTask(item.id)"
              >
                删除
              </button>
            </div>
          </article>

          <p v-if="!tasks.length" class="empty-state">暂无学习任务</p>
        </section>
      </section>

      <section v-if="activeTab === 'notes'" class="notes-page">
        <aside class="notes-sidebar">
          <div class="notes-header">
            <h3>我的笔记</h3>
            <button class="text-action" type="button" @click="resetNoteForm">
              + 新建
            </button>
          </div>

          <div class="notes-list">
            <article
              v-for="item in notes"
              :key="item.id"
              :class="{
                active:
                  (editingNoteId !== null && editingNoteId === item.id) ||
                  (selectedNote?.id === item.id && editingNoteId === null),
              }"
              class="note-item"
              @click="selectNote(item)"
            >
              <h4>{{ item.title }}</h4>
              <small>{{ formatDate(item.created_at) }}</small>
            </article>

            <p v-if="!notes.length" class="empty-notes">暂无笔记</p>
          </div>
        </aside>

        <main class="notes-content">
          <template v-if="!selectedNote && editingNoteId === null">
            <div class="welcome-note">
              <div class="welcome-icon">📝</div>
              <h2>开始记录你的笔记</h2>
              <p>点击左侧"新建"按钮创建第一条笔记</p>
            </div>
          </template>

          <form
            v-else-if="editingNoteId"
            class="note-editor"
            @submit.prevent="submitNote"
          >
            <div class="editor-header">
              <button class="text-action" type="button" @click="cancelEdit">
                ← 返回
              </button>
              <button class="primary-action" :disabled="loading" type="submit">
                {{ loading ? "保存中..." : "保存" }}
              </button>
            </div>

            <input
              v-model="noteForm.title"
              class="note-title-input"
              placeholder="输入笔记标题..."
              autofocus
            />

            <textarea
              v-model="noteForm.content"
              class="note-content-input"
              placeholder="开始记录你的想法..."
              rows="20"
            ></textarea>
          </form>

          <article v-else class="note-viewer">
            <div class="viewer-header">
              <button
                class="text-action"
                type="button"
                @click="editNote(selectedNote)"
              >
                编辑
              </button>
              <button
                class="danger-action"
                type="button"
                @click="confirmDelete"
              >
                删除
              </button>
            </div>

            <h1>{{ selectedNote.title }}</h1>
            <p class="viewer-meta">{{ formatDate(selectedNote.created_at) }}</p>

            <div class="viewer-content">
              <p v-if="!selectedNote.content" class="empty-content">暂无内容</p>
              <p v-else>{{ selectedNote.content }}</p>
            </div>
          </article>
        </main>
      </section>
    </section>
  </main>
</template>
