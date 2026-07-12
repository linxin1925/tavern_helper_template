import { waitUntil } from 'async-wait-until';
import App from './App.vue';
import './global.css';

// ============================================================
// [诊断] iframe 生命周期跟踪
// 用 boot_id（毫秒时间戳）作为本次 iframe 实例的唯一指纹。
// 如果界面在 AI 生成中"消失"，应能在控制台看到一个新的 boot_id 出现，
// 这就是 iframe 被销毁重建的铁证。
// ============================================================
const BOOT_ID = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
(window as any).__CHAR_CREATOR_BOOT_ID = BOOT_ID;

const log = (...args: any[]) => {
  const ts = new Date().toISOString().slice(11, 23);
  // eslint-disable-next-line no-console
  console.log(`%c[角色创建·${BOOT_ID}·${ts}]`, 'color:#ff8c00;font-weight:bold', ...args);
};

log('iframe 启动（脚本执行）');

// 监听 iframe 卸载（pagehide 是新版 Chrome 推荐方式；beforeunload/unload 已被
// Permissions Policy 限制，会在控制台刷错误，所以只保留 pagehide）
window.addEventListener('pagehide', () => {
  log('iframe pagehide');
});

$(async () => {
  log('DOMReady，开始等待 Mvu …');
  await waitGlobalInitialized('Mvu');
  log('Mvu 已就绪，等待 message 变量 …');
  await waitUntil(() => _.has(getVariables({ type: 'message' }), 'stat_data'));
  log('message 变量就绪，挂载 Vue');
  createApp(App).use(createPinia()).mount('#app');
  log('Vue 已挂载');

  // [诊断] 监听全局事件，看哪些事件在生成期间被触发
  try {
    eventOn(tavern_events.MESSAGE_UPDATED, (id: number) => log('event MESSAGE_UPDATED', id));
    eventOn(tavern_events.CHAT_CHANGED, (name: string) => log('event CHAT_CHANGED', name));
    eventOn(tavern_events.GENERATION_STARTED, () => log('event GENERATION_STARTED'));
    eventOn(tavern_events.GENERATION_ENDED, (id: number) => log('event GENERATION_ENDED', id));
    eventOn(iframe_events.GENERATION_STARTED, (id: string) => log('event iframe.GENERATION_STARTED', id));
    eventOn(iframe_events.GENERATION_ENDED, (_text: string, id: string) => log('event iframe.GENERATION_ENDED', id));
    eventOn(iframe_events.MESSAGE_IFRAME_RENDER_STARTED, (n: string) => log('event MESSAGE_IFRAME_RENDER_STARTED', n));
    eventOn(iframe_events.MESSAGE_IFRAME_RENDER_ENDED, (n: string) => log('event MESSAGE_IFRAME_RENDER_ENDED', n));
  } catch (e) {
    log('注册诊断事件失败', e);
  }

  // iframe 高度自适应
  const resize = () => {
    const h = document.body.scrollHeight;
    if (window.frameElement) {
      (window.frameElement as HTMLIFrameElement).style.height = h + 16 + 'px';
    }
  };
  new ResizeObserver(resize).observe(document.body);
  resize();
});
