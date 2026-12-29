const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, ipcMain, net, protocol, session, dialog, powerMonitor, globalShortcut } = require('electron');
const { PetWindow, restrictContents, webOptions } = require('./window');
const { FishingWindow } = require('./fishing-window');
const { RideWindow } = require('./ride-window');
const { MenuWindow } = require('./menu-window');
const { StudioPreviewWindow } = require('./studio-preview-window');
const { SettingsStore, localDate, WARDROBE_PRICES, resolveWardrobePreview } = require('./settings');
const { setAutostart: configureAutostart } = require('./autostart');
const { setupTray, buildMenu } = require('./tray');
const { activateGame, deactivateGame, isActiveGame } = require('./active-game-owner');
const pkg = require('../../package.json');

const ORIGIN = 'maotao://app';
const PET_URL = ORIGIN + '/src/renderer/index.html';
const TRY_URL = ORIGIN + '/src/renderer/typing.html';
const NOTES_URL = ORIGIN + '/src/renderer/notes.html';
const WARDROBE_URL = ORIGIN + '/src/renderer/wardrobe.html';
const SCENES = [
  ['fishing','毛桃 · 四季钓鱼岛','fishing.html'],
  ['wok','毛桃夜市 · 猫猫小炒','kitchen.html?mode=wok'],
  ['coffee','毛桃 · 猫爪咖啡','kitchen.html?mode=coffee'],
  ['piano','毛桃 · 猫爪钢琴','piano.html'],
  ['ride','毛桃兜风 · 晴海小镇','ride/index.html'],
  ['bubbles','毛桃 · 爪爪泡泡消','bubbles.html'],
  ['desk-tank','毛桃 · 桌面鱼缸','desk-tank.html']
];
const MENU_URL = ORIGIN + '/src/renderer/menu.html';
const STUDIO_PREVIEW_URL = ORIGIN + '/src/renderer/studio-preview.html';
const APP_DIR = path.join(__dirname, '../..');

protocol.registerSchemesAsPrivileged([{ scheme: 'maotao', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true
} }]);
app.setName('MAOTAO Desktop Pet');
app.setAppUserModelId('studio.maotao.desktop.pet');
activateGame('keyboard');
if (!app.isPackaged && process.env.MAOTAO_DEV_PROFILE) {
  app.setPath('userData', path.resolve(process.env.MAOTAO_DEV_PROFILE));
}
// This local application plays local sounds for explicitly enabled input.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function resolveLocalPath(rawUrl) {
  const url = new URL(rawUrl);
  const resource = url.pathname;
  const segments = resource.split('/').filter(Boolean);
  const rendererResource = /^\/src\/renderer\/[A-Za-z0-9_/.-]+\.(?:html|js|css|png|jpe?g|webp|svg)$/i.test(resource);
  const rootAsset = /^\/assets\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|svg)$/i.test(resource);
  const petResource = resource === '/assets/pet/audio/keyboard-v1.wav' || /^\/assets\/pet\/(?:manifest\.json|(?:processed|animations|audio)\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|svg|mp3)|third-party\/7paws\/(?:[A-Za-z0-9_.-]+\.js|creator\.(?:html|css)))$/.test(resource);
  const pianoSample=/^\/src\/renderer\/piano\/(samples\/[0-9]{2}\.mp3|scores\/[a-z0-9-]+\.mid)$/.test(resource);
  const recipeData=resource==='/src/wok/wok-recipes.json'||resource==='/src/renderer/kitchen/coffee.json';
  if (url.host !== 'app' || (!rendererResource && !rootAsset && !petResource && !pianoSample && !recipeData && resource !== '/src/wok/cat-hoods.js') ||
      segments.some(segment => segment === '.' || segment === '..')) {
    return null;
  }
  return path.join(APP_DIR, ...segments);
}

