// This product has its own ZIP. Never send its click through the cat
// application's platform picker, release discovery, or update handlers.
(() => {
  'use strict';
  const root = document.getElementById('pasture');
  if (!root) return;
  const link = root.querySelector('#pasture-open');
  const dialog = root.querySelector('#pasture-download');
  const portrait = root.querySelector('#pasture-lamb');
  const stage = portrait.closest('.lp-stage');
  const canvas = portrait.querySelector('canvas');
  const poster = portrait.querySelector('img');
  const swatches = root.querySelector('.lp-swatches');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const url = new URL('lamb-032.mjs', document.currentScript.src);
  const trialUrl = new URL('pointer-032.mjs', document.currentScript.src);
  let trial, circles, fallStarted = -Infinity;
  let live = false, loaded = false, model, ctx;
  const deck = root.querySelector('.lp-console');
  const tray = root.querySelector('.lp-tray');
  const clothes = root.querySelector('#lp-items');
  const moves = root.querySelector('#lp-actions');
  const outfit = root.querySelector('#lp-dress');
  const play = root.querySelector('#lp-play');
  const current = root.querySelector('.lp-current');
  const voice = root.querySelector('#lp-voice');
  const status = root.querySelector('.lp-assist');
  voice.volume = .52;
  let frame = 0, last = 0, target = -.18, yaw = target, gaze = 0, look = 0;
  let item = 0, models, action = 'idle', start = 0, reducedEnd = 0;
  let selected = 0, rotorStart = 0;
  if (typeof dialog.showModal === 'function') {
    link.setAttribute('aria-haspopup','dialog');
    link.setAttribute('aria-controls',dialog.id);
    link.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      trial?.exit();
      stop();
      if (!dialog.open) dialog.showModal();
    });
    dialog.addEventListener('click',event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close',() => {
      link.focus({preventScroll:true});
      drawSoon();
    });
  }
  // Outside the explicit trial, only the portrait reacts to movement.
  // The static pose is exported from the identical model. Load the renderer
  // below the fold and stop completely at rest or behind the download sheet.
  function drawSoon() {
    if (trial?.active) return trial.refresh();
    if (live && model && !document.hidden && !frame && !dialog.open) frame = requestAnimationFrame(draw);
  }
  function stop() {
    clearTimeout(reducedEnd);
    voice.pause();
    action = 'idle';
    fallStarted = -Infinity;
    const active = moves.querySelector('[aria-pressed="true"]');
    if (active) active.setAttribute('aria-pressed','false');
    play.classList.remove('is-playing');
  }
  function gesture(id,speak) {
    if (!model) return;
    stop();
    start = performance.now();
    action = id;
    trial?.play();
    if (speak) {
      try {
        voice.currentTime = 0;
        voice.play().catch(() => {status.textContent = '声音未能播放，正在展示咩叫动作';});
      } catch {}
    }
    moves.querySelector('[data-lp-action="'+id+'"]').setAttribute('aria-pressed','true');
    play.classList.add('is-playing');
    status.textContent = model.life.actions[id][2];
    if (motion.matches) reducedEnd = setTimeout(() => {stop();drawSoon();},1500);
    drawSoon();
  }
  // Reduced-motion mode displays one expressive pose, including the
  // props of the requested action. The sheep's default stance then returns.
  // All accessories share one body scale, origin and jump height. The
  // display frame, including the poster, reserves space for the tallest item.
  const keyPose = {graze:1.42,chase:1.22,stretch:1.51,fluff:.79,nap:2.39,cuddle:.57,jump:.49,baa:.41};
  function readAction(now) {
    if (action === 'idle') return null;
    let age = Math.max(0,(now-start)/1000);
    if (action === 'baa' && !voice.paused && !voice.ended && age < 2.5) age = voice.currentTime;
    if (motion.matches) age = keyPose[action];
    if (age >= model.life.actions[action][1]) {stop();return null;}
    return {id:action,age};
  }
  function draw(now) {
    frame = 0;
    if (!live || document.hidden || dialog.open || trial?.active) return;
    const dt = Math.min(90,now-last);
    const wardrobe = models[item];
    const rotor = wardrobe.id === 'rotor' && !motion.matches;
    if (rotor && action === 'idle' && target === yaw && dt < 42) return drawSoon();
    last = now;
    const damping = motion.matches ? 1 : 1 - Math.exp(-dt/80);
    yaw += (target-yaw)*damping;
    look += (gaze-look)*damping;
    const turning = Math.abs(yaw-target)+Math.abs(gaze-look) > .009;
    if (!turning) {yaw=target;look=gaze;}
    const age = readAction(now)?.age || 0;
    const fallAge = (now-fallStarted)/1000;
    const tumbling = fallAge < model.tumble.duration && !motion.matches;
    const active = action !== 'idle' || tumbling;
    const moving = !motion.matches && (active || turning || rotor);
    const size = moving ? 508 : 820;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    ctx.setTransform(size/400,0,0,size/400,0,0);
    ctx.clearRect(0,0,400,400);
    const clock = .47 + (active ? age : 0);
    const pose = model.life.state(action,active ? age : 0,clock,[0,look],motion.matches);
    if (rotor) pose.m.rotor = (now-rotorStart)*.004;
    if (action === 'jump') {
      pose.hop *= .54;
      pose.dy = -pose.hop;
    }
    const shade = Math.max(.62,1-pose.hop*3.7-(tumbling ? model.tumble.pose(fallAge).lift : 0)).toFixed(2);
    if (stage.style.getPropertyValue('--lp-shadow-size') !== shade) stage.style.setProperty('--lp-shadow-size',shade);
    pose.yaw += yaw;
    if (tumbling) {
      // The large view has no hot spot. Keep the upturned hooves and the
      // apple/coffee decorations clear of the top edge and control strip.
      const y = 224 + model.tumble.pose(fallAge).lift * 169;
      model.tumble.render(ctx,200,y,280,fallAge,wardrobe.id,[4,4,396,396],{rim:false});
    } else {
      model.life.render(ctx,200,224,280,pose,wardrobe.id,[4,4,396,396],{live:moving ? 1 : 0});
    }
    canvas.hidden = false;
    poster.hidden = true;
    portrait.dataset.item = wardrobe.id;
    portrait.dataset.motion = tumbling ? 'dizzy' : action;
    if (moving) drawSoon();
  }
  function syncClothes() {
    const piece = models[item];
    const lion = piece.id === 'shishi';
    swatches.hidden = !lion;
    current.hidden = lion;
    const wearing = lion ? model.wardrobe.recipes[selected].name + piece.name : piece.name;
    root.querySelector('#lp-item-name').textContent = piece.name;
    portrait.setAttribute('aria-label','点小羊打招呼，当前试戴'+wearing);
    status.textContent = '当前试戴'+wearing;
    for (const button of clothes.querySelectorAll('button'))
      button.setAttribute('aria-pressed',String(button.dataset.lpItem === piece.id));
    const small = clothes.querySelector('[data-lp-item="shishi"] canvas');
    if (small && small.dataset.tone !== String(selected)) {
      const ctx = small.getContext('2d');
      ctx.clearRect(0,0,small.width,small.height);
      model.wardrobe.icon(ctx,'shishi',small.width,small.height);
      small.dataset.tone = String(selected);
    }
  }
  function wear(index) {
    item = (index+models.length)%models.length;
    rotorStart = performance.now();
    syncClothes();
    trial?.present();
    relax();
  }
  function buildAccessories() {
    if (clothes.childElementCount) return;
    for (const [index,piece] of models.entries()) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.title = piece.name;
      tile.dataset.lpItem = piece.id;
      if (piece.id === 'none') {
        tile.innerHTML = '<svg class="lp-off" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16"/><path d="M13 35l22-22"/></svg>';
      } else {
        const thumb = document.createElement('canvas');
        thumb.width = thumb.height = 96;
        thumb.setAttribute('aria-hidden','true');
        tile.append(thumb);
        if (piece.id !== 'shishi') model.wardrobe.icon(thumb.getContext('2d'),piece.id,96,96);
      }
      const label = document.createElement('span');
      label.textContent = piece.name;
      tile.append(label);
      tile.addEventListener('click',() => wear(index));
      clothes.append(tile);
    }
    syncClothes();
  }
  function buildActions() {
    for (const id of model.life.ids) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.dataset.lpAction = id;
      tile.setAttribute('aria-pressed','false');
      tile.innerHTML = model.life.icon(id);
      const text = document.createElement('span');
      text.textContent = model.life.actions[id][0];
      tile.append(text);
      if (id === 'baa') {
        tile.title = '咩一声，播放羊叫';
        tile.setAttribute('aria-label',tile.title);
        tile.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="lp-volume" viewBox="0 0 20 20"><path d="M3 8h3l4-4v12l-4-4H3ZM13 7q3 3 0 6M15 4q6 6 0 12"/></svg>');
      }
      tile.addEventListener('click',() => gesture(id,id === 'baa'));
      moves.append(tile);
    }
  }
  function panel(tab) {
    const opening = tray.hidden;
    if (tab === 'items') buildAccessories();
    tray.hidden = !tab;
    clothes.hidden = tab !== 'items';
    moves.hidden = tab !== 'actions';
    outfit.setAttribute('aria-expanded',String(!clothes.hidden));
    play.setAttribute('aria-expanded',String(!moves.hidden));
    if (!tab) return;
    const list = tab === 'items' ? clothes : moves;
    if (!motion.matches) list.animate([{opacity:.1,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:205,easing:'ease-out'});
    requestAnimationFrame(() => {
      if (tray.hidden || !opening) return;
      const edge = tray.getBoundingClientRect().bottom + 16;
      const room = stage.getBoundingClientRect().top - 78;
      const lift = Math.min(edge-innerHeight,Math.max(0,room));
      if (lift > 0) window.scrollBy({top:lift,behavior:motion.matches?'instant':'smooth'});
    });
  }
  async function load() {
    if (loaded) return;
    loaded = true;
    try {
      const next = await import(url.href);
      ctx = canvas.getContext('2d',{willReadFrequently:true});
      if (!ctx) return;
      model = next;
      circles = new model.tumble.Tracker();
      portrait.title = motion.matches ? '点小羊打招呼' : '点小羊打招呼，快速画圈它会转晕';
      portrait.disabled = false;
      models = [...model.wardrobe.items,{id:'none',name:'无配饰'}];
      buildActions();
      deck.hidden = false;
      syncClothes();
      // A missing trial module must never disable the portrait or the ZIP.
      import(trialUrl.href).then(({createTrial}) => {
        trial = createTrial({
          root,model,motion,status,readAction,piece:()=>models[item].id,
          onDizzy:stop,onCall:()=>gesture('baa',true),
          onChange(enabled) {
            suspend();
            target = yaw = -.18; gaze = look = 0;
            if (!enabled) drawSoon();
          }
        });
      }).catch(() => {});
    } catch {
      // The poster and direct download remain usable offline or without modules.
      loaded = false;
    }
  }
  portrait.addEventListener('pointermove',event => {
    if (event.pointerType === 'touch' || motion.matches || !model) return;
    if (event.buttons) circles.reset();
    else if (circles.move(event.clientX,event.clientY,event.timeStamp/1000)) {
      stop();
      fallStarted = performance.now();
      status.textContent = '小羊转晕了，四脚朝天！';
    }
    const bounds = portrait.getBoundingClientRect();
    target = ((event.clientX-bounds.left)/bounds.width-.5)*1.5;
    gaze = ((event.clientY-bounds.top)/bounds.height-.5)*1.24;
    drawSoon();
  });
  function relax() { circles?.reset(); target = -.18; gaze = 0; drawSoon(); }
  portrait.addEventListener('pointerleave',relax);
  portrait.addEventListener('pointercancel',relax);
  portrait.addEventListener('click',() => gesture('baa',false));
  outfit.addEventListener('click',() => panel(clothes.hidden?'items':''));
  play.addEventListener('click',() => panel(moves.hidden?'actions':''));
  root.querySelector('#lp-previous').addEventListener('click',() => wear(item-1));
  root.querySelector('#lp-next').addEventListener('click',() => wear(item+1));
  root.addEventListener('keydown',event => {
    if (event.key === 'Escape' && !dialog.open && !tray.hidden) {
      event.preventDefault();
      event.stopPropagation();
      const previous = clothes.hidden ? play : outfit;
      panel('');
      previous.focus({preventScroll:true});
    }
  });
  for (const button of swatches.querySelectorAll('button')) {
    button.addEventListener('click',() => {
      if (!model) return;
      selected = Number(button.dataset.dye);
      model.wardrobe.recolor(selected);
      for (const node of swatches.querySelectorAll('button'))
        node.setAttribute('aria-pressed',String(node === button));
      syncClothes();
      trial?.present();
      relax();
    });
  }
  function suspend() {
    circles?.reset();
    cancelAnimationFrame(frame);
    frame = 0;
    stop();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      live = entry.isIntersecting;
      if (live) { load(); if (poster.hidden) drawSoon(); }
      else if (!trial?.active) suspend();
    }).observe(stage);
  } else { live = true; load(); }
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) suspend();
    else if (poster.hidden) drawSoon();
  });
})();
