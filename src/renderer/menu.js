import {
  applyOutfitToApi,
  decodeOutfitShareCode,
  deleteLocalPreset,
  encodeOutfitShareCode,
  extractOutfitFromPrefs,
  loadLocalPresets,
  saveLocalPreset
} from './pet/OutfitPresets.js';
import { computeAffinityLevel, getLocalHolidayGreeting } from './pet/WellnessAndLoop.js';

// 键盘小猫端只接管颈饰（伊丽莎白圈 / 甜甜圈颈圈），头套仍用 7paws 自带款（支持染色）
window.CatHoodsConfig = { head: false };

const api = window.maotao;

const COATS = [
  { id: 'silvertabby', name: '银虎斑（毛桃）', full: '银虎斑（毛桃）', bg: 'repeating-linear-gradient(-45deg, #d2d7dd 0 5px, #464d57 5px 8px)' },
  { id: 'solidblack', name: '黑猫', full: '黑猫', bg: '#151515' },
  { id: 'black', name: '奶牛猫', full: '奶牛猫', bg: 'linear-gradient(135deg, #1b1a1c 49%, #faf7f0 50%)' },
  { id: 'orange', name: '橘猫', full: '橘猫', bg: 'repeating-linear-gradient(-45deg, #eba654 0 5px, #c46e22 5px 8px)' },
  { id: 'bluegrey', name: '蓝灰猫', full: '蓝灰猫', bg: '#8d98a6' },
  { id: 'white', name: '白猫', full: '白猫（异瞳）', bg: '#fbfaf5' },
  { id: 'calico', name: '三花猫', full: '三花猫', bg: 'conic-gradient(from 0deg, #faf7ef 0deg 180deg, #e48b3b 180deg 270deg, #262426 270deg 360deg)' },
  { id: 'siamese', name: '暹罗猫', full: '暹罗猫', bg: 'radial-gradient(circle, #f0dfc4 0 46%, #49332d 49% 100%)' },
  { id: 'ragdoll', name: '布偶猫', full: '双色布偶猫', bg: 'radial-gradient(circle, #fcfaf5 0 46%, #5f4b41 49% 100%)' },
  { id: 'lihua', name: '狸花猫', full: '狸花猫', bg: 'repeating-linear-gradient(-45deg, #947b5c 0 5px, #36291e 5px 8px)' },
  { id: 'goldenshaded', name: '金渐层', full: '金渐层', bg: 'linear-gradient(180deg, #c98234 0%, #f9e6be 78%)' },
  { id: 'silvershaded', name: '银渐层', full: '银渐层', bg: 'linear-gradient(180deg, #7d8692 0%, #fafbfc 78%)' },
  { id: 'custom', name: '捏一只', full: '我的定制小猫', plus: true, bg: 'linear-gradient(135deg, #f3a65b, #e8869a)' }
];

const EYES = [
  { id: 'auto', title: '跟随毛色', bg: 'conic-gradient(#45a3e5, #e8b838, #5ec27e, #e688a8, #45a3e5)' },
  { id: 'gold', title: '金色', bg: '#f2c240' },
  { id: 'emerald', title: '翠绿色', bg: '#5ec27e' },
  { id: 'blue', title: '蓝宝石', bg: '#45a3e5' },
  { id: 'amber', title: '琥珀色', bg: '#e89c32' },
  { id: 'odd', title: '鸳鸯眼', bg: 'linear-gradient(90deg, #45a3e5 50%, #e8b838 50%)' },
  { id: 'violet', title: '紫罗兰', bg: '#9a7ee0' },
  { id: 'rose', title: '樱花粉', bg: '#e688a8' }
];

const ACC_COLORS = [
  { id: 'auto', title: '默认原色', bg: 'conic-gradient(#f4c44e, #d6453d, #2d3561, #77a687, #f4c44e)', hex: null },
  { id: 'crimson', title: '绯红', bg: '#d9483b', hex: '#d9483b' },
  { id: 'mist', title: '海盐蓝', bg: '#6d8fb3', hex: '#6d8fb3' },
  { id: 'sakura', title: '樱花粉', bg: '#e89bb0', hex: '#e89bb0' },
  { id: 'sage', title: '鼠尾草绿', bg: '#6fa382', hex: '#6fa382' },
  { id: 'caramel', title: '焦糖橘', bg: '#eb8c34', hex: '#eb8c34' },
  { id: 'obsidian', title: '极夜黑', bg: '#232220', hex: '#232220' }
];

const WARDROBE_CATALOG = {
  head: [
    { id: 'none', label: '不戴', price: 0, tintable: false },
    { id: 'crown', label: '迷你皇冠', price: 0, tintable: true, defaultHex: '#f5c547' },
    { id: 'headphones', label: '经典头戴', price: 0, tintable: true, defaultHex: '#83b29a' },
    { id: 'xmas', label: '圣诞帽', price: 0, badge: '节日', tintable: true, defaultHex: '#d9483b' },
    { id: 'birthday', label: '生日派对帽', price: 0, badge: '节日', tintable: true, defaultHex: '#6eb2e6' },
    { id: 'sprout', label: '小嫩芽', price: 10, tintable: true, defaultHex: '#78c668' },
    { id: 'flower', label: '小雏菊', price: 10, tintable: true, defaultHex: '#fff9eb' },
    { id: 'beret', label: '画家贝雷帽', price: 15, tintable: true, defaultHex: '#c4453d' },
    { id: 'star', label: '伴星发卡', price: 15, tintable: true, defaultHex: '#f4c443' },
    { id: 'fish', label: '嘴叼鱼干', price: 15, tintable: true, defaultHex: '#e39a4c' },
    { id: 'retro', label: '复古细梁', price: 15, tintable: true, defaultHex: '#77a687' },
    { id: 'glasses', label: '金丝眼镜', price: 15, badge: '知性', tintable: true, defaultHex: '#d9a441' },
    { id: 'shades', label: '酷盖墨镜', price: 20, tintable: true, defaultHex: '#262628' },
    { id: 'wizard', label: '巫师尖帽', price: 20, badge: '新品', tintable: true, defaultHex: '#2d3561' },
    { id: 'dizzy', label: '眩晕星星', price: 20, badge: '特效', tintable: true, defaultHex: '#ffea45' },
    { id: 'halo', label: '天使光环', price: 25, badge: '特效', tintable: true, defaultHex: '#ffe270' },
    { id: 'shark', label: '小鲨鱼头套', price: 20, badge: '头套', tintable: true, defaultHex: '#6d92ad' },
    { id: 'bunny', label: '兔兔头套', price: 20, badge: '头套', tintable: true, defaultHex: '#fcfaf6' },
    { id: 'bear', label: '小熊头套', price: 20, badge: '头套', tintable: true, defaultHex: '#cc8846' },
    { id: 'egg', label: '荷包蛋头套', price: 20, badge: '头套', tintable: true, defaultHex: '#f7b529' },
    { id: 'panda', label: '熊猫头套', price: 20, badge: '头套', tintable: true, defaultHex: '#222428' },
    { id: 'chick', label: '小鸡头套', price: 20, badge: '头套', tintable: true, defaultHex: '#f9d85c' },
    { id: 'frog', label: '青蛙头套', price: 20, badge: '头套', tintable: true, defaultHex: '#7ec868' },
    { id: 'puppy', label: '小狗头套', price: 20, badge: '头套', tintable: true, defaultHex: '#f4e2c6' },
    { id: 'saltedfish', label: '咸鱼头套', price: 20, badge: '头套', tintable: true, defaultHex: '#7b9fb8' },
    { id: 'crystalcrown', label: '雪花水晶冠', price: 25, badge: '圣诞', tintable: true, defaultHex: '#9ee0ff' },
    { id: 'hollybow', label: '冬青蝴蝶结', price: 15, badge: '圣诞', tintable: true, defaultHex: '#c93438' },
    { id: 'heartarrow', label: '爱心箭穿头', price: 20, badge: '趣玩', tintable: true, defaultHex: '#e84364' },
    { id: 'rose', label: '嘴叼玫瑰', price: 15, badge: '浪漫', tintable: true, defaultHex: '#d92b45' },
    { id: 'xmas_star', label: '圣诞星帽子', price: 35, badge: '圣诞', tintable: false, defaultHex: '#f4c443' }
  ],
  neck: [
    { id: 'none', label: '不戴', price: 0, tintable: false },
    { id: 'bell', label: '铃铛项圈', price: 0, tintable: true, defaultHex: '#e04a42' },
    { id: 'bowtie', label: '小领结', price: 15, tintable: true, defaultHex: '#d9483b' },
    { id: 'bib', label: '小鱼围兜', price: 15, tintable: true, defaultHex: '#f3a8b8' },
    { id: 'lace', label: '蕾丝领', price: 15, tintable: true, defaultHex: '#fffaf2' },
    { id: 'pearl', label: '珍珠项链', price: 15, badge: '新品', tintable: true, defaultHex: '#fff8eb' },
    { id: 'scarf', label: '暖冬围巾', price: 20, badge: '温暖', tintable: true, defaultHex: '#d6453d' },
    { id: 'tie', label: '程序员领带', price: 25, badge: '新品', tintable: true, defaultHex: '#2e4a76' },
    { id: 'omamori', label: '招财御守', price: 15, badge: '祈福', tintable: true, defaultHex: '#d63d42' },
    { id: 'workbadge', label: '摸鱼工牌', price: 15, badge: '趣玩', tintable: true, defaultHex: '#4b89c8' },
    { id: 'camera', label: '复古相机', price: 20, badge: '精致', tintable: true, defaultHex: '#7b4c30' },
    { id: 'magiccape', label: '魔法披风', price: 25, badge: '披风', tintable: true, defaultHex: '#2e3c78' },
    { id: 'xmascape', label: '圣诞斗篷', price: 0, badge: '节日', tintable: true, defaultHex: '#cf383c' },
    { id: 'butterflywings', label: '琉璃蝶翼', price: 25, badge: '背饰', tintable: true, defaultHex: '#8be4f5' },
    { id: 'snowwings', label: '冰晶雪翼', price: 25, badge: '圣诞', tintable: true, defaultHex: '#aee6ff' },
    { id: 'angelwings', label: '天使羽翼', price: 25, badge: '背饰', tintable: true, defaultHex: '#fffdf8' },
    { id: 'cone', label: '伊丽莎白圈', price: 20, badge: '新品', tintable: true, defaultHex: '#ffffff' },
    { id: 'donut', label: '甜甜圈颈圈', price: 25, badge: '新品', tintable: false, defaultHex: '#c89a6a' },
    { id: 'xmas_tree', label: '圣诞树衣服', price: 40, badge: '圣诞', tintable: false, defaultHex: '#1e5a34' }
  ],
  desk: [
    { id: 'cream', label: '奶油复古', price: 0, palette: ['#1c1d1a', '#fbfbf3', '#e3dfce', '#f2b25c'] },
    { id: 'matcha', label: '抹茶拿铁', price: 0, palette: ['#2d3b32', '#f7f9f2', '#b7d1b4', '#e2b665'] },
    { id: 'paw', label: '萌爪粉白', price: 15, badge: '萌系', palette: ['#463336', '#fffbf8', '#f4bfd0', '#e87a98'] },
    { id: 'strawberry', label: '草莓甜心', price: 15, badge: '新品', palette: ['#4f2a33', '#fff5f7', '#f7b7c6', '#e24d6b'] },
    { id: 'sakura', label: '樱花奶白', price: 15, palette: ['#4a3538', '#fff8f9', '#f4cad3', '#e8869a'] },
    { id: 'obsidian', label: '极夜暗黑', price: 15, palette: ['#141518', '#2c2f36', '#202228', '#e5a44d'] },
    { id: 'ocean', label: '海盐小鱼', price: 20, badge: '热门', palette: ['#275987', '#f4f9fd', '#badbf5', '#f0a64b'] },
    { id: 'custom', label: '定制配色', price: 0, badge: 'DIY', palette: ['#1c1d1a', '#fbfbf3', '#e3dfce', '#f2b25c'] }
  ]
};

const PERSONALITY_LABELS = {
  balanced: '均衡小猫',
  aloof: '高冷主子',
  clingy: '粘人撒娇',
  feisty: '暴躁小虎',
  timid: '胆小软萌'
};

const KEY_SWITCHES = [
  { id: 'blue', label: '青轴' },
  { id: 'brown', label: '茶轴' },
  { id: 'red', label: '红轴' },
  { id: 'silentRed', label: '静音红' },
  { id: 'silver', label: '银轴' },
  { id: 'starPink', label: '星粉轴' },
  { id: 'typewriter', label: '打字机' },
  { id: 'paw', label: '软肉垫' },
  { id: 'bubble', label: '泡泡啵' },
  { id: 'musicbox', label: '八音盒' },
  { id: 'mahjong', label: '麻将音' },
  { id: 'woodenfish', label: '电子木鱼' },
  { id: 'piano', label: '毛毡钢琴' },
  { id: 'meowKey', label: '喵喵叫' }
];

const MOUSE_SOUND_LABELS = {
  off: '关', crisp: '清脆', silent: '静音', paw: '肉垫', bubble: '泡泡', musicbox: '八音盒'
};

const PATTERN_FLAGS = [
  { key: 'tabby', title: '虎斑条纹', desc: '额头三道毛、脸颊与身侧渐变虎斑条纹' },
  { key: 'spots', title: '斑点', desc: '身上和尾巴上的豹纹圆点，用花纹颜色' },
  { key: 'vanCap', title: '头顶色块', desc: '头顶、耳朵和尾巴是花纹颜色，像土耳其梵猫' },
  { key: 'lightMuzzle', title: '浅色口鼻', desc: '柔软提亮的口鼻小肉垫区域' },
  { key: 'lightBib', title: '浅色围兜', desc: '胸前云朵般晕染开的浅色毛兜' },
  { key: 'tuxedo', title: '燕尾服', desc: '脸中间一道白、黑斗篷与白胸口' },
  { key: 'whiteSocks', title: '白袜（前腿下半截浅色）', desc: '四只小爪和前臂穿上下半截浅色短袜' },
  { key: 'calicoPatches', title: '三花色块', desc: '非对称的暖橘+深墨三花色块拼接' },
  { key: 'points', title: '重点色（脸、耳朵、腿、尾巴）', desc: '像暹罗猫一样由鼻尖、耳尖向四肢晕染' },
  { key: 'showInnerEar', title: '内耳颜色', desc: '双耳内侧展现粉嫩三角耳廓' },
  { key: 'showNoseMouth', title: '鼻子和嘴', desc: '黑猫往往隐藏五官；勾上即绘制粉鼻与 :3 笑嘴' },
  { key: 'blushEnabled', title: '淡淡的脸红', desc: '眼角下方微晕柔软珊瑚粉腮红' },
  { key: 'shaded', title: '渐层', desc: '头顶与背部深色毛尖向下渐变，毛色温柔层次分明' },
  { key: 'longHair', title: '长毛', desc: '脸颊蓬松毛团、胸口围脖与蓬松大尾巴' },
  { key: 'earTufts', title: '耳尖簇毛', desc: '耳朵尖上竖着一撮山猫翎毛，用花纹颜色' }
];

const STUDIO_COLORS = [
  { key: 'fur', label: '主毛色' },
  { key: 'patternColor', label: '花纹 / 重点色' },
  { key: 'calicoColor', label: '三花第三色' },
  { key: 'chestColor', label: '浅色 / 围兜' },
  { key: 'innerColor', label: '内耳颜色' },
  { key: 'noseColor', label: '鼻子颜色' },
  { key: 'eyeLeft', label: '左眼颜色' },
  { key: 'eyeRight', label: '右眼颜色' },
  { key: 'blushColor', label: '腮红颜色' }
];

