const SITE_KEYS = ['bilibili', 'xiaohongshu', 'zhihu'];

document.addEventListener('DOMContentLoaded', () => {
  // 从 storage 读取当前开关状态并渲染
  chrome.storage.sync.get(null, (items) => {
    SITE_KEYS.forEach((key) => {
      const checkbox = document.getElementById(key);
      if (checkbox) {
        // undefined（首次安装）视为 true，即默认开启
        checkbox.checked = items[key] !== false;
      }
    });
  });

  // 绑定切换事件：写入 storage
  SITE_KEYS.forEach((key) => {
    const checkbox = document.getElementById(key);
    if (checkbox) {
      checkbox.addEventListener('change', () => {
        chrome.storage.sync.set({ [key]: checkbox.checked });
      });
    }
  });
});
