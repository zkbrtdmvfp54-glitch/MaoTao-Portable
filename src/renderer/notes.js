import { loadNotes as load, saveNotes as save, watchNotes } from './notes-store.js';

let tab = 'todo';
const $ = id => document.getElementById(id);

function render() {
  const all = load();
  const filtered = all.filter(it => (tab === 'done' ? it.done : !it.done));
  $('nt-count').textContent = `🐟 ${all.filter(it => !it.done).length} 待办`;
  const list = $('nt-list');
  if (!filtered.length) {
    list.innerHTML = tab === 'todo'
      ? '<div class="nt-empty"><strong>毛桃正守着空白便签本</strong><small>点击上方记一句怕忘的小事，勾选后会自动收进囤货箱。</small></div>'
      : '<div class="nt-empty"><strong>囤货箱空空的</strong><small>完成待办后会乖乖躺在这里。</small></div>';
    return;
  }
  list.innerHTML = filtered.map(it =>
    `<div class="nt-item${it.done ? ' done' : ''}">` +
    `<input type="checkbox" data-toggle="${it.id}"${it.done ? ' checked' : ''}>` +
    `<span>${it.text.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</span>` +
    `<button type="button" class="nt-del" data-del="${it.id}" title="删除">×</button></div>`
  ).join('');

  list.querySelectorAll('[data-toggle]').forEach(chk => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.toggle;
      const next = load().map(it => it.id === id ? { ...it, done: chk.checked } : it);
      save(next);
      render();
    });
  });
  list.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.del;
      save(load().filter(it => it.id !== id));
      render();
    });
  });
}

function addNote() {
  const input = $('nt-input');
  const text = input.value.trim();
  if (!text) return;
  const items = load();
  items.unshift({ id: String(Date.now()), text, done: false });
  save(items);
  input.value = '';
  tab = 'todo';
  document.querySelectorAll('.nt-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'todo'));
  render();
}

$('nt-add').addEventListener('click', addNote);
$('nt-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) addNote();
});
document.querySelectorAll('.nt-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    tab = btn.dataset.tab;
    document.querySelectorAll('.nt-tab').forEach(b => b.classList.toggle('active', b === btn));
    render();
  });
});

watchNotes(render);
window.__TAURI__?.event?.listen?.('maotao:notes-focus', () => {
  $('nt-input').focus();
})?.catch(() => {});
render();