const STUDIO_MORPHS = [
  { key: 'headSize', label: '头的大小', min: 0.80, max: 1.30, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'headW', label: '脸蛋宽窄', min: 0.82, max: 1.25, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'bodyW', label: '胖瘦 / 体宽', min: 0.78, max: 1.25, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'earSize', label: '耳朵大小', min: 0.75, max: 1.45, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'earSpread', label: '耳朵间距', min: 0.80, max: 1.30, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'eyeSize', label: '眼睛大小', min: 0.80, max: 1.35, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'eyeSpread', label: '眼睛间距', min: 0.80, max: 1.25, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'eyeTilt', label: '眼角倾斜', min: -0.35, max: 0.45, step: 0.01, fmt: v => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}` },
  { key: 'tailThick', label: '尾巴粗细', min: 0.65, max: 1.45, step: 0.01, fmt: v => `${Math.round(v * 100)}%` },
  { key: 'blushStrength', label: '腮红浓淡', min: 0, max: 1, step: 0.05, fmt: v => `${Math.round(v * 100)}%` }
];

const DEFAULT_CUSTOM_TEMPLATE = {
  name: '我的小猫',
  pattern: 'custom',
  fur: '#ebb064',
  patternColor: '#c97b34',
  calicoColor: '#262426',
  chestColor: '#fff8ec',
  innerColor: '#efb09e',
  noseColor: '#df918d',
  eyeLeft: '#99b854',
  eyeRight: '#99b854',
  lineColor: 'auto',
  blushEnabled: true,
  blushColor: '#f38da1',
  blushStrength: 0.45,
  tabby: true,
  spots: false,
  vanCap: false,
  lightMuzzle: true,
  lightBib: true,
  tuxedo: false,
  whiteSocks: false,
  calicoPatches: false,
  points: false,
  showInnerEar: true,
  showNoseMouth: true,
  shaded: false,
  longHair: false,
  earTufts: false,
  headSize: 1.0,
  headW: 1.0,
  bodyW: 1.0,
  earSize: 1.0,
  earSpread: 1.0,
  eyeSize: 1.0,
  eyeSpread: 1.0,
  eyeTilt: 0.11,
  tailThick: 1.0
};

const PRESET_TEMPLATES = {
  solidblack: { fur: '#151515', patternColor: '#3a3538', calicoColor: '#262426', chestColor: '#262626', innerColor: '#2b2426', noseColor: '#151515', eyeLeft: '#eab838', eyeRight: '#eab838', tabby: false, spots: false, vanCap: false, lightMuzzle: false, lightBib: false, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: false, showNoseMouth: false, blushEnabled: false, shaded: false, longHair: false, earTufts: false },
  black: { fur: '#faf7f0', patternColor: '#1b1a1c', calicoColor: '#e48b3b', chestColor: '#faf7f0', innerColor: '#4a4548', noseColor: '#d89498', eyeLeft: '#edae42', eyeRight: '#edae42', tabby: false, lightMuzzle: false, lightBib: true, tuxedo: true, whiteSocks: true, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  orange: { fur: '#ebb064', patternColor: '#c97b34', calicoColor: '#262426', chestColor: '#fff8ec', innerColor: '#efb09e', noseColor: '#df918d', eyeLeft: '#99b854', eyeRight: '#99b854', tabby: true, lightMuzzle: true, lightBib: true, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  bluegrey: { fur: '#8d98a6', patternColor: '#6f7987', calicoColor: '#262426', chestColor: '#a2adb9', innerColor: '#cfa0a6', noseColor: '#b88388', eyeLeft: '#e59c34', eyeRight: '#e59c34', tabby: false, lightMuzzle: false, lightBib: false, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  white: { fur: '#faf8f2', patternColor: '#e0dbd0', calicoColor: '#e48b3b', chestColor: '#ffffff', innerColor: '#f2c5bc', noseColor: '#dca1aa', eyeLeft: '#45a3dc', eyeRight: '#e6b839', tabby: false, lightMuzzle: false, lightBib: false, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  calico: { fur: '#faf7ef', patternColor: '#e48b3b', calicoColor: '#262426', chestColor: '#fffaf1', innerColor: '#edb8a8', noseColor: '#d98d87', eyeLeft: '#e8bd37', eyeRight: '#e8bd37', tabby: false, lightMuzzle: true, lightBib: true, tuxedo: false, whiteSocks: false, calicoPatches: true, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  siamese: { fur: '#f0dfc4', patternColor: '#49332d', calicoColor: '#262426', chestColor: '#fff3df', innerColor: '#ba8279', noseColor: '#9f6d5b', eyeLeft: '#43a7e7', eyeRight: '#43a7e7', tabby: false, lightMuzzle: false, lightBib: true, tuxedo: false, whiteSocks: false, calicoPatches: false, points: true, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  ragdoll: { fur: '#fcfaf5', patternColor: '#5f4b41', calicoColor: '#262426', chestColor: '#ffffff', innerColor: '#ddb8ae', noseColor: '#e09fa6', eyeLeft: '#3b8ee6', eyeRight: '#3b8ee6', tabby: false, lightMuzzle: true, lightBib: true, tuxedo: true, whiteSocks: true, calicoPatches: false, points: true, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: true, earTufts: false },
  silvertabby: { fur: '#d2d7dd', patternColor: '#434952', calicoColor: '#262426', chestColor: '#fafbfc', innerColor: '#edb9bf', noseColor: '#db9396', eyeLeft: '#d8b042', eyeRight: '#d8b042', tabby: true, lightMuzzle: true, lightBib: true, tuxedo: false, whiteSocks: true, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  lihua: { fur: '#947b5c', patternColor: '#36291e', calicoColor: '#262426', chestColor: '#f2e8d8', innerColor: '#d9a49c', noseColor: '#c9847c', eyeLeft: '#9ac448', eyeRight: '#9ac448', tabby: true, lightMuzzle: true, lightBib: true, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: false, longHair: false, earTufts: false },
  goldenshaded: { fur: '#fdf2dc', patternColor: '#c98234', calicoColor: '#262426', chestColor: '#fff9ed', innerColor: '#f0b8ae', noseColor: '#e0928f', eyeLeft: '#6fc044', eyeRight: '#6fc044', tabby: false, lightMuzzle: true, lightBib: true, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: true, longHair: false, earTufts: false },
  silvershaded: { fur: '#fafbfc', patternColor: '#7d8692', calicoColor: '#262426', chestColor: '#ffffff', innerColor: '#f0bcc3', noseColor: '#e2989e', eyeLeft: '#7bc844', eyeRight: '#7bc844', tabby: false, lightMuzzle: true, lightBib: true, tuxedo: false, whiteSocks: false, calicoPatches: false, points: false, showInnerEar: true, showNoseMouth: true, blushEnabled: true, shaded: true, longHair: false, earTufts: false }
};

const MINI_FISH_SVG = '<svg class="w-price-fish" viewBox="0 0 28 20" aria-hidden="true"><path d="M25 10c-2.6-1.4-4.2-3.4-5-5.1-1.3 1.9-2.2 2.9-3.6 3.2C14.3 4.3 11 2.4 7.5 2.4 4.1 2.4 1.6 5.8 1.6 10s2.5 7.6 5.9 7.6c3.5 0 6.8-1.9 8.9-5.7 1.4.3 2.3 1.3 3.6 3.2.8-1.7 2.4-3.7 5-5.1z" fill="#46a3ea" stroke="#1e5c91" stroke-width="1.6" stroke-linejoin="round"/><circle cx="6.2" cy="8.8" r="1.4" fill="#172433"/></svg>';

const coatGrid = document.querySelector('#coat-grid');
const eyeRow = document.querySelector('#eye-row');
const wardrobeGrid = document.querySelector('#wardrobe-grid');
const fishBalanceNum = document.querySelector('#fish-balance-num');
const fishProgressHint = document.querySelector('#fish-progress-hint');
const dockFishBadge = document.querySelector('#dock-fish-badge');
const wardrobeToast = document.querySelector('#wardrobe-toast');
const studioToast = document.querySelector('#studio-toast');
const coatLabel = document.querySelector('#coat-label');
const eyeLabel = document.querySelector('#eye-label');
const furlenHint = document.querySelector('#furlen-hint');
const companionCoatLabel = document.querySelector('#companion-coat-label');
const companionCoatSelect = document.querySelector('#companion-coat-select');
const personalityLabel = document.querySelector('#personality-label');
const brandDot = document.querySelector('#brand-dot');
const dockCompanionDot = document.querySelector('#dock-companion-dot');
const dockFocusDot = document.querySelector('#dock-focus-dot');
const dockFocusLabel = document.querySelector('#dock-focus-label');
const statusDot = document.querySelector('#status-dot');
const statusText = document.querySelector('#status-text');
const statsText = document.querySelector('#stats-text');
const versionTag = document.querySelector('#version-tag');
const focusBadge = document.querySelector('#focus-badge');
const focusClock = document.querySelector('#focus-clock');
const focusRounds = document.querySelector('#focus-rounds');
const btnFocusMain = document.querySelector('#btn-focus-main');
const btnFocusSkip = document.querySelector('#btn-focus-skip');
const btnFocusReset = document.querySelector('#btn-focus-reset');
const rhythmMeta = document.querySelector('#rhythm-meta');
const inputFocusMin = document.querySelector('#input-focus-min');
const inputBreakMin = document.querySelector('#input-break-min');
const scaleSlider = document.querySelector('#scale-slider');
const scaleReadout = document.querySelector('#scale-readout');
const passthroughSlider = document.querySelector('#passthrough-slider');
const passthroughReadout = document.querySelector('#passthrough-readout');
const pillLink = document.querySelector('#pill-link');
const volumeSlider = document.querySelector('#volume-slider');
const volumeVal = document.querySelector('#volume-val');
const chipTop = document.querySelector('#chip-top');
const btnVisible = document.querySelector('#btn-visible');
const keySwitchLabel = document.querySelector('#key-switch-label');
const deskExtrasEl = document.querySelector('#wardrobe-desk-extras');
const deskCustomColorsEl = document.querySelector('#desk-custom-colors');
const wardrobeTrialBar = document.querySelector('#wardrobe-trial-bar');
const trialItemLabel = document.querySelector('#trial-item-label');
const trialItemPrice = document.querySelector('#trial-item-price');
const btnTrialCancel = document.querySelector('#btn-trial-cancel');
const btnTrialConfirm = document.querySelector('#btn-trial-confirm');
const sumKeysEl = document.querySelector('#sum-keys');
const sumClicksEl = document.querySelector('#sum-clicks');
const sumFishEl = document.querySelector('#sum-fish');
const affinityBadgeEl = document.querySelector('#affinity-badge');

const studioPreviewEl = document.querySelector('#studio-preview');
const studioNameInput = document.querySelector('#custom-cat-name');
const studioTemplateSelect = document.querySelector('#studio-template-select');
const studioColorGrid = document.querySelector('#studio-color-grid');
const studioPatternList = document.querySelector('#studio-pattern-list');
const studioMorphSliders = document.querySelector('#studio-morph-sliders');
const studioPhotoInput = document.querySelector('#studio-photo-input');
const studioPhotoCanvas = document.querySelector('#studio-photo-canvas');
const studioPhotoHint = document.querySelector('#studio-photo-hint');
const btnAutoPalette = document.querySelector('#btn-auto-palette');
const importFallbackInput = document.querySelector('#studio-import-fallback');

let current = null;
let activeWardrobeTab = 'head';
let toastTimer = null;
let studioToastTimer = null;
let draftCustom = { ...DEFAULT_CUSTOM_TEMPLATE };
let studioSyncTimer = null;
let studioCatApi = null;
let activePhotoTarget = 'fur';
let loadedPhotoImg = null;
let svgGradUid = 0;

function showToast(el, text, good = false, timerRef = 'w') {
  if (!el) return;
  el.textContent = text;
  el.className = 'wardrobe-toast visible' + (good ? ' good' : '');
  if (timerRef === 'w') {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2300);
  } else {
    clearTimeout(studioToastTimer);
    studioToastTimer = setTimeout(() => el.classList.remove('visible'), 2300);
  }
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function coatPalette(id, customCfg = null, furLengthMode = 'auto') {
  const tpl = id === 'custom'
    ? { ...DEFAULT_CUSTOM_TEMPLATE, ...(customCfg || {}) }
    : (PRESET_TEMPLATES[id] || PRESET_TEMPLATES.maotao);
  const longHair = furLengthMode === 'long' ? true : furLengthMode === 'short' ? false : Boolean(tpl.longHair);
  return {
    id,
    fur: tpl.fur,
    pat: tpl.patternColor,
    calico: tpl.calicoColor,
    chest: tpl.chestColor,
    inner: tpl.innerColor,
    nose: tpl.noseColor,
    eyeL: tpl.eyeLeft,
    eyeR: tpl.eyeRight,
    blush: tpl.blushColor || '#f38da1',
    blushOn: tpl.blushEnabled !== false,
    stroke: id === 'solidblack' ? '#2c2927' : '#3a322d',
    tabby: Boolean(tpl.tabby),
    spots: Boolean(tpl.spots),
    vanCap: Boolean(tpl.vanCap),
    lightMuzzle: tpl.lightMuzzle !== false,
    lightBib: tpl.lightBib !== false,
    tuxedo: Boolean(tpl.tuxedo),
    calicoPatches: Boolean(tpl.calicoPatches),
    points: Boolean(tpl.points),
    shaded: Boolean(tpl.shaded),
    showInnerEar: tpl.showInnerEar !== false,
    showNoseMouth: tpl.showNoseMouth !== false,
    longHair,
    earTufts: Boolean(tpl.earTufts),
    earSize: Number(tpl.earSize || 1)
  };
}

function hexTone(hex, k) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
  return '#' + ((1 << 24) + (f((n >> 16) & 255) << 16) + (f((n >> 8) & 255) << 8) + f(n & 255)).toString(16).slice(1);
}
function hexLum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
// 染色后仍要保住色阶：亮色往暗压、暗色往亮提（与 cat-hoods.js 的 tones 保持一致）
function tintTones(hex) {
  return hexLum(hex) > 0.32
    ? [hexTone(hex, -0.16), hex, hexTone(hex, -0.07)]
    : [hexTone(hex, 0.26), hex, hexTone(hex, 0.14)];
}

function catPreviewSvg(coatId, slot, item, colorHex, customCfg = draftCustom, furLen = 'auto', eyeHighlight = 'sparkle') {
  if (item?.id === 'none') {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="16" fill="none" stroke="#ea5866" stroke-width="5"/><path d="M20.7 20.7L43.3 43.3" stroke="#ea5866" stroke-width="5" stroke-linecap="round"/></svg>';
  }
  if (slot === 'desk') {
    const [kCase, kPlain, kMod, kAcc] = item.palette;
    const waveSvg = item.id === 'ocean'
      ? '<path d="M23 44.2q4.5-1.5 9 0t9 0t9 0t7.5 0" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round"/><circle cx="54" cy="24" r="2.2" fill="#f08a38"/>'
      : item.id === 'strawberry'
        ? '<path d="M51 22c0 4 5 4 5 0c0-2-2.5-3.5-2.5-3.5S51 20 51 22z" fill="#e54965"/><circle cx="53.5" cy="18.8" r="1.4" fill="#6ab85e"/>'
        : item.id === 'paw'
          ? '<circle cx="53.5" cy="23.5" r="2.4" fill="#f48aa8"/><circle cx="51" cy="20.5" r="1" fill="#f48aa8"/><circle cx="53.5" cy="19.5" r="1" fill="#f48aa8"/><circle cx="56" cy="20.5" r="1" fill="#f48aa8"/>'
          : '';
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="13" cy="40" r="6" fill="${kPlain}" stroke="#ffffff" stroke-width="3"/>
      <circle cx="13" cy="40" r="6" fill="${kPlain}" stroke="${kCase}" stroke-width="1.8"/>
      <line x1="13" y1="34" x2="13" y2="39" stroke="${kCase}" stroke-width="1.5"/>
      <rect x="21" y="25" width="38" height="21" rx="4.5" fill="${kCase}" stroke="#ffffff" stroke-width="2.4"/>
      <rect x="21" y="25" width="38" height="21" rx="4.5" fill="${kCase}"/>
      <rect x="24" y="28" width="5" height="3.5" rx="1" fill="${kAcc}"/>
      <rect x="30" y="28" width="22" height="3.5" rx="1" fill="${kPlain}"/>
      <rect x="53" y="28" width="3.5" height="3.5" rx="1" fill="${kMod}"/>
      <rect x="24" y="33" width="4" height="3.5" rx="1" fill="${kMod}"/>
      <rect x="29" y="33" width="21" height="3.5" rx="1" fill="${kPlain}"/>
      <rect x="51" y="33" width="5.5" height="3.5" rx="1" fill="${kAcc}"/>
      <rect x="24" y="38.5" width="6" height="4" rx="1" fill="${kMod}"/>
      <rect x="31" y="38.5" width="19" height="4" rx="1" fill="${kPlain}"/>
      <rect x="51" y="38.5" width="5.5" height="4" rx="1" fill="${kMod}"/>
      ${waveSvg}
    </svg>`;
  }

  const c = coatPalette(coatId, customCfg, furLen);
  const st = c.stroke;
  const fillCol = colorHex || item?.defaultHex || '#e04a42';
  const uid = ++svgGradUid;
  const shadedId = `shd-${uid}`;
  const bellId = `bl-${uid}`;
  const isCoatBadge = slot === 'coat';
  const isBust = slot === 'neck' || slot === 'studio' || isCoatBadge;
  const headYShift = slot === 'head' ? 9 : isCoatBadge ? 3 : 0;

  const defs = `<defs>
    ${c.shaded ? `<linearGradient id="${shadedId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${c.pat}"/><stop offset="56%" stop-color="${c.fur}"/></linearGradient>` : ''}
    <radialGradient id="${bellId}" cx="38%" cy="32%" r="68%">
      <stop offset="0%" stop-color="#fff6a8"/>
      <stop offset="38%" stop-color="#ffda47"/>
      <stop offset="82%" stop-color="#eaa814"/>
      <stop offset="100%" stop-color="#b97207"/>
    </radialGradient>
  </defs>`;

  const headFill = c.shaded ? `url(#${shadedId})` : c.fur;
  const earScaleY = c.earSize > 1.12 ? -2.5 : 0;
  const earLCol = c.calicoPatches || c.points || c.tuxedo || c.vanCap ? c.pat : (c.shaded ? c.pat : c.fur);
  const earRCol = c.calicoPatches ? c.calico : (c.points || c.tuxedo || c.vanCap || c.shaded ? c.pat : c.fur);

  const tuftsSvg = c.earTufts
    ? `<path d="M16 11.5L13 5l5.5 4.2zM48 11.5L51 5l-5.5 4.2z" fill="${c.pat}" stroke="${st}" stroke-width="1" stroke-linejoin="round"/>`
    : '';
  const earPaths = `<path d="M16.5 23L15 ${10 + earScaleY}l9.5 6z" fill="${earLCol}" stroke="${st}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M47.5 23L49 ${10 + earScaleY}l-9.5 6z" fill="${earRCol}" stroke="${st}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const innerEarSvg = c.showInnerEar
    ? `<path d="M18 20.5L17.2 ${13.2 + earScaleY * 0.7}l5.2 3.6z" fill="${c.inner}"/><path d="M46 20.5l.8 ${-7.3 + earScaleY * 0.7}-5.2 3.6z" fill="${c.inner}"/>`
    : '';

  const patternsSvg = [
    c.vanCap ? `<path d="M15.5 22c1-5.5 6-8.5 11-7-2.2 4-5.5 6.5-11 7zm33 0c-1-5.5-6-8.5-11-7 2.2 4 5.5 6.5 11 7z" fill="${c.pat}" opacity="0.92"/>` : '',
    c.calicoPatches ? `<path d="M15.5 25c1.5-6.5 7-9.5 11-7-1.8 4.8-5.5 7.2-11 7z" fill="${c.pat}"/><path d="M48.5 25c-1.5-6.5-7-9.5-11-7 1.8 4.8 5.5 7.2 11 7z" fill="${c.calico}"/>` : '',
    c.tuxedo ? `<path d="M15 26C16.2 17.5 23.2 13.5 32 13.5s15.8 4 17 12.5c-5-1.2-10-3.2-17-7.8-7 4.6-12 6.6-17 7.8z" fill="${c.pat}"/>` : '',
    c.points ? `<ellipse cx="32" cy="29.5" rx="9.5" ry="7" fill="${c.pat}" opacity="0.86"/>` : '',
    c.tabby ? `<path d="M27.2 15.8v4.6M32 15.1v5.3M36.8 15.8v4.6" stroke="${c.pat}" stroke-width="1.7" stroke-linecap="round"/><path d="M17.5 28h4M18 31h3.5M46.5 28h-4M46 31h-3.5" stroke="${c.pat}" stroke-width="1.4" stroke-linecap="round"/>` : '',
    c.spots ? `<circle cx="24" cy="21" r="1.8" fill="${c.pat}" opacity="0.85"/><circle cx="40" cy="21" r="1.8" fill="${c.pat}" opacity="0.85"/><circle cx="32" cy="18.5" r="1.6" fill="${c.pat}" opacity="0.85"/>` : '',
    c.lightMuzzle && !c.tuxedo && !c.points ? `<ellipse cx="32" cy="34.5" rx="8.8" ry="4.8" fill="${c.chest}" opacity="0.94"/>` : '',
    c.blushOn ? `<ellipse cx="21.2" cy="31.5" rx="3.4" ry="1.9" fill="${c.blush}" opacity="0.58"/><ellipse cx="42.8" cy="31.5" rx="3.4" ry="1.9" fill="${c.blush}" opacity="0.58"/>` : ''
  ].join('');

  const glintSvg = eyeHighlight === 'none' ? '' : (
    eyeHighlight === 'classic'
      ? `<circle cx="24.3" cy="26.3" r="1.1" fill="#ffffff"/><circle cx="37.3" cy="26.3" r="1.1" fill="#ffffff"/>`
      : `<circle cx="24.3" cy="26.3" r="1.15" fill="#ffffff"/><circle cx="26.8" cy="28.7" r="0.65" fill="#ffffff"/><circle cx="37.3" cy="26.3" r="1.15" fill="#ffffff"/><circle cx="39.8" cy="28.7" r="0.65" fill="#ffffff"/>`
  );
  const faceSvg = `
    <circle cx="25.5" cy="27.5" r="3.6" fill="${c.eyeL}" stroke="${c.shaded ? c.pat : 'none'}" stroke-width="0.9"/>
    <ellipse cx="25.5" cy="27.5" rx="1.65" ry="2.2" fill="#141414"/>
    <circle cx="38.5" cy="27.5" r="3.6" fill="${c.eyeR}" stroke="${c.shaded ? c.pat : 'none'}" stroke-width="0.9"/>
    <ellipse cx="38.5" cy="27.5" rx="1.65" ry="2.2" fill="#141414"/>
    ${glintSvg}
    ${c.showNoseMouth ? `<ellipse cx="32" cy="31.6" rx="2.1" ry="1.45" fill="${c.nose}"/><path d="M27.6 34.4q2.2 2.4 4.4 0q2.2 2.4 4.4 0" fill="none" stroke="${st}" stroke-width="1.35" stroke-linecap="round"/>` : ''}
  `;

  // Crisp white sticker halo around ears & head (KeyCat card style)
  const stickerHeadWhite = isCoatBadge ? '' : `<g transform="translate(0,${headYShift})">
    <path d="M16.5 23L15 ${10 + earScaleY}l9.5 6zM47.5 23L49 ${10 + earScaleY}l-9.5 6z" fill="#ffffff" stroke="#ffffff" stroke-width="4.4" stroke-linejoin="round"/>
    <ellipse cx="32" cy="28" rx="17" ry="14.5" fill="#ffffff" stroke="#ffffff" stroke-width="4.4"/>
  </g>`;

  const headGroup = `<g transform="translate(0,${headYShift})">
    ${tuftsSvg}
    ${earPaths}
    ${innerEarSvg}
    ${c.longHair ? `<path d="M16 30.5l-3.6 1.8 2.4 1.6-1.8 1.8 3.6.2M48 30.5l3.6 1.8-2.4 1.6 1.8 1.8-3.6.2" fill="${c.fur}" stroke="${st}" stroke-width="1.3" stroke-linejoin="round"/>` : ''}
    <ellipse cx="32" cy="28" rx="17" ry="14.5" fill="${headFill}" stroke="${st}" stroke-width="1.8"/>
    ${patternsSvg}
    ${faceSvg}
  </g>`;

  let bustWhite = '';
  let bustBody = '';
  if (isBust) {
    bustWhite = isCoatBadge ? '' : `<path d="M16 62c1-13 5-20 16-20s15 7 16 20z" fill="#ffffff" stroke="#ffffff" stroke-width="4.4" stroke-linejoin="round"/>`;
    bustBody = `<path d="M16 62c1-13 5-20 16-20s15 7 16 20z" fill="${c.fur}" stroke="${st}" stroke-width="1.8"/>
      ${c.tuxedo ? `<path d="M16 62c1-13 5-20 16-20s15 7 16 20l-6 0c-1-10-4-15-10-15s-9 5-10 15z" fill="${c.pat}"/>` : ''}
      ${c.lightBib ? `<ellipse cx="32" cy="54" rx="10" ry="8" fill="${c.chest}"/>` : ''}`;
  }

  let neckBack = '';
  let neckOverlay = '';
  if (slot === 'neck' && item) {
    if (item.id === 'bell') {
      neckOverlay = `<path d="M18.5 44.5c6 3.8 21 3.8 27 0" fill="none" stroke="#362312" stroke-width="5.6" stroke-linecap="round"/>
        <path d="M18.5 44.5c6 3.8 21 3.8 27 0" fill="none" stroke="${fillCol}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="32" cy="46.6" r="1.9" fill="#d99a14" stroke="#362312" stroke-width="1.1"/>
        <circle cx="32" cy="51.8" r="5.2" fill="url(#${bellId})" stroke="#2e1c0e" stroke-width="1.4"/>
        <path d="M27.4 51.4q4.6 1.5 9.2 0" fill="none" stroke="#a66806" stroke-width="1.1"/>
        <circle cx="32" cy="53.7" r="1.4" fill="#2e1c0e"/><rect x="31.2" y="51.2" width="1.6" height="2.8" fill="#2e1c0e"/>
        <ellipse cx="30" cy="49.5" rx="1.6" ry="0.9" transform="rotate(-25 30 49.5)" fill="#ffffff" opacity="0.9"/>`;
    } else if (item.id === 'bowtie') {
      neckOverlay = `<path d="M19 45c6 2.5 20 2.5 26 0" fill="none" stroke="${fillCol}" stroke-width="2.6" stroke-linecap="round"/><path d="M32 48l-9.5-5v10L32 48zm0 0l9.5-5v10L32 48z" fill="${fillCol}" stroke="#331b18" stroke-width="1.4" stroke-linejoin="round"/><circle cx="32" cy="48" r="3" fill="${fillCol}" stroke="#331b18" stroke-width="1.3"/>`;
    } else if (item.id === 'bib') {
      neckOverlay = `<path d="M18 45c6 3 22 3 28 0" fill="none" stroke="${fillCol}" stroke-width="3" stroke-linecap="round"/><path d="M21 47c0 10.5 22 10.5 22 0z" fill="${fillCol}" stroke="#fffaf4" stroke-width="2.2"/><path d="M21 47c0 10.5 22 10.5 22 0z" fill="none" stroke="#4a2d33" stroke-width="1.2"/><ellipse cx="31.5" cy="52" rx="3.2" ry="1.8" fill="#ffffff"/><polygon points="34.5,52 37.5,50 37.5,54" fill="#ffffff"/>`;
    } else if (item.id === 'lace') {
      neckOverlay = `<g>
        <circle cx="19" cy="46.5" r="3.8" fill="${fillCol}" stroke="#8a7e72" stroke-width="1.2"/>
        <circle cx="25.5" cy="48.5" r="4" fill="${fillCol}" stroke="#8a7e72" stroke-width="1.2"/>
        <circle cx="32" cy="49.2" r="4.2" fill="${fillCol}" stroke="#8a7e72" stroke-width="1.2"/>
        <circle cx="38.5" cy="48.5" r="4" fill="${fillCol}" stroke="#8a7e72" stroke-width="1.2"/>
        <circle cx="45" cy="46.5" r="3.8" fill="${fillCol}" stroke="#8a7e72" stroke-width="1.2"/>
        <path d="M17.5 44.8c6 2.8 23 2.8 29 0" fill="none" stroke="${fillCol}" stroke-width="3.2" stroke-linecap="round"/>
      </g>`;
    } else if (item.id === 'scarf') {
      neckOverlay = `<path d="M17 45c6 4.5 24 4.5 30 0" fill="none" stroke="#4a1c1a" stroke-width="8.5" stroke-linecap="round"/><path d="M17 45c6 4.5 24 4.5 30 0" fill="none" stroke="${fillCol}" stroke-width="6.5" stroke-linecap="round"/><path d="M34 46l5 13h7.5l-5-13z" fill="${fillCol}" stroke="#4a1c1a" stroke-width="1.3"/><line x1="37" y1="55.5" x2="44.5" y2="55.5" stroke="#fff5e6" stroke-width="1.6"/>`;
    } else if (item.id === 'tie') {
      neckOverlay = `<path d="M19 45c6 2.5 20 2.5 26 0" fill="none" stroke="${fillCol}" stroke-width="2.5"/><path d="M29.5 45.5h5l-1 4h-3z" fill="${fillCol}" stroke="#141c2c" stroke-width="1.2"/><path d="M30 49.5h4l2 10.5-4 3.5-4-3.5z" fill="${fillCol}" stroke="#141c2c" stroke-width="1.2" stroke-linejoin="round"/><circle cx="32" cy="53" r="1" fill="#f4c545"/><circle cx="31" cy="57.5" r="1" fill="#7de0a6"/>`;
    } else if (item.id === 'pearl') {
      neckOverlay = `<g fill="${fillCol}" stroke="#8a7e72" stroke-width="1.1"><circle cx="20" cy="46" r="2.6"/><circle cx="24.5" cy="48" r="2.7"/><circle cx="29.5" cy="49.2" r="2.8"/><circle cx="34.5" cy="49.2" r="2.8"/><circle cx="39.5" cy="48" r="2.7"/><circle cx="44" cy="46" r="2.6"/></g><polygon points="32,51.5 35.2,55 32,58.5 28.8,55" fill="#f4c44e" stroke="#7c5612" stroke-width="1.1"/>`;
    } else if (item.id === 'omamori') {
      neckOverlay = `<path d="M19 45c6 3.5 20 3.5 26 0" fill="none" stroke="#f3c44b" stroke-width="2"/><rect x="27.5" y="48.5" width="9" height="12" rx="1.6" fill="${fillCol}" stroke="#4a1417" stroke-width="1.2"/><rect x="30.2" y="50.5" width="3.6" height="8" fill="#fff9eb"/>`;
    } else if (item.id === 'workbadge') {
      neckOverlay = `<path d="M19 45c6 3.5 20 3.5 26 0" fill="none" stroke="${fillCol}" stroke-width="2"/><rect x="24.5" y="49" width="15" height="10.5" rx="1.5" fill="#ffffff" stroke="#2a3e54" stroke-width="1.2"/><rect x="24.5" y="49" width="15" height="3" rx="1" fill="${fillCol}"/><rect x="26.5" y="53.5" width="4" height="4" fill="#f4c462"/>`;
    } else if (item.id === 'camera') {
      neckOverlay = `<path d="M19 45c6 3.5 20 3.5 26 0" fill="none" stroke="${fillCol}" stroke-width="2.2"/><rect x="24" y="49" width="16" height="10" rx="2" fill="${fillCol}" stroke="#2e1c12" stroke-width="1.2"/><rect x="24" y="49" width="16" height="3.2" rx="1" fill="#e6ebf0"/><circle cx="32" cy="54.8" r="3.4" fill="#1f2630" stroke="#e6ebf0" stroke-width="1.2"/>`;
    } else if (item.id === 'magiccape' || item.id === 'xmascape') {
      const isXmas = item.id === 'xmascape';
      const trim = isXmas ? '#fffaf2' : '#f5c748';
      neckOverlay = `<path d="M10 58c1-9 5-13 9-14 7 3.5 19 3.5 26 0 4 1 8 5 9 14-12 3.5-32 3.5-44 0z" fill="${fillCol}" stroke="#2b181b" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 57c12 3 30 3 42 0" fill="none" stroke="${trim}" stroke-width="${isXmas ? 2.8 : 1.8}" stroke-linecap="round"/><path d="M18 45c6 3.5 22 3.5 28 0" fill="none" stroke="${isXmas ? '#fffaf2' : fillCol}" stroke-width="${isXmas ? 3.8 : 2.6}" stroke-linecap="round"/>${isXmas ? '<circle cx="32" cy="48.5" r="2.6" fill="#f5c748" stroke="#6e4e0c" stroke-width="1"/>' : '<polygon points="32,45.5 33.4,48.2 36.4,48.6 34.2,50.7 34.7,53.6 32,52.2 29.3,53.6 29.8,50.7 27.6,48.6 30.6,48.2" fill="#f5c748" stroke="#6e4e0c" stroke-width="0.9"/>'}`;
    } else if (item.id === 'butterflywings') {
      neckOverlay = `<g opacity="0.94"><path d="M22 47C15 39 5 35 4 42c-1 5 5 8 11 9-5 2-6 8-1 9 4 1 7-3 8-8z" fill="${fillCol}" stroke="#2b6794" stroke-width="1.3" stroke-linejoin="round"/><path d="M42 47c7-8 17-12 18-5 1 5-5 8-11 9 5 2 6 8 1 9-4 1-7-3-8-8z" fill="${fillCol}" stroke="#2b6794" stroke-width="1.3" stroke-linejoin="round"/><circle cx="11" cy="43" r="2.1" fill="#ffffff" opacity="0.85"/><circle cx="53" cy="43" r="2.1" fill="#ffffff" opacity="0.85"/><circle cx="15" cy="54" r="1.4" fill="#f7d87c"/><circle cx="49" cy="54" r="1.4" fill="#f7d87c"/></g>`;
    } else if (item.id === 'snowwings') {
      neckOverlay = `<g opacity="0.94"><path d="M22 47L4 31l6 12-5 3 9 5-4 6 12-5z" fill="${fillCol}" stroke="#2f72a8" stroke-width="1.2" stroke-linejoin="round"/><path d="M42 47l18-16-6 12 5 3-9 5 4 6-12-5z" fill="${fillCol}" stroke="#2f72a8" stroke-width="1.2" stroke-linejoin="round"/><line x1="20" y1="45" x2="8" y2="35" stroke="#ffffff" stroke-width="1.2"/><line x1="44" y1="45" x2="56" y2="35" stroke="#ffffff" stroke-width="1.2"/><circle cx="7" cy="39" r="1.2" fill="#ffffff"/><circle cx="57" cy="39" r="1.2" fill="#ffffff"/></g>`;
    } else if (item.id === 'angelwings') {
      neckOverlay = `<g><path d="M22 47C16 40 8 38 5 42c-1 2.5 2 4.5 5 5-3 1.5-2 4.5 2 5-2 1.5 0 4 4 3.5 3-.4 5-3.5 6-6.5z" fill="${fillCol}" stroke="#8c7e70" stroke-width="1.3" stroke-linejoin="round"/><path d="M42 47c6-7 14-9 17-5 1 2.5-2 4.5-5 5 3 1.5 2 4.5-2 5 2 1.5 0 4-4 3.5-3-.4-5-3.5-6-6.5z" fill="${fillCol}" stroke="#8c7e70" stroke-width="1.3" stroke-linejoin="round"/><polygon points="6,36 7,38 9,38.5 7,39.2 6,41 5,39.2 3,38.5 5,38" fill="#f5c748"/><polygon points="58,36 59,38 61,38.5 59,39.2 58,41 57,39.2 55,38.5 57,38" fill="#f5c748"/></g>`;
    } else if (item.id === 'cone') {
      // 默认是白色圈身 + 中间一圈粉色；选了颜色就按主色出三个色阶
      const [, coneMain, coneMid] = colorHex ? tintTones(colorHex) : ['#dcd8e6', '#ffffff', '#e9e6f0'];
      const coneBand = colorHex ? '' : '<path d="M11.4 49.3A21.2 3.6 0 0 0 52.6 49.3" fill="none" stroke="#f8a9c6" stroke-width="3" stroke-linecap="round"/>';
      neckBack = `<ellipse cx="32" cy="46.5" rx="22.5" ry="9.5" fill="${coneMid}" stroke="#1b1e26" stroke-width="1.4"/>`;
      neckOverlay = `<path d="M9.5 46.5A4.4 4.4 0 0 0 13.8 52.1A4.4 4.4 0 0 0 25.1 55.5A4.4 4.4 0 0 0 38.9 55.5A4.4 4.4 0 0 0 50.2 52.1A4.4 4.4 0 0 0 54.5 46.5A22.5 3.4 0 0 1 9.5 46.5Z" fill="${coneMain}" stroke="#1b1e26" stroke-width="1.4" stroke-linejoin="round"/><path d="M13.5 48.4A19 3.4 0 0 0 50.5 48.4" fill="none" stroke="${coneMid}" stroke-width="1.8" stroke-linecap="round"/>${coneBand}`;
    } else if (item.id === 'donut') {
      neckBack = `<ellipse cx="32" cy="47" rx="21.5" ry="8.5" fill="#a87a4a" stroke="#1b1e26" stroke-width="1.4"/>`;
      neckOverlay = `<path d="M10.5 47A21.5 8.5 0 0 0 53.5 47A21.5 3.2 0 0 1 10.5 47Z" fill="#c89a6a" stroke="#1b1e26" stroke-width="1.4" stroke-linejoin="round"/><path d="M12.2 49.6A20 7.2 0 0 0 51.8 49.6" fill="none" stroke="#f6f0e4" stroke-width="2.2" stroke-linecap="round"/><g stroke-width="1.6" stroke-linecap="round"><line x1="19.5" y1="50.2" x2="22" y2="51" stroke="#e8457a"/><line x1="27.5" y1="52.2" x2="30" y2="52.5" stroke="#ffffff"/><line x1="36" y1="52.3" x2="38.5" y2="51.8" stroke="#e8457a"/><line x1="43" y1="50.6" x2="45.3" y2="49.6" stroke="#ffffff"/></g>`;
    } else if (item.id === 'xmas_tree') {
      neckOverlay = `<path d="M16 46h32l5 12H11l5-12z" fill="#1e5a34" stroke="#122d1b" stroke-width="1.4" stroke-linejoin="round"/><path d="M18 45h28l3 7H15l3-7z" fill="#266b3f" stroke="#122d1b" stroke-width="1.3" stroke-linejoin="round"/><path d="M29 46l3 2 3-2v4l-3-2-3 2z" fill="#c93236" stroke="#541216" stroke-width="1"/><circle cx="23" cy="52" r="1.6" fill="#f4c443"/><circle cx="41" cy="52" r="1.6" fill="#fff7cc"/><circle cx="32" cy="54" r="1.6" fill="#f4c443"/>`;
    }
  }

  let headOverlay = '';
  if (slot === 'head' && item) {
    if (item.id === 'crown') headOverlay = `<path d="M22 25l2-9 5.5 4.5L32 14l2.5 6.5L40 16l2 9z" fill="${fillCol}" stroke="#7c5612" stroke-width="1.6" stroke-linejoin="round"/><circle cx="32" cy="14" r="1.8" fill="#e04d65"/>`;
    else if (item.id === 'headphones') headOverlay = `<path d="M15 35c0-11 8-18 17-18s17 7 17 18" fill="none" stroke="#242326" stroke-width="6" stroke-linecap="round"/><path d="M15 35c0-11 8-18 17-18s17 7 17 18" fill="none" stroke="${fillCol}" stroke-width="3.8" stroke-linecap="round"/><rect x="11" y="30" width="6" height="12" rx="3" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/><rect x="47" y="30" width="6" height="12" rx="3" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/>`;
    else if (item.id === 'retro') headOverlay = `<path d="M15 35c0-11 8-18 17-18s17 7 17 18" fill="none" stroke="#9aa4af" stroke-width="2" stroke-linecap="round"/><rect x="11.5" y="31" width="5.5" height="11" rx="2.5" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/><rect x="47" y="31" width="5.5" height="11" rx="2.5" fill="${fillCol}" stroke="#242326" stroke-width="1.4"/>`;
    else if (item.id === 'xmas') headOverlay = `<path d="M20 24c4-11 15-15 24-9l-2 5-22 4z" fill="${fillCol}" stroke="#541a16" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="32" cy="24" rx="14" ry="3.8" fill="#fbf9f3" stroke="#541a16" stroke-width="1.3"/><circle cx="44.5" cy="16" r="3.4" fill="#fbf9f3" stroke="#541a16" stroke-width="1.3"/>`;
    else if (item.id === 'xmas_star') headOverlay = `<path d="M21 24l11-11 11 11z" fill="#1e5c35" stroke="#122d1b" stroke-width="1.4" stroke-linejoin="round"/><path d="M20 24h24" stroke="#f4c443" stroke-width="2.6" stroke-linecap="round"/><polygon points="32,4 34,9 39,9.5 35,12.5 36.2,17.5 32,14.8 27.8,17.5 29,12.5 25,9.5 30,9" fill="#f4c443" stroke="#6e4e0c" stroke-width="1.1" stroke-linejoin="round"/>`;
    else if (item.id === 'birthday') headOverlay = `<path d="M23 24L32 7l9 17z" fill="${fillCol}" stroke="#33404f" stroke-width="1.5" stroke-linejoin="round"/><line x1="26" y1="18" x2="38" y2="18" stroke="#ee8fb4" stroke-width="2.5"/><line x1="28.5" y1="13" x2="35.5" y2="13" stroke="#93c255" stroke-width="2.2"/><circle cx="32" cy="6.5" r="2.6" fill="#f2c94c" stroke="#33404f" stroke-width="1.1"/>`;
    else if (item.id === 'flower') headOverlay = `<g transform="translate(22 25)"><circle cx="0" cy="-4.5" r="3" fill="${fillCol}" stroke="#6e552c" stroke-width="1"/><circle cx="4.3" cy="-1.4" r="3" fill="${fillCol}" stroke="#6e552c" stroke-width="1"/><circle cx="2.7" cy="3.6" r="3" fill="${fillCol}" stroke="#6e552c" stroke-width="1"/><circle cx="-2.7" cy="3.6" r="3" fill="${fillCol}" stroke="#6e552c" stroke-width="1"/><circle cx="-4.3" cy="-1.4" r="3" fill="${fillCol}" stroke="#6e552c" stroke-width="1"/><circle cx="0" cy="0" r="2.6" fill="#f6ba42"/></g>`;
    else if (item.id === 'glasses') headOverlay = `<circle cx="25.5" cy="36.5" r="5.6" fill="rgba(235,246,255,0.22)" stroke="${fillCol}" stroke-width="1.8"/><circle cx="38.5" cy="36.5" r="5.6" fill="rgba(235,246,255,0.22)" stroke="${fillCol}" stroke-width="1.8"/><path d="M31.1 35.8c.6-.8 1.2-.8 1.8 0" fill="none" stroke="${fillCol}" stroke-width="1.6"/>`;
    else if (item.id === 'sprout') headOverlay = `<path d="M32 25c0-5 1-8 1-11" stroke="#4f9549" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="26.5" cy="13.5" rx="5.5" ry="3.2" transform="rotate(-22 26.5 13.5)" fill="${fillCol}" stroke="#3e7839" stroke-width="1.3"/><ellipse cx="38" cy="14.2" rx="5" ry="2.9" transform="rotate(20 38 14.2)" fill="${fillCol}" stroke="#3e7839" stroke-width="1.3"/>`;
    else if (item.id === 'beret') headOverlay = `<path d="M32 16l2-3.5" stroke="#4a1c1a" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="33" cy="21" rx="13" ry="6.2" transform="rotate(-10 33 21)" fill="${fillCol}" stroke="#4a1c1a" stroke-width="1.6"/>`;
    else if (item.id === 'star') headOverlay = `<path d="M23 21l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="${fillCol}" stroke="#8a6016" stroke-width="1.3" stroke-linejoin="round"/>`;
    else if (item.id === 'fish') headOverlay = `<ellipse cx="37" cy="45" rx="7.5" ry="3.6" fill="${fillCol}" stroke="#3a2416" stroke-width="1.4"/><polygon points="44,45 49,41.5 49,48.5" fill="${fillCol}" stroke="#3a2416" stroke-width="1.3" stroke-linejoin="round"/><circle cx="33" cy="44.3" r="1" fill="#1c1917"/>`;
    else if (item.id === 'shades') headOverlay = `<circle cx="25" cy="36.5" r="5.8" fill="#181a1f" stroke="${fillCol}" stroke-width="2.2"/><circle cx="39" cy="36.5" r="5.8" fill="#181a1f" stroke="${fillCol}" stroke-width="2.2"/><line x1="30.8" y1="35.5" x2="33.2" y2="35.5" stroke="${fillCol}" stroke-width="2.2"/><line x1="22.5" y1="34" x2="25" y2="39" stroke="#ffffff" stroke-width="1.4" opacity="0.75"/><line x1="36.5" y1="34" x2="39" y2="39" stroke="#ffffff" stroke-width="1.4" opacity="0.75"/>`;
    else if (item.id === 'wizard') headOverlay = `<ellipse cx="33" cy="24" rx="16" ry="4.2" transform="rotate(-8 33 24)" fill="${fillCol}" stroke="#191d36" stroke-width="1.5"/><path d="M23 23l8-15 8 2-1 14z" fill="${fillCol}" stroke="#191d36" stroke-width="1.5" stroke-linejoin="round"/><path d="M24.5 21.5c5 1.5 9.5 1 13.5-.5" stroke="#f2b938" stroke-width="2.4" fill="none"/>`;
    else if (item.id === 'dizzy') headOverlay = `<ellipse cx="32" cy="14" rx="16" ry="4.5" fill="none" stroke="#ffdf40" stroke-width="1.8" opacity="0.75"/><path d="M18 11l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="${fillCol}" stroke="#7a590c" stroke-width="1"/><path d="M44 9l1.3 2.5 2.8.4-2 2 .5 2.7-2.6-1.3-2.6 1.3.5-2.7-2-2 2.8-.4z" fill="${fillCol}" stroke="#7a590c" stroke-width="1"/>`;
    else if (item.id === 'halo') headOverlay = `<ellipse cx="32" cy="13" rx="12.5" ry="4" fill="none" stroke="${fillCol}" stroke-width="3.6"/><ellipse cx="32" cy="13" rx="12.5" ry="4" fill="none" stroke="#8a5e18" stroke-width="1" opacity="0.45"/>`;
    else if (item.id === 'shark') headOverlay = `<path d="M13 38c0-13 8-22 19-22s19 9 19 22c0 6-3 10-7 12-4-12-20-12-24 0-4-2-7-6-7-12z" fill="${fillCol}" stroke="#2e4152" stroke-width="1.6"/><path d="M30 16l3-8 4 8z" fill="${fillCol}" stroke="#2e4152" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="32" cy="36" rx="13" ry="10.5" fill="none" stroke="#f0a2b2" stroke-width="2.4"/><path d="M23 28l2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/><circle cx="25" cy="21" r="1.5" fill="#1c242d"/><circle cx="39" cy="21" r="1.5" fill="#1c242d"/>`;
    else if (item.id === 'bunny') headOverlay = `<ellipse cx="23" cy="13" rx="4.2" ry="9.5" transform="rotate(-12 23 13)" fill="${fillCol}" stroke="#5c524b" stroke-width="1.5"/><ellipse cx="23" cy="13" rx="2.1" ry="6.2" transform="rotate(-12 23 13)" fill="#f4b0be"/><ellipse cx="42" cy="16" rx="4.2" ry="9" transform="rotate(36 42 16)" fill="${fillCol}" stroke="#5c524b" stroke-width="1.5"/><ellipse cx="42" cy="16" rx="2.1" ry="5.8" transform="rotate(36 42 16)" fill="#f4b0be"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="#5c524b" stroke-width="1.3"/>`;
    else if (item.id === 'bear') headOverlay = `<circle cx="19" cy="20" r="6" fill="${fillCol}" stroke="#543215" stroke-width="1.5"/><circle cx="19" cy="20" r="3" fill="#f8e4c8"/><circle cx="45" cy="20" r="6" fill="${fillCol}" stroke="#543215" stroke-width="1.5"/><circle cx="45" cy="20" r="3" fill="#f8e4c8"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/><ellipse cx="32" cy="21" rx="4.5" ry="2.8" fill="#f8e4c8"/><circle cx="32" cy="20.4" r="1.3" fill="#3b2414"/>`;
    else if (item.id === 'egg') headOverlay = `<path d="M14 37c-1-12 7-20 18-20s19 8 18 20" fill="none" stroke="#fffdf7" stroke-width="6.5" stroke-linecap="round"/><path d="M14 37c-1-12 7-20 18-20s19 8 18 20" fill="none" stroke="#b87a38" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="32" cy="16" rx="8.5" ry="5.5" fill="${fillCol}" stroke="#9e6216" stroke-width="1.4"/><ellipse cx="29" cy="14.2" rx="2.4" ry="1.2" transform="rotate(-18 29 14.2)" fill="#ffffff"/>`;
    else if (item.id === 'panda') headOverlay = `<circle cx="19" cy="20" r="6" fill="${fillCol}"/><circle cx="45" cy="20" r="6" fill="${fillCol}"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="#fcfbf8" stroke-width="5.5"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="#33363d" stroke-width="1.3"/><circle cx="26" cy="21" r="2.2" fill="${fillCol}"/><circle cx="38" cy="21" r="2.2" fill="${fillCol}"/>`;
    else if (item.id === 'chick') headOverlay = `<circle cx="29" cy="14" r="3" fill="#e84a42"/><circle cx="32" cy="12" r="3.4" fill="#e84a42"/><circle cx="35" cy="14" r="3" fill="#e84a42"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/><polygon points="29.5,21 34.5,21 32,24.5" fill="#f58c2c"/>`;
    else if (item.id === 'frog') headOverlay = `<circle cx="22" cy="17" r="5.5" fill="${fillCol}" stroke="#315726" stroke-width="1.4"/><circle cx="22" cy="17" r="3" fill="#ffffff"/><circle cx="22" cy="17" r="1.4" fill="#1e1d20"/><circle cx="42" cy="17" r="5.5" fill="${fillCol}" stroke="#315726" stroke-width="1.4"/><circle cx="42" cy="17" r="3" fill="#ffffff"/><circle cx="42" cy="17" r="1.4" fill="#1e1d20"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/>`;
    else if (item.id === 'puppy') headOverlay = `<ellipse cx="13" cy="30" rx="4.2" ry="9" transform="rotate(14 13 30)" fill="#a46a3c" stroke="#57381f" stroke-width="1.4"/><ellipse cx="51" cy="30" rx="4.2" ry="9" transform="rotate(-14 51 30)" fill="#a46a3c" stroke="#57381f" stroke-width="1.4"/><path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="5.5"/>`;
    else if (item.id === 'saltedfish') headOverlay = `<path d="M15 37c0-11 7-19 17-19s17 8 17 19" fill="none" stroke="${fillCol}" stroke-width="6"/><polygon points="48,24 57,17 55,25 57,32" fill="#567791" stroke="#2e4252" stroke-width="1.3"/><circle cx="25" cy="21" r="2.6" fill="#ffffff"/><circle cx="25" cy="21" r="1.1" fill="#1e1d20"/>`;
    else if (item.id === 'crystalcrown') headOverlay = `<path d="M22 25l3-10 4.5 5L32 12l2.5 8 4.5-5 3 10z" fill="${fillCol}" stroke="#3c789e" stroke-width="1.5" opacity="0.9"/><circle cx="32" cy="12" r="2" fill="#ffffff"/>`;
    else if (item.id === 'hollybow') headOverlay = `<ellipse cx="26" cy="21" rx="6" ry="3.8" transform="rotate(-18 26 21)" fill="${fillCol}" stroke="#4a1416" stroke-width="1.3"/><ellipse cx="38" cy="21" rx="6" ry="3.8" transform="rotate(18 38 21)" fill="${fillCol}" stroke="#4a1416" stroke-width="1.3"/><circle cx="32" cy="21.5" r="2.2" fill="#e83b46"/><ellipse cx="27" cy="24.5" rx="3.8" ry="1.8" transform="rotate(-24 27 24.5)" fill="#3b8a4b"/><ellipse cx="37" cy="24.5" rx="3.8" ry="1.8" transform="rotate(24 37 24.5)" fill="#3b8a4b"/>`;
    else if (item.id === 'heartarrow') headOverlay = `<line x1="8" y1="31" x2="56" y2="23" stroke="#f3c44b" stroke-width="2.4"/><polygon points="56,23 50,20 51,27" fill="#f3c44b"/><path d="M14 28c-2-3-6-2-6 1 0 3 6 7 6 7s6-4 6-7c0-3-4-4-6-1z" fill="${fillCol}" stroke="#5c1626" stroke-width="1.2"/>`;
    else if (item.id === 'rose') headOverlay = `<path d="M33 44c5 0 11 1 15 0" stroke="#468c48" stroke-width="2" fill="none"/><circle cx="48" cy="43.5" r="4.5" fill="${fillCol}" stroke="#421119" stroke-width="1.3"/><circle cx="48" cy="43.5" r="2" fill="#a81a32"/>`;
  }

  const vb = isCoatBadge ? '7 4 50 50' : '0 0 64 64';
  return `<svg viewBox="${vb}" aria-hidden="true">${defs}${bustWhite}${stickerHeadWhite}${bustBody}${neckBack}${headGroup}${neckOverlay}${headOverlay}</svg>`;
}

