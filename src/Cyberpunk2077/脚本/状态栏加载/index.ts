// 状态栏加载器
// srcdoc iframe 内的 <script> 标签里 $('body').load() 不会自动执行
// 本脚本从酒馆助手脚本 iframe（无沙盒）访问父页面 DOM，找到状态栏 iframe 手动触发 load

import { BASE_URL } from '../../deploy';
const STATUS_BAR_URL = `${BASE_URL}/Cyberpunk2077/界面/状态栏/index.html`;
const STATUS_BAR_MARKER = '状态栏/index.html';

function getParentDoc(): Document | null {
  try {
    return parent?.document ?? null;
  } catch {
    return null;
  }
}

function loadStatusBarIframes() {
  const doc = getParentDoc();
  if (!doc) return;
  const chatDiv = doc.querySelector('#chat');
  if (!chatDiv) return;

  chatDiv.querySelectorAll('iframe').forEach(f => {
    try {
      const body = f.contentDocument?.body;
      if (!body) return;
      const html = body.innerHTML;
      if (html.includes(STATUS_BAR_MARKER) && !body.querySelector('#app[data-v-app]')) {
        const jq = (f.contentWindow as any).$;
        if (typeof jq === 'function') {
          jq(body).load(STATUS_BAR_URL);
        }
      }
    } catch (_) {}
  });
}

$(() => {
  setTimeout(loadStatusBarIframes, 1000);
  setTimeout(loadStatusBarIframes, 3000);
  setTimeout(loadStatusBarIframes, 6000);

  eventOn(tavern_events.MESSAGE_RECEIVED, () => {
    setTimeout(loadStatusBarIframes, 500);
    setTimeout(loadStatusBarIframes, 2000);
  });

  eventOn(tavern_events.CHAT_CHANGED, () => {
    setTimeout(loadStatusBarIframes, 1000);
    setTimeout(loadStatusBarIframes, 3000);
  });

  // MutationObserver 兜底
  const doc = getParentDoc();
  const chatDiv = doc?.querySelector('#chat');
  if (chatDiv) {
    new MutationObserver(() => {
      setTimeout(loadStatusBarIframes, 500);
    }).observe(chatDiv, { childList: true, subtree: true });
  }
});
