// 3D CatsWok stage. It attaches to the shared 2.0.8 7paws cat model and keeps
// the desktop window transparent; only the cookware, ingredients and cat render.
window.attachCatsWok3D = function attachCatsWok3D(catApi, callbacks = {}) {
  const ctx = catApi?.getWokContext?.();
  if (!ctx) return null;
  const { THREE, scene, camera, cat, head, S, wokTargets, wake } = ctx;
  const CANNON = window.CANNON;
  if (!CANNON?.World) throw new Error('本地刚体物理引擎未载入');

  const VIEW_POS = new THREE.Vector3(0, 4.55, 7.55);
  const VIEW_LOOK = new THREE.Vector3(0, 1.22, 0.45);
  cat.position.set(0, 0.08, -0.18);

  const kitchen = new THREE.Group();
  kitchen.position.set(0, 0, 0.94);
  scene.add(kitchen);
  // The shared cat module re-aims its own camera every frame, so this game view is
  // re-applied inside the bridge, which runs after that update and before render.
  // Props, camera and arm reach all follow the cat's size slider (0.8-1.25): the
  // layout is authored for the 0.8 preview scale and the app default is 1.0.
  const KITCHEN_POS = new THREE.Vector3(0, 0, 0.94);
  const CAT_REF = 0.8;
  let dragging = false;
  const applyView = () => {
    const cp = cat.position, k = cat.scale.x / CAT_REF;
    kitchen.position.set(cp.x + (KITCHEN_POS.x - cp.x) * k, cp.y + (KITCHEN_POS.y - cp.y) * k, cp.z + (KITCHEN_POS.z - cp.z) * k);
    kitchen.scale.setScalar(k);
    // Above the app default the camera backs off most of the way, so a bigger cat
    // still grows on screen without pushing its head or the trays out of the window.
    const back = (k > 1.25 ? Math.pow(k / 1.25, 0.75) : 1) * (dragging ? 1.12 : 1);
    const dragLookY = dragging ? 0.36 : 0;
    camera.position.set(cp.x + (VIEW_POS.x - cp.x) * k * back, cp.y + (VIEW_POS.y - cp.y) * k * back, cp.z + (VIEW_POS.z - cp.z) * k * back);
    camera.lookAt(cp.x + (VIEW_LOOK.x - cp.x) * k, cp.y + (VIEW_LOOK.y + dragLookY - cp.y) * k, cp.z + (VIEW_LOOK.z - cp.z) * k);
  };
  applyView();
  // Prop scale and placement tuned for the closer game camera: the wok sits in front of
  // the belly and the ingredient boxes are chunky enough to read at a glance.
  const WOK_Y = 0.55;
  const TRAY_SCALE = 1.75;
  const TRAY_TILT = 0.42;
  const TRAY_INWARD_OFFSET = 0.22;
  // Two tidy racks flanking the wok: 2 columns on each side, rows stepping down and
  // forward so no box covers another, the cat, the pan or the tail.
  const TRAY_SLOTS = {
    ingredients: [
      [-2.60, 2.20, -0.45], [-1.86, 2.20, -0.45],
      [-2.60, 1.68, -0.31], [-1.86, 1.68, -0.31],
      [-2.60, 1.16, -0.17], [-1.86, 1.16, -0.17],
      [-2.60, 0.64, -0.03], [-1.86, 0.64, -0.03]
    ],
    seasonings: [
      [1.72, 2.20, -0.45], [2.46, 2.20, -0.45],
      [1.72, 1.68, -0.31], [2.46, 1.68, -0.31],
      [1.72, 1.16, -0.17], [2.46, 1.16, -0.17]
    ]
  };

  // Illustration style: every prop is a flat fill under a dark ink outline, with no
  // lighting gradient, so the pan and boxes read like inked artwork.
  const mat = (color, options = {}) => {
    const flatOptions = { ...options };
    delete flatOptions.roughness;
    delete flatOptions.metalness;
    delete flatOptions.emissive;
    delete flatOptions.emissiveIntensity;
    return new THREE.MeshBasicMaterial({ color, ...flatOptions });
  };
  const INK = '#1b1e26';
  const outline = (color = INK) => new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const glow = (color, emissive, emissiveIntensity = 0.3) => new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity });
  const fillLight = new THREE.PointLight(0xffd5a0, 0.38, 4);
  fillLight.position.set(0.1, 0.9, 0.85);
  kitchen.add(fillLight);
  const edgeLight = new THREE.DirectionalLight(0xe7f1ec, 0.35);
  edgeLight.position.set(-2, 2.8, -1);
  kitchen.add(edgeLight);

  // The wok floats in the transparent desktop scene; no full-width table is rendered.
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
  stove.visible = false;

  // Rounded-tip tapered 2.5D illustrated flame anchored underneath the wok bottom.
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.01, 0.25);
  flameGroup.rotation.x = -0.38;
  kitchen.add(flameGroup);
  const flameTongues = [];
  const flameSpecs = [
    { x: -0.105, y: 0.01, z: 0.02, sx: 0.082, sy: 0.145, sz: 0.08, phase: 0.0 },
    { x: 0.0, y: 0.02, z: 0.05, sx: 0.102, sy: 0.185, sz: 0.09, phase: 1.7 },
    { x: 0.105, y: 0.01, z: 0.02, sx: 0.082, sy: 0.145, sz: 0.08, phase: 3.1 }
  ];
  const flameProfile = [
    new THREE.Vector2(0.001, -0.50),
    new THREE.Vector2(0.76, -0.42),
    new THREE.Vector2(1.0, -0.15),
    new THREE.Vector2(0.82, 0.22),
    new THREE.Vector2(0.50, 0.58),
    new THREE.Vector2(0.22, 0.86),
    new THREE.Vector2(0.08, 0.97),
    new THREE.Vector2(0.001, 1.0)
  ];
  const flameGeo = new THREE.LatheGeometry(flameProfile, 14);
  for (const spec of flameSpecs) {
    const tongue = new THREE.Group();
    tongue.position.set(spec.x, spec.y, spec.z);
    const outMesh = new THREE.Mesh(flameGeo, outline());
    outMesh.scale.set(spec.sx + 0.024, spec.sy + 0.024, spec.sz + 0.024);
    const outerMesh = new THREE.Mesh(flameGeo, mat('#ff7e2e'));
    outerMesh.scale.set(spec.sx, spec.sy, spec.sz);
    const coreMesh = new THREE.Mesh(flameGeo, mat('#ffd34e'));
    coreMesh.position.set(0, -spec.sy * 0.18, spec.sz * 0.22);
    coreMesh.scale.set(spec.sx * 0.56, spec.sy * 0.58, spec.sz * 0.56);
    tongue.add(outMesh, outerMesh, coreMesh);
    flameGroup.add(tongue);
    flameTongues.push({ tongue, spec });
  }

  const wokGroup = new THREE.Group();
  wokGroup.position.set(0, WOK_Y, 0.16);
  wokGroup.scale.setScalar(1.1);
  kitchen.add(wokGroup);
  // Deep inked bowl: outer shell, inner wall and cooking surface are separate flat fills.
  const bowlOuter = [
    new THREE.Vector2(0.001, -0.40), new THREE.Vector2(0.20, -0.385), new THREE.Vector2(0.40, -0.33),
    new THREE.Vector2(0.57, -0.235), new THREE.Vector2(0.68, -0.11), new THREE.Vector2(0.74, 0.02),
    new THREE.Vector2(0.755, 0.055)
  ];
  const bowlInner = [
    new THREE.Vector2(0.755, 0.055), new THREE.Vector2(0.70, 0.045), new THREE.Vector2(0.63, -0.03),
    new THREE.Vector2(0.52, -0.075), new THREE.Vector2(0.3, -0.1), new THREE.Vector2(0.001, -0.105)
  ];
  const inkProfile = bowlOuter.map(p => new THREE.Vector2(p.x + 0.034, p.y < 0 ? p.y - 0.034 : p.y + 0.03));
  const wokSurfaceMat = mat('#6f8591', { side: THREE.DoubleSide });
  const wokOuter = new THREE.Mesh(new THREE.LatheGeometry(bowlOuter, 44), wokSurfaceMat);
  const wokOut = new THREE.Mesh(new THREE.LatheGeometry(inkProfile, 44), outline());
  const wokInner = new THREE.Mesh(new THREE.LatheGeometry(bowlInner, 44), mat('#5f7481', { side: THREE.DoubleSide }));
  const wokRim = new THREE.Mesh(new THREE.RingGeometry(0.70, 0.757, 48), mat('#b3c3ca'));
  wokRim.rotation.x = -Math.PI * 0.5;
  wokRim.position.y = 0.057;
  const wokSheen = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.011, 6, 20, Math.PI * 0.5), mat('#ffffff'));
  wokSheen.rotation.set(Math.PI * 0.5, 0, Math.PI);
  wokSheen.position.y = 0.058;
  const wokGlint = new THREE.Mesh(new THREE.TorusGeometry(0.615, 0.012, 6, 10, 0.32), mat('#ffffff'));
  wokGlint.rotation.set(Math.PI * 0.5, 0, -0.2);
  wokGlint.position.y = -0.2;
  wokGroup.add(wokOut, wokOuter, wokInner, wokRim, wokSheen, wokGlint);

  // Refined cookware grips: a steel ferrule with rivets, a barrel wood grip with a shadow
  // band, grain and a highlight, and a steel end cap with a hanging loop. A grip is built
  // along +X from its ferrule end; the wok handle mirrors it.
  const woodTone = (color, amount) => '#' + new THREE.Color(color)
    .lerp(new THREE.Color(amount < 0 ? '#6b3f1d' : '#fff1d0'), Math.abs(amount)).getHexString();
  function buildGrip({ length = 0.44, rNear = 0.05, rFar = 0.066, ferruleLen = 0.1, woodColor = '#d9954a' }) {
    const group = new THREE.Group();
    const wood = mat(woodColor);
    const woodDark = mat(woodTone(woodColor, -0.3), { side: THREE.DoubleSide });
    const grain = mat(woodTone(woodColor, -0.42), { side: THREE.DoubleSide });
    const steel = mat('#93a2aa'), steelDark = mat('#6f7f87'), steelLite = mat('#c9d5da'), white = mat('#ffffff', { side: THREE.DoubleSide });
    const woodMats = [wood, woodDark, grain];
    [0, -0.3, -0.42].forEach((k, i) => { woodMats[i].userData.woodTone = k; });
    const setWood = color => woodMats.forEach(m => m.color.set(woodTone(color, m.userData.woodTone)));
    const profile = [
      new THREE.Vector2(rNear, 0), new THREE.Vector2(rNear * 1.1, length * 0.16),
      new THREE.Vector2(rFar, length * 0.6), new THREE.Vector2(rFar * 0.95, length * 0.86),
      new THREE.Vector2(rNear * 1.12, length)
    ];
    const radiusAt = y => {
      for (let i = 1; i < profile.length; i++) {
        if (y <= profile[i].y) {
          const a = profile[i - 1], b = profile[i];
          return a.x + (b.x - a.x) * ((y - a.y) / Math.max(0.0001, b.y - a.y));
        }
      }
      return profile[profile.length - 1].x;
    };
    // LatheGeometry spins around +Y; turning it -90 degrees about Z lays it along +X.
    const lathe = (points, segments = 18, phiStart = 0, phiLength = Math.PI * 2) => {
      const geo = new THREE.LatheGeometry(points, segments, phiStart, phiLength);
      geo.rotateZ(-Math.PI * 0.5);
      return geo;
    };
    const strip = (from, to, phiStart, phiLength, grow, material) => {
      group.add(new THREE.Mesh(lathe([
        new THREE.Vector2(radiusAt(from) + grow, from), new THREE.Vector2(radiusAt(to) + grow, to)
      ], 6, phiStart, phiLength), material));
    };
    group.add(new THREE.Mesh(lathe(profile), wood));
    group.add(new THREE.Mesh(lathe(profile.map(p => new THREE.Vector2(p.x + 0.013, p.y))), outline()));
    // Two tones on the wood: a shadow band along the lower front and a couple of
    // grain dashes above it. No white highlight on the grip itself.
    strip(length * 0.02, length * 0.98, Math.PI * 0.04, Math.PI * 0.48, 0.002, woodDark);
    strip(length * 0.2, length * 0.36, Math.PI * 1.9, Math.PI * 0.05, 0.0025, grain);
    strip(length * 0.5, length * 0.7, Math.PI * 1.86, Math.PI * 0.05, 0.0025, grain);
    // Ferrule: a steel sleeve with two darker rings, a highlight and a pair of rivets.
    const sleeveR = rNear * 1.18;
    const sleeveGeo = new THREE.CylinderGeometry(sleeveR, sleeveR, ferruleLen, 18);
    sleeveGeo.rotateZ(Math.PI * 0.5);
    const sleeve = new THREE.Mesh(sleeveGeo, steel);
    sleeve.position.x = -ferruleLen * 0.5;
    const sleeveInkGeo = new THREE.CylinderGeometry(sleeveR + 0.013, sleeveR + 0.013, ferruleLen + 0.02, 18);
    sleeveInkGeo.rotateZ(Math.PI * 0.5);
    const sleeveInk = new THREE.Mesh(sleeveInkGeo, outline());
    sleeveInk.position.copy(sleeve.position);
    const bandGeo = new THREE.CylinderGeometry(sleeveR + 0.004, sleeveR + 0.004, 0.016, 18);
    bandGeo.rotateZ(Math.PI * 0.5);
    const bandA = new THREE.Mesh(bandGeo, steelDark);
    bandA.position.x = -0.014;
    const bandB = new THREE.Mesh(bandGeo, steelDark);
    bandB.position.x = -ferruleLen + 0.014;
    const rivetGeo = new THREE.SphereGeometry(0.011, 8, 6);
    const rivetA = new THREE.Mesh(rivetGeo, steelDark);
    rivetA.position.set(-ferruleLen * 0.34, sleeveR * 0.3, sleeveR * 0.95);
    const rivetB = new THREE.Mesh(rivetGeo, steelDark);
    rivetB.position.set(-ferruleLen * 0.66, sleeveR * 0.3, sleeveR * 0.95);
    const sleeveShine = new THREE.Mesh(new THREE.BoxGeometry(ferruleLen * 0.5, 0.006, 0.01), white);
    sleeveShine.position.set(-ferruleLen * 0.5, sleeveR * 0.82, sleeveR * 0.6);
    group.add(sleeveInk, sleeve, bandA, bandB, rivetA, rivetB, sleeveShine);
    // End cap: a steel dome with a hanging loop.
    const capR = sleeveR;
    const capGeo = new THREE.SphereGeometry(capR, 16, 12);
    capGeo.scale(0.6, 1, 1);
    const cap = new THREE.Mesh(capGeo, steelLite);
    cap.position.x = length + capR * 0.25;
    const capInkGeo = new THREE.SphereGeometry(capR + 0.013, 16, 12);
    capInkGeo.scale(0.6 + 0.013 / capR, 1 + 0.013 / capR, 1 + 0.013 / capR);
    const capInk = new THREE.Mesh(capInkGeo, outline());
    capInk.position.copy(cap.position);
    const loopR = rNear * 0.46, loopT = rNear * 0.15;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(loopR, loopT, 8, 18), steel);
    loop.position.set(length + capR * 0.95 + loopR * 0.5, -0.004, 0);
    const loopInk = new THREE.Mesh(new THREE.TorusGeometry(loopR, loopT + 0.012, 8, 18), outline());
    loopInk.position.copy(loop.position);
    group.add(capInk, cap, loopInk, loop);
    return { group, setWood };
  }

  const handle = new THREE.Group();
  handle.position.set(-0.71, 0.04, 0.05);
  handle.rotation.z = -0.24;
  const handleGrip = buildGrip({ length: 0.44, rNear: 0.05, rFar: 0.066, ferruleLen: 0.08 });
  handleGrip.group.scale.x = -1;
  handleGrip.group.position.x = -0.05;
  handle.add(handleGrip.group);
  wokGroup.add(handle);
  const handleAnchor = new THREE.Object3D();
  handleAnchor.position.set(-0.3, 0.06, 0);
  handle.add(handleAnchor);

  // Chinese wok spatula: broad steel shovel head, raised neck, and a grippable wood handle.
  const spatulaGroup = new THREE.Group();
  spatulaGroup.position.set(0.62, WOK_Y + 0.26, 0.33);
  spatulaGroup.scale.setScalar(1.28);
  kitchen.add(spatulaGroup);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.145, -0.08);
  bladeShape.lineTo(0.145, 0.08);
  bladeShape.lineTo(-0.09, 0.16);
  bladeShape.quadraticCurveTo(-0.19, 0.165, -0.195, 0.07);
  bladeShape.lineTo(-0.195, -0.07);
  bladeShape.quadraticCurveTo(-0.19, -0.165, -0.09, -0.16);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
  bladeGeo.center();
  const bladeTilt = Math.PI * 0.5 + 0.32;
  const bladePos = new THREE.Vector3(-0.66, -0.142, 0);
  const bladeOutline = new THREE.Mesh(bladeGeo.clone(), outline());
  bladeOutline.scale.set(1.15, 1.15, 1.5);
  bladeOutline.position.copy(bladePos);
  bladeOutline.rotation.x = bladeTilt;
  const spatBlade = new THREE.Mesh(bladeGeo, mat('#dfe6e8'));
  spatBlade.position.copy(bladePos);
  spatBlade.rotation.x = bladeTilt;
  const bladeSheen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.004), mat('#ffffff'));
  bladeSheen.position.set(-0.11, 0, -0.024);
  spatBlade.add(bladeSheen);
  const bladeSocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.028), mat('#9aa7ad'));
  bladeSocket.position.set(0.12, 0, -0.03);
  spatBlade.add(bladeSocket);
  const spatNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.25, 14), mat('#9aa7ad'));
  spatNeck.rotation.z = 2.087;
  spatNeck.position.set(-0.44, -0.0565, 0);
  const spatNeckOut = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.27, 14), outline());
  spatNeckOut.rotation.copy(spatNeck.rotation);
  spatNeckOut.position.copy(spatNeck.position);
  const spatGrip = buildGrip({ length: 0.5, rNear: 0.046, rFar: 0.058, ferruleLen: 0.07 });
  spatGrip.group.position.x = -0.29;
  spatulaGroup.add(bladeOutline, spatBlade, spatNeckOut, spatNeck, spatGrip.group);
  const spatulaAnchor = new THREE.Object3D();
  // The paw sits above and just in front of the wooden grip, so the handle reads as
  // held beneath the paw instead of passing through its center.
  spatulaAnchor.position.set(0, 0.065, 0.025);
  spatulaGroup.add(spatulaAnchor);
  // 铲头中心在组内的局部坐标（含 1.28 的缩放）：摆位时以铲头为准，握把只是跟着走
  const BLADE_LOCAL = new THREE.Vector3(-0.66, -0.142, 0).multiplyScalar(1.28);
  const tempBlade = new THREE.Vector3();
  const SPATULA_SHIFT_X = 0.08;
  // 铲头相对锅心的三个关键位置：平时搁着、翻炒起点、翻炒终点。翻炒时略高于锅沿，避免近侧锅沿挡住铲面。
  const STIR_REST = [-0.225 + SPATULA_SHIFT_X, 0.078, 0.17];
  const STIR_A = [-0.15 + SPATULA_SHIFT_X, 0.045, 0.1];
  const STIR_B = [-0.46 + SPATULA_SHIFT_X, 0.045, -0.08];

  // Cannon-es runs in the wok's local coordinate space. The bottom and raised rim
  // are static colliders; each visible food piece owns a corresponding dynamic body.
  const physics = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  physics.allowSleep = true;
  physics.solver.iterations = 10;
  const panMaterial = new CANNON.Material('iron-wok');
  const foodMaterial = new CANNON.Material('food');
  physics.addContactMaterial(new CANNON.ContactMaterial(panMaterial, foodMaterial, {
    friction: 0.9, restitution: 0.025
  }));
  const panFloor = new CANNON.Body({ mass: 0, material: panMaterial });
  panFloor.addShape(new CANNON.Box(new CANNON.Vec3(0.52, 0.025, 0.48)));
  panFloor.position.set(0, -0.105, 0);
  physics.addBody(panFloor);
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI * 2 / 22;
    const wall = new CANNON.Body({ mass: 0, material: panMaterial });
    wall.addShape(new CANNON.Box(new CANNON.Vec3(0.09, 0.1, 0.035)));
    wall.position.set(Math.cos(a) * 0.57, -0.025, Math.sin(a) * 0.52);
    wall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -a);
    physics.addBody(wall);
  }

  const foodGroup = new THREE.Group();
  wokGroup.add(foodGroup);
  // Geometry helpers: a food piece is one shape or a small merged cluster, drawn as a
  // flat fill inside its own ink shell.
  const placed = (geometry, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const moved = geometry.clone();
    moved.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz)
    ));
    return moved;
  };
  function mergeGeometries(parts) {
    const positions = [], normals = [], uvs = [], indices = [];
    let offset = 0;
    for (const part of parts) {
      const pos = part.attributes.position, nor = part.attributes.normal, uv = part.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        normals.push(nor ? nor.getX(i) : 0, nor ? nor.getY(i) : 1, nor ? nor.getZ(i) : 0);
        uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      }
      if (part.index) for (let i = 0; i < part.index.count; i++) indices.push(part.index.getX(i) + offset);
      else for (let i = 0; i < pos.count; i++) indices.push(i + offset);
      offset += pos.count;
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    merged.setIndex(indices);
    return merged;
  }
  const strand = (points, radius, flat = 1, segments = 16) => {
    const geo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2]))),
      segments, radius, 7, false
    );
    if (flat !== 1) geo.scale(1, flat, 1);
    return geo;
  };
  const tone = (color, amount) => '#' + new THREE.Color(color)
    .lerp(new THREE.Color(amount < 0 ? '#6b5a48' : '#ffffff'), Math.abs(amount)).getHexString();
  const trayInk = outline();
  // The ink shell grows by a fixed thickness on every axis, so a long thin strand and a
  // round blob get the same line weight instead of a scale-proportional one.
  const inked = (geometry, color, thickness = 0.008) => {
    const mesh = new THREE.Mesh(geometry, mat(color));
    const line = new THREE.Mesh(geometry, trayInk);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    line.scale.set(
      1 + thickness * 2 / Math.max(0.004, size.x),
      1 + thickness * 2 / Math.max(0.004, size.y),
      1 + thickness * 2 / Math.max(0.004, size.z)
    );
    mesh.add(line);
    return mesh;
  };
  // Every staple has its own silhouette: a rice grain, a wavy instant noodle, a thin
  // rice noodle, a wide flat hefen ribbon and a short toasted pancake strip.
  const riceGrain = new THREE.SphereGeometry(0.035, 10, 8);
  riceGrain.scale(1.55, 0.78, 0.86);
  const riceGeo = mergeGeometries([
    placed(riceGrain, 0, 0, 0, 0, 0.3, 0.15),
    placed(riceGrain, 0.028, 0.014, 0.024, 0.3, 1.7, -0.2),
    placed(riceGrain, -0.026, 0.012, -0.022, -0.25, 2.8, 0.3)
  ]);
  const noodleGeo = strand([[-0.085, 0, -0.018], [-0.042, 0.024, 0.03], [0, -0.012, -0.028], [0.042, 0.024, 0.03], [0.085, 0, -0.014]], 0.016);
  const riceNoodleGeo = strand([[-0.1, 0, -0.012], [-0.045, 0.01, 0.014], [0.02, 0.004, -0.01], [0.1, 0.012, 0.016]], 0.014);
  const hefenGeo = strand([[-0.08, 0, -0.026], [-0.025, 0.016, 0.02], [0.03, 0.004, -0.016], [0.08, 0.014, 0.022]], 0.027, 0.3);
  const huibingGeo = strand([[-0.065, 0, -0.016], [-0.018, 0.012, 0.014], [0.026, 0.002, -0.012], [0.065, 0.01, 0.012]], 0.019, 0.3, 12);
  const riceCakeGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.017, 16);
  riceCakeGeo.scale(1.3, 1, 0.85);
  // 粉干 / 细米粉：又细又直的长条，和卷曲的泡面、宽河粉一眼分开
  const fenGanGeo = strand([[-0.115, 0, -0.004], [-0.04, 0.005, 0.006], [0.035, 0.002, -0.005], [0.115, 0.006, 0.005]], 0.0095, 1, 14);
  const stemGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.1, 10);
  stemGeo.rotateZ(Math.PI * 0.5);
  const sproutGeo = mergeGeometries([
    strand([[-0.06, 0, 0], [-0.02, 0.008, 0.012], [0.03, 0.004, -0.008], [0.06, 0.01, 0.006]], 0.011, 1, 10),
    placed(new THREE.SphereGeometry(0.02, 8, 6), 0.066, 0.012, 0.006)
  ]);
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0.05);
  wedgeShape.lineTo(0.055, -0.028);
  wedgeShape.quadraticCurveTo(0, -0.046, -0.055, -0.028);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 0.03, bevelEnabled: false });
  wedgeGeo.center();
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
    if (id === 'rice') return '#fbf6ea';
    if (id === 'instant_noodle') return '#f3d37a';
    if (id === 'rice_noodle') return '#f7f4eb';
    if (id === 'hefen') return '#efece4';
    if (id === 'huibing') return '#e6c79c';
    if (id === 'rice_cake') return '#fbfaf5';
    if (id === 'egg') return '#ffd04e';
    if (id === 'greens' || id === 'scallion_garlic') return '#55a84e';
    if (id === 'dark_soy' || id === 'oyster_sauce') return '#62402d';
    if (id === 'chili_oil' || id === 'tomato') return '#d94c35';
    return item?.color || '#bf7558';
  }
  function foodGeometry(item, index) {
    const id = item?.id || '';
    if (id === 'rice') return riceGeo;
    if (id === 'instant_noodle') return noodleGeo;
    if (id === 'rice_noodle') return riceNoodleGeo;
    if (id === 'hefen') return hefenGeo;
    if (id === 'huibing') return huibingGeo;
    if (id === 'rice_cake') return riceCakeGeo;
    if (id === 'scallion_garlic') return ringGeo;
    if (id === 'egg') return index % 2 ? roundGeo : sliceGeo;
    if (id === 'greens') return stemGeo;
    if (id === 'sprout') return sproutGeo;
    if (id === 'tomato') return wedgeGeo;
    if (id === 'sausage' || id === 'ham' || id === 'pork' || id === 'beef') return sliceGeo;
    if (id === 'shrimp') return shrimpGeo;
    if (id === 'tofu') return cubeGeo;
    return roundGeo;
  }
  function foodScale(item) {
    const id = item?.id || '';
    if (id === 'rice') return [0.9, 0.9, 0.9];
    if (id === 'rice_cake') return [1, 1, 1];
    if (id === 'tofu') return [0.76, 0.72, 0.82];
    if (id === 'shrimp') return [1.25, 1.1, 1.1];
    if (id === 'hefen' || id === 'huibing' || id.indexOf('noodle') >= 0) return [1.05, 1.05, 1.05];
    return [1, 0.78, 1];
  }
  function makeFoodPiece(item, index, parent, size = 1) {
    const geometry = foodGeometry(item, index);
    const mesh = new THREE.Mesh(geometry, mat(foodColor(item)));
    const scale = foodScale(item);
    mesh.scale.set(scale[0] * size, scale[1] * size, scale[2] * size);
    mesh.rotation.set(Math.random() * 2.4, Math.random() * 6.28, Math.random() * 2.4);
    const ink = new THREE.Mesh(geometry, outline());
    ink.scale.setScalar(1.17);
    mesh.add(ink);
    parent.add(mesh);
    return mesh;
  }
  // Prep-box food is arranged, not scattered: a low bed in the item's own colour with a
  // few recognisable pieces on top, so each box reads at a glance.
  const domeY = (x, z, rx, rz, h) => h * Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx) - (z * z) / (rz * rz)));
  function buildTrayFood(item, color, variant) {
    const group = new THREE.Group();
    const id = item?.id || '';
    const tint = new THREE.Color(color);
    const pale = tint.r * 0.299 + tint.g * 0.587 + tint.b * 0.114 > 0.8;
    const lite = tone(color, 0.26), dark = tone(color, -0.24), alt = pale ? tone(color, -0.1) : lite;
    // YXZ order: tilt the piece first, then turn it around the box's up axis.
    const add = (mesh, x, y, z, ry = 0, rx = 0, rz = 0, size = 1) => {
      mesh.position.set(x, y, z);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.set(rx, ry, rz);
      mesh.scale.setScalar(size);
      group.add(mesh);
      return mesh;
    };
    const bed = (fill, rx = 0.116, rz = 0.09, h = 0.036) => {
      const domeGeo = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
      domeGeo.scale(rx, h, rz);
      group.add(inked(domeGeo, fill, 0.008));
      return { rx, rz, h };
    };
    const spots = (count, spread, turn = 2.4) => {
      const list = [];
      for (let i = 0; i < count; i++) {
        const a = i * turn, r = 0.02 + (i % 3) * spread;
        list.push([Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.85, a, i]);
      }
      return list;
    };
    if (variant === 'carry') {
      const geometry = foodGeometry(item, 0);
      const size = id === 'rice' ? 0.85 : 0.95;
      for (let i = 0; i < 3; i++) add(inked(geometry, color), (i - 1) * 0.05, 0.014 + (i % 2) * 0.016, i % 2 ? 0.03 : -0.02, i * 2.1, 0.2, 0.15, size);
      return group;
    }
    switch (id) {
      case 'rice': {
        const b = bed(tone(color, -0.26), 0.118, 0.092, 0.046);
        for (const [x, z, a, i] of spots(13, 0.026)) add(inked(riceGrain, i % 3 ? color : alt, 0.005), x, domeY(x, z, b.rx, b.rz, b.h) + 0.008, z, a * 1.7, 0.25, 0.2, 0.85);
        break;
      }
      case 'instant_noodle': {
        const b = bed(tone(color, -0.16), 0.114, 0.088, 0.042);
        for (const [x, z, a, i] of spots(7, 0.022, 0.9)) add(inked(noodleGeo, i % 2 ? color : alt, 0.006), x, domeY(x, z, b.rx, b.rz, b.h) + 0.014, z, a * 1.3, 0, 0.1, 1.1);
        break;
      }
      case 'rice_noodle': {
        bed(tone(color, -0.24), 0.114, 0.086, 0.03);
        for (let i = 0; i < 8; i++) {
          const k = i - 3.5;
          add(inked(riceNoodleGeo, i % 2 ? color : alt, 0.004), k * 0.004, 0.03 + (i % 3) * 0.008, k * 0.024, k * 0.09, 0, 0.04, 1.1);
        }
        break;
      }
      case 'hefen': {
        bed(tone(color, -0.24), 0.112, 0.086, 0.028);
        for (let i = 0; i < 5; i++) {
          const k = i - 2;
          add(inked(hefenGeo, i % 2 ? color : alt, 0.005), k * 0.012, 0.03 + i * 0.007, k * 0.034, k * 0.2, 0, 0.04, 1.25);
        }
        break;
      }
      case 'huibing': {
        bed(tone(color, -0.2), 0.112, 0.086, 0.03);
        for (const [x, z, a, i] of spots(9, 0.03, 2.2)) add(inked(huibingGeo, i % 3 ? color : dark, 0.006), x, 0.032 + (i % 4) * 0.006, z, a * 1.9, 0, 0.12, 1.3);
        break;
      }
      case 'rice_cake': {
        bed(tone(color, -0.24), 0.112, 0.086, 0.024);
        for (let i = 0; i < 6; i++) {
          const k = i - 2.5;
          add(inked(riceCakeGeo, i % 2 ? color : alt, 0.006), k * 0.036, 0.022 + (i % 2) * 0.016, ((i % 3) - 1) * 0.03, k * 0.5, 0.35, 0.1, 1);
        }
        break;
      }
      case 'egg': {
        const shell = new THREE.SphereGeometry(0.05, 14, 10);
        shell.scale(1, 1.22, 1);
        for (const [x, y, z, ry] of [[-0.055, 0.01, 0.012, 0.4], [0.05, 0.014, -0.022, -0.5], [0.004, 0.016, 0.046, 1.3]]) {
          const egg = add(inked(shell, '#fdf3dc', 0.007), x, 0.04 + y, z, ry, 1.35, 0, 1);
          const shine = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat('#ffffff'));
          shine.scale.set(1, 0.5, 1);
          shine.position.set(0, 0.012, -0.048);
          egg.add(shine);
        }
        break;
      }
      case 'greens': {
        for (let i = 0; i < 6; i++) {
          const k = i - 2.5;
          add(inked(stemGeo, i % 2 ? color : lite), k * 0.012, 0.02 + (i % 3) * 0.012, k * 0.028, k * 0.45 + (i % 2), 0, 0.08, 1);
        }
        const leaf = new THREE.SphereGeometry(0.05, 10, 8);
        leaf.scale(1, 0.3, 0.6);
        for (let i = 0; i < 3; i++) add(inked(leaf, dark), (i - 1) * 0.07, 0.05 + i * 0.006, i % 2 ? 0.03 : -0.03, i * 1.1, 0.15, 0.1, 1);
        break;
      }
      case 'sprout': {
        for (let i = 0; i < 6; i++) {
          const k = i - 2.5;
          add(inked(sproutGeo, i % 2 ? color : alt, 0.0035), k * 0.008, 0.018 + (i % 3) * 0.011, k * 0.028, k * 0.5, 0, 0.1, 1.1);
        }
        break;
      }
      case 'tomato': {
        for (const [x, z, a, i] of spots(6, 0.036)) add(inked(wedgeGeo, i % 2 ? color : lite, 0.007), x, 0.026 + (i % 3) * 0.012, z, a * 1.7, 1.35, 0, 1);
        break;
      }
      case 'ham': case 'sausage': case 'pork': case 'beef': {
        const wide = id === 'pork' || id === 'beef';
        for (const [x, z, a, i] of spots(6, 0.034)) {
          const piece = add(inked(sliceGeo, color, 0.007), x, 0.016 + (i % 3) * 0.013, z, a, wide ? 0.18 : 0.32, 0.1, wide ? 1.12 : 1);
          const mark = wide
            ? new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.004, 0.016), mat(id === 'pork' ? '#f7ddd3' : lite))
            : new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 12), mat(lite));
          mark.position.y = 0.0115;
          piece.add(mark);
        }
        break;
      }
      case 'shrimp': {
        for (const [x, z, a, i] of spots(5, 0.038)) add(inked(shrimpGeo, i % 2 ? color : lite), x, 0.02 + (i % 3) * 0.01, z, a * 1.3, Math.PI * 0.5, 0, 1.1);
        break;
      }
      case 'tofu': {
        for (const [x, z, a, i] of spots(7, 0.034)) {
          const cube = add(inked(cubeGeo, color, 0.007), x, 0.03 + (i % 3) * 0.009, z, a, 0.1, 0.1, 0.8);
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.04), mat(lite));
          top.position.y = 0.029;
          cube.add(top);
        }
        break;
      }
      case 'scallion_garlic': {
        for (const [x, z, a, i] of spots(7, 0.034)) add(inked(ringGeo, i % 2 ? color : lite), x, 0.014 + (i % 3) * 0.01, z, a, Math.PI * 0.5, 0, 1);
        const garlic = new THREE.SphereGeometry(0.026, 8, 6);
        for (let i = 0; i < 4; i++) add(inked(garlic, '#fbf3df'), (i - 1.5) * 0.05, 0.03, i % 2 ? 0.04 : -0.04, i, 0.4, 0.2, 1);
        break;
      }
      case 'dark_soy': case 'oyster_sauce': case 'chili_oil': {
        // A sauce is a glossy surface, not a pile of lumps.
        const sheen = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), mat(tone(color, 0.2)));
        sheen.rotation.x = -Math.PI * 0.5;
        sheen.scale.set(1.25, 0.8, 1);
        sheen.position.set(-0.02, 0.004, 0.005);
        const dashGeo = new THREE.BoxGeometry(0.05, 0.004, 0.012);
        const dashA = new THREE.Mesh(dashGeo, mat('#ffffff'));
        dashA.position.set(-0.05, 0.007, -0.03);
        const dashB = new THREE.Mesh(dashGeo, mat('#ffffff'));
        dashB.position.set(0.045, 0.007, 0.035);
        dashB.scale.set(0.6, 1, 1);
        group.add(sheen, dashA, dashB);
        if (id === 'chili_oil') {
          const flake = new THREE.BoxGeometry(0.03, 0.006, 0.014);
          for (const [x, z, a] of spots(7, 0.036)) add(inked(flake, '#8f1f1a', 0.005), x, 0.008, z, a * 2.3, 0, 0, 1);
        }
        break;
      }
      case 'thirteen_spice': case 'cumin': {
        const b = bed(color, 0.104, 0.08, 0.044);
        const speck = new THREE.SphereGeometry(0.011, 6, 5);
        for (const [x, z, , i] of spots(8, 0.03)) add(new THREE.Mesh(speck, mat(i % 2 ? dark : lite)), x, domeY(x, z, b.rx, b.rz, b.h) + 0.004, z, 0, 0, 0, 1);
        break;
      }
      default: {
        for (const [x, z, a, i] of spots(6, 0.034)) add(inked(roundGeo, i % 2 ? color : lite), x, 0.02 + (i % 3) * 0.012, z, a, 0.3, 0.2, 0.9);
        break;
      }
    }
    return group;
  }
  function createTrayModel(item, parent, color, count) {
    if (!count) {
      const empty = new THREE.Group();
      parent.add(empty);
      return empty;
    }
    const model = buildTrayFood(item, color, count >= 6 ? 'pile' : 'carry');
    parent.add(model);
    return model;
  }
  // Seasoning boxes carry a small spoon resting on the rim with a little of the
  // seasoning in it, so the two racks read as different tools.
  function buildSeasoningSpoon(color) {
    const spoon = new THREE.Group();
    const bowlGeo = new THREE.SphereGeometry(0.05, 14, 10);
    bowlGeo.scale(1.15, 0.38, 0.92);
    const scoopGeo = new THREE.SphereGeometry(0.05, 12, 8);
    scoopGeo.scale(0.9, 0.3, 0.7);
    const scoop = inked(scoopGeo, color, 0.006);
    scoop.position.y = 0.012;
    const neckGeo = new THREE.CylinderGeometry(0.01, 0.013, 0.07, 10);
    neckGeo.rotateZ(Math.PI * 0.5);
    const neck = inked(neckGeo, '#9aa7ad', 0.005);
    neck.position.set(0.075, 0.004, 0);
    const gripGeo = new THREE.CylinderGeometry(0.014, 0.019, 0.2, 12);
    gripGeo.rotateZ(Math.PI * 0.5);
    const grip = inked(gripGeo, '#d9954a', 0.005);
    grip.position.set(0.2, 0.006, 0);
    const cap = inked(new THREE.SphereGeometry(0.021, 10, 8), '#e8a95c', 0.005);
    cap.position.set(0.3, 0.006, 0);
    spoon.add(inked(bowlGeo, '#dfe6e8', 0.007), scoop, neck, grip, cap);
    return spoon;
  }

  function trayFill(item, enabled) {
    if (!enabled || !item) return '#b9c0c4';
    const id = item.id || '';
    if (id === 'dark_soy' || id === 'oyster_sauce' || id === 'chili_oil') return foodColor(item);
    return '#' + new THREE.Color(foodColor(item)).lerp(new THREE.Color('#ffffff'), 0.5).getHexString();
  }

  const trayGroups = [];
  const trayItems = new Map();
  function makeTray(entry, slot, groupName) {
    const item = entry?.item || null;
    const enabled = entry?.enabled !== false;
    if (!item || !enabled) return;
    const tg = new THREE.Group();
    const positions = TRAY_SLOTS[groupName] || TRAY_SLOTS.ingredients;
    const p = positions[slot % positions.length];
    const inwardOffset = groupName === 'ingredients' ? TRAY_INWARD_OFFSET : -TRAY_INWARD_OFFSET;
    tg.position.set(p[0] + inwardOffset, p[1], p[2]);
    tg.rotation.set(TRAY_TILT, 0, 0);
    tg.scale.setScalar(TRAY_SCALE);
    const baseColor = foodColor(item);
    // Steel prep box: pale top, mid front, darker flanks, all inside one ink outline.
    const W = 0.32, H = 0.086, D = 0.27, T = 0.015;
    const boxMats = [
      mat('#8fa0a8'), mat('#8fa0a8'),
      mat('#d9e1e4'), mat('#6f7f87'),
      mat('#aab9c0'), mat('#93a3ab')
    ];
    const trayFrame = new THREE.Mesh(new THREE.BoxGeometry(W + T * 2, H + T * 2, D + T * 2), outline());
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), boxMats);
    const wellInk = new THREE.Mesh(new THREE.BoxGeometry(0.274, 0.004, 0.224), mat('#5b6970'));
    wellInk.position.y = H / 2 + 0.001;
    const trayIn = new THREE.Mesh(new THREE.BoxGeometry(0.256, 0.006, 0.206), mat(trayFill(item, enabled)));
    trayIn.position.y = H / 2 + 0.003;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.007, 0.004), mat('#ffffff'));
    dash.position.set(-0.085, H / 2 - 0.016, D / 2 + 0.002);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.004), mat('#d8574a'));
    mark.position.set(0.105, H / 2 - 0.03, D / 2 + 0.002);
    tg.add(trayFrame, trayBase, wellInk, trayIn, dash, mark);
    const food = createTrayModel(item, tg, baseColor, item ? (item.id === 'rice' ? 9 : 6) : 0);
    food.position.y = H / 2 + 0.006;
    if (groupName === 'seasonings' && enabled && item) {
      const liquid = item.id === 'dark_soy' || item.id === 'oyster_sauce' || item.id === 'chili_oil';
      const spoon = buildSeasoningSpoon(baseColor);
      spoon.position.set(-0.05, H / 2 + (liquid ? 0.03 : 0.055), 0.014);
      spoon.rotation.set(0, 0.55, 0.24);
      tg.add(spoon);
    }
    tg.userData = { item, enabled, pop: 0, food, baseScale: TRAY_SCALE };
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
  // Set down beside the wok, not inside it: the plate used to sit in the pan's front
  // rim and the spatula crossed straight through it.
  servingGroup.position.set(0, 0.22, 1.52);
  servingGroup.visible = false;
  kitchen.add(servingGroup);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.39, 0.06, 32), mat('#f3efe4'));
  plate.position.y = 0.02;
  const plateInk = new THREE.Mesh(new THREE.CylinderGeometry(0.492, 0.42, 0.092, 32), outline());
  plateInk.position.y = 0.02;
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.02, 8, 32), mat('#9d7750'));
  plateRim.rotation.x = Math.PI * 0.5;
  plateRim.position.y = 0.055;
  servingGroup.add(plateInk, plate, plateRim);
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
  const nextGrabAt = { L: 0, R: 0 };
  function spawnGrab(item, side) {
    if (!item || !trayItems.has(item.id)) return;
    const tray = trayItems.get(item.id);
    const carry = createTrayModel(item, kitchen, foodColor(item), 3);
    const trayPos = tray.position;
    // The paw is chosen by which rack the box sits in, so an arm never crosses the body.
    const sideKey = trayPos.x < 0 ? 'L' : 'R';
    carry.position.set(trayPos.x, trayPos.y + 0.1 * TRAY_SCALE, trayPos.z);
    carry.visible = false;
    const cookingDrop = new THREE.Vector3(0, WOK_Y + 0.24, 0.13);
    const source = new THREE.Vector3(trayPos.x, trayPos.y + 0.1 * TRAY_SCALE, trayPos.z);
    const now = performance.now();
    // Milliseconds, matching performance.now(): long enough for the paw to visibly
    // reach the box, carry the food to the wok and travel back.
    const duration = 560;
    // Rapid key presses must not build an endless queue of grabs on one side.
    const startAt = Math.max(now, Math.min(nextGrabAt[sideKey], now + duration));
    nextGrabAt[sideKey] = startAt + duration;
    grabItems.push({ item, tray, side: sideKey, carry, source, target: cookingDrop, startAt, duration, t: 0, picked: false, dropped: false });
  }

  const state = {
    panX: 0, panZ: 0, panTargetX: 0, panTargetZ: 0,
    dragX: 0, dragZ: 0,
    pawAway: { L: false, R: false },
    tossPose: { lift: 0, tiltX: 0, tossZ: 0, pulse: 0 },
    flameBoost: 0, stirStart: -1, stirSide: 'L', stirPhase: 0, stirred: true, stirOnly: true,
    tossStart: -1, tossDur: 900, tossAmp: 1, tossThrow: 3.7, launchAt: 0, launched: true,
    lastTossAt: 0, lastKeySide: false, gazeUntil: 0, nodBoost: 0
  };
  // A toss is a real pan motion: push it forward, flick it back, and the food leaves
  // the bowl, hangs at the cat's chin and falls back in. The heavy gear throws higher
  // and takes longer, so the two gears read differently at a glance.
  const TOSS_GEARS = {
    light: { dur: 900, amp: 1.0, throw: 3.7, steam: 3 },
    heavy: { dur: 1150, amp: 1.42, throw: 4.6, steam: 6 }
  };
  function triggerToss(heavy = false) {
    // The pan only flips while the left paw is on its handle.
    if (state.pawAway.L) return false;
    const now = performance.now();
    const gear = heavy ? TOSS_GEARS.heavy : TOSS_GEARS.light;
    state.lastTossAt = now;
    wake(now);
    state.tossStart = now;
    state.tossDur = gear.dur;
    state.tossAmp = gear.amp;
    state.tossThrow = gear.throw;
    state.launchAt = now + gear.dur * 0.22;
    state.launched = false;
    state.flameBoost = heavy ? 1 : 0.78;
    spawnSteam(gear.steam);
    callbacks.onToss?.(heavy);
    return true;
  }
  // The food leaves at the flick, not at the press: it has to be thrown while the pan
  // is still kicking back, otherwise it would only slide along the wall.
  function launchFood() {
    const now = performance.now();
    for (const record of foodRecords) {
      const body = record.body;
      const angle = Math.atan2(body.position.z, body.position.x);
      body.wakeUp();
      body.linearDamping = 0.04;
      record.airborne = true;
      record.airUntil = now + 1700;
      body.velocity.y = state.tossThrow * (0.9 + Math.random() * 0.22);
      body.velocity.x = -Math.cos(angle) * 0.2 + (Math.random() - 0.5) * 0.16;
      body.velocity.z = -Math.sin(angle) * 0.2 + (Math.random() - 0.5) * 0.16;
      body.angularVelocity.set((Math.random() - 0.5) * 3.4, (Math.random() - 0.5) * 3.4, (Math.random() - 0.5) * 3.4);
    }
  }
  function triggerKey(item, fromLeft, stirOnly) {
    if (!stirOnly && (typeof item === 'boolean' || item == null)) {
      fromLeft = item;
      item = null;
    }
    const now = performance.now();
    wake(now);
    // The shared cat keeps its typing-speed mood behind the keyboard option, which this
    // scene switches off, so the same counter is fed here: type fast and it still frowns.
    S.lastKey = now;
    S.rate = Math.min(12, (S.rate || 0) + 1);
    state.lastKeySide = !state.lastKeySide;
    const left = typeof fromLeft === 'boolean' ? fromLeft : state.lastKeySide;
    state.stirSide = left ? 'L' : 'R';
    state.stirStart = now;
    state.stirred = false;
    // 加菜的那一下只让铲子把新食材拨进锅里，锅里的菜不能被抛起来
    state.stirOnly = !!stirOnly;
    state.flameBoost = Math.min(1, state.flameBoost + 0.25);
    state.gazeUntil = now + 380;
    // 纯翻炒（食材都已下锅）时不去抓菜，两只爪子留在原位，铲子才能完整地划一遍
    if (stirOnly) return;
    const chosen = item || currentBatch?.staple;
    if (chosen) spawnGrab(chosen, left ? 'left' : 'right');
  }
  // 翻炒：锅里的食材被铲子拨动，绕着锅心转起来并翻个身
  function stirFood() {
    const now = performance.now();
    for (const record of foodRecords) {
      const body = record.body;
      const x = body.position.x, z = body.position.z, r = Math.hypot(x, z) || 1;
      const k = 1.0 + Math.random() * 0.5;
      body.wakeUp();
      body.linearDamping = 0.22;
      record.airborne = true;
      record.airUntil = now + 900;
      body.velocity.x += (-z / r) * k + (Math.random() - 0.5) * 0.35;
      body.velocity.z += (x / r) * k + (Math.random() - 0.5) * 0.35;
      // 连按翻炒时竖直速度不能一直叠加，否则食材会被越颠越高、直接飞出锅外
      body.velocity.y = Math.min(1.9, Math.max(0, body.velocity.y) * 0.5 + 1.1 + Math.random() * 0.6);
      body.angularVelocity.set((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
    }
    spawnSteam(2);
  }
  function setPointer(nx, ny) {
    state.panTargetX = Math.max(-0.2, Math.min(0.2, nx * 0.17));
    state.panTargetZ = Math.max(-0.1, Math.min(0.1, -ny * 0.1));
    if (catApi.setPointerNdc) catApi.setPointerNdc(nx, ny);
  }
  // Mouse toss: the pan follows the hand while it is held, and a quick pull back
  // toward where the push started flips the food. A slow drag does nothing.
  const drag = { on: false, x0: 0, y0: 0, x: 0, y: 0, peak: 0, px: 0, py: 0, samples: [] };
  function wokDragStart(nx, ny) {
    // A paw that is off the handle cannot carry the pan.
    if (state.pawAway.L) { drag.on = false; return false; }
    drag.on = true;
    drag.x0 = drag.x = nx;
    drag.y0 = drag.y = ny;
    drag.peak = 0;
    drag.px = drag.py = 0;
    drag.samples = [{ x: nx, y: ny, t: performance.now() }];
    return true;
  }
  function wokDragMove(nx, ny) {
    if (!drag.on) return;
    const now = performance.now();
    drag.samples.push({ x: nx, y: ny, t: now });
    if (drag.samples.length > 32) drag.samples.shift();
    drag.x = nx;
    drag.y = ny;
    const out = Math.hypot(nx - drag.x0, ny - drag.y0);
    if (out > drag.peak) {
      drag.peak = out;
      drag.px = (nx - drag.x0) / out;
      drag.py = (ny - drag.y0) / out;
    }
    state.dragX = Math.max(-0.34, Math.min(0.34, (nx - drag.x0) * 0.9));
    state.dragZ = Math.max(-0.24, Math.min(0.24, -(ny - drag.y0) * 0.6));
  }
  function wokDragEnd() {
    if (!drag.on) return false;
    drag.on = false;
    state.dragX = 0;
    state.dragZ = 0;
    // Speed is read over the last 150ms, not from the final event: a hand often
    // settles for a frame before it lets go.
    const now = performance.now();
    let ref = drag.samples[0];
    for (let i = drag.samples.length - 1; i >= 0; i--) {
      if (now - drag.samples[i].t > 150) break;
      ref = drag.samples[i];
    }
    const span = Math.max(30, now - ref.t);
    const vx = (drag.x - ref.x) / span * 1000;
    const vy = (drag.y - ref.y) / span * 1000;
    const back = -(vx * drag.px + vy * drag.py);
    const distance = Math.hypot(drag.x - drag.x0, drag.y - drag.y0);
    if (drag.peak < 0.07 || distance > drag.peak * 0.8 || back < 0.7) return false;
    triggerToss(back > 2.2 || drag.peak > 0.34);
    return true;
  }
  // Hit-test the shared cat in client pixels: the tail, the head and the nose.
  function catCanvasRect(host) {
    const el = host?.querySelector?.('canvas') || host || document.querySelector('canvas');
    const rect = el?.getBoundingClientRect?.();
    return rect && rect.width && rect.height ? rect : null;
  }
  // Hit-test the shared cat in client pixels: the tail, the nose and the head.
  function hitPart(clientX, clientY, host) {
    const rect = catCanvasRect(host);
    if (!rect) return null;
    const lx = (clientX - rect.left) / rect.width * 420;
    const ly = (clientY - rect.top) / rect.height * 340;
    if (catApi.tailAt?.(lx, ly)) return 'tail';
    if (catApi.noseAt?.(lx, ly)) return 'nose';
    if (catApi.headSideAt?.(clientX, clientY)) return 'head';
    return null;
  }
  // Hit-test the pan itself, so a press on the wok can start a mouse toss.
  const pickRay = new THREE.Raycaster();
  const pickAt = new THREE.Vector2();
  function hitWok(clientX, clientY, host) {
    const rect = catCanvasRect(host);
    if (!rect) return false;
    pickAt.set((clientX - rect.left) / rect.width * 2 - 1, -((clientY - rect.top) / rect.height * 2 - 1));
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    pickRay.setFromCamera(pickAt, camera);
    return pickRay.intersectObject(wokGroup, true).length > 0;
  }
  function poke(part) {
    const now = performance.now();
    wake(now);
    if (part === 'tail') catApi.anger?.();
    else if (part === 'head') catApi.petHappy?.(1700);
    else if (part === 'nose') catApi.slowBlink?.();
  }
  function setBatch(batch) { currentBatch = batch || null; }
  function setCookLevel(value) { cookLevel = Math.max(0, Math.min(1, Number(value) || 0)); }
  function setWok(id) {
    const cream = id === 'cream_wok';
    wokSurfaceMat.color.set(cream ? '#d8c7ab' : '#6f8591');
    wokInner.material.color.set(cream ? '#c4b294' : '#5f7481');
    wokRim.material.color.set(cream ? '#efe4d0' : '#b3c3ca');
    handleGrip.setWood(cream ? '#c98f4e' : '#d9954a');
  }
  function setSpatula(id) {
    const woodenBlade = id === 'wood_spatula';
    spatBlade.material.color.set(woodenBlade ? '#cfa373' : '#dfe6e8');
    spatNeck.material.color.set(woodenBlade ? '#b98a5c' : '#9aa7ad');
    spatGrip.setWood(woodenBlade ? '#a86f3c' : '#d9954a');
  }
  function setSteam(enabled) { if (enabled) spawnSteam(5); }
  function stir(item, side) { triggerKey(item, side === 'left', !item); return trayItems.get(item?.id)?.position || null; }

  function addPhysicsFood(item, x, y, z, count) {
    for (let i = 0; i < count; i++) {
      if (foodRecords.length > 52) {
        const old = foodRecords.shift();
        physics.removeBody(old.body);
        foodGroup.remove(old.mesh);
        old.mesh.material.dispose();
      }
      const mesh = makeFoodPiece(item, i, foodGroup, 1.85 + Math.random() * 0.5);
      mesh.position.set(x + (Math.random() - 0.5) * 0.24, y + Math.random() * 0.1, z + (Math.random() - 0.5) * 0.20);
      const radius = item?.id === 'rice' ? 0.05 : 0.078;
      const body = new CANNON.Body({
        mass: item?.id === 'rice' ? 0.03 : 0.06,
        material: foodMaterial,
        linearDamping: 0.54,
        angularDamping: 0.72,
        allowSleep: true,
        sleepSpeedLimit: 0.1,
        sleepTimeLimit: 0.45
      });
      body.addShape(new CANNON.Sphere(radius));
      body.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
      body.velocity.set((Math.random() - 0.5) * 0.035, -0.04 - Math.random() * 0.035, (Math.random() - 0.5) * 0.035);
      body.angularVelocity.set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8);
      physics.addBody(body);
      foodRecords.push({ mesh, body, baseColor: new THREE.Color(foodColor(item)), cookedColor: new THREE.Color('#9b633c') });
    }
  }
  function toss(count) { return triggerToss(Number(count) >= 3); }
  function clearFood() {
    for (const record of foodRecords.splice(0)) {
      physics.removeBody(record.body);
      foodGroup.remove(record.mesh);
      record.mesh.material.dispose();
    }
  }
  // 成品摆盘：按这一锅实际用的食材摆出来，让菜名一眼能对上——
  // 主食铺成一座小山（米粒 / 面卷 / 宽粉 / 年糕片），调料给底色上味并撒点缀，配料按种类分组摆在面上。
  // 底座（酱汁）压得比较扁：太高太陡的话，薄的主食件会整片陷进去，只看得见顶上一小撮。
  const BED_RX = 0.32, BED_RZ = 0.27, BED_H = 0.105, PLATE_Y = 0.095;
  const bedTop = (x, z) => BED_H * Math.sqrt(Math.max(0, 1 - (x * x) / (BED_RX * BED_RX) - (z * z) / (BED_RZ * BED_RZ)));
  // 底座表面上的点和法线：主食件要沿法线抬起来、贴着坡面躺平，才不会被底座吃掉
  const bedPoint = (x, z) => {
    const y = bedTop(x, z);
    const nx = x / (BED_RX * BED_RX), ny = y / (BED_H * BED_H), nz = z / (BED_RZ * BED_RZ);
    const len = Math.hypot(nx, ny, nz) || 1;
    return { y, nx: nx / len, ny: ny / len, nz: nz / len };
  };
  const UP = new THREE.Vector3(0, 1, 0);
  const AXIS_X = new THREE.Vector3(1, 0, 0);
  // 番茄角、虾仁、葱花圈这类立着的片/环，要放平才认得出形状
  const FLAT_X = { tomato: -Math.PI / 2, shrimp: -Math.PI / 2, scallion_garlic: -Math.PI / 2 };
  // 调料给主食上色的力度：酱油发褐、辣油发红、孜然十三香发黄
  const SEASON_TINT = { dark_soy: 0.4, oyster_sauce: 0.34, chili_oil: 0.3, cumin: 0.22, thirteen_spice: 0.22 };
  // 主食按各自的形态摆：米粒一粒粒看得见、泡面卷着盘、粉干细长成束、河粉宽片、年糕斜插。
  // 全部刷成招牌色的话，米饭、面条、粉干看起来都是同一坨，所以只按比例往招牌色靠，形状和本色都留着。
  // thick = 这个件自己的半厚度（再乘尺寸），沿法线抬这么多才刚好压在底座上。
  const STAPLE_PLATE = {
    rice: { geo: 'riceGrain', count: 80, size: 0.95, ink: 0.005, tint: 0.34, yaw: 'scatter', tilt: 0.3, thick: 0.027 },
    instant_noodle: { geo: 'noodleGeo', count: 40, size: 1.3, ink: 0.006, tint: 0.44, yaw: 'swirl', tilt: 0.12, thick: 0.02 },
    rice_noodle: { geo: 'fenGanGeo', count: 48, size: 1.2, ink: 0.004, tint: 0.42, yaw: 'bundle', tilt: 0.08, thick: 0.012 },
    hefen: { geo: 'hefenGeo', count: 24, size: 1.3, ink: 0.005, tint: 0.44, yaw: 'swirl', tilt: 0.1, thick: 0.012 },
    huibing: { geo: 'huibingGeo', count: 28, size: 1.3, ink: 0.006, tint: 0.42, yaw: 'scatter', tilt: 0.14, thick: 0.009 },
    rice_cake: { geo: 'riceCakeGeo', count: 20, size: 1.15, ink: 0.006, tint: 0.48, yaw: 'scatter', tilt: 0.35, thick: 0.009 }
  };
  const TOP_COUNT = { greens: 4, sprout: 4, tofu: 3 };

  function makeServedMeal(recipe, batch) {
    for (const child of [...servingGroup.children]) {
      if (child !== plate && child !== plateRim && child !== plateInk) {
        servingGroup.remove(child);
        child.traverse?.(node => { if (node.material?.dispose) node.material.dispose(); });
      }
    }
    const staple = batch?.staple || { id: 'rice', name: '米饭', color: '#fbf6ea' };
    const ingredients = batch?.ingredients || [];
    const seasonings = batch?.seasonings || [];

    // 底色：有菜谱就直接用菜谱的招牌色（每道菜都挑过，川湘的菜就该是红的），
    // 没有菜谱再按主食本色 + 调料上色。几种颜色混在一起会发灰发褐，看着没食欲。
    const base = new THREE.Color(recipe?.plateColor || foodColor(staple));
    if (!recipe?.plateColor) {
      for (const s of seasonings) {
        const k = SEASON_TINT[s.id];
        if (k) base.lerp(new THREE.Color(foodColor(s)), k);
      }
    }

    const dishBase = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mat('#' + base.getHexString())
    );
    dishBase.scale.set(BED_RX, BED_H, BED_RZ);
    dishBase.position.y = PLATE_Y;
    servingGroup.add(dishBase);

    // 主食小山：按主食自己的形态铺满整个面，每件都带描边和明暗三档，才认得出是米、是面还是粉
    const spec = STAPLE_PLATE[staple.id] || STAPLE_PLATE.rice;
    const geo = spec.geo === 'riceGrain' ? riceGrain
      : spec.geo === 'noodleGeo' ? noodleGeo
      : spec.geo === 'fenGanGeo' ? fenGanGeo
      : spec.geo === 'hefenGeo' ? hefenGeo
      : spec.geo === 'huibingGeo' ? huibingGeo
      : riceCakeGeo;
    const mid = '#' + new THREE.Color(foodColor(staple)).lerp(base, spec.tint).getHexString();
    const lite = tone(mid, 0.22), dark = tone(mid, -0.2);
    const put = (x, z, lift, ry, jitter, size, color) => {
      const p = bedPoint(x, z);
      const mesh = inked(geo, color, spec.ink);
      mesh.position.set(x + p.nx * lift, PLATE_Y + p.y + p.ny * lift, z + p.nz * lift);
      mesh.scale.setScalar(size);
      // 先在件自己的平面里转（yaw），再整体倒向坡面法线，最后加一点随机歪斜
      mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(p.nx, p.ny, p.nz));
      mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry));
      mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, jitter));
      servingGroup.add(mesh);
    };
    const total = spec.count, bottom = Math.round(total * 0.62);
    for (let i = 0; i < total; i++) {
      const top = i >= bottom;
      const k = top ? (i - bottom) / Math.max(1, total - bottom) : i / bottom;
      const a = i * 2.399;
      const r = (top ? 0.17 : 0.27) * Math.sqrt(k * 0.94 + 0.06);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.84;
      const j1 = ((i * 37) % 11) / 11 - 0.5, j2 = ((i * 53) % 7) / 7 - 0.5;
      const ry = spec.yaw === 'swirl' ? -a - Math.PI / 2 + j1 * 0.5
        : spec.yaw === 'bundle' ? 0.55 + j1 * 0.6
        : a * 1.7 + j1;
      const size = spec.size * (top ? 0.94 : 1);
      put(x, z, spec.thick * size + 0.004 + (top ? 0.02 : 0), ry, j2 * spec.tilt, size,
        i % 3 === 0 ? lite : i % 3 === 1 ? mid : dark);
    }

    // 配料：按种类分块摆在面上，平躺着才认得出形状
    ingredients.forEach((item, i) => {
      const center = (i / ingredients.length) * Math.PI * 2 + 0.5;
      const count = TOP_COUNT[item.id] || 3;
      for (let j = 0; j < count; j++) {
        const a = center + (j - (count - 1) / 2) * 0.62;
        const r = 0.15 + (j % 2) * 0.06;
        const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
        const piece = makeFoodPiece(item, j, servingGroup, 1.4);
        piece.rotation.set(FLAT_X[item.id] || 0, a + j * 1.3, 0);
        const p = bedPoint(x, z);
        piece.position.set(x + p.nx * 0.07, PLATE_Y + p.y + p.ny * 0.07, z + p.nz * 0.07);
      }
    });

    // 调料点缀：葱花圈、辣油红点、香料碎（酱油和蚝油只上色，不摆件）
    for (const s of seasonings) {
      const id = s.id;
      if (id === 'dark_soy' || id === 'oyster_sauce') continue;
      const ring = id === 'scallion_garlic';
      const size = ring ? 0.95 : id === 'chili_oil' ? 0.45 : 0.3;
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047 + id.length * 0.7, r = 0.05 + (j % 3) * 0.075;
        const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
        const speck = makeFoodPiece({ id: ring ? 'scallion_garlic' : 'dot', color: foodColor(s) }, j, servingGroup, size);
        speck.rotation.set(ring ? -Math.PI / 2 : 0, a, 0);
        const p = bedPoint(x, z);
        speck.position.set(x + p.nx * 0.095, PLATE_Y + p.y + p.ny * 0.095, z + p.nz * 0.095);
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
  function getServedLabelPosition() {
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(servingGroup);
    if (bounds.isEmpty()) return { x: 0.5, y: 0.84 };
    const min = bounds.min, max = bounds.max;
    const corners = [
      [min.x, min.y, min.z], [min.x, min.y, max.z], [min.x, max.y, min.z], [min.x, max.y, max.z],
      [max.x, min.y, min.z], [max.x, min.y, max.z], [max.x, max.y, min.z], [max.x, max.y, max.z]
    ];
    let left = 1, right = 0, bottom = 0;
    for (const [x, y, z] of corners) {
      const point = new THREE.Vector3(x, y, z).project(camera);
      left = Math.min(left, (point.x + 1) * 0.5);
      right = Math.max(right, (point.x + 1) * 0.5);
      bottom = Math.max(bottom, (1 - point.y) * 0.5);
    }
    return { x: (left + right) * 0.5, y: Math.min(0.94, bottom + 0.018) };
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
    const map = { none: 'none', chef: 'chefhat', pumpkin: 'egg' };
    catApi?.setOptions?.({ accessory: map[id] || id || 'chefhat' });
  }
  function setStowed(stowed) {
    kitchen.visible = !stowed;
    state.isStowed = !!stowed;
  }

  const tempWorld = new THREE.Vector3();
  const tempCat = new THREE.Vector3();
  // A paw never stretches further than a real arm: far trays are reached for, not touched.
  const clampReach = (v, side) => {
    const cp = cat.position, s = cat.scale.x;
    const sx = (side === 'L' ? -0.44 : 0.44) * s + cp.x, sy = 1.24 * s + cp.y, sz = 0.10 * s + cp.z;
    const dx = v.x - sx, dy = v.y - sy, dz = v.z - sz;
    const dist = Math.hypot(dx, dy, dz), max = 1.96 * (s / 0.8);
    if (dist > max) {
      const k = max / dist;
      v.set(sx + dx * k, sy + dy * k, sz + dz * k);
    }
    return v;
  };
  catApi.setWokBridge((t, dt) => {
    applyView();
    // The whole kitchen - trays, seasonings and cookware - folds away while the cat
    // sleeps and comes back the moment it wakes. Stowing hides it too.
    const asleep = !!S.sleepAt && t > S.sleepAt;
    if (state.isStowed || dragging || asleep) {
      kitchen.visible = false;
      wokTargets.L = null;
      wokTargets.R = null;
      return;
    }
    kitchen.visible = true;
    const d = Math.min(0.045, dt || 0.016);
    // A prop only moves while its paw is on it: the left paw holds the wok handle and the
    // right paw holds the spatula, so a paw that has left to fetch an ingredient leaves
    // its tool exactly where it was.
    let awayL = false, awayR = false;
    for (const g of grabItems) {
      if (t < g.startAt) continue;
      if (g.side === 'L') awayL = true; else awayR = true;
    }
    state.pawAway.L = awayL;
    state.pawAway.R = awayR;
    if (!awayL) {
      state.panX += (state.panTargetX - state.panX) * Math.min(1, d * 10);
      state.panZ += (state.panTargetZ - state.panZ) * Math.min(1, d * 10);
    }
    // Toss timeline: 0-22% pushes the pan forward and dips the near rim, 22-64% flicks
    // it back so the far rim kicks up, then a damped wobble while the food lands. The
    // pose is held while the paw is away, so nothing jumps when it comes back.
    if (state.tossStart >= 0 && !awayL) {
      const u = (t - state.tossStart) / state.tossDur;
      if (u >= 1.7) {
        state.tossStart = -1;
        state.tossPose.lift = state.tossPose.tiltX = state.tossPose.tossZ = state.tossPose.pulse = 0;
      } else {
        const amp = state.tossAmp;
        const push = u < 0.22 ? Math.sin(u / 0.22 * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.22) / 0.16);
        const pull = Math.sin(Math.max(0, Math.min(1, (u - 0.22) / 0.42)) * Math.PI);
        const settle = u > 0.64 ? Math.exp(-(u - 0.64) * 5.5) * Math.sin((u - 0.64) * 16) : 0;
        state.tossPose.tossZ = (push * 0.13 - pull * 0.1) * amp;
        state.tossPose.tiltX = (push * 0.11 - pull * 0.3 - settle * 0.09) * amp;
        state.tossPose.lift = (pull * 0.17 + Math.max(0, settle) * 0.05) * amp;
        state.tossPose.pulse = pull;
        if (!state.launched && t >= state.launchAt) { state.launched = true; launchFood(); }
      }
    }
    const { lift, tiltX, tossZ, pulse: tossPulse } = state.tossPose;
    const handX = state.panX + state.dragX;
    const handZ = state.panZ + state.dragZ;
    if (!awayL) {
      wokGroup.position.set(handX, WOK_Y + lift, 0.16 + handZ + tossZ);
      wokGroup.rotation.set(tiltX, 0, -handX * 0.12);
    }

    // 翻炒时间线：0-22% 铲子伸进锅里，22-72% 从锅的一侧划到另一侧，72-100% 抬起收回。
    // 划到一半时把锅里的食材拨动一圈，让翻炒一眼就能看出来。
    const STIR_DUR = 640;
    const stirU = state.stirStart < 0 ? 1 : Math.min(1, (t - state.stirStart) / STIR_DUR);
    const stirLive = state.stirStart >= 0 && stirU < 1;
    const reach = !stirLive ? 0 : stirU < 0.22 ? stirU / 0.22 : stirU > 0.72 ? Math.max(0, 1 - (stirU - 0.72) / 0.28) : 1;
    const sweep = !stirLive ? 0 : stirU < 0.22 ? 0 : stirU > 0.72 ? 1 : (stirU - 0.22) / 0.5;
    if (stirLive && state.stirOnly && !state.stirred && stirU >= 0.22) { state.stirred = true; stirFood(); }
    if (!awayR) {
      // 定位以铲头为准：握把在铲头右侧 0.845，按握把算位置的话铲头会被甩到锅外。
      // 铲头先探到一侧，再划到另一侧（按键左右交替，划的方向也交替），全程都留在锅里。
      const stirSideSign = state.stirSide === 'L' ? 1 : -1;
      const from = stirSideSign > 0 ? STIR_A : STIR_B, to = stirSideSign > 0 ? STIR_B : STIR_A;
      const mix = (a, b, k) => a + (b - a) * k;
      const tx = mix(from[0], to[0], sweep);
      const ty = mix(from[1], to[1], sweep) + 0.05 * Math.sin(sweep * Math.PI);
      const tz = mix(from[2], to[2], sweep);
      spatulaGroup.rotation.set(tiltX * 0.85 + reach * 0.18, -sweep * 0.25 * stirSideSign, reach * 0.12 - tossPulse * 0.16);
      tempBlade.copy(BLADE_LOCAL).applyQuaternion(spatulaGroup.quaternion);
      spatulaGroup.position.set(
        handX + mix(STIR_REST[0], tx, reach) - tempBlade.x,
        WOK_Y + lift + mix(STIR_REST[1], ty, reach) - tempBlade.y,
        0.16 + handZ + tossZ + mix(STIR_REST[2], tz, reach) - tempBlade.z
      );
    }
    if (stirU >= 1 && state.stirStart >= 0) state.stirStart = -1;

    state.flameBoost = Math.max(0, state.flameBoost - d * 0.8);
    for (const { tongue, spec } of flameTongues) {
      const f = Math.sin(t * 0.024 + spec.phase);
      const boost = Math.min(0.16, state.flameBoost * 0.08);
      tongue.scale.set(1 + f * 0.06, 1 + f * 0.08 + boost, 1);
    }

    physics.step(1 / 60, d, 4);
    for (const record of foodRecords) {
      const body = record.body;
      if (record.airborne) {
        // Thrown food is funnelled back over the bowl and gets its thick damping
        // back the moment it lands, so a toss can never empty the pan.
        const p = body.position;
        if (p.y > 0.1) {
          const r = Math.hypot(p.x, p.z);
          if (r > 0.36) { const k = 0.36 / r; p.x *= k; p.z *= k; body.velocity.x *= 0.35; body.velocity.z *= 0.35; }
        } else if (body.velocity.y <= 0.05 || t > record.airUntil) {
          record.airborne = false;
          body.linearDamping = 0.54;
        }
        if (p.y < -0.4) { p.set((Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3); body.velocity.set(0, 0, 0); }
      }
      record.mesh.position.set(body.position.x, body.position.y, body.position.z);
      record.mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
      record.mesh.material.color.copy(record.baseColor).lerp(record.cookedColor, cookLevel * 0.52);
    }
    for (const tray of trayGroups) {
      if (tray.userData.pop > 0) {
        tray.userData.pop = Math.max(0, tray.userData.pop - d * 5);
        const scale = (tray.userData.baseScale || 1) * (1 + tray.userData.pop * 0.15);
        tray.scale.set(scale, scale, scale);
      }
    }

    const activePaws = { L: null, R: null };
    for (let i = grabItems.length - 1; i >= 0; i--) {
      const g = grabItems[i];
      if (t < g.startAt) continue;
      g.t = Math.min(1, (t - g.startAt) / g.duration);
      const u = g.t;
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
        const count = g.item.id === 'rice' ? 6 : (g.item.id.indexOf('noodle') >= 0 ? 4 : 3);
        addPhysicsFood(g.item, worldPos.x, Math.max(0.12, worldPos.y + 0.1), worldPos.z, count);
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
      if (serveAge > 2.1) { servingGroup.visible = false; serveAge = -1; }
    }

    scene.updateMatrixWorld(true);
    handleAnchor.getWorldPosition(tempWorld);
    cat.worldToLocal(tempCat.copy(tempWorld));
    if (!wokTargets.L) wokTargets.L = new THREE.Vector3();
    if (!activePaws.L) wokTargets.L.copy(tempCat);
    else {
      tempCat.set(activePaws.L.x, activePaws.L.y, activePaws.L.z);
      kitchen.localToWorld(tempCat);
      clampReach(tempCat, 'L');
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
      clampReach(tempCat, 'R');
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
    hitPart, hitWok, poke, wokDragStart, wokDragMove, wokDragEnd, getServedLabelPosition,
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
    getServedLabelPosition: ctrl.getServedLabelPosition,
    reset: ctrl.reset,
    hitPart: ctrl.hitPart,
    hitWok: ctrl.hitWok,
    poke: ctrl.poke,
    wokDragStart: ctrl.wokDragStart,
    wokDragMove: ctrl.wokDragMove,
    wokDragEnd: ctrl.wokDragEnd,
    setDragging(value) {
      dragging = Boolean(value);
      if (dragging) kitchen.visible = false;
      applyView();
    },
    destroy: ctrl.destroy
  };
};
