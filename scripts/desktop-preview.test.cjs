const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const THREE = require('../assets/pet/third-party/7paws/three.min.js');

function loadScript(path, context) {
  vm.runInNewContext(fs.readFileSync(require.resolve(path), 'utf8'), context);
}

test('Christmas lights form two complete rings on the current torso, including its back', () => {
  const window = {};
  loadScript('../src/wok/cat-hoods.js', {window});
  const ctx = { THREE, head: new THREE.Group(), torso: new THREE.Group() };
  const api = { getWokContext: () => ctx };
  for (const radius of [.86, 1.18]) {
    ctx.bodyProfile = String(radius);
    ctx.bodySection = () => ({ x: radius, z: radius, center: -.24 });
    window.CatHoods.applyNeck(api, 'xmas_tree');
    assert.equal(ctx.torso.children.length, 1);
    const mantle = ctx.torso.userData.treeMantle;
    const all = mantle.userData.xmasLights;
    assert.equal(all.length, 40);
    for (const [ring, count] of [[all.filter(l => l.mesh.position.y > -.64),18],
                                 [all.filter(l => l.mesh.position.y <= -.64),22]]) {
      assert.equal(ring.length, count);
      const angles = ring.map(({mesh, brightColor, dimColor}) => {
        const {x,z} = mesh.position;
        assert.ok(mesh.visible && mesh.parent === mantle);
        assert.ok(Math.hypot(x, z + .24) > radius + mesh.geometry.parameters.radius);
        assert.ok(!brightColor.equals(dimColor));
        return Math.atan2(z + .24, x);
      }).sort((a,b) => a-b);
      angles.push(angles[0]+2*Math.PI);
      for (let i=0; i<count; i++) {
        const gap = angles[i+1] - angles[i];
        assert.ok(gap > .2 && gap < .46, 'Missing or duplicate bulb at '+angles[i]);
      }
    }
  }
  window.CatHoods.applyNeck(api, 'none');
  assert.equal(ctx.torso.userData.treeMantle, undefined);
  assert.equal(ctx.torso.children.length,0);
});

test('Applying a keyboard and then selecting native headwear retains DIY coat and painting', () => {
  const window = {}, store = new Map();
  const localStorage = {
    getItem: key=>store.get(key) ?? null,
    setItem: (key,value)=>store.set(key,value),
    removeItem: key=>store.delete(key)
  };
  loadScript('../assets/pet/third-party/7paws/design-engine.js', {window,localStorage});
  const D = window.MaoDesign;
  const pet = {...D.defaults(),coat:'ragdoll',hat:'wizard',head:'data:image/png;base64,AAAA'};
  const board = {...D.defaults(),layout:'104',leftMouse:true,mugColor:'#d85f47',mugStyle:'paw'};
  const result = D.withKeyboard(D.encode(pet),board,['ragdoll']);
  assert.equal(result.coat,pet.coat);
  assert.equal(result.head,pet.head);
  assert.equal(result.hat,pet.hat);
  assert.equal(result.mugColor,board.mugColor);
  assert.equal(result.mugStyle,'paw');
  assert.equal(result.layout,'104');
  assert.equal(result.leftMouse,true);
  localStorage.setItem(D.key,JSON.stringify(D.encode(result)));
  D.useNativeHat();
  const read = () => D.decode(JSON.parse(localStorage.getItem(D.key)),['ragdoll']);
  assert.equal(read().nativeHat,true);
  assert.equal(read().nativeBoard,false);
  D.useNativeBoard();
  assert.equal(read().nativeBoard,true);
  assert.equal(read().head,pet.head);
  assert.equal(read().coat,'ragdoll');
  const single = D.withKeyboard(null,board,[]);
  assert.ok(single.boardOnly);
  localStorage.setItem(D.key,JSON.stringify(D.encode(single)));
  D.useNativeBoard();
  assert.equal(localStorage.getItem(D.key),null);
});
