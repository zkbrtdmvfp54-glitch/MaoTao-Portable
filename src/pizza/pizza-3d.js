// MAOTAO Pizza stage. The 2.0.8 7paws cat stays the shared character; this
// renderer adds only floating pizza props, the oven, and their physics.
window.attachMaoTaoPizza3D = function attachMaoTaoPizza3D(catApi, callbacks = {}) {
  const ctx = catApi?.getWokContext?.();
  if (!ctx) return null;
  const { THREE, scene, camera, cat, S, wokTargets, wake } = ctx;
  const CANNON = window.CANNON;
  if (!CANNON?.World) throw new Error('本地刚体物理引擎未载入');

  const VIEW_POS = new THREE.Vector3(0, 4.55, 7.55);
  const VIEW_LOOK = new THREE.Vector3(0, 1.22, 0.45);
  cat.position.set(-0.05, 0.08, -0.30);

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
  // Illustration style: every prop is a flat fill under a dark ink outline, with no
  // lighting gradient, so the dough, bowls and oven read like inked artwork.
  const INK = '#1b1e26';
  const mat = (color, options = {}) => {
    const flatOptions = { ...options };
    delete flatOptions.roughness;
    delete flatOptions.metalness;
    delete flatOptions.emissive;
    delete flatOptions.emissiveIntensity;
    return new THREE.MeshBasicMaterial({ color, ...flatOptions });
  };
  const back = (color = INK) => new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });

  // Domed pizza oven: stone plinth with a slab and a shelf, brick-coursed dome, arched
  // mouth, capped chimney and a live fire. Every part is a flat fill under an ink outline.
  const oven = new THREE.Group();
  oven.position.set(1.80, 0.40, -0.30);
  oven.scale.setScalar(1.7);
  kitchen.add(oven);
  const ovenBaseOut = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.215, 0.66), back());
  ovenBaseOut.position.y = 0.09;
  const ovenBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 0.62), mat('#b08f7c'));
  ovenBase.position.y = 0.09;
  const ovenSlabOut = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.065, 0.70), back());
  ovenSlabOut.position.y = 0.19;
  const ovenSlab = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.035, 0.66), mat('#dccbb8'));
  ovenSlab.position.y = 0.19;
  const ovenArch = new THREE.Mesh(new THREE.SphereGeometry(0.40, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), mat('#df9174'));
  ovenArch.scale.set(1, 0.95, 0.72);
  ovenArch.position.set(0, 0.25, -0.03);
  const ovenOut = new THREE.Mesh(new THREE.SphereGeometry(0.408, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), back());
  ovenOut.scale.set(1.07, 1.03, 0.86);
  ovenOut.position.copy(ovenArch.position);
  // Brick courses ride on the dome itself, so they follow its curve.
  const brickMat = mat('#c4765d');
  const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.386, 0.007, 6, 32), brickMat);
  band1.rotation.x = Math.PI * 0.5;
  band1.position.y = 0.10;
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.318, 0.007, 6, 32), brickMat);
  band2.rotation.x = Math.PI * 0.5;
  band2.position.y = 0.24;
  ovenArch.add(band1, band2);
  for (let i = 0; i < 5; i++) {
    const a = -0.62 + i * 0.31;
    const joint = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.012), brickMat);
    joint.position.set(Math.sin(a) * 0.352, 0.17, Math.cos(a) * 0.352);
    joint.rotation.y = a;
    ovenArch.add(joint);
  }
  // Arched mouth: straight jambs under a round head, with a lighter trim around it.
  const archShape = (halfW, jamb) => {
    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(-halfW, jamb);
    shape.absarc(0, jamb, halfW, Math.PI, 0, true);
    shape.lineTo(halfW, 0);
    shape.closePath();
    return shape;
  };
  const ovenTrim = new THREE.Mesh(new THREE.ShapeGeometry(archShape(0.25, 0.14)), mat('#f3bd8e'));
  ovenTrim.position.set(0, 0.175, 0.262);
  const ovenMouth = new THREE.Mesh(new THREE.ShapeGeometry(archShape(0.205, 0.13)), mat('#271a18'));
  ovenMouth.position.set(0, 0.19, 0.27);
  const ovenShelfOut = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.24), back());
  ovenShelfOut.position.set(0, 0.2, 0.4);
  const ovenShelf = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.2), mat('#cdb9a4'));
  ovenShelf.position.set(0, 0.2, 0.4);
  const ovenFlame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 9), mat('#ff7e2e'));
  ovenFlame.position.set(0.06, 0.3, 0.25);
  ovenFlame.visible = false;
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.3, 14), mat('#c7795d'));
  chimney.position.set(0.2, 0.63, -0.08);
  const chimneyOut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.335, 14), back());
  chimneyOut.position.copy(chimney.position);
  const chimneyCapOut = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14), back());
  chimneyCapOut.position.set(0.2, 0.8, -0.08);
  const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.04, 14), mat('#e9a27f'));
  chimneyCap.position.set(0.2, 0.8, -0.08);
  // White shine on the dome, drawn as a patch of the same sphere just above the surface.
  const ovenGlint = new THREE.Mesh(new THREE.SphereGeometry(0.404, 16, 8, Math.PI * 0.22, Math.PI * 0.26, Math.PI * 0.11, Math.PI * 0.06), mat('#ffffff'));
  ovenArch.add(ovenGlint);
  oven.add(ovenBaseOut, ovenBase, ovenSlabOut, ovenSlab, ovenArch, ovenOut, ovenTrim, ovenMouth, ovenShelfOut, ovenShelf, chimneyOut, chimney, chimneyCapOut, chimneyCap, ovenFlame);

  // Pizza base and sauce are shaped, layered meshes; toppings receive real bodies.
  const PIZZA_SCALE = 1.5;
  const TRAY_SCALE = 2.0;
  // Toppings per pizza. Kept local: the renderer is a separate script and must not
  // depend on a page-level constant, or the first topping would throw and freeze the loop.
  const TARGET_TOPPINGS = 24;
  const pizzaGroup = new THREE.Group();
  pizzaGroup.position.set(-0.05, 0.62, 0.35);
  pizzaGroup.rotation.x = 0;
  pizzaGroup.scale.setScalar(PIZZA_SCALE);
  kitchen.add(pizzaGroup);
  // The dough floats in front of the belly with no board under it, and the paws rest
  // on the crust rim so the cat is visibly working the pizza it is building.
  const pawAnchorL = new THREE.Object3D();
  pawAnchorL.position.set(-0.56, 0.13, 0.06);
  const pawAnchorR = new THREE.Object3D();
  pawAnchorR.position.set(0.56, 0.13, 0.06);
  pizzaGroup.add(pawAnchorL, pawAnchorR);
  const doughOutline = new THREE.Mesh(new THREE.CylinderGeometry(0.602, 0.577, 0.07, 40), back());
  doughOutline.position.y = 0.041;
  const doughSide = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.54, 0.055, 40), mat('#c8884f'));
  doughSide.position.y = 0.037;
  const doughTop = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.515, 0.025, 40), mat('#f1cf94'));
  doughTop.position.y = 0.079;
  const crust = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.036, 8, 40), mat('#d89a5c'));
  crust.rotation.x = Math.PI / 2;
  crust.position.y = 0.091;
  const sauce = new THREE.Mesh(new THREE.CircleGeometry(0.455, 48), mat('#bf4938', { roughness: 0.62 }));
  sauce.rotation.x = -Math.PI / 2;
  sauce.position.y = 0.095;
  const cheese = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), mat('#f4dc9a', { roughness: 0.58 }));
  cheese.rotation.x = -Math.PI / 2;
  cheese.position.y = 0.101;
  const crustGlint = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.011, 6, 14, 0.55), mat('#ffffff'));
  crustGlint.rotation.set(Math.PI / 2, 0, Math.PI * 1.05);
  crustGlint.position.y = 0.118;
  pizzaGroup.add(doughOutline, doughSide, doughTop, crust, sauce, cheese, crustGlint);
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
    friction: 0.96, restitution: 0.005
  }));
  const pizzaFloor = new CANNON.Body({ mass: 0, material: doughMaterial });
  pizzaFloor.addShape(new CANNON.Cylinder(0.48, 0.48, 0.055, 40));
  pizzaFloor.position.set(0, 0.068, 0);
  pizzaFloor.collisionFilterGroup = 1;
  pizzaFloor.collisionFilterMask = 2;
  physics.addBody(pizzaFloor);
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI * 2 / 28;
    const wall = new CANNON.Body({ mass: 0, material: doughMaterial });
    wall.addShape(new CANNON.Box(new CANNON.Vec3(0.058, 0.06, 0.025)));
    wall.position.set(Math.cos(a) * 0.505, 0.11, Math.sin(a) * 0.505);
    wall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -a);
    wall.collisionFilterGroup = 1;
    wall.collisionFilterMask = 2;
    physics.addBody(wall);
  }

  const toppingTypes = [
    { id: 'pepperoni', name: '意式腊肠', color: '#c94b3c', shape: 'slice' },
    { id: 'mushroom', name: '蘑菇', color: '#e7d9b9', shape: 'cap' },
    { id: 'olive', name: '黑橄榄', color: '#433830', shape: 'ring' },
    { id: 'pepper', name: '彩椒', color: '#57a76d', shape: 'strip' },
    { id: 'basil', name: '罗勒叶', color: '#3e8e54', shape: 'leaf' },
    { id: 'cheese', name: '芝士粒', color: '#f4d988', shape: 'cube' },
    { id: 'tomato', name: '番茄片', color: '#d94f3f', shape: 'slice' },
    { id: 'ham', name: '火腿片', color: '#d98c79', shape: 'slice' },
    { id: 'pineapple', name: '菠萝块', color: '#efc34f', shape: 'chunk' },
    { id: 'corn', name: '甜玉米', color: '#f0ce5e', shape: 'kernels' },
    { id: 'shrimp', name: '鲜虾仁', color: '#e87966', shape: 'shrimp' },
    { id: 'onion', name: '紫洋葱', color: '#b77b9d', shape: 'ring' },
    { id: 'chicken', name: '烤鸡丁', color: '#bd8252', shape: 'chunk' }
  ];
  const toppingById = new Map(toppingTypes.map(item => [item.id, item]));
  const pizzaRecipes = [
    { id: 'margherita', name: '玛格丽特', ingredients: ['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni'] },
    { id: 'pepperoni', name: '意式腊肠', ingredients: ['pepperoni', 'cheese', 'tomato', 'olive', 'mushroom', 'basil'] },
    { id: 'olive-mushroom', name: '黑橄榄蘑菇', ingredients: ['mushroom', 'olive', 'cheese', 'basil', 'tomato', 'pepperoni'] },
    { id: 'rome-tomato', name: '罗马番茄罗勒', ingredients: ['tomato', 'basil', 'cheese', 'olive', 'mushroom', 'pepperoni'] },
    { id: 'double-cheese', name: '双倍芝士腊肠', ingredients: ['cheese', 'pepperoni', 'tomato', 'mushroom', 'basil', 'olive'] },
    { id: 'hawaiian', name: '夏威夷', ingredients: ['ham', 'pineapple', 'cheese', 'tomato', 'corn', 'olive'] },
    { id: 'garden', name: '田园蔬菜', ingredients: ['pepper', 'mushroom', 'onion', 'tomato', 'basil', 'olive'] },
    { id: 'seafood', name: '海鲜玉米', ingredients: ['shrimp', 'corn', 'cheese', 'tomato', 'pepper', 'olive'] },
    { id: 'chicken', name: '烤鸡蘑菇', ingredients: ['chicken', 'mushroom', 'onion', 'corn', 'cheese', 'basil'] },
    { id: 'mexican', name: '墨西哥辣味', ingredients: ['pepper', 'pepperoni', 'corn', 'onion', 'cheese', 'olive'] },
    { id: 'ham-corn', name: '火腿玉米', ingredients: ['ham', 'corn', 'pineapple', 'cheese', 'mushroom', 'tomato'] },
    { id: 'onion-pepperoni', name: '洋葱腊肠', ingredients: ['onion', 'pepperoni', 'cheese', 'tomato', 'olive', 'basil'] },
    { id: 'bell-pepper', name: '彩椒烤鸡', ingredients: ['pepper', 'chicken', 'cheese', 'onion', 'tomato', 'corn'] },
    { id: 'shrimp-pineapple', name: '鲜虾菠萝', ingredients: ['shrimp', 'pineapple', 'cheese', 'corn', 'tomato', 'basil'] },
    { id: 'supreme', name: '超级至尊', ingredients: ['pepperoni', 'ham', 'mushroom', 'pepper', 'olive', 'onion'] },
    { id: 'creamy-chicken', name: '玉米烤鸡', ingredients: ['chicken', 'corn', 'cheese', 'mushroom', 'onion', 'ham'] },
    { id: 'garlic-shrimp', name: '罗勒鲜虾', ingredients: ['shrimp', 'basil', 'tomato', 'cheese', 'onion', 'olive'] },
    { id: 'tropical-feast', name: '海陆盛宴', ingredients: ['shrimp', 'ham', 'pineapple', 'pepper', 'corn', 'cheese'] }
  ];
  let enabledToppingSet = new Set(['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni']);
  let currentRecipeIndex = 0;
  let currentRecipe = pizzaRecipes[0];
  const foodOutline = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const toppingMeshes = [];
  function disposeGroup(group) {
    group.traverse(node => {
      node.geometry?.dispose?.();
      const materials = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
      for (const material of materials) if (material !== foodOutline) material.dispose?.();
    });
  }
  function addFoodMesh(root, geometry, color, position, outlineScale = 1.1, options = {}) {
    const edge = new THREE.Mesh(geometry.clone(), foodOutline);
    edge.scale.setScalar(outlineScale);
    edge.position.copy(position);
    edge.position.y -= 0.003;
    const face = new THREE.Mesh(geometry, mat(color, { roughness: 0.46, ...options }));
    face.position.copy(position);
    face.userData.isFoodFace = true;
    root.add(edge, face);
    return face;
  }
  function createTopping(item, parent, size = 1) {
    const piece = new THREE.Group();
    piece.scale.setScalar(size);
    if (item.shape === 'slice') {
      addFoodMesh(piece, new THREE.CylinderGeometry(0.052, 0.05, 0.024, 20), item.color, new THREE.Vector3(0, 0.014, 0));
      const char = mat(item.id === 'tomato' ? '#f7dda2' : item.id === 'ham' ? '#f2b8a8' : '#7c342b', { roughness: 0.68 });
      for (const [x, z] of [[-0.018, -0.012], [0.015, -0.004], [-0.003, 0.019]]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 7, 5), char);
        spot.scale.y = 0.35;
        spot.position.set(x, 0.029, z);
        piece.add(spot);
      }
    } else if (item.shape === 'cap') {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.036, 10), mat('#f2e7ce', { roughness: 0.68 }));
      stem.position.y = 0.018;
      const capGeometry = new THREE.SphereGeometry(0.041, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.53);
      const cap = addFoodMesh(piece, capGeometry, item.color, new THREE.Vector3(0, 0.032, 0), 1.08);
      cap.scale.y = 0.72;
      piece.add(stem);
      const gill = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0025, 5, 14), mat('#bd9d7b', { roughness: 0.76 }));
      gill.rotation.x = Math.PI * 0.5;
      gill.position.y = 0.015;
      piece.add(gill);
    } else if (item.shape === 'ring') {
      const ringGeo = new THREE.TorusGeometry(0.031, 0.011, 9, 18);
      const edge = new THREE.Mesh(ringGeo.clone(), foodOutline);
      edge.scale.set(1.12, 1.12, 1.12);
      edge.rotation.x = Math.PI * 0.5;
      const ring = new THREE.Mesh(ringGeo, mat(item.color, { roughness: 0.38 }));
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.014;
      edge.position.set(0, 0.011, 0);
      piece.add(edge, ring);
      if (item.id === 'olive') {
        const pimento = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), mat('#cb7250', { roughness: 0.56 }));
        pimento.scale.y = 0.32;
        pimento.position.set(0.004, 0.015, 0.001);
        piece.add(pimento);
      }
    } else if (item.shape === 'strip') {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 0.013, -0.015), new THREE.Vector3(-0.025, 0.018, 0.02),
        new THREE.Vector3(0.018, 0.012, -0.022), new THREE.Vector3(0.058, 0.015, 0.012)
      ]);
      piece.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.017, 8, false), foodOutline));
      piece.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.012, 8, false), mat(item.color, { roughness: 0.42 })));
    } else if (item.shape === 'leaf') {
      const leafGeo = new THREE.SphereGeometry(0.05, 14, 9);
      const leaf = addFoodMesh(piece, leafGeo, item.color, new THREE.Vector3(0, 0.012, 0), 1.07);
      leaf.scale.set(1.25, 0.16, 0.62);
      leaf.rotation.y = -0.28;
      const veinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.05, 0.02, -0.002), new THREE.Vector3(-0.018, 0.022, 0.004),
        new THREE.Vector3(0.018, 0.02, -0.003), new THREE.Vector3(0.05, 0.018, 0.002)
      ]);
      piece.add(new THREE.Mesh(new THREE.TubeGeometry(veinCurve, 10, 0.0025, 5, false), mat('#b7ce76', { roughness: 0.55 })));
    } else if (item.shape === 'kernels') {
      for (const [x, z, scale] of [[-0.024, -0.004, 0.9], [0.002, 0.015, 1], [0.026, -0.006, 0.86]]) {
        const kernel = addFoodMesh(piece, new THREE.SphereGeometry(0.021, 12, 8), item.color, new THREE.Vector3(x, 0.016, z), 1.08);
        kernel.scale.set(scale, 0.72, 0.78);
      }
    } else if (item.shape === 'shrimp') {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.048, 0.014, -0.025), new THREE.Vector3(-0.055, 0.021, 0.014),
        new THREE.Vector3(-0.027, 0.026, 0.044), new THREE.Vector3(0.018, 0.025, 0.044),
        new THREE.Vector3(0.052, 0.016, 0.012)
      ]);
      piece.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.022, 8, false), mat(INK)));
      piece.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.015, 8, false), mat(item.color)));
      for (const x of [-0.027, 0.002, 0.03]) {
        const seam = new THREE.Mesh(new THREE.SphereGeometry(0.004, 7, 5), mat('#f3b2a0'));
        seam.position.set(x, 0.03, 0.025);
        piece.add(seam);
      }
    } else if (item.shape === 'chunk') {
      const chunk = addFoodMesh(piece, new THREE.DodecahedronGeometry(0.036, 0), item.color, new THREE.Vector3(0, 0.018, 0), 1.12);
      chunk.rotation.set(0.12, 0.35, -0.18);
    } else {
      const cheeseGeo = new THREE.BoxGeometry(0.046, 0.03, 0.043);
      const cube = addFoodMesh(piece, cheeseGeo, item.color, new THREE.Vector3(0, 0.018, 0), 1.12, { roughness: 0.62 });
      cube.rotation.set(0.12, 0.3, -0.1);
    }
    parent.add(piece);
    return piece;
  }

  const toppingBodies = [];
  function addPhysicsTopping(item, x, z, scale = 1) {
    const mesh = createTopping(item, pizzaGroup, scale);
    mesh.position.set(x, 0.16, z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    const halfExtents = item.shape === 'slice' ? [0.052, 0.016, 0.05]
      : item.shape === 'cap' ? [0.04, 0.025, 0.04]
        : item.shape === 'strip' ? [0.06, 0.01, 0.022]
          : item.shape === 'leaf' ? [0.06, 0.01, 0.032]
            : item.shape === 'cube' ? [0.028, 0.018, 0.026]
              : item.shape === 'shrimp' ? [0.056, 0.018, 0.045]
                : item.shape === 'kernels' ? [0.046, 0.014, 0.036]
                  : [0.04, 0.02, 0.04];
    const body = new CANNON.Body({
      mass: 0.018, material: toppingMaterial, linearDamping: 0.94, angularDamping: 0.99,
      allowSleep: true, sleepSpeedLimit: 0.035, sleepTimeLimit: 0.16
    });
    body.addShape(
      new CANNON.Box(new CANNON.Vec3(halfExtents[0] * scale, halfExtents[1] * scale, halfExtents[2] * scale)),
      new CANNON.Vec3(0, halfExtents[1] * scale, 0)
    );
    body.collisionFilterGroup = 2;
    body.collisionFilterMask = 1;
    body.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
    body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), mesh.rotation.y);
    body.velocity.set(0, -0.02, 0);
    physics.addBody(body);
    const record = { mesh, body, item };
    toppingBodies.push(record);
    toppingMeshes.push(mesh);
    return mesh;
  }

  // Six steel prep boxes in one tidy rack on the left, clear of the dough, the paws
  // and the oven, so nothing overlaps and every box stays inside the window.
  const trayData = [];
  const trayPositions = [
    [-2.44, 1.60, -0.30], [-1.64, 1.60, -0.30],
    [-2.44, 1.12, -0.20], [-1.64, 1.12, -0.20],
    [-2.44, 0.64, -0.10], [-1.64, 0.64, -0.10]
  ];
  const trayLayouts = [
    [[-0.07, 0.06, -0.035], [0.045, 0.068, 0.035], [-0.02, 0.063, 0.055], [0.075, 0.061, -0.055], [0.005, 0.072, -0.01]],
    [[-0.055, 0.061, 0.025], [0.035, 0.07, -0.045], [0.07, 0.064, 0.05], [-0.08, 0.065, -0.06], [0.0, 0.072, 0.0]],
    [[0.06, 0.063, 0.045], [-0.04, 0.07, -0.03], [0.015, 0.06, 0.065], [-0.08, 0.063, 0.025], [0.03, 0.072, -0.005]],
    [[-0.07, 0.067, -0.045], [0.035, 0.061, 0.04], [-0.005, 0.068, 0.065], [0.08, 0.063, -0.025], [-0.02, 0.072, 0.0]],
    [[-0.075, 0.062, 0.04], [0.055, 0.065, -0.045], [0.08, 0.062, 0.04], [-0.025, 0.069, -0.065], [0.01, 0.072, 0.005]],
    [[0.07, 0.064, -0.04], [-0.07, 0.062, -0.025], [0.0, 0.07, 0.055], [-0.04, 0.061, 0.065], [0.02, 0.072, 0.0]]
  ];
  // The well shows the ingredient colour, lightened so the pieces on top still read.
  const trayFill = item => '#' + new THREE.Color(item.color).lerp(new THREE.Color('#ffffff'), 0.5).getHexString();
  const TRAY_TOP = 0.07;
  function makeTray(item, index) {
    const tray = new THREE.Group();
    const p = trayPositions[index % trayPositions.length];
    tray.position.set(p[0], p[1], p[2]);
    tray.rotation.set(0.32, 0, 0);
    tray.scale.setScalar(TRAY_SCALE);
    // Steel prep box matching the wok's boxes: pale top, mid front, darker flanks,
    // the ingredient colour filling the well, all inside one ink outline.
    const W = 0.32, H = TRAY_TOP, D = 0.25, T = 0.015;
    const boxMats = [
      mat('#8fa0a8'), mat('#8fa0a8'),
      mat('#d9e1e4'), mat('#6f7f87'),
      mat('#aab9c0'), mat('#93a3ab')
    ];
    const trayFrame = new THREE.Mesh(new THREE.BoxGeometry(W + T * 2, H + T * 2, D + T * 2), back());
    trayFrame.position.y = H / 2;
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), boxMats);
    trayBase.position.y = H / 2;
    const wellInk = new THREE.Mesh(new THREE.BoxGeometry(0.274, 0.004, 0.204), mat('#5b6970'));
    wellInk.position.y = H + 0.001;
    const trayIn = new THREE.Mesh(new THREE.BoxGeometry(0.256, 0.006, 0.186), mat(trayFill(item)));
    trayIn.position.y = H + 0.003;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.007, 0.004), mat('#ffffff'));
    dash.position.set(-0.085, H - 0.016, D / 2 + 0.002);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.004), mat('#d8574a'));
    mark.position.set(0.105, H - 0.03, D / 2 + 0.002);
    tray.add(trayFrame, trayBase, wellInk, trayIn, dash, mark);
    for (let j = 0; j < 5; j++) {
      const piece = createTopping(item, tray, item.shape === 'slice' ? 0.72 : 0.64);
      const [lx, ly, lz] = trayLayouts[index % 6][j];
      piece.position.set(lx, ly + 0.044, lz);
    }
    kitchen.add(tray);
    trayData.push({ item, group: tray, index });
  }
  function clearTrays() {
    for (const entry of trayData.splice(0)) {
      kitchen.remove(entry.group);
      disposeGroup(entry.group);
    }
  }
  function rebuildActiveTrays() {
    clearTrays();
    const activeIds = [];
    for (const id of currentRecipe.ingredients) {
      if (enabledToppingSet.has(id) && !activeIds.includes(id)) activeIds.push(id);
    }
    for (const id of enabledToppingSet) {
      if (activeIds.length >= 6) break;
      if (!activeIds.includes(id)) activeIds.push(id);
    }
    activeIds.slice(0, 6).forEach((id, index) => {
      const item = toppingById.get(id);
      if (item) makeTray(item, index);
    });
  }
  function setEnabledToppings(ids) {
    const valid = Array.isArray(ids) ? ids.filter(id => toppingById.has(id)) : [];
    enabledToppingSet = new Set(valid.length ? valid : ['tomato', 'cheese', 'basil', 'mushroom', 'olive', 'pepperoni']);
    rebuildActiveTrays();
  }
  function setRecipe(indexOrId = 0) {
    let found = -1;
    if (typeof indexOrId === 'string') {
      found = pizzaRecipes.findIndex(recipe => recipe.id === indexOrId);
    } else {
      const eligible = pizzaRecipes
        .map((r, idx) => ({ r, idx, score: r.ingredients.filter(id => enabledToppingSet.has(id)).length }))
        .filter(x => x.score >= 3);
      const pool = eligible.length ? eligible : pizzaRecipes.map((r, idx) => ({ r, idx }));
      const pick = pool[Math.abs(Math.trunc(Number(indexOrId) || 0)) % pool.length];
      found = pick ? pick.idx : 0;
    }
    if (!Number.isFinite(found) || found < 0) found = 0;
    const nextIndex = ((found % pizzaRecipes.length) + pizzaRecipes.length) % pizzaRecipes.length;
    if (nextIndex === currentRecipeIndex && trayData.length) return currentRecipe;
    currentRecipeIndex = nextIndex;
    currentRecipe = pizzaRecipes[currentRecipeIndex];
    rebuildActiveTrays();
    return currentRecipe;
  }
  setRecipe(0);

  // Bake: the pizza is pushed over to the oven, slides in through the arched mouth,
  // bakes behind the front wall and comes back out. It shrinks on the way in so it
  // fits the mouth, and the shrink reads as depth.
  const PIZZA_REST = new THREE.Vector3(-0.05, 0.62, 0.35);
  const PIZZA_OUT = new THREE.Vector3(1.80, 0.77, 0.52);
  const PIZZA_IN = new THREE.Vector3(1.80, 0.77, -0.30);
  const PIZZA_OVEN_SCALE = 0.66;
  const BAKE_SLIDE = 0.55, BAKE_ENTER = 0.35, BAKE_HOLD = 1.2, BAKE_EXIT = 0.35, BAKE_RETURN = 0.5;
  const BAKE_TOTAL = BAKE_SLIDE + BAKE_ENTER + BAKE_HOLD + BAKE_EXIT + BAKE_RETURN;
  const smooth = k => k * k * (3 - 2 * k);
  const mix = (a, b, k) => a + (b - a) * k;
  const bakeRestL = new THREE.Vector3();
  function posePizza(age) {
    let x, y, z, s;
    if (age < BAKE_SLIDE) {
      const k = smooth(age / BAKE_SLIDE);
      x = mix(PIZZA_REST.x, PIZZA_OUT.x, k);
      y = mix(PIZZA_REST.y, PIZZA_OUT.y, k) + Math.sin(k * Math.PI) * 0.12;
      z = mix(PIZZA_REST.z, PIZZA_OUT.z, k);
      s = mix(PIZZA_SCALE, PIZZA_OVEN_SCALE, k);
    } else if (age < BAKE_SLIDE + BAKE_ENTER) {
      const k = smooth((age - BAKE_SLIDE) / BAKE_ENTER);
      x = PIZZA_OUT.x; y = PIZZA_OUT.y; z = mix(PIZZA_OUT.z, PIZZA_IN.z, k); s = PIZZA_OVEN_SCALE;
    } else if (age < BAKE_SLIDE + BAKE_ENTER + BAKE_HOLD) {
      x = PIZZA_IN.x; y = PIZZA_IN.y; z = PIZZA_IN.z; s = PIZZA_OVEN_SCALE;
    } else if (age < BAKE_SLIDE + BAKE_ENTER + BAKE_HOLD + BAKE_EXIT) {
      const k = smooth((age - BAKE_SLIDE - BAKE_ENTER - BAKE_HOLD) / BAKE_EXIT);
      x = PIZZA_OUT.x; y = PIZZA_OUT.y; z = mix(PIZZA_IN.z, PIZZA_OUT.z, k); s = PIZZA_OVEN_SCALE;
    } else {
      const k = smooth(Math.min(1, (age - BAKE_SLIDE - BAKE_ENTER - BAKE_HOLD - BAKE_EXIT) / BAKE_RETURN));
      x = mix(PIZZA_OUT.x, PIZZA_REST.x, k);
      y = mix(PIZZA_OUT.y, PIZZA_REST.y, k) + Math.sin(k * Math.PI) * 0.12;
      z = mix(PIZZA_OUT.z, PIZZA_REST.z, k);
      s = mix(PIZZA_OVEN_SCALE, PIZZA_SCALE, k);
    }
    pizzaGroup.position.set(x, y, z);
    pizzaGroup.scale.setScalar(s);
  }
  const smokePuffs = [];
  const smokeGeo = new THREE.SphereGeometry(0.07, 10, 8);
  function spawnSmoke() {
    const puff = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: '#f4efe6', transparent: true, opacity: 0.5, depthWrite: false }));
    puff.position.set(2.14 + (Math.random() - 0.5) * 0.08, 1.84, -0.44 + (Math.random() - 0.5) * 0.08);
    puff.userData = { age: 0, life: 1.1 + Math.random() * 0.5, drift: (Math.random() - 0.5) * 0.16 };
    kitchen.add(puff);
    smokePuffs.push(puff);
  }
  function spawnPizzaSteam() {
    const puff = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: '#fff8ef', transparent: true, opacity: 0.45, depthWrite: false }));
    puff.position.set(PIZZA_REST.x + (Math.random() - 0.5) * 0.58, PIZZA_REST.y + 0.14, PIZZA_REST.z + (Math.random() - 0.5) * 0.36);
    puff.userData = { age: 0, life: 1.15 + Math.random() * 0.45, drift: (Math.random() - 0.5) * 0.18 };
    kitchen.add(puff);
    smokePuffs.push(puff);
  }
  let bakedSteamTimer = 0;

  const actionQueue = [];
  const crumbs = [];
  let activeAction = null;
  let bakeRequested = false;
  let bakeAge = -1;
  let baked = false;
  let ovenHeat = 0;
  function queueTopping(index, side = 'left') {
    if (baked || bakeRequested) return;
    // The shared cat keeps its typing-speed mood behind the keyboard option, which this
    // scene switches off, so the same counter is fed here: type fast and it still frowns.
    S.lastKey = performance.now();
    S.rate = Math.min(12, (S.rate || 0) + 1);
    const ingredientId = currentRecipe.ingredients[index % currentRecipe.ingredients.length];
    const tray = trayData.find(entry => entry.item.id === ingredientId) || trayData[index % trayData.length];
    // The paw on the bowl's own side does the reaching, so an arm never crosses the body.
    actionQueue.push({ item: tray.item, tray, placementIndex: Number(index) || 0, side: tray.group.position.x < 0 ? 'L' : 'R', t: 0, duration: 0.34, picked: false });
    wake(performance.now());
  }
  function bake() {
    if (bakeRequested || baked) return;
    bakeRequested = true;
    ovenHeat = 1;
    if (!activeAction && actionQueue.length === 0) startBake();
  }
  function startBake() {
    if (!bakeRequested || baked || bakeAge >= 0) return;
    bakeAge = 0;
    ovenHeat = 1;
    kitchen.updateMatrixWorld(true);
    bakeRestL.copy(kitchen.worldToLocal(pawAnchorL.getWorldPosition(new THREE.Vector3())));
  }
  function finishBake() {
    baked = true;
    bakeRequested = false;
    bakeAge = -1;
    bakedSteamTimer = 0;
    for (let s = 0; s < 4; s++) spawnPizzaSteam();
    ovenHeat = 0;
    ovenFlame.visible = false;
    posePizza(BAKE_TOTAL);
    for (const record of toppingBodies) {
      record.body.velocity.set(0, 0, 0);
      record.body.angularVelocity.set(0, 0, 0);
      record.body.sleep();
      record.mesh.traverse(node => {
        if (node.userData.isFoodFace && node.material?.color) node.material.color.lerp(new THREE.Color('#b97a43'), 0.1);
      });
    }
    callbacks.onBaked?.();
  }
  function clearPizza() {
    if (activeAction?.carry) {
      kitchen.remove(activeAction.carry);
      disposeGroup(activeAction.carry);
    }
    for (const record of toppingBodies.splice(0)) {
      physics.removeBody(record.body);
      pizzaGroup.remove(record.mesh);
      disposeGroup(record.mesh);
    }
    toppingMeshes.length = 0;
    for (const puff of smokePuffs.splice(0)) {
      kitchen.remove(puff);
      puff.material.dispose();
    }
    for (const child of crumbs.splice(0)) {
      kitchen.remove(child);
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
    activeAction = null;
    actionQueue.length = 0;
    bakeRequested = false;
    bakeAge = -1;
    baked = false;
    ovenFlame.visible = false;
    ovenHeat = 0;
    pizzaGroup.rotation.set(0, 0, 0);
    pizzaGroup.position.copy(PIZZA_REST);
    pizzaGroup.scale.setScalar(PIZZA_SCALE);
    for (const material of [doughTop.material, crust.material, sauce.material, cheese.material]) material.color.set(material.userData.baseColor || material.color);
  }
  [doughTop, crust, sauce, cheese].forEach(mesh => { mesh.material.userData.baseColor = mesh.material.color.getHex(); });

  const pawTargets = { L: null, R: null };
  const tempWorld = new THREE.Vector3();
  const tempLocal = new THREE.Vector3();
  const tempCat = new THREE.Vector3();
  // A paw never stretches further than a real arm: far bowls are reached for, not touched.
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
  let stowed = false;
  function setStowed(value) {
    stowed = !!value;
    kitchen.visible = !stowed;
  }
  function step(t, dt) {
    applyView();
    if (stowed) {
      wokTargets.L = null;
      wokTargets.R = null;
      return;
    }
    const d = Math.min(0.045, dt || 0.016);
    if (!activeAction && actionQueue.length) {
      activeAction = actionQueue.shift();
      activeAction.t = 0;
    }
    const paws = { L: null, R: null };
    kitchen.updateMatrixWorld(true);
    const rim = {
      L: kitchen.worldToLocal(pawAnchorL.getWorldPosition(new THREE.Vector3())),
      R: kitchen.worldToLocal(pawAnchorR.getWorldPosition(new THREE.Vector3()))
    };
    if (bakeAge >= 0) {
      // The right paw pushes the pizza over and rests on the oven shelf while it bakes;
      // the left paw stays where the pizza was, so no arm has to cross the body.
      const holding = bakeAge > BAKE_SLIDE + BAKE_ENTER && bakeAge < BAKE_SLIDE + BAKE_ENTER + BAKE_HOLD;
      paws.R = holding ? { x: 1.62, y: 0.88, z: 0.5 } : { x: rim.R.x, y: rim.R.y, z: rim.R.z };
      paws.L = { x: bakeRestL.x, y: bakeRestL.y, z: bakeRestL.z };
    }
    if (activeAction) {
      const a = activeAction;
      a.t += d / a.duration;
      const u = Math.min(1, a.t);
      const trayPos = a.tray.group.position;
      const placement = Math.max(0, a.placementIndex);
      const radius = 0.36 * Math.sqrt((placement + 0.55) / TARGET_TOPPINGS);
      const angle = placement * 2.399963229728653;
      const targetX = Math.cos(angle) * radius;
      const targetZ = Math.sin(angle) * radius;
      pizzaGroup.updateMatrixWorld(true);
      const targetPoint = pizzaGroup.localToWorld(new THREE.Vector3(targetX, 0.16, targetZ));
      kitchen.worldToLocal(targetPoint);
      let x, y, z;
      const rest = rim[a.side];
      const restX = rest.x;
      const restY = rest.y;
      const restZ = rest.z;
      if (u < 0.4) {
        const k = u / 0.4;
        x = restX + (trayPos.x - restX) * k;
        y = restY + (trayPos.y + 0.1 - restY) * k + Math.sin(k * Math.PI) * 0.1;
        z = restZ + (trayPos.z - restZ) * k;
      } else {
        if (!a.picked) {
          a.picked = true;
          a.carry = createTopping(a.item, kitchen, 1.3);
          a.carry.position.copy(trayPos).add(new THREE.Vector3(0, 0.1 * TRAY_SCALE, 0));
          a.tray.group.scale.setScalar(TRAY_SCALE * 1.06);
        }
        const k = (u - 0.4) / 0.6;
        const smooth = k * k * (3 - 2 * k);
        x = trayPos.x + (targetPoint.x - trayPos.x) * smooth;
        y = trayPos.y + 0.1 + (targetPoint.y - trayPos.y - 0.1) * smooth + Math.sin(k * Math.PI) * 0.18;
        z = trayPos.z + (targetPoint.z - trayPos.z) * smooth;
        if (u > 0.84 && !a.dropped) {
          a.dropped = true;
          addPhysicsTopping(a.item, targetX, targetZ, 1.3);
        }
        if (a.carry) {
          a.carry.position.set(x, y, z);
          a.carry.rotation.z = Math.sin(k * Math.PI) * 0.45;
        }
      }
      paws[a.side] = { x, y, z };
      if (u >= 1) {
        if (a.carry) {
          kitchen.remove(a.carry);
          disposeGroup(a.carry);
        }
        a.tray.group.scale.setScalar(TRAY_SCALE);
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
      posePizza(bakeAge);
      const inOven = bakeAge > BAKE_SLIDE + BAKE_ENTER * 0.6 && bakeAge < BAKE_SLIDE + BAKE_ENTER + BAKE_HOLD + BAKE_EXIT * 0.4;
      ovenHeat = inOven ? 1 : Math.max(0, ovenHeat - d * 2.5);
      ovenFlame.visible = ovenHeat > 0.02;
      ovenFlame.scale.set(0.75 + Math.sin(t * 0.03) * 0.16, (0.8 + Math.sin(t * 0.028) * 0.23) * (0.4 + ovenHeat * 0.6), 0.8);
      const bakeMix = Math.max(0, Math.min(1, (bakeAge - BAKE_SLIDE) / (BAKE_ENTER + BAKE_HOLD + BAKE_EXIT)));
      doughTop.material.color.lerpColors(new THREE.Color('#f1cf94'), new THREE.Color('#dba969'), bakeMix);
      crust.material.color.lerpColors(new THREE.Color('#d89a5c'), new THREE.Color('#a95731'), bakeMix);
      cheese.material.color.lerpColors(new THREE.Color('#f4dc9a'), new THREE.Color('#d69a3e'), bakeMix);
      if (inOven && Math.floor(bakeAge / 0.16) !== Math.floor((bakeAge - d) / 0.16)) spawnSmoke();
      if (bakeAge >= BAKE_TOTAL) finishBake();
    }
    if (baked && kitchen.visible) {
      bakedSteamTimer += d;
      if (bakedSteamTimer >= 0.18) {
        bakedSteamTimer = 0;
        spawnPizzaSteam();
      }
    }
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const puff = smokePuffs[i];
      puff.userData.age += d;
      const u = puff.userData.age / puff.userData.life;
      if (u >= 1) {
        kitchen.remove(puff);
        puff.material.dispose();
        smokePuffs.splice(i, 1);
      } else {
        puff.position.y += d * 0.55;
        puff.position.x += puff.userData.drift * d;
        puff.scale.setScalar(0.6 + u * 1.5);
        puff.material.opacity = 0.5 * (1 - u);
      }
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
      if (paws[side]) tempLocal.set(paws[side].x, paws[side].y, paws[side].z);
      else tempLocal.copy(rim[side]);
      kitchen.localToWorld(tempLocal);
      clampReach(tempLocal, side);
      cat.worldToLocal(tempLocal);
      wokTargets[side].copy(tempLocal);
    }
    if (activeAction) {
      const gazeTarget = activeAction.side === 'L' ? -0.36 : 0.36;
      S.gazeX += (gazeTarget - S.gazeX) * 0.18;
      S.gazeY += (-0.32 - S.gazeY) * 0.18;
    } else if (bakeAge >= 0) {
      S.gazeX += (0.6 - S.gazeX) * 0.12;
      S.gazeY += (-0.1 - S.gazeY) * 0.12;
    }
  }
  catApi.setWokBridge(step);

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
  function poke(part) {
    const now = performance.now();
    wake(now);
    if (part === 'tail') catApi.anger?.();
    else if (part === 'head') catApi.petHappy?.(1700);
    else if (part === 'nose') catApi.slowBlink?.();
  }
  function serve() {
    baked = true;
    pizzaGroup.scale.setScalar(PIZZA_SCALE * 1.04);
    setTimeout(() => pizzaGroup.scale.setScalar(PIZZA_SCALE), 360);
  }
  function reset() {
    clearPizza();
  }
  function destroy() {
    catApi.setWokBridge(null);
    clearPizza();
    scene.remove(kitchen);
  }
  return {
    queueTopping, bake, serve, reset, destroy, toppingTypes, pizzaRecipes, setRecipe, setEnabledToppings, setStowed, hitPart, poke,
    setDragging(value) { dragging = Boolean(value); applyView(); },
    get recipeId() { return currentRecipe.id; },
    get recipeName() { return currentRecipe.name; },
    get recipeCount() { return pizzaRecipes.length; }
  };
};