// Build circular breed cat-head avatar grid + companion/template selects
for (const coat of COATS) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'coat-swatch-item';
  item.dataset.coat = coat.id;
  item.title = coat.full;
  const circle = document.createElement('span');
  circle.className = 'coat-swatch-circle' + (coat.plus ? ' plus' : '');
  if (coat.plus) circle.textContent = '+';
  else circle.innerHTML = catPreviewSvg(coat.id, 'coat', null, null, null, 'auto', 'sparkle');
  const label = document.createElement('span');
  label.className = 'coat-swatch-name';
  label.textContent = coat.name;
  item.append(circle, label);
  item.addEventListener('click', () => {
    if (coat.id === 'custom') {
      switchDockTab('studio');
      api.menuCommand({ type: 'set', key: 'coat', value: 'custom' });
      return;
    }
    api.menuCommand({ type: 'set', key: 'coat', value: coat.id });
  });
  coatGrid.appendChild(item);

  if (coat.id !== 'custom') {
    const opt1 = document.createElement('option');
    opt1.value = coat.id;
    opt1.textContent = coat.name;
    companionCoatSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = coat.id;
    opt2.textContent = `从${coat.name}开始`;
    studioTemplateSelect.appendChild(opt2);
  }
}
const compOptCustom = document.createElement('option');
compOptCustom.value = 'custom';
compOptCustom.textContent = '我捏的小猫';
companionCoatSelect.appendChild(compOptCustom);
studioTemplateSelect.value = 'orange';

