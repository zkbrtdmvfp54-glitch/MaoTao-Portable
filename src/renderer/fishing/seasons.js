// Index values for the clock deliberately match the existing v2 fishing save.
export const CLOCK = ['夜晚', '黄昏', '白天'];
export const SEASONS = [
  {
    id:'spring', name:'春野', time:2, symbol:'sprout',
    ground:'#c3dc59', rim:'#9cbe44', edge:'#829d36', turf:'#b0cd4b', soil:'#c38c53', stone:'#f0c37e',
    bank:'#ffe7a1', shallows:'#89ebdc', water:'#50cce6', deep:'#36b9db', glint:'#dcfffa',
    grass:'#8cb138', shadow:'#9fb831', reeds:'#5eaa52', lily:'#7fc746',
    sky:['#5bcbcf','#b9ece1','#e9f8d7'], hills:['#96d9bd','#70c191','#5eae73','#569e61'],
    blooms:['#ff7062','#fffdf0','#ffb22f','#ff8cb3'], mote:'#fffbd0'
  },
  {
    id:'summer', name:'夏夜', time:0, symbol:'moon',
    ground:'#6574cc', rim:'#4e56aa', edge:'#3c418e', turf:'#5867b1', soil:'#242958', stone:'#41467f',
    bank:'#ab9fff', shallows:'#6888f9', water:'#405dde', deep:'#364ac4', glint:'#bfebff',
    grass:'#444995', shadow:'#454b98', reeds:'#56adbb', lily:'#52ccac',
    sky:['#202661','#4958a2','#ba9ae0'], hills:['#756fbe','#555ca1','#404781','#333766'],
    blooms:['#ffcd83','#ffbaca','#acd4ff','#b5ebff'], mote:'#fff59e'
  },
  {
    id:'autumn', name:'秋林', time:1, symbol:'maple',
    ground:'#f5b759', rim:'#dd8439', edge:'#c56b37', turf:'#e9983e', soil:'#b76848', stone:'#edac71',
    bank:'#ffe7a9', shallows:'#9edad1', water:'#56b8ba', deep:'#42a1b3', glint:'#fff0c9',
    grass:'#d57633', shadow:'#d68939', reeds:'#cc913b', lily:'#a0b557',
    sky:['#ffa471','#ffcf8e','#ffedbf'], hills:['#ecc198','#e89765','#cd6949','#ba5743'],
    blooms:['#fff4cd','#ff7545','#f36331','#ffb84e'], mote:'#ffd583'
  },
  {
    id:'winter', name:'冰湖', time:2, symbol:'snow',
    ground:'#f5fcff', rim:'#c1e8ff', edge:'#91c7ee', turf:'#dcefff', soil:'#568ccb', stone:'#80b8e8',
    bank:'#cee6fa', shallows:'#7fc8ef', water:'#287baa', deep:'#215887', glint:'#cdf5ff',
    grass:'#a3d2e3', shadow:'#c0dced', reeds:'#659bae', lily:'#a5dcff',
    sky:['#78beec','#c5ebff','#fbefff'], hills:['#bddeed','#95c6e9','#79accf','#679abe'],
    blooms:['#fdfdff','#c1e7fa','#f8fdff','#a1d5e8'], mote:'#ffffff'
  }
];
export function seasonFor(id) {
  return SEASONS.find(s=>s.id===id) || SEASONS[0];
}
