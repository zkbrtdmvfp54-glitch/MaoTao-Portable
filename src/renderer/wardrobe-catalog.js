import { RODS } from './fishing/rods.js';
const mugPrices={
  auto:0, paw:180, berry:260, matcha:260, ocean:320, cocoa:360, night:420,
  moonbun:0, puddingcat:580, berrycream:680, gelato:480, cloudcocoa:580, fairyhouse:880,
  musicbox:980, sail:1080, ghostlamp:980, wishpine:1280, pumpkin:1180,
  macaron:980, pretzel:880, pinebun:680, flan:780, souffle:1080, canele:980
};

export function canUseMug(state,id) {
  return Object.hasOwn(mugPrices,id) && (mugPrices[id]===0 ||
    state?.prefs?.mugStyle===id || !!state?.wardrobe?.unlocked?.includes('mug:'+id));
}

// These indices are the theme IDs saved by the workshop in maotao/1 designs.
// Keep the two sakura styles and the two neon styles distinct.
export const STUDIO_KEYBOARDS = [
  'rainbow', 'latte', 'sakura', 'mint', 'deep', 'retro', 'blackberry', 'blueberry'
].map((slug, theme) => ({
  id: 'studio-' + slug, name: window.MaoDesign.themes[theme][0], theme, price: 0
}));

