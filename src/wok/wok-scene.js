(() => {
  const seasoningSlots = [
    [195, 295], [258, 318], [148, 332], [212, 356], [168, 388], [232, 412]
  ];
  const ingredientSlots = [
    [542, 295], [605, 272], [588, 332], [652, 308],
    [568, 378], [632, 354], [612, 412], [676, 388]
  ];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  class WokScene {
    constructor(context) {
      if (!context?.THREE || !context.scene || !context.camera || !context.head) {
        throw new Error('猫模型没有提供可扩展的 Three.js 场景。');
      }
      Object.assign(this, {
        T: context.THREE, scene: context.scene, camera: context.camera,
        renderer: context.renderer, cat: context.cat, head: context.head
      });
      this.root = new this.T.Group();
      this.root.name = 'maotao-wok-scene';
      this.scene.add(this.root);
      this.trayRoot = new this.T.Group();
      this.root.add(this.trayRoot);
      this.trays = new Map();
      this.flights = [];
      this.steam = [];
      this.panFoods = [];
      this.panBase = null;
      this.panScale = 1;
      this.stirStartedAt = -1e9;
      this.stirSide = 'left';
      this.tossStartedAt = -1e9;
      this.tossIndex = 0;
      this.steamEnabled = false;
      this.serving = null;
      this.materials = new Map();
      this.createHats();
      this.createProps();
      this.stopFrameUpdate = context.addFrameUpdate?.((now, dt) => this.update(now, dt)) || (() => {});
      this.setHat('chef');
    }

    material(color, options = {}) {
      const key = `${color}|${options.metalness || 0}|${options.roughness ?? .68}|${options.kind || 'standard'}|${options.side ?? 'front'}|${Boolean(options.transparent)}|${options.opacity ?? 1}|${Boolean(options.flatShading)}`;
      if (this.materials.has(key)) return this.materials.get(key);
      let mat;
      if (options.kind === 'basic') {
        const settings = { color };
        if (options.side !== undefined) settings.side = options.side;
        if (options.transparent !== undefined) settings.transparent = options.transparent;
        if (options.opacity !== undefined) settings.opacity = options.opacity;
        mat = new this.T.MeshBasicMaterial(settings);
      } else {
        const settings = {
          color, roughness: options.roughness ?? .68, metalness: options.metalness || 0,
          flatShading: Boolean(options.flatShading)
        };
        if (options.side !== undefined) settings.side = options.side;
        if (options.transparent !== undefined) settings.transparent = options.transparent;
        if (options.opacity !== undefined) settings.opacity = options.opacity;
        mat = new this.T.MeshStandardMaterial(settings);
      }
      this.materials.set(key, mat);
      return mat;
    }

    roundedPrism(width, depth, height, radius, bevel = .018) {
      const T = this.T;
      const r = Math.min(radius, width / 2, depth / 2);
      const shape = new T.Shape();
      shape.moveTo(-width / 2 + r, -depth / 2);
      shape.lineTo(width / 2 - r, -depth / 2);
      shape.quadraticCurveTo(width / 2, -depth / 2, width / 2, -depth / 2 + r);
      shape.lineTo(width / 2, depth / 2 - r);
      shape.quadraticCurveTo(width / 2, depth / 2, width / 2 - r, depth / 2);
      shape.lineTo(-width / 2 + r, depth / 2);
      shape.quadraticCurveTo(-width / 2, depth / 2, -width / 2, depth / 2 - r);
      shape.lineTo(-width / 2, -depth / 2 + r);
      shape.quadraticCurveTo(-width / 2, -depth / 2, -width / 2 + r, -depth / 2);
      const geometry = new T.ExtrudeGeometry(shape, {
        depth: height, steps: 1, curveSegments: 5,
        bevelEnabled: bevel > 0, bevelSegments: 2,
        bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel * .35
      });
      geometry.rotateX(-Math.PI / 2);
      geometry.computeVertexNormals();
      return geometry;
    }

    mesh(parent, geometry, material, position = [0, 0, 0], scale = [1, 1, 1]) {
      const object = new this.T.Mesh(geometry, material);
      object.position.set(position[0], position[1], position[2]);
      object.scale.set(scale[0], scale[1], scale[2]);
      parent.add(object);
      return object;
    }

    roundedRectMesh(parent, dims, material, position, bevel) {
      return this.mesh(parent, this.roundedPrism(dims[0], dims[2], dims[1], dims[3], bevel), material, position);
    }

    cylinderBetween(parent, start, end, radius, material, radiusEnd = radius) {
      const a = new this.T.Vector3(...start), b = new this.T.Vector3(...end);
      const direction = b.clone().sub(a);
      const mesh = new this.T.Mesh(new this.T.CylinderGeometry(radiusEnd, radius, direction.length(), 20, 1), material);
      mesh.position.copy(a).add(b).multiplyScalar(.5);
      mesh.quaternion.setFromUnitVectors(new this.T.Vector3(0, 1, 0), direction.normalize());
      parent.add(mesh);
      return mesh;
    }

    sphere(parent, material, position, scale, segments = 20) {
      return this.mesh(parent, new this.T.SphereGeometry(1, segments, Math.max(10, Math.round(segments * .65))), material, position, scale);
    }

    roundedOutline(mesh, scale = 1.035) {
      const outline = new this.T.Mesh(mesh.geometry, this.material('#292C2D', { kind: 'basic', side: this.T.BackSide }));
      outline.position.copy(mesh.position);
      outline.quaternion.copy(mesh.quaternion);
      outline.scale.copy(mesh.scale).multiplyScalar(scale);
      outline.renderOrder = mesh.renderOrder - 1;
      mesh.parent.add(outline);
      return outline;
    }

    screenPoint(x, y) {
      const T = this.T;
      this.camera.updateMatrixWorld(true);
      const raycaster = new T.Raycaster();
      const px = clamp(.5 + (x - .5) * .78, .08, .92);
      const py = clamp(y, .48, .88);
      raycaster.setFromCamera(new T.Vector2(px * 2 - 1, 1 - py * 2), this.camera);
      const point = new T.Vector3();
      const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
      if (!raycaster.ray.intersectPlane(plane, point)) {
        point.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 8);
        point.y = 0;
      }
      point.y = 0;
      return point;
    }

    worldPerPixel(point) {
      const height = this.renderer?.domElement?.clientHeight || 403;
      const distance = this.camera.position.distanceTo(point);
      const fov = (this.camera.fov || 31) * Math.PI / 180;
      return 2 * distance * Math.tan(fov / 2) / height;
    }

    createCounter(points) {
      const xs = points.map(point => point.x), zs = points.map(point => point.z);
      const minX = Math.min(...xs) - .5, maxX = Math.max(...xs) + .5;
      const minZ = Math.min(...zs) - .55, maxZ = Math.max(...zs) + .55;
      const width = clamp(maxX - minX, 4.8, 9.4), depth = clamp(maxZ - minZ, 3.4, 8.4);
      const centerX = (minX + maxX) / 2, centerZ = (minZ + maxZ) / 2;
      const outer = this.mesh(this.root, this.roundedPrism(width, depth, .22, .22, .045),
        this.material('#75583F', { roughness: .78 }), [centerX, -.22, centerZ]);
      outer.name = '3d-kitchen-counter-edge';
      const top = this.mesh(this.root, this.roundedPrism(width - .10, depth - .10, .075, .19, .028),
        this.material('#C7AE8D', { roughness: .84 }), [centerX, -.075, centerZ]);
      top.name = '3d-kitchen-counter-top';
      this.roundedOutline(outer, 1.012);
    }

    createProps() {
      const panPoint = this.screenPoint(.5, .72);
      const platePoint = this.screenPoint(.62, .81);
      const allPoints = [panPoint, platePoint];
      for (const [x, y] of [...seasoningSlots, ...ingredientSlots]) {
        allPoints.push(this.screenPoint(x / 800, y / 520));
      }
      this.createCounter(allPoints);
      this.createPan(panPoint);
      this.createSpatula();
      this.createSteam();
      this.createServingPlate(platePoint);
      this.setTrays({ seasonings: [], ingredients: [] });
    }

    createPan(point) {
      const T = this.T;
      const profile = [
        new T.Vector2(.12, .035), new T.Vector2(.54, .035), new T.Vector2(.78, .10),
        new T.Vector2(.94, .25), new T.Vector2(.97, .34), new T.Vector2(.87, .34),
        new T.Vector2(.80, .25), new T.Vector2(.67, .16), new T.Vector2(.42, .105),
        new T.Vector2(.12, .10)
      ];
      const bodyGeometry = new T.LatheGeometry(profile, 48);
      this.wokPivot = new T.Group();
      this.wokPivot.position.copy(point);
      this.root.add(this.wokPivot);
      this.wokModel = new T.Group();
      this.wokPivot.add(this.wokModel);
      this.panScale = this.worldPerPixel(point) * 180 / 1.94;
      this.panScale = clamp(this.panScale, .74, 1.28);
      this.wokPivot.scale.setScalar(this.panScale);

      const outline = new T.Mesh(bodyGeometry, this.material('#20282B', { kind: 'basic', side: T.BackSide }));
      outline.name = '3d-wok-outline';
      outline.scale.set(1.05, 1.035, 1.05);
      outline.renderOrder = 2;
      this.wokModel.add(outline);

      this.panBody = new T.Mesh(bodyGeometry, this.material('#465054', { roughness: .32, metalness: .58, side: T.DoubleSide }));
      this.wokModel.add(this.panBody);
      this.panBody.renderOrder = 3;
      this.innerRing = new T.Mesh(new T.TorusGeometry(.91, .038, 12, 48), this.material('#BAC0BE', { roughness: .26, metalness: .64 }));
      this.innerRing.rotation.x = Math.PI / 2;
      this.innerRing.position.y = .32;
      this.wokModel.add(this.innerRing);
      this.innerSurface = this.mesh(this.wokModel, new T.CircleGeometry(.79, 48),
        this.material('#273235', { roughness: .44, metalness: .32, side: T.DoubleSide }), [0, .245, 0]);
      this.innerSurface.rotation.x = -Math.PI / 2;
      this.innerSurface.renderOrder = 4;
      this.handleOuter = this.cylinderBetween(this.wokModel, [-.78, .205, 0], [-1.72, .30, 0], .115,
        this.material('#25292A', { kind: 'basic' }));
      this.handle = this.cylinderBetween(this.wokModel, [-.78, .215, 0], [-1.72, .30, 0], .078,
        this.material('#8B6443', { roughness: .72 }));
      this.handleTip = this.sphere(this.wokModel, this.material('#5B422F'), [-1.70, .30, 0], [.12, .09, .105], 16);
      this.panFoodsRoot = new T.Group();
      this.wokModel.add(this.panFoodsRoot);
      this.panBase = point.clone();
      this.wokMeshes = [outline, this.panBody, this.innerRing, this.innerSurface, this.handleOuter, this.handle, this.handleTip];
      this.setWok('iron_wok');
    }

    createSpatula() {
      const T = this.T;
      this.spatulaPivot = new T.Group();
      this.spatulaPivot.position.set(.02, .29, .10);
      this.wokModel.add(this.spatulaPivot);
      this.spatulaHandle = this.cylinderBetween(this.spatulaPivot, [.12, .12, .02], [.92, .58, .25], .045,
        this.material('#B78955', { roughness: .66 }));
      this.spatulaPaddle = this.mesh(this.spatulaPivot, this.roundedPrism(.36, .22, .075, .07, .015),
        this.material('#B5BFBD', { roughness: .38, metalness: .54 }), [0, .06, -.01]);
      this.spatulaPaddle.rotation.y = -.16;
      this.roundedOutline(this.spatulaPaddle, 1.04);
      this.setSpatula('iron_spatula');
    }

    createSteam() {
      const T = this.T;
      const material = this.material('#F0EEE9', { kind: 'basic', transparent: true, opacity: .42 });
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * .30;
        const curve = new T.CatmullRomCurve3([
          new T.Vector3(x, .42, .05), new T.Vector3(x - .08, .58, .04),
          new T.Vector3(x + .07, .73, .02), new T.Vector3(x - .02, .90, 0)
        ]);
        const mesh = new T.Mesh(new T.TubeGeometry(curve, 18, .018, 6, false), material);
        mesh.visible = false;
        this.wokModel.add(mesh);
        this.steam.push(mesh);
      }
    }

    createServingPlate(point) {
      const T = this.T;
      this.serving = new T.Group();
      this.serving.position.copy(point);
      this.serving.scale.setScalar(clamp(this.worldPerPixel(point) * 94, .64, 1.18));
      this.root.add(this.serving);
      const profile = [new T.Vector2(.10, .025), new T.Vector2(.43, .025), new T.Vector2(.52, .07), new T.Vector2(.67, .10), new T.Vector2(.70, .15), new T.Vector2(.62, .17), new T.Vector2(.48, .12), new T.Vector2(.34, .075), new T.Vector2(.10, .065)];
      const plateGeometry = new T.LatheGeometry(profile, 40);
      const edge = this.mesh(this.serving, plateGeometry, this.material('#473C32', { kind: 'basic', side: T.BackSide }), [0, -.005, 0]);
      edge.scale.set(1.045, 1.05, 1.045);
      this.plate = this.mesh(this.serving, plateGeometry, this.material('#F1E9DA', { roughness: .34 }), [0, 0, 0]);
      this.servingFood = new T.Group();
      this.servingFood.position.y = .16;
      this.serving.add(this.servingFood);
      this.serving.visible = false;
    }

    createHats() {
      const T = this.T;
      this.hatRoot = new T.Group();
      this.hatRoot.name = '3d-chef-hat-anchor';
      this.head.add(this.hatRoot);
      this.hats = { none: null, chef: new T.Group(), fish: new T.Group(), pumpkin: new T.Group() };
      const cream = this.material('#F5F0E7', { roughness: .82 });
      const creamDark = this.material('#D4C7B5', { roughness: .77 });
      const edge = this.material('#343230', { kind: 'basic' });
      const chef = this.hats.chef;
      this.hatRoot.add(chef);
      const brimOutline = new T.Mesh(new T.CylinderGeometry(.54, .57, .11, 36), edge);
      brimOutline.position.set(0, .68, .035);
      brimOutline.scale.set(1.035, 1.10, 1.035);
      chef.add(brimOutline);
      const brim = new T.Mesh(new T.CylinderGeometry(.54, .57, .11, 36), creamDark);
      brim.position.set(0, .68, .035);
      chef.add(brim);
      const band = new T.Mesh(new T.CylinderGeometry(.43, .45, .18, 32), cream);
      band.position.set(0, .80, .02);
      chef.add(band);
      for (const [x, y, sx, sy, sz] of [
        [-.25, .91, .30, .25, .29], [0, 1.00, .32, .31, .30], [.25, .91, .30, .25, .29]
      ]) {
        const puffOutline = this.sphere(chef, edge, [x, y, .02], [sx * 1.025, sy * 1.025, sz * 1.025], 22);
        puffOutline.renderOrder = 5;
        const puff = this.sphere(chef, cream, [x, y, .045], [sx, sy, sz], 24);
        puff.renderOrder = 6;
      }

      const fish = this.hats.fish;
      this.hatRoot.add(fish);
      const bandCurve = new T.CatmullRomCurve3([
        new T.Vector3(-.73, .55, .22), new T.Vector3(-.54, .67, .48),
        new T.Vector3(0, .73, .62), new T.Vector3(.52, .67, .47), new T.Vector3(.73, .55, .20)
      ]);
      fish.add(new T.Mesh(new T.TubeGeometry(bandCurve, 28, .055, 10, false), this.material('#B9D1D4')));
      const fishBody = this.sphere(fish, this.material('#E8B66F'), [.38, .76, .56], [.25, .13, .12], 20);
      fishBody.rotation.z = -.22;
      const fishTail = this.mesh(fish, new T.ConeGeometry(.12, .25, 5), this.material('#C59152'), [.58, .78, .54]);
      fishTail.rotation.z = -Math.PI / 2;
      this.sphere(fish, edge, [.31, .79, .675], [.022, .022, .016], 12);

      const pumpkin = this.hats.pumpkin;
      this.hatRoot.add(pumpkin);
      const pumpkinMat = this.material('#E99B4B', { roughness: .72 });
      this.sphere(pumpkin, pumpkinMat, [0, .76, .04], [.51, .47, .42], 28);
      for (const x of [-.31, -.16, 0, .16, .31]) {
        const groove = new T.Mesh(new T.TorusGeometry(.37, .014, 6, 24, Math.PI), this.material('#B96D35'));
        groove.position.set(x, .77, .19 + Math.sqrt(Math.max(0, .12 - x * x)) * .35);
        groove.rotation.y = Math.PI / 2;
        pumpkin.add(groove);
      }
      this.cylinderBetween(pumpkin, [0, 1.12, .02], [.04, 1.30, .03], .055, this.material('#66835D'));
      this.setHat('chef');
    }

    makeFood(item, size = .12) {
      const T = this.T;
      const group = new T.Group();
      const color = item?.color || '#EFC77E';
      const base = this.material(color, { roughness: .62 });
      const white = this.material('#F6F0E3', { roughness: .72 });
      const dark = this.material('#947047', { roughness: .72 });
      const id = item?.id || '';
      if (id === 'greens' || id === 'scallion_garlic' || id === 'sprout') {
        for (let i = 0; i < 3; i++) {
          const leaf = this.sphere(group, base, [(i - 1) * size * .58, size * .18, (i % 2 ? -.13 : .13) * size], [size * .82, size * .20, size * .38], 16);
          leaf.rotation.y = (i - 1) * .42;
          leaf.rotation.z = (i - 1) * .15;
        }
      } else if (/noodle|hefen/.test(id)) {
        const curve = new T.CatmullRomCurve3([
          new T.Vector3(-size, 0, 0), new T.Vector3(-size * .55, size * .35, size * .2),
          new T.Vector3(0, size * .12, -size * .15), new T.Vector3(size * .55, size * .42, size * .12),
          new T.Vector3(size, size * .20, 0)
        ]);
        group.add(new T.Mesh(new T.TubeGeometry(curve, 20, size * .16, 7, false), base));
        const loop = new T.Mesh(new T.TubeGeometry(curve, 20, size * .11, 7, false), white);
        loop.position.y = size * .18;
        group.add(loop);
      } else if (id === 'egg') {
        this.sphere(group, white, [0, 0, 0], [size * 1.1, size * .28, size * .9], 18);
        this.sphere(group, base, [size * .08, size * .26, 0], [size * .43, size * .16, size * .40], 18);
      } else if (/rice|huibing|cake/.test(id)) {
        for (let i = 0; i < 5; i++) {
          this.sphere(group, base, [Math.sin(i * 2.2) * size * .55, (i % 2) * size * .18, Math.cos(i * 1.7) * size * .45], [size * .40, size * .17, size * .23], 12);
        }
      } else if (/seasoning|soy|oil|cumin|spice|sauce|scallion|garlic/.test(id)) {
        for (let i = 0; i < 5; i++) {
          this.sphere(group, base, [Math.sin(i * 5.4) * size * .58, size * .06, Math.cos(i * 4.1) * size * .45], [size * .14, size * .12, size * .14], 10);
        }
      } else {
        const slice = this.sphere(group, base, [0, 0, 0], [size * 1.02, size * .30, size * .72], 18);
        slice.rotation.y = -.18;
        if (/tomato/.test(id)) this.sphere(group, this.material('#F3BF77'), [0, size * .21, 0], [size * .42, size * .10, size * .34], 14);
        if (/shrimp/.test(id)) {
          const curve = new T.CatmullRomCurve3([
            new T.Vector3(-size * .65, size * .15, 0), new T.Vector3(-size * .35, size * .5, 0),
            new T.Vector3(size * .30, size * .5, 0), new T.Vector3(size * .65, size * .15, 0)
          ]);
          group.add(new T.Mesh(new T.TubeGeometry(curve, 12, size * .18, 7, false), white));
        }
        if (/tofu/.test(id)) this.sphere(group, dark, [size * .45, size * .05, -size * .2], [size * .28, size * .19, size * .25], 12);
      }
      return group;
    }

    createTray(point, record, category, index) {
      const T = this.T;
      const tray = new T.Group();
      tray.position.copy(point);
      const size = clamp(this.worldPerPixel(point) * 44, .43, .78);
      tray.scale.setScalar(size);
      const enabled = Boolean(record?.item && record.enabled);
      const shell = this.mesh(tray, this.roundedPrism(1, .76, .18, .10, .02),
        this.material(enabled ? '#93816A' : '#B4AA9B', { roughness: .72 }), [0, 0, 0]);
      this.roundedOutline(shell, 1.025);
      const top = this.mesh(tray, this.roundedPrism(.92, .68, .055, .085, .012),
        this.material(enabled ? '#F1EBDD' : '#DCD7CE', { roughness: .58 }), [0, .16, 0]);
      top.renderOrder = 4;
      if (record?.item && enabled) {
        for (let i = 0; i < 3; i++) {
          const food = this.makeFood(record.item, .16);
          food.position.set((i - 1) * .20, .22, (i % 2 ? -.10 : .10));
          food.rotation.y = i * .55;
          tray.add(food);
        }
      } else if (record?.item) {
        const sample = this.sphere(tray, this.material('#A69B8B', { roughness: .85 }), [0, .205, 0], [.20, .035, .14], 12);
        sample.material.transparent = true;
        sample.material.opacity = .48;
      }
      this.trayRoot.add(tray);
      if (record?.item) {
        const target = point.clone();
        target.y += .24 * size;
        this.trays.set(record.item.id, { position: target, category, index, enabled });
      }
    }

    setTrays({ seasonings = [], ingredients = [] } = {}) {
      this.clearGroup(this.trayRoot);
      this.trays.clear();
      seasoningSlots.forEach(([x, y], index) => {
        this.createTray(this.screenPoint(x / 800, y / 520), seasonings[index], 'seasonings', index);
      });
      ingredientSlots.forEach(([x, y], index) => {
        this.createTray(this.screenPoint(x / 800, y / 520), ingredients[index], 'ingredients', index);
      });
    }

    clearGroup(group) {
      const removed = [...group.children];
      for (const child of removed) {
        group.remove(child);
        child.traverse?.(object => { if (object.isMesh) object.geometry?.dispose(); });
      }
    }

    trayTarget(itemId) {
      const tray = this.trays.get(itemId);
      return tray ? tray.position.clone() : this.panBase.clone().add(new this.T.Vector3(0, .18, .3));
    }

    worldInPan(local) {
      this.scene.updateMatrixWorld(true);
      return this.wokModel.localToWorld(new this.T.Vector3(local[0], local[1], local[2]));
    }

    stir(item, side = 'left') {
      if (!item) return this.trayTarget(null);
      this.stirStartedAt = performance.now();
      this.stirSide = side;
      const tray = this.trays.get(item.id);
      const from = tray?.position.clone() || this.panBase.clone().add(new this.T.Vector3(side === 'left' ? -1.1 : 1.1, .2, .4));
      const to = this.worldInPan([Math.random() * .72 - .36, .34 + Math.random() * .12, Math.random() * .55 - .25]);
      const flight = this.makeFood(item, this.panScale * .14);
      flight.position.copy(from);
      this.scene.add(flight);
      this.flights.push({ object: flight, from, to, item, start: performance.now(), duration: 460 + Math.random() * 100 });
      return to.clone();
    }

    addPanFood(item) {
      const size = .17 + Math.random() * .04;
      const food = this.makeFood(item, size);
      food.position.set(Math.random() * .76 - .38, .34 + Math.random() * .10, Math.random() * .56 - .28);
      food.rotation.y = Math.random() * Math.PI;
      food.userData.basePosition = food.position.clone();
      food.userData.phase = Math.random() * Math.PI * 2;
      this.panFoodsRoot.add(food);
      this.panFoods.push(food);
      if (this.panFoods.length > 42) {
        const old = this.panFoods.shift();
        this.panFoodsRoot.remove(old);
        old.traverse(object => { if (object.isMesh) object.geometry?.dispose(); });
      }
    }

    toss(index) {
      this.tossIndex = index;
      this.tossStartedAt = performance.now();
      for (const food of this.panFoods) food.userData.tossAt = this.tossStartedAt;
    }

    setSteam(enabled) {
      this.steamEnabled = Boolean(enabled);
      for (const line of this.steam) line.visible = this.steamEnabled;
    }

    serve(recipe, ingredients = []) {
      this.serving.visible = true;
      this.serving.scale.setScalar(clamp(this.worldPerPixel(this.serving.position) * 94, .64, 1.18));
      this.clearGroup(this.servingFood);
      const source = ingredients.length ? ingredients : [{ color: recipe?.plateColor || '#EFC77E', id: 'rice' }];
      for (let i = 0; i < 11; i++) {
        const item = source[i % source.length];
        const food = this.makeFood(item, .15 + (i % 3) * .015);
        const angle = i * 2.399;
        const radius = .20 + (i % 3) * .09;
        food.position.set(Math.cos(angle) * radius, .18 + (i % 4) * .015, Math.sin(angle) * radius);
        food.rotation.y = angle;
        this.servingFood.add(food);
      }
      this.servingStart = performance.now();
    }

    reset() {
      this.setSteam(false);
      this.serving.visible = false;
      this.clearGroup(this.servingFood);
      this.clearGroup(this.panFoodsRoot);
      this.panFoods = [];
      for (const flight of this.flights) {
        this.scene.remove(flight.object);
        flight.object.traverse(object => { if (object.isMesh) object.geometry?.dispose(); });
      }
      this.flights = [];
      this.tossStartedAt = -1e9;
      this.stirStartedAt = -1e9;
      this.wokPivot.position.copy(this.panBase);
      this.wokPivot.rotation.set(0, 0, 0);
      this.spatulaPivot.rotation.set(0, 0, 0);
    }

    setWok(style) {
      if (!this.panBody) return;
      const cream = style === 'cream_wok';
      this.panBody.material = this.material(cream ? '#E8D7BD' : '#465054', { roughness: cream ? .53 : .32, metalness: cream ? .12 : .58, side: this.T.DoubleSide });
      this.innerRing.material = this.material(cream ? '#C3AD8D' : '#BAC0BE', { roughness: .28, metalness: cream ? .1 : .64 });
      this.innerSurface.material = this.material(cream ? '#8F8069' : '#273235', { roughness: .44, metalness: .24, side: this.T.DoubleSide });
    }

    setStowed(value) {
      this.root.visible = !Boolean(value);
    }

    setSpatula(style) {
      if (!this.spatulaHandle) return;
      const wooden = style === 'wood_spatula';
      this.spatulaHandle.material = this.material(wooden ? '#A97845' : '#B5BFBD', { roughness: wooden ? .7 : .34, metalness: wooden ? 0 : .55 });
      this.spatulaPaddle.material = this.material(wooden ? '#C0915A' : '#9DA8A7', { roughness: wooden ? .7 : .34, metalness: wooden ? 0 : .55 });
    }

    setHat(id) {
      for (const [name, group] of Object.entries(this.hats)) if (group) group.visible = name === id;
    }

    update(now) {
      const stirAge = now - this.stirStartedAt;
      if (stirAge >= 0 && stirAge < 520) {
        const t = stirAge / 520;
        this.wokPivot.rotation.z = Math.sin(t * Math.PI * 2) * .045;
        this.wokPivot.rotation.x = Math.sin(t * Math.PI * 2 + (this.stirSide === 'left' ? 0 : Math.PI)) * .025;
        this.spatulaPivot.rotation.z = Math.sin(t * Math.PI * 2) * .28;
      } else if (now - this.tossStartedAt < 700) {
        const t = clamp((now - this.tossStartedAt) / 700, 0, 1);
        const lift = Math.sin(t * Math.PI) * .38;
        this.wokPivot.position.y = this.panBase.y + lift;
        this.wokPivot.rotation.z = Math.sin(t * Math.PI * 2) * .17;
        this.wokPivot.rotation.x = Math.sin(t * Math.PI) * .10;
        this.spatulaPivot.rotation.z = Math.sin(t * Math.PI * 2) * .42;
      } else {
        this.wokPivot.position.y += (this.panBase.y - this.wokPivot.position.y) * .22;
        this.wokPivot.rotation.z *= .78;
        this.wokPivot.rotation.x *= .78;
        this.spatulaPivot.rotation.z *= .78;
      }

      const tossAge = now - this.tossStartedAt;
      for (const food of this.panFoods) {
        const base = food.userData.basePosition;
        const launchAt = food.userData.tossAt ?? this.tossStartedAt;
        const age = now - launchAt;
        if (tossAge < 700 && age >= 0 && age < 700) {
          const t = age / 700;
          food.position.copy(base);
          food.position.y += Math.sin(t * Math.PI) * (.45 + (food.userData.phase || 0) % .18);
          food.position.x += Math.sin(t * Math.PI * 2 + food.userData.phase) * .14;
          food.rotation.z = Math.sin(t * Math.PI * 2 + food.userData.phase) * .5;
        } else {
          food.position.copy(base);
          food.rotation.z *= .78;
        }
      }

      for (let i = this.flights.length - 1; i >= 0; i--) {
        const flight = this.flights[i];
        const t = clamp((now - flight.start) / flight.duration, 0, 1);
        const eased = 1 - (1 - t) ** 3;
        flight.object.position.lerpVectors(flight.from, flight.to, eased);
        flight.object.position.y += Math.sin(Math.PI * t) * .55;
        flight.object.rotation.set(t * 3, t * 2.2, t * 4);
        if (t >= 1) {
          this.scene.updateMatrixWorld(true);
          const local = this.wokModel.worldToLocal(flight.to.clone());
          flight.object.position.copy(local);
          flight.object.scale.setScalar(1 / this.panScale);
          flight.object.rotation.set(0, Math.random() * Math.PI, 0);
          flight.object.userData.basePosition = local.clone();
          flight.object.userData.phase = Math.random() * Math.PI * 2;
          this.wokModel.remove(flight.object);
          this.panFoodsRoot.add(flight.object);
          this.panFoods.push(flight.object);
          this.flights.splice(i, 1);
        }
      }

      if (this.steamEnabled) {
        const bob = Math.sin(now / 310) * .04;
        this.steam.forEach((line, index) => {
          line.position.y = bob + Math.sin(now / 430 + index) * .035;
          line.material.opacity = .22 + .24 * (0.5 + 0.5 * Math.sin(now / 260 + index * .9));
        });
      }
      if (this.serving?.visible) {
        const age = now - this.servingStart;
        const pop = Math.min(1, age / 260);
        this.serving.scale.setScalar(this.serving.scale.x * .0 + clamp(this.worldPerPixel(this.serving.position) * 94, .64, 1.18) * (.78 + .22 * (1 - Math.cos(pop * Math.PI))));
      }
    }

    destroy() {
      this.stopFrameUpdate?.();
      this.reset();
      this.head.remove(this.hatRoot);
      this.scene.remove(this.root);
      this.root.traverse(object => { if (object.isMesh) object.geometry?.dispose(); });
      this.hatRoot.traverse(object => { if (object.isMesh) object.geometry?.dispose(); });
      for (const material of this.materials.values()) material.dispose();
      this.materials.clear();
    }
  }

  window.WokScene = WokScene;
})();
