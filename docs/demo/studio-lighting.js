window.createMaoStudioLights = function (T, renderer, scene, { effects = false, solo = false } = {}) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  if (T.SRGBColorSpace) renderer.outputColorSpace = T.SRGBColorSpace;
  else renderer.outputEncoding = T.sRGBEncoding; // The bundled Three.js revision uses outputEncoding.

  // Three r128 reads scene.environment only for Standard/Physical materials.
  // The home scene already walks its materials when applying the cat palette.
  let environment = null;
  function prepareEnvironment() {
    if (environment) return;
    const box = new T.Scene();
    box.background = new T.Color('#767573');
    const emitters = [];
    function softbox(color, intensity, width, height, x, y, z) {
      const material = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity), side: T.DoubleSide, toneMapped: false });
      const geometry = new T.PlaneGeometry(width, height);
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 1, 0);
      box.add(mesh);
      emitters.push(mesh);
    }
    softbox('#fff7e5', 2.5, 4.3, 2.5, -2.5, 3.8, 2.8);
    softbox('#d3e5ff', 1.6, 2.2, 3.2, 3.3, 2.2, -2.4);
    softbox('#fff1d8', 1.3, 3.4, 1.25, .5, 3.8, -2.8);
    const pmrem = new T.PMREMGenerator(renderer);
    environment = pmrem.fromScene(box, .038, .1, 24);
    scene.environment = environment.texture;
    pmrem.dispose();
    emitters.forEach(mesh => { mesh.geometry.dispose(); mesh.material.dispose(); });
  }
  if (!effects) prepareEnvironment();

  const fill = new T.HemisphereLight('#f6f3ed', '#a4a3a5', .92);
  const key = new T.DirectionalLight('#fff6e9', 1.13);
  const rim = new T.DirectionalLight('#e8f0ff', .62);
  const keys = new T.PointLight('#ffb970', 0, 3.4, 2);
  key.position.set(-3, 5, 4);
  rim.position.set(3, 2.3, -3);
  keys.position.set(0, .85, 1.0);
  scene.add(fill, key, rim, keys);
  const kelvin2800 = new T.Color('#ffb878');
  const neutralKey = new T.Color('#fff6e9');
  const coolRim = new T.Color('#93b5ff');
  const neutralRim = new T.Color('#e8f0ff');

  const shadow = new T.Mesh(new T.PlaneGeometry(solo ? 4.0 : 7.9, solo ? 3.4 : 5.5), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { opacity: { value: .32 }, solo: { value: solo ? 1 : 0 } },
    vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 uv0; uniform float opacity; uniform float solo;
      float oval(vec2 p, vec2 center, vec2 scale){vec2 q=(p-center)*scale; return exp(-dot(q,q));}
      void main(){
        float cat=oval(uv0,vec2(.5,.54),vec2(5.5,7.4));
        float deck=oval(uv0,vec2(.5,.30),vec2(3.3,12.2))*(1.-solo);
        gl_FragColor=vec4(.08,.07,.055,opacity*(cat*.63+deck*.52));
      }`
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -.065, solo ? .07 : .55);
  scene.add(shadow);

  function particles(count, snow) {
    const positions = new Float32Array(count * 3);
    const jitter = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions.set(snow ? [(Math.random() - .5) * 13, Math.random() * 6, (Math.random() - .5) * 8] : [(Math.random() - .5) * 1.65, Math.random() * .78, (Math.random() - .5) * .95], i * 3);
      jitter[i] = Math.random();
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('seed', new T.BufferAttribute(jitter, 1));
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 }, pixel: { value: renderer.getPixelRatio() }, snow: { value: snow ? 1 : 0 } },
      vertexShader: `attribute float seed; uniform float time; uniform float pixel; uniform float snow; varying float strength;
        void main(){
          vec3 p=position;
          if(snow>.5) {p.y=mod(p.y-time*(.24+seed*.45),6.)-.2; p.x+=sin(time*.6+seed*20.)*.4;}
          else {p.x*=.55+time*.65;p.y+=time*.75;p.z*=.5+time*.5;}
          vec4 v=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(pixel*(26.+seed*38.)/max(1.,-v.z),1.,15.);
          strength=mix(1.-smoothstep(.12,1.,time),.65+seed*.30,snow);
        }`,
      fragmentShader: `uniform float snow; varying float strength;
        void main(){vec2 p=gl_PointCoord-.5;float a=(1.-smoothstep(.17,.5,length(p)))*strength;
          gl_FragColor=vec4(mix(vec3(1.,.725,.36),vec3(.97,.97,1.),snow),a*.88);
        }`
    });
    const mesh = new T.Points(geometry, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const snow = effects ? particles(160, true) : null;
  const sparks = effects ? particles(18, false) : null;
  let sparkAt = -Infinity;
  let night = false;
  let mixNight = 0;
  let mixFocus = 0;
  let snowfall = false;
  return {
    prepareEnvironment,
    setNight(value) { night = Boolean(value); },
    setSnow(value) { snowfall = Boolean(value); },
    spark(position) {
      if (!sparks) return;
      sparkAt = performance.now();
      sparks.position.copy(position);
    },
    update(time, factor, focusing, reduceMotion) {
      mixNight += ((night ? 1 : 0) - mixNight) * factor;
      mixFocus += ((focusing ? 1 : 0) - mixFocus) * factor;
      const warmth = Math.max(mixNight, mixFocus * .62);
      key.color.copy(neutralKey).lerp(kelvin2800, warmth);
      key.intensity = 1.13 + warmth * .44;
      fill.intensity = .92 - mixNight * .61 - mixFocus * .12;
      rim.color.copy(neutralRim).lerp(coolRim, mixNight);
      rim.intensity = .62 + mixNight * .52;
      keys.intensity = mixNight * .38 + mixFocus * .24;
      renderer.toneMappingExposure = .91 - mixNight * .09;
      shadow.material.uniforms.opacity.value = .37 + mixNight * .2;
      if (snow) {
        snow.visible = snowfall;
        snow.material.uniforms.time.value = reduceMotion ? 0 : time / 1000;
      }
      if (sparks) {
        const age = (time - sparkAt) / 950;
        sparks.visible = !reduceMotion && age < 1;
        sparks.material.uniforms.time.value = sparks.visible ? age : 0;
      }
      return warmth;
    },
    dispose() {
      if (environment) {
        if (scene.environment === environment.texture) scene.environment = null;
        environment.dispose();
        environment = null;
      }
      for (const mesh of [shadow, snow, sparks]) {
        mesh?.geometry.dispose();
        mesh?.material.dispose();
      }
    }
  };
};
