import { COATS } from './desk-ui.js';
import { downloadIndex, localDesign, removeDownload, syncDownloads } from './download-store.js';

const $ = id => document.getElementById('downloads' + (id ? '-' + id : ''));
const coats = COATS.map(item => item.id);
const D = window.MaoDesign, P = window.MaoPlaza;
const decode = (kind, data) => P.part(P.merge(D.defaults(), data, kind, coats), kind);

export function bindDownloads({ auth, edit, apply }) {
  const dialog = $(''), list = $('list'), model = $('model');
  const buttons = document.querySelectorAll('[data-downloads]');
  let owner = null, generation = 0, running = false, changedAt = 0;
  let index = [], status = '', kind = 'pet', selected, work, preview, drag;
  const rows = type => index.filter(i => !i.removed && i.kind === type);
  const message = text => { $('status').textContent = text; };

  function resetRemoval() {
    $('remove').textContent = '移出本机';
    delete $('remove').dataset.confirm;
  }
  function clearSelection() {
    selected = work = drag = null;
    model.dataset.loading='';
    preview?.setPreviewPaused(true);
    resetRemoval();
  }
  function display(next) {
    const keyboard = next.kind === 'keyboard';
    if (!preview) {
      preview = window.createCat(model, { showKeyboard:keyboard, showMouse:false, showMug:false, idleFpsThrottle:false });
    }
    if (!preview?.design) throw Error('无法启动 3D 预览');
    preview.setPreviewPaused(false);
    preview.setOptions({ showKeyboard:keyboard, showMouse:false, showMug:false, showKeyLabels:false, sleepMinutes:0 });
    Object.assign(preview.design.view, { mode:next.kind, yaw:keyboard ? -.31 : -.24,
      pitch:keyboard ? .81 : .26, zoom:keyboard ? (next.data.layout==='104' ? .95 : 1.05) : 1.19, spin:false });
    preview.design.apply(preview, P.merge(D.defaults(), next.data, next.kind, coats), true);
    delete model.dataset.loading;
  }
  model.onpointerdown = e => {
    if (!preview || e.button !== 0) return;
    model.setPointerCapture(e.pointerId);
    drag = { x:e.clientX, y:e.clientY, id:e.pointerId };
  };
  model.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const view = preview.design.view;
    view.yaw += (e.clientX-drag.x)*.012;
    view.pitch = Math.min(1.45, Math.max(-1.35, view.pitch+(e.clientY-drag.y)*.009));
    drag.x=e.clientX; drag.y=e.clientY;
  };
  model.onlostpointercapture = () => { drag=null; };

  async function select(row) {
    clearSelection();
    selected = row;
    $('edit').disabled = $('apply').disabled = true;
    $('name').textContent = row.name;
    $('by').textContent = [row.author, row.authorId].filter(Boolean).join(' · ');
    for (const button of list.children) button.setAttribute('aria-pressed', String(button.dataset.id === row.id));
    try {
      const data = await localDesign(owner, row);
      if (!dialog.open || selected !== row) return;
      if (!data) throw Error('这份方案已移出本机');
      work = { kind:row.kind, name:row.name, data };
      $('edit').disabled = $('apply').disabled = false;
      display(work);
      message(status);
    } catch (error) {
      if (selected === row) message(work ? '3D 预览暂不可用，仍可编辑或穿戴。' : '未能读取本机文件，请在官网重新下载。');
    }
  }

  function renderSyncControls() {
    $('sync').disabled = running || !owner;
    $('sync').textContent = running ? '同步中…' : '立即同步';
    $('remove').disabled = running;
  }
  function render() {
    for (const button of buttons) {
      const count = rows(button.dataset.downloads).length;
      const badge = button.querySelector('b');
      badge.textContent = count;
      badge.hidden = count === 0;
    }
    if (!dialog.open) return;
    const all = rows(kind).sort((a,b) => b.revision-a.revision);
    const empty = !all.length;
    $('title').textContent = kind === 'pet' ? '官网皮肤' : '官网键盘';
    $('apply').textContent = kind === 'pet' ? '穿上这只猫' : '装备键盘';
    $('count').textContent = owner ? '本机已保存 '+all.length+' 套' : '';
    renderSyncControls();
    $('empty').hidden = !empty;
    $('body').hidden = empty;
    message(status);
    if (empty) {
      clearSelection();
      list.replaceChildren();
      const page = kind === 'pet' ? '小猫广场' : '键盘广场';
      $('empty').querySelector('strong').textContent = running ? '正在读取下载记录…' : owner ? '还没有下载过作品' : '登录后同步官网下载的作品';
      $('empty').querySelector('p').textContent = '在官网「'+page+'」使用同一账号下载，作品会自动保存到这里。同步不会更换当前穿戴。';
      $('login').hidden = !!owner || running;
      return;
    }
    const before = list.scrollTop;
    list.replaceChildren();
    for (const row of all) {
      const btn=document.createElement('button'), swatch=document.createElement('i');
      const text=document.createElement('span'), name=document.createElement('b'), author=document.createElement('small');
      btn.type='button'; btn.dataset.id=row.id;
      btn.setAttribute('aria-pressed', String(selected === row));
      swatch.style.setProperty('--swatch', row.colors[0]);
      swatch.style.setProperty('--stripe', row.colors[1]);
      name.textContent=row.name; author.textContent=row.author;
      btn.title=[row.name,row.author,row.authorId].join(' · ');
      text.append(name,author); btn.append(swatch,text);
      btn.onclick=()=>select(row);
      list.append(btn);
    }
    list.scrollTop=before;
    if (!all.includes(selected)) select(all.find(row=>row.id===selected?.id) || all[0]);
  }

  async function refresh(force=false) {
    if (running || (!force && Date.now()-changedAt<2500)) return;
    const ticket = generation;
    const valid = () => ticket === generation;
    running = true;
    let dirty = false;
    try {
      await auth.ready;
      const account = await auth.service.deviceAccount();
      if (!valid()) return;
      // The always-available menu can receive downloads while this panel is closed.
      const stored = account ? await downloadIndex(account) : [];
      if (!valid()) return;
      const revisions=new Map(index.map(row=>[row.revision,!!row.removed]));
      if (owner !== account || index.length!==stored.length ||
          stored.some(row=>revisions.get(row.revision)!==!!row.removed)) {
        if (owner !== account) clearSelection();
        owner=account;
        index=stored;
        dirty=true;
        render();
      }
      if (!owner) { status=''; return; }
      const user = auth.getUser() || await auth.service.refresh(true);
      if (!valid()) return;
      if (!user?.publicId) throw Error('账号暂时不可用');
      if (dialog.open && force) render();
      await syncDownloads({
        service:auth.service, owner, publicId:user.publicId, valid, decode,
        cursor:index.reduce((max,row)=>Math.max(max,row.revision),0),
        onSaved(row) {
          index = index.filter(old => old.kind!==row.kind || old.id!==row.id);
          index.push(row); dirty=true;
        }
      });
      if (valid()) status = '已同步到本机 · 选择作品预览，确认后再穿戴。';
    } catch (error) {
      if (valid()) {
        status = error.name==='QuotaExceededError' ? '本机空间不足，清理空间后请重试。'
          : error.message?.startsWith('精选已更新') ? error.message
          : '同步暂未完成，已下载的作品仍可使用。联网后会重试。';
      }
    } finally {
      if (valid()) {
        running=false; changedAt=Date.now();
        if (dirty || force || !owner || $('empty').hidden===false) render();
        // The shelf can open while a background refresh is already in flight.
        else if (dialog.open) { renderSyncControls(); message(status); }
      }
    }
  }
  function open(type) {
    if (!['pet','keyboard'].includes(type)) return;
    kind=type; clearSelection();
    if (!dialog.open) dialog.showModal();
    render();
    refresh(true);
  }
  for (const button of buttons) button.onclick=()=>open(button.dataset.downloads);
  $('sync').onclick=()=>refresh(true);
  $('login').onclick=()=>auth.requireAuth('请使用官网下载时的毛桃账号。',()=>refresh(true));
  $('close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    clearSelection();
    list.replaceChildren();
    $('name').textContent=$('by').textContent='';
  });
  $('remove').onclick=async()=>{
    if (!selected || running) return;
    if (!$('remove').dataset.confirm) {
      $('remove').dataset.confirm='1';
      $('remove').textContent='确认移出';
      message('只移出本机这份作品。重新在官网下载后可以恢复。');
      return;
    }
    const row=selected, user=owner;
    try {
      await removeDownload(user,row);
      if (user!==owner) return;
      row.removed=true;
      if (row===selected) clearSelection();
      status='已从本机移出。';
      render();
    } catch { message('移出失败，请重试。'); }
  };
  $('edit').onclick=()=>{
    if (!work) return;
    const chosen=work;
    dialog.close();
    edit(chosen);
  };
  $('apply').onclick=async()=>{
    if (!work) return;
    const item=work;
    $('apply').disabled=true;
    try {
      await apply(item);
      if (item===work) message(kind==='pet'?'已穿上「'+item.name+'」，键盘保持不变。':'已装备「'+item.name+'」，小猫保持不变。');
    } catch { message('未能应用，请检查本机空间后重试。'); }
    finally { $('apply').disabled=!work; }
  };

  auth.onChange(()=>{
    generation++; running=false; owner=null; index=[]; status='';
    clearSelection(); render(); refresh(true);
  });
  function wake() {
    if (document.hidden) return;
    if (dialog.open || document.querySelector('.con-panel.active [data-downloads]')) refresh();
  }
  window.addEventListener('focus',wake);
  window.addEventListener('online',()=>refresh(true));
  document.addEventListener('visibilitychange',()=>{
    if (preview) preview.setPreviewPaused(document.hidden || !dialog.open || !work);
    wake();
  });
  // Only check for new references while a workshop or the shelf is visible.
  setInterval(wake,15000);
  refresh(true);
  return { open, wake };
}
