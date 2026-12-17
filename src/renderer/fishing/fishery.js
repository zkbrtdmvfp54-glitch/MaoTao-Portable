import { FISH_CATALOG } from '../fishing-catalog.js';
import { SEASONS } from './seasons.js';

// Habitats are keyed by stable species IDs. Changing the order of the atlas
// or moving an entry in the UI must never change where a fish can be caught.
export const HABITATS = {
  spring: [
    'clownfish', 'skunk_clown', 'sakura_anthias', 'mandarin_fish', 'mint_wrasse',
    'lemonpeel_ang', 'discus_sky', 'kohaku_koi', 'sakura_koi', 'ranchu_gold',
    'cherry_salmon', 'jade_koi', 'nebula_koi', 'jellyfish', 'sakura_jelly',
    'peach_jelly', 'comb_jelly', 'hermit_crab', 'sakura_crab', 'jade_crab',
    'puffer', 'peach_puffer', 'strawberry_puf', 'matcha_boxfish', 'rainbow_puffer',
    'coral_seahorse', 'weedy_dragon', 'mint_seahorse', 'jade_dragon', 'astral_seahorse',
    'sakura_octo', 'green_turtle', 'hammerhead', 'eagle_ray', 'blue_marlin',
  ],
  summer: [
    'midnight_clown', 'coral_goby', 'neon_dotty', 'banggai_card', 'starlight_reef',
    'purple_tang', 'azure_damsel', 'coral_beauty', 'butterfly_yel', 'moorish_idol',
    'eclipse_angel', 'calico_ryukin', 'moon_jelly', 'crystal_jelly', 'amethyst_jelly',
    'abyss_jelly', 'immortal_jelly', 'dream_jelly', 'sand_crab', 'blue_crab',
    'amethyst_crab', 'green_puffer', 'sky_puffer', 'lavender_puf', 'star_puffer',
    'violet_seahorse', 'octopus', 'dumbo_octo', 'coral_octo', 'midnight_octo',
    'sky_squid', 'galaxy_kraken', 'hawksbill', 'whale_shark', 'blue_spot_ray', 'yellowfin',
  ],
  autumn: [
    'tomato_clown', 'maroon_clown', 'gold_clown', 'flame_hawk', 'sunburst_fish',
    'yellow_tang', 'flame_angel', 'copperband', 'achilles_tang', 'gold_koi',
    'showa_koi', 'yamabuki_koi', 'oranda_red', 'cinnamon_cory', 'golden_arowana',
    'imperial_koi', 'golden_jelly', 'rose_jelly', 'sun_jelly', 'crab',
    'golden_crab', 'king_crab', 'pumpkin_crab', 'crown_king_crab', 'yellow_boxfish',
    'pea_puffer', 'seahorse', 'leafy_dragon', 'crimson_seahorse', 'amber_seahorse',
    'solar_dragon', 'golden_octo', 'loggerhead', 'reef_shark', 'sailfish',
  ],
  winter: [
    'royal_gramma', 'cardinal_fish', 'aurora_clown', 'blue_tang', 'powder_blue',
    'green_chromis', 'emperor_angel', 'sailfin_tang', 'celestial_tang', 'platinum_koi',
    'asagi_koi', 'crucian_carp', 'rainbow_trout', 'mint_jelly', 'glacier_jelly',
    'aurora_jelly', 'snow_crab', 'mint_crab', 'obsidian_crab', 'crystal_crab',
    'porcupine_fish', 'mint_puffer', 'snow_puffer', 'pygmy_seahorse', 'sky_seahorse',
    'pearl_seahorse', 'blue_ring_octo', 'mint_octo', 'nautilus_pink', 'snow_octo',
    'crystal_octo', 'great_white', 'manta', 'swordfish',
  ]
};
export const HOME = Object.fromEntries(Object.entries(HABITATS)
  .flatMap(([island, ids]) => ids.map(id => [id, island])));
export const LAYERS = ['bottom','mid','top'];
export const LAYER_NAMES = {bottom:'深水',mid:'中层',top:'浅水'};
export const BAG_LIMIT = 120;
export const ROD_CAP = 9;
export const TANKS = [
  { id:'lagoon', name:'晴空珊瑚湾' },
  { id:'moon', name:'月光水母宫' },
  { id:'forest', name:'沉木水草庭' }
];
export const RARITIES = ['common','rare','epic','legendary'];
export const VARIANTS = ['normal','shiny','chromatic'];
export const waitSeconds = level => Math.max(14,28-(level-1)*1.8);
export const fishPrice = (tpl,variant='normal',jumbo=false) => Math.max(1,
  Math.round(tpl.price * (variant==='chromatic'?4.5:variant==='shiny'?2.2:1) * (jumbo?1.4:1) / 10));
export const variantKey = fish => fish.speciesId+':'+fish.variant;

// Keep every species available at any time. Match light to swimming depth
// and bias gently towards incomplete pages without making duplicates impossible.
export function pickSpecies(engine, rarity, variant) {
  const pool = HABITATS[engine.islandId].filter(id=>FISH_CATALOG[id].rarity===rarity);
  const weights = pool.map(id=>(FISH_CATALOG[id].layer===LAYERS[engine.timeModeIdx]?2:1) *
    (engine.discovered.has(id+':'+variant)?1:2.5));
  let target = Math.random()*weights.reduce((a,b)=>a+b,0);
  for (const [i,w] of weights.entries()) if ((target-=w)<0) return pool[i];
  return pool[pool.length-1];
}

export function pickChromatic(e) {
  const stock=HABITATS[e.islandId];
  const missing=stock.filter(id=>!e.discovered.has(id+':chromatic'));
  const pool=missing.length?missing:stock;
  return pool[Math.floor(Math.random()*pool.length)];
}

export function localDay(now=new Date()) {
  return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
}
export function newLog(day) {
  return {day, catches:0, precision:0, local:0, claimed:[]};
}
export function orders(log) {
  const island = SEASONS[log.day%SEASONS.length];
  return [
    {id:'catches',label:'丰收第一篓',detail:'任意岛钓到 4 尾鱼',goal:4,coins:5},
    {id:'local',label:island.name+'考察',detail:`在${island.name}钓到 3 尾鱼`,goal:3,coins:8},
    {id:'precision',label:'抛竿高手',detail:'命中金圈并钓到 2 尾鱼',goal:2,coins:12}
  ];
}
export function exhibitScore(fish) {
  const unique = new Set(fish.map(f=>f.speciesId));
  const origins = new Set(fish.map(f=>HOME[f.speciesId]));
  const points = unique.size*3 + origins.size*4 + fish.reduce((n,f)=>
    n+RARITIES.indexOf(f.rarity)+VARIANTS.indexOf(f.variant)*2+(f.jumbo?1:0),0);
  const rank = points>=90?'星海典藏':points>=55?'四季珍藏':points>=25?'珊瑚小馆':'溪畔展缸';
  const next = [25,55,90].find(goal=>goal>points);
  return {points,rank,next,unique:unique.size,origins:origins.size};
}