for (const eye of EYES) {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'eye-dot';
  dot.dataset.eye = eye.id;
  dot.title = eye.title;
  dot.style.background = eye.bg;
  dot.addEventListener('click', () => api.menuCommand({ type: 'set', key: 'eyeColor', value: eye.id }));
  eyeRow.appendChild(dot);
}

function switchDockTab(target) {
  if (target !== 'wardrobe' && current?.wardrobeTrial) {
    api.menuCommand({ type: 'wardrobePreview', value: null });
  }
  for (const b of document.querySelectorAll('.dock-trigger')) b.classList.toggle('active', b.dataset.tab === target);
  for (const p of document.querySelectorAll('.tab-panel')) p.classList.toggle('active', p.dataset.panel === target);
  if (target === 'studio') {
    requestAnimationFrame(() => {
      ensureStudioPreview();
      studioCatApi?.setPreviewPaused?.(false);
      updateStudioPreview();
      api.openStudioPreview?.(buildStudioPreviewPayload());
    });
  } else {
    studioCatApi?.setPreviewPaused?.(true);
    api.closeStudioPreview?.();
  }
}

for (const tabBtn of document.querySelectorAll('.dock-trigger')) {
  tabBtn.addEventListener('click', () => switchDockTab(tabBtn.dataset.tab));
}

for (const wBtn of document.querySelectorAll('.wardrobe-tab')) {
  wBtn.addEventListener('click', () => {
    if (current?.wardrobeTrial) api.menuCommand({ type: 'wardrobePreview', value: null });
    activeWardrobeTab = wBtn.dataset.wtab;
    for (const b of document.querySelectorAll('.wardrobe-tab')) b.classList.toggle('active', b === wBtn);
    if (current) renderWardrobe(current);
  });
}

