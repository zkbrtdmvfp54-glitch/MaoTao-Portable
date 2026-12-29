const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const site = 'https://zkbrtdmvfp54-glitch.github.io/MaoTao-Cursor/';
const read = name => readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');

async function attach(bridge) {
  const { bindCursorSite } = await import('../src/renderer/cursor-site.js');
  const label = { textContent: '试玩与下载' };
  const button = {
    querySelector: () => label,
    addEventListener(type, fn) {
      assert.equal(type, 'click');
      this.click = fn;
    }
  };
  bindCursorSite(button, bridge);
  return { button, label };
}

test('menu and cursor settings both provide a standalone browser shortcut', () => {
  for (const view of ['menu', 'console']) {
    const html = read('renderer/' + view + '.html');
    assert.equal(html.match(/id="btn-cursor-site"/g)?.length, 1);
    assert.match(html, /data-cursor-label/);
    assert.match(read('renderer/' + view + '.js'), /bindCursorSite\(\$\('btn-cursor-site'\),api\)/);
  }
});

test('the shortcut opens one website without activating a cursor pack', async () => {
  const actions = [];
  const { button } = await attach({
    openExternalUrl: url => actions.push(url),
    applyCursorPack: () => actions.push('pack'),
    menuCommand: () => actions.push('preferences')
  });
  await Promise.all([button.click(), button.click()]);
  assert.deepEqual(actions, [site]);
  assert.equal(button.disabled, false);
});

test('legacy shell accepts no renderer URL and checks the sending window', async () => {
  const calls = [];
  const { button } = await attach({ openCursorSite: (...args) => calls.push(args) });
  await button.click();
  assert.deepEqual(calls, [[]]);
  const handler = read('main/main.js').split("ipcMain.handle('cursor:site',")[1].split('});')[0];
  assert.match(handler, /fromWindow\(event,menuWin\?\.win,MENU_URL\)/);
  assert.ok(handler.includes("shell.openExternal('" + site + "')"));
  assert.match(read('preload/preload.js'), /openCursorSite: \(\) => ipcRenderer.invoke\('cursor:site'\)/);
});

test('a rejected browser launch leaves the shortcut available for retry', async () => {
  let tries = 0;
  const { button, label } = await attach({ openExternalUrl() {
    if (!tries++) throw new Error('unavailable');
  } });
  await button.click();
  assert.match(label.textContent, /重试/);
  assert.equal(button.disabled, false);
  await button.click();
  assert.equal(tries, 2);
  assert.equal(label.textContent, '试玩与下载');
});
