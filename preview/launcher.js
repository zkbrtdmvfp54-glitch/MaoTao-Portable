const PREVIEW_URLS = {
  pet: ['/src/renderer/index.html', 'maotao-preview-pet', 'width=520,height=440,resizable=yes'],
  menu: ['/src/renderer/menu.html', 'maotao-preview-menu', 'width=350,height=650,resizable=no'],
  console: ['/src/renderer/console.html?tab=appearance', 'maotao-preview-console', 'width=1100,height=850,resizable=yes'],
  wardrobe: ['/src/renderer/wardrobe.html', 'maotao-preview-wardrobe', 'width=1080,height=800,resizable=yes'],
  notes: ['/src/renderer/notes.html', 'maotao-preview-notes', 'width=520,height=640,resizable=yes'],
  typing: ['/src/renderer/typing.html', 'maotao-preview-typing', 'width=470,height=260,resizable=no']
};

document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => {
    const [url, name, features] = PREVIEW_URLS[button.dataset.open] || [];
    if (!url) return;
    const child = window.open(url, name, features);
    child?.focus();
  });
});

document.getElementById('reset-preview').addEventListener('click', async event => {
  await window.maotao?.menuCommand?.({ type: 'previewReset' });
  event.currentTarget.textContent = '已重置';
  setTimeout(() => { event.currentTarget.textContent = '重置演示数据'; }, 1400);
});
