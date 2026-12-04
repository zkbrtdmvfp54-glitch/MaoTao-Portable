// 3D CatsWok Stage Add-on — attaches directly into 7paws.js Three.js scene
// High-detail 3D cel-shaded wok, Chinese spatula, ceramic prep trays, and sizzling ingredients
window.attachCatsWok3D = function attachCatsWok3D(catApi, callbacks = {}) {
  const ctx = catApi?.getWokContext?.();
  if (!ctx) return null;
  const { THREE, scene, camera, cat, head, S, wokTargets, wake } = ctx;

  camera.position.set(0, 1.42, 4.85);
  camera.lookAt(0, 0.74, 0.48);
  cat.position.set(0, 0.08, -0.18);

  const kitchen = new THREE.Group();
  kitchen.position.set(0, 0, 0.94);
  scene.add(kitchen);

  const flat = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });
  const back = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });

  // Radial oiled-iron wok texture (warm glossy center -> charcoal rim)
  const wokTexCanvas = document.createElement('canvas');
  wokTexCanvas.width = wokTexCanvas.height = 128;
  const wctx = wokTexCanvas.getContext('2d');
  const wgrad = wctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  wgrad.addColorStop(0, '#5a6366');
  wgrad.addColorStop(0.52, '#3a4246');
  wgrad.addColorStop(1, '#23292c');
  wctx.fillStyle = wgrad;
  wctx.fillRect(0, 0, 128, 128);
  const wokTex = new THREE.CanvasTexture(wokTexCanvas);

  // 1. Stove Base & Gas Burner Flames
  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(0, 0.03, 0);
  kitchen.add(stoveGroup);

  const stoveRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.042, 12, 32), flat('#23282b'));
  stoveRing.rotation.x = Math.PI * 0.5;
  const stoveRingOut = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.056, 10, 32), back('#111416'));
  stoveRingOut.rotation.x = Math.PI * 0.5;
  stoveGroup.add(stoveRing, stoveRingOut);

  const grateMat = flat('#1a1e21');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.22), grateMat);
    prong.position.set(Math.cos(a) * 0.48, 0.03, Math.sin(a) * 0.48);
    prong.rotation.y = -a;
    stoveGroup.add(prong);
  }

  const flames = [];
  const flameColors = ['#ff5e14', '#ff9d26', '#ffe066', '#4da6ff'];
  const flameGeo = new THREE.ConeGeometry(0.072, 0.21, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const f = new THREE.Mesh(flameGeo, flat(flameColors[i % flameColors.length], { transparent: true, opacity: 0.88 }));
    f.position.set(Math.cos(a) * 0.28, 0.09, Math.sin(a) * 0.28);
    f.userData = { phase: i * 0.65 };
    stoveGroup.add(f);
    flames.push(f);
  }

  // 2. Refined 3D Chinese Iron Wok (LatheGeometry curved profile + lip + side ear + ergonomic handle)
  const wokGroup = new THREE.Group();
  wokGroup.position.set(0, 0.31, 0);
  kitchen.add(wokGroup);

  const wokProfile = [
    new THREE.Vector2(0.00, -0.25),
    new THREE.Vector2(0.24, -0.23),
    new THREE.Vector2(0.46, -0.17),
    new THREE.Vector2(0.62, -0.07),
    new THREE.Vector2(0.71, 0.04),
    new THREE.Vector2(0.74, 0.06),
    new THREE.Vector2(0.69, 0.05),
    new THREE.Vector2(0.58, -0.05),
    new THREE.Vector2(0.42, -0.14),
    new THREE.Vector2(0.20, -0.20),
    new THREE.Vector2(0.00, -0.22)
  ];
  const wokLatheGeo = new THREE.LatheGeometry(wokProfile, 36);
  const wokOuter = new THREE.Mesh(wokLatheGeo, new THREE.MeshBasicMaterial({ map: wokTex, side: THREE.DoubleSide }));
  wokOuter.scale.set(1.04, 1, 0.94);
  const wokOutline = new THREE.Mesh(wokLatheGeo, back('#141719'));
  wokOutline.scale.set(1.07, 1.04, 0.97);
  wokGroup.add(wokOuter, wokOutline);

  // Inner wok oiled highlight disc
  const wokPool = new THREE.Mesh(new THREE.CircleGeometry(0.48, 28), flat('#4d575a'));
  wokPool.rotation.x = -Math.PI * 0.5;
  wokPool.position.y = -0.155;
  wokGroup.add(wokPool);

  // Right-side helper loop ear
  const helperEar = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 18, Math.PI * 1.15), flat('#3a4246'));
  helperEar.position.set(0.73, 0.04, 0);
  helperEar.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.57);
  wokGroup.add(helperEar);

  // Left-side wooden handle with metal ferrule & end cap
  const handleGroup = new THREE.Group();
  handleGroup.position.set(-0.71, 0.04, 0.05);
  handleGroup.rotation.z = -0.24;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.16, 14), flat('#7a8488'));
  collar.rotation.z = Math.PI * 0.5;
  const woodHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.44, 16), flat('#c89858'));
  woodHandle.rotation.z = Math.PI * 0.5;
  woodHandle.position.x = -0.25;
  const woodOut = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.082, 0.46, 14), back('#1d1b18'));
  woodOut.rotation.z = Math.PI * 0.5;
  woodOut.position.x = -0.25;
  const endCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), flat('#b48244'));
  endCap.position.x = -0.47;
  handleGroup.add(collar, woodHandle, woodOut, endCap);
  wokGroup.add(handleGroup);

  const leftHandleAnchor = new THREE.Object3D();
  leftHandleAnchor.position.set(-0.32, 0.06, 0);
  handleGroup.add(leftHandleAnchor);

  // 3. Refined 3D Chinese Wok Spatula (curved steel shovel + angled neck + beechwood grip)
  const spatulaGroup = new THREE.Group();
  spatulaGroup.position.set(0.28, 0.22, 0.14);
  kitchen.add(spatulaGroup);

  const spatGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.26, 12), flat('#c89858'));
  spatGrip.rotation.z = -0.52;
  spatGrip.position.set(0.24, 0.26, 0);
  const spatGripOut = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.28, 10), back('#1d1b18'));
  spatGripOut.rotation.copy(spatGrip.rotation);
  spatGripOut.position.copy(spatGrip.position);

  const spatNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.28, 10), flat('#d5dddb'));
  spatNeck.rotation.z = -0.52;
  spatNeck.position.set(0.11, 0.11, 0);

  // Trapezoidal curved shovel blade
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.09, -0.09);
  bladeShape.lineTo(0.09, -0.09);
  bladeShape.lineTo(0.065, 0.08);
  bladeShape.lineTo(-0.065, 0.08);
  bladeShape.closePath();
  const spatBladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
  spatBladeGeo.center();
  const spatBlade = new THREE.Mesh(spatBladeGeo, flat('#dce4e2'));
  spatBlade.position.set(-0.01, -0.03, 0);
  spatBlade.rotation.set(Math.PI * 0.42, 0.15, -0.22);
  const spatBladeOut = new THREE.Mesh(spatBladeGeo, back('#1d1b18'));
  spatBladeOut.position.copy(spatBlade.position);
  spatBladeOut.rotation.copy(spatBlade.rotation);
  spatBladeOut.scale.set(1.12, 1.12, 1.4);
  spatulaGroup.add(spatGrip, spatGripOut, spatNeck, spatBlade, spatBladeOut);

  const rightSpatulaAnchor = new THREE.Object3D();
  rightSpatulaAnchor.position.set(0.28, 0.32, 0.02);
  spatulaGroup.add(rightSpatulaAnchor);

  // 4. Detailed Cel-Shaded 3D Ingredients & Regional Dishes inside the Wok
  const foodGroup = new THREE.Group();
  wokGroup.add(foodGroup);

  // Sausage slice CanvasTexture with fat speckles
  const sausCanvas = document.createElement('canvas');
  sausCanvas.width = sausCanvas.height = 64;
  const sg = sausCanvas.getContext('2d');
  sg.fillStyle = '#cf4d3b'; sg.fillRect(0, 0, 64, 64);
  sg.fillStyle = '#fff0e4';
  for (const [fx, fy, fr] of [[22, 24, 6], [40, 20, 5], [32, 42, 6.5], [18, 44, 4]]) {
    sg.beginPath(); sg.arc(fx, fy, fr, 0, Math.PI * 2); sg.fill();
  }
  const sausageMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sausCanvas) });

  const pieces = [];
  const riceGeo = new THREE.SphereGeometry(0.040, 10, 8);
  riceGeo.scale(1.42, 0.84, 0.84);
  const eggGeo = new THREE.SphereGeometry(0.048, 10, 8);
  eggGeo.scale(1.22, 0.78, 1.02);
  const scallionGeo = new THREE.TorusGeometry(0.036, 0.015, 8, 14);
  const chiliCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0, 0),
    new THREE.Vector3(0, 0.025, 0.015),
    new THREE.Vector3(0.045, 0.01, -0.01)
  ]);
  const chiliGeo = new THREE.TubeGeometry(chiliCurve, 8, 0.017, 7, false);
  const sausageGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.020, 14);
  const noodleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0, -0.02),
    new THREE.Vector3(-0.02, 0.022, 0.03),
    new THREE.Vector3(0.03, -0.01, -0.03),
    new THREE.Vector3(0.08, 0.02, 0.02)
  ]);
  const noodleGeo = new THREE.TubeGeometry(noodleCurve, 12, 0.015, 7, false);

  const riceMat = flat('#fffdf6');
  const noodleMat = flat('#f7cf68');
  const matSpecs = [
    { kind: 'rice', geo: riceGeo, mat: riceMat, count: 26 },
    { kind: 'egg', geo: eggGeo, mat: flat('#ffd248'), count: 10 },
    { kind: 'scallion', geo: scallionGeo, mat: flat('#5ec456'), count: 9 },
    { kind: 'chili', geo: chiliGeo, mat: flat('#e63c2c'), count: 6 },
    { kind: 'sausage', geo: sausageGeo, mat: sausageMat, count: 6 },
    { kind: 'noodle', geo: noodleGeo, mat: noodleMat, count: 6 }
  ];

  for (const spec of matSpecs) {
    for (let i = 0; i < spec.count; i++) {
      const m = new THREE.Mesh(spec.geo, spec.mat);
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.42;
      const hx = Math.cos(a) * r;
      const hz = Math.sin(a) * r * 0.9;
      const hy = -0.145 + (1 - r / 0.5) * 0.05;
      m.position.set(hx, hy, hz);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      foodGroup.add(m);
      pieces.push({
        mesh: m,
        hx, hy, hz,
        x: hx, y: hy, z: hz,
        vx: 0, vy: 0, vz: 0,
        spinX: (Math.random() - 0.5) * 9,
        spinZ: (Math.random() - 0.5) * 9,
        airborne: false
      });
    }
  }

  // Rising steam/aroma puffs on toss & serve
  const steams = [];
  const steamGeo = new THREE.SphereGeometry(0.06, 10, 8);
  function spawnSteam(count = 4) {
    for (let i = 0; i < count; i++) {
      const mat = flat('#fffdf6', { transparent: true, opacity: 0.48 });
      const sm = new THREE.Mesh(steamGeo, mat);
      sm.position.set(state.panX + (Math.random() - 0.5) * 0.45, 0.36, state.panZ + (Math.random() - 0.5) * 0.35);
      kitchen.add(sm);
      steams.push({ mesh: sm, mat, vy: 0.55 + Math.random() * 0.35, age: 0, life: 0.7 + Math.random() * 0.35 });
    }
  }

  // 5. 6 Frosted-Mint Tapered 3D Prep Trays (matching CatsWok ingredient-tray.svg) with Real Mini 3D Ingredients
  const trays = [];
  const trayConfigs = [
    { side: 'L', name: '青葱', color: '#5ca454', accent: '#b7eb8f', shape: 'ring', x: -1.32, y: 0.22, z: -0.10 },
    { side: 'L', name: '小米辣', color: '#d63228', accent: '#ff705c', shape: 'chili', x: -1.46, y: 0.14, z: 0.26 },
    { side: 'L', name: '香菇', color: '#9c6e46', accent: '#e3c49d', shape: 'cap', x: -1.26, y: 0.08, z: 0.62 },
    { side: 'R', name: '金黄蛋', color: '#ffd15c', accent: '#fff0a8', shape: 'egg', x: 1.32, y: 0.22, z: -0.10 },
    { side: 'R', name: '腊肠', color: '#cf503e', accent: '#fae6da', shape: 'slice', x: 1.46, y: 0.14, z: 0.26 },
    { side: 'R', name: '时蔬', color: '#58b350', accent: '#b4eb98', shape: 'leaf', x: 1.26, y: 0.08, z: 0.62 }
  ];
  // Tapered trapezoidal deli container (wider top, narrower bottom)
  const trayWallGeo = new THREE.CylinderGeometry(0.22, 0.175, 0.105, 4, 1);
  trayWallGeo.rotateY(Math.PI * 0.25);
  trayWallGeo.scale(1.18, 1, 0.92);
  const trayLipGeo = new THREE.BoxGeometry(0.36, 0.020, 0.28);
  const trayBedGeo = new THREE.BoxGeometry(0.29, 0.025, 0.22);
  for (const tc of trayConfigs) {
    const tg = new THREE.Group();
    tg.position.set(tc.x, tc.y, tc.z);
    tg.rotation.y = tc.side === 'L' ? 0.28 : -0.28;
    const body = new THREE.Mesh(trayWallGeo, flat('#b8cfcc', { transparent: true, opacity: 0.84 }));
    const rimOut = new THREE.Mesh(trayWallGeo, back('#546669'));
    rimOut.scale.set(1.07, 1.12, 1.07);
    const lip = new THREE.Mesh(trayLipGeo, flat('#e2ece4', { transparent: true, opacity: 0.90 }));
    lip.position.y = 0.048;
    const lipOut = new THREE.Mesh(trayLipGeo, back('#546669'));
    lipOut.position.y = 0.048; lipOut.scale.set(1.05, 1.25, 1.06);
    const bed = new THREE.Mesh(trayBedGeo, flat(tc.color));
    bed.position.y = 0.042;
    tg.add(body, rimOut, lip, lipOut, bed);

    // Distinct 3D mini ingredients heaped inside each tray
    for (let m = 0; m < 5; m++) {
      const mx = ((m % 3) - 1) * 0.075 + (Math.random() - 0.5) * 0.02;
      const mz = (Math.floor(m / 3) - 0.45) * 0.065;
      const my = 0.062 + (m === 1 ? 0.014 : 0);
      let piece;
      if (tc.shape === 'ring') {
        piece = new THREE.Mesh(scallionGeo, flat(m % 2 ? tc.color : tc.accent));
        piece.rotation.x = Math.PI * 0.42;
      } else if (tc.shape === 'chili') {
        piece = new THREE.Mesh(chiliGeo, flat(m % 2 ? tc.color : tc.accent));
        piece.rotation.set(0.5, m, 0.9);
      } else if (tc.shape === 'slice') {
        piece = new THREE.Mesh(sausageGeo, flat(m % 2 ? tc.color : tc.accent));
        piece.rotation.set(0.25, m * 0.5, 0.2);
      } else if (tc.shape === 'egg') {
        piece = new THREE.Mesh(eggGeo, flat(m % 2 ? tc.color : tc.accent));
      } else {
        piece = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 6), flat(m % 2 ? tc.color : tc.accent));
        piece.scale.set(1.2, 0.68, 0.95);
      }
      piece.position.set(mx, my, mz);
      tg.add(piece);
    }
    tg.userData = { ...tc, pop: 0 };
    kitchen.add(tg);
    trays.push(tg);
  }

  // 6. 3D Exquisite Regional Serving Plates (placed cleanly front-center above progress bar; distinct plate per cuisine!)
  const servingBox = new THREE.Group();
  servingBox.position.set(0, 0.08, 1.08);
  servingBox.visible = false;
  kitchen.add(servingBox);

  // Curved ceramic plate profile (LatheGeometry)
  const plateProfile = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.20, 0.00),
    new THREE.Vector2(0.32, 0.03),
    new THREE.Vector2(0.38, 0.065),
    new THREE.Vector2(0.39, 0.075),
    new THREE.Vector2(0.36, 0.075),
    new THREE.Vector2(0.28, 0.032),
    new THREE.Vector2(0.18, 0.014),
    new THREE.Vector2(0.00, 0.014)
  ];
  const roundPlateGeo = new THREE.LatheGeometry(plateProfile, 36);
  const plateBodyMat = flat('#fffdf7', { side: THREE.DoubleSide });
  const plateRimStripeMat = flat('#4a73a8', { side: THREE.DoubleSide });
  const plateOutlineMat = back('#332b26');

  const plateMesh = new THREE.Mesh(roundPlateGeo, plateBodyMat);
  const plateOut = new THREE.Mesh(roundPlateGeo, plateOutlineMat);
  plateOut.scale.set(1.04, 1.08, 1.04);
  const plateStripe = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.34, 36), plateRimStripeMat);
  plateStripe.rotation.x = -Math.PI * 0.5;
  plateStripe.position.y = 0.056;
  const plateInnerRing = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.21, 36), plateRimStripeMat);
  plateInnerRing.rotation.x = -Math.PI * 0.5;
  plateInnerRing.position.y = 0.022;
  servingBox.add(plateMesh, plateOut, plateStripe, plateInnerRing);

  // Detailed fried-rice grain CanvasTexture for the DishHeap mound
  const dishCanvas = document.createElement('canvas');
  dishCanvas.width = dishCanvas.height = 128;
  const dg = dishCanvas.getContext('2d');
  dg.fillStyle = '#f2d394';
  dg.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 160; i++) {
    const gx = Math.random() * 128, gy = Math.random() * 128;
    dg.fillStyle = i % 3 === 0 ? '#fff6dc' : i % 3 === 1 ? '#e5b869' : '#c98842';
    dg.beginPath(); dg.ellipse(gx, gy, 4.5, 2.4, Math.random() * Math.PI, 0, Math.PI * 2); dg.fill();
  }
  const dishTex = new THREE.CanvasTexture(dishCanvas);
  const fMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshBasicMaterial({ map: dishTex })
  );
  fMound.scale.set(1.18, 0.56, 0.88);
  fMound.position.y = 0.022;
  const fMoundOut = new THREE.Mesh(
    new THREE.SphereGeometry(0.206, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    back('#6b4d26')
  );
  fMoundOut.scale.copy(fMound.scale);
  fMoundOut.position.copy(fMound.position);
  servingBox.add(fMound, fMoundOut);

  // Sculpted 3D toppings resting ON TOP of the rice mound (never buried inside!)
  const moundSurfaceY = (x, z) => 0.022 + Math.sqrt(Math.max(0.05, 1 - (x / 0.23) ** 2 - (z / 0.17) ** 2)) * 0.115;
  for (let i = 0; i < 4; i++) {
    const nx = (i - 1.5) * 0.07, nz = (i % 2 - 0.5) * 0.05;
    const nd = new THREE.Mesh(noodleGeo, flat('#f7d06b'));
    nd.position.set(nx, moundSurfaceY(nx, nz) + 0.012, nz);
    nd.rotation.y = i * 0.9;
    servingBox.add(nd);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tx = Math.cos(a) * 0.098, tz = Math.sin(a) * 0.072;
    const ty = moundSurfaceY(tx, tz) + 0.016;
    const topMesh = i % 3 === 0
      ? new THREE.Mesh(eggGeo, flat('#ffd447'))
      : i % 3 === 1
        ? new THREE.Mesh(scallionGeo, flat('#5ec456'))
        : new THREE.Mesh(sausageGeo, sausageMat);
    topMesh.position.set(tx, ty, tz);
    topMesh.scale.setScalar(0.82);
    if (i % 3 === 1) topMesh.rotation.x = Math.PI * 0.4;
    servingBox.add(topMesh);
  }
  // Signature golden-pink shrimp curl with dark ink outline crowning the dish!
  const shrimpGeo = new THREE.TorusGeometry(0.046, 0.019, 10, 16, Math.PI * 1.45);
  const shrimp = new THREE.Mesh(shrimpGeo, flat('#ff8559'));
  shrimp.position.set(0.02, moundSurfaceY(0.02, 0) + 0.026, 0);
  shrimp.rotation.set(Math.PI * 0.42, 0.3, 0.5);
  const shrimpOut = new THREE.Mesh(shrimpGeo, back('#4d2312'));
  shrimpOut.position.copy(shrimp.position); shrimpOut.rotation.copy(shrimp.rotation);
  shrimpOut.scale.set(1.12, 1.12, 1.18);
  servingBox.add(shrimp, shrimpOut);

  // Distinct plate shape, glaze color & rim motif per cuisine!
  const REGION_THEMES = [
    { rice: '#fffdf6', noodle: '#f7cf68', dishBase: '#f2d394', plate: '#fffdf7', stripe: '#4a73a8', sx: 1.02, sz: 0.92, sy: 1.0 },  // 寻常巷陌: 青花圆瓷盘
    { rice: '#f7d2b4', noodle: '#eb9a52', dishBase: '#e8a264', plate: '#2b2726', stripe: '#d94230', sx: 0.98, sz: 0.98, sy: 1.25 }, // 川湘赣: 墨釉朱砂钵盘
    { rice: '#e8c494', noodle: '#dba864', dishBase: '#d6a465', plate: '#faf3e0', stripe: '#3d8c6e', sx: 1.24, sz: 0.82, sy: 0.92 }, // 粤港闽: 椭圆大排档盘
    { rice: '#fff8e6', noodle: '#f5dc8c', dishBase: '#f5e2ae', plate: '#cde4d6', stripe: '#6ba888', sx: 1.06, sz: 1.02, sy: 1.0 },  // 江浙沪: 青瓷荷叶盘
    { rice: '#d9ad7c', noodle: '#c98e54', dishBase: '#c9945b', plate: '#f5ead6', stripe: '#9c4e32', sx: 1.12, sz: 0.96, sy: 1.08 }  // 京晋陕: 暖陶胡同盘
  ];
  function setRegionTheme(idx) {
    const th = REGION_THEMES[idx % REGION_THEMES.length] || REGION_THEMES[0];
    riceMat.color.set(th.rice);
    noodleMat.color.set(th.noodle);
    fMound.material.color.set(th.dishBase);
    plateBodyMat.color.set(th.plate);
    plateRimStripeMat.color.set(th.stripe);
    plateMesh.scale.set(th.sx, th.sy, th.sz);
    plateOut.scale.set(th.sx * 1.04, th.sy * 1.08, th.sz * 1.04);
    plateStripe.scale.set(th.sx, th.sz, 1);
    plateInnerRing.scale.set(th.sx, th.sz, 1);
  }
  let serveAnimAge = -1;
  function showServedBox() {
    serveAnimAge = 0;
    servingBox.visible = true;
    spawnSteam(7);
  }

  // Paw-grabbed ingredients: cat's paw reaches to tray -> grabs ingredient -> carries over wok -> drops in!
  const grabs = [];
  const grabGeo = new THREE.SphereGeometry(0.052, 8, 6);
  function spawnGrab(fromLeft) {
    const side = fromLeft ? 'L' : 'R';
    // Avoid overlapping grab on the same paw
    if (grabs.some(g => g.side === side)) return;
    const candidates = trays.filter(tr => tr.userData.side === side);
    const src = candidates[Math.floor(Math.random() * candidates.length)];
    if (!src) return;
    const m = new THREE.Mesh(grabGeo, flat(src.userData.color));
    m.position.copy(src.position);
    m.position.y += 0.09;
    m.visible = false;
    kitchen.add(m);
    grabs.push({
      side,
      src,
      mesh: m,
      t: 0,
      dur: 0.52,
      grabbed: false,
      dropped: false,
      dropStartY: 0.48
    });
  }

  const state = {
    panX: 0, panZ: 0, panTargetX: 0, panTargetZ: 0,
    wokLift: 0, wokLiftVel: 0,
    wokTilt: 0, wokTiltVel: 0,
    flameBoost: 0,
    stirPhase: 0, stirSpeed: 2.0,
    lastPointerX: null, lastPointerY: null, lastMouseAt: 0,
    lastTossAt: 0,
    lastKeySide: false,
    pourSide: 0, pourUntil: 0,
    nodBoost: 0
  };

  function triggerToss(heavy = false) {
    const now = performance.now();
    if (now - state.lastTossAt < 110) return;
    state.lastTossAt = now;
    wake(now);

    state.wokLiftVel = heavy ? 3.2 : 2.1;
    state.wokTiltVel = heavy ? -5.8 : -3.8;
    state.flameBoost = heavy ? 1.0 : 0.65;
    state.stirSpeed = heavy ? 14.0 : 9.0;
    spawnSteam(heavy ? 6 : 3);

    for (const p of pieces) {
      p.airborne = true;
      p.vy = (heavy ? 2.65 : 1.75) + Math.random() * (heavy ? 0.95 : 0.65);
      p.vx = (Math.random() - 0.5) * 0.55;
      p.vz = (Math.random() - 0.5) * 0.45;
    }
    callbacks.onToss?.(heavy);
  }

  function triggerKey(fromLeft) {
    const now = performance.now();
    wake(now);
    state.lastKeySide = !state.lastKeySide;
    const left = typeof fromLeft === 'boolean' ? fromLeft : state.lastKeySide;
    state.pourSide = left ? -1 : 1;
    state.pourUntil = now + 380;
    state.flameBoost = Math.min(1, state.flameBoost + 0.35);
    state.stirSpeed = Math.min(12, state.stirSpeed + 3.2);
    spawnGrab(left);
    state.wokLiftVel = Math.max(state.wokLiftVel, 0.75);
  }

  function setPointer(nx, ny, clientX, clientY) {
    const now = performance.now();
    state.panTargetX = Math.max(-0.42, Math.min(0.42, nx * 0.36));
    state.panTargetZ = Math.max(-0.22, Math.min(0.22, -ny * 0.22));
    if (state.lastPointerX !== null && Number.isFinite(clientX)) {
      const dt = Math.max(8, now - state.lastMouseAt);
      const speed = Math.hypot(clientX - state.lastPointerX, clientY - state.lastPointerY) / (dt / 1000);
      if (speed > 1350 && now - state.lastTossAt > 280) {
        triggerToss(speed > 2400);
      }
    }
    state.lastPointerX = clientX;
    state.lastPointerY = clientY;
    state.lastMouseAt = now;
  }

  const tmpW = new THREE.Vector3();
  const tmpCat = new THREE.Vector3();

  catApi.setWokBridge((t, dt) => {
    const d = Math.min(0.05, dt || 0.016);
    if (S.sleepAt && t - S.lastKey > 30000) wake(t);

    state.panX += (state.panTargetX - state.panX) * Math.min(1, d * 12);
    state.panZ += (state.panTargetZ - state.panZ) * Math.min(1, d * 12);

    state.wokLiftVel += (-state.wokLift * 140 - state.wokLiftVel * 14) * d;
    state.wokLift += state.wokLiftVel * d;
    state.wokTiltVel += (-state.wokTilt * 150 - state.wokTiltVel * 14) * d;
    state.wokTilt += state.wokTiltVel * d;

    wokGroup.position.set(state.panX, 0.31 + Math.max(-0.04, state.wokLift), state.panZ);
    wokGroup.rotation.set(state.wokTilt * 0.45, 0, -state.panX * 0.25);

    state.stirSpeed += (2.0 - state.stirSpeed) * Math.min(1, d * 3.5);
    state.stirPhase += state.stirSpeed * d;
    const pourRight = t < state.pourUntil && state.pourSide > 0;
    const sx = state.panX + (pourRight ? 0.56 : 0.20 + Math.cos(state.stirPhase) * 0.17);
    const sz = state.panZ + (pourRight ? 0.05 : 0.10 + Math.sin(state.stirPhase) * 0.13);
    const sy = 0.23 + (pourRight ? 0.28 : Math.max(0, state.wokLift) * 0.55 + Math.sin(state.stirPhase * 2) * 0.03);
    spatulaGroup.position.set(sx, sy, sz);
    spatulaGroup.rotation.z = Math.sin(state.stirPhase) * 0.18;

    state.flameBoost = Math.max(0, state.flameBoost - d * 1.4);
    for (const f of flames) {
      const fScale = 0.72 + state.flameBoost * 0.95 + Math.sin(t * 0.022 + f.userData.phase) * 0.22;
      f.scale.set(0.85 + state.flameBoost * 0.35, fScale, 0.85 + state.flameBoost * 0.35);
    }

    for (const tr of trays) {
      if (tr.userData.pop > 0) {
        tr.userData.pop = Math.max(0, tr.userData.pop - d * 5);
        const s = 1 + tr.userData.pop * 0.18;
        tr.scale.set(s, s, s);
      }
    }
    // Update paw-grabbed ingredient carries (reach -> grab -> carry over wok -> drop in!)
    const activeGrab = { L: null, R: null };
    for (let i = grabs.length - 1; i >= 0; i--) {
      const g = grabs[i];
      g.t += d / g.dur;
      if (g.t >= 1) {
        kitchen.remove(g.mesh);
        grabs.splice(i, 1);
        continue;
      }
      const trayPos = g.src.position;
      const wokDropX = state.panX + (g.side === 'L' ? -0.10 : 0.10);
      const wokDropY = 0.56;
      const wokDropZ = state.panZ + 0.04;
      let pawX, pawY, pawZ;
      if (g.t < 0.36) {
        // Phase 1: Paw reaches out from wok to prep tray
        const u = g.t / 0.36;
        const s = u * u * (3 - 2 * u);
        pawX = wokDropX + (trayPos.x - wokDropX) * s;
        pawY = wokDropY + (trayPos.y + 0.14 - wokDropY) * s + Math.sin(u * Math.PI) * 0.12;
        pawZ = wokDropZ + (trayPos.z - wokDropZ) * s;
      } else if (g.t < 0.76) {
        // Phase 2: Grabbed! Carry ingredient in paw back over the wok
        if (!g.grabbed) {
          g.grabbed = true;
          g.src.userData.pop = 1.0;
          g.mesh.visible = true;
        }
        const u = (g.t - 0.36) / 0.40;
        const s = u * u * (3 - 2 * u);
        pawX = trayPos.x + (wokDropX - trayPos.x) * s;
        pawY = (trayPos.y + 0.14) + (wokDropY - (trayPos.y + 0.14)) * s + Math.sin(u * Math.PI) * 0.24;
        pawZ = trayPos.z + (wokDropZ - trayPos.z) * s;
        g.mesh.position.set(pawX, pawY - 0.05, pawZ + 0.02);
      } else {
        // Phase 3: Drop ingredient cleanly into the wok while paw hovers above
        const u = (g.t - 0.76) / 0.24;
        pawX = wokDropX;
        pawY = wokDropY - u * 0.06;
        pawZ = wokDropZ;
        g.mesh.position.set(wokDropX, wokDropY - 0.05 - u * 0.34, wokDropZ);
      }
      activeGrab[g.side] = { x: pawX, y: pawY, z: pawZ };
    }
    for (let i = steams.length - 1; i >= 0; i--) {
      const st = steams[i];
      st.age += d;
      if (st.age >= st.life) {
        kitchen.remove(st.mesh);
        steams.splice(i, 1);
      } else {
        const u = st.age / st.life;
        st.mesh.position.y += st.vy * d;
        st.mesh.scale.setScalar(0.8 + u * 1.6);
        st.mat.opacity = 0.45 * (1 - u);
      }
    }

    let airCount = 0, sumX = 0, sumY = 0;
    let landedNow = false;
    for (const p of pieces) {
      if (p.airborne) {
        p.vy -= 7.8 * d;
        p.x += p.vx * d;
        p.y += p.vy * d;
        p.z += p.vz * d;
        p.mesh.rotation.x += p.spinX * d;
        p.mesh.rotation.z += p.spinZ * d;
        if (p.y <= p.hy) {
          p.y = p.hy;
          p.x = p.hx + (Math.random() - 0.5) * 0.06;
          p.z = p.hz + (Math.random() - 0.5) * 0.06;
          p.vy = 0;
          p.airborne = false;
          landedNow = true;
        } else {
          airCount++;
          sumX += p.x;
          sumY += p.y;
        }
      } else {
        p.y = p.hy + Math.sin(t * 0.012 + p.hx * 9) * 0.012;
      }
      p.mesh.position.set(p.x, p.y, p.z);
    }
    if (landedNow && airCount === 0) state.nodBoost = 0.14;
    state.nodBoost = Math.max(0, state.nodBoost - d * 0.9);

    // CatsWok servingPop elastic bounce animation on the 3D foam clamshell box
    if (serveAnimAge >= 0) {
      serveAnimAge += d;
      if (serveAnimAge < 0.65) {
        const env = 1 - serveAnimAge / 0.65;
        const pulse = 0.28 * Math.sin(serveAnimAge * 26) * Math.exp(-serveAnimAge * 6) * env * env;
        servingBox.scale.set(1 - pulse * 0.7, 1 + pulse, 1);
      } else {
        servingBox.scale.set(1, 1, 1);
      }
      if (serveAnimAge > 3.2) {
        servingBox.visible = false;
        serveAnimAge = -1;
      }
    }

    scene.updateMatrixWorld(true);
    if (activeGrab.L) {
      tmpCat.set(activeGrab.L.x, activeGrab.L.y, activeGrab.L.z);
      kitchen.localToWorld(tmpCat);
      cat.worldToLocal(tmpCat);
    } else {
      leftHandleAnchor.getWorldPosition(tmpW);
      cat.worldToLocal(tmpW);
      tmpCat.copy(tmpW);
    }
    if (!wokTargets.L) wokTargets.L = new THREE.Vector3();
    wokTargets.L.copy(tmpCat);

    if (activeGrab.R) {
      tmpCat.set(activeGrab.R.x, activeGrab.R.y, activeGrab.R.z);
      kitchen.localToWorld(tmpCat);
      cat.worldToLocal(tmpCat);
    } else {
      rightSpatulaAnchor.getWorldPosition(tmpW);
      cat.worldToLocal(tmpW);
      tmpCat.copy(tmpW);
    }
    if (!wokTargets.R) wokTargets.R = new THREE.Vector3();
    wokTargets.R.copy(tmpCat);

    if (airCount > 0) {
      S.gazeX += (Math.max(-1, Math.min(1, (sumX / airCount) * 2.2)) - S.gazeX) * 0.25;
      S.gazeY += (Math.max(-0.8, Math.min(1, (sumY / airCount) * 1.4 - 0.2)) - S.gazeY) * 0.25;
    } else if (t < state.pourUntil) {
      S.gazeX += (state.pourSide * 0.72 - S.gazeX) * 0.22;
      S.gazeY += (-0.35 - S.gazeY) * 0.22;
    }
    head.position.y -= state.nodBoost * 0.25;
  });

  return {
    triggerToss,
    triggerKey,
    setPointer,
    setRegionTheme,
    showServedBox,
    destroy() {
      catApi.setWokBridge(null);
      scene.remove(kitchen);
    }
  };
}

window.createDesktopWokScene = function createDesktopWokScene(catApi) {
  const ctrl = window.attachCatsWok3D(catApi, {});
  return {
    setTrays() {},
    setHat(id) {
      const map = { none: 'none', chef: 'chefhat', fish: 'saltedfish', pumpkin: 'egg' };
      catApi?.setOptions?.({ accessory: map[id] || id || 'chefhat' });
    },
    setWok() {},
    setSpatula() {},
    stir(_item, side) {
      ctrl.triggerKey(side === 'left');
      return null;
    },
    addPanFood() {},
    setSteam() {},
    toss(n) { ctrl.triggerToss(n >= 3); },
    serve() {
      ctrl.setRegionTheme(Math.floor(Math.random() * 5));
      ctrl.showServedBox();
    },
    reset() {},
    destroy() { ctrl.destroy(); }
  };
};
