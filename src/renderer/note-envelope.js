import { loadNotes, saveNotes, watchNotes } from './notes-store.js';

// Only explicit UI actions change the envelope. Opening, hiding or closing the
// independent editor never changes which reminders are on the desktop.
export function createNoteEnvelope({ openEditor, onComplete, onLayoutChange }) {
  const envelope = document.getElementById('pet-note-envelope');
  const actions = document.getElementById('pet-note-actions');
  const add = document.getElementById('pet-note-add');
  const expand = document.getElementById('pet-note-expand');
  const badge = document.getElementById('pet-env-badge');
  const cloud = document.getElementById('pet-note-cloud');
  let mode = 'closed';
  let enabled = false;
  let tucked = false;
  let lastLayout = '';
  let lastItems = '';
  let cancelHold = () => {};

  function tag(item, index, extra) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pet-note-tag';
    const text = item?.text.trim() || '还没有待办';
    btn.title = item ? text + '（点击查看，长按完成）' : '添加便签';
    btn.style.animationDelay = (index * .45).toFixed(2) + 's';
    const icon = document.createElement('span');
    icon.className = 'cloud-ico';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item ? '○' : '＋';
    const label = document.createElement('span');
    label.className = 'cloud-title';
    label.textContent = text;
    btn.append(icon, label);
    if (extra > 0) {
      const more = document.createElement('span');
      more.className = 'cloud-cnt';
      more.textContent = '+' + extra;
      btn.append(more);
    }
    let completed = false;
    btn.addEventListener('click', () => {
      if (!completed) openEditor();
    });
    if (!item) return btn;
    let timer;
    const stop = () => {
      clearTimeout(timer);
      btn.classList.remove('is-holding');
    };
    btn.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      cancelHold();
      cancelHold = stop;
      btn.classList.add('is-holding');
      timer = setTimeout(() => {
        stop();
        const items = loadNotes();
        const row = items.find(it => it.id === item.id && !it.done);
        if (!row || !btn.isConnected || mode !== 'expanded') return;
        row.done = true;
        saveNotes(items);
        completed = true;
        btn.classList.add('is-done-pop');
        onComplete();
        setTimeout(render, 210);
      }, 480);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(type, stop);
    return btn;
  }

  function render() {
    const visible = enabled && !tucked;
    const choosing = visible && mode === 'choosing';
    const expanded = visible && mode === 'expanded';
    const pending = visible ? loadNotes().filter(item => !item.done) : [];
    const count = pending.length;
    const top = expanded ? pending.slice(0, 3) : [];
    const items = JSON.stringify([expanded, count, top]);
    const layout = [visible, mode, items].join('|');
    if (layout === lastLayout) return;
    lastLayout = layout;
    cancelHold();
    envelope.classList.toggle('visible', visible);
    envelope.classList.toggle('is-open', expanded);
    envelope.setAttribute('aria-expanded', String(choosing || expanded));
    envelope.title = expanded ? '收起便签气泡' : choosing ? '收起便签菜单' : '便签选项';
    envelope.setAttribute('aria-label', envelope.title);
    badge.hidden = !count;
    badge.textContent = count > 9 ? '9+' : String(count);
    actions.hidden = !choosing && !expanded;
    actions.classList.toggle('quick-add', expanded);
    expand.hidden = !choosing;
    cloud.classList.toggle('visible', expanded);
    cloud.setAttribute('aria-hidden', String(!expanded));
    if (items !== lastItems) {
      lastItems = items;
      if (expanded) {
        const rows = top.length ? top : [null];
        cloud.replaceChildren(...rows.map((item, i) => tag(item, i, i === 2 ? count - 3 : 0)));
      } else cloud.replaceChildren();
    }
    onLayoutChange();
  }
  function change(next) {
    mode = next;
    render();
  }
  envelope.addEventListener('click', event => {
    change(mode === 'closed' ? 'choosing' : 'closed');
    if (mode === 'choosing' && event.detail === 0) add.focus();
  });
  expand.addEventListener('click', () => {
    change('expanded');
    envelope.focus({ preventScroll: true });
  });
  add.addEventListener('click', () => {
    if (mode === 'choosing') change('closed');
    openEditor();
  });
  const dismissMenu = () => { if (mode === 'choosing') change('closed'); };
  document.addEventListener('pointerdown', event => {
    if (!envelope.contains(event.target) && !actions.contains(event.target)) dismissMenu();
  });
  window.addEventListener('blur', () => { cancelHold(); dismissMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mode === 'choosing') {
      dismissMenu();
      envelope.focus({ preventScroll: true });
    }
  });
  watchNotes(render);
  return {
    configure(prefs) {
      enabled = prefs.showNoteFab !== false && !prefs.clickThrough && !prefs.privacyMode;
      if (prefs.showNoteFab === false || (!enabled && mode === 'choosing')) mode = 'closed';
      render();
    },
    tuck(value) {
      tucked = Boolean(value);
      if (tucked && mode === 'choosing') mode = 'closed';
      render();
    }
  };
}
