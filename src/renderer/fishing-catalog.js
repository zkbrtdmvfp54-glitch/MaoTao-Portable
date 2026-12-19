// Stable species IDs link the saved collection, habitat, 3D models and keyboard achievement.
// In the Canvas fallback, use the same models baked by scripts/render-fishing.cjs.
const ARCHETYPES = {
  reef:    { size: 54, layer: 'top' },    // 小丑鱼/珊瑚礁鱼轮廓
  tang:    { size: 58, layer: 'mid' },    // 雀鲷/神仙鱼轮廓
  koi:     { size: 68, layer: 'mid' },    // 锦鲤/鲤科轮廓
  jelly:   { size: 62, layer: 'top' },    // 水母/浮游轮廓
  crab:    { size: 58, layer: 'bottom' }, // 螃蟹/甲壳轮廓
  puffer:  { size: 58, layer: 'top' },    // 河豚/箱豚轮廓
  seahorse:{ size: 56, layer: 'mid' },    // 海马/海龙轮廓
  octopus: { size: 60, layer: 'mid' },    // 章鱼/头足轮廓
  turtle:  { size: 74, layer: 'top' },
  shark:   { size: 86, layer: 'mid' },
  ray:     { size: 78, layer: 'bottom' },
  pelagic: { size: 80, layer: 'mid' },
};

