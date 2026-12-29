// Home and the inline workshop share the desktop rig. Keep page layout,
// lights and DOM effects out of the generated 7paws and DIY sources.
(() => {
  const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Keys which aren't drawn on the small keyboard still land on a paw.
  const extraLabels = {
    ArrowLeft:'←', ArrowRight:'→', ArrowDown:'↓', ArrowUp:'↑', Delete:'Del', Insert:'Ins',
    Home:'Hm', End:'End', PageUp:'PU', PageDown:'PD', NumLock:'Num',
    NumpadAdd:'+', NumpadSubtract:'-', NumpadMultiply:'*', NumpadDivide:'/',
    NumpadEnter:'↵', NumpadDecimal:'.'
  };

  window.createWebCat = (host, options) => {
    const { fullBleed, keyBubbles } = options;
    let { onFirstFrame } = options;
    let snowTick, paused = false, focus = false;
    function painted(t) {
      if (onFirstFrame && !renderer.getContext().isContextLost()) {
        onFirstFrame();
        onFirstFrame = null;
      }
      snowTick?.(t);
      keyBubbles?.tick(t, host.clientWidth, host.clientHeight);
    }
    // The desktop factory passes layout and camera to the design constructor
    // synchronously. Capture only this stage, leaving other scene factories alone.
    const makeDesign = window.makeMaoDesign;
    let api, context;
    window.makeMaoDesign = ctx => { context = ctx; return makeDesign(ctx); };
    try {
      api = window.createCat(host, { ...options, onFramePainted: painted });
    } finally {
      window.makeMaoDesign = makeDesign;
    }
    if (!api) return null;
    const { renderer, layout, unit, coats, T, S, camera, head } = context;
    const { scene } = api.getCatContext();
    // Replace only the default fill lights. Keep the desktop output encoding
    // and all material shaders, including the seat, forehead and leg joins.
    scene.remove(...scene.children.filter(child => child.isLight));
    const lights = window.createMaoStudioLights(T, renderer, scene, {
      effects: fullBleed, solo: options.previewOnly
    });
    const point = new T.Vector3();
    const look = new T.Vector3(0, 1.12, .45);
    const view = { x:0, y:0, tx:0, ty:0 };
    const blush = new WeakMap();
    let lastBoard, lastDir, width, height, stageZoom = 1;

    function frameHome(dt) {
      const board = layout();
      const dir = host.dataset.leftMouse === 'true' ? -1 : 1;
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height || board !== lastBoard || dir !== lastDir) {
        width = w; height = h; lastBoard = board; lastDir = dir;
        const compact = w < 750, wide = board.totalUnits > 15;
        const fit = compact ? Math.min(.755, 1.72*w/h) : Math.min(1.13, .76*w/h);
        const shift = wide ? -dir * (compact ? .117 : .046) * w : 0;
        stageZoom = fit * (wide ? .72 : 1);
        camera.zoom = stageZoom;
        camera.fov = w < h ? 38 : 31;
        camera.setViewOffset(w, h, (compact ? 0 : -w*.212) + shift, compact ? -h*.159 : -h*.015, w, h);
        const tree = board.charms.xmas;
        if (tree) tree.position.x = dir * Math.abs(board.keys.get('Escape')?.ox ?? (board.totalUnits*.5-.6)*unit);
      }
      const ease = k => reduced.matches ? 1 : 1-Math.exp(-dt*k);
      // During a handover leave space for two long-haired cats, including
      // both tails on narrow phones. Keep the normal single-cat framing.
      const paired = api.isHandoverActive() && S.crossing?.stance > 0;
      const pairZoom = w < 750 ? Math.min(stageZoom, 1.17*w/h) : stageZoom*.8;
      const target = paired ? pairZoom : stageZoom;
      if (camera.zoom !== target) {
        camera.zoom += (target-camera.zoom) * (Math.abs(target-camera.zoom) < .0005 ? 1 : ease(6));
        camera.updateProjectionMatrix();
      }
      view.x += (view.tx-view.x) * ease(7);
      view.y += (view.ty-view.y) * ease(7);
      camera.position.set(Math.sin(S.spin)*10.2 + view.x, 5 + view.y, Math.cos(S.spin)*9.75 + look.z);
      camera.lookAt(look);
    }

    // Share the rig's frame and pause path. The kitchen hook would suppress
    // the regular desktop cat's stretching, washing and yawning.
    const before = api.design.before;
    let lastFrame = 0;
    api.design.before = t => {
      const dt = clamp((t-lastFrame)/1000, 0, .085);
      lastFrame = t;
      lights.update(t, reduced.matches ? 1 : 1-Math.exp(-4*dt), focus, reduced.matches);
      if (fullBleed) frameHome(dt);
      before(t);
    };
    const { setPreviewPaused, setFocusMode, petHappy, destroy } = api;
    return Object.assign(api, {
      setWebLighting(night) { lights.setNight(night); api.notifyActivity(); },
      setWebSnow(enabled, tick) {
        lights.setSnow(enabled);
        snowTick = enabled ? tick : null;
        if (!enabled) S.snowShakeUntil = 0;
        api.setIdleFpsThrottle(!enabled && options.idleFpsThrottle !== false);
        api.notifyActivity();
      },
      setStageParallax(x, y) {
        view.tx = reduced.matches ? 0 : clamp(x, -1.25, 1.25);
        view.ty = reduced.matches ? 0 : clamp(y, -.82, .82);
      },
      setWebBlush(value) {
        for (const coat of coats) {
          if (!blush.has(coat)) blush.set(coat, coat.blushStrength);
          coat.blushStrength = Number.isFinite(value) ? clamp(value, 0, 1) : blush.get(coat);
        }
      },
      showStrikeBubble(code) {
        if (!keyBubbles || paused || document.hidden || !S.down.has(code)) return;
        const board = layout(), k = board.keys.get(code);
        const label = code === 'Space' ? 'SPACE' : k?.label || extraLabels[code] || (/^Numpad\d$/.test(code) && code.at(-1));
        const w = host.clientWidth, h = host.clientHeight;
        if (!label || !w || !h) return;
        const base = board.base.position;
        point.set(base.x, .2, base.z).project(camera);
        const cx = (1+point.x)*w/2, cy = (1-point.y)*h/2;
        point.set(base.x + unit*board.totalUnits/2, .2, base.z).project(camera);
        const boardWidth = Math.abs((1+point.x)*w - 2*cx);
        point.set(k?.x ?? S.keyAim.x, .2, k?.z ?? S.keyAim.z).project(camera);
        keyBubbles.press(label, (1+point.x)*w/2, (1-point.y)*h/2, cx, cy, boardWidth, w, h);
      },
      petHappy(duration, x) {
        if (Number.isFinite(x)) api.setPointerNdc(x, S.pointer?.y ?? 0);
        lights.spark(head.getWorldPosition(point));
        petHappy(duration);
      },
      setFocusMode(value) { focus = Boolean(value); setFocusMode(value); },
      setPreviewPaused(value) {
        paused = Boolean(value);
        if (paused) keyBubbles?.clear();
        setPreviewPaused(value);
      },
      destroy() { lights.dispose(); destroy(); }
    });
  };
})();