export const CATALOG = {
  head: [
    { id: 'none', name: '不戴头饰', price: 0 },
    { id: 'crown', name: '小皇冠', price: 0 },
    { id: 'headphones', name: '头戴耳机', price: 0 },
    { id: 'xmas', name: '圣诞小红帽', price: 0 },
    { id: 'antler', name: '驼鹿角头饰', price: 0 },
    { id: 'birthday', name: '生日派对帽', price: 0 },
    { id: 'sprout', name: '小豆芽', price: 80 },
    { id: 'flower', name: '小雏菊', price: 120 },
    { id: 'beret', name: '画家贝雷帽', price: 320 },
    { id: 'star', name: '星星发卡', price: 220 },
    { id: 'retro', name: '复古细梁镜', price: 320 },
    { id: 'glasses', name: '圆框眼镜', price: 220 },
    { id: 'hollybow', name: '圣诞蝴蝶结', price: 320 },
    { id: 'shades', name: '酷盖墨镜', price: 460 },
    { id: 'wizard', name: '魔法巫师帽', price: 980 },
    { id: 'dizzy', name: '晕乎星星', price: 980 },
    { id: 'shark', name: '鲨鱼头套', price: 680 },
    { id: 'bunny', name: '兔耳头套', price: 680 },
    { id: 'bear', name: '小熊头套', price: 680 },
    { id: 'egg', name: '荷包蛋帽', price: 460 },
    { id: 'panda', name: '熊猫头套', price: 680 },
    { id: 'chick', name: '小黄鸡头套', price: 680 },
    { id: 'frog', name: '青蛙头套', price: 680 },
    { id: 'puppy', name: '修勾头套', price: 680 },
    { id: 'saltedfish', name: '咸鱼头套', price: 680 },
    { id: 'heartarrow', name: '爱心箭穿头', price: 460 },
    { id: 'halo', name: '天使光环', price: 1480 },
    { id: 'crystalcrown', name: '雪花水晶冠', price: 1980 },
    { id: 'xmas_star', name: '圣诞星树帽', price: 2680 },
    { id: 'toastring', name: '吐司圈头套', price: 680 },
    { id: 'toasthood', name: '吐司狗头套', price: 680 },
    { id: 'applegreen', name: '青苹果头套', price: 680 },
    { id: 'applered', name: '红苹果头套', price: 680 },
    { id: 'chickenring', name: '炸鸡头套', price: 680 },
    { id: 'chestnutring', name: '板栗头套', price: 680 },
    { id: 'dragonyellow', name: '黄恐龙头套', price: 1480 },
    { id: 'dragonpink', name: '粉恐龙头套', price: 1480 },
    { id: 'pighood', name: '小猪头套', price: 680 },
    { id: 'orangehood', name: '橙子头套', price: 680 },
    { id: 'persimmonhood', name: '柿子头套', price: 680 },
    { id: 'trashbaghood', name: '垃圾袋头套', price: 680 },
    { id: 'carrothood', name: '胡萝卜头套', price: 680 }
  ],
  neck: [
    { id: 'none', name: '不戴颈饰', price: 0 },
    { id: 'bell', name: '铃铛项圈', price: 0 },
    { id: 'bag-bear', name: '蜂蜜小熊包', price: 0 },
    { id: 'bag-teddy', name: '焦糖泰迪包', price: 680 },
    { id: 'bag-redpanda', name: '枫叶小熊猫包', price: 1280 },
    { id: 'bag-bun', name: '棉花兔兔包', price: 880 },
    { id: 'bag-penguin', name: '奶油企鹅包', price: 680 },
    { id: 'bag-shiba', name: '柴柴邮差包', price: 980 },
    { id: 'bag-lamb', name: '云绒小羊包', price: 980 },
    { id: 'bag-chefmouse', name: '奶霜厨师鼠包', price: 980 },
    { id: 'xmascape', name: '圣诞披肩', price: 0 },
    { id: 'xmasscarf', name: '圣诞飘逸围巾', price: 0 },
    { id: 'bowtie', name: '绅士领结', price: 120 },
    { id: 'bib', name: '小鱼围兜', price: 180 },
    { id: 'lace', name: '蕾丝花边领', price: 320 },
    { id: 'pearl', name: '珍珠项链', price: 320 },
    { id: 'omamori', name: '平安御守', price: 320 },
    { id: 'workbadge', name: '摸鱼工牌', price: 180 },
    { id: 'scarf', name: '红围巾', price: 480 },
    { id: 'camera', name: '复古相机', price: 680 },
    { id: 'cone', name: '伊丽莎白圈', price: 480 },
    { id: 'tie', name: '程序员领带', price: 480 },
    { id: 'magiccape', name: '星光魔法披风', price: 1280 },
    { id: 'donut', name: '甜甜圈颈圈', price: 680 },
    { id: 'butterflywings', name: '琉璃小蝶翼', price: 1680 },
    { id: 'snowwings', name: '冰晶雪花翼', price: 1980 },
    { id: 'angelwings', name: '迷你天使翼', price: 1680 },
    { id: 'xmas_tree', name: '圣诞树披风', price: 2980 }
  ],
  mouth: [
    { id: 'none', name: '取下嘴饰', price: 0 },
    { id: 'lolly', name: '莓果棒棒糖', price: 0 },
    { id: 'fish', name: '小鱼干', price: 220 },
    { id: 'rose', name: '小玫瑰', price: 320 },
    { id: 'candy', name: '薄荷蝴蝶糖', price: 180 },
    { id: 'carrot', name: '迷你胡萝卜', price: 220 },
    { id: 'toast', name: '黄油吐司', price: 320 },
    { id: 'strawberry', name: '草莓牛奶棒', price: 320 },
    { id: 'dango', name: '三色小团子', price: 460 },
    { id: 'heartpop', name: '桃心啵啵糖', price: 480 },
    { id: 'cookie', name: '肉垫曲奇', price: 580 },
    { id: 'prawn', name: '酥脆炸虾', price: 680 },
    { id: 'onigiri', name: '海苔饭团', price: 480 }
  ],
  aura: [
    { id: 'none', name: '关闭氛围', price: 0 },
    { id: 'letters', name: '纸飞机来信', price: 0 },
    { id: 'shoal', name: '锦鲤涟漪', price: 780 },
    { id: 'rain', name: '云朵微雨', price: 480 },
    { id: 'orbit', name: '行星漫游', price: 680 },
    { id: 'medusa', name: '水母夜游', price: 880 },
    { id: 'melody', name: '午后唱片', price: 580 },
    { id: 'halloween', name: '南瓜魔法夜', price: 1080 },
    { id: 'springfest', name: '瑞灯迎春', price: 1180 },
    { id: 'christmas', name: '铃响圣诞', price: 1080 }
  ],
  desk: [
    { id: 'cream', name: '经典奶白', price: 0 },
    { id: 'xmas', name: '圣诞雪夜键盘', price: 0, limitedUntil: '2026-12-31' },
    { id: 'matcha', name: '抹茶团子', price: 0 },
    { id: 'neon', name: '万象幻彩', price: 0, achievement: 'chromatic' },
    ...STUDIO_KEYBOARDS,
    { id: 'custom', name: '自定义配色', price: 0 },
    { id: 'paw', name: '猫爪奶茶', price: 680 },
    { id: 'strawberry', name: '草莓牛奶', price: 980 },
    { id: 'sakura', name: '樱花粉韵', price: 1280 },
    { id: 'obsidian', name: '曜黑机械', price: 1280 },
    { id: 'ocean', name: '海盐小鱼', price: 1980 }
  ],
  mouse: [
    { id: 'classic', name: '经典极简鼠标', price: 0 },
    { id: 'cheese', name: '奶酪小老鼠', price: 0 },
    { id: 'ladybug', name: '荷叶小瓢虫', price: 0 },
    { id: 'orange', name: '水润小橘子', price: 0 },
    { id: 'bone', name: '奶酥小骨头', price: 0 },
    { id: 'seed', name: '香脆大瓜子', price: 0 },
    { id: 'gift', name: '圣诞星光礼盒', price: 0 }
  ],
  gamepad: [
    { id: 'cream', name: '奶白手柄', price: 0 },
    { id: 'obsidian', name: '曜黑手柄', price: 0 },
    { id: 'sakura', name: '樱花粉手柄', price: 0 },
    { id: 'ocean', name: '海盐蓝手柄', price: 0 },
    { id: 'mint', name: '薄荷绿手柄', price: 0 },
    { id: 'taro', name: '香芋紫手柄', price: 0 }
  ],
  rod: RODS,
  mug: Object.entries(window.MaoMugs).map(([id, {name}]) => ({id, name, price:mugPrices[id]}))
};