// 126 种精编鱼类清单：[id, 中文名, 骨架类型, 稀有度, 基础售价, 基础体重kg]
const RAW_SPECIES = [
  // === 1. 珊瑚礁与小丑鱼家族 (18种) ===
  ['clownfish',      '橙白小丑鱼', 'reef', 'common',    10,  0.18],
  ['tomato_clown',   '番茄小丑鱼', 'reef', 'common',    12,  0.20],
  ['maroon_clown',   '透红小丑鱼', 'reef', 'common',    14,  0.24],
  ['skunk_clown',    '粉背小丑鱼', 'reef', 'common',    13,  0.19],
  ['gold_clown',     '柠檬小丑鱼', 'reef', 'rare',      24,  0.22],
  ['midnight_clown', '午夜小丑鱼', 'reef', 'rare',      28,  0.23],
  ['sakura_anthias', '樱花海金鱼', 'reef', 'rare',      26,  0.21],
  ['coral_goby',     '蜜桃珊瑚虎', 'reef', 'common',    11,  0.15],
  ['neon_dotty',     '霓虹草莓鱼', 'reef', 'rare',      29,  0.20],
  ['flame_hawk',     '火焰鹰鱼',   'reef', 'epic',      64,  0.34],
  ['mandarin_fish',  '七彩麒麟鱼', 'reef', 'epic',      82,  0.26],
  ['royal_gramma',   '双色草莓鱼', 'reef', 'rare',      27,  0.19],
  ['cardinal_fish',  '天竺鲷',     'reef', 'common',    12,  0.16],
  ['banggai_card',   '雷达斑马鱼', 'reef', 'rare',      25,  0.18],
  ['sunburst_fish',  '日出金花鱼', 'reef', 'epic',      68,  0.30],
  ['mint_wrasse',    '薄荷隆头鱼', 'reef', 'rare',      30,  0.32],
  ['aurora_clown',   '极光小丑鱼', 'reef', 'legendary',195,  0.35],
  ['starlight_reef', '星尘珊瑚鱼', 'reef', 'legendary',210,  0.38],

  // === 2. 雀鲷、吊鱼与神仙鱼家族 (18种) ===
  ['blue_tang',      '蓝雀鲷',     'tang', 'rare',      26,  0.36],
  ['yellow_tang',    '黄金吊',     'tang', 'rare',      28,  0.38],
  ['powder_blue',    '粉蓝吊',     'tang', 'rare',      30,  0.42],
  ['purple_tang',    '紫罗兰吊',   'tang', 'epic',      66,  0.45],
  ['green_chromis',  '青魔雀鲷',   'tang', 'common',    11,  0.18],
  ['azure_damsel',   '蓝魔鬼雀',   'tang', 'common',    12,  0.19],
  ['emperor_angel',  '皇后神仙鱼', 'tang', 'epic',      84,  0.72],
  ['flame_angel',    '火焰神仙鱼', 'tang', 'epic',      76,  0.40],
  ['coral_beauty',   '蓝闪电神仙', 'tang', 'rare',      32,  0.34],
  ['lemonpeel_ang',  '柠檬皮神仙', 'tang', 'rare',      30,  0.32],
  ['butterfly_yel',  '人字蝶鱼',   'tang', 'common',    15,  0.28],
  ['copperband',     '三间火箭蝶', 'tang', 'rare',      34,  0.35],
  ['moorish_idol',   '海神像鱼',   'tang', 'epic',      80,  0.52],
  ['sailfin_tang',   '珍珠大帆吊', 'tang', 'rare',      33,  0.48],
  ['achilles_tang',  '鸡心吊',     'tang', 'epic',      88,  0.55],
  ['discus_sky',     '蓝松石七彩', 'tang', 'epic',      78,  0.44],
  ['celestial_tang', '天穹星蓝吊', 'tang', 'legendary',205,  0.68],
  ['eclipse_angel',  '月蚀神仙鱼', 'tang', 'legendary',225,  0.76],

  // === 3. 锦鲤、金鱼与淡水名鱼家族 (18种) ===
  ['gold_koi',       '皇冠锦鲤',   'koi',  'epic',      78,  1.45],
  ['kohaku_koi',     '红白锦鲤',   'koi',  'rare',      34,  1.28],
  ['showa_koi',      '昭和三色鲤', 'koi',  'epic',      74,  1.52],
  ['yamabuki_koi',   '黄金龙凤鲤', 'koi',  'epic',      82,  1.60],
  ['platinum_koi',   '白金锦鲤',   'koi',  'rare',      38,  1.35],
  ['asagi_koi',      '浅黄锦鲤',   'koi',  'rare',      36,  1.30],
  ['sakura_koi',     '樱花锦鲤',   'koi',  'epic',      79,  1.38],
  ['ranchu_gold',    '泰狮兰寿',   'koi',  'common',    15,  0.42],
  ['oranda_red',     '鹤顶红金鱼', 'koi',  'common',    14,  0.38],
  ['calico_ryukin',  '五花琉金',   'koi',  'common',    16,  0.40],
  ['crucian_carp',   '银鲫鱼',     'koi',  'common',     9,  0.55],
  ['cinnamon_cory',  '肉桂鼠鱼',   'koi',  'rare',      26,  0.14],
  ['rainbow_trout',  '虹鳟鱼',     'koi',  'rare',      32,  1.10],
  ['cherry_salmon',  '樱花鲑',     'koi',  'epic',      68,  1.85],
  ['golden_arowana', '过背金龙鱼', 'koi',  'legendary',240,  2.80],
  ['jade_koi',       '翡翠青鲤',   'koi',  'epic',      86,  1.48],
  ['nebula_koi',     '星河锦鲤',   'koi',  'legendary',250,  1.95],
  ['imperial_koi',   '御赐金皇鲤', 'koi',  'legendary',265,  2.20],

  // === 4. 水母与深海发光浮游家族 (16种) ===
  ['jellyfish',      '玻璃水母',   'jelly','legendary',210,  1.24],
  ['moon_jelly',     '海月水母',   'jelly','common',    14,  0.45],
  ['sakura_jelly',   '樱花水母',   'jelly','rare',      30,  0.52],
  ['mint_jelly',     '薄荷气泡母', 'jelly','common',    16,  0.48],
  ['golden_jelly',   '黄金帕劳母', 'jelly','rare',      34,  0.60],
  ['crystal_jelly',  '水晶发光母', 'jelly','epic',      76,  0.82],
  ['rose_jelly',     '玫瑰霞水母', 'jelly','rare',      32,  0.56],
  ['amethyst_jelly', '紫晶星水母', 'jelly','epic',      80,  0.74],
  ['peach_jelly',    '蜜桃灯笼母', 'jelly','common',    15,  0.44],
  ['glacier_jelly',  '冰川幽灵母', 'jelly','epic',      84,  0.90],
  ['comb_jelly',     '彩虹栉水母', 'jelly','epic',      92,  0.66],
  ['sun_jelly',      '向日葵水母', 'jelly','rare',      36,  0.62],
  ['abyss_jelly',    '深渊荧光母', 'jelly','epic',      96,  1.05],
  ['immortal_jelly', '灯塔永生母', 'jelly','legendary',235,  0.95],
  ['aurora_jelly',   '极光琉璃母', 'jelly','legendary',255,  1.36],
  ['dream_jelly',    '梦境星云母', 'jelly','legendary',270,  1.42],

  // === 5. 螃蟹、虾与海底甲壳家族 (15种) ===
  ['crab',           '珊瑚小蟹',   'crab', 'rare',      32,  0.44],
  ['sand_crab',      '沙滩招潮蟹', 'crab', 'common',    11,  0.22],
  ['hermit_crab',    '寄居小蟹',   'crab', 'common',    12,  0.25],
  ['golden_crab',    '黄金面包蟹', 'crab', 'epic',      72,  0.95],
  ['blue_crab',      '蓝花梭子蟹', 'crab', 'rare',      28,  0.68],
  ['sakura_crab',    '樱花小粉蟹', 'crab', 'rare',      30,  0.34],
  ['jade_crab',      '翡翠青蟹',   'crab', 'common',    14,  0.52],
  ['king_crab',      '帝王红巨蟹', 'crab', 'epic',      94,  2.40],
  ['snow_crab',      '雪国松叶蟹', 'crab', 'epic',      86,  1.65],
  ['mint_crab',      '薄荷海星蟹', 'crab', 'rare',      29,  0.36],
  ['amethyst_crab',  '紫晶宝石蟹', 'crab', 'epic',      88,  0.72],
  ['pumpkin_crab',   '南瓜小绒蟹', 'crab', 'common',    15,  0.38],
  ['obsidian_crab',  '玄武岩蟹',   'crab', 'rare',      34,  0.84],
  ['crystal_crab',   '琉璃水晶蟹', 'crab', 'legendary',215,  1.12],
  ['crown_king_crab','皇冠金甲蟹', 'crab', 'legendary',245,  2.85],

  // === 6. 河豚、箱豚与圆滚滚家族 (14种) ===
  ['puffer',         '粉红小河豚', 'puffer','rare',     34,  0.52],
  ['yellow_boxfish', '黄金粒箱豚', 'puffer','common',   15,  0.30],
  ['pea_puffer',     '巧克力娃娃', 'puffer','common',   12,  0.12],
  ['green_puffer',   '潜水艇河豚', 'puffer','common',   14,  0.26],
  ['porcupine_fish', '刺鲀胖胖球', 'puffer','rare',     30,  0.64],
  ['sky_puffer',     '晴空蓝河豚', 'puffer','rare',     32,  0.48],
  ['peach_puffer',   '水蜜桃河豚', 'puffer','common',   16,  0.38],
  ['lavender_puf',   '薰衣草河豚', 'puffer','rare',     35,  0.46],
  ['strawberry_puf', '草莓奶冻豚', 'puffer','epic',     70,  0.58],
  ['mint_puffer',    '薄荷冰淇淋豚','puffer','epic',    74,  0.54],
  ['matcha_boxfish', '抹茶方方豚', 'puffer','rare',     33,  0.36],
  ['snow_puffer',    '雪团小河豚', 'puffer','epic',     78,  0.50],
  ['star_puffer',    '星辰胖河豚', 'puffer','legendary',208,  0.88],
  ['rainbow_puffer', '虹彩泡泡豚', 'puffer','legendary',230,  0.96],

  // === 7. 海马、海龙与优雅游鱼家族 (14种) ===
  ['seahorse',       '黄金小海马', 'seahorse','epic',   88,  0.28],
  ['coral_seahorse', '珊瑚粉海马', 'seahorse','rare',   32,  0.22],
  ['pygmy_seahorse', '豆丁小海马', 'seahorse','common', 15,  0.09],
  ['leafy_dragon',   '叶海龙',     'seahorse','epic',   94,  0.42],
  ['weedy_dragon',   '草海龙',     'seahorse','epic',   86,  0.38],
  ['sky_seahorse',   '碧海蓝海马', 'seahorse','rare',   34,  0.24],
  ['mint_seahorse',  '薄荷绿海马', 'seahorse','common', 16,  0.20],
  ['violet_seahorse','紫罗兰海马', 'seahorse','rare',   36,  0.26],
  ['crimson_seahorse','绯红火海马','seahorse','epic',   82,  0.30],
  ['pearl_seahorse', '珍珠白海马', 'seahorse','rare',   38,  0.25],
  ['amber_seahorse', '琥珀蜜海马', 'seahorse','common', 17,  0.23],
  ['jade_dragon',    '翡翠龙海马', 'seahorse','epic',   90,  0.46],
  ['astral_seahorse','星月神海马', 'seahorse','legendary',228, 0.52],
  ['solar_dragon',   '炽阳金海龙', 'seahorse','legendary',260, 0.64],

  // === 8. 章鱼、鹦鹉螺与萌系头足家族 (13种) ===
  ['octopus',        '紫斑小章鱼', 'octopus','epic',    96,  0.85],
  ['dumbo_octo',     '小飞象章鱼', 'octopus','rare',    36,  0.46],
  ['coral_octo',     '珊瑚红章鱼', 'octopus','common',  16,  0.62],
  ['blue_ring_octo', '蓝环小章鱼', 'octopus','epic',    92,  0.34],
  ['mint_octo',      '薄荷小墨鱼', 'octopus','common',  15,  0.54],
  ['sakura_octo',    '樱花甜章鱼', 'octopus','rare',    34,  0.48],
  ['nautilus_pink',  '粉纹鹦鹉螺', 'octopus','epic',    88,  0.96],
  ['golden_octo',    '金沙小章鱼', 'octopus','rare',    38,  0.72],
  ['midnight_octo',  '深海墨章鱼', 'octopus','rare',    35,  0.88],
  ['sky_squid',      '晴空萤火鱿', 'octopus','epic',    84,  0.58],
  ['snow_octo',      '雪白奶章鱼', 'octopus','epic',    86,  0.66],
  ['crystal_octo',   '琉璃星章鱼', 'octopus','legendary',238,  1.15],
  ['galaxy_kraken',  '星穹小海怪', 'octopus','legendary',280,  1.88],
];

