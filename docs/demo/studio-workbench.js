const SIZE = 512;
const SURFACES = {
  head: { left: .02, width: .46, top: .09, height: .79, flip: false },
  body: { left: .02, width: .46, top: .08, height: .84, flip: true }
};
const DEFAULT_COLORS = ['#c96674', '#e7a244', '#427f78', '#6079a5', '#513d39', '#fff2db'];
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const $ = id => document.getElementById(id);

function canvasLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }) };
}



function photoPalette(bitmap) {
  const canvas = document.createElement('canvas');
  const factor = 96 / Math.max(bitmap.width, bitmap.height);
  canvas.width = Math.max(1, Math.round(bitmap.width * factor));
  canvas.height = Math.max(1, Math.round(bitmap.height * factor));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const bins = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const [r, g, b] = pixels.subarray(i, i + 3);
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bin = bins.get(key) || [0, 0, 0, 0];
    bin[0] += 1; bin[1] += r; bin[2] += g; bin[3] += b;
    bins.set(key, bin);
  }
  const picked = [];
  for (const [n, ...rgb] of [...bins.values()].sort((a, b) => b[0] - a[0])) {
    const color = rgb.map(channel => Math.round(channel / n));
    if (picked.some(other => Math.hypot(...other.map((channel, i) => channel - color[i])) < 42)) continue;
    picked.push(color);
    if (picked.length === 6) break;
  }
  return picked.map(rgb => '#' + rgb.map(channel => channel.toString(16).padStart(2, '0')).join(''));
}