function serveLocal(request) {
  if (request.method !== 'GET') return new Response(null, { status: 404 });
  const filePath = resolveLocalPath(request.url);
  if (!filePath) return new Response(null, { status: 404 });
  return net.fetch(pathToFileURL(filePath).href);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let wardrobeWin, activeScene, pet, tray, store, hook, typing, notes, menu, menuWin, quitting = false, wardrobeTrial = null;
  const scenes = new Map();
  function adoptScene(next) {
    const previous=activeScene;
    activeScene=next;
    if(previous?.ready&&previous!==next) {
      next.restore=previous.restore;
      previous.leave(false);
    }
  }
  const outfitRevision = [0, 0];
  function effectivePetPrefs() {
    const prefs = wardrobeTrial ? resolveWardrobePreview(store.prefs, wardrobeTrial) : store.prefs;
    const previewSlot = wardrobeTrial?.itemKey?.split(':')[0] || null;
    const ownedWearables = store.wardrobe.unlocked.filter(key =>
      /^(head|neck):/.test(key) && !key.endsWith(':none') && Object.hasOwn(WARDROBE_PRICES, key));
    return { ...prefs, petViewport: pet?.viewport, previewHead: previewSlot === 'head',
      ownedWearables, previewSlot, outfitRevision: [...outfitRevision] };
  }
  const pomodoro = { phase: 'idle', paused: false, remainingSec: 25 * 60, rounds: 0, timer: null };
  function clearPomodoroTimer() {
    if (pomodoro.timer) { clearInterval(pomodoro.timer); pomodoro.timer = null; }
  }
  function syncPomodoroIdleDuration() {
    if (pomodoro.phase === 'idle') {
      pomodoro.remainingSec = (store?.prefs?.focusMinutes || 25) * 60;
    }
  }
  function startPomodoroTick() {
    clearPomodoroTimer();
    pomodoro.timer = setInterval(() => {
      if (pomodoro.phase === 'idle' || pomodoro.paused) return;
      pomodoro.remainingSec = Math.max(0, pomodoro.remainingSec - 1);
      if (pomodoro.remainingSec <= 0) {
        if (pomodoro.phase === 'focus') {
          store.rollover();
          store.activity.focusSessions++;
          pomodoro.rounds += 1;
          pomodoro.phase = 'break';
          pomodoro.remainingSec = (store.prefs.breakMinutes || 5) * 60;
          store.set('focusMode', false);
          store.earnFish(3);
          activeScene?.pushState();
          pet?.send('pet:preferences', effectivePetPrefs());
          pet?.send('pet:action', 'yarn');
        } else {
          pomodoro.phase = 'focus';
          pomodoro.remainingSec = (store.prefs.focusMinutes || 25) * 60;
          store.set('focusMode', true);
          pet?.send('pet:preferences', effectivePetPrefs());
        }
      }
      menuWin?.pushState();
    }, 1000);
  }
  function startFocusSession() {
    if (pomodoro.phase === 'idle') {
      pomodoro.phase = 'focus';
      pomodoro.remainingSec = (store.prefs.focusMinutes || 25) * 60;
    }
    pomodoro.paused = false;
    if (store.prefs.standbyMode) store.set('standbyMode', false);
    store.set('focusMode', pomodoro.phase === 'focus');
    startPomodoroTick();
    sendPrefs();
  }
  function pauseFocusSession() {
    if (pomodoro.phase === 'idle') return;
    pomodoro.paused = !pomodoro.paused;
    menuWin?.pushState();
  }
  function skipFocusSession() {
    if (pomodoro.phase === 'idle') return;
    if (pomodoro.phase === 'focus') {
      pomodoro.rounds += 1;
      pomodoro.phase = 'break';
      pomodoro.remainingSec = (store.prefs.breakMinutes || 5) * 60;
      store.set('focusMode', false);
      pet?.send('pet:action', 'yarn');
    } else {
      pomodoro.phase = 'focus';
      pomodoro.remainingSec = (store.prefs.focusMinutes || 25) * 60;
      store.set('focusMode', true);
    }
    pomodoro.paused = false;
    startPomodoroTick();
    sendPrefs();
  }
  function resetFocusSession() {
    clearPomodoroTimer();
    pomodoro.phase = 'idle';
    pomodoro.paused = false;
    pomodoro.remainingSec = (store.prefs.focusMinutes || 25) * 60;
    if (store.prefs.focusMode) store.set('focusMode', false);
    sendPrefs();
  }
  const waylandSession = process.platform === 'linux' && (
    process.env.XDG_SESSION_TYPE?.toLowerCase() === 'wayland' ||
    (Boolean(process.env.WAYLAND_DISPLAY) && !process.env.DISPLAY)
  );
  function inputUnavailableReason() {
    if (!hook) return '当前系统没有可用的原生输入监听模块。';
    if (hook.failed) return '输入监听启动失败；请检查系统权限后重启应用。';
    if (waylandSession) {
      return '当前桌面使用 Wayland，会话安全策略不允许此程序读取其他应用的全局键鼠事件。请登录 X11 会话后再启用。';
    }
    return '';
  }
  const inputReady = () => !inputUnavailableReason();
  function inputFailureDetail() {
    if (process.platform === 'darwin') {
      return 'macOS 阻止了全局输入监听。请在“系统设置 → 隐私与安全性 → 输入监控”中允许 MAOTAO Desktop Pet，然后重启应用。';
    }
    if (process.platform === 'linux') {
      return inputUnavailableReason() || '请确认当前使用 X11 桌面会话，并允许桌面环境访问输入设备。';
    }
    return 'Windows 输入监听启动失败。应用内互动仍可使用。';
  }
  function getMenuState() {
    store.rollover();
    syncPomodoroIdleDuration();
    return {
      prefs: store.prefs,
      stats: store.stats,
      activity: store.activity,
      wardrobe: store.wardrobe,
      wardrobeTrial,
      pomodoro: {
        phase: pomodoro.phase,
        paused: pomodoro.paused,
        remainingSec: pomodoro.remainingSec,
        rounds: pomodoro.rounds
      },
      listening: hook?.active ?? false,
      visible: activeScene?.ready || !!pet?.win?.isVisible(),
      unavailableReason: inputUnavailableReason(),
      version: pkg.version,
      waylandSession
    };
  }
  function refreshWardrobe() {
    if (wardrobeWin && !wardrobeWin.isDestroyed() && !wardrobeWin.webContents.isLoading())
      wardrobeWin.webContents.send('menu:state',getMenuState());
  }
  function updateMenu() {
    if (!pet || !tray || quitting) return;
    menu = buildMenu(store, actions, hook?.active ?? false, activeScene?.ready || pet.win.isVisible(), inputUnavailableReason());
    menuWin?.pushState();
    refreshWardrobe();
    activeScene?.pushState();
    scenes.get('desk-tank')?.pushState();
  }
  function sendPrefs() {
    pet.send('pet:preferences', effectivePetPrefs());
    updateMenu();
  }
  function stopInput() {
    const wasActive = hook?.active;
    hook?.stop();
    if (pet) pet.globalInput = false;
    if (wasActive) pet.send('pet:action', 'input-off');
    updateMenu();
  }
  const actions = {
    setAutostart(enabled) {
      if (typeof enabled !== 'boolean') return false;
      try {
        configureAutostart(enabled, { app });
      } catch (error) {
        console.warn('开机自启动设置失败', error?.code || error?.message || 'unknown');
        return false;
      }
      store.set('launchAtStartup', enabled);
      sendPrefs();
      updateMenu();
      menuWin?.pushState();
      return true;
    },
    set(key, value) {
      if (key === 'launchAtStartup') return actions.setAutostart(value);
      if (['accessory','neckAccessory','mouthAccessory','tailAccessory','faceAccessory','wingAccessory','ambientEffect','keyboardStyle'].includes(key)) wardrobeTrial = null;
      if (key === 'standbyMode' && value) {
        stopInput();
        if (store.prefs.focusMode) store.set('focusMode', false);
      }
      const viewportChanged = ['keyboard', 'numpad', 'companionEnabled', 'showNoteFab'].includes(key) && store.prefs[key] !== value;
      if (viewportChanged && !store.prefs.position) store.set('position', pet.sceneOrigin());
      store.set(key, value);
      if (key === 'accessory' || key === 'accessoryColor') outfitRevision[0]++;
      if (key === 'neckAccessory' || key === 'neckColor') outfitRevision[1]++;
      if (key === 'focusMinutes') syncPomodoroIdleDuration();
      if (key === 'top') pet.setTopmost(value);
      if (key === 'autoEdgeSnap' && !value) pet.exitEdgePeek();
      if (key === 'size' || key === 'scale' || viewportChanged) pet.place(store.prefs.position ? 'restore' : 'dock');
      if (key === 'passThroughOpacity') {
        pet.passPreviewUntil = Date.now() + 1800;
        pet.pollMouse();
      } else if (key === 'clickThrough' || key === 'petOpacity') {
        pet.passPreviewUntil = 0;
        pet.pollMouse();
      }
      sendPrefs();
    },
    openMenu() { activateGame('keyboard'); updateMenu(); menuWin?.showNear(); },
    scene(mode) {
      const scene=scenes.get(mode);
      if(!scene)throw Error('未知场景');
      if(!scene.tank) {
        activateGame('keyboard');
        for(const pending of scenes.values()) {
          if(pending!==scene&&!pending.tank&&pending.win&&!pending.ready)pending.leave(false);
        }
      }
      menuWin?.hide();
      scene.open();
    },
    dock(side) {
      store.set('dock', side);
      store.set('position', null);
      pet.place('dock');
      sendPrefs();
    },
    center() {
      pet.place('center');
      store.set('position', pet.sceneOrigin());
      pet.show();
    },
    reset() {
      store.set('position', null);
      pet.place('primary');
      pet.show();
    },
    toggle() {
      if (activeScene?.win) { activeScene.leave(false); pet.hide(); }
      else if (pet.win.isVisible()) pet.hide();
      else pet.show();
    },
    async toggleInput() {
      if (!inputReady() || store.prefs.standbyMode) return;
      activateGame('keyboard');
      if (hook.active) return stopInput();
      if (actions.confirming) return;
      actions.confirming = true;
      try {
        const { response } = await dialog.showMessageBox({
          type: 'question', title: '跨应用输入联动', message: '开启本次跨应用输入联动？',
          detail: '毛桃只用键鼠方向与类别播放动画，不读取或保存输入文字。隐藏宠物、锁屏或退出时自动暂停。' +
            (process.platform === 'darwin' ? '\n首次使用需在 macOS 的“隐私与安全性 → 输入监控”中授权。' : ''),
          buttons: ['暂停', '开启联动'], defaultId: 0, cancelId: 0, noLink: true
        });
        if (response === 1 && (activeScene?.ready || pet.win.isVisible()) && !quitting && !store.prefs.standbyMode) {
          try {
            hook.start();
            pet.globalInput = true;
            pet.send('pet:action', 'input-on');
          } catch {
            dialog.showErrorBox('联动暂不可用', inputFailureDetail() + ' 应用内互动仍可使用。');
          }
        }
      } finally {
        actions.confirming = false;
        updateMenu();
      }
    },
    perform(action) {
      if (action === 'spin' && activeScene?.ready) {
        activeScene.send('pet:action', action);
        menuWin?.hide();
        return;
      }
      activateGame('keyboard'); pet.show(); pet.send('pet:action', action);
    },
    typing() {
      activateGame('keyboard');
      pet.show();
      if (typing && !typing.isDestroyed()) return typing.focus();
      typing = new BrowserWindow({ width: 380, height: 178, resizable: false,
        maximizable: false, minimizable: false, autoHideMenuBar: true,
        title: '毛桃 · 中英文试打', webPreferences: webOptions() });
      typing.removeMenu();
      restrictContents(typing);
      typing.loadURL(TRY_URL);
    },
    quit() { app.quit(); }
  };
  function fromWindow(event, win, expected) {
    return win && !win.isDestroyed() && event.sender === win.webContents
      && event.senderFrame === win.webContents.mainFrame && event.senderFrame?.url === expected;
  }
  app.on('second-instance', () => {
    if (!pet) return;
    activateGame('keyboard');
    pet.place('restore');
    pet.show();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => {
    quitting = true;
    deactivateGame('keyboard');
    clearPomodoroTimer();
    try { globalShortcut.unregisterAll(); } catch {}
    for(const scene of scenes.values())scene.leave(false,true);
    wardrobeWin?.destroy();
    menuWin?.destroy();
    pet?.destroy();
    hook?.stop();
    store?.flush();
    tray?.destroy();
  });
  app.whenReady().then(async () => {
    if (typeof protocol.handle === 'function') {
      protocol.handle('maotao', serveLocal);
    } else {
      protocol.registerFileProtocol('maotao', (request, callback) => {
        const filePath = resolveLocalPath(request.url);
        if (!filePath) return callback({ error: -6 });
        callback({ path: filePath });
      });
    }
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
      (_request, callback) => callback({ cancel: true }));
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    store = new SettingsStore(app.getPath('userData'));
    // One heartbeat per awake second. Don't credit suspended time on resume.
    const heartbeat=setInterval(()=>store.tick(pomodoro.phase==='focus' && !pomodoro.paused),1000);
    app.once('will-quit',()=>clearInterval(heartbeat));
    if (store.prefs.launchAtStartup) {
      try {
        configureAutostart(true, { app });
      } catch (error) {
        console.warn('开机自启动恢复失败', error?.code || error?.message || 'unknown');
        store.set('launchAtStartup', false);
      }
    }
    pet = new PetWindow(store, visible => {
      if (!visible) { deactivateGame('keyboard'); stopInput(); }
      else { activateGame('keyboard'); updateMenu(); }
    }, actions.quit);
    pet.win.on('focus', () => activateGame('keyboard'));
    tray = setupTray(actions);
    for(const [mode,title,page] of SCENES){
      const url=ORIGIN+'/src/renderer/'+page;
      const SceneWindow=mode==='ride'?RideWindow:FishingWindow;
      scenes.set(mode,new SceneWindow(mode,title,url,pet,getMenuState,updateMenu,adoptScene));
    }
    let studioPreviewWin = new StudioPreviewWindow(STUDIO_PREVIEW_URL);
    menuWin = new MenuWindow(MENU_URL, getMenuState, () => {
      studioPreviewWin?.hide();
      if (wardrobeTrial) {
        wardrobeTrial = null;
        if (pet && !quitting) sendPrefs();
      }
    });
    tray.on('right-click', () => { updateMenu(); tray.popUpContextMenu(menu); });
    if(store.tankLayout?.pinned===true)scenes.get('desk-tank').open();
    const cannon=require('./paw-cannon').createCannon(require('electron'),pet,()=>Boolean(hook?.active));
    try {
      const { InputHook } = require('./input-hook');
      hook = new InputHook(
        kind => !isActiveGame('keyboard') || (kind === 'mouse' ? !pet.ignored : pet.win.isFocused()) || Boolean(typing?.isFocused()),
        input => {
          if (store.prefs.standbyMode) return;
          const before = store.wardrobe.fish;
          store.count(input.kind === 'mouse' ? 'clicks' : 'keys');
          if (store.wardrobe.fish !== before) {menuWin?.pushState();refreshWardrobe();}
          if (activeScene?.ready) {
            if (store.wardrobe.fish !== before) activeScene.pushState();
            if (input.kind !== 'mouse') activeScene.send('fishing:activity');
          } else {
            if (input.kind === 'mouse' && input.side === 'left') cannon.pointShot();
            pet.send('pet:input', input);
          }
        },
        () => Boolean(store?.prefs?.privacyMode)
      );
    } catch {
      // Native input is optional and the desktop interactions keep working.
    }
    ipcMain.handle('pet:wide-stage', (event,wide) =>
      fromWindow(event, pet.win, PET_URL) && typeof wide==='boolean' ? pet.setWideStage(wide) : null);
    pet.win.on('hide',cannon.cancel);
    ipcMain.handle('pet:cannon',(event,op,token,id)=>
      fromWindow(event,pet.win,PET_URL)?cannon.act(op,token,id):null);
    ipcMain.handle('pet:hunt', (event,op,token,x,y) =>
      fromWindow(event, pet.win, PET_URL) ? pet.hunt(op,token,x,y) : null);
    ipcMain.handle('pet:snow-windows', event =>
      fromWindow(event, pet.win, PET_URL) ? pet.snowWindows() : []);
    ipcMain.handle('pet:snow-ball', (event, ball) =>
      fromWindow(event, pet.win, PET_URL) ? pet.snowBall(ball) : null);
    ipcMain.handle('pet:snow-screen', (event, enabled) =>
      fromWindow(event, pet.win, PET_URL) ? pet.snowScreen(enabled === true) : null);
    ipcMain.handle('pet:preferences', event =>
      fromWindow(event, pet.win, PET_URL) ? effectivePetPrefs() : null);
    ipcMain.on('pet:claim-input-owner', event => {
      if (fromWindow(event, pet?.win, PET_URL)) activateGame('keyboard');
    });
    const sceneFor = event => {
      for(const scene of scenes.values())if(fromWindow(event,scene.win,scene.url))return scene;
    };
    const onIsland = event => !!sceneFor(event);
    const inWardrobe=event=>fromWindow(event,wardrobeWin,WARDROBE_URL);
    ipcMain.on('wardrobe:open',(event,target)=>{
      if(!onIsland(event) && !fromWindow(event,menuWin?.win,MENU_URL))return;
      if(typeof target!=='string'||!['desk','mug','sets','presets','rod','desk:neon'].includes(target)
          && !(target.startsWith('sets:')&&require('../renderer/wardrobe-sets.json').some(item=>target==='sets:'+item.id))
          && !(/^(desk|rod|mug):/.test(target)&&Object.hasOwn(WARDROBE_PRICES,target)))target=null;
      menuWin.hide();
      if(target==='desk:neon' && activeScene?.win)activeScene.leave();
      if(!wardrobeWin||wardrobeWin.isDestroyed()) {
        const win=wardrobeWin=new BrowserWindow({
          width:964,height:704,minWidth:640,minHeight:434,show:false,autoHideMenuBar:true,
          title:'毛桃 · 小鱼干衣柜',backgroundColor:'#fffdf6',webPreferences:webOptions()
        });
        win.removeMenu();
        restrictContents(win);
        win.on('closed',()=>{
          if(wardrobeWin===win)wardrobeWin=null;
          if(!quitting&&wardrobeTrial){wardrobeTrial=null;sendPrefs();}
        });
        win.loadURL(WARDROBE_URL);
      }
      const win=wardrobeWin;
      const show=()=>{
        if(win.isDestroyed())return;
        if(win.isMinimized())win.restore();
        win.show();win.focus();
        if(target)win.webContents.send('wardrobe:target',target);
        refreshWardrobe();
      };
      if(win.webContents.isLoading())win.webContents.once('did-finish-load',show);
      else show();
    });
    ipcMain.on('fishing:open',event=>{
      if(!fromWindow(event,menuWin?.win,MENU_URL)&&!inWardrobe(event)&&!sceneFor(event)?.tank)return;
      if(inWardrobe(event))wardrobeWin.minimize();
      actions.scene('fishing');
    });
    ipcMain.handle('cursor:site',event=>{
      if(!fromWindow(event,menuWin?.win,MENU_URL))throw Error('请从毛桃菜单打开小牧场');
      return require('electron').shell.openExternal('https://zkbrtdmvfp54-glitch.github.io/MaoTao-Cursor/');
    });
    ipcMain.handle('skills:plaza',event=>{
      if(!fromWindow(event,menuWin?.win,MENU_URL))throw Error('请从技能栏打开技能广场');
      return require('electron').shell.openExternal('https://maotao-desk.top/skills.html');
    });
    ipcMain.handle('scene:open',(event,mode)=>{
      const bubbles=mode==='bubbles'&&(fromWindow(event,pet.win,PET_URL)||inWardrobe(event));
      if(!bubbles&&!fromWindow(event,menuWin?.win,MENU_URL)&&!onIsland(event))throw Error('无效的场景入口');
      if(bubbles)cannon.cancel();
      actions.scene(mode);
    });
    ipcMain.handle('bubbles:round',(event,result,shots)=>{
      const scene=sceneFor(event);
      if(scene?.mode!=='bubbles'||!scene.ready||scene!==activeScene)throw Error('请在泡泡消窗口结算');
      const status=store.bubbleRound(result,shots);
      if(status.award)updateMenu();
      return status;
    });
    ipcMain.handle('kitchen:order',(event,order)=>{
      const mode=sceneFor(event)?.mode;
      if(mode!=='coffee'&&mode!=='wok')throw Error('请在小炒或咖啡窗口操作');
      const status=store.kitchenOrder(mode,order);
      if(order)updateMenu();
      return status;
    });
    const riderFor=event=>{
      const scene=sceneFor(event);
      if(scene?.mode!=='ride')throw Error('请在骑行窗口操作');
      return scene;
    };
    ipcMain.handle('ride:layout',(event,racing)=>riderFor(event).layout(racing));
    ipcMain.handle('ride:cruise',(event,bytes,held)=>riderFor(event).cruise(bytes,held));
    ipcMain.handle('fishing:mask',(event,bytes)=>sceneFor(event)?.setMask(bytes));
    ipcMain.handle('fishing:resize',(event,percent)=>{
      const scene=sceneFor(event);
      if(!scene)throw Error('无效的场景窗口');
      return scene.resize(percent);
    });
    ipcMain.handle('fishing:trade',(event,id,amount)=>{
      if(sceneFor(event)?.mode!=='fishing')throw Error('only the fishing window can trade');
      const result=store.fishingTrade(id,amount);
      updateMenu();
      return result;
    });
    ipcMain.on('fishing:hold',(event,held)=>{const scene=sceneFor(event);if(scene)scene.held=!!held;});
    ipcMain.on('fishing:drag',event=>sceneFor(event)?.startDrag());
    ipcMain.on('fishing:stop',event=>sceneFor(event)?.release());
    ipcMain.on('fishing:close',event=>sceneFor(event)?.leave());
    ipcMain.on('pet:menu',event=>{if(onIsland(event))actions.openMenu();});
    ipcMain.handle('menu:state', event =>
      fromWindow(event, menuWin?.win, MENU_URL) || onIsland(event) || inWardrobe(event) ? getMenuState() : null);
    ipcMain.handle('menu:autostart', (event, enabled) => {
      if (!fromWindow(event, menuWin?.win, MENU_URL) || typeof enabled !== 'boolean') return false;
      const changed = actions.setAutostart(enabled);
      menuWin?.pushState();
      return changed;
    });
    ipcMain.handle('menu:export-custom-cat', async (event, jsonStr) => {
      if (!fromWindow(event, menuWin?.win, MENU_URL) || typeof jsonStr !== 'string' || jsonStr.length > 65536) return { ok: false };
      const { canceled, filePath } = await dialog.showSaveDialog(menuWin.win, {
        title: '导出我的小猫配置',
        defaultPath: `${store.prefs.customCat?.name || 'maotao-custom-cat'}.json`,
        filters: [{ name: 'MaoTao Cat Config', extensions: ['json'] }]
      });
      if (canceled || !filePath) return { ok: false, canceled: true };
      await fs.writeFile(filePath, jsonStr, 'utf8');
      return { ok: true, filePath };
    });
    ipcMain.handle('menu:import-custom-cat', async event => {
      if (!fromWindow(event, menuWin?.win, MENU_URL)) return { ok: false };
      const { canceled, filePaths } = await dialog.showOpenDialog(menuWin.win, {
        title: '导入小猫配置文件',
        properties: ['openFile'],
        filters: [{ name: 'MaoTao Cat Config', extensions: ['json'] }]
      });
      if (canceled || !filePaths?.[0]) return { ok: false, canceled: true };
      const raw = await fs.readFile(filePaths[0], 'utf8');
      if (raw.length > 65536) return { ok: false };
      return { ok: true, raw };
    });
    ipcMain.handle('menu:capture-snapshot', async event => {
      if (!fromWindow(event, menuWin?.win, MENU_URL) || !pet?.win || pet.win.isDestroyed()) return { ok: false };
      const img = await pet.win.webContents.capturePage();
      const { canceled, filePath } = await dialog.showSaveDialog(menuWin.win, {
        title: '保存小猫快照 PNG',
        defaultPath: `maotao-${localDate()}.png`,
        filters: [{ name: 'PNG Image', extensions: ['png'] }]
      });
      if (canceled || !filePath) return { ok: false, canceled: true };
      await fs.writeFile(filePath, img.toPNG());
      return { ok: true, filePath };
    });
    ipcMain.on('notes:open', event => {
      if (!fromWindow(event, pet?.win, PET_URL) && !fromWindow(event, menuWin?.win, MENU_URL)) return;
      menuWin?.hide();
      if (notes && !notes.isDestroyed()) {
        if (notes.isMinimized()) notes.restore();
        notes.show();
        notes.focus();
        return;
      }
      notes = new BrowserWindow({
        width: 340, height: 440, minWidth: 300, minHeight: 360,
        title: '毛桃便签', autoHideMenuBar: true, alwaysOnTop: true, webPreferences: webOptions()
      });
      notes.removeMenu();
      restrictContents(notes);
      notes.loadURL(NOTES_URL);
    });
    ipcMain.on('menu:close', event => {
      if (fromWindow(event, menuWin?.win, MENU_URL)) {
        studioPreviewWin?.hide();
        menuWin.hide();
      }
    });
    ipcMain.on('studio:preview-open', (event, payload) => {
      if (!fromWindow(event, menuWin?.win, MENU_URL)) return;
      const bounds = menuWin?.win && !menuWin.win.isDestroyed() ? menuWin.win.getBounds() : null;
      studioPreviewWin?.showBeside(bounds, payload);
    });
    ipcMain.on('studio:preview-close', event => {
      if (fromWindow(event, menuWin?.win, MENU_URL)) studioPreviewWin?.hide();
    });
    ipcMain.on('studio:preview-update', (event, payload) => {
      if (fromWindow(event, menuWin?.win, MENU_URL)) studioPreviewWin?.pushUpdate(payload);
    });
    ipcMain.on('studio:preview-paint', (event, msg) => {
      if (fromWindow(event, menuWin?.win, MENU_URL) && msg?.slot) studioPreviewWin?.pushPaint(msg.slot, msg.dataUrl || '');
    });
    ipcMain.on('studio:preview-hide-fur', (event, hidden) => {
      if (fromWindow(event, menuWin?.win, MENU_URL)) studioPreviewWin?.setHideFur(hidden);
    });
    ipcMain.on('menu:drag-start', event => {
      if (fromWindow(event, menuWin?.win, MENU_URL)) menuWin.startDrag();
    });
    ipcMain.on('menu:drag-end', event => {
      if (fromWindow(event, menuWin?.win, MENU_URL)) menuWin.endDrag();
    });
    ipcMain.handle('wardrobe:look',(event,action,id,name,expected)=>{
      if(!inWardrobe(event)) throw Error('请从衣柜操作');
      store.wardrobeLook(action,id,name,expected);
      if(action==='wear'||action==='collect'){
        wardrobeTrial=null;outfitRevision[0]++;outfitRevision[1]++;
      }
      sendPrefs();menuWin.pushState();
      return getMenuState();
    });
    ipcMain.handle('menu:check-in', (event,date,level) => {
      if(!fromWindow(event,menuWin?.win,MENU_URL)) throw Error('仅限今日复盘');
      if(store.checkIn(date,level)) {
        menuWin.pushState();
        refreshWardrobe();
        activeScene?.pushState();
      }
      return getMenuState();
    });
    ipcMain.on('menu:command', (event, cmd) => {
      if (!cmd || (!fromWindow(event,menuWin?.win,MENU_URL) &&
          !(onIsland(event) && cmd.type==='quit') &&
          !(inWardrobe(event) && ['set','wardrobePreview','wardrobeSelect'].includes(cmd.type))))return;
      switch (cmd.type) {
        case 'set': actions.set(cmd.key, cmd.value); break;
        case 'dock': actions.dock(cmd.value); break;
        case 'center': actions.center(); break;
        case 'reset': actions.reset(); break;
        case 'toggle': actions.toggle(); break;
        case 'toggleInput': actions.toggleInput(); break;
        case 'perform': actions.perform(cmd.value); break;
        case 'focusStart': startFocusSession(); break;
        case 'focusPause': pauseFocusSession(); break;
        case 'focusSkip': skipFocusSession(); break;
        case 'focusReset': resetFocusSession(); break;
        case 'wardrobePreview': {
          const val = cmd.value;
          if (!val || val === 'cancel') {
            if (wardrobeTrial) {
              wardrobeTrial = null;
              sendPrefs();
            }
          } else {
            const itemKey = typeof val === 'string' ? val : val.itemKey;
            const colorId = typeof val === 'object' && typeof val.colorId === 'string' ? val.colorId : 'auto';
            if (itemKey && Object.hasOwn(WARDROBE_PRICES, itemKey)) {
              wardrobeTrial = { itemKey, colorId };
              sendPrefs();
            }
          }
          break;
        }
        case 'wardrobeSelect': {
          const itemKey = typeof cmd.value === 'string' ? cmd.value : cmd.key;
          if (itemKey) {
            const res = itemKey==='desk:neon'?store.equipChromatic(cmd.value):store.unlockOrEquip(itemKey);
            if (res.ok) {
              wardrobeTrial = null;
              const [slot] = itemKey.split(':');
              if (slot === 'head') outfitRevision[0]++;
              if (slot === 'neck') outfitRevision[1]++;
              if (typeof cmd.colorId === 'string') {
                if (slot === 'head') store.set('accessoryColor', cmd.colorId);
                else if (slot === 'neck') store.set('neckColor', cmd.colorId);
              }
              sendPrefs();
            }
          }
          break;
        }
        case 'typing': actions.typing(); break;
        case 'quit': actions.quit(); break;
      }
      menuWin.pushState();
    });
    const petEvents = {
      'pet:mask': mask => pet.setMask(mask),
      'pet:drag-start': point => pet.startDrag(point),
      'pet:edge-peek-drag-start': () => pet.startDragFromEdgePeek(),
      'pet:edge-peek-press': held => pet.setEdgePeekPress(Boolean(held)),
      'pet:hold': held => { pet.captureUntil = held ? Date.now() + 45000 : 0; },
      'pet:drag-end': span => pet.endDrag(span),
      'pet:edge-peek-exit': () => pet.exitEdgePeek(),
      'pet:menu': () => { updateMenu(); menuWin.toggleNear(); },
      'pet:focus-complete': () => {
        if (store.prefs.focusMode) {
          store.set('focusMode', false);
          sendPrefs();
        }
      },
      'pet:count': kind => {
        const before = store.wardrobe.fish;
        store.count(kind);
        if (store.wardrobe.fish !== before) {menuWin?.pushState();refreshWardrobe();}
      }
    };
    for (const [channel, callback] of Object.entries(petEvents)) {
      ipcMain.on(channel, (event, value) => {
        if (fromWindow(event, pet.win, PET_URL)) callback(value);
      });
    }
    ipcMain.on('try:key', (event, input) => {
      if (!fromWindow(event, typing, TRY_URL) || typeof input?.code !== 'string' ||
          input.code.length > 32 || typeof input.key !== 'string' || input.key.length > 12) return;
      activateGame('keyboard');
      if (store.prefs.standbyMode) return;
      pet.send('pet:input', { kind: 'local', code: input.code, key: input.key });
      const before = store.wardrobe.fish;
      store.count('keys');
      if (store.wardrobe.fish !== before) {menuWin?.pushState();refreshWardrobe();}
    });
    for (const event of ['lock-screen', 'suspend', 'shutdown', 'user-did-resign-active']) {
      powerMonitor.on(event, stopInput);
    }
    if (inputReady() && !store.prefs.standbyMode && !hook.active) {
      try {
        hook.start();
        pet.globalInput = true;
      } catch {
        // Gracefully keep local desktop interactions working if OS permission is missing.
      }
    }
    try {
      globalShortcut.register('CommandOrControl+Alt+K', () => {
        if (!store || quitting || !pet) return;
        actions.toggle();
      });
      globalShortcut.register('Alt+Shift+P', () => {
        if (!store || quitting) return;
        actions.set('privacyMode', !store.prefs.privacyMode);
      });
      globalShortcut.register('Alt+Shift+L', () => {
        if (!store || quitting) return;
        actions.set('clickThrough', !store.prefs.clickThrough);
      });
    } catch {
      // Global shortcuts are best-effort if already claimed by another app.
    }
    updateMenu();
  }).catch(error => {
    console.error(error);
    dialog.showErrorBox('毛桃启动失败', '无法启动桌面窗口。');
    app.quit();
  });
}
