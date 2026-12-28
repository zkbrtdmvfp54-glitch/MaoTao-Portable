// Original enamel drawings on a 128-unit die. No external images or fonts.
// Each gold wire is also painted into a second, monochrome relief channel.
const PastureEnamel=(()=>{
  const G='@wire',D='#723f22',cream='#fff8db',white='#fffdf0',night='#263036';
  const line=(d,w=1.25,s=G)=>path(d,'none',w,s);
  const inks=(f,w,s)=>' fill="'+f+'"'+(w?' stroke="'+s+'" stroke-width="'+w+'"':'');
  const path=(d,f,w=1.2,s=G)=>'<path d="'+d+'"'+inks(f,w,s)+'/>';
  const oval=(x,y,a,b,f,w=1.1,s=G)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+inks(f,w,s)+'/>';
  const dot=(x,y,r,f,w=1.1,s=G)=>oval(x,y,r,r,f,w,s);
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const group=(tr,draw)=>'<g transform="'+tr+'">'+draw+'</g>';
  const pos=(x,y,k,draw,rot=0)=>group('translate('+x+' '+y+') rotate('+rot+') scale('+k+')',draw);
  const both=draw=>draw+group('translate(128 0) scale(-1 1)',draw);
  const mark=(text,y,k,f=cream)=>'<text x="64" y="'+y+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+k+'" font-weight="bold"'+inks(f,0,'')+'>'+text+'</text>';
  const drop=(x,y,r)=>pos(x,y,r,path('M0-1.48Q.16-.18 1.15 0Q.14.16 0 1.48Q-.18.18-1.15 0Q-.18-.16 0-1.48Z',cream,.16),6);
  const heart=(x,y,k,c='@ruby',angle=0)=>pos(x,y,k,path('M0 5C-13-3-5-9 0-4C6-10 12-2 0 5Z',c,1),angle);
  const blossom=(x,y,k,c=white,r=0)=>pos(x,y,k,repeat(5,i=>group('rotate('+72*i+')',oval(0,-4.65,2.97,4.15,c,.82)))+dot(0,0,2.57,'#ffb336',.74),r);
  const leaf=(x,y,k,a=0,col='@green')=>pos(x,y,k,path('M0 0Q-8-9 2-16Q9-5 0 0Z',col,1.1)+line('M0 0L.8-9',.73,'#ffefae'),a);
  const sprig=(x,y,k,a=0)=>pos(x,y,k,
    line('M0 1Q-3-11 5-18',4.1)+line('M0 1Q-3-11 5-18',2.15,'#47943c')+
    path('M0-10Q-15-7-19-21Q-3-24 0-10Z','@lime',1.23)+
    path('M2-14Q4-30 24-28Q21-10 2-14Z','@green',1.3)+line('M-13-18L0-10M3-14L18-24',.99,'#fff0a1'),a);
  const bell=(x,y,k)=>pos(x,y,k,
    path('M-2-6V-8Q0-10 2-8V-6','@gold',1)+
    path('M-5-1Q-5-8 0-7Q5-8 5-1Q8 6 0 7Q-8 6-5-1Z','@gold',1.22)+
    dot(0,2.1,1.13,D,0)+line('M0 2L0 6M-5-.6H5',.95,D)+oval(-2.2,-3.9,.92,1.51,white,0));
  const puff='M-33 0C-37-8-31-16-26-16Q-24-26-15-24Q-9-33-1-28Q7-34 14-26Q24-27 26-18Q37-15 33-5Q40 2 34 9Q35 19 25 21Q22 29 14 27Q8 34 0 30Q-7 35-14 28Q-24 29-26 20Q-36 19-34 9Q-41 3-33 0Z';
  const forelock='M-19-8C-24-14-17-21-11-20Q-6-26 1-22Q8-26 13-19Q21-18 20-10Q21-4 15-3Q12 2 6-1Q0 5-6-1Q-14 2-16-4Q-20-4-19-8Z';
  function lamb(x,y,z,kind='open',angle=0){
    const ear=path('M-13-11 C-18-12-20-9-27-6 C-37-2-32 5-24 4Q-15 3-13-11Z','@coal',1.38);
    const soft=path('M-17-8 C-15-16 17-16 17-6 C18 5 24 18 11 21Q0 24-11 21C-23 17-17 5-17-8Z','@coal',1.32);
    const eyes=kind==='sleep'?line('M-12 7Q-8 11-4 7M4 7Q8 11 12 7',1.65,white):
      kind==='happy'?line('M-12 8Q-8 2-4 8M4 8Q8 2 12 8',1.63,white):
      oval(-7.67,7,4.05,3.81,'none',1.4,white)+(kind==='wink'?line('M4 8Q8 2 12 8',1.55,white):oval(7.67,7,4.05,3.81,'none',1.4,white));
    return pos(x,y,z,path(puff,'@wool',1.65)+
      line('M-26-12Q-25-19-17-18M19 18Q26 17 27 11M-24 9Q-26 13-21 16',1.35,'#e4cfa1')+
      ear+group('scale(-1 1)',ear)+soft+path(forelock,'@ivory',1.31)+
      eyes+path('M-2 11Q0 10 2 11Q2 12.3 0 12.9Q-2 12-2 11Z','#ffb9aa',0)+
      line('M0 12.2V13Q0 14.5-2.3 15M0 13Q0 14.5 2.3 15',.91,'#ffdbcb')+
      (kind==='happy'||kind==='wink'?oval(-12.4,11.4,2.7,1.35,'#f48e77',0)+oval(12.4,11.4,2.7,1.35,'#f48e77',0):''),angle);
  }
  const hoof=(x,y,z,a)=>pos(x,y,z,path('M-4-4Q0-7 4-4L4 2Q3 7-1 6Q-5 6-4-4Z','@coal',1.3),a);
  const cloud=(x,y,z)=>pos(x,y,z,path('M-15 5Q-22 1-16-5Q-13-9-7-7Q1-20 8-7Q18-9 17-1Q22 5 14 6H-14Z','@ivory',1.22));
  const cap=(n,inner=12,amp=4,r=50,cy=64)=>{
    const points=Array.from({length:n*2},(_,i)=>{
      const t=i*Math.PI/n-Math.PI/2,d=r+(i%2?-inner:amp);
      return [64+Math.cos(t)*d,cy+Math.sin(t)*d];
    });
    const middle=(p,q)=>p.map((v,i)=>((v+q[i])*.5).toFixed(3)).join(' ');
    return 'M'+middle(points.at(-1),points[0])+points.map((p,i)=>'Q'+p.map(v=>v.toFixed(3)).join(' ')+' '+middle(p,points[(i+1)%points.length])).join('')+'Z';
  };
  const dots=(x,y,r,n,size=.88)=>repeat(n,i=>dot(x+r*Math.cos(i*Math.PI*2/n),y+r*Math.sin(i*Math.PI*2/n),size,'@gold',0));
  const rayWheel=(x,y,r,n)=>pos(x,y,1,repeat(n,i=>group('rotate('+(360*i/n)+')',path('M-2.4-'+r+' L0 0L2.4-'+r+'Z','#fffbce2b',0))));
  const cuts={
    first:'M37 29C27 25 26 13 30 10Q52 5 62 20C71 3 95 4 101 8Q104 20 93 30Q107 30 109 46C123 50 126 68 117 76Q122 93 107 98Q101 112 86 110C81 122 47 122 42 110Q25 113 21 98Q5 93 11 77C0 65 8 50 19 47Q23 30 37 29Z',
    weekend:'M18 55C16 43 18 33 34 31Q29 13 46 15Q55 5 68 13Q82 6 87 19C99 16 108 34 101 49Q123 47 121 69Q120 87 98 91L95 96Q117 95 110 106C103 119 27 122 13 108Q5 98 27 95Q14 79 12 64Q9 57 18 55Z',
    three:'M63 20C87-6 107 18 100 39C125 38 131 72 109 81C124 107 90 124 70 106Q64 122 53 119Q47 118 47 111C24 122 2 105 18 82C-4 72 4 38 30 38C19 17 45-3 63 20Z',
    rainbow:'M11 64Q13 11 64 10Q115 12 117 64C128 70 124 91 111 94Q109 107 92 106Q85 117 72 113Q64 121 55 113Q42 119 35 106Q20 107 17 94C1 90 1 71 11 64Z',
    letter:'M15 15Q22 20 29 14Q36 20 43 14Q50 20 57 14Q64 20 71 14Q78 20 85 14Q92 20 99 14Q106 20 113 15L118 20Q111 27 118 34Q111 41 118 48Q111 55 118 62Q111 69 118 76Q111 83 118 90Q111 97 118 105L112 112Q106 106 99 113Q92 106 85 113Q78 106 71 113Q64 106 57 113Q50 106 43 113Q36 106 29 113Q22 106 15 112L9 105Q16 97 9 90Q16 83 9 76Q16 69 9 62Q16 55 9 48Q16 41 9 34Q16 27 9 20Z',
    moon:'M62 9C94 5 119 29 116 57Q128 73 114 84Q116 98 101 101Q95 115 77 111Q66 124 51 114Q37 118 32 107Q16 106 17 93Q4 88 11 70C4 33 32 9 62 9Z',
    balloon:'M40 14Q32 13 26 24C12 29 12 51 20 60Q3 56 7 79Q10 94 33 91Q31 108 47 109Q65 127 80 109Q99 107 95 89C120 98 129 74 113 63L106 61Q121 34 101 24Q95 13 85 14Q64 1 40 14Z',
    garden:cap(12,4,8,52),
    lion:'M49 16Q52 8 64 8Q77 8 80 16Q100 1 112 19Q120 31 111 42Q123 51 117 68Q128 84 109 91Q108 110 91 109Q80 121 64 116Q45 121 36 110Q20 110 19 92Q3 88 11 70Q4 51 16 42Q6 29 17 16Q31 2 49 16Z',
    daily:'M45 14Q64 3 83 14L108 27Q117 32 117 43L117 80Q117 92 107 99L76 116Q64 123 52 116L20 99Q11 93 11 80V43Q11 32 20 27Z'
  };
  const tones={
    meadow:['#076057','#1eb397','#c5f696'],coffee:['#672837','#c15533','#ffb645'],
    mint:['#075449','#279d61','#a5e797'],sky:['#2267a5','#61b7df','#c7f5e9'],
    letter:['#4e397d','#8979cb','#ffdfb1'],night:['#292157','#4e58a4','#ab94e5'],
    coral:['#932e45','#f04d4f','#ffbd6d'],rose:['#a22d58','#fa83a0','#ffeabf'],
    royal:['#761427','#de282f','#ff9d37'],dew:['#126480','#419fa0','#c4efbf'],
    pink:['#b34269','#ff8e84','#ffddd0'],gold:['#bd662c','#ffa634','#ffe695']
  };
  const tonesById={first:'meadow',weekend:'coffee',three:'mint',rainbow:'sky',letter:'letter',moon:'night',balloon:'sky',garden:'rose',lion:'royal',sprout:'meadow',apple:'coral',leaf:'mint',wing:'letter',rotor:'sky',berry:'pink',night:'night'};
  const petals=(x,y,n,k,color)=>pos(x,y,k,repeat(n,i=>group('rotate('+360*i/n+')',path('M0-27Q-20-38-8-46Q0-53 8-46Q20-38 0-27Z',color,1.12))));
  const sunshine=(x,y,r)=>pos(x,y,r,repeat(10,i=>group('rotate('+36*i+')',line('M0-9V-11',1.6)))+dot(0,0,6.8,'#ffc745',1.3));
  const bladeWheel=(x,y,k)=>pos(x,y,k,
    path('M-2 15V0H2V15Z','@gold',.85)+
    path('M0 0Q-18-8-28-4Q-32 6 0 1Z','@lime',1.1)+path('M0 0Q18 9 28 4Q33-6 0-1Z','@lime',1.1)+
    path('M-26-4Q-32-3-27 1L-20 2L-20-5Z','@ruby',.85)+path('M26 4Q31 1 27-1L20-2L20 5Z','@ruby',.85)+dot(0,0,4.2,'@ruby',1.2),-7);
  const apple=(x,y,k)=>pos(x,y,k,
    path('M0-5Q1-13 5-17','none',2.65)+path('M1-10Q-3-20-12-16Q-8-8 1-10Z','@green',1.1)+
    path('M0-7C-17-15-19 11-6 14Q-1 16 0 14Q5 17 10 12C20-1 10-14 0-7Z','@ruby',1.23)+
    line('M-9 0Q-8-4-5-4',1.8,cream),10);
  const moth=(x,y,k,a)=>pos(x,y,k,
    repeat(2,i=>group(i?'scale(-1 1)':'',path('M0 0C-8-17-23-18-14-4Q-12 0-9 0C-21 8-7 17 0 2Z','@sun',1.34)+path('M-2 0Q-6-8-11-8Q-11-3-2 0Z','@ruby',.95)+dot(-9,5,1.8,'@rose',.7)))+
    oval(0,0,1.7,6,'@coal',.81)+line('M0-4Q0-9-3-10M0-5Q0-9 3-10',.95),a);
  const berry=(x,y,k,a)=>pos(x,y,k,
    path('M0 14Q-19 0-10-8Q0-14 10-8Q19 0 0 14Z','@ruby',1.2)+
    path('M0-7Q-4-3-7-5L-5-8L-11-11Q-4-13-2-11Q-1-16 3-16L3-11Q10-14 11-11L6-8L8-5Q4-4 0-7Z','@green',1.07)+
    [[0,6],[-4,1],[5,1],[0,-3],[-7,-3],[7,-3]].map(([x,y])=>oval(x,y,.72,1.14,'#fff1a6',0)).join(''),a);
  const crescent=(x,y,k,rot=0)=>pos(x,y,k,path('M6-28C-32-32-42 21-5 28Q18 34 29 11C1 26-19-10 6-28Z','@moon',1.9),rot);
  const art={
    first:()=>rayWheel(64,67,63,24)+
      lamb(64,70,1.36)+sprig(63,40,1.04,-3)+
      both(leaf(43,104,.78,-74)+leaf(43,104,.89,-29,'@lime')+blossom(37,98,.71,cream,-16))+
      path('M47 104Q64 100 81 104Q65 115 47 104Z','@ruby',1.32)+bell(64,106,1.25),
    weekend:()=>rayWheel(60,55,57,16)+
      oval(61,102,42.3,10.3,'@gold',1.42)+oval(61,101,37,7.4,'#d96238',.9)+
      path('M88 55C127 40 129 89 86 85L89 76C112 77 117 54 89 64Z','@ivory',1.82)+
      oval(57,58,42,12,'#b36a3c',2.25)+oval(57,58,37,8,'#743530',.91)+
      lamb(58,46,.97,'happy',-8)+
      path('M16 61C23 111 89 117 98 61Q57 76 16 61Z','@ruby',1.97)+
      line('M23 68Q59 82 91 68M35 91Q57 99 79 91',1.25,'#ffd57e')+
      hoof(37,65,1.12,16)+hoof(74,66,1.12,-12)+
      line('M38 86Q58 71 78 86',.92)+both(drop(43,83,1.7))+
      blossom(57,82,1.08,cream,26)+drop(90,36,4.2)+drop(34,27,2.41),
    three:()=>repeat(3,i=>group('translate(64 64) rotate('+120*i+')',
      path('M0-2C-60-37-26-69 0-41C30-69 54-36 0-2Z','@green',1.89)+
      line('M0-2V-33M0-22L-14-34M0-17L16-32',1.18,'#e6f371')))+
      line('M65 79Q65 100 52 113',6.1)+line('M65 79Q65 100 52 113',3.7,'#397b49')+
      both(drop(22,57,3.9)+blossom(34,89,.71,cream,5))+
      lamb(64,64,.926,'wink',-6)+blossom(84,41,.93,'@sun',8)+leaf(89,44,.76,58)+heart(64,96,1.11),
    rainbow:()=>['#ed544a','#f68837','#ffda49','#65cd6c','#3bced6','#4085cf','#8465cc'].map((col,i)=>{
      const r=48.7-i*4.39;
      return line('M'+(64-r)+' 66A'+r+' '+r+' 0 0 1 '+(64+r)+' 66',5.45)+
        line('M'+(64-r)+' 66A'+r+' '+r+' 0 0 1 '+(64+r)+' 66',3.93,col)
    }).join('')+
    path('M11 73Q30 44 53 76Q86 65 114 74L110 99Q69 121 21 100Z','@sky',.88)+
    both(cloud(25,78,.91)+drop(20,63,3.1)+drop(39,35,2.5))+
    lamb(64,74,.927,'happy')+
    both(cloud(41,96,1.08)+hoof(47,91,1.11,8))+
    cloud(64,104,1.17)+heart(64,102,1.06,'@ruby'),
    letter:()=>path('M20 24H108V104H20Z','@sky',1.81)+sunshine(93,38,.87)+
      cloud(33,48,.76)+path('M20 64Q39 45 61 62Q88 41 108 60V101H20Z','@green',1.35)+
      lamb(64,62,.96,'open',-8)+blossom(39,40,.69,'@rose')+
      path('M20 61L64 86L108 61V104H20Z','@ivory',1.41)+
      path('M20 103L57 77Q64 72 71 77L108 103Z','@rose',1.27)+
      line('M25 99H102M25 96H102',.77,cream)+dot(64,81,10.4,'@ruby',1.34)+
      heart(64,81,1.03,cream)+hoof(40,72,1.03,17)+hoof(88,72,1.03,-17),
    moon:()=>dots(64,62,46,37,.64)+
      [drop(71,24,3.27),drop(92,31,2.45),drop(83,45,4.8),drop(103,51,2.32),dot(55,28,1.46,cream,.34)].join('')+
      crescent(59,59,1.51,-5)+cloud(84,89,1.38)+
      lamb(66,68,.888,'sleep',11)+
      path('M17 67Q33 91 60 88Q92 87 108 64C110 107 34 126 17 67Z','@moon',1.66)+
      line('M33 88Q62 107 93 86',1.17,cream)+
      hoof(48,87,1.1,-22)+hoof(76,89,1.1,18)+drop(40,46,2.88)+drop(95,86,3.77)+cloud(37,96,1),
    balloon:()=>rayWheel(64,44,55,22)+
      path('M47 66Q-9 15 64 11Q136 13 81 66Z','@ruby',1.78)+
      path('M52 66C31 40 30 12 64 11C98 12 97 40 76 66Z','@ivory',1.5)+
      path('M60 66Q45 38 64 11Q82 38 68 66Z','@sun',1.5)+
      line('M25 42Q34 55 42 46Q51 59 56 47Q64 53 72 47Q79 58 86 46Q93 55 103 42',1.96)+
      heart(64,33,1.77,'@ruby')+line('M40 57L47 95H81L88 57',2.7)+
      both(cloud(23,77,.81)+drop(21,67,2.32))+
      lamb(64,76,.634,'happy',-4)+
      path('M39 86Q64 89 89 86L84 101Q64 119 44 101Z','@gold',1.65)+
      line('M42 91Q64 95 86 91M45 99Q64 104 83 99M53 92L54 103M75 92L74 103',1,D)+
      heart(64,99,1.15,'@ruby')+both(hoof(52,88,.8,17)),
    garden:()=>petals(64,64,12,1.09,'@rose')+
      dot(64,64,40,'@jade',2)+dots(64,64,36,47,1.15)+
      lamb(64,62,.913,'wink',-8)+
      both(leaf(47,94,.86,-74)+leaf(41,90,.82,-30)+blossom(40,88,.87,'@sun',-11)+blossom(51,95,1.01,'@ivory',18))+
      blossom(64,96,1.3,'@rose')+sprig(68,38,.63)+drop(25,52,2.75)+drop(99,57,3.31),
    lion:()=>{
      const eye=dot(39,45,18.2,'@ivory',1.58)+dot(41,46,13.6,'@jade',1.45)+
        dot(42,46.3,10.8,'@coal',1.3)+dot(43.45,43.23,3.17,white,0)+dot(37,50,1.46,cream,0)+
        path('M19 41Q14 23 36 22Q47 19 56 33C59 41 50 39 47 35Q32 27 26 40Q22 47 19 41Z','@ivory',1.51);
      return rayWheel(64,45,63,26)+
        both(dot(32,28,15.54,'@ruby',1.11)+dot(32,28,9.66,'@sun',1.28)+
          path('M19 56Q14 78 24 91Q39 91 37 55Z','@ruby',1.46)+
          line('M23 82L23 98',1.96)+bell(24,97,1.12)+
          line('M23 61Q15 57 16 63Q19 68 22 66',1.1))+
        lamb(64,81,1.07,'open')+
        path('M20 62Q16 28 50 21Q64 9 78 21Q112 28 108 62Q64 42 20 62Z','@ruby',1.46)+
        both(eye)+
        path('M20 57Q40 58 55 48Q64 43 73 48Q88 58 108 57C117 58 111 77 96 68Q80 65 64 60Q48 65 32 68C17 77 11 58 20 57Z','@ivory',1.35)+
        both(dot(54,51,4.75,'@sun',1.1)+drop(31,77,3.5))+
        dot(64,48,7.6,'@ruby',1.53)+oval(62,45,2.33,1.44,'#ffaf7b',0)+
        dot(64,23,9.15,'@gold',1.14)+dot(64,23,6.3,'@jade',.86)+drop(64,23,3.05)+
        both(leaf(47,106,.85,-69)+leaf(43,106,.57,-32,'@lime'))+
        path('M49 103Q64 100 79 103Q84 109 78 113Q64 117 50 113Q44 109 49 103Z','@ruby',1.56)+mark('100',112,10,white);
    }
  };
  const dailyProps={
    sprout:()=>sprig(64,46,.94,-2),
    apple:()=>apple(61,33,.866),
    leaf:()=>leaf(76,81,.75,101,'@green')+leaf(79,81,.64,67,'@lime')+leaf(77,81,.85,133)+
      line('M64 78Q72 80 79 81',1.47,'#85a145')+blossom(39,47,.86,cream,15),
    wing:()=>moth(84,39,.884,21)+blossom(30,89,.67,'@rose'),
    rotor:()=>bladeWheel(64,31,.94),
    berry:()=>berry(62,34,.83,15)+blossom(47,37,.58,'@ivory',-5),
    night:()=>crescent(48,35,.47,-27)+drop(77,30,3.22)+drop(65,25,1.61)
  };
  function daily(info){
    const id=info.id;
    const detail=id==='night'?'sleep':id==='berry'||id==='rotor'?'happy':id==='wing'?'wink':'open';
    const display=info.date?info.date.slice(5).replace('-','.'):['MON','TUE','WED','THU','FRI','SAT','SUN'][info.weekday];
    return rayWheel(64,62,64,28)+
      path('M22 33L54 16Q64 11 74 16L107 33Q111 36 111 43V81Q111 87 105 91L70 111Q64 114 58 111L23 91Q17 88 17 81V43Q17 36 22 33Z','none',1.02)+
      both(drop(27,48,3.04)+drop(33,40,1.36)+dot(26,72,1.22,cream,.34))+
      path('M14 81Q33 65 65 82Q96 71 114 81L83 104H38Z','@base',1.07)+
      both(leaf(34,91,.73,-68,'@green')+leaf(33,90,.59,-24,'@lime'))+
      lamb(64,65,.935,detail,id==='apple'?-9:id==='night'?8:0)+dailyProps[id]()+both(hoof(45,90,.905,9))+
      path('M42 91Q64 96 86 91Q92 94 86 101Q64 111 42 101Q36 94 42 91Z','@deep',1.31)+
      mark(display,102.2,9.45,cream);
  }
  function design(info){
    const scene=info.daily?daily(info):art[info.id]();
    return {cut:cuts[info.daily?'daily':info.id],scene,grade:info.grade,hero:true,holes:[],colors:tones[tonesById[info.id]]};
  }
  let serial=0;
  const ramps={
    wire:['#b17121','#ffd676','#fff9c6','#dc9031','#ffee9f','#fff1bc','#d18d37'],
    metal:['#784011','#f6ce74','#fffac7','#b07121','#ffe28e','#ffffe6','#cd8524','#ffe593','#744017'],
    gold:['#fff9b4','#ffe38e','#eeaa24','#ac5b0f'],
    wool:['#fffdf3','#fffefa','#fff5db','#eacfa2'],ivory:['#ffffff','#fffaf0','#f6e7c8'],
    coal:['#58483e','#353032','#222630'],green:['#cced50','#5fc754','#147247'],
    jade:['#63e8cb','#15a691','#086163'],lime:['#efff99','#c2e34f','#80b54c'],
    ruby:['#ff9573','#f34c39','#b41736'],rose:['#ffe0d3','#fe8d90','#d23363'],
    sun:['#fff6a5','#ffbe42','#ed691d'],moon:['#fff3b4','#ffdd74','#f09732'],
    sky:['#a8e6eb','#55b9d9','#4387c2']
  };
  const gradient=(id,stops,edge)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="'+(edge?.59:.23)+'" y2="1">'+stops.map((col,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+col+'"/>').join('')+'</linearGradient>';
  function illustration(value,muted=false,full=false,mask=false){
    const {colors,scene,cut}=value,prefix='lp'+(++serial)+'_';
    const fills={...ramps,base:[colors[2],colors[1],colors[0]],deep:[colors[1],colors[0]]};
    const defs=Object.entries(fills).map(([id,stops])=>gradient(prefix+id,stops,['metal','wire'].includes(id))).join('')+
      '<clipPath id="'+prefix+'cut">'+path(cut,'#fff',0)+'</clipPath>';
    const width=full?3.2:3.46;
    // A narrow dark enamel recess either side of polished cloisonné wires.
    const metalize=scene.replace(/<(path|ellipse) [^>]*stroke="@wire"[^>]*\/>/g,tag=>{
      const inset=tag.replace('stroke="@wire"','stroke="#653c29"').replace(/stroke-width="([\d.]+)"/,(_,w)=>'stroke-width="'+(+w+(full?.46:.81))+'"');
      return inset+tag;
    });
    let body=(full?'':group('translate(.35 1.7)',path(cut,'#8b4e20',width+1,'#895829')))+
       '<g clip-path="url(#'+prefix+'cut)">'+path(cut,'@base',0)+metalize+
       line(cut,width+3.22,D)+line(cut,width+2.05,'@wire')+line(cut,width+.87,D)+'</g>'+
       line(cut,width+.97,'#78411d')+line(cut,width,'@metal');
    if(mask)body=body.replace(/(stroke|fill)="([^"]+)"/g,(t,p,v)=>v==='none'?t:p+'="'+(['@wire','@metal','@gold'].includes(v)?'#fff':'#000')+'"');
    body=body.replace(/@([a-z]+)/g,(_,k)=>'url(#'+prefix+k+')');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" class="pinIcon'+(muted?' unlit':'')+'" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" stroke="none" fill="none"'+(full?' width="1024" height="1024"':'')+'><defs>'+defs+'</defs>'+body+'</svg>';
  }
  const icon=(info,muted=false)=>illustration(design(info),muted);
  return {design,illustration,icon};
})();