export function mountStudio({ coats, onSync }) {
  const view = $('studio-view');
  const host = $('studio-model');
  const board = $('studio-paint-board');
  const pen = board.getContext('2d');
  const note = $('studio-note');
  const paint = { head: canvasLayer(), body: canvasLayer() };
  const undo = [];
  const appearance = { furLength:'auto', furStyle:'fluffy', coat: coats[0].id, accessory: 'none', neckAccessory: 'none', eyeColor: 'auto', eyeStyle: 'auto', blush: .35 };
  let cat = null;
  let initialized = false;
  let slot = 'head';
  let eraser = false;
  let mirror = true;
  let color = DEFAULT_COLORS[0];
  let size = Number($('brush-size').value);
  let stroke = null;
  let orbit = null;

  let faceGuide;
  function drawBoard() {
    const { width, height } = board;
    const map = SURFACES[slot];
    pen.fillStyle = '#dfd5c7';
    pen.fillRect(0, 0, width, height);
    pen.save();
    if (map.flip) { pen.translate(width, 0); pen.scale(-1, 1); }
    for (const source of [cat?.getBaseTextureCanvas(slot), paint[slot].canvas]) {
      if (!source) continue;
      pen.drawImage(source, map.left * SIZE, map.top * SIZE, map.width * SIZE, map.height * SIZE, 0, 0, width, height);
    }
    pen.restore();
    if(slot==='head'&&cat&&!faceGuide)faceGuide=cat.getPaintLandmarks();
    window.MaoUV.guide(pen,slot,map,slot==='head'?faceGuide:[]);
  }

  function setVisible(visible) {
    if (visible && !initialized) {
      initialized = true;
      try {
        cat = window.createWebCat(host, { ...appearance, previewOnly: true, manualPreviewView: true });
        cat?.setWebLighting(document.documentElement.dataset.light === 'night');
        cat?.setWebBlush(appearance.blush);
      } catch {}
      $('studio-fallback').hidden = Boolean(cat);
      for (const key of Object.keys(paint)) cat?.setLivePaintCanvas(key, paint[key].canvas);
      drawBoard();
    }
    cat?.setPreviewPaused(!visible);
  }
  document.addEventListener('maotao:theme', event => cat?.setWebLighting(event.detail));

  function applySlot(key) {
    cat?.setLivePaintCanvas(key, paint[key].canvas);
    drawBoard();
  }

  function selectSlot(key) {
    if (stroke) finishStroke();
    slot = key;
    document.querySelectorAll('[data-paint-slot]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.paintSlot === key)));
    drawBoard();
  }

  const furButtons = document.querySelectorAll('[data-studio-fur-style]');
  for (const button of furButtons) button.onclick = () => {
    const mode = button.dataset.studioFurStyle;
    appearance.furLength = ['auto','short'].includes(mode) ? mode : 'long';
    if (appearance.furLength === 'long') appearance.furStyle = mode;
    for (const item of furButtons) item.setAttribute('aria-pressed', String(item === button));
    cat?.setOptions({furLength:appearance.furLength, furStyle:appearance.furStyle});
  };
  const coatBox = $('studio-coats');
  for (const coat of coats) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = coat.name;
    button.setAttribute('aria-label', coat.name);
    button.dataset.coat = coat.id;
    button.style.setProperty('--swatch', coat.color);
    button.setAttribute('aria-pressed', String(coat.id === appearance.coat));
    button.onclick = () => {
      appearance.coat = coat.id;
      faceGuide = null;
      $('studio-coat-name').value = coat.name;
      for (const entry of coatBox.children) entry.setAttribute('aria-pressed', String(entry === button));
      cat?.setOptions({ coat: coat.id });
      drawBoard();
    };
    coatBox.append(button);
  }
  $('studio-eye').onchange = event => {
    appearance.eyeColor = event.target.value;
    cat?.setOptions({ eyeColor: appearance.eyeColor });
  };
  $('studio-eye-shape').onchange = event => {
    appearance.eyeStyle = event.target.value;
    cat?.setOptions({ eyeStyle: appearance.eyeStyle });
  };
  $('studio-blush').oninput = event => {
    const percent = event.target.valueAsNumber;
    appearance.blush = percent / 100;
    $('studio-blush-value').value = percent + '%';
    cat?.setWebBlush(appearance.blush);
  };
  const wearButtons = [...document.querySelectorAll('[data-studio-panel="wear"] [data-wear][data-slot="accessory"]')];
  wearButtons.forEach(button => {
    button.onclick = () => {
      const { slot: key, wear } = button.dataset;
      appearance[key] = appearance[key] === wear ? 'none' : wear;
      cat?.setOptions({ [key]: appearance[key] });
      wearButtons.forEach(item => item.setAttribute('aria-pressed', String(appearance[item.dataset.slot] === item.dataset.wear)));
    };
  });
  const tabs = [...document.querySelectorAll('[data-studio-tab]')];
  function selectTab(name, focus = false) {
    tabs.forEach(tab => {
      const selected = tab.dataset.studioTab === name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (focus && selected) tab.focus();
    });
    document.querySelectorAll('[data-studio-panel]').forEach(panel => { panel.hidden = panel.dataset.studioPanel !== name; });
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => selectTab(tab.dataset.studioTab);
    tab.onkeydown = event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.length + index + (event.key === 'ArrowLeft' ? -1 : 1)) % tabs.length;
      selectTab(tabs[next].dataset.studioTab, true);
    };
  });

  const views = { front: { yaw: 0, pitch: 0 }, side: { yaw: Math.PI / 2, pitch: 0 }, top: { yaw: 0, pitch: 1.15 } };
  const viewButtons = [...document.querySelectorAll('[data-studio-view]')];
  const spin = $('studio-spin');
  function setSpin(active) {
    spin.setAttribute('aria-checked', String(active));
    cat?.setPreviewView({ spin: active });
  }
  function setView(name, resetZoom = false) {
    setSpin(false);
    viewButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.studioView === name)));
    if (!cat) return;
    const current = cat.getPreviewView().yaw;
    const pose = views[name];
    const yaw = pose.yaw + Math.round((current - pose.yaw) / (Math.PI * 2)) * Math.PI * 2;
    cat.setPreviewView({ ...pose, yaw, ...(resetZoom ? { zoom: 1 } : {}) });
  }
  viewButtons.forEach(button => { button.onclick = () => setView(button.dataset.studioView); });
  spin.onclick = () => {
    const active = spin.getAttribute('aria-checked') !== 'true';
    setSpin(active);
    if (active) viewButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
  };
  view.addEventListener('pointerdown', event => {
    if (!cat || orbit || event.button !== 0 || event.target.closest('button')) return;
    setSpin(false);
    const from = cat.getPreviewView();
    orbit = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: from.yaw, pitch: from.pitch };
    view.setPointerCapture(event.pointerId);
    view.classList.add('is-dragging');
  });
  view.addEventListener('pointermove', event => {
    if (orbit?.id !== event.pointerId) return;
    cat.setPreviewView({ yaw: orbit.yaw + (event.clientX - orbit.x) * .017, pitch: orbit.pitch + (event.clientY - orbit.y) * .007 });
    viewButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    view.addEventListener(type, event => {
      if (orbit?.id !== event.pointerId) return;
      orbit = null;
      view.classList.remove('is-dragging');
    });
  }
  view.addEventListener('wheel', event => {
    if (!cat) return;
    event.preventDefault();
    const speed = event.deltaMode ? 0.07 : Math.min(.12, Math.abs(event.deltaY) * .0011);
    cat.setPreviewView({ zoom: cat.getPreviewView().zoom - Math.sign(event.deltaY) * speed });
  }, { passive: false });
  view.addEventListener('dblclick', () => setView('front', true));

  function saveUndo(key) {
    undo.push({ key, pixels: paint[key].ctx.getImageData(0, 0, SIZE, SIZE) });
    if (undo.length > 18) undo.shift();
    $('paint-undo').disabled = false;
  }
  function position(event) {
    const rect = board.getBoundingClientRect();
    const map = SURFACES[slot];
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    return [(map.left + (map.flip ? 1 - x : x) * map.width) * SIZE, (map.top + y * map.height) * SIZE];
  }
  function mark(from, to) {
    const aspect = slot === 'body' && cat ? cat.bodyBrushAspect(to[0] / SIZE, to[1] / SIZE) : 1;
    stroke.line(...from, ...to, aspect);
    if (mirror) stroke.line(SIZE*.5-from[0], from[1], SIZE*.5-to[0], to[1], aspect);
  }
  function finishStroke() {
    stroke = null;
  }
  board.addEventListener('pointerdown', event => {
    if (stroke || event.button !== 0) return;
    saveUndo(slot);
    const point = position(event);
    stroke = { id: event.pointerId, point, line: window.createMaoStroke(paint[slot].canvas,{
      color,width:size,eraser,hardness:$('brush-hardness').valueAsNumber,opacity:$('brush-opacity').valueAsNumber
    }) };
    board.setPointerCapture(event.pointerId);
    mark(point, point);
    applySlot(slot);
  });
  board.addEventListener('pointermove', event => {
    if (stroke?.id !== event.pointerId) return;
    const points = event.getCoalescedEvents?.();
    for (const sample of points?.length ? points : [event]) {
      const next = position(sample);
      mark(stroke.point, next);
      stroke.point = next;
    }
    applySlot(slot);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, event => { if (stroke?.id === event.pointerId) finishStroke(); });
  }
  document.querySelectorAll('[data-paint-slot]').forEach(button => { button.onclick = () => selectSlot(button.dataset.paintSlot); });
  $('paint-mirror').onclick = event => event.currentTarget.setAttribute('aria-checked', String(mirror = !mirror));
  $('paint-eraser').onclick = event => event.currentTarget.setAttribute('aria-pressed', String(eraser = !eraser));
  $('brush-size').oninput = event => { $('brush-size-value').value = size = event.target.valueAsNumber; };
  for(const name of ['hardness','opacity']){
    $('brush-'+name).oninput=e=>{$('brush-'+name+'-value').value=e.target.value+'%'};
  }
  $('brush-color').oninput = event => chooseColor(event.target.value);
  function chooseColor(value) {
    color = value;
    $('brush-color').value = value;
    eraser = false;
    $('paint-eraser').setAttribute('aria-pressed', 'false');
    document.querySelectorAll('[data-brush]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.brush === value)));
  }
  function renderPalette(colors) {
    const picker = $('brush-color').parentElement;
    const wrap = $('brush-colors');
    wrap.replaceChildren();
    for (const value of colors) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.brush = value;
      button.style.setProperty('--swatch', value);
      button.setAttribute('aria-label', '画笔颜色 ' + value);
      button.setAttribute('aria-pressed', String(value === color));
      button.onclick = () => chooseColor(value);
      wrap.append(button);
    }
    wrap.append(picker);
  }
  renderPalette(DEFAULT_COLORS);
  $('paint-undo').onclick = () => {
    const entry = undo.pop();
    if (!entry) return;
    paint[entry.key].ctx.putImageData(entry.pixels, 0, 0);
    selectSlot(entry.key);
    applySlot(entry.key);
    $('paint-undo').disabled = !undo.length;
  };
  $('paint-clear').onclick = () => {
    saveUndo(slot);
    paint[slot].ctx.clearRect(0, 0, SIZE, SIZE);
    applySlot(slot);
  };
  document.querySelectorAll('[data-photo-pick]').forEach(button => { button.onclick = () => $('paint-photo-file').click(); });
  $('paint-photo-file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const photo = await createImageBitmap(file);
      const colors = photoPalette(photo);
      photo.close();
      if (!colors.length) throw new Error('No visible pixels');
      renderPalette(colors);
      chooseColor(colors[0]);
      selectTab('paint', true);
      note.textContent = '已生成图片配色，可直接上色';
    } catch {
      note.textContent = '这张图片无法取色，请换一张';
    }
    event.target.value = '';
  };
  $('studio-publish').onclick = () => {
    const {MaoDesign:D,MaoPlaza:P,MaoAuth:auth}=window;
    if(!auth){note.textContent='账号尚未就绪，请稍后重试';return}
    const data={...D.defaults(),coat:appearance.coat,length:appearance.furLength,
      furStyle:appearance.furStyle,eyeColor:appearance.eyeColor,eyeStyle:appearance.eyeStyle,hat:appearance.accessory};
    for(const [key,layer] of Object.entries(paint)){
      const pixels=layer.ctx.getImageData(0,0,SIZE,SIZE).data;
      for(let i=3;i<pixels.length;i+=4){
        if(pixels[i]){data[key]=layer.canvas.toDataURL('image/png');break}
      }
    }
    auth.openPublish({kind:'pet',name:$('studio-coat-name').value,data:P.part(data,'pet'),
      notice:'将公开毛色、瞳色、瞳形、头饰及脸部和身体的手绘。网页预览的腮红强度不会上传。',
      onSuccess:()=>{note.textContent='已发布，可在「我的发布」查看。'}});
  };
  $('studio-sync').onclick = () => {
    const layers = {};
    for (const [key, layer] of Object.entries(paint)) {
      const copy = canvasLayer();
      copy.ctx.drawImage(layer.canvas, 0, 0);
      layers[key] = copy.canvas;
    }
    onSync({ ...appearance }, layers);
    note.textContent = '已同步这只小猫';
  };
  drawBoard();
  return { setVisible };
}