// Custom Warm Color Picker Modal with Confirm & Cancel (replaces native OS color popup)
(() => {
  const modal = document.querySelector('#color-picker-modal');
  const svCanvas = document.querySelector('#cp-sv-canvas');
  const svCursor = document.querySelector('#cp-sv-cursor');
  const hueSlider = document.querySelector('#cp-hue-slider');
  const hexInput = document.querySelector('#cp-hex-input');
  const hexBadge = document.querySelector('#cp-hex-badge');
  const oldSw = document.querySelector('#cp-old-swatch');
  const newSw = document.querySelector('#cp-new-swatch');
  const titleEl = document.querySelector('#cp-title');
  if (!modal || !svCanvas) return;
  const svCtx = svCanvas.getContext('2d');
  let activeInput = null, origHex = '#ffffff', h = 0, s = 0, v = 1;

  const hsvToHex = (hh, ss, vv) => {
    const f = n => {
      const k = (n + hh / 60) % 6;
      const c = vv - vv * ss * Math.max(0, Math.min(k, 4 - k, 1));
      return Math.round(c * 255).toString(16).padStart(2, '0');
    };
    return `#${f(5)}${f(3)}${f(1)}`;
  };
  const hexToHsv = hex => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return [0, 0, 1];
    const r = parseInt(m[1].slice(0, 2), 16) / 255;
    const g = parseInt(m[1].slice(2, 4), 16) / 255;
    const b = parseInt(m[1].slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let hh = 0;
    if (d) {
      if (max === r) hh = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) hh = ((b - r) / d + 2) * 60;
      else hh = ((r - g) / d + 4) * 60;
    }
    return [hh, max ? d / max : 0, max];
  };
  const drawSV = () => {
    const w = svCanvas.width, ht = svCanvas.height;
    svCtx.fillStyle = `hsl(${h}, 100%, 50%)`;
    svCtx.fillRect(0, 0, w, ht);
    const wg = svCtx.createLinearGradient(0, 0, w, 0);
    wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, 'rgba(255,255,255,0)');
    svCtx.fillStyle = wg; svCtx.fillRect(0, 0, w, ht);
    const bg = svCtx.createLinearGradient(0, 0, 0, ht);
    bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, '#000000');
    svCtx.fillStyle = bg; svCtx.fillRect(0, 0, w, ht);
    if (svCursor) { svCursor.style.left = `${s * 100}%`; svCursor.style.top = `${(1 - v) * 100}%`; }
  };
  const syncUI = (emitLive = true) => {
    const hex = hsvToHex(h, s, v);
    if (hexInput && document.activeElement !== hexInput) hexInput.value = hex;
    if (hexBadge) hexBadge.textContent = hex;
    if (newSw) newSw.style.background = hex;
    if (hueSlider) hueSlider.value = String(Math.round(h));
    drawSV();
    if (emitLive && activeInput) {
      activeInput.value = hex;
      activeInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  const openFor = input => {
    activeInput = input;
    origHex = /^#[0-9a-f]{6}$/i.test(input.value) ? input.value : '#ffffff';
    [h, s, v] = hexToHsv(origHex);
    if (oldSw) oldSw.style.background = origHex;
    const lbl = input.closest('label')?.querySelector('span')?.textContent || input.title || '选择颜色';
    if (titleEl) titleEl.textContent = lbl;
    modal.hidden = false;
    syncUI(false);
  };
  document.addEventListener('click', e => {
    const inp = e.target.closest('input[type="color"]');
    if (!inp) return;
    e.preventDefault();
    openFor(inp);
  }, true);

  let pickingSV = false;
  const pickSV = e => {
    const rect = svCanvas.getBoundingClientRect();
    s = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    v = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    syncUI(true);
  };
  svCanvas.addEventListener('pointerdown', e => { pickingSV = true; svCanvas.setPointerCapture(e.pointerId); pickSV(e); });
  svCanvas.addEventListener('pointermove', e => { if (pickingSV) pickSV(e); });
  svCanvas.addEventListener('pointerup', () => { pickingSV = false; });
  svCanvas.addEventListener('pointercancel', () => { pickingSV = false; });
  hueSlider?.addEventListener('input', () => { h = Number(hueSlider.value); syncUI(true); });
  hexInput?.addEventListener('input', () => {
    if (/^#[0-9a-f]{6}$/i.test(hexInput.value.trim())) {
      [h, s, v] = hexToHsv(hexInput.value.trim());
      syncUI(true);
    }
  });
  for (const b of document.querySelectorAll('#cp-presets [data-cp]')) {
    b.addEventListener('click', () => { [h, s, v] = hexToHsv(b.dataset.cp); syncUI(true); });
  }
  document.querySelector('#cp-cancel')?.addEventListener('click', () => {
    if (activeInput) {
      activeInput.value = origHex;
      activeInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    activeInput = null;
    modal.hidden = true;
  });
  document.querySelector('#cp-confirm')?.addEventListener('click', () => {
    if (activeInput) {
      const hex = hsvToHex(h, s, v);
      activeInput.value = hex;
      activeInput.dispatchEvent(new Event('input', { bubbles: true }));
      activeInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
    activeInput = null;
    modal.hidden = true;
  });
})();
for (const cItem of STUDIO_COLORS) {
  const wrap = document.createElement('label');
  wrap.className = 'studio-color-item';
  const span = document.createElement('span');
  span.textContent = cItem.label;
  const input = document.createElement('input');
  input.type = 'color';
  input.dataset.studioColor = cItem.key;
  input.value = draftCustom[cItem.key] || '#ffffff';
  input.addEventListener('input', () => {
    draftCustom[cItem.key] = input.value;
    updateStudioPreview();
    schedulePushCustomCat();
  });
  wrap.append(span, input);
  studioColorGrid.appendChild(wrap);
}

for (const flag of PATTERN_FLAGS) {
  const row = document.createElement('label');
  row.className = 'studio-pat-row';
  const meta = document.createElement('div');
  meta.className = 'studio-pat-meta';
  meta.innerHTML = `<span class="studio-pat-title">${flag.title}</span><span class="studio-pat-desc">${flag.desc}</span>`;
  const chk = document.createElement('input');
  chk.type = 'checkbox';
  chk.dataset.studioFlag = flag.key;
  chk.checked = Boolean(draftCustom[flag.key]);
  chk.addEventListener('change', () => {
    draftCustom[flag.key] = chk.checked;
    updateStudioPreview();
    pushCustomCatImmediate();
  });
  row.append(meta, chk);
  studioPatternList.appendChild(row);
}

for (const m of STUDIO_MORPHS) {
  const box = document.createElement('div');
  box.className = 'morph-slider-item';
  box.innerHTML = `<div class="morph-slider-head"><span>${m.label}</span><span class="tabular" data-morph-val="${m.key}">${m.fmt(draftCustom[m.key])}</span></div>`;
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'warm-slider';
  slider.min = String(m.min);
  slider.max = String(m.max);
  slider.step = String(m.step);
  slider.value = String(draftCustom[m.key]);
  slider.dataset.studioMorph = m.key;
  slider.addEventListener('input', () => {
    const val = Number(slider.value);
    draftCustom[m.key] = val;
    const valSpan = box.querySelector(`[data-morph-val="${m.key}"]`);
    if (valSpan) valSpan.textContent = m.fmt(val);
    updateStudioPreview();
    schedulePushCustomCat();
  });
  box.appendChild(slider);
  studioMorphSliders.appendChild(box);
}

for (const subBtn of document.querySelectorAll('.studio-subtab')) {
  subBtn.addEventListener('click', () => {
    const target = subBtn.dataset.stab;
    for (const b of document.querySelectorAll('.studio-subtab')) b.classList.toggle('active', b === subBtn);
    document.querySelector('#studio-pane-colors').classList.toggle('active', target === 'colors');
    document.querySelector('#studio-pane-patterns').classList.toggle('active', target === 'patterns');
    document.querySelector('#studio-pane-paint')?.classList.toggle('active', target === 'paint');
    document.querySelector('#studio-pane-morph').classList.toggle('active', target === 'morph');
    if (target === 'paint') { ensureStudioPreview(); renderPaintViewport(); }
  });
}

// Parametric multilayer markings (MumuDesk Studio parity)
const bindParamSelect = (sel, key) => {
  const el = document.querySelector(sel);
  if (!el) return;
  el.value = draftCustom[key] || 'auto';
  el.addEventListener('change', () => {
    draftCustom[key] = el.value;
    updateStudioPreview();
    if (document.querySelector('#studio-pane-paint')?.classList.contains('active')) renderPaintViewport();
    pushCustomCatImmediate();
  });
};
bindParamSelect('#studio-face-pattern', 'facePattern');
bindParamSelect('#studio-body-pattern', 'bodyPattern');
bindParamSelect('#studio-tail-pattern', 'tailPattern');
const bindParamSlider = (sel, valSel, key, defVal) => {
  const el = document.querySelector(sel), vEl = document.querySelector(valSel);
  if (!el) return;
  el.value = String(draftCustom[key] ?? defVal);
  if (vEl) vEl.textContent = `${el.value}%`;
  el.addEventListener('input', () => {
    draftCustom[key] = Number(el.value);
    if (vEl) vEl.textContent = `${el.value}%`;
    updateStudioPreview();
    if (document.querySelector('#studio-pane-paint')?.classList.contains('active')) renderPaintViewport();
    schedulePushCustomCat();
  });
};
bindParamSlider('#studio-face-spread', '#val-face-spread', 'faceSpread', 50);
bindParamSlider('#studio-sock-height', '#val-sock-height', 'sockHeight', 45);
bindParamSlider('#studio-pattern-intensity', '#val-pattern-intensity', 'patternIntensity', 88);
// Studio Fur Length continuous slider (0% short hair -> 20%..140% progressive long hair)
(() => {
  const fsEl = document.querySelector('#studio-fur-scale');
  const fsVal = document.querySelector('#val-fur-scale');
  if (!fsEl) return;
  const initScale = Number.isFinite(Number(draftCustom.furScale)) ? Number(draftCustom.furScale) : (draftCustom.longHair ? 1.0 : 0);
  const initPct = Math.round(initScale * 100);
  fsEl.value = String(initPct);
  if (fsVal) fsVal.textContent = initPct <= 5 ? '短毛 (0%)' : `长毛 (${initPct}%)`;
  fsEl.addEventListener('input', () => {
    const pct = Number(fsEl.value);
    const sc = Math.round(pct) / 100;
    draftCustom.furScale = sc;
    draftCustom.longHair = sc > 0.05;
    draftCustom.earTufts = sc > 0.05;
    if (fsVal) fsVal.textContent = pct <= 5 ? '短毛 (0%)' : `长毛 (${pct}%)`;
    const lhChk = document.querySelector('[data-studio-flag="longHair"]');
    if (lhChk) lhChk.checked = draftCustom.longHair;
    const etChk = document.querySelector('[data-studio-flag="earTufts"]');
    if (etChk) etChk.checked = draftCustom.earTufts;
    updateStudioPreview();
    schedulePushCustomCat();
  });
})();

// ==================== 2D Hand-Paint Studio Engine (MumuDesk Studio 1:1 parity) ====================
const PAINT_SIZE = 512;
const PAINT_SLOTS = ['head', 'body', 'tail', 'armL', 'armR'];
const paintLayers = {};
for (const s of PAINT_SLOTS) {
  const c = document.createElement('canvas'); c.width = c.height = PAINT_SIZE;
  paintLayers[s] = { canvas: c, ctx: c.getContext('2d', { willReadFrequently: true }), dirty: false };
}
const paintState = {
  slot: 'head', view: 'front', zoom: 1.55, panX: 0, panY: 0.02,
  tool: 'brush', stamp: 'beauty_mark', color: '#e85d75',
  size: 18, soft: 0.40, alpha: 0.92, mirror: true, showGuide: true, hideFur: false,
  drawing: false, lastUV: null, undoStack: [], redoStack: [], strokeBefore: null
};
const paintViewPresets = {
  head: { front: { uCenter: 0.25, flipX: false, zoom: 1.55, panY: 0.02 }, back: { uCenter: 0.75, flipX: false, zoom: 1.35, panY: 0 }, full: { uCenter: 0.25, flipX: false, zoom: 1.0, panY: 0 } },
  body: { front: { uCenter: 0.25, flipX: true, zoom: 1.45, panY: 0.04 }, back: { uCenter: 0.75, flipX: true, zoom: 1.45, panY: 0 }, full: { uCenter: 0.25, flipX: true, zoom: 1.0, panY: 0 } },
  tail: { front: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 }, back: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 }, full: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 } },
  armL: { front: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 }, back: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 }, full: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 } },
  armR: { front: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 }, back: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 }, full: { uCenter: 0.5, flipX: false, zoom: 1.0, panY: 0 } }
};
const wrap01 = x => ((x % 1) + 1) % 1;
const paintCanvasEl = document.querySelector('#studio-paint-canvas');
const paintCtx = paintCanvasEl ? paintCanvasEl.getContext('2d') : null;
let paintPersistTimer = null;

