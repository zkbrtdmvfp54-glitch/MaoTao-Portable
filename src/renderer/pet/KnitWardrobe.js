// Keep the same slot IDs as the wardrobe. Only the host can add items to
// ownedWearables. The idle scene never sends a purchase or a settings command.
// Only items whose actual silhouette is a scarf or hat can go on the needles.
const patterns = new Map([
  ['neck:scarf', '红围巾'], ['neck:xmasscarf', '圣诞飘逸围巾'],
  ['head:xmas', '圣诞小红帽'], ['head:beret', '画家贝雷帽'],
  ['head:birthday', '生日派对帽'], ['head:wizard', '魔法巫师帽'],
  ['head:xmas_star', '圣诞星树帽']
]);
const slots = [
  {name:'head', item:'accessory', color:'accessoryColor'},
  {name:'neck', item:'neckAccessory', color:'neckColor'}
];

export class KnitWardrobe {
  constructor() {
    this.worn = {};
    this.saved = {};
    this.revision = 0;
  }

  // Merge only into the live pet. Trying something on takes precedence,
  // and cancelling restores the session outfit, even after a color preview.
  update(source) {
    const {ownedWearables=[], previewSlot, outfitRevision=[], ...prefs} = source;
    this.source = source;
    this.current = prefs;
    slots.forEach(({name, item, color}, index) => {
      if(prefs.knitAutoWear===false)delete this.worn[name];
      if (name === previewSlot) return;
      const key = [prefs.coat,prefs[item], prefs[color], outfitRevision[index]].join(':');
      const removed = this.worn[name] && !ownedWearables.includes(name+':'+this.worn[name]);
      if (this.saved[name] !== key || removed) {
        delete this.worn[name];
        this.saved[name] = key;
        this.revision++;
      }
      if (this.worn[name]) {
        prefs[item] = this.worn[name];
        prefs[color] = 'auto';
      }
    });
    return prefs;
  }

  get tryingOn() {
    return Boolean(this.source?.previewSlot);
  }

  options(allowHead) {
    const groups = [[], []];
    if (this.tryingOn||['brown-pup','pug','dachshund','hamster','grey-rabbit'].includes(this.current?.coat)) return groups;
    for (const key of this.source?.ownedWearables || []) {
      if (!patterns.has(key)) continue;
      const [slot, id] = key.split(':');
      if (slot === 'neck' && id !== this.current.neckAccessory) groups[0].push(key);
      if (slot === 'head' && allowHead && id !== this.current.accessory) groups[1].push(key);
    }
    return groups;
  }

  // Lock one actual wardrobe item before the first stitch. Selecting a
  // category first keeps scarves as likely as hats in a large collection.
  plan(allowHead, random = Math.random) {
    const pools = this.options(allowHead).filter(group => group.length);
    if (!pools.length) return null;
    const pick = items => items[Math.floor(random()*items.length)];
    const key = pick(pick(pools));
    const [slot,id] = key.split(':');
    return Object.freeze({slot, id, name:patterns.get(key), revision:this.revision});
  }

  available(plan, allowHead) {
    if (!plan || this.tryingOn || plan.revision !== this.revision) return false;
    const key = plan.slot + ':' + plan.id;
    if (!patterns.has(key) || !this.source?.ownedWearables?.includes(key)) return false;
    return plan.slot === 'head' ? allowHead && plan.id !== this.current.accessory :
      plan.id !== this.current.neckAccessory;
  }

  dress(plan, allowHead) {
    if (this.source?.knitAutoWear===false||!this.available(plan, allowHead)) return false;
    this.worn[plan.slot] = plan.id;
    return true;
  }
}
