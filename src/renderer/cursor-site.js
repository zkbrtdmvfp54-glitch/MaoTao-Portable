// Use the platform browser. This is a companion product, not another cursor pack.
export const CURSOR_SITE = 'https://zkbrtdmvfp54-glitch.github.io/MaoTao-Cursor/';

export function bindCursorSite(button,api) {
  if (!button) return;
  const label=button.querySelector('[data-cursor-label]');
  const original=label.textContent;
  let timer;
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled=true;
    clearTimeout(timer);
    label.textContent=original;
    try {
      if (api?.openCursorSite) await api.openCursorSite();
      else if (api?.openExternalUrl) await api.openExternalUrl(CURSOR_SITE);
      else if (!api) window.open(CURSOR_SITE,'_blank','noopener,noreferrer');
      else throw new Error('Browser not available');
    } catch {
      label.textContent='打开失败，请重试';
      timer=setTimeout(()=>{label.textContent=original},3000);
    } finally {
      button.disabled=false;
    }
  });
}
