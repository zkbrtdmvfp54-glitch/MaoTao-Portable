// MAOTAO Pizza stage. The 2.0.8 7paws cat stays the shared character; this
// renderer adds only the pizza table, ingredient props, oven and their physics.
window.attachMaoTaoPizza3D = function attachMaoTaoPizza3D(catApi, callbacks = {}) {
  const ctx = catApi?.getWokContext?.();
  if (!ctx) return null;
  const { THREE, scene, camera, cat, S, wokTargets, wake } = ctx;
  const CANNON = window.CANNON;
  if (!CANNON?.World) throw new Error('本地刚体物理引擎未载入');

  camera.position.set(0, 1.42, 4.85);
  camera.lookAt(0, 0.74, 0.48);
  cat.position.set(0, 0.08, -0.2);

  const kitchen = new THREE.Group();
  kitchen.position.set(0, 0, 0.94);
  scene.add(kitchen);
  const mat = (color, options = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 0.68, metalness: 0.025, ...options
  });
  const back = color => new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const warm = new THREE.PointLight(0xffbc76, 0.46, 4.2);
  warm.position.set(0.7, 0.85, 0.62);
  kitchen.add(warm);
  const soft = new THREE.DirectionalLight(0xeaf1ed, 0.34);
  soft.position.set(-2.5, 2.8, -1);
  kitchen.add(soft);

  // Rounded wood counter with a painted edge and shallow legs.
  function roundedRect(width, depth, radius) {
    const s = new THREE.Shape();
    s.moveTo(-width / 2 + radius, -depth / 2);
    s.lineTo(width / 2 - radius, -depth / 2);
    s.quadraticCurveTo(width / 2, -depth / 2, width / 2, -depth / 2 + radius);
    s.lineTo(width / 2, depth / 2 - radius);
    s.quadraticCurveTo(width / 2, depth / 2, width / 2 - radius, depth / 2);
    s.lineTo(-width / 2 + radius, depth / 2);
    s.quadraticCurveTo(-width / 2, depth / 2, -width / 2, depth / 2 - radius);
    s.lineTo(-width / 2, -depth / 2 + radius);
    s.quadraticCurveTo(-width / 2, -depth / 2, -width / 2 + radius, -depth / 2);
    return s;
  }
  const counterGeo = new THREE.ExtrudeGeometry(roundedRect(3.45, 1.62, 0.14), {
    depth: 0.105, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3
  });
  counterGeo.rotateX(-Math.PI / 2);
  const counter = new THREE.Mesh(counterGeo, mat('#b9814f', { roughness: 0.82 }));
  counter.position.set(0, -0.015, 0.48);
  const topGeo = new THREE.ExtrudeGeometry(roundedRect(3.42, 1.59, 0.14), {
    depth: 0.025, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2
  });
  topGeo.rotateX(-Math.PI / 2);
  const counterTop = new THREE.Mesh(topGeo, mat('#e9bd82', { roughness: 0.8 }));
  counterTop.position.set(0, 0.085, 0.48);
  kitchen.add(counter, counterTop);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.035, 0.018), mat('#3a7772', { metalness: 0.12 }));
  trim.position.set(0, 0.01, 1.25);
  kitchen.add(trim);
  for (const x of [-1.42, 1.42]) {
    for (const z of [-0.05, 1.0]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.25, 0.12), mat('#80583b'));
      leg.position.set(x, -0.18, z);
      kitchen.add(leg);
    }
  }
  for (let i = 0; i < 13; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.12 + (i % 4) * 0.05, 0.003, 0.008), mat(i % 2 ? '#d9ac73' : '#f0cd9c'));
    line.position.set(-1.45 + (i * 0.239) % 2.9, 0.116, 0.05 + (i % 5) * 0.21);
    kitchen.add(line);
  }

  // Small domed pizza oven, dark arched mouth, stone floor, chimney and live fire.
  const oven = new THREE.Group();
  oven.position.set(1.08, 0.14, -0.06);
  kitchen.add(oven);
  const ovenBase = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.2, 0.56), mat('#c6785f', { roughness: 0.86 }));
  ovenBase.position.y = 0.11;
  const ovenArch = new THREE.Mesh(new THREE.SphereGeometry(0.37, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), mat('#df9174', { roughness: 0.78 }));
  ovenArch.scale.set(1, 0.95, 0.86);
  ovenArch.position.set(0, 0.26, -0.025);
  const ovenOut = new THREE.Mesh(new THREE.SphereGeometry(0.378, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), back('#784939'));
  ovenOut.scale.set(1.04, 0.98, 0.91);
  ovenOut.position.copy(ovenArch.position);
  const ovenMouth = new THREE.Mesh(new THREE.CircleGeometry(0.225, 28), mat('#271a18', { roughness: 0.9 }));
  ovenMouth.position.set(0, 0.245, 0.292);
  const ovenFloor = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.025, 0.06), mat('#bf7957'));
  ovenFloor.position.set(0, 0.02, 0.28);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.18, 12), mat('#c7795d'));
  chimney.position.set(0.19, 0.56, -0.05);
  const chimneyRim = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 8, 16), mat('#f0b087'));
  chimneyRim.position.set(0.19, 0.65, -0.05);
  const ovenDoorTrim = new THREE.Mesh(new THREE.TorusGeometry(0.226, 0.027, 10, 28, Math.PI), mat('#f3bd8e'));
  ovenDoorTrim.position.set(0, 0.245, 0.3);
  ovenDoorTrim.rotation.z = Math.PI;
  const ovenFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 9), mat('#ff7e2e', { emissive: '#ff4b11', emissiveIntensity: 0.35 }));
  ovenFlame.position.set(0.08, 0.11, 0.26);
  ovenFlame.visible = false;
  oven.add(ovenBase, ovenArch, ovenOut, ovenMouth, ovenFloor, chimney, chimneyRim, ovenDoorTrim, ovenFlame);

  // Pizza base and sauce are shaped, layered meshes; toppings receive real bodies.
  const pizzaGroup = new THREE.Group();
  pizzaGroup.position.set(-0.18, 0.2, 0.43);
  pizzaGroup.rotation.x = -0.035;
  kitchen.add(pizzaGroup);
  const doughSide = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.54, 0.07, 48), mat('#c8884f', { roughness: 0.84 }));
  doughSide.position.y = 0.035;
  const doughTop = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.515, 0.025, 48), mat('#f1cf94', { roughness: 0.76 }));
  doughTop.position.y = 0.079;
  const crust = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.052, 12, 48), mat('#d89a5c', { roughness: 0.74 }));
  crust.rotation.x = Math.PI / 2;
  crust.position.y = 0.091;
  const sauce = new THREE.Mesh(new THREE.CircleGeometry(0.455, 48), mat('#bf4938', { roughness: 0.62 }));
  sauce.rotation.x = -Math.PI / 2;
  sauce.position.y = 0.095;
  const cheese = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), mat('#f4dc9a', { roughness: 0.58 }));
  cheese.rotation.x = -Math.PI / 2;
  cheese.position.y = 0.101;
  pizzaGroup.add(doughSide, doughTop, crust, sauce, cheese);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399;
    const r = 0.12 + (i % 4) * 0.065;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.028 + (i % 3) * 0.006, 8, 6), mat(i % 2 ? '#fff0ba' : '#e8c874'));
    dot.position.set(Math.cos(a) * r, 0.115, Math.sin(a) * r);
    dot.scale.y = 0.38;
    pizzaGroup.add(dot);
  }

  // Cannon-es contacts keep toppings on the dough, let pieces collide, and settle naturally.
  const physics = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  physics.allowSleep = true;
  physics.solver.iterations = 8;
  const doughMaterial = new CANNON.Material('pizza-dough');
  const toppingMaterial = new CANNON.Material('pizza-topping');
  physics.addContactMaterial(new CANNON.ContactMaterial(doughMaterial, toppingMaterial, {
    friction: 0.72, restitution: 0.08
  }));
  const pizzaFloor = new CANNON.Body({ mass: 0, material: doughMaterial });
  pizzaFloor.addShape(new CANNON.Cylinder(0.48, 0.48, 0.055, 40));
  pizzaFloor.position.set(0, 0.068, 0);
  physics.addBody(pizzaFloor);
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI * 2 / 28;
    const wall = new CANNON.Body({ mass: 0, material: doughMaterial });
    wall.addShape(new CANNON.Box(new CANNON.Vec3(0.058, 0.06, 0.025)));
    wall.position.set(Math.cos(a) * 0.505, 0.11, Math.sin(a) * 0.505);
    wall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -a);
    physics.addBody(wall);
  }

  const toppingTypes = [
    { id: 'pepperoni', name: '意式腊肠', color: '#c94b3c', shape: 'slice' },
    { id: 'mushroom', name: '蘑菇', color: '#e7d9b9', shape: 'cap' },
    { id: 'olive', name: '黑橄榄', color: '#433830', shape: 'ring' },
    { id: 'pepper', name: '彩椒', color: '#57a76d', shape: 'strip' },
    { id: 'basil', name: '罗勒叶', color: '#3e8e54', shape: 'leaf' },
    { id: 'tomato', name: '番茄', color: '#df5743', shape: 'round' },
    { id: 'corn', name: '甜玉米', color: '#f3cf5d', shape: 'round' },
    { id: 'onion', name: '洋葱圈', color: '#e6d4b4', shape: 'ring' },
    { id: 'sausage', name: '香肠', color: '#b85b47', shape: 'slice' },
    { id: 'shrimp', name: '虾仁', color: '#f08e71', shape: 'shrimp' },
    { id: 'pineapple', name: '菠萝', color: '#e7b94e', shape: 'cube' },
    { id: 'spinach', name: '菠菜', color: '#4b9957', shape: 'leaf' },
    { id: 'cheese', name: '芝士粒', color: '#f4d988', shape: 'cube' },
    { id: 'red_onion', name: '紫洋葱', color: '#b987a3', shape: 'ring' }
  ];
  const toppingGeo = {
    slice: new THREE.CylinderGeometry(0.058, 0.061, 0.024, 16),
    cap: new THREE.SphereGeometry(0.052, 14, 10),
    ring: new THREE.TorusGeometry(0.038, 0.014, 8, 14),
    // The 2.0.8 cat bundles an older Three.js without CapsuleGeometry.
    // Keep a rounded capsule when available; the short cylinder is the compatible fallback.
    strip: (() => {
      const geometry = typeof THREE.CapsuleGeometry === 'function'
        ? new THREE.CapsuleGeometry(0.018, 0.07, 4, 7)
        : new THREE.CylinderGeometry(0.018, 0.018, 0.075, 12);
      geometry.rotateX(Math.PI / 2);
      return geometry;
    })(),
    leaf: new THREE.SphereGeometry(0.052, 10, 7),
    round: new THREE.SphereGeometry(0.04, 12, 9),
    shrimp: new THREE.TorusGeometry(0.035, 0.017, 8, 14, Math.PI * 1.45),
    cube: new THREE.BoxGeometry(0.06, 0.047, 0.055)
  };
  const toppingMeshes = [];
  function createTopping(item, parent, size = 1) {
    const mesh = new THREE.Mesh(toppingGeo[item.shape], mat(item.color, { roughness: 0.48 }));
    mesh.scale.set(size, size, size);
    if (item.shape === 'strip' || item.shape === 'leaf') mesh.scale.set(size * 1.25, size * 0.42, size * 0.68);
    if (item.shape === 'slice') mesh.rotation.x = Math.PI / 2;
    if (item.shape === 'ring' || item.shape === 'shrimp') mesh.rotation.x = Math.PI * 0.45;
    parent.add(mesh);
    return mesh;
  }

  const toppingBodies = [];
  function addPhysicsTopping(item, x, z, scale = 1) {
    const mesh = createTopping(item, pizzaGroup, scale);
    mesh.position.set(x, 0.3 + Math.random() * 0.07, z);
    mesh.rotation.set(Math.random() * 2.2, Math.random() * 6.28, Math.random() * 2.2);
    const radius = item.shape === 'slice' ? 0.056 : 0.043;
    const body = new CANNON.Body({
      mass: 0.035, material: toppingMaterial, linearDamping: 0.22, angularDamping: 0.35,
      allowSleep: true, sleepSpeedLimit: 0.08, sleepTimeLimit: 0.38
    });
    body.addShape(new CANNON.Sphere(radius));
    body.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
    body.velocity.set((Math.random() - 0.5) * 0.1, -0.1, (Math.random() - 0.5) * 0.1);
    physics.addBody(body);
    const record = { mesh, body, item };
    toppingBodies.push(record);
    toppingMeshes.push(mesh);
    return mesh;
  }

  // Fourteen ceramic mise-en-place boxes are staggered by hand-built positions,
  // not arranged on a perfect grid. Each tray holds a recognizable ingredient.
  const trayData = [];
  const trayPositions = [
    [-1.42, 0.16, -0.08], [-0.99, 0.18, 0.1], [-1.48, 0.16, 0.42],
    [-1.05, 0.14, 0.61], [-1.37, 0.16, 0.92], [-0.93, 0.18, 1.1],
    [-0.47, 0.15, 1.14], [0.64, 0.16, 0.45], [1.34, 0.15, 0.52],
    [0.83, 0.14, 0.8], [1.42, 0.17, 0.91], [0.55, 0.16, 1.05],
    [1.15, 0.17, 1.1], [0.11, 0.15, 1.16]
  ];
  function makeTray(item, index) {
    const tray = new THREE.Group();
    const p = trayPositions[index % trayPositions.length];
    tray.position.set(p[0], p[1], p[2]);
    tray.rotation.y = ((index % 3) - 1) * 0.13;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.24), mat(index % 2 ? '#ded3bd' : '#e9ddc5', { roughness: 0.78 }));
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.012, 0.21), mat('#f5ecdc'));
    top.position.y = 0.024;
    tray.add(base, top);
    const rimMat = mat('#8c765d');
    const edges = [
      new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.034, 0.012), rimMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.034, 0.012), rimMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.034, 0.23), rimMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.034, 0.23), rimMat)
    ];
    edges[0].position.set(0, 0.022, -0.115);
    edges[1].position.set(0, 0.022, 0.115);
    edges[2].position.set(-0.15, 0.022, 0);
    edges[3].position.set(0.15, 0.022, 0);
    tray.add(...edges);
    for (let j = 0; j < 4; j++) {
      const piece = createTopping(item, tray, item.shape === 'slice' ? 0.78 : 0.68);
      piece.position.set(((j % 2) - 0.5) * 0.115, 0.054 + (j % 2) * 0.015, (Math.floor(j / 2) - 0.5) * 0.085);
    }
    kitchen.add(tray);
    trayData.push({ item, group: tray, index });
  }
  toppingTypes.forEach(makeTray);

  const actionQueue = [];
  const crumbs = [];
  let activeAction = null;
  let bakeRequested = false;
  let bakeAge = -1;
  let baked = false;
  let ovenHeat = 0;
  function queueTopping(index, side = 'left') {
    if (baked || bakeRequested) return;
    const tray = trayData[index % trayData.length];
    actionQueue.push({ item: tray.item, tray, side: side === 'right' ? 'R' : 'L', t: 0, duration: 0.48, picked: false });
    wake(performance.now());
  }
  function bake() {
    if (bakeRequested || baked) return;
    bakeRequested = true;
    ovenHeat = 1;
    pizzaGroup.rotation.y += 0.06;
    if (!activeAction && actionQueue.length === 0) startBake();
  }
  function startBake() {
    if (!bakeRequested || baked || bakeAge >= 0) return;
    bakeAge = 0;
    ovenFlame.visible = true;
    ovenHeat = 1;
  }
  function finishBake() {
    baked = true;
    bakeRequested = false;
    bakeAge = -1;
    ovenFlame.visible = false;
    for (const record of toppingBodies) {
      record.body.velocity.set(0, 0, 0);
      record.body.angularVelocity.set(0, 0, 0);
      record.body.sleep();
      record.mesh.material.color.lerp(new THREE.Color('#b97a43'), 0.1);
    }
    callbacks.onBaked?.();
  }
  function clearPizza() {
    for (const record of toppingBodies.splice(0)) {
      physics.removeBody(record.body);
      pizzaGroup.remove(record.mesh);
      record.mesh.material.dispose();
    }
    toppingMeshes.length = 0;
    for (const child of crumbs.splice(0)) {
      kitchen.remove(child);
      child.material?.dispose?.();
    }
    activeAction = null;
    actionQueue.length = 0;
    bakeRequested = false;
    bakeAge = -1;
    baked = false;
    ovenFlame.visible = false;
    ovenHeat = 0;
    warm.intensity = 0.46;
    pizzaGroup.rotation.set(-0.035, 0, 0);
  for (const material of [doughTop.material, crust.material, sauce.material, cheese.material]) material.color.set(material.userData.baseColor || material.color);
  }
  [doughTop, crust, sauce, cheese].forEach(mesh => { mesh.material.userData.baseColor = mesh.material.color.getHex(); });

  const pawTargets = { L: null, R: null };
  const tempWorld = new THREE.Vector3();
  const tempLocal = new THREE.Vector3();
  const tempCat = new THREE.Vector3();
  function step(t, dt) {
    const d = Math.min(0.045, dt || 0.016);
    if (!activeAction && actionQueue.length) {
      activeAction = actionQueue.shift();
      activeAction.t = 0;
    }
    const paws = { L: null, R: null };
    if (activeAction) {
      const a = activeAction;
      a.t += d / a.duration;
      const u = Math.min(1, a.t);
      const trayPos = a.tray.group.position;
      const targetX = -0.18 + Math.cos((toppingBodies.length + 1) * 2.4) * 0.27;
      const targetZ = Math.sin((toppingBodies.length + 1) * 2.4) * 0.27;
      pizzaGroup.updateMatrixWorld(true);
      const targetPoint = pizzaGroup.localToWorld(new THREE.Vector3(targetX, 0.25, targetZ));
      kitchen.worldToLocal(targetPoint);
      let x, y, z;
      if (u < 0.46) {
        const k = u / 0.46;
        x = 0 + (trayPos.x - 0) * k;
        y = 0.56 + (trayPos.y + 0.1 - 0.56) * k + Math.sin(k * Math.PI) * 0.12;
        z = 0.45 + (trayPos.z - 0.45) * k;
      } else {
        if (!a.picked) {
          a.picked = true;
          a.carry = createTopping(a.item, kitchen, 0.68);
          a.carry.position.copy(trayPos).add(new THREE.Vector3(0, 0.1, 0));
          a.tray.group.scale.setScalar(1.06);
        }
        const k = (u - 0.46) / 0.54;
        const smooth = k * k * (3 - 2 * k);
        x = trayPos.x + (targetPoint.x - trayPos.x) * smooth;
        y = trayPos.y + 0.1 + (targetPoint.y - trayPos.y - 0.1) * smooth + Math.sin(k * Math.PI) * 0.18;
        z = trayPos.z + (targetPoint.z - trayPos.z) * smooth;
        if (u > 0.88 && !a.dropped) {
          a.dropped = true;
          addPhysicsTopping(a.item, targetX, targetZ);
        }
        if (a.carry) {
          a.carry.position.set(x, y, z);
          a.carry.rotation.z = Math.sin(k * Math.PI) * 0.45;
        }
      }
      paws[a.side] = { x, y, z };
      if (u >= 1) {
        if (a.carry) kitchen.remove(a.carry);
        a.tray.group.scale.set(1, 1, 1);
        activeAction = null;
      }
    }
    if (!activeAction && actionQueue.length === 0 && bakeRequested) startBake();
    physics.step(1 / 60, d, 4);
    for (const record of toppingBodies) {
      record.mesh.position.set(record.body.position.x, record.body.position.y, record.body.position.z);
      record.mesh.quaternion.set(record.body.quaternion.x, record.body.quaternion.y, record.body.quaternion.z, record.body.quaternion.w);
    }
    if (bakeAge >= 0) {
      bakeAge += d;
      ovenHeat = Math.max(0, 1 - bakeAge / 2);
      ovenFlame.scale.set(0.75 + Math.sin(t * 0.03) * 0.16, 0.8 + Math.sin(t * 0.028) * 0.23, 0.8);
      warm.intensity = 0.32 + ovenHeat * 0.8;
      doughTop.material.color.lerpColors(new THREE.Color('#f1cf94'), new THREE.Color('#dba969'), bakeAge / 2);
      crust.material.color.lerpColors(new THREE.Color('#d89a5c'), new THREE.Color('#a95731'), bakeAge / 2);
      cheese.material.color.lerpColors(new THREE.Color('#f4dc9a'), new THREE.Color('#d69a3e'), bakeAge / 2);
      if (bakeAge >= 2) finishBake();
    }
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const p = crumbs[i];
      p.userData.life -= d;
      p.position.y += d * 0.45;
      p.material.opacity = Math.max(0, p.userData.life / p.userData.maxLife) * 0.7;
      if (p.userData.life <= 0) { kitchen.remove(p); p.material.dispose(); crumbs.splice(i, 1); }
    }

    scene.updateMatrixWorld(true);
    for (const side of ['L', 'R']) {
      if (!wokTargets[side]) wokTargets[side] = new THREE.Vector3();
      if (paws[side]) {
        tempLocal.set(paws[side].x, paws[side].y, paws[side].z);
        kitchen.localToWorld(tempLocal);
        cat.worldToLocal(tempLocal);
        wokTargets[side].copy(tempLocal);
      } else {
        // Rest the paws just above the front lip of the work surface.
        tempWorld.set(side === 'L' ? -0.28 : 0.28, 0.43, 0.55);
        kitchen.localToWorld(tempWorld);
        cat.worldToLocal(tempCat.copy(tempWorld));
        wokTargets[side].copy(tempCat);
      }
    }
    if (activeAction) {
      const gazeTarget = activeAction.side === 'L' ? -0.36 : 0.36;
      S.gazeX += (gazeTarget - S.gazeX) * 0.18;
      S.gazeY += (-0.32 - S.gazeY) * 0.18;
    }
  }
  catApi.setWokBridge(step);

  function serve() {
    baked = true;
    pizzaGroup.scale.setScalar(1.04);
    setTimeout(() => pizzaGroup.scale.setScalar(1), 360);
  }
  function reset() {
    clearPizza();
  }
  function destroy() {
    catApi.setWokBridge(null);
    clearPizza();
    scene.remove(kitchen);
  }
  return { queueTopping, bake, serve, reset, destroy, toppingTypes };
};
