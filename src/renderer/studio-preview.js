(() => {
  // 键盘小猫端只接管颈饰（伊丽莎白圈 / 甜甜圈颈圈），头套仍用 7paws 自带款（支持染色）
  window.CatHoodsConfig = { head: false };
  const api = window.maotao;
  const stageEl = document.querySelector('#preview-stage');
  const stageBox = document.querySelector('#stage-box');
  let catApi = null;
  let nativeVisible;

  function previewPaused() {
    return document.hidden || nativeVisible === false;
  }

  function syncPause() {
    catApi?.setPreviewPaused?.(previewPaused());
  }

  document.addEventListener('visibilitychange', syncPause);
  api?.onStudioPreviewVisible?.(visible => {
    nativeVisible = visible;
    syncPause();
  });
  let yaw = 0;
  let dragging = false;
  let lastX = 0;
  let hideFur = false;
  let bgIdx = 0;
  const bgs = [
    { cls: '', label: '奶油底' },
    { cls: 'bg-white', label: '纯白底' },
    { cls: 'bg-dark', label: '深色底' }
  ];

  function ensureCat(payload) {
    if (catApi) return catApi;
    if (typeof window.createCat !== 'function' || !stageEl) return null;
    catApi = window.createCat(stageEl, {
      previewOnly: true,
      previewPaused: previewPaused(),
      coat: 'custom',
      customCat: payload?.customCat || {},
      eyeColor: 'auto',
      eyeHighlight: payload?.eyeHighlight || 'sparkle',
      eyeStyle: payload?.eyeStyle || 'auto',
      furLength: payload?.furLength || 'auto',
      pawGloves: payload?.pawGloves || 'auto',
      showWhiskers: payload?.showWhiskers !== false,
      accessory: payload?.accessory || 'none',
      accessoryColor: payload?.accessoryColor || 'auto',
      mouthAccessory: payload?.mouthAccessory || 'none',
      tailAccessory: payload?.tailAccessory || 'none',
      faceAccessory: payload?.faceAccessory || 'none',
      wingAccessory: payload?.wingAccessory || 'none',
      neckAccessory: payload?.neckAccessory || 'none',
      neckColor: payload?.neckColor || 'auto',
      showKeyboard: false,
      showMouse: false,
      showMug: false
    });
    catApi?.setOrbitYaw?.(yaw);
    catApi?.setStudioFurHidden?.(hideFur);
    return catApi;
  }

  function applyUpdate(payload) {
    if (!payload) return;
    if (!catApi) { ensureCat(payload); return; }
    catApi.setOptions?.({
      coat: 'custom',
      customCat: payload.customCat || {},
      eyeColor: 'auto',
      eyeHighlight: payload.eyeHighlight || 'sparkle',
      eyeStyle: payload.eyeStyle || 'auto',
      furLength: payload.furLength || 'auto',
      pawGloves: payload.pawGloves || 'auto',
      showWhiskers: payload.showWhiskers !== false,
      accessory: payload.accessory || 'none',
      accessoryColor: payload.accessoryColor || 'auto',
      mouthAccessory: payload.mouthAccessory || 'none',
      tailAccessory: payload.tailAccessory || 'none',
      faceAccessory: payload.faceAccessory || 'none',
      wingAccessory: payload.wingAccessory || 'none',
      neckAccessory: payload.neckAccessory || 'none',
      neckColor: payload.neckColor || 'auto'
    });
  }

  const paintImgCanvases = {};
  function applyLivePaint(slot, dataUrl) {
    if (!catApi || !slot) return;
    if (!dataUrl) {
      catApi.setLivePaintCanvas?.(slot, null);
      return;
    }
    let cv = paintImgCanvases[slot];
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = cv.height = 512;
      paintImgCanvases[slot] = cv;
    }
    const img = new Image();
    img.onload = () => {
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, 512, 512);
      catApi.setLivePaintCanvas?.(slot, cv);
    };
    img.src = dataUrl;
  }

  api?.onStudioPreviewUpdate?.(applyUpdate);
  api?.onStudioPreviewPaint?.(msg => { if (msg) applyLivePaint(msg.slot, msg.dataUrl); });
  api?.onStudioPreviewHideFur?.(hidden => {
    hideFur = Boolean(hidden);
    const btn = document.querySelector('#btn-hidefur');
    if (btn) btn.classList.toggle('active', hideFur);
    catApi?.setStudioFurHidden?.(hideFur);
  });

  // Browser preview mode uses a same-origin popup and postMessage; Tauri uses its native event bridge above.
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.source !== 'maotao-studio') return;
    const message = event.data;
    if (message.type === 'update') applyUpdate(message.payload);
    else if (message.type === 'paint') applyLivePaint(message.slot, message.dataUrl);
    else if (message.type === 'hide-fur') {
      hideFur = Boolean(message.hidden);
      document.querySelector('#btn-hidefur')?.classList.toggle('active', hideFur);
      catApi?.setStudioFurHidden?.(hideFur);
    }
  });
  if (!api?.getStudioPreviewState && window.opener) {
    window.opener.postMessage({ source: 'maotao-studio-preview', type: 'ready' }, location.origin);
  }

  // 360° free drag orbit rotation
  stageBox?.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    dragging = true;
    lastX = e.clientX;
    stageBox.setPointerCapture(e.pointerId);
  });
  stageBox?.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    yaw += dx * 0.014;
    catApi?.setOrbitYaw?.(yaw);
    for (const b of document.querySelectorAll('#angle-btns .pbtn')) b.classList.remove('active');
  });
  const endDrag = () => { dragging = false; };
  stageBox?.addEventListener('pointerup', endDrag);
  stageBox?.addEventListener('pointercancel', endDrag);

  for (const b of document.querySelectorAll('#angle-btns .pbtn')) {
    b.addEventListener('click', () => {
      yaw = Number(b.dataset.yaw) || 0;
      catApi?.setOrbitYaw?.(yaw);
      for (const x of document.querySelectorAll('#angle-btns .pbtn')) x.classList.toggle('active', x === b);
    });
  }
  document.querySelector('#btn-bg')?.addEventListener('click', e => {
    bgIdx = (bgIdx + 1) % bgs.length;
    document.body.className = bgs[bgIdx].cls;
    e.currentTarget.textContent = bgs[bgIdx].label;
  });
  document.querySelector('#btn-hidefur')?.addEventListener('click', e => {
    hideFur = !hideFur;
    e.currentTarget.classList.toggle('active', hideFur);
    catApi?.setStudioFurHidden?.(hideFur);
    if (api?.setStudioPreviewHideFur) api.setStudioPreviewHideFur(hideFur);
    else window.opener?.postMessage({ source: 'maotao-studio-preview', type: 'hide-fur', hidden: hideFur }, location.origin);
  });

  // Restore the editor's latest draft even if the Tauri window was created after its first update event.
  Promise.resolve(api?.getStudioPreviewState?.())
    .then(result => {
      const payload = result && Object.prototype.hasOwnProperty.call(result, 'payload') ? result.payload : result;
      if (typeof result?.hideFur === 'boolean') {
        hideFur = result.hideFur;
        document.querySelector('#btn-hidefur')?.classList.toggle('active', hideFur);
      }
      if (nativeVisible === undefined && typeof result?.visible === 'boolean') {
        nativeVisible = result.visible;
      }
      if (payload && !catApi) ensureCat(payload);
      syncPause();
      catApi?.setStudioFurHidden?.(hideFur);
    })
    .catch(() => {})
    .finally(() => setTimeout(() => { if (!catApi) ensureCat({}); }, 350));
})();
