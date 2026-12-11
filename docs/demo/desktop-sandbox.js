const $ = id => document.getElementById(id);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const isFormTarget = target => Boolean(target.closest?.('input, textarea, select, button, a, [contenteditable="true"]'));

export function mountSandbox() {
  const screen = $('sandbox-screen');
  const field = $('sandbox-field');
  const pet = $('sandbox-pet');
  const host = $('sandbox-model');
  const note = $('sandbox-note');
  const noteButton = $('sandbox-note-button');
  const todo = $('sandbox-todo');
  const title = $('sandbox-note-title');
  const task = $('sandbox-task');
  const scale = $('sandbox-scale');
  const toast = $('sandbox-toast');
  const state = { top: true, through: false, private: false, snap: false };
  const heldKeys = new Set();
  const tappedKeys = new Set();
  const mouseButtons = new Set();
  let cat = null;
  let initialized = false;
  let sandboxActive = false;
  let anchor = 'center';
  let x = 0;
  let y = 0;
  let drag = null;
  let mousePressId = null;
  let lastPointer = null;
  let toastTimer = null;

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1900);
  }

  function limits() {
    const width = field.clientWidth;
    const height = field.clientHeight;
    const marginX = Math.min(width / 2, host.offsetWidth * .52 + 4);
    const marginY = Math.min(height / 2, pet.offsetHeight * .50);
    return { width, height, left: marginX, right: width - marginX, top: marginY, bottom: height - marginY };
  }

  function edgeInset() {
    return Math.max(8, Math.min(18, host.offsetWidth * .045));
  }

  function setTransform() {
    pet.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%, -50%)';
  }

  function move(nextX, nextY) {
    const bounds = limits();
    if (anchor === 'left' && state.snap) x = edgeInset();
    else if (anchor === 'right' && state.snap) x = bounds.width - edgeInset();
    else {
      const pullOutMin = drag?.fromPeek ? edgeInset() : bounds.left;
      x = clamp(nextX, Math.min(bounds.left, pullOutMin), bounds.right);
    }
    y = clamp(nextY, bounds.top, bounds.bottom);
    setTransform();
  }

  function setPeek(side) {
    if ((side !== 'left' && side !== 'right') || !state.snap) return;
    anchor = side;
    cat?.setEdgePeek(side);
    screen.dataset.peek = side;
    move(x, y);
    $('sandbox-coverage').textContent = '贴边状态 · 仅头部露出';
    showToast(side === 'left' ? '小猫收起身体，从左侧探出半个头' : '小猫收起身体，从右侧探出半个头');
  }

  function layout() {
    const bounds = limits();
    if (!bounds.width || !bounds.height) return;
    if (anchor === 'center') move(bounds.width * .60, bounds.height * .56);
    else move(x, y);
    const regions = cat?.hitRegions() || [];
    const bodyBounds = regions.slice(0, 3).filter(box => box?.length);
    const ratio = bodyBounds.length ? Math.max(...bodyBounds.map(box => box[0] + box[2])) - Math.min(...bodyBounds.map(box => box[0])) : .25;
    $('sandbox-coverage').textContent = anchor === 'left' || anchor === 'right'
      ? '贴边状态 · 仅头部露出'
      : '约占屏宽 ' + Math.round(host.offsetWidth * ratio / bounds.width * 100) + '%';
  }

  function syncScale() {
    const value = scale.valueAsNumber;
    $('sandbox-size').value = value + '%';
    const base = Math.min(field.clientWidth * .49, field.clientHeight * .83, 274);
    const pixels = Math.round(base * value / 100);
    pet.style.setProperty('--pet-size', pixels + 'px');
    layout();
  }

  function syncInput() {
    if (!cat || !sandboxActive) return;
    cat.setInput(new Set([...heldKeys, ...tappedKeys]), mouseButtons);
  }

  function setVisible(visible) {
    sandboxActive = Boolean(visible);
    if (visible && !initialized) {
      initialized = true;
      try {
        cat = window.createCat(host, {
          previewOnly: true,
          manualPreviewView: true,
          deskStage: true,
          showDeskInPreview: true,
          showMouse: true,
          webLights: true,
          coat: 'orange',
          accessory: 'none'
        });
        cat?.setWebLighting(document.documentElement.dataset.light === 'night');
        cat?.setOptions({ showKeyboard: true, showMouse: true });
      } catch {}
      $('sandbox-fallback').hidden = Boolean(cat);
      syncScale();
    }
    if (!visible) {
      heldKeys.clear();
      tappedKeys.clear();
      mouseButtons.clear();
      cat?.clearPointer();
    }
    cat?.setPreviewPaused(!visible);
    syncInput();
  }

  function inRegion(clientX, clientY, region) {
    if (!region?.length) return false;
    const rect = host.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    return nx >= region[0] && nx <= region[0] + region[2] && ny >= region[1] && ny <= region[1] + region[3];
  }

  function tapKeyboard(clientX, clientY) {
    const rect = host.getBoundingClientRect();
    const nx = clamp((clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((clientY - rect.top) / rect.height, 0, 1);
    const code = ny > .82 ? 'Space' : ny < .38 ? (nx < .5 ? 'KeyQ' : 'KeyP') : (nx < .5 ? 'KeyA' : 'KeyL');
    tappedKeys.add(code);
    syncInput();
    setTimeout(() => { tappedKeys.delete(code); syncInput(); }, 150);
    showToast('小猫同步敲下 ' + (code === 'Space' ? '空格键' : code.replace('Key', '')));
  }

  document.addEventListener('maotao:theme', event => cat?.setWebLighting(event.detail));
  new ResizeObserver(syncScale).observe(field);
  scale.oninput = syncScale;
  $('sandbox-reset').onclick = () => {
    anchor = 'center';
    cat?.setEdgePeek(null);
    screen.dataset.peek = 'none';
    layout();
    showToast('小猫已回到桌面中间');
  };
  document.querySelectorAll('[data-sandbox-toggle]').forEach(button => {
    button.onclick = () => {
      const key = button.dataset.sandboxToggle;
      state[key] = !state[key];
      screen.dataset[key] = String(state[key]);
      button.setAttribute('aria-checked', String(state[key]));
      if (key === 'through' && state.through) showToast('试着透过小猫点击便签按钮');
      if (key === 'private' && state.private) showToast('隐私模式已隐藏小猫');
      if (key === 'snap' && state.snap) showToast('拖到左右边缘，小猫会收起身体探出半个头');
      if (key === 'snap' && !state.snap && (anchor === 'left' || anchor === 'right')) {
        anchor = 'free';
        cat?.setEdgePeek(null);
        screen.dataset.peek = 'none';
        move(x, y);
        showToast('已关闭吸附，小猫会完整留在桌面内');
      }
    };
  });

  const releaseMouse = () => {
    mouseButtons.clear();
    mousePressId = null;
    syncInput();
  };
  pet.addEventListener('pointerdown', event => {
    if (!cat || drag || state.through || state.private || event.button !== 0) return;
    const regions = cat.hitRegions();
    const bodyHit = regions.slice(0, 3).some(region => inRegion(event.clientX, event.clientY, region));
    if (!bodyHit && inRegion(event.clientX, event.clientY, regions[3])) {
      tapKeyboard(event.clientX, event.clientY);
      return;
    }
    if (!bodyHit && inRegion(event.clientX, event.clientY, regions[4])) {
      mouseButtons.add('left');
      cat.setMouseActive();
      syncInput();
      showToast('桌面鼠标已响应 · 小猫用爪轻点');
      mousePressId = event.pointerId;
      pet.setPointerCapture(event.pointerId);
      return;
    }
    if (!bodyHit) return;
    const tucked = anchor === 'left' || anchor === 'right';
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, originX: x, originY: y, moved: false, fromPeek: tucked };
    pet.setPointerCapture(event.pointerId);
  });

  screen.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      if (!drag.moved && drag.fromPeek) {
        anchor = 'free';
        cat?.setEdgePeek(null);
        screen.dataset.peek = 'none';
      }
      drag.moved = true;
      pet.classList.add('is-dragging');
      cat?.setDragging(true);
      move(drag.originX + dx, drag.originY + dy);
      return;
    }
    if (!cat || !sandboxActive || state.private || event.pointerType === 'touch') return;
    const rect = host.getBoundingClientRect();
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (inside) {
      cat.setPointerNdc((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      const mouseRegion = cat.hitRegions()[4];
      if (lastPointer && inRegion(event.clientX, event.clientY, mouseRegion)) {
        cat.nudgeMouse(clamp((event.clientX - lastPointer.x) * .0016, -.025, .025), clamp((event.clientY - lastPointer.y) * .0013, -.018, .018));
        cat.setMouseActive();
      }
    } else cat.clearPointer();
    lastPointer = { x: event.clientX, y: event.clientY };
  });
  screen.addEventListener('pointerleave', () => { lastPointer = null; cat?.clearPointer(); });

  function endPointer(event) {
    if (mousePressId === event.pointerId) {
      releaseMouse();
      return;
    }
    if (drag?.id !== event.pointerId) return;
    const current = drag;
    drag = null;
    pet.classList.remove('is-dragging');
    cat?.setDragging(false);
    if (!current.moved) {
      if (event.type === 'pointerup') cat?.petHappy(1250);
      return;
    }
    const bounds = limits();
    if (state.snap && event.type !== 'pointercancel') {
      const threshold = Math.min(52, bounds.width * .12);
      if (x <= bounds.left + threshold) { setPeek('left'); return; }
      if (x >= bounds.right - threshold) { setPeek('right'); return; }
    }
    if (anchor === 'left' || anchor === 'right') anchor = 'free';
    cat?.setEdgePeek(null);
    screen.dataset.peek = 'none';
    move(x, y);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pet.addEventListener(type, endPointer);

  function noteClickFeedback(event, fallback) {
    if (state.through && event.detail) {
      const rect = pet.getBoundingClientRect();
      if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) {
        showToast('CLICK-THROUGH ACTIVE · 已穿透至底层窗口');
        return;
      }
    }
    showToast(fallback);
  }
  noteButton.onclick = event => {
    const confirmed = noteButton.getAttribute('aria-pressed') !== 'true';
    noteButton.setAttribute('aria-pressed', String(confirmed));
    noteButton.textContent = confirmed ? '已收到点击' : '测试点击';
    noteClickFeedback(event, '底层按钮已响应');
  };
  todo.addEventListener('click', event => {
    note.classList.toggle('is-done', todo.checked);
    noteClickFeedback(event, todo.checked ? '待办已勾选' : '待办已恢复');
  });
  let noteDrag = null;
  title.addEventListener('pointerdown', event => {
    if (event.button !== 0 || noteDrag) return;
    noteDrag = { id: event.pointerId, x: event.clientX - note.offsetLeft, y: event.clientY - note.offsetTop };
    title.setPointerCapture(event.pointerId);
  });
  title.addEventListener('pointermove', event => {
    if (noteDrag?.id !== event.pointerId) return;
    note.style.left = clamp(event.clientX - noteDrag.x, 0, field.clientWidth - note.offsetWidth) + 'px';
    note.style.top = clamp(event.clientY - noteDrag.y, 0, field.clientHeight - note.offsetHeight) + 'px';
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    title.addEventListener(type, event => { if (noteDrag?.id === event.pointerId) noteDrag = null; });
  }
  task.onclick = () => {
    note.hidden = !note.hidden;
    task.setAttribute('aria-expanded', String(!note.hidden));
  };

  document.addEventListener('keydown', event => {
    if (!sandboxActive || !cat || isFormTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!event.code || ['ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight','MetaLeft','MetaRight'].includes(event.code)) return;
    heldKeys.add(event.code);
    syncInput();
  });
  document.addEventListener('keyup', event => {
    if (!event.code || !heldKeys.delete(event.code)) return;
    syncInput();
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
    tappedKeys.clear();
    mouseButtons.clear();
    syncInput();
  });

  function updateClock() {
    $('sandbox-clock').value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  updateClock();
  setInterval(updateClock, 30_000);
  return { setVisible };
}
