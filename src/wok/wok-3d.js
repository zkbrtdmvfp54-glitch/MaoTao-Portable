// 3D CatsWok stage. It attaches to the shared 2.0.8 7paws cat model and keeps
// the desktop window transparent; only the cookware, ingredients and cat render.
window.attachCatsWok3D = function attachCatsWok3D(catApi, callbacks = {}) {
  const ctx = catApi?.getWokContext?.();
  if (!ctx) return null;
  const { THREE, scene, camera, cat, head, S, wokTargets, wake } = ctx;
  const CANNON = window.CANNON;
  if (!CANNON?.World) throw new Error('本地刚体物理引擎未载入');

  camera.position.set(0, 1.42, 4.85);
  camera.lookAt(0, 0.74, 0.48);
  cat.position.set(0, 0.08, -0.18);

  const kitchen = new THREE.Group();
  kitchen.position.set(0, 0, 0.94);
  scene.add(kitchen);

  const mat = (color, options = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 0.68, metalness: 0.02, ...options
  });
  const outline = color => new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const fillLight = new THREE.PointLight(0xffd5a0, 0.38, 4);
  fillLight.position.set(0.1, 0.9, 0.85);
  kitchen.add(fillLight);
  const edgeLight = new THREE.DirectionalLight(0xe7f1ec, 0.35);
  edgeLight.position.set(-2, 2.8, -1);
  kitchen.add(edgeLight);

  // A warm, slightly beveled counter replaces the flat empty area below the cat.
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.12, 1.62), mat('#bd9163'));
  counter.position.set(0, -0.02, 0.48);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.31, 0.035, 1.58), mat('#edc993', { roughness: 0.82 }));
  counterTop.position.set(0, 0.058, 0.48);
  kitchen.add(counter, counterTop);
  for (let i = 0; i < 11; i++) {
    const grain = new THREE.Mesh(new THREE.BoxGeometry(0.19 + (i % 3) * 0.07, 0.003, 0.008), mat(i % 2 ? '#d8b47e' : '#e6c18b'));
    grain.position.set(-1.35 + (i * 0.257) % 2.7, 0.079, 0.1 + (i % 4) * 0.24);
    kitchen.add(grain);
  }

  // Wok and burner retain their familiar silhouette, with more convincing materials.
  const stove = new THREE.Group();
  stove.position.set(0, 0.03, 0.12);
  kitchen.add(stove);
  const iron = mat('#24282a', { roughness: 0.35, metalness: 0.56 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 12, 32), iron);
  ring.rotation.x = Math.PI * 0.5;
  stove.add(ring);
  const grateMat = mat('#171a1b', { roughness: 0.55, metalness: 0.38 });
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.22), grateMat);
    spoke.position.set(Math.cos(a) * 0.49, 0, Math.sin(a) * 0.49);
    spoke.rotation.y = -a;
    stove.add(spoke);
  }
  const flames = [];
  const flameGeo = new THREE.ConeGeometry(0.056, 0.19, 9);
  const flameMats = ['#ff671d', '#ff9c31', '#ffd76c'];
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI * 2 / 11;
    const flame = new THREE.Mesh(flameGeo, mat(flameMats[i % flameMats.length], { emissive: '#692300', emissiveIntensity: 0.22 }));
    flame.position.set(Math.cos(a) * 0.28, 0.08, Math.sin(a) * 0.28);
    flame.userData.phase = i * 0.63;
    stove.add(flame);
    flames.push(flame);
  }

  const wokGroup = new THREE.Group();
  wokGroup.position.set(0, 0.33, 0.13);
  kitchen.add(wokGroup);
  const wokProfile = [
    new THREE.Vector2(0, -0.25), new THREE.Vector2(0.24, -0.23),
    new THREE.Vector2(0.46, -0.17), new THREE.Vector2(0.62, -0.07),
    new THREE.Vector2(0.71, 0.04), new THREE.Vector2(0.74, 0.06),
    new THREE.Vector2(0.69, 0.05), new THREE.Vector2(0.58, -0.05),
    new THREE.Vector2(0.42, -0.14), new THREE.Vector2(0.2, -0.2),
    new THREE.Vector2(0, -0.22)
  ];
  const wokGeo = new THREE.LatheGeometry(wokProfile, 40);
  const wokSurfaceMat = mat('#343a3c', { roughness: 0.32, metalness: 0.6, side: THREE.DoubleSide });
  const wokOuter = new THREE.Mesh(wokGeo, wokSurfaceMat);
  wokOuter.scale.set(1.04, 1, 0.94);
  const wokOut = new THREE.Mesh(wokGeo, outline('#101315'));
  wokOut.scale.set(1.07, 1.04, 0.97);
  const wokPool = new THREE.Mesh(new THREE.CircleGeometry(0.48, 32), mat('#454b4b', { roughness: 0.31, metalness: 0.37 }));
  wokPool.rotation.x = -Math.PI * 0.5;
  wokPool.position.y = -0.155;
  wokGroup.add(wokOuter, wokOut, wokPool);

  const handle = new THREE.Group();
  handle.position.set(-0.71, 0.04, 0.05);
  handle.rotation.z = -0.24;
  const handleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.058, 0.15, 14), mat('#8d999b', { metalness: 0.55 }));
  handleCollar.rotation.z = Math.PI * 0.5;
  const handleWood = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.44, 16), mat('#a97942', { roughness: 0.83 }));
  handleWood.rotation.z = Math.PI * 0.5;
  handleWood.position.x = -0.25;
  const handleOutline = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.082, 0.46, 14), outline('#1b1713'));
  handleOutline.rotation.z = Math.PI * 0.5;
  handleOutline.position.x = -0.25;
  const handleCap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), mat('#c39255'));
  handleCap.position.x = -0.47;
  handle.add(handleCollar, handleWood, handleOutline, handleCap);
  wokGroup.add(handle);
  const handleAnchor = new THREE.Object3D();
  handleAnchor.position.set(-0.3, 0.06, 0);
  handle.add(handleAnchor);

  // Chinese wok spatula: broad steel shovel head, raised neck, and a grippable wood handle.
  const spatulaGroup = new THREE.Group();
  spatulaGroup.position.set(0.21, 0.52, 0.28);
  kitchen.add(spatulaGroup);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.15, -0.11);
  bladeShape.lineTo(0.15, -0.11);
  bladeShape.lineTo(0.095, 0.11);
  bladeShape.quadraticCurveTo(0, 0.15, -0.095, 0.11);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3 });
  bladeGeo.center();
  const spatBlade = new THREE.Mesh(bladeGeo, mat('#d7dfdf', { roughness: 0.3, metalness: 0.62 }));
  spatBlade.position.set(-0.3, -0.22, 0.02);
  spatBlade.rotation.set(Math.PI * 0.5, 0.04, 0.06);
  const bladeLine = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.012), mat('#f5f7f4', { metalness: 0.7 }));
  bladeLine.position.set(-0.3, -0.205, 0.014);
  const spatNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.28, 12), mat('#9ea8a8', { metalness: 0.62 }));
  spatNeck.rotation.z = Math.PI * 0.5;
  spatNeck.position.set(-0.12, -0.1, 0.02);
  const spatWood = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.44, 16), mat('#a87943', { roughness: 0.8 }));
  spatWood.rotation.z = Math.PI * 0.5;
  spatWood.position.set(0.22, 0.01, 0.02);
  const spatWoodOut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.46, 14), outline('#211910'));
  spatWoodOut.rotation.copy(spatWood.rotation);
  spatWoodOut.position.copy(spatWood.position);
  spatulaGroup.add(spatBlade, bladeLine, spatNeck, spatWood, spatWoodOut);
  const spatulaAnchor = new THREE.Object3D();
  spatulaAnchor.position.set(0.39, 0.01, 0.02);
  spatulaGroup.add(spatulaAnchor);

  // Cannon-es runs in the wok's local coordinate space. The bottom and raised rim
  // are static colliders; each visible food piece owns a corresponding dynamic body.
  const physics = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  physics.allowSleep = true;
  physics.solver.iterations = 10;
  const panMaterial = new CANNON.Material('iron-wok');
  const foodMaterial = new CANNON.Material('food');
  physics.addContactMaterial(new CANNON.ContactMaterial(panMaterial, foodMaterial, {
    friction: 0.48, restitution: 0.12
  }));
  const panFloor = new CANNON.Body({ mass: 0, material: panMaterial });
  panFloor.addShape(new CANNON.Box(new CANNON.Vec3(0.46, 0.035, 0.42)));
  panFloor.position.set(0, -0.19, 0);
  physics.addBody(panFloor);
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI * 2 / 22;
    const wall = new CANNON.Body({ mass: 0, material: panMaterial });
    wall.addShape(new CANNON.Box(new CANNON.Vec3(0.09, 0.12, 0.035)));
    wall.position.set(Math.cos(a) * 0.59, -0.06, Math.sin(a) * 0.54);
    wall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -a);
    physics.addBody(wall);
  }

  const foodGroup = new THREE.Group();
  wokGroup.add(foodGroup);
  const riceGeo = new THREE.SphereGeometry(0.035, 10, 8);
  riceGeo.scale(1.55, 0.78, 0.86);
  const noodleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 0, -0.02), new THREE.Vector3(-0.025, 0.02, 0.035),
    new THREE.Vector3(0.035, -0.01, -0.025), new THREE.Vector3(0.08, 0.018, 0.015)
  ]);
  const noodleGeo = new THREE.TubeGeometry(noodleCurve, 14, 0.014, 7, false);
  const ringGeo = new THREE.TorusGeometry(0.03, 0.012, 8, 14);
  const roundGeo = new THREE.SphereGeometry(0.045, 12, 9);
  const sliceGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.019, 16);
  const cubeGeo = new THREE.BoxGeometry(0.07, 0.055, 0.06);
  const shrimpGeo = new THREE.TorusGeometry(0.037, 0.016, 8, 14, Math.PI * 1.5);
  const foodRecords = [];
  let cookLevel = 0;
  let currentBatch = null;

  function foodColor(item) {
    const id = item?.id || '';
    if (id === 'rice') return '#f7eed9';
    if (id === 'instant_noodle' || id === 'rice_noodle' || id === 'hefen' || id === 'huibing') return '#efc46e';
    if (id === 'egg') return '#ffd04e';
    if (id === 'greens' || id === 'scallion_garlic') return '#55a84e';
    if (id === 'dark_soy' || id === 'oyster_sauce') return '#62402d';
    if (id === 'chili_oil' || id === 'tomato') return '#d94c35';
    return item?.color || '#bf7558';
  }
  function foodGeometry(item, index) {
    const id = item?.id || '';
    if (id === 'rice') return riceGeo;
    if (id.indexOf('noodle') >= 0 || id === 'hefen' || id === 'huibing') return noodleGeo;
    if (id === 'scallion_garlic') return ringGeo;
    if (id === 'egg') return index % 2 ? roundGeo : sliceGeo;
    if (id === 'greens' || id === 'sprout') return roundGeo;
    if (id === 'tomato' || id === 'sausage' || id === 'ham' || id === 'pork' || id === 'beef') return sliceGeo;
    if (id === 'shrimp') return shrimpGeo;
    if (id === 'rice_cake' || id === 'tofu') return cubeGeo;
    return roundGeo;
  }
  function foodScale(item) {
    const id = item?.id || '';
    if (id === 'rice') return [0.9, 0.9, 0.9];
    if (id === 'rice_cake' || id === 'tofu') return [0.76, 0.72, 0.82];
    if (id === 'shrimp') return [1.25, 1.1, 1.1];
    if (id.indexOf('noodle') >= 0 || id === 'hefen' || id === 'huibing') return [1.05, 1.05, 1.05];
    return [1, 0.78, 1];
  }
  function makeFoodPiece(item, index, parent, size = 1) {
    const material = mat(foodColor(item), { roughness: 0.43, metalness: 0 });
    const mesh = new THREE.Mesh(foodGeometry(item, index), material);
    const scale = foodScale(item);
    mesh.scale.set(scale[0] * size, scale[1] * size, scale[2] * size);
    mesh.rotation.set(Math.random() * 2.4, Math.random() * 6.28, Math.random() * 2.4);
    parent.add(mesh);
    return mesh;
  }
  function createTrayModel(item, parent, color, count) {
    const model = new THREE.Group();
    parent.add(model);
    for (let i = 0; i < count; i++) {
      const mesh = makeFoodPiece(item || { color }, i, model, item?.id === 'rice' ? 0.45 : 0.68);
      mesh.position.set(((i % 3) - 1) * 0.062 + (Math.random() - 0.5) * 0.025, 0.02 + (i % 2) * 0.013, (Math.floor(i / 3) - 0.45) * 0.065);
    }
    return model;
  }

  const trayGroups = [];
  const trayItems = new Map();
  function makeTray(entry, slot, groupName) {
    const item = entry?.item || null;
    const tg = new THREE.Group();
    const xSlots = groupName === 'ingredients' ? [-1.34, -1.04] : [1.04, 1.34];
    const row = Math.floor(slot / 2);
    const col = slot % 2;
    const jitter = ((slot * 17) % 5 - 2) * 0.018;
    tg.position.set(xSlots[col] + jitter, 0.13 + (row % 2) * 0.025, 0.03 + row * 0.29 + col * 0.055);
    tg.rotation.y = groupName === 'ingredients' ? 0.16 : -0.19;
    const enabled = entry?.enabled !== false;
    const baseColor = enabled && item ? foodColor(item) : '#8b8881';
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.23), mat(enabled ? '#dec8a6' : '#a9a49a', { roughness: 0.78 }));
    const trayIn = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.012, 0.20), mat(enabled ? '#f6e6c9' : '#c4bfb5'));
    trayIn.position.y = 0.023;
    const wallMat = mat(enabled ? '#8a6848' : '#89847b');
    const rims = [
      new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.037, 0.014), wallMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.037, 0.014), wallMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.037, 0.22), wallMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.037, 0.22), wallMat)
    ];
    rims[0].position.set(0, 0.028, -0.11);
    rims[1].position.set(0, 0.028, 0.11);
    rims[2].position.set(-0.14, 0.028, 0);
    rims[3].position.set(0.14, 0.028, 0);
    tg.add(trayBase, trayIn, ...rims);
    const food = createTrayModel(item, tg, baseColor, item ? (item.id === 'rice' ? 8 : 4) : 0);
    food.position.y = 0.04;
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.035), mat(enabled ? '#fff8e9' : '#c9c5bc'));
    tag.position.set(0, 0.052, 0.137);
    tg.add(tag);
    tg.userData = { item, enabled, pop: 0, food };
    kitchen.add(tg);
    trayGroups.push(tg);
    if (item) trayItems.set(item.id, tg);
  }
  function clearTrays() {
    for (const tray of trayGroups) kitchen.remove(tray);
    trayGroups.length = 0;
    trayItems.clear();
  }
  function setTrays(data = {}) {
    clearTrays();
    (data.ingredients || []).slice(0, 8).forEach((entry, i) => makeTray(entry, i, 'ingredients'));
    (data.seasonings || []).slice(0, 6).forEach((entry, i) => makeTray(entry, i, 'seasonings'));
  }

  const steamPuffs = [];
  const steamGeo = new THREE.SphereGeometry(0.055, 10, 8);
  function spawnSteam(count = 3) {
    for (let i = 0; i < count; i++) {
      const puffMat = new THREE.MeshBasicMaterial({ color: '#fff5e5', transparent: true, opacity: 0.42, depthWrite: false });
      const puff = new THREE.Mesh(steamGeo, puffMat);
      puff.position.set((Math.random() - 0.5) * 0.46, 0.44, 0.1 + (Math.random() - 0.5) * 0.32);
      puff.userData = { age: 0, life: 0.65 + Math.random() * 0.45, drift: (Math.random() - 0.5) * 0.14 };
      kitchen.add(puff);
      steamPuffs.push(puff);
    }
  }

  // Serving dish is assembled from this batch, never from a fixed decorative pile.
  const servingGroup = new THREE.Group();
  servingGroup.position.set(0, 0.1, 1.02);
  servingGroup.visible = false;
  kitchen.add(servingGroup);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.31, 0.055, 32), mat('#f3efe4', { roughness: 0.29 }));
  plate.position.y = 0.02;
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 32), mat('#9d7750'));
  plateRim.rotation.x = Math.PI * 0.5;
  plateRim.position.y = 0.055;
  servingGroup.add(plate, plateRim);
  const regionThemes = [
    { plate: '#f3efe4', rim: '#477a9b' }, { plate: '#332d29', rim: '#d45c3f' },
    { plate: '#f5e4c7', rim: '#8c5641' }, { plate: '#c9ded3', rim: '#5b9a79' },
    { plate: '#e9d8bc', rim: '#a35b3f' }
  ];
  function setRegionTheme(index) {
    const theme = regionThemes[(Number(index) || 0) % regionThemes.length];
    plate.material.color.set(theme.plate);
    plateRim.material.color.set(theme.rim);
  }
  let serveAge = -1;

  const grabItems = [];
  function spawnGrab(item, side) {
    if (!item || !trayItems.has(item.id)) return;
    const tray = trayItems.get(item.id);
    const sideKey = side === 'left' ? 'L' : 'R';
    if (grabItems.filter(g => g.side === sideKey).length >= 2) return;
    const carry = createTrayModel(item, kitchen, foodColor(item), 3);
    const trayPos = tray.position;
    carry.position.set(trayPos.x, trayPos.y + 0.1, trayPos.z);
    carry.visible = false;
    const cookingDrop = new THREE.Vector3(0, 0.54, 0.13);
    const source = new THREE.Vector3(trayPos.x, trayPos.y + 0.1, trayPos.z);
    grabItems.push({ item, tray, side: sideKey, carry, source, target: cookingDrop, t: 0, duration: 0.48, picked: false, dropped: false });
  }

  const state = {
    panX: 0, panZ: 0, panTargetX: 0, panTargetZ: 0,
    wokLift: 0, wokLiftVel: 0, wokTilt: 0, wokTiltVel: 0,
    flameBoost: 0, stirStart: -1, stirSide: 'L', stirPhase: 0,
    tossUntil: 0, lastTossAt: 0, lastKeySide: false, gazeUntil: 0, nodBoost: 0
  };
  function triggerToss(heavy = false) {
    const now = performance.now();
    if (now - state.lastTossAt < 105) return;
    state.lastTossAt = now;
    wake(now);
    state.wokLiftVel = heavy ? 4.4 : 3.55;
    state.wokTiltVel = heavy ? -7.2 : -5.1;
    state.flameBoost = heavy ? 1 : 0.78;
    state.tossUntil = now + 620;
    state.stirStart = now;
    spawnSteam(heavy ? 7 : 4);
    for (const record of foodRecords) {
      const body = record.body;
      const vy = heavy ? 4.55 : 3.7;
      body.applyImpulse(new CANNON.Vec3((Math.random() - 0.5) * body.mass * 1.8, body.mass * vy, body.mass * (0.12 + Math.random() * 0.36)), body.position);
      body.angularVelocity.set((Math.random() - 0.5) * 13, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 13);
      body.wakeUp();
    }
    callbacks.onToss?.(heavy);
  }
  function triggerKey(item, fromLeft) {
    if (typeof item === 'boolean' || item == null) {
      fromLeft = item;
      item = null;
    }
    const now = performance.now();
    wake(now);
    state.lastKeySide = !state.lastKeySide;
    const left = typeof fromLeft === 'boolean' ? fromLeft : state.lastKeySide;
    state.stirSide = left ? 'L' : 'R';
    state.stirStart = now;
    state.flameBoost = Math.min(1, state.flameBoost + 0.25);
    state.gazeUntil = now + 380;
    const chosen = item || currentBatch?.staple;
    if (chosen) spawnGrab(chosen, left ? 'left' : 'right');
    if (cookLevel > 0.94) state.wokLiftVel = Math.max(state.wokLiftVel, 1.2);
  }
  function setPointer(nx, ny) {
    state.panTargetX = Math.max(-0.2, Math.min(0.2, nx * 0.17));
    state.panTargetZ = Math.max(-0.1, Math.min(0.1, -ny * 0.1));
    if (catApi.setPointerNdc) catApi.setPointerNdc(nx, ny);
  }
  function setBatch(batch) { currentBatch = batch || null; }
  function setCookLevel(value) { cookLevel = Math.max(0, Math.min(1, Number(value) || 0)); }
  function setWok(id) {
    const cream = id === 'cream_wok';
    wokSurfaceMat.color.set(cream ? '#b9a88e' : '#343a3c');
    wokSurfaceMat.metalness = cream ? 0.12 : 0.6;
    wokSurfaceMat.roughness = cream ? 0.47 : 0.32;
    wokPool.material.color.set(cream ? '#d8c7ad' : '#454b4b');
    handleWood.material.color.set(cream ? '#bd9869' : '#a97942');
  }
  function setSpatula(id) {
    const woodenBlade = id === 'wood_spatula';
    spatBlade.material.color.set(woodenBlade ? '#bd9767' : '#d7dfdf');
    spatBlade.material.metalness = woodenBlade ? 0.04 : 0.62;
    spatWood.material.color.set(woodenBlade ? '#80512e' : '#a87943');
  }
  function setSteam(enabled) { if (enabled) spawnSteam(5); }
  function stir(item, side) { triggerKey(item, side === 'left'); return trayItems.get(item?.id)?.position || null; }

  function addPhysicsFood(item, x, y, z, count) {
    for (let i = 0; i < count; i++) {
      if (foodRecords.length > 92) {
        const old = foodRecords.shift();
        physics.removeBody(old.body);
        foodGroup.remove(old.mesh);
        old.mesh.material.dispose();
      }
      const mesh = makeFoodPiece(item, i, foodGroup, 0.74 + Math.random() * 0.34);
      mesh.position.set(x + (Math.random() - 0.5) * 0.24, y + Math.random() * 0.1, z + (Math.random() - 0.5) * 0.20);
      const radius = item?.id === 'rice' ? 0.027 : 0.043;
      const body = new CANNON.Body({
        mass: item?.id === 'rice' ? 0.018 : 0.042,
        material: foodMaterial,
        linearDamping: 0.13,
        angularDamping: 0.2,
        allowSleep: true,
        sleepSpeedLimit: 0.1,
        sleepTimeLimit: 0.45
      });
      body.addShape(new CANNON.Sphere(radius));
      body.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
      body.velocity.set((Math.random() - 0.5) * 0.16, -0.15 - Math.random() * 0.18, (Math.random() - 0.5) * 0.12);
      body.angularVelocity.set(Math.random() * 4, Math.random() * 4, Math.random() * 4);
      physics.addBody(body);
      foodRecords.push({ mesh, body, baseColor: new THREE.Color(foodColor(item)), cookedColor: new THREE.Color('#9b633c') });
    }
  }
  function toss(count) { triggerToss(Number(count) >= 3); }
  function clearFood() {
    for (const record of foodRecords.splice(0)) {
      physics.removeBody(record.body);
      foodGroup.remove(record.mesh);
      record.mesh.material.dispose();
    }
  }
  function makeServedMeal(recipe, batch) {
    for (const child of [...servingGroup.children]) {
      if (child !== plate && child !== plateRim) {
        servingGroup.remove(child);
        child.traverse?.(node => { if (node.material?.dispose) node.material.dispose(); });
      }
    }
    const items = [batch?.staple, ...(batch?.ingredients || []), ...(batch?.seasonings || [])].filter(Boolean);
    const dishBase = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(recipe?.plateColor || '#e9c477'));
    dishBase.scale.set(1.1, 0.62, 0.92);
    dishBase.position.y = 0.095;
    servingGroup.add(dishBase);
    let index = 0;
    for (const item of items) {
      for (let j = 0; j < (item.id === 'rice' ? 5 : 2); j++) {
        const theta = index * 2.399;
        const radius = 0.07 + (index % 3) * 0.055;
        const piece = makeFoodPiece(item, j, servingGroup, 0.7);
        piece.position.set(Math.cos(theta) * radius, 0.16 + (index % 4) * 0.012, Math.sin(theta) * radius * 0.75);
        index++;
      }
    }
  }
  function serve(recipe, batch) {
    clearFood();
    makeServedMeal(recipe, batch);
    servingGroup.visible = true;
    serveAge = 0;
    spawnSteam(7);
  }
  function reset() {
    clearFood();
    currentBatch = null;
    cookLevel = 0;
    servingGroup.visible = false;
    serveAge = -1;
    servingGroup.scale.set(1, 1, 1);
  }
  function setHat(id) {
    const map = { none: 'none', chef: 'chefhat', fish: 'saltedfish', headphones: 'headphones', pumpkin: 'egg' };
    catApi?.setOptions?.({ accessory: map[id] || id || 'chefhat' });
  }
  function setStowed(stowed) {
    kitchen.visible = !stowed;
  }

  const tempWorld = new THREE.Vector3();
  const tempCat = new THREE.Vector3();
  catApi.setWokBridge((t, dt) => {
    const d = Math.min(0.045, dt || 0.016);
    state.panX += (state.panTargetX - state.panX) * Math.min(1, d * 10);
    state.panZ += (state.panTargetZ - state.panZ) * Math.min(1, d * 10);
    state.wokLiftVel += (-state.wokLift * 98 - state.wokLiftVel * 13) * d;
    state.wokLift += state.wokLiftVel * d;
    state.wokTiltVel += (-state.wokTilt * 112 - state.wokTiltVel * 12) * d;
    state.wokTilt += state.wokTiltVel * d;
    wokGroup.position.set(state.panX, 0.33 + Math.max(-0.035, state.wokLift), 0.13 + state.panZ);
    wokGroup.rotation.set(state.wokTilt * 0.32, 0, -state.wokTilt * 0.12 - state.panX * 0.12);

    const stirU = state.stirStart < 0 ? 1 : Math.min(1, (t - state.stirStart) / 440);
    const stirPulse = state.stirStart >= 0 && stirU < 1 ? Math.sin(stirU * Math.PI) : 0;
    const tossPulse = t < state.tossUntil ? Math.sin((state.tossUntil - t) / 620 * Math.PI) : 0;
    spatulaGroup.position.set(0.21 + state.panX + stirPulse * (state.stirSide === 'L' ? -0.11 : 0.08), 0.52 + stirPulse * 0.11 + tossPulse * 0.06, 0.28 + state.panZ + stirPulse * 0.08);
    spatulaGroup.rotation.set(0, stirPulse * 0.16, stirPulse * (state.stirSide === 'L' ? -0.22 : 0.16) - tossPulse * 0.1);
    if (stirU >= 1 && state.stirStart >= 0) state.stirStart = -1;

    state.flameBoost = Math.max(0, state.flameBoost - d * 0.8);
    for (const flame of flames) {
      const scale = 0.65 + state.flameBoost * 1.1 + Math.sin(t * 0.018 + flame.userData.phase) * (0.07 + state.flameBoost * 0.1);
      flame.scale.set(0.82 + state.flameBoost * 0.26, scale, 0.82 + state.flameBoost * 0.26);
      flame.material.emissiveIntensity = 0.18 + state.flameBoost * 0.55 + cookLevel * 0.15;
    }

    physics.step(1 / 60, d, 4);
    for (const record of foodRecords) {
      record.mesh.position.set(record.body.position.x, record.body.position.y, record.body.position.z);
      record.mesh.quaternion.set(record.body.quaternion.x, record.body.quaternion.y, record.body.quaternion.z, record.body.quaternion.w);
      record.mesh.material.color.copy(record.baseColor).lerp(record.cookedColor, cookLevel * 0.52);
    }
    for (const tray of trayGroups) {
      if (tray.userData.pop > 0) {
        tray.userData.pop = Math.max(0, tray.userData.pop - d * 5);
        const scale = 1 + tray.userData.pop * 0.15;
        tray.scale.set(scale, scale, scale);
      }
    }

    const activePaws = { L: null, R: null };
    for (let i = grabItems.length - 1; i >= 0; i--) {
      const g = grabItems[i];
      g.t += d / g.duration;
      const u = Math.min(1, g.t);
      const handMix = Math.min(1, u / 0.45);
      const returnMix = Math.max(0, (u - 0.48) / 0.52);
      const eased = handMix * handMix * (3 - 2 * handMix);
      const back = returnMix * returnMix * (3 - 2 * returnMix);
      const hx = g.source.x + (g.target.x - g.source.x) * eased;
      const hy = g.source.y + (g.target.y - g.source.y) * eased + Math.sin(u * Math.PI) * 0.15;
      const hz = g.source.z + (g.target.z - g.source.z) * eased;
      const handX = g.target.x + (g.source.x - g.target.x) * back;
      const handY = g.target.y + (g.source.y - g.target.y) * back + Math.sin(returnMix * Math.PI) * 0.1;
      const handZ = g.target.z + (g.source.z - g.target.z) * back;
      if (u >= 0.18 && !g.picked) {
        g.picked = true;
        g.tray.userData.pop = 0.65;
        g.carry.visible = true;
      }
      if (u < 0.48) {
        g.carry.position.set(hx, hy, hz);
      } else if (u < 0.82) {
        g.carry.position.set(handX, handY, handZ);
      } else if (!g.dropped) {
        g.dropped = true;
        kitchen.updateMatrixWorld(true);
        const worldPos = kitchen.localToWorld(new THREE.Vector3(g.target.x, g.target.y, g.target.z));
        wokGroup.worldToLocal(worldPos);
        const count = g.item.id === 'rice' ? 5 : (g.item.id.indexOf('noodle') >= 0 ? 3 : 2);
        addPhysicsFood(g.item, worldPos.x, Math.max(0.15, worldPos.y + 0.16), worldPos.z, count);
        g.carry.visible = false;
      }
      const px = u < 0.48 ? hx : handX;
      const py = u < 0.48 ? hy : handY;
      const pz = u < 0.48 ? hz : handZ;
      activePaws[g.side] = { x: px, y: py, z: pz };
      if (u >= 1) {
        kitchen.remove(g.carry);
        grabItems.splice(i, 1);
      }
    }

    for (let i = steamPuffs.length - 1; i >= 0; i--) {
      const puff = steamPuffs[i];
      puff.userData.age += d;
      const u = puff.userData.age / puff.userData.life;
      if (u >= 1) {
        kitchen.remove(puff);
        puff.material.dispose();
        steamPuffs.splice(i, 1);
      } else {
        puff.position.y += d * 0.48;
        puff.position.x += puff.userData.drift * d;
        puff.scale.setScalar(0.72 + u * 1.55);
        puff.material.opacity = 0.42 * (1 - u);
      }
    }
    if (serveAge >= 0) {
      serveAge += d;
      const pulse = serveAge < 0.55 ? Math.sin(serveAge * 24) * Math.exp(-serveAge * 5) * 0.14 : 0;
      servingGroup.scale.set(1 - pulse * 0.5, 1 + pulse, 1);
      if (serveAge > 1.5) { servingGroup.visible = false; serveAge = -1; }
    }

    scene.updateMatrixWorld(true);
    handleAnchor.getWorldPosition(tempWorld);
    cat.worldToLocal(tempCat.copy(tempWorld));
    if (!wokTargets.L) wokTargets.L = new THREE.Vector3();
    if (!activePaws.L) wokTargets.L.copy(tempCat);
    else {
      tempCat.set(activePaws.L.x, activePaws.L.y, activePaws.L.z);
      kitchen.localToWorld(tempCat);
      cat.worldToLocal(tempCat);
      wokTargets.L.copy(tempCat);
    }
    spatulaAnchor.getWorldPosition(tempWorld);
    cat.worldToLocal(tempCat.copy(tempWorld));
    if (!wokTargets.R) wokTargets.R = new THREE.Vector3();
    if (!activePaws.R) wokTargets.R.copy(tempCat);
    else {
      tempCat.set(activePaws.R.x, activePaws.R.y, activePaws.R.z);
      kitchen.localToWorld(tempCat);
      cat.worldToLocal(tempCat);
      wokTargets.R.copy(tempCat);
    }

    if (t < state.gazeUntil && grabItems.length) {
      S.gazeX += (Math.max(-0.8, Math.min(0.8, state.panX * 1.8)) - S.gazeX) * 0.2;
      S.gazeY += (-0.35 - S.gazeY) * 0.2;
    }
    state.nodBoost = Math.max(0, state.nodBoost - d * 0.8);
    if (head) head.position.y -= state.nodBoost * 0.15;
  });

  function clearTransient() {
    for (const g of grabItems.splice(0)) kitchen.remove(g.carry);
    for (const puff of steamPuffs.splice(0)) { kitchen.remove(puff); puff.material.dispose(); }
  }
  function destroy() {
    catApi.setWokBridge(null);
    clearTransient();
    clearFood();
    scene.remove(kitchen);
  }
  return {
    triggerToss, triggerKey, setPointer, setTrays, setBatch, setCookLevel, setRegionTheme,
    setWok, setSpatula, setSteam, setHat, setStowed, stir, toss, serve, reset,
    showServedBox() { serve({ name: '家常炒饭', plateColor: '#e9c477' }, currentBatch); },
    destroy
  };
};

window.createDesktopWokScene = function createDesktopWokScene(catApi) {
  const ctrl = window.attachCatsWok3D(catApi, {});
  if (!ctrl) return null;
  return {
    setTrays: ctrl.setTrays,
    setBatch: ctrl.setBatch,
    setCookLevel: ctrl.setCookLevel,
    setHat: ctrl.setHat,
    setStowed: ctrl.setStowed,
    setWok: ctrl.setWok,
    setSpatula: ctrl.setSpatula,
    stir: ctrl.stir,
    setSteam: ctrl.setSteam,
    toss: ctrl.toss,
    serve: ctrl.serve,
    reset: ctrl.reset,
    destroy: ctrl.destroy
  };
};
