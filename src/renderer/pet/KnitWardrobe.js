// Keep the same slot IDs as the wardrobe. Only the host can add items to
// ownedWearables. The idle scene never sends a purchase or a settings command.
const scarves = new Set(['scarf', 'xmasscarf']);
const hats = new Set(['xmas', 'birthday', 'beret', 'wizard', 'egg', 'xmas_star']);
const slots = [
  {name:'head', item:'accessory', color:'accessoryColor'},
  {name:'neck', item:'neckAccessory', color:'neckColor'}
];

function choices(owned, wearing, allowHead) {
  const groups = [[], [], []];
  for (const key of owned) {
    const [slot, id] = key.split(':');
    if (!id || id === 'none') continue;
    if (slot === 'neck' && id !== wearing.neckAccessory) {
      groups[scarves.has(id) ? 0 : 2].push(key);
    } else if (allowHead && slot === 'head' && id !== wearing.accessory) {
      groups[hats.has(id) ? 1 : 2].push(key);
    }
  }
  return groups;
}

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
      if (name === previewSlot) return;
      const key = [prefs[item], prefs[color], outfitRevision[index]].join(':');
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
    return choices(this.tryingOn ? [] : this.source?.ownedWearables || [], this.current, allowHead);
  }

  // Pick a category first so a large collection of headpieces doesn't
  // drown out the two scarves. Occasionally surprise the player.
  dress(allowHead, random = Math.random) {
    const [scarves, hats, other] = this.options(allowHead);
    const favorites = [scarves, hats].filter(group => group.length);
    const pick = items => items[Math.floor(random()*items.length)];
    const pool = favorites.length && (!other.length || random() < .9) ? pick(favorites) : other;
    if (!pool.length) return false;
    const [slot, id] = pick(pool).split(':');
    this.worn[slot] = id;
    return true;
  }
}
