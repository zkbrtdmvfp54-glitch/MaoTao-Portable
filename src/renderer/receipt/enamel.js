// Each entry has a continuous outline for the metal casting, an enamel inlay
// and a story vignette. All art lives on a 128-unit grid with room for a lip.
const cuts={
  cat:'M16 50 Q9 10 22 11 Q33 11 47 24 Q64 20 81 24 Q98 10 106 11 Q117 11 112 50 C136 100 95 115 64 115 C30 115 -5 98 16 50 Z',
  globe:'M32 91 C-9 48 25 9 64 9 C103 9 137 48 96 91 L108 106 Q112 117 101 117 L27 117 Q16 117 20 106 Z',
  arch:'M15 105 L15 58 C15 -6 113 -6 113 58 L113 105 Q113 116 102 116 L26 116 Q15 116 15 105 Z',
  stamp:'M18 17 Q25 23 31 15 Q37 23 44 15 Q51 23 57 15 Q64 23 71 15 Q77 23 84 15 Q91 23 97 15 Q103 23 110 17 L116 23 Q108 30 116 37 Q108 44 116 51 Q108 58 116 65 Q108 72 116 79 Q108 86 116 93 Q108 100 116 106 L110 112 Q103 105 97 113 Q91 105 84 113 Q77 105 71 113 Q64 105 57 113 Q51 105 44 113 Q37 105 31 113 Q25 105 18 112 L12 106 Q20 100 12 93 Q20 86 12 79 Q20 72 12 65 Q20 58 12 51 Q20 44 12 37 Q20 30 12 23 Z',
  sun:'M45 19 Q64 -4 83 19 Q114 10 108 42 Q131 48 115 69 Q130 92 104 97 Q104 120 82 111 Q64 128 46 111 Q24 120 24 97 Q-2 92 13 69 Q-3 48 20 42 Q14 10 45 19 Z',
  book:'M12 29 Q12 20 21 20 Q44 16 64 28 Q84 16 107 20 Q116 20 116 29 L116 102 Q116 111 107 110 Q82 104 68 114 Q64 118 60 114 Q46 104 21 110 Q12 111 12 102 Z',
  wing:'M23 77 Q3 68 10 39 Q21 37 34 44 Q36 26 52 23 L55 16 Q64 8 73 16 L76 23 Q92 26 94 44 Q107 37 118 39 Q125 68 105 77 Q117 99 98 102 L84 101 Q64 123 44 101 L30 102 Q11 99 23 77 Z',
  tin:'M22 35 Q11 32 21 18 L39 18 Q64 -3 89 18 L107 18 Q117 32 106 35 Q123 42 116 66 L111 102 Q110 115 95 115 L33 115 Q18 115 17 102 L12 66 Q5 42 22 35 Z',
  shield:'M12 39 Q12 28 20 26 Q50 19 59 11 Q64 7 69 11 Q78 19 108 26 Q116 28 116 39 L112 73 Q110 98 70 116 Q64 119 58 116 Q18 98 16 73 Z',
  berry:'M14 65 Q3 44 29 31 Q19 5 50 19 Q63 -4 77 20 Q112 4 99 31 Q126 44 114 65 Q106 101 72 115 Q64 119 56 115 Q22 101 14 65 Z',
  train:'M16 64 L16 48 Q12 18 64 13 Q116 18 112 48 L112 64 Q125 87 106 101 L106 111 Q106 118 94 118 L80 118 Q74 118 74 109 L54 109 Q54 118 48 118 L34 118 Q22 118 22 111 L22 101 Q3 87 16 64 Z',
  bell:'M26 60 Q21 32 48 21 C48 3 80 3 80 21 Q107 32 102 60 Q103 79 114 88 Q121 101 105 103 L82 103 C76 123 52 123 46 103 L23 103 Q7 101 14 88 Q25 79 26 60 Z',
  teapot:'M20 38 Q23 27 38 28 Q47 4 65 19 Q96 3 96 32 Q120 32 119 58 Q116 85 95 83 L99 92 Q119 96 109 106 Q100 116 59 116 Q7 116 9 101 Q10 92 25 92 Q12 73 12 49 Q12 40 20 38 Z',
  fish:'M9 66 Q12 39 45 32 Q53 11 78 16 L80 36 L86 41 Q112 21 117 32 Q122 47 110 66 Q122 85 117 100 Q112 111 86 91 L74 96 Q70 118 52 113 L43 101 Q12 92 9 66 Z',
  letter:'M11 52 Q11 46 21 40 L53 17 Q64 8 75 17 L107 40 Q117 46 117 52 L117 102 Q117 113 105 113 L23 113 Q11 113 11 102 Z',
  pillow:'M18 65 Q-1 5 51 21 Q64 26 77 21 Q128 5 110 65 Q128 121 77 107 Q64 103 51 107 Q-1 121 18 65 Z',
  sky:'M33 104 Q9 104 10 87 Q10 72 25 70 Q15 46 31 33 Q43 6 74 14 Q99 20 99 43 Q121 47 115 74 Q126 104 99 104 Q97 125 64 111 Q31 125 29 104 Z',
  lock:'M24 58 L24 46 C24 -4 104 -4 104 46 L104 58 Q114 59 114 74 L110 102 Q109 116 91 116 L37 116 Q19 116 18 102 L14 74 Q14 59 24 58 Z'
};
const plain='#ffefcc', white='#fffaf0', night='#29334a', coral='#fb7b64', sun='#ffce5b',sea='#5fc8c4', mint='#b2e1bb', ink='#52353a';
const tones={
  maple:['#52242d','#f46c4e','#ffca65','#ffe6ab'],
  honey:['#5f3232','#f4ad4c','#ffe393','#fff1d5'],
  leaf:['#1d5759','#2b9988','#9edbbb','#eff8c3'],
  lake:['#174967','#298acc','#7ed9e9','#e0fff4'],
  iris:['#382658','#6457ae','#ad9ced','#ffdbc5'],
  rose:['#742842','#dc4767','#ffa09b','#ffe4c2'],
  dusk:['#173059','#394794','#827bbf','#ffc8a7'],
  snow:['#2c4c66','#78aec7','#ceedf6','#f4fff6']
};
function line(d,w=2.1,c=ink){return '<path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+w+'"/>'}
function form(d,c=plain,w=2.1,s=ink){return '<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'}
function place(x,y,s,body,rot=0){return '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+s+')">'+body+'</g>'}
function circle(x,y,r,c=white,stroke=0,s=ink){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+stroke+'"/>'}
function oval(x,y,w,h,c,stroke=0,s=ink){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+stroke+'"/>'}
function tile(x,y,w,h,r,c=plain,sw=2,s=ink){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke-width="'+sw+'" stroke="'+s+'"/>'}
function sparks(x,y,r=1,c=white){return place(x,y,r,form('M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7Z',c,0))}
const group=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const star=(x,y,r=1,c=sun)=>place(x,y,r,form('M-2 -10 Q0 -14 2 -10 L5 -4 L11 -3 Q14 -2 11 1 L7 5 L8 11 Q8 14 5 13 L0 10 L-5 13 Q-8 14 -8 11 L-7 5 L-11 1 Q-14 -2 -11 -3 L-5 -4Z',c,1.9)+line('M-3 -2 L-1 -5',1.9,white));
const heart=(x,y,r=1,c=coral)=>place(x,y,r,form('M0 11C-22 -1 -9 -16 0 -7 C9 -16 22 -1 0 11Z',c)+line('M-8 -3Q-8 -6 -5 -6',1.7,white));
const crescent=(x,y,r=1)=>place(x,y,r,form('M1 -21 C-34 -18 -21 34 10 18 Q18 14 20 5 C1 18 -14 -7 1 -21Z',sun)+line('M-13 -8Q-16 -1 -13 5',2.7,white));
const paw=(x,y,r=1,c=coral)=>place(x,y,r,form('M-14 6Q-6 -8 0 -5Q7 -8 14 6Q23 20 3 16Q0 15 -3 16Q-23 20 -14 6Z',c)+
  oval(-17,-5,4.8,6.5,c,2)+oval(-6,-14,5,6.5,c,2)+oval(6,-14,5,6.5,c,2)+oval(17,-5,4.8,6.5,c,2)+line('M-10 8L-7 5',2,white));
function kitty(x,y,size=1,kind='milk',face='sweet',rotation=0){
  const c=kind==='ink'?night:kind==='ginger'?sun:white, dark=kind==='ink'?plain:ink;
  return place(x,y,size,
    form('M-27 -6 Q-30 -31 -22 -27 L-9 -18 Q0 -20 9 -18 L22 -27 Q30 -31 27 -6 C46 30 -46 30 -27 -6Z',c,2.7)+
    form('M-23 -20 L-15 -15 L-23 -12Z M23 -20 L15 -15 L23 -12Z','#ff9d91',0)+
    (kind==='ginger'?line('M0 -17 V-11 M-7 -16 L-5 -12 M7 -16 L5 -12',3,'#ad5137'):'')+
    (face==='smile'?line('M-17 0Q-12 -7 -7 0 M7 0Q12 -7 17 0',3,dark):
     face==='sleep'?line('M-17 -1 Q-13 4 -8 -1 M8 -1 Q13 4 17 -1',2.6,dark):
      [-12,12].map(a=>oval(a,-1,3.8,4.9,dark)+circle(a-.7,-2.6,1.1,c)).join(''))+
    line('M-5 4 Q-3 8 0 4 Q3 8 5 4 M-1 2 H1',2,dark)+
    oval(-20,5,4.5,2.6,'#ff9a90')+oval(20,5,4.5,2.6,'#ff9a90'),rotation);
}
const toes=(x,y,r=1,c=white)=>place(x,y,r,[-16,16].map(a=>oval(a,1,8,6,c,2)+line('M'+(a-2)+' 6 v-3 m4 0 v3',1.25)).join(''));
const note=(x,y,s=1,c=sun)=>place(x,y,s,form('M-1 3V-15Q7 -11 12 -15V-8Q8 -4 3 -6V6C0 16 -14 15 -11 6Q-9 1 -1 3Z',c));
const sail=(x,y,r=1)=>place(x,y,r,form('M-27 8H27L19 18H-19Z',coral)+form('M-22 4L-2 -18V4Z',plain)+form('M2 4V-26L22 4Z',sun)+form('M1 -26V-37L15 -30Z',coral)+circle(-8,13,2,white)+circle(2,13,2,white));
const guppy=(x,y,r=1,c=sun)=>place(x,y,r,form('M-20 0Q-6 -18 10 -6L20 -12Q23 -6 18 0Q23 6 20 12L10 6Q-6 18 -20 0Z',c)+circle(-10,-1,2.6,ink)+line('M-4 -8Q1 -1 -4 8M4 -3L9 0L4 3',1.7));
const page=(x,y,n,r=1)=>place(x,y,r,tile(-29,-22,58,47,7,white,2.5)+form('M-29 -6V-15Q-29 -22 -22 -22H22Q29 -22 29 -15V-6Z',coral)+line('M-15 -27V-17M15 -27V-17',5)+line('M-15 -26V-20M15 -26V-20',1.6,plain)+digits(n,0,9,1.1));
const alphabet=['M1 2Q1 0 3 0H7Q9 0 9 2V12Q9 14 7 14H3Q1 14 1 12Z','M2 3L6 0V14M2 14H9','M1 2Q6 -3 9 3Q10 6 1 14H10','M1 1H9L5 6C14 6 9 18 1 13','M8 14V0L0 9H10','M9 0H2L1 6C13 2 11 18 1 13','M8 0C-3 5 0 14 5 14C14 14 10 1 1 7','M0 0H10L3 14','M5 6C-5 4 4 -4 9 2Q10 5 5 6C-6 9 4 19 9 12Q11 8 5 6','M2 14C10 11 12 0 5 0C-2 0 0 10 8 7'];
function digits(n,x,y,r=1,c=ink){const s=String(n);return place(x,y,r,[...s].map((i,k)=>place(k*14-s.length*7+2,-7,1,line(alphabet[i],3,c))).join(''))}
const cloud=(x,y,r=1)=>place(x,y,r,form('M-21 5 Q-28 -4 -14 -4 C-10 -17 4 -14 8 -5 Q22 -8 21 5Z',white,1.6));
const sprout=(x,y,r=1)=>place(x,y,r,form('M0 1Q-23 2 -23 -16 Q-5 -19 0 -3Q4 -23 24 -21Q22 0 0 1',mint)+line('M-12 -10L0 0V10M0 0L12 -12',2));
const red=(x,y,r=1)=>place(x,y,r,form('M0 -18 C30 -28 34 24 0 21 C-34 24 -30 -28 0 -18Z','#fa624f',2.7)+form('M0 -16Q-6 -25 -15 -22L-9 -16L-15 -10L-3 -13L0 -8L4 -13L16 -10L10 -16L16 -22Q6 -24 0 -16',mint)+line('M-17 0Q-16 -5 -12 -7',3,white));
const constellation=sparks(35,41,1.2)+circle(82,30,1.7,sun)+sparks(98,54,.7,sun)+circle(27,63,1.8,white)+sparks(87,80,.85,white);
const ripple=(y,c=white)=>line('M26 '+y+' q7 -7 15 0t15 0t15 0t15 0t15 0',3,c);
const grove=group(5,i=>place(23+i*20,81-6*(i%2),.63+.15*(i%3),form('M0 -26L-13 -7H-8L-17 5H17L8 -7H13Z',i%2?mint:sea)));
const book=tile(26,46,70,47,8,'#693c45')+tile(30,41,70,46,7,plain)+form('M64 52Q42 40 26 47V84Q45 79 64 91Q83 79 102 84V47Q86 40 64 52Z',white)+line('M64 52V90 M33 57L54 61M33 66L54 70M74 61L94 57M74 70L85 68',2.4);
const ribbon=(c=coral)=>form('M14 87L35 84Q64 91 93 84L114 87L107 98L111 105L91 104Q64 111 37 104L17 105L21 98Z',c)+line('M28 88L31 101M100 88L97 101',1.6,plain);
const dial=(hour,minute,c=white)=>circle(64,64,37,sun,2.8)+circle(64,64,32,c,2)+group(12,i=>place(64,64,1,line('M0 -27V-24',2.2),i*30))+place(64,64,1,line('M0 0V-19',4),minute*6)+place(64,64,1,line('M0 0V-14',5),hour*30)+circle(64,64,4,coral,2);
const keys=tile(21,67,86,26,5,night,2.6)+group(8,i=>tile(24+i*10,69,10,21,2,i===5?sun:white,1.4))+[1,2,4,5,6].map(i=>tile(21+i*10,68,6,12,1,night,1)).join('');
const sunset=circle(66,57,20,sun,2)+cloud(42,50,.64)+cloud(92,64,.54)+form('M19 78L43 56L58 73L84 52L110 78Z',sea)+tile(19,76,90,19,4,'#3f92ad')+ripple(86);
const branch=(x,y,s=1,mirror=1)=>'<g transform="translate('+x+' '+y+') scale('+(s*mirror)+' '+s+')">'+line('M0 0 Q-24 -11 -19 -43',3,sun)+group(4,i=>place(-7-i*4,-5-i*9,1,oval(-6,-3,8,3.8,plain,1.45),i*12))+'</g>';
const arc=(r=41)=>circle(64,64,r,'none',2.5,plain)+circle(64,64,r-4,'none',1.2);

// [cut, enamel palette, metal finish, embossed inlay, keepsake inscription].
// Inventory numbers are stable IDs, independent of sort order and date.
export const keepsakes={
 start:['cat','honey',1,kitty(64,63,1.36,'milk')+form('M25 81Q64 97 103 81L96 96Q64 115 32 96Z',sea)+circle(64,95,14,sun,2.4)+paw(64,95,.49)+sparks(22,55,.62)+sparks(106,55,.52),'把第一枚爪印留在这里。'],
 weekend:['sun','maple',1,arc(39)+circle(64,64,34,plain,1.3)+kitty(64,66,.98,'ginger','sleep')+line('M37 81Q64 90 91 81',3,coral)+sparks(36,41)+sparks(92,39),'周末的太阳，晒得胡须暖洋洋。'],
 threedays:['tin','leaf',1,group(5,i=>line('M'+(29+i*17)+' 30v-8',3,plain))+sprout(64,48,.9)+page(64,73,3)+heart(91,85,.8),'第三天，约好的种子发芽了。'],
 week:['arch','lake',2,group(5,i=>line('M'+(24+i*5)+' 62a'+(40-i*5)+' '+(40-i*5)+' 0 0 1 '+(80-i*10)+' 0',5.1,[coral,sun,plain,mint,'#a18cce'][i]))+cloud(37,62,.85)+cloud(93,62,.8)+page(64,82,7,.92),'七个色块，拼出一周的彩虹。'],
 half:['sky','iris',2,constellation+crescent(63,53,1.45)+cloud(55,87,1.62)+star(83,40,.95)+kitty(69,79,.6,'milk','sleep'),'一弯月亮，分一半给你。'],
 month:['stamp','dusk',3,constellation+tile(25,29,78,70,6,'none',2,plain)+crescent(52,58,1.2)+star(80,46,.95)+ribbon('#76385b')+digits(30,64,96,.9,plain),'三十个夜晚，装进一枚邮票。'],
 ten:['letter','lake',1,form('M17 49L64 81L111 49V107H17Z',plain)+tile(35,33,58,52,4,white)+digits(10,64,54,1.3)+form('M17 50L64 81L111 50V103H17Z',sun)+form('M17 105L55 75Q64 70 73 75L111 105Z',plain)+heart(64,81,1.05),'这些小事，足够写一封信。'],
 fifty:['book','rose',2,book+line('M84 43V24L89 29L94 24V44',2.8,sun)+tile(41,51,46,28,6,coral)+digits(50,64,65,1.2,white)+star(94,89,.88),'一页一天，已经这么厚了。'],
 hundred:['shield','dusk',4,arc(39)+branch(52,98,1.05)+branch(76,98,1.05,-1)+form('M43 46L38 27L52 34L64 19L76 34L90 27L85 46Z',sun)+heart(64,36,.48)+digits(100,64,64,1.26,plain)+star(64,94,1)+sparks(25,40)+sparks(103,40),'一百次回来，小猫都记得。'],
 first:['bell','maple',1,circle(64,20,5,sun,2.4)+form('M26 74Q58 84 102 74L110 94Q64 105 18 94Z',sun)+line('M40 54Q41 40 51 36',4,white)+paw(64,57,.84,plain)+circle(64,104,7,plain,2)+star(90,84,.64),'今天，第一声叮。'],
 type:['arch','iris',1,constellation+note(64,46,1.43)+note(91,54,.6,white)+keys+sparks(43,44)+line('M35 101H93',2,sun),'一千下敲键，刚好够一段小曲。'],
 long:['book','honey',2,book+form('M59 82Q61 48 88 30L101 29L97 48L86 50L92 54Q85 71 59 82Z',sea)+line('M52 91L91 40',3)+sparks(28,39)+star(40,94,.62),'今天的故事，留一页给明天。'],
 marathon:['wing','dusk',3,constellation+form('M15 47L33 54L64 67L95 54L113 47Q103 93 64 106Q25 91 15 47Z',white)+line('M21 61L46 72M107 61L82 72M26 71L39 78M102 71L89 78',2.4,'#d49c49')+circle(64,61,28,sun,2.7)+circle(64,61,23,night,1.7)+digits(10,58,60,.96,white)+line('M73 53V67 M81 53L73 60L81 67',2.7,white)+star(64,29,.83)+star(64,95,.75),'万次敲键，写完一次远行。'],
 quick:['cat','maple',1,dial(9,12)+paw(64,74,.48,coral)+sparks(27,31)+sparks(102,31),'脚掌轻轻，拍子稳稳。'],
 fluent:['wing','lake',2,form('M15 49L44 59L82 59L113 49Q100 91 64 97Q28 91 15 49Z',plain)+line('M21 62L38 68M107 62L90 68M26 71L40 76M102 71L88 76',2)+circle(64,60,27,sea,2.4)+paw(64,59,.96,white)+sparks(64,25)+star(64,94,.67),'风吹过，留下一枚白爪印。'],
 tempo:['shield','iris',4,constellation+form('M68 24L34 65H54L44 99L96 47H72L82 24Z',sun,2.8)+line('M50 46L64 31',3,white)+paw(65,59,.75,'#ff9780')+sparkBurst(),'快到连影子都慢了半拍。'],
 click:['pillow','rose',1,line('M98 84Q75 28 43 40Q23 49 40 69',2.7)+line('M99 86L89 64',7,ink)+line('M99 86L89 64',3,sun)+kitty(57,82,.72,'milk')+circle(40,62,11,sea,2)+line('M31 64Q39 55 49 62M35 70Q38 62 49 65',1.6)+sparks(91,39),'轻轻一点，逮到一团毛线。'],
 mouse:['train','leaf',2,tile(26,35,76,46,15,plain)+line('M64 35V81',3)+kitty(49,60,.59,'ginger')+oval(83,59,11,17,white,2.1)+line('M83 48V54',3.6)+tile(37,77,54,24,6,sea)+digits(1000,64,89,.82)+circle(28,91,7,sun,2)+circle(100,91,7,sun,2),'一千个落点，连成一张地图。'],
 pair:['stamp','rose',2,tile(25,30,78,67,8,plain)+kitty(46,61,.66,'ink','sleep',-10)+kitty(82,61,.66,'ginger','sleep',10)+heart(64,76,1.12)+sparks(64,41,.8,coral),'今天两只爪子配合得真好。'],
 early:['arch','honey',1,circle(64,48,22,'#ff9362',2.4)+cloud(42,52,.82)+cloud(88,56,.89)+form('M34 95V75C16 56 45 45 64 53C83 45 112 56 94 75V95Q94 104 86 104H42Q34 104 34 95Z','#d68241')+kitty(64,80,.83,'ginger','sleep')+sparks(86,33),'早餐的香气飘到了键盘边。'],
 noon:['teapot','leaf',1,form('M88 46C124 26 120 83 88 73L90 62C110 69 112 39 90 56Z',white)+oval(58,99,44,9,plain,2)+kitty(58,55,1.04,'ginger')+form('M20 56H94Q96 99 57 96Q19 99 20 56Z',white)+toes(57,58,.96,sun)+paw(57,79,.55,sea),'午饭前，有只猫来敲杯子。'],
 sunset:['stamp','maple',1,sunset+tile(23,30,82,68,4,'none',2.5,plain)+sail(69,79,.54),'把落日寄给此刻的你。'],
 moon:['sky','dusk',1,constellation+crescent(60,55,1.58)+kitty(75,63,.65,'ink','sweet',13)+cloud(66,94,1.78)+star(87,40,.68),'月亮今天带了一位乘客。'],
 gaps:['pillow','snow',1,line('M31 28Q64 39 97 28M30 98Q64 87 98 98',2.4,white)+kitty(64,66,1.17,'ginger','sleep',-9)+toes(64,84)+line('M85 40h10l-10 10h10M76 31h6l-6 6h6',2.2),'把中午这一格留给午觉。'],
 three:['cat','leaf',1,kitty(64,68,1.12,'ink','sleep')+note(33,44,.72)+note(67,36,.59,white)+note(97,44,.72,coral)+toes(64,87,.87,night),'清脆的三拍，恰巧路过耳边。'],
 eight:['globe','iris',2,constellation+circle(64,57,39,'none',2.6,plain)+star(64,52,1.67)+note(38,64,.67,white)+note(89,46,.68,coral)+keys+tile(30,95,68,14,6,plain)+heart(64,101,.53),'在八个时刻遇见同一首歌。'],
 one:['arch','rose',1,dial(1,0)+heart(64,77,.48)+line('M29 104H99',3,plain),'分针绕了一圈，你还在这里。'],
 afternoon:['teapot','maple',2,oval(58,99,45,9,sun,2)+form('M86 45C125 32 117 83 87 74L87 63C109 72 109 43 87 56Z',sun)+form('M19 48H93Q97 98 57 96Q17 98 19 48Z',plain)+oval(56,48,37,10,'#92523d',2.4)+line('M47 37Q40 31 46 25M66 37Q72 31 67 24',3,white)+heart(56,74,1.1)+line('M29 78Q34 88 41 89',2.4,white),'咖啡慢慢凉了，阳光挪过半张桌子。'],
 allday:['train','dusk',3,constellation+tile(26,30,76,54,15,plain)+circle(45,56,14,sun,2.5)+tile(63,31,38,52,11,night)+crescent(82,57,.7)+line('M66 34V81',2.8)+circle(28,90,7,sun,2.5)+circle(100,90,7,sun,2.5)+tile(42,83,44,16,4,sea)+line('M51 91H77',3.5,plain),'从晨光出发，坐到月亮那一站。'],
 warm:['cat','leaf',1,kitty(64,63,1.27,'milk','sleep')+form('M33 81Q64 91 95 81L85 98Q64 108 43 98Z',sea)+heart(64,92,.98)+sparks(29,39)+sparks(96,39),'屋子安静下来，刚好五分钟。'],
 red:['berry','rose',1,red(64,65,1.64)+line('M64 50V69L79 78',4.1,white)+circle(64,69,4,sun,2)+sparks(27,43),'第一颗番茄，刚刚好。'],
 trio:['pillow','honey',2,form('M26 74Q21 89 41 91H87Q107 89 102 74Z','#cc7433')+form('M25 66H103L94 79L84 74L68 84L57 75L43 79L31 75Z',mint)+[-1,0,1].map(i=>red(64+25*i,64,.64)).join('')+form('M23 56C24 18 104 18 105 56Z',plain)+line('M40 44L44 42M60 37L64 36M80 41L84 43',2)+heart(64,54,.68),'把三段专注，叠成今日特餐。'],
 soup:['teapot','rose',3,oval(57,98,44,9,plain,2)+form('M18 53H98Q100 98 58 96Q16 98 18 53Z',sea)+oval(58,54,40,12,coral,2.3)+red(58,48,.91)+line('M83 52L100 28',6,ink)+line('M83 52L100 28',3,sun)+group(3,i=>star(39+20*i,78,.49,plain)),'六颗番茄，熬得足够香了。'],
 slow:['globe','lake',3,circle(64,56,38,night,2.4)+circle(64,56,33,'#3883ad',2,plain)+guppy(59,61,1.05)+guppy(77,40,.53,coral)+circle(40,49,4,white)+circle(46,39,2,white)+ripple(83)+tile(30,92,68,17,7,sun)+digits(90,64,100,.9),'专注的九十分钟，像潜进海里。'],
 pet:['cat','snow',1,kitty(64,65,1.48,'ginger','sleep')+toes(64,94,1.04)+heart(64,34,.78),'小猫悄悄往你的手心蹭。'],
 soft:['pillow','iris',2,heart(64,63,2.84,'#ff98a0')+kitty(64,65,.76,'ink','sleep')+line('M23 54H31L36 45L42 68L50 62M105 54H97L92 45L86 68L78 62',2.8,white)+sparks(83,87),'今天的呼噜声开到了最大。'],
 hook:['fish','lake',1,form('M28 69Q53 36 81 63L99 50Q105 58 99 67Q105 74 99 85L81 74Q53 99 28 69Z',sun,2.8)+circle(47,66,4,ink)+line('M61 58Q71 70 61 80',2.6)+circle(29,53,3,white)+circle(39,44,4,white)+heart(61,37,.64),'浮漂第一次沉了下去。'],
 pond:['tin','leaf',2,guppy(49,49,1,sun)+guppy(82,54,.87,white)+form('M23 57H105L95 99Q64 110 33 99Z','#dc934e')+tile(20,56,88,12,5,plain)+line('M31 56C36 9 92 9 97 56 M35 77H93M37 91H91 M50 69L52 100M78 69L76 100',2.8)+circle(64,86,14,plain,2)+digits(12,64,86,.91),'鱼篓装满，留一点水给月亮。'],
 lake:['arch','dusk',4,constellation+crescent(58,44,1.02)+star(83,40,.55)+grove+tile(19,76,90,30,5,'#409cba')+ripple(96)+sail(64,77,.84)+guppy(88,97,.49),'这座湖，记得每一回抛竿。'],
 balance:['shield','leaf',2,line('M64 32V92M33 49L95 41M49 96H79',4,plain)+star(64,32,.79)+red(39,67,.66)+guppy(87,65,.87)+line('M23 80Q39 86 55 80M71 76Q87 82 103 76',3.5,plain),'留一点认真，也留一点悠闲。'],
 duet:['stamp','maple',3,tile(24,29,80,69,5,plain)+oval(45,75,15,11,sun,1.5)+oval(83,75,15,11,night,1.5)+kitty(45,62,.711,'ginger','sweet',-6)+kitty(83,62,.711,'ink','smile',6)+tile(25,77,78,20,3,'#fff1ce',1.5)+toes(45,77,.6)+toes(83,77,.6,night)+line('M33 87H52M76 87H95',.82,'#d6ae61')+paw(64,87,.31,coral)+sparks(43,87,.74,'#d6ae61')+sparks(85,87,.74,'#d6ae61')+heart(64,44,.59),'咔嚓，刚好两只都看了镜头。'],
 wish:['letter','snow',2,grove+form('M17 54L64 82L111 54V107H17Z','#3483a8')+form('M17 106L56 75Q64 71 72 75L111 106Z',plain)+group(6,i=>place(64,59,1,line('M0 0V-26M-6 -20L0 -14L6 -20',4.1,white),i*60))+star(64,58,.62)+heart(64,94,.79),'等到一场雪，寄出一封信。'],
 dress:['tin','rose',2,line('M30 59C30 14 98 14 98 59',5.5,ink)+line('M30 59C30 14 98 14 98 59',2.5,plain)+kitty(57,58,.82,'milk')+line('M78 71L91 45',5,white)+circle(91,42,14,coral,2.2)+line('M82 44C81 29 103 31 99 45C96 54 84 47 92 40',3,plain)+tile(25,63,78,39,13,plain)+form('M26 70Q64 92 102 70L99 64H29Z',sun)+heart(64,83,.91),'糖果装好，小包挎上。出门啦。'],
 dream:['sky','iris',4,constellation+oval(56,43,6,19,white,2)+oval(71,43,6,19,white,2)+line('M56 31V48M71 31V48',3,'#ff9e9d')+oval(64,61,22,18,white,2.2)+circle(55,60,2.9,night)+circle(73,60,2.9,night)+heart(64,68,.39)+form('M26 65Q64 97 102 65C89 114 39 114 26 65Z',sun,2.4)+toes(64,77,.68)+star(94,51,.84)+star(38,92,.55),'月亮给晚来的客人留了个座位。']
};
function sparkBurst(){return sparks(34,72,1.18)+sparks(88,37)+sparks(80,84,.73,sun)}
const chapters={
 paw:keepsakes.start,
 sprout:['tin','leaf',1,sprout(64,57,1.46)+form('M25 58H103L94 94Q64 106 34 94Z',plain)+paw(64,78,.74,coral)],
 letter:['letter','lake',2,keepsakes.ten[3].replace(digits(10,64,54,1.3),paw(64,54,.79))],
 berry:['berry','rose',2,form('M63 46C17 23 23 79 63 95Q111 66 91 46Q83 38 63 46Z',coral)+sprout(64,42,.94)+group(6,i=>circle([44,57,68,81,55,68][i],i>3?74:59,2.6,plain))],
 fish:['fish','lake',3,keepsakes.hook[3]],
 moon:['sky','iris',3,keepsakes.moon[3]],
 orbit:['globe','dusk',4,constellation+circle(64,60,28,sun,2.4)+form('M87 41C135 26 92 80 37 82C3 84 30 58 38 54L36 63C17 84 95 58 93 46Z','#ed998f')+kitty(64,55,.72,'milk')+star(90,38,.65)],
 sun:['sun','maple',4,keepsakes.weekend[3]+branch(54,102,.84)+branch(74,102,.84,-1)+star(64,28,.85)]
};
const unseen=['lock','snow',0,line('M36 58V47C36 10 92 10 92 47V58',8,'#fff4dc')+tile(22,49,84,59,13,plain)+paw(64,78,1.04,'#94adbb')];
export const serial=id=>'MT · '+String(Object.keys(keepsakes).indexOf(id)+1).padStart(3,'0');
export const finishNames=['待发现','烤漆铜','鎏金珐琅','星钻珐琅','极光镀彩'];

// Jewellery work is kept separate from the ink silhouettes. The little
// flowers, stones and constellations are also used in the metal height mask.
const gilt='#d6ae61',jade='#6cb4a7',midnight='#142239',rose='#f5ccc9',ivory='#fffff6';
const jewel=(x,y,r=1,c='#b1f6ef')=>place(x,y,r,form('M0 -6L4.5 0L0 6L-4.5 0Z',c,1,gilt)+form('M0 -5V5L4 0Z','#2c7277',0));
const leaf=(x,y,r,angle,c=jade)=>place(x,y,r,form('M0 0Q-6 -5 0 -12Q6 -5 0 0Z',c,1,gilt)+line('M0 -1V-7',.6,gilt),angle);
const blossom=(x,y,r=1,c=rose)=>place(x,y,r,
  form('M-4 -3Q-4 -8 0 -8Q4 -8 4 -3Q8 -4 8 0Q8 4 4 4Q4 8 0 8Q-4 8 -4 4Q-8 4 -8 0Q-8 -4 -4 -3Z',c,1.1,gilt)+
  group(5,i=>place(0,0,1,line('M0 0V-3',.73,gilt)+circle(0,-3,.65,gilt),i*72))+circle(0,0,1.45,gilt),22);
const mirrored=body=>body+'<g transform="translate(128 0) scale(-1 1)">'+body+'</g>';
const wreath=mirrored(line('M59 112Q10 88 23 41Q24 22 53 22',1.4,gilt)+line('M37 93Q24 91 16 78M23 60Q29 51 24 34',.91,gilt)+
  leaf(50,106,1,-82)+leaf(46,104,.9,6)+leaf(34,93,.89,-80)+leaf(31,89,.94,12)+
  leaf(26,80,.94,-57)+leaf(23,68,.89,39)+leaf(23,58,.94,-40)+leaf(23,49,.72,60)+
  leaf(24,40,1.05,-32)+leaf(35,26,.87,98)+leaf(45,23,1,-22)+
  blossom(39,96,.68)+blossom(23,73,.73)+blossom(24,49,.62,plain)+blossom(32,29,.83)+blossom(46,20,.55,ivory));
const bow=mirrored(form('M64 27 C51 13 42 26 46 30 Q52 35 64 27Z',jade,1.3,gilt)+
    form('M62 28Q53 34 52 42L57 44Q57 36 64 29Z','#8ed2c6',1.3,gilt)+
    line('M49 28Q53 25 59 27',.8,gilt))+jewel(64,27,1.2,rose);
const comet=(x,y,r=1)=>place(x,y,r,
  form('M0 -12L2 -3L9 0L2 3L0 12L-2 3L-9 0L-2 -3Z',plain,.85,gilt)+form('M0 -10L1.5 -2L0 0L-1.5 2L-7 0L-1.5 -2Z',ivory,0)+line('M-4 -4L4 4 M-4 4L4 -4',.64,gilt));
function filaments(seed,count=19){
  let n=seed+1;
  const pick=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  return group(count,()=>circle(15+pick()*98,15+pick()*97,.25+pick()*.63,gilt));
}
const festival=filaments(14,36)+mirrored(line('M63 108Q15 90 27 42L51 26',.7,gilt))+
  // Continuous haunch, upturned tail and two paws resting over the ribbon.
  form('M73 76 C87 78 81 62 90 63 C97 64 91 83 78 85 L69 83 Z',ivory,1.26,gilt)+
  form('M55 64 C48 68 44 75 48 82 Q51 86 64 85 Q77 86 80 82 C84 75 80 68 73 64 Z',ivory,1.26,gilt)+
  line('M55 72 Q56 79 55 82 M73 72 Q72 79 73 82 M63.9 75V83',.92,gilt)+
  form('M52 63 Q64 65 76 63 L75 68 Q64 72 53 68Z',jade,1.05,gilt)+
  circle(64,70,2.5,plain,1.02,gilt)+line('M63 70.5H65M64 70.5V72',.54,'#84512b')+
  form('M49 52 Q47 42 50 42 Q52 41 57 46 Q64 44 71 46 Q77 41 79 42 Q81 43 79 52 C85 61 77 66 64 66 C51 66 43 61 49 52 Z',ivory,1.42,gilt)+
  form('M50.7 50L50.7 45.2L54.5 48ZM77.3 50L77.3 45.2L73.5 48Z','#efb3ae',0)+
  line('M54 55 Q56 57.9 58.4 55 M69.6 55 Q72 57.9 74 55',1.43,'#5c3f3d')+
  oval(53.2,58.4,2.15,.95,rose)+oval(74.8,58.4,2.15,.95,rose)+
  line('M61.6 59.1 Q62.5 60.8 64 59.1 Q65.5 60.8 66.4 59.1',.97,'#5c3f3d')+
  oval(64,57.85,.93,.52,'#99594e')+
  form('M39 79Q64 84 89 79L84 97Q64 105 44 97Z','#1c5e64',1.45,gilt)+
  digits(100,64,91.75,.75,plain)+
  [57.6,70.4].map(x=>oval(x,81.2,4.32,2.85,ivory,1.12,gilt)+line('M'+(x-1.3)+' 83.6v-1.36m2.6 0v1.36',.58,gilt)).join('')+
  comet(64,39,.6)+comet(41,49,.53)+comet(87,49,.53)+wreath+bow+comet(64,111,.64);
const race=filaments(51,54)+circle(64,65,44,'none',1.25,gilt)+circle(64,65,36,'none',.82,gilt)+
  // Celestial cat in a suspended gallop. The gaps go through the casting.
  form('M38 59 Q23 57 18 46 Q12 38 18 36 Q23 34 26 42 Q32 51 49 51 Q63 50 71 55 L74 54 Q72 48 73 38 Q73 35 76 36 Q82 39 86 42 Q88 41 92 42 L99 37 Q102 36 102 39 L101 47 Q108 51 108 58 Q108 68 96 70 Q89 72 84 70 L84 71 Q88 75 100 73 C118 69 114 83 97 82 Q86 85 72 76 Q59 71 49 78 Q38 87 31 81 L20 92 Q9 100 11 90 L24 71 Q29 65 35 69Z',ivory,1.85,gilt)+
  form('M75 39L82.5 44L76 48Z M95 43L100 39L99 45Z','#f2aea6',0)+
  line('M94 54Q96.8 50.2 100 53.6',1.48,'#54322d')+
  form('M104.3 57Q105.4 56.2 108 56.8L107 59.1Z','#ce7665',.46,'#bd6652')+
  line('M106.8 59Q106.4 62 103.8 61.2',.73,'#7e5051')+
  oval(93.6,58.2,2.8,1.24,rose)+
  line('M96 60Q89 58.3 82 58.8M96 62Q88 62.3 81 65 M96 64Q90 66 87 69',.68,'#94613e')+
  form('M75 54 Q77 64 86 70L82 72Q73 67 71 55Z',coral,1.2,gilt)+circle(79,70,2.6,sun,1,gilt)+line('M106 77Q108 78 107 80 M105 78Q106 79 105 81',.63,gilt)+
  line('M39 60L49 65L56 58L68 63M29 69L19 71 M24 76L13 79',1.2,gilt)+
  [39,49,56,68].map((v,i)=>circle(v,[60,65,58,63][i],1.6,gilt)).join('')+
  comet(63,21,1.04)+comet(38,95,.63)+comet(90,96,.66)+comet(64,107,1.2)+leaf(53,101,.84,-70)+leaf(75,101,.84,70);
const pagoda=(x,y,r=1)=>place(x,y,r,
  form('M-16 0V-25H16V0Z','#244569',1,gilt)+group(4,i=>tile(-15+i*8,-23,6,22,1,i===1?plain:'#46829a',.86,gilt))+
  line('M-18 -18H18 M-18 -20H18M-19 0H19 M-21 2H21',1.3,gilt)+
  form('M-25 -33Q-14 -27 -4 -40L0 -49L4 -40Q14 -27 25 -33Q21 -25 10 -25H-10Q-21 -25 -25 -33Z','#243251',1.4,gilt)+
  line('M-20 -30Q0 -25 20 -30M-10 -27L-5 -34M10 -27L5 -34M0 -30V-39',.90,gilt)+circle(0,-48,1.7,plain,.8,gilt)+
  line('M-20 -28V-20M20 -28V-20',.9,gilt)+circle(20,-21,1.9,coral,.9,gilt)+circle(-20,-21,1.9,coral,.9,gilt));
const tide=filaments(175,52)+circle(75,40,25,'#f3dfad',1.1,gilt)+circle(75,40,22,'none',.52,gilt)+
  form('M10 77L29 45L37 58L58 36L86 58L100 49L119 71V98H12Z','#21737d',1.22,gilt)+
  pagoda(33,81,.67)+pagoda(91,81,.70)+pagoda(60,75,.99)+
  form('M11 81 Q41 78 55 83T118 78 V118H11Z','#0b727e',1.25,gilt)+
  group(4,i=>line('M11 '+(84+i*6)+' q8 -4 17 0 t17 0 t17 0 t17 0 t17 0 t17 0',.72,gilt))+
  form('M23 92 Q57 97 86 88 Q82 101 49 102 Q32 102 23 92Z','#25304c',1.6,gilt)+
  line('M34 97Q51 102 75 95',.7,gilt)+
  form('M43 94Q40 84 47 81Q45 78 46 70L50 73H55L60 69 Q62 77 59 80 Q66 86 59 94Z',ivory,1.28,gilt)+
  line('M45 91 Q37 92 38 85 M57 87L75 68Q96 68 96 98',1.4,gilt)+
  comet(96,98,.46)+comet(31,43,.49)+comet(87,29,.53)+line('M27 110H101',1,gilt);
const luna=filaments(278,59)+circle(64,64,46,'none',1.23,gilt)+
  form('M37 31C8 79 70 118 100 69Q117 101 69 108C20 114 2 47 37 31Z','#ffd78a',1.55,gilt)+
  comet(36,30,.93)+comet(88,35,1.04)+comet(94,56,.61)+
  form('M49 82 Q38 73 52 66 Q43 57 54 50 Q40 23 50 24 Q56 23 62 47 L65 47Q66 18 75 24 Q81 29 73 50 Q86 60 73 67 Q82 76 73 82Z',ivory,1.46,gilt)+
  line('M50 29L56 46M73 29L69 46',1.8,rose)+circle(58,58,1.65,ink)+circle(70,58,1.65,ink)+
  line('M62 60Q63 62 64 60 Q65 62 66 60',1.05,ink)+comet(64,73,.84)+
  form('M21 86Q24 76 35 80Q41 68 55 82Q65 79 72 85Q78 77 88 79Q94 67 106 74L112 88Q85 93 71 93L27 90Z','#9fc6db',1.5,gilt)+
  line('M25 86Q34 82 40 86Q48 76 59 87H74M77 85Q88 79 94 84',.87,gilt)+
  leaf(35,97,.84,-40)+leaf(88,103,.9,67)+blossom(42,96,.69)+blossom(82,101,.79)+comet(64,108,1.21);
const deluxe={
 hundred:{scene:festival,colors:['#101326','#172035','#222e47','#33425e'],
 cut:'M12 32 Q10 26 19 27 Q25 30 31 23 Q35 17 42 18 Q48 11 54 17 L60 10 Q64 6 68 10 L74 17 Q80 11 86 18 Q93 17 97 23 Q103 30 109 27 Q118 26 116 32 L114 58 Q123 73 111 82 Q111 88 103 90 L93 102 Q66 121 64 121 Q62 121 35 102 L25 90 Q17 88 17 82 Q5 73 14 58 Z'},
 tempo:{scene:race,colors:['#1c2643','#233760','#3f5b87','#667ca4'],
 cut:'M56 16 L61 9 Q64 5 67 9 L72 16 Q108 19 112 50 Q123 62 114 74 Q119 88 105 88 Q95 108 71 113 L67 120 Q64 124 61 120 L57 113 Q36 110 23 94 Q6 105 9 87 L15 75 Q8 68 15 55 Q6 26 25 33 Q36 19 56 16 Z',
 holes:['M30 38Q45 24 55 30L57 42Q40 49 30 38Z','M70 30Q80 26 91 35L86 38Q79 32 70 33Z','M45 87Q55 79 59 82L58 100Q49 98 45 87Z','M70 83Q77 83 84 88L70 100Z']},
 lake:{scene:tide,colors:['#172142','#193553','#304c75','#32547a'],
 cut:'M14 53 Q17 49 21 51 L34 39 Q33 22 51 24 L58 12 Q61 6 65 12 L70 14 Q92 5 104 39 Q109 50 115 52 Q120 56 114 69 L116 100 Q118 116 95 113 L33 113 Q10 116 12 100 L14 69 Q7 57 14 53 Z'},
 dream:{scene:luna,colors:['#1e1437','#483867','#615281','#62769d'],
 cut:'M27 32 Q31 22 38 23 Q63 5 83 22 Q90 17 96 26 Q121 49 113 71 Q123 81 112 91 L102 94 Q94 114 74 113 L66 121 Q64 122 61 120 L54 113 Q25 108 16 86 Q5 55 27 32 Z',
 holes:['M81 45Q93 48 86 67L81 73Q78 70 81 63Z','M36 44Q35 54 40 61L45 69Q29 75 36 44Z']}
};
// A separate die for each collection. Appending keeps earlier serials intact.
const flare=(x,y,r=1)=>place(x,y,r,form('M0 -11L2 -2L9 0L2 2L0 11L-2 2L-9 0L-2 -2Z',ivory,1,gilt));
const sprig=mirrored(leaf(41,91,1.34,-59)+leaf(33,85,1.3,-13,mint)+leaf(46,96,1.14,4)+blossom(42,94,.86));
const deck=(x,y,c)=>place(x,y,1,circle(0,0,23,night,1.6,gilt)+circle(0,0,19,'none',1,gilt)+circle(0,0,14,'none',1,gilt)+circle(0,0,8,c,1.4,gilt)+circle(0,0,2,night));
const rosette=(x,y,s=1)=>place(x,y,s,group(8,i=>place(0,0,1,oval(0,-10,4,8,ivory,1.2,gilt),i*45))+circle(0,0,6,sun,1.2,gilt));
const caramel='#cb7339', raspberry='#cf3355',azure='#3376a5';
Object.assign(keepsakes,{
 'set-circus':['arch','dusk',3,
    flare(33,45,.94)+flare(93,42,.95)+line('M64 41V17',2,gilt)+form('M64 17L84 23L64 30Z',coral,1.7,gilt)+
    form('M28 62L64 32L100 62V98H28Z',raspberry)+form('M40 61L64 32L88 61V98H40Z',plain)+
    form('M51 62L64 31L77 62V96L64 78L51 96Z',coral)+form('M48 98L64 65L80 98Z',midnight)+
    group(5,i=>place(24+i*16,60,1,form('M0 0H16V5Q8 19 0 5Z',i%2?ivory:sun,1.6,gilt)))+
    kitty(64,86,.418,'ginger','sleep')+tile(25,97,78,6,3,sun)+star(64,45,.55),'红幕升起，今天的快乐由你开场。'],
 'set-block':['train','maple',4,star(64,28,.79)+mirrored(flare(36,36,.75))+
   tile(18,46,92,50,9,midnight,2,gilt)+deck(41,71,coral)+deck(87,71,sea)+
   tile(54,54,20,31,4,caramel,1,gilt)+group(3,i=>tile(57+i*5,59,3,20,1,sun,0))+
   mirrored(line('M20 53L41 65L64 85',2.2,gilt))+circle(64,87,13,night,3,gilt)+paw(64,87,.43,sun)+mirrored(jewel(40,103,.85)),'鼓点穿过街区，留下两枚小爪印。'],
 'set-idol':['wing','iris',4,flare(64,24,.87)+mirrored(blossom(43,41,.82)+jewel(31,63,1.1)+flare(90,73,.89))+
    place(63,64,1,form('M-10 -6H10L5 33H-5Z',rose,1.7,gilt)+circle(0,-11,18,midnight,2.3,gilt)+
      circle(0,-11,14,'none',1,gilt)+star(0,-11,.9)+line('M-7 11H7M-6 15H6',1.8,gilt)+
      line('M0 33Q-4 50 16 48Q34 46 25 27',2,gilt),21)+note(78,82,.73,ivory),'为谢幕后舍不得散场的人，再唱一首。'],
 'set-wave':['globe','lake',3,cloud(42,42,.72)+circle(81,42,12,sun,2,gilt)+sail(64,59,1.29)+ripple(84)+
    form('M29 91Q62 83 99 91L107 103H21Z',midnight)+guppy(62,97,.63,sea)+mirrored(jewel(38,96,.62)),'留一阵风，送下一次出航。'],
 'set-campus':['book','honey',2,book+line('M69 42V74L76 69L83 74V42',3,raspberry)+kitty(63,53,.95,'ink','sleep')+
    form('M21 62Q50 55 64 70Q82 54 107 61V95Q82 90 64 103Q47 91 21 96Z',plain)+line('M64 70V102M32 70L51 74M32 77L51 81M32 84L44 87',2,gilt)+
    sprout(85,87,.62)+toes(64,65,1,white),'夹在第七页的叶子，替你记住了秋天。'],
 'set-cake':['berry','rose',3,oval(66,91,36,9,raspberry,1.8,gilt)+
    form('M35 82L43 48H83L93 82Q67 96 35 82Z',coral)+form('M38 70Q64 81 91 69L89 60Q65 69 41 61Z',plain)+
    form('M41 48C43 34 84 33 86 48Q91 63 80 61Q77 55 70 59Q65 64 60 58Q52 54 47 60Q36 61 41 48Z',ivory)+
    red(62,38,.669)+heart(64,76,.6,raspberry)+mirrored(flare(29,58,.716)+blossom(38,94,.74)),'给草莓多加一勺奶油。'],
 'set-night':['cat','dusk',3,crescent(70,57,1.72)+star(85,43,.937)+kitty(55,78,.95,'ink','sleep',-12)+
    mirrored(flare(36,49,.819)+jewel(26,65,.69))+sprig,'夜色刚好，散步到下一盏路灯。'],
 'set-choir':['sun','honey',4,circle(64,64,36,midnight,2.2,gilt)+group(12,i=>place(64,64,1,leaf(0,-37,.86,0,ivory),i*30))+
    mirrored(form('M64 64Q48 55 28 45Q22 61 35 66Q29 76 44 77Q44 85 64 89Z',ivory,1.7,gilt)+line('M32 57Q36 63 47 66M36 68Q38 71 47 74',1.5,gilt))+
    oval(64,42,15,4,'none',2.4,gilt)+star(64,70,1.25,sun)+jewel(64,71,.82,ivory),'只要抬起头，今天也有一束光。'],
 'set-snow':['stamp','snow',3,skyMail()+tile(28,43,72,50,5,raspberry)+
    form('M28 44L64 76L100 44Z',ivory)+mirrored(line('M30 90L53 66',2,gilt))+circle(64,70,12,midnight,2,gilt)+
    frost(64,70,8)+mirrored(frost(33,31,7)+leaf(45,97,1.28,-73,jade)),'暖意已寄出，请查收。'],
 'set-meadow':['sun','leaf',2,arc(38)+group(6,i=>place(64,64,1,leaf(7,-19,1.89,17,i%2?mint:jade),i*60))+
   rosette(64,64,1.51)+mirrored(blossom(27,52,.87)+blossom(38,90,.737)+flare(46,27,.52)),'今天路过的花园，雏菊开得正好。'],
 'set-pilot':['shield','maple',3,mirrored(place(64,62,1,line('M0 13V-35',3,gilt)+
      group(4,i=>group(3,j=>tile(-7*(i+1),-34+j*7,7,7,0,(j+i)%2?ivory:midnight,.4,gilt))),-34))+
    tile(32,62,64,23,8,midnight,2,gilt)+form('M42 82L50 63H78L87 82Z',raspberry)+
    mirrored(oval(46,80,8,5,plain,1,gilt))+star(64,76,1)+jewel(64,98,1.01),'最后一个弯道也漂亮地过了。'],
 'set-bakery':['tin','honey',3,tile(25,42,78,57,12,midnight,2,gilt)+
    group(5,i=>place(24+i*16,30,1,form('M0 0H16V16Q8 29 0 16Z',i%2?white:raspberry,1.7,gilt)))+
    form('M35 84Q31 70 45 67Q49 57 62 63Q77 56 82 66Q94 66 93 82Q68 96 35 84Z',caramel)+
    form('M49 67Q55 57 62 63Q72 55 82 66L76 83L64 86L51 82Z',sun)+
    line('M58 69L59 76M69 66L70 74',2.4,ivory)+mirrored(flare(37,61,.602))+heart(64,32,.76),'把刚出炉的香气，分给早起的你。'],
 'set-mist':['sky','iris',4,constellation+arc(38)+
    form('M20 71C47 13 72 94 107 27Q101 78 83 77Q39 55 20 94Z',jade,1.9,gilt)+
    form('M20 80C49 35 70 94 109 39Q82 97 59 79Q41 67 20 92Z','#9874c1',1.45,gilt)+
    form('M16 96L40 69L54 84L69 58L104 95Z',midnight,1.9,gilt)+form('M58 77L69 58L85 75L73 70L68 76L63 71Z',ivory,1,gilt)+flare(58,36,1.1)+jewel(89,36,.918),'把这一刻的极光收进口袋。'],
 'set-lemon':['arch','lake',2,mirrored(group(3,i=>place(32+i*9,49-i*9,1,line('M2 -4L-1 4',2.4,plain))))+
   line('M64 42V91 Q64 101 74 99Q82 97 80 91',4.4,ink)+
   form('M25 74Q28 43 64 43Q101 44 103 74Q89 67 81 74Q65 67 48 74Q39 67 25 74Z',sun)+
   form('M48 74Q49 53 64 43Q79 53 81 74Q64 67 48 74Z',ivory)+leaf(64,43,1.07,53)+mirrored(blossom(34,94,.95)),'雨点落在伞面，替小路打拍子。'],
 'set-paper':['wing','snow',3,mirrored(flare(31,57,.81)+jewel(45,45,.87))+
   form('M42 87L22 56L44 65L73 25L77 60L104 42L92 73L61 96Z',ivory)+
   form('M42 87L58 61L73 25L61 74L92 73L61 96Z',coral)+form('M44 65L61 74L61 96Z',rose)+
   form('M75 66L94 42L101 43L122 61L98 53L89 72Z',ivory)+circle(96,49,1.9,ink)+blossom(38,89,.867),'一个折痕，一句愿望。'],
 'set-soda':['pillow','lake',2,mirrored(circle(30,50,6,ivory,1,gilt)+circle(36,36,3,plain)+flare(31,80,.82))+
   line('M65 60L78 26L94 30',4.3,raspberry)+form('M38 44H90L81 95Q66 103 47 95Z',ivory)+
   form('M42 57Q53 50 67 57Q77 61 87 55L81 95Q66 103 47 95Z',sea)+circle(46,46,13,sun,1.6,gilt)+
   group(6,i=>place(46,46,1,line('M0 0V-10',1.3,ivory),i*60))+paw(65,74,.76,plain),'咕噜一声，夏天醒啦。']
});
function frost(x,y,r){return place(x,y,r/8,group(6,i=>place(0,0,1,line('M0 0V-8M-2 -7L0 -5L2 -7',1.45,ivory),i*60)))}
function skyMail(){return mirrored(sparks(51,34,1.1)+jewel(24,79,.82))}

export function design(id,secret=false,stage=0){
  const [shape,tone,grade,scene,story]=secret?unseen:stage?chapters[id]||chapters.paw:keepsakes[id]||unseen;
  const hero=(!secret&&!stage&&deluxe[id])||{};
  const colors=hero.colors||tones[tone];
  const gems=stage?tile(41,93,46,16,8,colors[0],2,sun)+group(3,i=>place(51+i*13,101,1,form('M0 -5L5 0L0 5L-5 0Z',i<stage?plain:colors[1],.9,sun))):'';
  return {id,cut:hero.cut||cuts[shape],holes:hero.holes||[],colors,grade,scene:(hero.scene||scene)+gems,story,stage,hero:!!hero.scene};
}
let nonce=0;
const metal=['#a4661d','#deaf5a','#fff6b9','#b67a2b','#f6c86a','#ffefae','#ca8b38','#ffd074','#874b15'];
const vermeil=['#b47029','#fbd986','#ffefa4','#f0bc61','#fdedaf','#ffdc7a','#c48c35'];
function ramp(id,stops,xy='x1="0" y1="0" x2=".15" y2="1"'){
  return '<linearGradient id="'+id+'" '+xy+'>'+stops.map((c,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
}
// Fine gold partitions bound the enamel pools. Keep facial expressions dark
// so a 56px thumbnail stays readable. Generate a matching relief map for 3D.
function partitions(art,metal,full) {
  const reduce=full ? .63:.75;
  return art.scene.replace(/<(path|rect|circle|ellipse) [^>]*\/>/g,tag=>{
    if(!art.grade)return tag;
    tag=tag.replace('fill="'+gilt+'"','fill="'+metal+'"');
    const size=Number(/stroke-width="([.\d]+)"/.exec(tag)?.[1]);
    if(!size)return tag;
    if(tag.includes('stroke="'+gilt+'"'))return tag.replace('stroke="'+gilt+'"','stroke="'+metal+'"');
    if(!tag.includes('stroke="'+ink+'"'))return tag;
    const closed=!tag.includes('fill="none"');
    if(!closed&&size<=3||closed&&tag.includes('fill="'+ink+'"'))return tag;
    const w=Math.max(1,size*reduce);
    const key='stroke-width="'+size+'"';
    const trim=tag.replace(key,'stroke-width="'+w+'"').replace('stroke="'+ink+'"','stroke="'+metal+'"');
    // A hairline of antiqued bronze keeps ivory and yellow adjacent pools distinct.
    return tag.replace(key,'stroke-width="'+(w+(full ? .58:1.05))+'"').replace('stroke="'+ink+'"','stroke="#73461b"')+trim;
  });
}
export function illustration(art,muted=false,full=false,mask=false){
  const {cut,scene,grade,colors:[dark,middle,light,bright],holes}=art;
  const id='mtCasting'+(++nonce), use=n=>'url(#'+id+n+')';
  const border=use('metal'),goldwire=use('wire');
  const all=cut+' '+holes.join(' ');
  const defs='<defs>'+ramp(id+'metal',metal,'x1="0" x2="0.65" y2="1"')+
    ramp(id+'wire',vermeil,'x1="0" x2=".36" y2="1"')+
    ramp(id+'bg',[art.hero?bright:light,art.hero?light:middle,middle,dark])+
    '<clipPath id="'+id+'crop"><path clip-rule="evenodd" d="'+all+'"/></clipPath></defs>';
  const trim=art.hero||full?3.4:4.8;
  const pierced=holes.map(d=>line(d,1.65,border)).join('');
  const detail=grade>=2&&!art.hero?filaments(id.length+scene.length%57,full?25:6).replaceAll(gilt,goldwire):'';
  let face='<g clip-path="'+use('crop')+'">'+form(cut,use('bg'),0)+detail+partitions(art,goldwire,full)+
    line(cut,trim+3.2,'#795021')+line(cut,trim+2.5,goldwire)+line(cut,trim+1.10,'#855824')+
    '</g>'+line(cut,trim+.65,'#83562d')+line(cut,trim,border)+pierced;
  if(mask)face=face.replace(/(stroke|fill)="([^"]+)"/g,(t,k,v)=>v==='none'?t:k+'="'+(v===border||v===goldwire?'#fff':'#000')+'"');
  const relief=full?'':'<g transform="translate(.4 2.3)">'+line(cut,trim+1.66,'#955f28')+line(cut,trim-.35,border)+'</g>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" aria-hidden="true" class="enamel'+(muted?' veiled':'')+'" stroke-linecap="round" stroke-linejoin="round"'+(full?' width="1024" height="1024"':'')+'>'+defs+relief+face+'</svg>';
}
export function medal(tier,stars=1,muted=false) {
  return illustration(design(tier.id,false,stars||1),muted);
}
export function pin(b,hidden=false) {return illustration(design(b.id,hidden),hidden);}
