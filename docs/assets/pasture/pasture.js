// This product has its own ZIP. Never send its click through the cat
// application's platform picker, release discovery, or update handlers.
(() => {
  'use strict';
  const root = document.getElementById('pasture');
  if (!root) return;
  const link = root.querySelector('#pasture-open');
  const dialog = root.querySelector('#pasture-download');
  const portrait = root.querySelector('#pasture-lamb');
  const canvas = portrait.querySelector('canvas');
  const poster = portrait.querySelector('img');
  const swatches = root.querySelector('.lp-swatches');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const url = new URL('lamb-030.mjs', document.currentScript.src);
  let live = false, loaded = false, model, ctx;
  let frame = 0, last = 0, action = -1, target = -.18, yaw = target, gaze = 0, look = 0;
  if (typeof dialog.showModal === 'function') {
    link.setAttribute('aria-haspopup','dialog');
    link.setAttribute('aria-controls',dialog.id);
    link.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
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
  // Only the portrait can see pointer movement, and only while on screen.
  // The static pose is exported from the identical model. Load the renderer
  // below the fold and stop completely at rest or behind the download sheet.
  function drawSoon() {
    if (live && model && !document.hidden && !frame && !dialog.open) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!live || document.hidden || dialog.open) return;
    const dt = Math.min(85,now - last);
    last = now;
    const damping = motion.matches ? 1 : 1 - Math.exp(-dt/80);
    yaw += (target - yaw)*damping;
    look += (gaze - look)*damping;
    const turning = Math.abs(yaw - target) + Math.abs(gaze - look) > .009;
    const age = action < 0 ? 2 : Math.min(2,(now - action)/1000);
    const bleat = age < 1.1;
    const moving = !motion.matches && (bleat || turning);
    const size = moving ? 496 : 820;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    ctx.setTransform(size/400,0,0,size/400,0,0);
    ctx.clearRect(0,0,400,400);
    const pose = model.life.state(bleat ? 'baa' : 'idle',motion.matches && bleat ? .41 : age,.47,[0,look],motion.matches);
    pose.yaw += yaw;
    model.life.render(ctx,200,224,280,pose,'shishi',[4,4,396,396],{live:moving ? 1 : 0});
    canvas.hidden = false;
    poster.hidden = true;
    if (moving) drawSoon();
  }
  async function load() {
    if (loaded) return;
    loaded = true;
    try {
      const next = await import(url.href);
      ctx = canvas.getContext('2d',{willReadFrequently:true});
      if (!ctx) return;
      model = next;
      portrait.disabled = false;
      swatches.hidden = false;
    } catch {
      // The poster and direct download remain usable offline or without modules.
      loaded = false;
    }
  }
  portrait.addEventListener('pointermove',event => {
    if (event.pointerType === 'touch' || motion.matches || !model) return;
    const bounds = portrait.getBoundingClientRect();
    target = ((event.clientX-bounds.left)/bounds.width-.5)*1.5;
    gaze = ((event.clientY-bounds.top)/bounds.height-.5)*1.24;
    drawSoon();
  });
  function relax() { target = -.18; gaze = 0; drawSoon(); }
  portrait.addEventListener('pointerleave',relax);
  portrait.addEventListener('pointercancel',relax);
  portrait.addEventListener('click',() => {
    action = performance.now();
    drawSoon();
    if (motion.matches) setTimeout(() => { if (performance.now() - action >= 1100) drawSoon(); },1150);
  });
  for (const button of swatches.querySelectorAll('button')) {
    button.addEventListener('click',() => {
      if (!model) return;
      model.wardrobe.recolor(Number(button.dataset.dye));
      for (const node of swatches.querySelectorAll('button')) {
        node.setAttribute('aria-pressed',String(node === button));
      }
      portrait.setAttribute('aria-label','和戴'+button.title+'舞狮头套的小羊打招呼');
      action = -1;
      relax();
    });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      live = entry.isIntersecting;
      if (live) { load(); if (poster.hidden) drawSoon(); }
      else { cancelAnimationFrame(frame); frame = 0; }
    }).observe(portrait);
  } else { live = true; load(); }
  document.addEventListener('visibilitychange',() => {
    if (!document.hidden && poster.hidden) drawSoon();
  });
})();
