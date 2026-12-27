const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

test('the two atelier designs survive export, keyboard merge and a new custom painting', () => {
  const ctx = vm.createContext({window:{},console});
  for (const file of ['design-engine','plaza-data']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/pet/third-party/7paws',file+'.js'),'utf8'),ctx);
  }
  const { MaoDesign: D, MaoPlaza: plaza } = ctx.window;
  assert.deepEqual(Object.keys(D.portraits),['xiaoguai','xiaoba']);
  const catalog = plaza.items.pet;
  assert.equal(new Set(catalog.map(c=>c.id)).size,catalog.length);
  for (const [id,name] of [['xiaoguai','猫咪小怪'],['xiaoba','猫咪小八']]) {
    const item = catalog.find(c=>c.id===id);
    assert.equal(item.name,name);
    const pet = plaza.merge({...D.defaults(),layout:'104'},plaza.part(item.data,'pet'),'pet',['custom']);
    const restored = D.decode(JSON.parse(JSON.stringify(D.encode(pet))),['custom']);
    assert.equal(restored.coat,'custom');
    assert.equal(restored.layout,'104');
    assert.equal(restored.pattern,id);
    assert.deepEqual({...restored.studio},{...item.data.studio});
    const withBoard = D.withKeyboard(D.encode(restored),D.defaults(),['custom']);
    assert.equal(withBoard.pattern,id);
    assert.equal(withBoard.eyeStyle,'auto');
    assert.equal(withBoard.studio.showInnerEar,false);
    const edit = D.portraitData(id);
    edit.studio.noseColor = '#010203';
    assert.notEqual(edit.studio.noseColor,D.portraitData(id).studio.noseColor);
  }
  assert.equal(D.decode(D.encode({pattern:'__proto__'}),['custom']).pattern,D.defaults().pattern);
});

test('retired cursor settings keep the 15 classic roles, while follow uses a separate overlay', async () => {
  const {cursorOptions,CURSOR_STATES} = await import('../src/renderer/cursor-pack.js');
  const pref={coat:'orange',cursorLinkCoat:true,cursorSize:64,cursorStyle:'doodle'};
  assert.equal(cursorOptions(pref).pack,'classic');
  assert.deepEqual(cursorOptions({...pref,cursorPack:'blueberry',cursorBerryLink:false}),cursorOptions(pref));
  assert.equal(cursorOptions({...pref,cursorPack:'follow'}).pack,'follow');
  assert.equal(cursorOptions({...pref,cursorLinkCoat:false}).linked,false);
  assert.equal(cursorOptions({cursorPack:'missing',cursorSize:1}).size,48);
  assert.equal(new Set(CURSOR_STATES.map(state=>state.ocr)).size,15);
  for(const def of CURSOR_STATES) assert.ok(def.hx>=0 && def.hx<1 && def.hy>=0 && def.hy<1);
});
