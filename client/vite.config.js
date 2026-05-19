import vue from '@vitejs/plugin-vue'; // 让 Vite 能解析 .vue 单文件组件。
import { defineConfig } from 'vite'; // Vite 的配置辅助函数，提供类型提示和规范写法。

export default defineConfig({
  plugins: [vue()], // 启用 Vue 插件，否则 App.vue 会被当成普通 JS 文件。
  server: {
    host: '127.0.0.1', // 固定本地地址，方便浏览器访问。
    port: 5173 // 固定前端端口，README 里的地址就不会变。
  }
});
