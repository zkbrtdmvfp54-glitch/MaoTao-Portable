(() => {
  const showStartupError = reason => {
    const status = document.getElementById('status');
    if (!status) return;
    if (!status.textContent) {
      status.textContent = reason || '桌面宠物页面加载异常，请右键托盘菜单复位或重装';
    }
    status.classList.add('visible', 'is-error');
  };

  window.addEventListener('error', event => {
    const msg = event?.message || '脚本加载失败';
    console.error('Pet startup error:', msg, event?.error);
    showStartupError('桌面宠物加载失败，请检查安装文件或复位位置');
  });

  window.addEventListener('unhandledrejection', event => {
    console.error('Pet startup rejection:', event?.reason);
    showStartupError('桌面宠物初始化异常，请右键托盘重试');
  });

  setTimeout(() => {
    const canvas = document.getElementById('pet');
    const scene = document.getElementById('pet-scene');
    const has3d = scene && scene.querySelectorAll('canvas').length > 1;
    const has2d = canvas && canvas.width > 0 && canvas.height > 0;
    if (!has3d && !has2d) {
      showStartupError('未能初始化桌宠画面，请检查 WebView2 或显卡驱动');
    }
  }, 6000);
})();