function getPaintPreset() {
  return (paintViewPresets[paintState.slot] || paintViewPresets.head)[paintState.view] || paintViewPresets.head.front;
}
function viewToRawUV(nx, ny) {
  const pr = getPaintPreset();
  const z = paintState.zoom;
  const vx = (nx - 0.5) / z + 0.5 - paintState.panX;
  const vy = (ny - 0.5) / z + 0.5 - paintState.panY;
  const fx = pr.flipX ? (1 - vx) : vx;
  const u = wrap01(fx - 0.5 + pr.uCenter);
  const v = Math.max(0, Math.min(1, 1 - vy));
  return { u, v };
}
function rawUVToView(u, v) {
  const pr = getPaintPreset();
  let du = wrap01(u - pr.uCenter + 0.5);
  if (pr.flipX) du = 1 - du;
  const vy = 1 - v;
  const z = paintState.zoom;
  return { x: ((du - 0.5 + paintState.panX) * z + 0.5), y: ((vy - 0.5 + paintState.panY) * z + 0.5) };
}
function syncPaintUndoButtons() {
  const u = document.querySelector('#btn-paint-undo'), r = document.querySelector('#btn-paint-redo');
  if (u) u.disabled = paintState.undoStack.length === 0;
  if (r) r.disabled = paintState.redoStack.length === 0;
}
function pushPaintLive(slot) {
  const layer = paintLayers[slot];
  if (studioCatApi?.setLivePaintCanvas) studioCatApi.setLivePaintCanvas(slot, layer.canvas);
  clearTimeout(paintPersistTimer);
  paintPersistTimer = setTimeout(() => {
    if (!draftCustom.paintLayers || typeof draftCustom.paintLayers !== 'object') {
      draftCustom.paintLayers = { head: '', body: '', tail: '', armL: '', armR: '' };
    }
    for (const s of PAINT_SLOTS) {
      if (paintLayers[s].dirty) {
        draftCustom.paintLayers[s] = paintLayers[s].canvas.toDataURL('image/png');
      }
    }
    api.updateStudioPaint?.(slot, draftCustom.paintLayers[slot] || '');
    pushCustomCatImmediate();
  }, 160);
}
function hydratePaintLayersFromDraft() {
  const pl = draftCustom.paintLayers || {};
  for (const s of PAINT_SLOTS) {
    const layer = paintLayers[s];
    layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE);
    layer.dirty = false;
    const url = pl[s];
    if (url && typeof url === 'string' && url.startsWith('data:image/')) {
      layer.dirty = true;
      const img = new Image();
      img.onload = () => {
        layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE);
        layer.ctx.drawImage(img, 0, 0, PAINT_SIZE, PAINT_SIZE);
        if (studioCatApi?.setLivePaintCanvas) studioCatApi.setLivePaintCanvas(s, layer.canvas);
        if (s === paintState.slot) renderPaintViewport();
      };
      img.src = url;
    } else if (studioCatApi?.setLivePaintCanvas) {
      studioCatApi.setLivePaintCanvas(s, null);
    }
  }
}
function paintDot(ctx, u, v, rPx, color, soft, alpha, isEraser) {
  for (const du of [-1, 0, 1]) {
    const cx = (u + du) * PAINT_SIZE, cy = (1 - v) * PAINT_SIZE;
    if (cx < -rPx * 2 || cx > PAINT_SIZE + rPx * 2) continue;
    ctx.save();
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.globalAlpha = alpha;
    if (soft <= 0.05) {
      ctx.fillStyle = isEraser ? '#000' : color;
      ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2); ctx.fill();
    } else {
      const innerR = rPx * (1 - Math.min(0.95, Math.max(0.05, soft)));
      const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, rPx);
      const rgb = isEraser ? '0,0,0' : `${parseInt(color.slice(1, 3), 16)},${parseInt(color.slice(3, 5), 16)},${parseInt(color.slice(5, 7), 16)}`;
      grad.addColorStop(0, `rgba(${rgb},1)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
function paintStampAt(ctx, u, v, rPx, color, alpha, stamp) {
  for (const du of [-1, 0, 1]) {
    const cx = (u + du) * PAINT_SIZE, cy = (1 - v) * PAINT_SIZE;
    if (cx < -rPx * 3 || cx > PAINT_SIZE + rPx * 3) continue;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    if (stamp === 'beauty_mark') {
      const g = ctx.createRadialGradient(0, 0, rPx * 0.25, 0, 0, rPx * 0.72);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rPx * 0.72, 0, Math.PI * 2); ctx.fill();
    } else if (stamp === 'heart') {
      const s = rPx * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.75);
      ctx.bezierCurveTo(-s * 1.15, s * 0.1, -s * 0.95, -s * 0.95, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.95, -s * 0.95, s * 1.15, s * 0.1, 0, s * 0.75);
      ctx.fill();
    } else if (stamp === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        const rad = i % 2 === 0 ? rPx : rPx * 0.28;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
    } else if (stamp === 'freckles') {
      for (const [ox, oy, sr] of [[-0.55, -0.25, 0.22], [0.15, 0.20, 0.26], [0.65, -0.15, 0.20]]) {
        ctx.beginPath(); ctx.arc(ox * rPx, oy * rPx, sr * rPx, 0, Math.PI * 2); ctx.fill();
      }
    } else if (stamp === 'cow_spot') {
      for (const [ox, oy, rx, ry, rot] of [[0, 0, 1.0, 0.72, 0.3], [0.55, -0.35, 0.65, 0.52, -0.4], [-0.48, 0.32, 0.62, 0.48, 0.6]]) {
        ctx.save(); ctx.translate(ox * rPx, oy * rPx); ctx.rotate(rot);
        ctx.beginPath(); ctx.ellipse(0, 0, rx * rPx, ry * rPx, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  }
}
function applyStrokeBetween(uv0, uv1) {
  const slot = paintState.slot;
  const targets = [slot];
  if (paintState.mirror && (slot === 'armL' || slot === 'armR')) targets.push(slot === 'armL' ? 'armR' : 'armL');
  const isEr = paintState.tool === 'eraser';
  let du = uv1.u - uv0.u;
  if (du > 0.5) du -= 1; else if (du < -0.5) du += 1;
  const dv = uv1.v - uv0.v;
  const distPx = Math.hypot(du * PAINT_SIZE, dv * PAINT_SIZE);
  const steps = Math.min(64, Math.max(1, Math.ceil(distPx / Math.max(2, paintState.size * 0.25))));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const u = wrap01(uv0.u + du * f), v = Math.max(0, Math.min(1, uv0.v + dv * f));
    for (const tSlot of targets) {
      const layer = paintLayers[tSlot];
      layer.dirty = true;
      paintDot(layer.ctx, u, v, paintState.size, paintState.color, paintState.soft, paintState.alpha, isEr);
      if (paintState.mirror && (tSlot === 'head' || tSlot === 'body')) {
        paintDot(layer.ctx, wrap01(0.5 - u), v, paintState.size, paintState.color, paintState.soft, paintState.alpha, isEr);
      }
    }
  }
  for (const tSlot of targets) pushPaintLive(tSlot);
  renderPaintViewport();
}
function drawPaintGuides(ctx, W, H) {
  if (!paintState.showGuide) return;
  ctx.save();
  ctx.lineWidth = 1.25;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tag = (x, y, text, bg = 'rgba(255,252,246,0.88)', fg = '#5c4d3e') => {
    const tw = ctx.measureText(text).width + 10;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 8, tw, 16, 8); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
  };
  if (paintState.slot === 'head') {
    const mid = rawUVToView(0.25, 0.5);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(130,110,90,0.45)';
    ctx.beginPath(); ctx.moveTo(mid.x * W, 0); ctx.lineTo(mid.x * W, H); ctx.stroke();
    ctx.setLineDash([]);
    tag(mid.x * W, 12, '正脸中线');
    // Left/Right eye ellipses, nose & muzzle pad
    for (const [eu, label] of [[0.195, '左眼'], [0.305, '右眼']]) {
      const p = rawUVToView(eu, 0.555);
      const rx = 0.042 * W * paintState.zoom, ry = 0.078 * H * paintState.zoom;
      ctx.strokeStyle = 'rgba(218, 126, 46, 0.78)';
      ctx.beginPath(); ctx.ellipse(p.x * W, p.y * H, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      tag(p.x * W, p.y * H, label, 'rgba(255,250,242,0.86)', '#b06420');
    }
    const nose = rawUVToView(0.25, 0.48);
    ctx.strokeStyle = 'rgba(218, 86, 120, 0.85)';
    ctx.beginPath(); ctx.ellipse(nose.x * W, nose.y * H, 4 * paintState.zoom, 6 * paintState.zoom, 0, 0, Math.PI * 2); ctx.stroke();
    const muz = rawUVToView(0.25, 0.42);
    ctx.strokeStyle = 'rgba(90, 75, 60, 0.45)';
    ctx.beginPath(); ctx.ellipse(muz.x * W, muz.y * H, 0.048 * W * paintState.zoom, 0.048 * H * paintState.zoom, 0, 0, Math.PI * 2); ctx.stroke();
    for (const [eru, label] of [[0.145, '左耳根'], [0.355, '右耳根']]) {
      const ep = rawUVToView(eru, 0.78);
      ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(72, 118, 168, 0.65)';
      ctx.beginPath(); ctx.ellipse(ep.x * W, ep.y * H, 18, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); tag(ep.x * W, ep.y * H, label, 'rgba(244,249,255,0.88)', '#3c6694');
    }
  } else if (paintState.slot === 'body') {
    const mid = rawUVToView(0.25, 0.44);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(130,110,90,0.45)';
    ctx.beginPath(); ctx.moveTo(mid.x * W, 0); ctx.lineTo(mid.x * W, H); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(218, 126, 46, 0.65)';
    ctx.beginPath(); ctx.ellipse(mid.x * W, mid.y * H, 0.14 * W * paintState.zoom, 0.24 * H * paintState.zoom, 0, 0, Math.PI * 2); ctx.stroke();
    tag(mid.x * W, mid.y * H, '胸兜 / 肚皮区');
  } else if (paintState.slot === 'tail') {
    tag(W * 0.5, 16, '▲ 尾尖（上方）');
    tag(W * 0.5, H - 16, '▼ 尾根（下方）');
  } else {
    tag(W * 0.5, 16, '▲ 手腕 / 袜口（上方）');
    tag(W * 0.5, H - 16, '▼ 肩膀（下方）');
  }
  ctx.restore();
}
function renderPaintViewport() {
  if (!paintCtx || !paintCanvasEl) return;
  const W = paintCanvasEl.width, H = paintCanvasEl.height;
  paintCtx.clearRect(0, 0, W, H);
  const pr = getPaintPreset(), z = paintState.zoom;
  const baseCanvas = studioCatApi?.getBaseTextureCanvas?.(paintState.slot);
  const userCanvas = paintLayers[paintState.slot].canvas;
  const drawTiled = src => {
    if (!src) return;
    paintCtx.save();
    paintCtx.translate(W * (0.5 + paintState.panX * z), H * (0.5 + paintState.panY * z));
    paintCtx.scale(pr.flipX ? -z : z, z);
    const shiftX = (0.5 - pr.uCenter) * W;
    for (const du of [-1, 0, 1]) {
      paintCtx.drawImage(src, -W * 0.5 + shiftX + du * W, -H * 0.5, W, H);
    }
    paintCtx.restore();
  };
  if (baseCanvas) drawTiled(baseCanvas);
  else { paintCtx.fillStyle = draftCustom.fur || '#ebb064'; paintCtx.fillRect(0, 0, W, H); }
  drawTiled(userCanvas);
  drawPaintGuides(paintCtx, W, H);
  const zl = document.querySelector('#paint-zoom-label');
  if (zl) zl.textContent = `${Math.round(z * 100)}%`;
}
if (paintCanvasEl) {
  const getNormPos = e => {
    const rect = paintCanvasEl.getBoundingClientRect();
    return { nx: (e.clientX - rect.left) / rect.width, ny: (e.clientY - rect.top) / rect.height };
  };
  paintCanvasEl.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    paintCanvasEl.setPointerCapture(e.pointerId);
    const { nx, ny } = getNormPos(e);
    const uv = viewToRawUV(nx, ny);
    if (paintState.tool === 'eyedropper') {
      const px = Math.max(0, Math.min(paintCanvasEl.width - 1, Math.floor(nx * paintCanvasEl.width)));
      const py = Math.max(0, Math.min(paintCanvasEl.height - 1, Math.floor(ny * paintCanvasEl.height)));
      const d = paintCtx.getImageData(px, py, 1, 1).data;
      const hex = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('');
      paintState.color = hex;
      const ci = document.querySelector('#paint-color-input'); if (ci) ci.value = hex;
      paintState.tool = 'brush';
      for (const b of document.querySelectorAll('[data-ptool]')) b.classList.toggle('active', b.dataset.ptool === 'brush');
      return;
    }
    const snapBefore = paintLayers[paintState.slot].ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE);
    paintState.strokeBefore = { slot: paintState.slot, data: snapBefore };
    if (paintState.tool === 'stamp') {
      const layer = paintLayers[paintState.slot];
      layer.dirty = true;
      paintStampAt(layer.ctx, uv.u, uv.v, paintState.size * 1.15, paintState.color, paintState.alpha, paintState.stamp);
      if (paintState.mirror && (paintState.slot === 'head' || paintState.slot === 'body')) {
        paintStampAt(layer.ctx, wrap01(0.5 - uv.u), uv.v, paintState.size * 1.15, paintState.color, paintState.alpha, paintState.stamp);
      }
      paintState.undoStack.push({ slot: paintState.slot, before: snapBefore, after: layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) });
      if (paintState.undoStack.length > 30) paintState.undoStack.shift();
      paintState.redoStack.length = 0; syncPaintUndoButtons();
      pushPaintLive(paintState.slot); renderPaintViewport();
      return;
    }
    paintState.drawing = true; paintState.lastUV = uv;
    applyStrokeBetween(uv, uv);
  });
  paintCanvasEl.addEventListener('pointermove', e => {
    if (!paintState.drawing) return;
    const { nx, ny } = getNormPos(e);
    const uv = viewToRawUV(nx, ny);
    applyStrokeBetween(paintState.lastUV || uv, uv);
    paintState.lastUV = uv;
  });
  const finishStroke = () => {
    if (!paintState.drawing) return;
    paintState.drawing = false; paintState.lastUV = null;
    if (paintState.strokeBefore) {
      const { slot, data } = paintState.strokeBefore;
      paintState.undoStack.push({ slot, before: data, after: paintLayers[slot].ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) });
      if (paintState.undoStack.length > 30) paintState.undoStack.shift();
      paintState.redoStack.length = 0; paintState.strokeBefore = null;
      syncPaintUndoButtons();
    }
  };
  paintCanvasEl.addEventListener('pointerup', finishStroke);
  paintCanvasEl.addEventListener('pointercancel', finishStroke);
  paintCanvasEl.addEventListener('wheel', e => {
    e.preventDefault();
    paintState.zoom = Math.max(1.0, Math.min(4.0, paintState.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    renderPaintViewport();
  }, { passive: false });
}
for (const b of document.querySelectorAll('#paint-part-tabs [data-slot]')) {
  b.addEventListener('click', () => {
    paintState.slot = b.dataset.slot;
    for (const x of document.querySelectorAll('#paint-part-tabs [data-slot]')) x.classList.toggle('active', x === b);
    const pr = getPaintPreset();
    paintState.zoom = pr.zoom; paintState.panX = 0; paintState.panY = pr.panY;
    const vp = document.querySelector('#paint-view-pills');
    if (vp) {
      vp.hidden = !(paintState.slot === 'head' || paintState.slot === 'body');
      const frontBtn = vp.querySelector('[data-pview="front"]');
      const backBtn = vp.querySelector('[data-pview="back"]');
      if (frontBtn) frontBtn.textContent = paintState.slot === 'body' ? '胸肚居中' : '正脸居中';
      if (backBtn) backBtn.textContent = paintState.slot === 'body' ? '背部居中' : '后脑居中';
    }
    renderPaintViewport();
  });
}
for (const b of document.querySelectorAll('#paint-view-pills [data-pview]')) {
  b.addEventListener('click', () => {
    paintState.view = b.dataset.pview;
    for (const x of document.querySelectorAll('#paint-view-pills [data-pview]')) x.classList.toggle('active', x === b);
    const pr = getPaintPreset();
    paintState.zoom = pr.zoom; paintState.panX = 0; paintState.panY = pr.panY;
    renderPaintViewport();
  });
}
document.querySelector('#btn-paint-zoom-in')?.addEventListener('click', () => { paintState.zoom = Math.min(4.0, paintState.zoom + 0.25); renderPaintViewport(); });
document.querySelector('#btn-paint-zoom-out')?.addEventListener('click', () => { paintState.zoom = Math.max(1.0, paintState.zoom - 0.25); renderPaintViewport(); });
document.querySelector('#btn-paint-zoom-reset')?.addEventListener('click', () => { const pr = getPaintPreset(); paintState.zoom = pr.zoom; paintState.panX = 0; paintState.panY = pr.panY; renderPaintViewport(); });
document.querySelector('#btn-paint-guide')?.addEventListener('click', e => {
  paintState.showGuide = !paintState.showGuide;
  e.currentTarget.classList.toggle('active', paintState.showGuide);
  e.currentTarget.textContent = paintState.showGuide ? '隐藏参考线' : '显示参考线';
  renderPaintViewport();
});
for (const b of document.querySelectorAll('#paint-tool-row [data-ptool]')) {
  b.addEventListener('click', () => {
    paintState.tool = b.dataset.ptool;
    for (const x of document.querySelectorAll('#paint-tool-row [data-ptool]')) x.classList.toggle('active', x === b);
    const sr = document.querySelector('#paint-stamp-row');
    if (sr) sr.hidden = paintState.tool !== 'stamp';
  });
}
for (const b of document.querySelectorAll('#paint-stamp-row [data-stamp]')) {
  b.addEventListener('click', () => {
    paintState.stamp = b.dataset.stamp;
    for (const x of document.querySelectorAll('#paint-stamp-row [data-stamp]')) x.classList.toggle('active', x === b);
  });
}
document.querySelector('#paint-color-input')?.addEventListener('input', e => { paintState.color = e.target.value; });
for (const sw of document.querySelectorAll('#paint-swatches .pswatch')) {
  sw.addEventListener('click', () => {
    paintState.color = sw.dataset.color;
    const ci = document.querySelector('#paint-color-input'); if (ci) ci.value = paintState.color;
    for (const x of document.querySelectorAll('#paint-swatches .pswatch')) x.classList.toggle('active', x === sw);
  });
}
document.querySelector('#paint-size')?.addEventListener('input', e => { paintState.size = Number(e.target.value); const v = document.querySelector('#paint-size-val'); if (v) v.textContent = e.target.value; });
document.querySelector('#paint-soft')?.addEventListener('input', e => { paintState.soft = Number(e.target.value) / 100; const v = document.querySelector('#paint-soft-val'); if (v) v.textContent = `${e.target.value}%`; });
document.querySelector('#paint-alpha')?.addEventListener('input', e => { paintState.alpha = Number(e.target.value) / 100; const v = document.querySelector('#paint-alpha-val'); if (v) v.textContent = `${e.target.value}%`; });
document.querySelector('#btn-paint-mirror')?.addEventListener('click', e => { paintState.mirror = !paintState.mirror; e.currentTarget.classList.toggle('active', paintState.mirror); });
document.querySelector('#btn-paint-hidefur')?.addEventListener('click', e => {
  paintState.hideFur = !paintState.hideFur;
  e.currentTarget.classList.toggle('active', paintState.hideFur);
  studioCatApi?.setStudioFurHidden?.(paintState.hideFur);
  api.setStudioPreviewHideFur?.(paintState.hideFur);
});
document.querySelector('#btn-open-studio-win')?.addEventListener('click', () => {
  api.openStudioPreview?.(buildStudioPreviewPayload());
});
document.querySelector('#btn-paint-undo')?.addEventListener('click', () => {
  const rec = paintState.undoStack.pop(); if (!rec) return;
  paintLayers[rec.slot].ctx.putImageData(rec.before, 0, 0);
  paintLayers[rec.slot].dirty = true;
  paintState.redoStack.push(rec); syncPaintUndoButtons();
  pushPaintLive(rec.slot); renderPaintViewport();
});
document.querySelector('#btn-paint-redo')?.addEventListener('click', () => {
  const rec = paintState.redoStack.pop(); if (!rec) return;
  paintLayers[rec.slot].ctx.putImageData(rec.after, 0, 0);
  paintLayers[rec.slot].dirty = true;
  paintState.undoStack.push(rec); syncPaintUndoButtons();
  pushPaintLive(rec.slot); renderPaintViewport();
});
document.querySelector('#btn-paint-clear')?.addEventListener('click', () => {
  const s = paintState.slot, layer = paintLayers[s];
  const before = layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE);
  layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE);
  layer.dirty = false;
  if (draftCustom.paintLayers) draftCustom.paintLayers[s] = '';
  paintState.undoStack.push({ slot: s, before, after: layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) });
  if (paintState.undoStack.length > 30) paintState.undoStack.shift();
  paintState.redoStack.length = 0; syncPaintUndoButtons();
  if (studioCatApi?.setLivePaintCanvas) studioCatApi.setLivePaintCanvas(s, null);
  pushCustomCatImmediate(); renderPaintViewport();
});
document.querySelector('#btn-paint-export')?.addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = paintLayers[paintState.slot].canvas.toDataURL('image/png');
  a.download = `${draftCustom.name || 'maotao'}_${paintState.slot}.png`;
  a.click();
});
const loadPngToCurrentSlot = file => {
  if (!file || file.size > 1536 * 1024) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const s = paintState.slot, layer = paintLayers[s];
      const before = layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE);
      layer.ctx.clearRect(0, 0, PAINT_SIZE, PAINT_SIZE);
      layer.ctx.drawImage(img, 0, 0, PAINT_SIZE, PAINT_SIZE);
      layer.dirty = true;
      paintState.undoStack.push({ slot: s, before, after: layer.ctx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE) });
      if (paintState.undoStack.length > 30) paintState.undoStack.shift();
      paintState.redoStack.length = 0; syncPaintUndoButtons();
      pushPaintLive(s); renderPaintViewport();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
};
document.querySelector('#paint-upload-input')?.addEventListener('change', e => { loadPngToCurrentSlot(e.target.files?.[0]); e.target.value = ''; });
const paintWrap = document.querySelector('#paint-canvas-wrap');
if (paintWrap) {
  paintWrap.addEventListener('dragover', e => { e.preventDefault(); paintWrap.classList.add('drag-over'); });
  paintWrap.addEventListener('dragleave', () => paintWrap.classList.remove('drag-over'));
  paintWrap.addEventListener('drop', e => { e.preventDefault(); paintWrap.classList.remove('drag-over'); loadPngToCurrentSlot(e.dataTransfer?.files?.[0]); });
}

function ensureStudioPreview() {
  if (studioCatApi || !studioPreviewEl || typeof window.createCat !== 'function') return studioCatApi;
  studioPreviewEl.innerHTML = '';
  const p = current?.prefs || {};
  studioCatApi = window.createCat(studioPreviewEl, {
    previewOnly: true,
    previewPaused: !document.querySelector('[data-panel="studio"]')?.classList.contains('active'),
    coat: 'custom',
    customCat: { ...draftCustom },
    eyeColor: 'auto',
    eyeHighlight: p.eyeHighlight || 'sparkle',
    eyeStyle: p.eyeStyle || 'auto',
    furLength: p.furLength || 'auto',
    pawGloves: p.pawGloves || 'auto',
    showWhiskers: p.showWhiskers !== false,
    accessory: p.accessory || 'none',
    accessoryColor: p.accessoryColor || 'auto',
    neckAccessory: p.neckAccessory || 'none',
    neckColor: p.neckColor || 'auto',
    showKeyboard: false,
    showMouse: false,
    showMug: false
  });
  hydratePaintLayersFromDraft();
  return studioCatApi;
}

document.addEventListener('visibilitychange', () => {
  if (!studioCatApi) return;
  const studioOpen = document.querySelector('[data-panel="studio"]')?.classList.contains('active');
  studioCatApi.setPreviewPaused?.(document.hidden || !studioOpen);
});

function buildStudioPreviewPayload() {
  const p = current?.prefs || {};
  return {
    customCat: { ...draftCustom },
    eyeHighlight: p.eyeHighlight || 'sparkle',
    eyeStyle: p.eyeStyle || 'auto',
    furLength: p.furLength || 'auto',
    pawGloves: p.pawGloves || 'auto',
    showWhiskers: p.showWhiskers !== false,
    accessory: p.accessory || 'none',
    accessoryColor: p.accessoryColor || 'auto',
    neckAccessory: p.neckAccessory || 'none',
    neckColor: p.neckColor || 'auto'
  };
}

function updateStudioPreview() {
  if (!studioPreviewEl) return;
  const payload = buildStudioPreviewPayload();
  api.updateStudioPreview?.(payload);
  const p = current?.prefs || {};
  if (studioCatApi) {
    studioCatApi.setOptions?.({
      coat: 'custom',
      customCat: { ...draftCustom },
      eyeColor: 'auto',
      eyeHighlight: p.eyeHighlight || 'sparkle',
      eyeStyle: p.eyeStyle || 'auto',
      furLength: p.furLength || 'auto',
      pawGloves: p.pawGloves || 'auto',
      showWhiskers: p.showWhiskers !== false,
      accessory: p.accessory || 'none',
      accessoryColor: p.accessoryColor || 'auto',
      neckAccessory: p.neckAccessory || 'none',
      neckColor: p.neckColor || 'auto'
    });
    return;
  }
  if (document.querySelector('[data-panel="studio"]')?.classList.contains('active') && typeof window.createCat === 'function') {
    if (ensureStudioPreview()) return;
  }
  studioPreviewEl.innerHTML = catPreviewSvg('custom', 'studio', null, null, draftCustom, 'auto', p.eyeHighlight || 'sparkle');
}

function syncStudioControls() {
  if (studioNameInput && document.activeElement !== studioNameInput) {
    studioNameInput.value = draftCustom.name || '我的小猫';
  }
  for (const inp of studioColorGrid.querySelectorAll('input[data-studio-color]')) {
    const key = inp.dataset.studioColor;
    if (draftCustom[key]) inp.value = draftCustom[key];
  }
  for (const chk of studioPatternList.querySelectorAll('input[data-studio-flag]')) {
    chk.checked = Boolean(draftCustom[chk.dataset.studioFlag]);
  }
  const fsEl = document.querySelector('#studio-fur-scale'), fsVal = document.querySelector('#val-fur-scale');
  if (fsEl) {
    const sc = Number.isFinite(Number(draftCustom.furScale)) ? Number(draftCustom.furScale) : (draftCustom.longHair ? 1.0 : 0);
    const pct = Math.round(sc * 100);
    fsEl.value = String(pct);
    if (fsVal) fsVal.textContent = pct <= 5 ? '短毛 (0%)' : `长毛 (${pct}%)`;
  }
  const fpEl = document.querySelector('#studio-face-pattern'); if (fpEl) fpEl.value = draftCustom.facePattern || 'auto';
  const bpEl = document.querySelector('#studio-body-pattern'); if (bpEl) bpEl.value = draftCustom.bodyPattern || 'auto';
  const tpEl = document.querySelector('#studio-tail-pattern'); if (tpEl) tpEl.value = draftCustom.tailPattern || 'auto';
  const fspEl = document.querySelector('#studio-face-spread'), fspV = document.querySelector('#val-face-spread');
  if (fspEl) { fspEl.value = String(draftCustom.faceSpread ?? 50); if (fspV) fspV.textContent = `${fspEl.value}%`; }
  const shEl = document.querySelector('#studio-sock-height'), shV = document.querySelector('#val-sock-height');
  if (shEl) { shEl.value = String(draftCustom.sockHeight ?? 45); if (shV) shV.textContent = `${shEl.value}%`; }
  const piEl = document.querySelector('#studio-pattern-intensity'), piV = document.querySelector('#val-pattern-intensity');
  if (piEl) { piEl.value = String(draftCustom.patternIntensity ?? 88); if (piV) piV.textContent = `${piEl.value}%`; }
  for (const sl of studioMorphSliders.querySelectorAll('input[data-studio-morph]')) {
    const k = sl.dataset.studioMorph;
    const def = STUDIO_MORPHS.find(m => m.key === k);
    const val = draftCustom[k] ?? 1;
    sl.value = String(val);
    const lbl = studioMorphSliders.querySelector(`[data-morph-val="${k}"]`);
    if (lbl && def) lbl.textContent = def.fmt(Number(val));
  }
  updateStudioPreview();
}

function pushCustomCatImmediate() {
  clearTimeout(studioSyncTimer);
  api.menuCommand({ type: 'set', key: 'customCat', value: { ...draftCustom } });
}
function schedulePushCustomCat() {
  clearTimeout(studioSyncTimer);
  studioSyncTimer = setTimeout(() => {
    api.menuCommand({ type: 'set', key: 'customCat', value: { ...draftCustom } });
  }, 60);
}

studioNameInput?.addEventListener('input', () => {
  draftCustom.name = studioNameInput.value.slice(0, 20);
  schedulePushCustomCat();
});

document.querySelector('#btn-apply-template')?.addEventListener('click', () => {
  const id = studioTemplateSelect.value;
  const tpl = PRESET_TEMPLATES[id] || PRESET_TEMPLATES.orange;
  draftCustom = { ...DEFAULT_CUSTOM_TEMPLATE, ...tpl, name: `${COATS.find(c => c.id === id)?.name || '定制'}·改` };
  syncStudioControls();
  pushCustomCatImmediate();
  showToast(studioToast, `已载入「${COATS.find(c => c.id === id)?.name || ''}」作为起点`, true, 's');
});

document.querySelector('#btn-use-custom')?.addEventListener('click', () => {
  pushCustomCatImmediate();
  api.menuCommand({ type: 'set', key: 'coat', value: 'custom' });
  showToast(studioToast, '已让这只定制小猫登场！', true, 's');
});

document.querySelector('#btn-random-custom')?.addEventListener('click', () => {
  const furs = ['#ebb064', '#cfd5dc', '#faf7ef', '#8d98a6', '#9d7452', '#ebe4e8', '#1c1b1d'];
  const pats = ['#c97b34', '#4f5660', '#262426', '#49332d', '#7d8692', '#6e4c36'];
  const eyes = ['#87c948', '#45a3e5', '#e8b838', '#9a7ee0', '#e688a8'];
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  draftCustom = {
    ...DEFAULT_CUSTOM_TEMPLATE,
    name: '随机灵感猫',
    fur: pick(furs),
    patternColor: pick(pats),
    calicoColor: pick(pats),
    eyeLeft: pick(eyes),
    eyeRight: Math.random() < 0.25 ? pick(eyes) : undefined,
    tabby: Math.random() < 0.45,
    spots: Math.random() < 0.25,
    vanCap: Math.random() < 0.2,
    tuxedo: Math.random() < 0.25,
    calicoPatches: Math.random() < 0.25,
    points: Math.random() < 0.2,
    shaded: Math.random() < 0.25,
    longHair: Math.random() < 0.4,
    earTufts: Math.random() < 0.35
  };
  if (!draftCustom.eyeRight) draftCustom.eyeRight = draftCustom.eyeLeft;
  syncStudioControls();
  pushCustomCatImmediate();
});

document.querySelector('#btn-reset-morph')?.addEventListener('click', () => {
  for (const m of STUDIO_MORPHS) draftCustom[m.key] = DEFAULT_CUSTOM_TEMPLATE[m.key];
  syncStudioControls();
  pushCustomCatImmediate();
});

// Photo color picker & automatic 4-color extractor
const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
for (const b of document.querySelectorAll('[data-pick-target]')) {
  b.addEventListener('click', () => {
    activePhotoTarget = b.dataset.pickTarget;
    for (const o of document.querySelectorAll('[data-pick-target]')) o.classList.toggle('active', o === b);
  });
}

studioPhotoInput?.addEventListener('change', () => {
  const file = studioPhotoInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      loadedPhotoImg = img;
      const ctx = studioPhotoCanvas.getContext('2d');
      ctx.clearRect(0, 0, studioPhotoCanvas.width, studioPhotoCanvas.height);
      const scale = Math.min(studioPhotoCanvas.width / img.width, studioPhotoCanvas.height / img.height);
      const dw = img.width * scale, dh = img.height * scale;
      ctx.drawImage(img, (studioPhotoCanvas.width - dw) / 2, (studioPhotoCanvas.height - dh) / 2, dw, dh);
      if (btnAutoPalette) btnAutoPalette.disabled = false;
      if (studioPhotoHint) studioPhotoHint.textContent = '点击图片取色，或直接点「✨ 自动取色」';
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

studioPhotoCanvas?.addEventListener('click', ev => {
  if (!loadedPhotoImg) return;
  const rect = studioPhotoCanvas.getBoundingClientRect();
  const x = Math.max(0, Math.min(studioPhotoCanvas.width - 1, Math.floor((ev.clientX - rect.left) * studioPhotoCanvas.width / rect.width)));
  const y = Math.max(0, Math.min(studioPhotoCanvas.height - 1, Math.floor((ev.clientY - rect.top) * studioPhotoCanvas.height / rect.height)));
  const ctx = studioPhotoCanvas.getContext('2d');
  const [r, g, b, a] = ctx.getImageData(x, y, 1, 1).data;
  if (a < 10) return;
  const hex = rgbToHex(r, g, b);
  draftCustom[activePhotoTarget] = hex;
  if (activePhotoTarget === 'eyeLeft') draftCustom.eyeRight = hex;
  syncStudioControls();
  pushCustomCatImmediate();
  if (studioPhotoHint) studioPhotoHint.textContent = `已取色 ${hex}`;
});

btnAutoPalette?.addEventListener('click', () => {
  if (!loadedPhotoImg) return;
  const ctx = studioPhotoCanvas.getContext('2d');
  const { data } = ctx.getImageData(0, 0, studioPhotoCanvas.width, studioPhotoCanvas.height);
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    const qr = Math.round(data[i] / 24) * 24;
    const qg = Math.round(data[i + 1] / 24) * 24;
    const qb = Math.round(data[i + 2] / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const entry = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
    entry.count++; entry.r += data[i]; entry.g += data[i + 1]; entry.b += data[i + 2];
    buckets.set(key, entry);
  }
  const top = [...buckets.values()].sort((a, b) => b.count - a.count).slice(0, 8)
    .map(b => ({ r: b.r / b.count, g: b.g / b.count, b: b.b / b.count, l: (0.299 * b.r + 0.587 * b.g + 0.114 * b.b) / b.count }));
  if (top.length >= 2) {
    const byLum = [...top].sort((a, b) => b.l - a.l);
    const lightest = byLum[0];
    const darkest = byLum[byLum.length - 1];
    const mid = byLum[Math.floor(byLum.length / 2)];
    draftCustom.fur = rgbToHex(mid.r, mid.g, mid.b);
    draftCustom.patternColor = rgbToHex(darkest.r, darkest.g, darkest.b);
    draftCustom.chestColor = rgbToHex(lightest.r, lightest.g, lightest.b);
    syncStudioControls();
    pushCustomCatImmediate();
    showToast(studioToast, '已智能提取照片主毛色与花纹色！', true, 's');
  }
});

// Export / Import JSON config
document.querySelector('#btn-export-custom')?.addEventListener('click', async () => {
  const payload = JSON.stringify({ format: 'maotao-custom-cat', version: 1, customCat: draftCustom }, null, 2);
  if (api.exportCustomCat) {
    const res = await api.exportCustomCat(payload);
    if (res?.ok) showToast(studioToast, '已导出小猫配置文件！', true, 's');
  } else {
    const blob = new Blob([payload], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${draftCustom.name || 'maotao-custom-cat'}.json`;
    a.click();
    showToast(studioToast, '已下载小猫配置文件', true, 's');
  }
});

