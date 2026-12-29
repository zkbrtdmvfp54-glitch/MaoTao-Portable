import { FISH_CATALOG } from '../fishing-catalog.js';
import { TANKS, VARIANTS } from './fishery.js';
import { FISHING_KEY } from '../chromatic-keyboard.js';

// The pinned view only projects the fishing save. It must never instantiate
// a second fishing engine, write the bag, start a cast or issue a wallet trade.
export function readResidents(raw,preview=false,previous=[]) {
  let data;
  try { data=JSON.parse(raw); } catch { data=null; }
  const hasBag=Array.isArray(data?.inventory);
  const ids=new Set(Array.isArray(data?.aquariumUids)?data.aquariumUids:[]);
  const stock=preview ? ['green_turtle','whale_shark','blue_spot_ray','sailfish','clownfish'] :
    !hasBag?['clownfish','blue_tang']:null;
  const items=stock?stock.map(speciesId=>({speciesId,uid:'sample-'+speciesId,variant:'normal'})):data.inventory;
  const aquarium=[],seen=new Set();
  for(const f of items){
    if(!f||!f.uid||seen.has(f.uid)||!Object.hasOwn(FISH_CATALOG,f.speciesId)||!VARIANTS.includes(f.variant))continue;
    if(!stock&&!ids.has(f.uid))continue;
    seen.add(f.uid);
    const tpl=FISH_CATALOG[f.speciesId];
    const weight=Number(f.weightKg);
    const weightKg=Number.isFinite(weight)&&weight>0?weight:0;
    const old=previous.find(p=>p.uid===f.uid&&p.speciesId===f.speciesId&&p.variant===f.variant&&
      p.jumbo===f.jumbo&&p.weightKg===weightKg);
    aquarium.push(old||{...f,weightKg,layer:tpl.layer,name:tpl.name});
    if(aquarium.length>=18)break;
  }
  return {aquarium,featured:seen.has(data?.featured)?data.featured:'',
    tankClock:[0,1,2].includes(data?.tankClock)?data.tankClock:2,
    tankTheme:TANKS.find(t=>t.id===data?.tankTheme)?.id||TANKS[0].id,
    demo:Boolean(stock)};
}
export { FISHING_KEY };