// The original collection is a permanent achievement. New expeditions must
// neither invalidate old saves nor silently move the keyboard goalposts.
export const REWARD_SPECIES_IDS = RAW_SPECIES.map(([id]) => id);
const OCEAN = [
  ['green_turtle',    '绿海龟',     'turtle',  'common',     17,  22],
  ['hawksbill',       '玳瑁',       'turtle',  'rare',       39,  18],
  ['loggerhead',      '蠵龟',       'turtle',  'epic',       78,  42],
  ['reef_shark',      '乌翅真鲨',   'shark',   'common',     18,   9],
  ['hammerhead',      '双髻鲨',     'shark',   'rare',       42,  36],
  ['great_white',     '大白鲨',     'shark',   'epic',       92, 138],
  ['whale_shark',     '鲸鲨',       'shark',   'legendary', 247, 486],
  ['blue_spot_ray',   '蓝斑条尾魟', 'ray',     'common',     16, 2.3],
  ['eagle_ray',       '斑点鹰鳐',   'ray',     'rare',       33,   8],
  ['manta',           '巨型蝠鲼',   'ray',     'epic',       86,  68],
  ['yellowfin',       '黄鳍金枪鱼', 'pelagic', 'common',     14,  13],
  ['swordfish',       '剑鱼',       'pelagic', 'rare',       31,  30],
  ['blue_marlin',     '蓝枪鱼',     'pelagic', 'epic',       85,  61],
  ['sailfish',        '旗鱼',       'pelagic', 'legendary', 214,  28],
];
export const TOTAL_SPECIES_COUNT = RAW_SPECIES.length + OCEAN.length;

export const FISH_CATALOG = Object.fromEntries(
  [...RAW_SPECIES,...OCEAN].map(([id,name,arch,rarity,price,baseKg]) =>
    [id,{id,name,arch,rarity,price,baseKg,...ARCHETYPES[arch]}])
);

export const SPECIES_IDS = Object.keys(FISH_CATALOG);
export const SPECIES_BY_RARITY = {
  common: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'common'),
  rare: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'rare'),
  epic: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'epic'),
  legendary: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'legendary'),
};