function applyImportedJson(raw) {
  try {
    const parsed = JSON.parse(raw);
    const cfg = parsed?.customCat || parsed;
    if (!cfg || typeof cfg !== 'object' || !cfg.fur) throw new Error('bad format');
    draftCustom = { ...DEFAULT_CUSTOM_TEMPLATE, ...cfg };
    syncStudioControls();
    pushCustomCatImmediate();
    api.menuCommand({ type: 'set', key: 'coat', value: 'custom' });
    showToast(studioToast, `已导入「${draftCustom.name}」！`, true, 's');
  } catch {
    showToast(studioToast, 'JSON 格式无效，请确认是小猫配置文件');
  }
}

document.querySelector('#btn-import-custom')?.addEventListener('click', async () => {
  if (api.importCustomCat) {
    const res = await api.importCustomCat();
    if (res?.ok && res.raw) applyImportedJson(res.raw);
  } else {
    importFallbackInput?.click();
  }
});
importFallbackInput?.addEventListener('change', () => {
  const file = importFallbackInput.files?.[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => applyImportedJson(String(r.result || ''));
  r.readAsText(file);
});

document.querySelector('#btn-snapshot')?.addEventListener('click', async () => {
  const res = await api.captureSnapshot?.();
  if (res?.ok) showToast(wardrobeToast, '已保存桌面快照 PNG！', true, 'w');
});

function renderWardrobe(state) {
  const { prefs, wardrobe } = state;
  const fish = wardrobe?.fish ?? 0;
  const unlocked = new Set(wardrobe?.unlocked || []);
  const keyProg = wardrobe?.keyProgress ?? 0;
  if (fishBalanceNum) fishBalanceNum.textContent = String(fish);
  if (dockFishBadge) dockFishBadge.textContent = `🐟 ${fish}`;
  if (fishProgressHint) fishProgressHint.textContent = `再敲 ${120 - keyProg} 键 +1 🐟`;

  if (deskExtrasEl) {
    deskExtrasEl.style.display = activeWardrobeTab === 'desk' ? 'flex' : 'none';
    if (activeWardrobeTab === 'desk' && deskCustomColorsEl) {
      const kc = prefs.keyboardCustom || { case: '#1c1d1a', plain: '#fbfbf3', mod: '#e3dfce', accent: '#f2b25c', mug: '#9ac3e0' };
      const fields = [['case', '壳体'], ['plain', '主键'], ['mod', '功能'], ['accent', '高亮'], ['mug', '咖啡杯']];
      deskCustomColorsEl.innerHTML = '';
      for (const [k, label] of fields) {
        const chip = document.createElement('label');
        chip.className = 'desk-custom-chip';
        chip.textContent = label;
        const inp = document.createElement('input');
        inp.type = 'color';
        inp.value = kc[k] || '#ffffff';
        inp.addEventListener('input', () => {
          const nextKc = { ...(current?.prefs?.keyboardCustom || kc), [k]: inp.value };
          api.menuCommand({ type: 'set', key: 'keyboardCustom', value: nextKc });
          if (current?.prefs?.keyboardStyle !== 'custom') api.menuCommand({ type: 'set', key: 'keyboardStyle', value: 'custom' });
        });
        chip.prepend(inp);
        deskCustomColorsEl.appendChild(chip);
      }
    }
  }

  const items = WARDROBE_CATALOG[activeWardrobeTab] || WARDROBE_CATALOG.head;
  const activeId = activeWardrobeTab === 'head' ? (prefs.accessory || 'none')
    : activeWardrobeTab === 'neck' ? (prefs.neckAccessory || 'none')
    : (prefs.keyboardStyle || 'cream');
  const activeColId = activeWardrobeTab === 'head' ? (prefs.accessoryColor || 'auto')
    : activeWardrobeTab === 'neck' ? (prefs.neckColor || 'auto')
    : 'auto';
  const activeColorHex = ACC_COLORS.find(c => c.id === activeColId)?.hex || null;

  const trial = state.wardrobeTrial && typeof state.wardrobeTrial.itemKey === 'string' ? state.wardrobeTrial : null;
  let trialCatalogItem = null;
  if (trial) {
    const [tSlot, tId] = trial.itemKey.split(':');
    trialCatalogItem = (WARDROBE_CATALOG[tSlot] || []).find(it => it.id === tId) || null;
  }
  if (wardrobeTrialBar) {
    if (trial && trialCatalogItem) {
      wardrobeTrialBar.hidden = false;
      if (trialItemLabel) trialItemLabel.textContent = trialCatalogItem.label;
      if (trialItemPrice) trialItemPrice.textContent = `🐟 ${trialCatalogItem.price}`;
    } else {
      wardrobeTrialBar.hidden = true;
    }
  }

  wardrobeGrid.innerHTML = '';
  for (const item of items) {
    const itemKey = `${activeWardrobeTab}:${item.id}`;
    const isUnlocked = item.price === 0 || unlocked.has(itemKey) || item.id === activeId;
    const isActive = item.id === activeId;
    const isTrying = Boolean(!isUnlocked && trial?.itemKey === itemKey);
    const cardColId = isTrying ? (trial.colorId || 'auto') : activeColId;
    const cardColHex = ACC_COLORS.find(c => c.id === cardColId)?.hex || null;
    const previewItem = item.id === 'custom' && activeWardrobeTab === 'desk'
      ? { ...item, palette: [prefs.keyboardCustom?.case || '#1c1d1a', prefs.keyboardCustom?.plain || '#fbfbf3', prefs.keyboardCustom?.mod || '#e3dfce', prefs.keyboardCustom?.accent || '#f2b25c'] }
      : item;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'w-card' + (isActive ? ' active' : isTrying ? ' trying' : !isUnlocked ? ' locked' : '');
    card.dataset.itemKey = itemKey;

    if (item.badge) {
      const badge = document.createElement('span');
      badge.className = 'w-badge';
      badge.textContent = item.badge;
      card.appendChild(badge);
    }

    const thumb = document.createElement('div');
    thumb.className = 'w-thumb';
    thumb.innerHTML = catPreviewSvg(prefs.coat || 'silvertabby', activeWardrobeTab, previewItem, (isActive || isTrying) ? cardColHex : null, prefs.customCat, prefs.furLength || 'auto', prefs.eyeHighlight || 'sparkle');
    card.appendChild(thumb);

    const name = document.createElement('div');
    name.className = 'w-name';
    name.textContent = item.label;
    card.appendChild(name);

    const meta = document.createElement('div');
    meta.className = 'w-meta';
    if (isTrying) meta.innerHTML = `<span>试戴中 · </span>${MINI_FISH_SVG}<span>${item.price}</span>`;
    else if (isActive) meta.textContent = activeWardrobeTab === 'desk' ? '使用中' : '戴着';
    else if (isUnlocked) meta.textContent = item.id === 'none' ? '未佩戴' : '已拥有';
    else meta.innerHTML = `${MINI_FISH_SVG}<span>${item.price}</span>`;
    card.appendChild(meta);

    if ((isActive || isTrying) && item.tintable && item.id !== 'none') {
      const swatches = document.createElement('div');
      swatches.className = 'w-swatches';
      const prefKey = activeWardrobeTab === 'head' ? 'accessoryColor' : 'neckColor';
      for (const col of ACC_COLORS.slice(0, 5)) {
        const dot = document.createElement('span');
        dot.className = 'w-swatch' + (col.id === cardColId ? ' active' : '');
        dot.title = col.title;
        dot.style.background = col.bg;
        dot.addEventListener('click', ev => {
          ev.stopPropagation();
          if (isTrying) {
            api.menuCommand({ type: 'wardrobePreview', value: { itemKey, colorId: col.id } });
          } else {
            api.menuCommand({ type: 'set', key: prefKey, value: col.id });
          }
        });
        swatches.appendChild(dot);
      }
      card.appendChild(swatches);
    }

    card.addEventListener('click', () => {
      if (isUnlocked) {
        if (trial) api.menuCommand({ type: 'wardrobePreview', value: null });
        api.menuCommand({ type: 'wardrobeSelect', value: itemKey });
        return;
      }
      if (isTrying) {
        api.menuCommand({ type: 'wardrobePreview', value: null });
        return;
      }
      api.menuCommand({ type: 'wardrobePreview', value: { itemKey } });
      showToast(wardrobeToast, `正在试戴「${item.label}」，满意后点「确认购买」即可~`, true);
    });
    wardrobeGrid.appendChild(card);
  }
}

btnTrialCancel?.addEventListener('click', () => {
  api.menuCommand({ type: 'wardrobePreview', value: null });
});
btnTrialConfirm?.addEventListener('click', () => {
  const trial = current?.wardrobeTrial;
  if (!trial?.itemKey || !current) return;
  const [slot, id] = trial.itemKey.split(':');
  const item = (WARDROBE_CATALOG[slot] || []).find(it => it.id === id);
  const fish = current.wardrobe?.fish ?? 0;
  if (!item) return;
  if (fish < item.price) {
    wardrobeTrialBar?.classList.remove('shake');
    void wardrobeTrialBar?.offsetWidth;
    wardrobeTrialBar?.classList.add('shake');
    showToast(wardrobeToast, `还差 ${item.price - fish} 条小鱼干，多敲键盘或摸摸头吧~`);
    return;
  }
  showToast(wardrobeToast, `解锁并穿戴「${item.label}」！`, true);
  api.menuCommand({ type: 'wardrobeSelect', value: trial.itemKey, colorId: trial.colorId || 'auto' });
});

function render(state) {
  if (!state) return;
  current = state;
  const { prefs, stats, wardrobe, pomodoro, listening, visible, unavailableReason, version, waylandSession } = state;

  if (version) versionTag.textContent = `v${version}`;
  const kCount = stats?.keys ?? 0;
  const cCount = stats?.clicks ?? 0;
  const fCount = wardrobe?.fish ?? 0;
  statsText.textContent = `今日 ${kCount} 键 / ${cCount} 击`;
  if (sumKeysEl) sumKeysEl.textContent = String(kCount);
  if (sumClicksEl) sumClicksEl.textContent = String(cCount);
  if (sumFishEl) sumFishEl.textContent = String(fCount);
  if (affinityBadgeEl) {
    const score = Math.floor(kCount / 80) + fCount;
    affinityBadgeEl.textContent = score >= 120 ? '💞 灵魂伴侣' : score >= 60 ? '💖 亲密无间' : score >= 35 ? '🌸 熟络依赖' : '🐾 初识小友';
  }

  if (prefs.customCat && (!document.activeElement || !document.activeElement.closest('[data-panel="studio"]'))) {
    draftCustom = { ...DEFAULT_CUSTOM_TEMPLATE, ...prefs.customCat };
    syncStudioControls();
  } else if (document.querySelector('[data-panel="studio"]')?.classList.contains('active')) {
    updateStudioPreview();
  }

  const pom = pomodoro || { phase: 'idle', paused: false, remainingSec: (prefs.focusMinutes || 25) * 60, rounds: 0 };
  const clockStr = formatClock(pom.remainingSec);

  statusDot.className = 'status-dot' + (prefs.privacyMode ? ' privacy' : pom.phase === 'break' ? ' break' : (listening || pom.phase === 'focus') ? ' active' : '');
  statusText.textContent = prefs.privacyMode ? '隐私模式'
    : pom.phase === 'focus' ? (pom.paused ? '专注已暂停' : `专注中 ${clockStr}`)
      : pom.phase === 'break' ? `休息中 ${clockStr}`
        : listening ? '跨应用联动中' : '就绪';

  const activeCoat = COATS.find(c => c.id === prefs.coat) || COATS[0];
  coatLabel.textContent = prefs.coat === 'custom' ? (prefs.customCat?.name || '我的定制猫') : activeCoat.full;
  brandDot.style.background = prefs.coat === 'custom' ? (prefs.customCat?.fur || activeCoat.bg) : activeCoat.bg;
  dockCompanionDot.style.background = brandDot.style.background;
  for (const el of coatGrid.querySelectorAll('.coat-swatch-item')) {
    el.classList.toggle('active', el.dataset.coat === prefs.coat);
  }

  const furLen = prefs.furLength || 'auto';
  if (furlenHint) furlenHint.textContent = furLen === 'long' ? '强制长毛' : furLen === 'short' ? '强制短毛' : '跟随毛色';
  for (const el of document.querySelectorAll('[data-furlen]')) {
    el.classList.toggle('active', el.dataset.furlen === furLen);
  }

  const eyeId = prefs.eyeColor || 'auto';
  const activeEye = EYES.find(e => e.id === eyeId) || EYES[0];
  eyeLabel.textContent = activeEye.title;
  for (const el of eyeRow.querySelectorAll('.eye-dot')) el.classList.toggle('active', el.dataset.eye === eyeId);
  const hl = prefs.eyeHighlight || 'sparkle';
  for (const el of document.querySelectorAll('[data-highlight]')) el.classList.toggle('active', el.dataset.highlight === hl);
  const es = prefs.eyeStyle || 'auto';
  for (const el of document.querySelectorAll('[data-eyestyle]')) el.classList.toggle('active', el.dataset.eyestyle === es);
  const ms = prefs.mouseStyle || 'classic';
  for (const el of document.querySelectorAll('[data-mousestyle]')) el.classList.toggle('active', el.dataset.mousestyle === ms);
  const gl = prefs.pawGloves || 'auto';
  for (const el of document.querySelectorAll('[data-gloves]')) el.classList.toggle('active', el.dataset.gloves === gl);

  if (companionCoatSelect && document.activeElement !== companionCoatSelect) {
    companionCoatSelect.value = prefs.companionCoat || 'calico';
  }
  if (companionCoatLabel) {
    const ccName = COATS.find(c => c.id === (prefs.companionCoat || 'calico'))?.name || '三花猫';
    companionCoatLabel.textContent = prefs.companionEnabled ? `已开启 · ${ccName}` : '未开启';
  }
  const compFur = prefs.companionFurLength || 'auto';
  for (const b of document.querySelectorAll('#companion-fur-row [data-comp-fur]')) {
    b.classList.toggle('active', b.dataset.compFur === compFur);
  }

  const pMode = prefs.personality || 'balanced';
  if (personalityLabel) personalityLabel.textContent = PERSONALITY_LABELS[pMode] || '均衡小猫';
  for (const el of document.querySelectorAll('[data-personality]')) el.classList.toggle('active', el.dataset.personality === pMode);

  renderWardrobe(state);

  dockFocusDot.className = 'dock-status-dot' + (pom.phase === 'focus' ? ' focus' : pom.phase === 'break' ? ' break' : '');
  dockFocusLabel.textContent = pom.phase === 'idle' ? '专注' : `专注 ${clockStr}`;
  focusBadge.className = 'status-badge' + (pom.phase === 'focus' ? ' focus' : pom.phase === 'break' ? ' break' : '');
  focusBadge.textContent = pom.phase === 'focus' ? (pom.paused ? '已暂停' : '专注中') : pom.phase === 'break' ? '休息中' : '待机';
  focusClock.textContent = clockStr;
  focusRounds.textContent = `今日 ${pom.rounds ?? 0} 轮`;
  btnFocusMain.textContent = pom.phase === 'idle' ? '▶ 开始专注' : (pom.paused ? '▶ 继续专注' : '⏸ 暂停');
  btnFocusSkip.disabled = pom.phase === 'idle';
  btnFocusReset.disabled = pom.phase === 'idle';

  const fMin = prefs.focusMinutes || 25;
  const bMin = prefs.breakMinutes || 5;
  rhythmMeta.textContent = `${fMin}/${bMin} 分`;
  if (document.activeElement !== inputFocusMin) inputFocusMin.value = String(fMin);
  if (document.activeElement !== inputBreakMin) inputBreakMin.value = String(bMin);
  for (const btn of document.querySelectorAll('[data-rhythm]')) btn.classList.toggle('active', btn.dataset.rhythm === `${fMin},${bMin}`);

  const scalePct = Math.round((Number.isFinite(prefs.scale) ? prefs.scale : 1) * 100);
  scaleSlider.value = String(scalePct);
  scaleReadout.textContent = `${scalePct}%`;
  for (const tick of document.querySelectorAll('[data-scale]')) tick.classList.toggle('active', Math.round(Number(tick.dataset.scale) * 100) === scalePct);

  const petOpPct = Math.round((Number.isFinite(prefs.petOpacity) ? prefs.petOpacity : 1) * 100);
  const petOpSlider = document.querySelector('#pet-opacity-slider');
  const petOpReadout = document.querySelector('#pet-opacity-readout');
  if (petOpSlider && document.activeElement !== petOpSlider) petOpSlider.value = String(petOpPct);
  if (petOpReadout) petOpReadout.textContent = `${petOpPct}%`;

  const ptPct = Math.round((Number.isFinite(prefs.passThroughOpacity) ? prefs.passThroughOpacity : 0.28) * 100);
  if (passthroughSlider) passthroughSlider.value = String(ptPct);
  if (passthroughReadout) passthroughReadout.textContent = ptPct === 0 ? '0% (悬停全隐)' : `${ptPct}%`;

  for (const el of document.querySelectorAll('[data-toggle]')) {
    const key = el.dataset.toggle;
    const on = Boolean(prefs[key]);
    el.classList.toggle('on', on);
    el.classList.toggle('active', on);
  }

  const keySwitch = KEY_SWITCHES.find(item => item.id === prefs.keySwitch) || KEY_SWITCHES[1];
  keySwitchLabel.textContent = keySwitch.label;
  for (const el of document.querySelectorAll('[data-key-switch]')) el.classList.toggle('active', el.dataset.keySwitch === keySwitch.id);

  const pitchPct = Math.round((Number.isFinite(prefs.keyPitch) ? prefs.keyPitch : 0) * 100);
  const keyPitchSlider = document.querySelector('#key-pitch-slider');
  const keyPitchVal = document.querySelector('#key-pitch-val');
  if (keyPitchSlider && document.activeElement !== keyPitchSlider) keyPitchSlider.value = String(pitchPct);
  if (keyPitchVal) keyPitchVal.textContent = pitchPct === 0 ? '标准' : pitchPct > 0 ? `+${pitchPct}% 清亮` : `${pitchPct}% 低沉`;

  const msId = Object.hasOwn(MOUSE_SOUND_LABELS, prefs.mouseSound) ? prefs.mouseSound : 'crisp';
  const mouseSoundLabel = document.querySelector('#mouse-sound-label');
  if (mouseSoundLabel) mouseSoundLabel.textContent = MOUSE_SOUND_LABELS[msId];
  for (const el of document.querySelectorAll('[data-mouse-sound]')) el.classList.toggle('active', el.dataset.mouseSound === msId);

  pillLink.classList.toggle('active', Boolean(listening));
  pillLink.disabled = Boolean(unavailableReason || prefs.standbyMode);

  const volPct = Math.round((prefs.volume ?? 0.7) * 100);
  volumeSlider.value = String(volPct);
  volumeVal.textContent = `${volPct}%`;

  chipTop.disabled = Boolean(waylandSession);
  btnVisible.textContent = visible ? '隐藏宠物' : '显示宠物';
  const affBadge = document.querySelector('#affinity-badge');
  if (affBadge && state?.stats) {
    const aff = computeAffinityLevel(state.stats.keys || 0, state.wardrobe?.petProgress || 0);
    affBadge.textContent = `Lv.${aff.level} · ${aff.title}`;
  }
}

document.addEventListener('click', event => {
  const btn = event.target.closest('button');
  if (!btn || btn.disabled) return;
  if (btn.id === 'btn-close') return api.closeMenu();
  if (btn.id === 'btn-focus-main') {
    const idle = !current?.pomodoro || current.pomodoro.phase === 'idle';
    return api.menuCommand({ type: idle ? 'focusStart' : 'focusPause' });
  }
  if (btn.id === 'btn-focus-skip') return api.menuCommand({ type: 'focusSkip' });
  if (btn.id === 'btn-focus-reset') return api.menuCommand({ type: 'focusReset' });
  if (btn.id === 'btn-xmas-bundle') {
    cancelWardrobeTrial();
    api.menuCommand({ type: 'set', key: 'accessory', value: 'xmas' });
    api.menuCommand({ type: 'set', key: 'accessoryColor', value: 'auto' });
    api.menuCommand({ type: 'set', key: 'neckAccessory', value: 'xmascape' });
    api.menuCommand({ type: 'set', key: 'neckColor', value: 'auto' });
    api.menuCommand({ type: 'set', key: 'mouseStyle', value: 'gift' });
    showWardrobeToast('🎄 已穿戴圣诞限定全套（红帽+雪边斗篷+礼盒鼠标）');
    return;
  }
  if (btn.dataset.furlen) return api.menuCommand({ type: 'set', key: 'furLength', value: btn.dataset.furlen });
  if (btn.dataset.highlight) return api.menuCommand({ type: 'set', key: 'eyeHighlight', value: btn.dataset.highlight });
  if (btn.dataset.eyestyle) return api.menuCommand({ type: 'set', key: 'eyeStyle', value: btn.dataset.eyestyle });
  if (btn.dataset.mousestyle) return api.menuCommand({ type: 'set', key: 'mouseStyle', value: btn.dataset.mousestyle });
  if (btn.dataset.gloves) return api.menuCommand({ type: 'set', key: 'pawGloves', value: btn.dataset.gloves });
  if (btn.dataset.personality) return api.menuCommand({ type: 'set', key: 'personality', value: btn.dataset.personality });
  if (btn.dataset.keySwitch) return api.menuCommand({ type: 'set', key: 'keySwitch', value: btn.dataset.keySwitch });
  if (btn.dataset.mouseSound) return api.menuCommand({ type: 'set', key: 'mouseSound', value: btn.dataset.mouseSound });
  if (btn.id === 'btn-undo-prefs') {
    return Promise.resolve(api.undoPreferences?.()).then(ok => {
      statusText.textContent = ok ? '已撤销上次修改' : '暂无可撤销记录';
      setTimeout(() => { if (current) render(current); }, 1500);
    });
  }
  if (btn.id === 'btn-reset-all-prefs') {
    return Promise.resolve(api.resetAllPreferences?.()).then(ok => {
      statusText.textContent = ok ? '已恢复默认设置' : '当前已是默认设置';
      setTimeout(() => { if (current) render(current); }, 1500);
    });
  }
  if (btn.id === 'btn-relaunch-admin') {
    return Promise.resolve(api.relaunchAsAdmin?.()).catch(err => {
      statusText.textContent = String(err || '管理员提权已取消');
      setTimeout(() => { if (current) render(current); }, 2000);
    });
  }
  if (btn.id === 'btn-export-backup') {
    return Promise.resolve(api.exportBackup?.()).then(json => {
      if (!json) return;
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maotao-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      statusText.textContent = '已导出本地备份文件';
      setTimeout(() => { if (current) render(current); }, 1600);
    }).catch(() => {
      statusText.textContent = '备份导出失败';
    });
  }
  if (btn.id === 'btn-import-backup') {
    document.querySelector('#backup-file-input')?.click();
    return;
  }
  if (btn.dataset.rhythm) {
    const [f, b] = btn.dataset.rhythm.split(',').map(Number);
    api.menuCommand({ type: 'set', key: 'focusMinutes', value: f });
    api.menuCommand({ type: 'set', key: 'breakMinutes', value: b });
    return;
  }
  if (btn.dataset.scale) return api.menuCommand({ type: 'set', key: 'scale', value: Number(btn.dataset.scale) });
  if (btn.dataset.toggle && current) {
    const key = btn.dataset.toggle;
    const value = !current.prefs[key];
    if (key === 'launchAtStartup') {
      return Promise.resolve(api.setAutostart?.(value)).then(result => {
        if (result === false) throw new Error('autostart could not be changed');
      }).catch(() => {
        statusText.textContent = '开机启动设置未生效';
        setTimeout(() => { if (current) render(current); }, 1800);
      });
    }
    return api.menuCommand({ type: 'set', key, value });
  }
  if (btn.dataset.action) {
    const type = btn.dataset.action;
    const value = btn.dataset.value;
    api.menuCommand({ type, value });
    if (type === 'typing' || type === 'toggle' || type === 'quit') api.closeMenu();
  }
});

companionCoatSelect?.addEventListener('change', () => {
  api.menuCommand({ type: 'set', key: 'companionCoat', value: companionCoatSelect.value });
});
for (const b of document.querySelectorAll('#companion-fur-row [data-comp-fur]')) {
  b.addEventListener('click', () => {
    api.menuCommand({ type: 'set', key: 'companionFurLength', value: b.dataset.compFur });
  });
}

scaleSlider.addEventListener('input', () => {
  const pct = Number(scaleSlider.value);
  scaleReadout.textContent = `${pct}%`;
  api.menuCommand({ type: 'set', key: 'scale', value: Math.round(pct) / 100 });
});

document.querySelector('#key-pitch-slider')?.addEventListener('input', event => {
  const pct = Number(event.target.value);
  const label = document.querySelector('#key-pitch-val');
  if (label) label.textContent = pct === 0 ? '标准' : pct > 0 ? `+${pct}% 清亮` : `${pct}% 低沉`;
  api.menuCommand({ type: 'set', key: 'keyPitch', value: Math.round(pct) / 100 });
});

document.querySelector('#backup-file-input')?.addEventListener('change', async event => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  try {
    const raw = await file.text();
    await api.importBackup?.(raw);
    statusText.textContent = '本地备份已恢复';
  } catch {
    statusText.textContent = '备份文件格式无效';
  }
  setTimeout(() => { if (current) render(current); }, 1800);
});

