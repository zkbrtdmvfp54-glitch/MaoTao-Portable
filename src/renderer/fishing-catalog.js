/**
 * 毛桃摸鱼水族馆 · 126 种完整海洋与淡水鱼类图鉴
 * 复用 8 大高精 16-bit 描边像素轮廓（col/row），按真实/幻想鱼种定制独立配色滤镜、稀有度、泳层与基础体重
 */

// 8 套基础高精像素骨架（对应 assets/pet/processed/fishing-sprites.png 的 4×2 网格）
const ARCHETYPES = {
  reef:    { col: 0, row: 0, size: 54, layer: 'top' },    // 小丑鱼/珊瑚礁鱼轮廓
  tang:    { col: 1, row: 0, size: 58, layer: 'mid' },    // 雀鲷/神仙鱼轮廓
  koi:     { col: 2, row: 0, size: 68, layer: 'mid' },    // 锦鲤/鲤科轮廓
  jelly:   { col: 3, row: 0, size: 62, layer: 'top' },    // 水母/浮游轮廓
  crab:    { col: 0, row: 1, size: 58, layer: 'bottom' }, // 螃蟹/甲壳轮廓
  puffer:  { col: 1, row: 1, size: 58, layer: 'top' },    // 河豚/箱豚轮廓
  seahorse:{ col: 2, row: 1, size: 56, layer: 'mid' },    // 海马/海龙轮廓
  octopus: { col: 3, row: 1, size: 60, layer: 'mid' },    // 章鱼/头足轮廓
};

