// The website sends only a catalogue ID and a revision. All behavior and
// text are bundled with the desktop app. Never load scripts from a skill.
export const catalogue = Object.freeze([
  {id:'water',code:'MT-WATER',name:'喝水提醒',icon:'mug',category:'提醒',minutes:45,
    text:'端起杯子，喝两口水吧',description:'每隔一会儿，咪就举起杯子提醒你补水。',detail:'默认每 45 分钟一次，可在桌面调整。'},
  {id:'eyes',code:'MT-EYES',name:'护眼时刻',icon:'eye',category:'提醒',minutes:20,
    text:'看看远处，陪咪眨眨眼',description:'忙着盯屏幕时，咪提醒你抬头看看远处。',detail:'默认每 20 分钟一次，可随时暂停。'},
  {id:'stretch',code:'MT-STRETCH',name:'久坐提醒',icon:'paw',category:'提醒',minutes:60,
    text:'起身和咪伸个懒腰吧',description:'坐久了，和咪一起站起来活动一下。',detail:'默认每 60 分钟一次，间隔由你决定。'},
  {id:'daily',code:'MT-DAILY',name:'今日打字战绩',icon:'stats',category:'效率',
    description:'看看敲了多少次键，离今天的小目标还差多少。',detail:'自定每日目标，仅在本机读取当日汇总次数。'},
  {id:'breathe',code:'MT-BREATHE',name:'一分钟呼吸',icon:'wing',category:'放松',
    description:'跟着猫爪光圈慢慢吸气、呼气，给自己留一分钟。',detail:'在「技能」里点开始，随时可以停下。'}
].map(x=>Object.freeze(x)));

export const builtIns = Object.freeze([
  {id:'ride',name:'毛桃兜风',icon:'paw',description:'先在桌面骑车兜风，点小猫去八处风景里跑酷。'},
  {id:'piano',name:'猫爪钢琴',icon:'sound',description:'听曲、打字接奏、自由弹琴，还有 30 关指法挑战。'},
  {id:'fishing',name:'四季钓鱼',icon:'fish',description:'去小岛上抛竿，带喜欢的鱼回桌面鱼缸。'},
  {id:'wok',name:'猫猫小炒',icon:'wok',description:'毛桃夜市开张，按键翻锅，出餐换小鱼干。'},
  {id:'coffee',name:'猫爪咖啡',icon:'mug',description:'磨豆、萃取、注奶，做一杯猫爪拿铁。'}
].map(x=>Object.freeze(x)));