Promise.resolve(api.isElevated?.()).then(elevated => {
  const meta = document.querySelector('#admin-status-meta');
  if (meta) meta.textContent = elevated ? '管理员权限' : '标准权限';
  const btn = document.querySelector('#btn-relaunch-admin');
  if (btn && elevated) btn.disabled = true;
}).catch(() => {});

// Step 5(D): 穿搭套装、MT1 分享码与拖入 .json 热加载
function renderOutfitPresets() {
  const listEl = document.querySelector('#preset-list');
  if (!listEl) return;
  const presets = loadLocalPresets();
  listEl.textContent = '';
  if (!presets.length) {
    const empty = document.createElement('div');
    empty.className = 'pop-meta';
    empty.textContent = '暂无已存套装，可随时将当前穿搭一键存下来。';
    listEl.appendChild(empty);
    return;
  }
  for (const item of presets) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);';
    const label = document.createElement('span');
    label.style.cssText = 'flex:1;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    label.textContent = item.name;
    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'mini-pill';
    applyBtn.textContent = '穿戴';
    applyBtn.addEventListener('click', () => {
      const res = applyOutfitToApi(item.outfit, current?.wardrobe?.unlocked, api);
      showWardrobeToast(res.skipped.length ? `已穿戴「${item.name}」（跳过 ${res.skipped.length} 件未解锁）` : `✨ 已穿戴套装「${item.name}」`);
    });
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'mini-pill';
    copyBtn.textContent = '分享码';
    copyBtn.addEventListener('click', () => {
      const code = encodeOutfitShareCode(item.name, item.outfit);
      navigator.clipboard?.writeText?.(code).catch(() => {});
      showWardrobeToast(`已复制「${item.name}」MT1 分享码`);
    });
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'mini-pill';
    delBtn.textContent = '删';
    delBtn.addEventListener('click', () => {
      deleteLocalPreset(item.id);
      renderOutfitPresets();
    });
    row.append(label, applyBtn, copyBtn, delBtn);
    listEl.appendChild(row);
  }
}

document.querySelector('#btn-save-preset')?.addEventListener('click', () => {
  if (!current?.prefs) return;
  const input = document.querySelector('#preset-name-input');
  const { entry } = saveLocalPreset(input?.value || '', current.prefs);
  if (input) input.value = '';
  renderOutfitPresets();
  showWardrobeToast(`🎁 已保存套装「${entry.name}」`);
});

document.querySelector('#btn-copy-share-code')?.addEventListener('click', () => {
  if (!current?.prefs) return;
  const name = document.querySelector('#preset-name-input')?.value || '我的穿搭';
  const code = encodeOutfitShareCode(name, extractOutfitFromPrefs(current.prefs));
  navigator.clipboard?.writeText?.(code).catch(() => {});
  showWardrobeToast('已复制当前穿搭 MT1 分享码到剪贴板');
});

document.querySelector('#btn-import-share-code')?.addEventListener('click', () => {
  const input = document.querySelector('#share-code-input');
  if (!input?.value?.trim()) return;
  try {
    const { name, outfit } = decodeOutfitShareCode(input.value);
    saveLocalPreset(name, outfit);
    const res = applyOutfitToApi(outfit, current?.wardrobe?.unlocked, api);
    input.value = '';
    renderOutfitPresets();
    showWardrobeToast(res.skipped.length ? `已导入「${name}」（${res.skipped.length} 件未解锁保持原状）` : `✨ 已导入并穿戴「${name}」`);
  } catch (err) {
    showWardrobeToast(String(err?.message || '分享码格式无效'));
  }
});

// 支持将 .json 穿搭/定制猫文件直接拖入窗口热加载
window.addEventListener('dragover', event => { event.preventDefault(); });
window.addEventListener('drop', async event => {
  event.preventDefault();
  const file = event.dataTransfer?.files?.[0];
  if (!file || !file.name.toLowerCase().endsWith('.json')) return;
  try {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    if (parsed?.outfit && typeof parsed.outfit === 'object') {
      saveLocalPreset(parsed.name || file.name.replace(/\.json$/i, ''), parsed.outfit);
      applyOutfitToApi(parsed.outfit, current?.wardrobe?.unlocked, api);
      renderOutfitPresets();
      showWardrobeToast(`✨ 已拖入并应用穿搭「${parsed.name || file.name}」`);
    } else if (parsed?.fur && parsed?.pattern) {
      api.menuCommand({ type: 'set', key: 'customCat', value: parsed });
      api.menuCommand({ type: 'set', key: 'coat', value: 'custom' });
      showWardrobeToast(`🎨 已拖入定制猫「${parsed.name || file.name}」`);
    }
  } catch {
    showWardrobeToast('拖入的 JSON 文件格式不受支持');
  }
});

renderOutfitPresets();

// Step 6(F): 本地日历节日彩蛋横幅
(() => {
  const holiday = getLocalHolidayGreeting();
  const banner = document.querySelector('#holiday-banner');
  if (holiday && banner) {
    banner.hidden = false;
    banner.textContent = `${holiday.badge} · ${holiday.greeting}`;
  }
})();

const petOpSliderEl = document.querySelector('#pet-opacity-slider');
const petOpReadoutEl = document.querySelector('#pet-opacity-readout');
petOpSliderEl?.addEventListener('input', () => {
  const pct = Number(petOpSliderEl.value);
  if (petOpReadoutEl) petOpReadoutEl.textContent = `${pct}%`;
  api.menuCommand({ type: 'set', key: 'petOpacity', value: Math.round(pct) / 100 });
});

passthroughSlider?.addEventListener('input', () => {
  const pct = Number(passthroughSlider.value);
  passthroughReadout.textContent = pct === 0 ? '0% (悬停全隐)' : `${pct}%`;
  api.menuCommand({ type: 'set', key: 'passThroughOpacity', value: Math.round(pct) / 100 });
});

volumeSlider.addEventListener('input', () => {
  const pct = Number(volumeSlider.value);
  volumeVal.textContent = `${pct}%`;
  api.menuCommand({ type: 'set', key: 'volume', value: Math.round(pct) / 100 });
});

inputFocusMin.addEventListener('change', () => {
  const val = Math.max(1, Math.min(120, Math.round(Number(inputFocusMin.value) || 25)));
  api.menuCommand({ type: 'set', key: 'focusMinutes', value: val });
});
inputBreakMin.addEventListener('change', () => {
  const val = Math.max(1, Math.min(60, Math.round(Number(inputBreakMin.value) || 5)));
  api.menuCommand({ type: 'set', key: 'breakMinutes', value: val });
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') api.closeMenu();
});

const headerEl = document.querySelector('.header');
let draggingMenu = false;
const stopMenuDrag = () => {
  if (!draggingMenu) return;
  draggingMenu = false;
  headerEl?.classList.remove('dragging');
  api.menuDragEnd?.();
};
headerEl?.addEventListener('pointerdown', event => {
  if (event.button !== 0 || event.target.closest('button')) return;
  draggingMenu = true;
  headerEl.classList.add('dragging');
  try { headerEl.setPointerCapture(event.pointerId); } catch {}
  api.menuDragStart?.();
});
headerEl?.addEventListener('pointerup', stopMenuDrag);
headerEl?.addEventListener('lostpointercapture', stopMenuDrag);
window.addEventListener('blur', stopMenuDrag);

syncStudioControls();
api.onMenuState(render);
api.getMenuState().then(render);