// 126 种精编鱼类清单：[id, 中文名, 骨架类型, 稀有度, 基础售价, 基础体重kg, 专属色相偏移deg, 饱和度, 亮度]
const RAW_SPECIES = [
  // === 1. 珊瑚礁与小丑鱼家族 (18种) ===
  ['clownfish',      '橙白小丑鱼', 'reef', 'common',    10,  0.18,   0, 1.00, 1.00],
  ['tomato_clown',   '番茄小丑鱼', 'reef', 'common',    12,  0.20, -18, 1.25, 0.96],
  ['maroon_clown',   '透红小丑鱼', 'reef', 'common',    14,  0.24, -26, 1.35, 0.88],
  ['skunk_clown',    '粉背小丑鱼', 'reef', 'common',    13,  0.19, -35, 0.90, 1.10],
  ['gold_clown',     '柠檬小丑鱼', 'reef', 'rare',      24,  0.22,  26, 1.18, 1.08],
  ['midnight_clown', '午夜小丑鱼', 'reef', 'rare',      28,  0.23, 210, 0.70, 0.62],
  ['sakura_anthias', '樱花海金鱼', 'reef', 'rare',      26,  0.21, -42, 1.15, 1.12],
  ['coral_goby',     '蜜桃珊瑚虎', 'reef', 'common',    11,  0.15, -10, 0.95, 1.08],
  ['neon_dotty',     '霓虹草莓鱼', 'reef', 'rare',      29,  0.20, -58, 1.35, 1.05],
  ['flame_hawk',     '火焰鹰鱼',   'reef', 'epic',      64,  0.34, -22, 1.45, 0.98],
  ['mandarin_fish',  '七彩麒麟鱼', 'reef', 'epic',      82,  0.26, 168, 1.40, 1.04],
  ['royal_gramma',   '双色草莓鱼', 'reef', 'rare',      27,  0.19, 275, 1.25, 1.02],
  ['cardinal_fish',  '天竺鲷',     'reef', 'common',    12,  0.16,  14, 0.88, 1.06],
  ['banggai_card',   '雷达斑马鱼', 'reef', 'rare',      25,  0.18, 195, 0.45, 1.08],
  ['sunburst_fish',  '日出金花鱼', 'reef', 'epic',      68,  0.30,  18, 1.35, 1.10],
  ['mint_wrasse',    '薄荷隆头鱼', 'reef', 'rare',      30,  0.32, 118, 1.05, 1.06],
  ['aurora_clown',   '极光小丑鱼', 'reef', 'legendary',195,  0.35, 145, 1.35, 1.14],
  ['starlight_reef', '星尘珊瑚鱼', 'reef', 'legendary',210,  0.38, 255, 1.30, 1.12],

  // === 2. 雀鲷、吊鱼与神仙鱼家族 (18种) ===
  ['blue_tang',      '蓝雀鲷',     'tang', 'rare',      26,  0.36,   0, 1.00, 1.00],
  ['yellow_tang',    '黄金吊',     'tang', 'rare',      28,  0.38, 168, 1.35, 1.15],
  ['powder_blue',    '粉蓝吊',     'tang', 'rare',      30,  0.42, -16, 0.95, 1.12],
  ['purple_tang',    '紫罗兰吊',   'tang', 'epic',      66,  0.45,  48, 1.22, 0.96],
  ['green_chromis',  '青魔雀鲷',   'tang', 'common',    11,  0.18, -58, 1.10, 1.08],
  ['azure_damsel',   '蓝魔鬼雀',   'tang', 'common',    12,  0.19,  10, 1.18, 1.04],
  ['emperor_angel',  '皇后神仙鱼', 'tang', 'epic',      84,  0.72, -12, 1.25, 1.02],
  ['flame_angel',    '火焰神仙鱼', 'tang', 'epic',      76,  0.40, 138, 1.40, 1.02],
  ['coral_beauty',   '蓝闪电神仙', 'tang', 'rare',      32,  0.34,  34, 1.20, 0.96],
  ['lemonpeel_ang',  '柠檬皮神仙', 'tang', 'rare',      30,  0.32, 182, 1.30, 1.14],
  ['butterfly_yel',  '人字蝶鱼',   'tang', 'common',    15,  0.28, 162, 1.15, 1.12],
  ['copperband',     '三间火箭蝶', 'tang', 'rare',      34,  0.35, 148, 1.10, 1.08],
  ['moorish_idol',   '海神像鱼',   'tang', 'epic',      80,  0.52, 190, 0.85, 1.10],
  ['sailfin_tang',   '珍珠大帆吊', 'tang', 'rare',      33,  0.48,  85, 0.92, 1.02],
  ['achilles_tang',  '鸡心吊',     'tang', 'epic',      88,  0.55,  22, 0.72, 0.72],
  ['discus_sky',     '蓝松石七彩', 'tang', 'epic',      78,  0.44, -24, 1.28, 1.10],
  ['celestial_tang', '天穹星蓝吊', 'tang', 'legendary',205,  0.68,  64, 1.35, 1.12],
  ['eclipse_angel',  '月蚀神仙鱼', 'tang', 'legendary',225,  0.76, 265, 1.25, 0.92],

  // === 3. 锦鲤、金鱼与淡水名鱼家族 (18种) ===
  ['gold_koi',       '皇冠锦鲤',   'koi',  'epic',      78,  1.45,   0, 1.00, 1.00],
  ['kohaku_koi',     '红白锦鲤',   'koi',  'rare',      34,  1.28, -14, 1.15, 1.04],
  ['showa_koi',      '昭和三色鲤', 'koi',  'epic',      74,  1.52, -22, 1.10, 0.92],
  ['yamabuki_koi',   '黄金龙凤鲤', 'koi',  'epic',      82,  1.60,  22, 1.35, 1.10],
  ['platinum_koi',   '白金锦鲤',   'koi',  'rare',      38,  1.35, 190, 0.25, 1.18],
  ['asagi_koi',      '浅黄锦鲤',   'koi',  'rare',      36,  1.30, 175, 0.95, 1.02],
  ['sakura_koi',     '樱花锦鲤',   'koi',  'epic',      79,  1.38, -42, 1.20, 1.12],
  ['ranchu_gold',    '泰狮兰寿',   'koi',  'common',    15,  0.42,   8, 1.18, 1.05],
  ['oranda_red',     '鹤顶红金鱼', 'koi',  'common',    14,  0.38, -16, 1.12, 1.08],
  ['calico_ryukin',  '五花琉金',   'koi',  'common',    16,  0.40,  16, 1.15, 1.02],
  ['crucian_carp',   '银鲫鱼',     'koi',  'common',     9,  0.55, 195, 0.35, 1.02],
  ['cinnamon_cory',  '肉桂鼠鱼',   'koi',  'rare',      26,  0.14,  12, 0.90, 0.96],
  ['rainbow_trout',  '虹鳟鱼',     'koi',  'rare',      32,  1.10, 112, 0.95, 1.02],
  ['cherry_salmon',  '樱花鲑',     'koi',  'epic',      68,  1.85, -34, 1.05, 1.04],
  ['golden_arowana', '过背金龙鱼', 'koi',  'legendary',240,  2.80,  28, 1.45, 1.10],
  ['jade_koi',       '翡翠青鲤',   'koi',  'epic',      86,  1.48, 108, 1.18, 1.04],
  ['nebula_koi',     '星河锦鲤',   'koi',  'legendary',250,  1.95, 250, 1.32, 1.08],
  ['imperial_koi',   '御赐金皇鲤', 'koi',  'legendary',265,  2.20,  15, 1.40, 1.14],

  // === 4. 水母与深海发光浮游家族 (16种) ===
  ['jellyfish',      '玻璃水母',   'jelly','legendary',210,  1.24,   0, 1.00, 1.00],
  ['moon_jelly',     '海月水母',   'jelly','common',    14,  0.45, -18, 0.85, 1.10],
  ['sakura_jelly',   '樱花水母',   'jelly','rare',      30,  0.52,  82, 1.25, 1.08],
  ['mint_jelly',     '薄荷气泡母', 'jelly','common',    16,  0.48, -68, 1.10, 1.08],
  ['golden_jelly',   '黄金帕劳母', 'jelly','rare',      34,  0.60, 165, 1.35, 1.08],
  ['crystal_jelly',  '水晶发光母', 'jelly','epic',      76,  0.82, -32, 1.15, 1.16],
  ['rose_jelly',     '玫瑰霞水母', 'jelly','rare',      32,  0.56,  98, 1.30, 1.02],
  ['amethyst_jelly', '紫晶星水母', 'jelly','epic',      80,  0.74,  28, 1.32, 1.04],
  ['peach_jelly',    '蜜桃灯笼母', 'jelly','common',    15,  0.44, 130, 1.18, 1.08],
  ['glacier_jelly',  '冰川幽灵母', 'jelly','epic',      84,  0.90, -40, 0.92, 1.18],
  ['comb_jelly',     '彩虹栉水母', 'jelly','epic',      92,  0.66,  55, 1.40, 1.10],
  ['sun_jelly',      '向日葵水母', 'jelly','rare',      36,  0.62, 150, 1.30, 1.06],
  ['abyss_jelly',    '深渊荧光母', 'jelly','epic',      96,  1.05,  14, 1.45, 0.88],
  ['immortal_jelly', '灯塔永生母', 'jelly','legendary',235,  0.95, 112, 1.35, 1.12],
  ['aurora_jelly',   '极光琉璃母', 'jelly','legendary',255,  1.36, -54, 1.38, 1.14],
  ['dream_jelly',    '梦境星云母', 'jelly','legendary',270,  1.42,  66, 1.42, 1.12],

  // === 5. 螃蟹、虾与海底甲壳家族 (15种) ===
  ['crab',           '珊瑚小蟹',   'crab', 'rare',      32,  0.44,   0, 1.00, 1.00],
  ['sand_crab',      '沙滩招潮蟹', 'crab', 'common',    11,  0.22,  26, 0.90, 1.08],
  ['hermit_crab',    '寄居小蟹',   'crab', 'common',    12,  0.25,  16, 1.05, 1.04],
  ['golden_crab',    '黄金面包蟹', 'crab', 'epic',      72,  0.95,  42, 1.35, 1.10],
  ['blue_crab',      '蓝花梭子蟹', 'crab', 'rare',      28,  0.68, 205, 1.15, 1.02],
  ['sakura_crab',    '樱花小粉蟹', 'crab', 'rare',      30,  0.34, -28, 1.12, 1.12],
  ['jade_crab',      '翡翠青蟹',   'crab', 'common',    14,  0.52, 128, 1.02, 0.98],
  ['king_crab',      '帝王红巨蟹', 'crab', 'epic',      94,  2.40, -10, 1.35, 0.94],
  ['snow_crab',      '雪国松叶蟹', 'crab', 'epic',      86,  1.65, -18, 0.82, 1.14],
  ['mint_crab',      '薄荷海星蟹', 'crab', 'rare',      29,  0.36, 152, 1.10, 1.08],
  ['amethyst_crab',  '紫晶宝石蟹', 'crab', 'epic',      88,  0.72, 275, 1.25, 1.02],
  ['pumpkin_crab',   '南瓜小绒蟹', 'crab', 'common',    15,  0.38,  20, 1.28, 1.02],
  ['obsidian_crab',  '玄武岩蟹',   'crab', 'rare',      34,  0.84, 220, 0.45, 0.72],
  ['crystal_crab',   '琉璃水晶蟹', 'crab', 'legendary',215,  1.12, 182, 1.28, 1.14],
  ['crown_king_crab','皇冠金甲蟹', 'crab', 'legendary',245,  2.85,  36, 1.42, 1.12],

  // === 6. 河豚、箱豚与圆滚滚家族 (14种) ===
  ['puffer',         '粉红小河豚', 'puffer','rare',     34,  0.52,   0, 1.00, 1.00],
  ['yellow_boxfish', '黄金粒箱豚', 'puffer','common',   15,  0.30,  62, 1.35, 1.08],
  ['pea_puffer',     '巧克力娃娃', 'puffer','common',   12,  0.12,  44, 0.95, 0.94],
  ['green_puffer',   '潜水艇河豚', 'puffer','common',   14,  0.26, 115, 1.12, 1.02],
  ['porcupine_fish', '刺鲀胖胖球', 'puffer','rare',     30,  0.64,  28, 0.92, 1.06],
  ['sky_puffer',     '晴空蓝河豚', 'puffer','rare',     32,  0.48, 212, 1.18, 1.06],
  ['peach_puffer',   '水蜜桃河豚', 'puffer','common',   16,  0.38,  14, 1.15, 1.08],
  ['lavender_puf',   '薰衣草河豚', 'puffer','rare',     35,  0.46, -42, 1.15, 1.08],
  ['strawberry_puf', '草莓奶冻豚', 'puffer','epic',     70,  0.58, -12, 1.28, 1.06],
  ['mint_puffer',    '薄荷冰淇淋豚','puffer','epic',    74,  0.54, 162, 1.15, 1.10],
  ['matcha_boxfish', '抹茶方方豚', 'puffer','rare',     33,  0.36, 102, 1.05, 1.04],
  ['snow_puffer',    '雪团小河豚', 'puffer','epic',     78,  0.50, 180, 0.25, 1.18],
  ['star_puffer',    '星辰胖河豚', 'puffer','legendary',208,  0.88, 245, 1.30, 1.10],
  ['rainbow_puffer', '虹彩泡泡豚', 'puffer','legendary',230,  0.96, 138, 1.38, 1.12],

  // === 7. 海马、海龙与优雅游鱼家族 (14种) ===
  ['seahorse',       '黄金小海马', 'seahorse','epic',   88,  0.28,   0, 1.00, 1.00],
  ['coral_seahorse', '珊瑚粉海马', 'seahorse','rare',   32,  0.22, -46, 1.18, 1.08],
  ['pygmy_seahorse', '豆丁小海马', 'seahorse','common', 15,  0.09, -28, 1.10, 1.10],
  ['leafy_dragon',   '叶海龙',     'seahorse','epic',   94,  0.42,  68, 1.18, 1.02],
  ['weedy_dragon',   '草海龙',     'seahorse','epic',   86,  0.38, -22, 1.25, 0.98],
  ['sky_seahorse',   '碧海蓝海马', 'seahorse','rare',   34,  0.24, 162, 1.15, 1.06],
  ['mint_seahorse',  '薄荷绿海马', 'seahorse','common', 16,  0.20, 110, 1.08, 1.06],
  ['violet_seahorse','紫罗兰海马', 'seahorse','rare',   36,  0.26, 232, 1.22, 1.04],
  ['crimson_seahorse','绯红火海马','seahorse','epic',   82,  0.30, -34, 1.38, 0.96],
  ['pearl_seahorse', '珍珠白海马', 'seahorse','rare',   38,  0.25, 180, 0.28, 1.18],
  ['amber_seahorse', '琥珀蜜海马', 'seahorse','common', 17,  0.23, -12, 1.22, 1.02],
  ['jade_dragon',    '翡翠龙海马', 'seahorse','epic',   90,  0.46,  92, 1.28, 1.04],
  ['astral_seahorse','星月神海马', 'seahorse','legendary',228, 0.52, 210, 1.35, 1.12],
  ['solar_dragon',   '炽阳金海龙', 'seahorse','legendary',260, 0.64,  10, 1.45, 1.14],

  // === 8. 章鱼、鹦鹉螺与萌系头足家族 (13种) ===
  ['octopus',        '紫斑小章鱼', 'octopus','epic',    96,  0.85,   0, 1.00, 1.00],
  ['dumbo_octo',     '小飞象章鱼', 'octopus','rare',    36,  0.46,  52, 1.18, 1.10],
  ['coral_octo',     '珊瑚红章鱼', 'octopus','common',  16,  0.62,  82, 1.25, 1.02],
  ['blue_ring_octo', '蓝环小章鱼', 'octopus','epic',    92,  0.34, 148, 1.32, 1.04],
  ['mint_octo',      '薄荷小墨鱼', 'octopus','common',  15,  0.54, 215, 1.05, 1.08],
  ['sakura_octo',    '樱花甜章鱼', 'octopus','rare',    34,  0.48,  42, 1.22, 1.12],
  ['nautilus_pink',  '粉纹鹦鹉螺', 'octopus','epic',    88,  0.96,  28, 1.12, 1.10],
  ['golden_octo',    '金沙小章鱼', 'octopus','rare',    38,  0.72, 128, 1.28, 1.08],
  ['midnight_octo',  '深海墨章鱼', 'octopus','rare',    35,  0.88, -22, 0.90, 0.76],
  ['sky_squid',      '晴空萤火鱿', 'octopus','epic',    84,  0.58, 255, 1.25, 1.08],
  ['snow_octo',      '雪白奶章鱼', 'octopus','epic',    86,  0.66, 180, 0.25, 1.18],
  ['crystal_octo',   '琉璃星章鱼', 'octopus','legendary',238,  1.15, 232, 1.36, 1.12],
  ['galaxy_kraken',  '星穹小海怪', 'octopus','legendary',280,  1.88, -36, 1.42, 1.08],
];

export const TOTAL_SPECIES_COUNT = RAW_SPECIES.length; // 126 种

export const FISH_CATALOG = Object.fromEntries(
  RAW_SPECIES.map(([id, name, arch, rarity, price, baseKg, hue, sat, bright]) => {
    const a = ARCHETYPES[arch];
    const baseFilter = (hue === 0 && sat === 1 && bright === 1)
      ? ''
      : `hue-rotate(${hue}deg) saturate(${sat}) brightness(${bright})`;
    return [id, {
      id,
      name,
      arch,
      rarity,
      price,
      baseKg,
      col: a.col,
      row: a.row,
      size: a.size,
      layer: a.layer,
      baseFilter
    }];
  })
);

export const SPECIES_IDS = Object.keys(FISH_CATALOG);
export const SPECIES_BY_RARITY = {
  common: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'common'),
  rare: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'rare'),
  epic: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'epic'),
  legendary: SPECIES_IDS.filter(id => FISH_CATALOG[id].rarity === 'legendary'),
};
