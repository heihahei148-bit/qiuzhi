import { createApp } from 'vue'; // createApp 用来创建 Vue 应用实例。
import App from './App.vue'; // App.vue 是整个前端页面的根组件。
import './styles.css'; // 引入全局样式，让页面有统一的布局和视觉风格。

createApp(App).mount('#app'); // 把 Vue 应用挂载到 index.html 里的 #app 节点。
