import { rodById } from './rods.js';
import { FISH_CATALOG } from '../fishing-catalog.js';
import { FISHING_KEY as STORAGE_KEY } from '../chromatic-keyboard.js';
import { CLOCK, SEASONS, seasonFor } from './seasons.js';
import { BAG_LIMIT, TANKS, VARIANTS, pickChromatic, ROD_CAP, fishPrice, variantKey,
  localDay, newLog, pickSpecies, waitSeconds } from './fishery.js';
import { trade } from './market.js';

const int = (x,max=1e9) => Math.min(max,Math.max(0,Math.floor(Number(x)||0)));
function uid() {
  return Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('-');
}
const validFish = f => f && Object.hasOwn(FISH_CATALOG,f.speciesId) && VARIANTS.includes(f.variant);

export class FishingEngine {
  constructor(onUpdate,api=null) {
    this.onUpdate=onUpdate;
    this.api=api;
    this.coat='maotao';
    this.coins=0;
    this.autoMode=true;
    this.keyCount=0;
    this.rodId='sprout';
    this.rodLevel=this.specialBait=1;
    this.pityShiny=this.pityChromatic=0;
    this.totalCaught=this.jumboCount=this.bestStreak=0;
    this.islandId=SEASONS[0].id;
    this.tankClock=2;
    this.inventory=[];
    this.aquarium=[];
    this.discovered=new Set();
    this.records={};
    this.maxTankCapacity=18;
    this.tankTheme=TANKS[0].id;
    this.rainbowBait=0;
    this.featured='';
    this.autoExhibit=true;
    this.log=newLog(localDay());
    this.pending=null;
    this.busy=false;
    this.streak=0;
    this.castIndex=0;
    this.reel={holding:false};
    this.lastCaught=null;
    this.caughtShowTimer=0;
    if (!this.load()) {
      this.seedInitialFish();
      this.save();
    }
    this.nextCast();
  }

  load() {
    try {
      const d=JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (typeof d?.autoMode==='boolean') this.autoMode=d.autoMode;
      if (!Array.isArray(d?.inventory)) return false;
      this.rodLevel = int(d.rodLevel,ROD_CAP)||1;
      this.specialBait = int(d.specialBait);
      for (const key of ['pityShiny','pityChromatic','jumboCount','bestStreak']) this[key]=int(d[key]);
      this.totalCaught = Number.isFinite(d.totalCaught) ? int(d.totalCaught) : d.inventory.length;
      const island=seasonFor(d.islandId);
      this.islandId=island.id;
      // Older saves used a single clock. Only carry an explicit override
      // into the tank. Each island now always uses its own natural light.
      const prior=d.tankClock ?? (d.timeModeIdx!==island.time ? d.timeModeIdx : 2);
      this.tankClock=Number.isInteger(prior)&&CLOCK[prior]?prior:2;
      this.autoExhibit=d.autoExhibit!==false;
      this.tankTheme=TANKS.find(t=>t.id===d.tankTheme)?.id||TANKS[0].id;
      this.rainbowBait=int(d.rainbowBait);
      const ids=new Set();
      this.inventory = d.inventory.filter(validFish).slice(0,BAG_LIMIT).map(f=>{
        if (!f.uid || ids.has(f.uid)) f.uid=uid();
        ids.add(f.uid);
        const tpl=FISH_CATALOG[f.speciesId];
        f.name=tpl.name;
        f.rarity=tpl.rarity;
        f.layer=tpl.layer;
        f.weightKg=Number(f.weightKg)||tpl.baseKg;
        // Older saves keep the original price on fish caught before this update.
        f.sellPrice=int(f.sellPrice,2000)||fishPrice(tpl,f.variant,f.jumbo);
        return f;
      });
      const tankIds = new Set(Array.isArray(d.aquariumUids)?d.aquariumUids:[]);
      this.aquarium=this.inventory.filter(f=>tankIds.has(f.uid)).slice(0,this.maxTankCapacity);
      this.featured=this.aquarium.some(f=>f.uid===d.featured)?d.featured:'';
      this.discovered=new Set(Array.isArray(d.discovered)?d.discovered:[]);
      for (const id of Object.keys(FISH_CATALOG)) {
        if (Number.isFinite(d.records?.[id])) this.records[id]=d.records[id];
      }
      for (const f of this.inventory) this.remember(f);
      if (Number.isInteger(d.log?.day) && Array.isArray(d.log.claimed)) this.log=d.log;
      this.pending=d.pending||null;
      this.refreshDay();
      return true;
    } catch { return false; }
  }

  save() {
    const data={aquariumUids:this.aquarium.map(f=>f.uid),discovered:[...this.discovered]};
    for (const key of ['rodLevel','rainbowBait','specialBait','pityShiny','pityChromatic',
      'totalCaught','jumboCount','islandId','tankClock','autoMode','inventory','bestStreak',
      'log','autoExhibit','tankTheme','featured','records','pending']) data[key]=this[key];
    try {
      localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
      return true;
    } catch { return false; }
  }

  refreshDay() {
    const day=localDay();
    if (!this.pending && this.log.day!==day) this.log=newLog(day);
  }
  remember(f) {
    this.discovered.add(variantKey(f));
    this.records[f.speciesId]=Math.max(this.records[f.speciesId]||0,f.weightKg);
  }
  get timeModeIdx() { return seasonFor(this.islandId).time; }
  cycleTankClock() {
    this.tankClock=(this.tankClock+CLOCK.length-1)%CLOCK.length;
    this.save();
  }
  chooseIsland(id) {
    const island=seasonFor(id);
    if (this.islandId!==island.id) {
      this.islandId=island.id;
      this.nextCast();
    }
    this.save();
  }

  seedInitialFish() {
    for (const id of ['clownfish','blue_tang']) {
      const f=this.createFishInstance(id,'normal',false);
      this.inventory.push(f);
      this.aquarium.push(f);
      this.remember(f);
    }
    // Starter residents are not part of the player’s catch record.
  }

  variant() {
    this.pityShiny++;
    this.pityChromatic++;
    const roll=Math.random();
    if (roll<.012 || this.pityChromatic>=120) {
      this.pityChromatic=0;
      return 'chromatic';
    }
    if (roll<.062 || this.pityShiny>=45) {
      this.pityShiny=0;
      return 'shiny';
    }
    return 'normal';
  }
  createFishInstance(speciesId,forcedVariant=null,forcedJumbo=null) {
    const tpl=FISH_CATALOG[speciesId];
    const variant=forcedVariant||this.variant();
    const jumbo=forcedJumbo ?? (Math.random()<.10);
    const weightKg=Number((tpl.baseKg*((jumbo?1.45:.75)+Math.random()*.45)).toFixed(2));
    return {uid:uid(),speciesId,name:tpl.name,rarity:tpl.rarity,layer:tpl.layer,
      variant,jumbo,weightKg,sellPrice:fishPrice(tpl,variant,jumbo)};
  }

  // Preserve progress from the old rod-upgrade system as a skill floor.
  get level() {return Math.max(this.rodLevel,rodById(this.rodId).level);}
  equipRod(id) {
    const rod=rodById(id);
    if (rod.id===this.rodId) return;
    const remaining=this.waitRemaining/this.waitMax;
    this.rodId=rod.id;
    // Changing a cosmetic while the line is already in flight must not move its landing time.
    if(!this.casted) {
      this.waitMax=waitSeconds(this.level);
      this.waitRemaining=Math.max(0,remaining*this.waitMax);
    }
    this.onUpdate({type:'ROD_EQUIPPED',rod});
  }
  get full() {return this.inventory.length>=BAG_LIMIT;}
  nextCast() {
    this.state='WAITING';
    this.waitRemaining=this.waitMax=waitSeconds(this.level);
    this.keyBoostWindow=0;
    this.lastCaught=null;
    this.reel.holding=false;
    this.castIndex++;
    this.aimTime=0;
    this.casted=false;
    this.castDuration=0;
    this.precision=false;
  }
  // A player gets one quick cast per round. Aim with the moving marker
  // or touch the same shoal directly in island space. Idle play stays intact.
  get aim() {return .5-.5*Math.cos(this.aimTime*2.72);}
  get inTarget() {return Math.abs(this.aim-.5)<=.16;}
  get shoal() {
    return [[-1.96,1.36],[-.85,1.95],[-1.58,1.86],[-.83,1.27]][this.castIndex%4];
  }
  cast(precise=this.inTarget) {
    if (this.state!=='WAITING' || this.casted || this.pending || this.full) return false;
    this.casted=true;
    this.precision=!!precise;
    this.waitRemaining=Math.min(this.waitRemaining,this.precision?1.1:3.6);
    this.castDuration=this.waitRemaining;
    this.onUpdate({type:'CAST',precise:this.precision});
    return true;
  }
  tick(dt) {
    if (this.pending || this.busy) return;
    if (this.state==='WAITING') {
      if (this.full) return;
      this.aimTime+=dt;
      this.waitRemaining-=dt;
      if (this.waitRemaining<=0) {
        this.state='BITE';
        const width=Math.min(46,31+(this.level-1)*1.85);
        this.reel={
          fishPos:48+(Math.random()-.5)*20, fishTarget:20+Math.random()*60,
          fishVel:0,pointerAim:null,fishRetargetIn:.8,barPos:50-width/2,barWidth:width,
          barVel:0,progress:.34,holding:false,inZone:true,elapsed:0,onTarget:0,played:false
        };
        this.onUpdate({type:'BITE_START'});
      }
    } else if (this.state==='BITE') {
      // Bound integration steps on slow GPUs without another animation loop.
      while(dt>1e-8 && this.state==='BITE') {
        const step=Math.min(dt,1/90);
        this.followFish(step);
        dt-=step;
      }
    } else if (this.state==='CAUGHT_SHOW') {
      this.caughtShowTimer-=dt;
      if (this.caughtShowTimer<=0) {
        this.nextCast();
        this.onUpdate({type:'CAST_AGAIN'});
      }
    }
  }

  followFish(dt) {
    const r=this.reel;
    r.elapsed+=dt;
    if ((r.holding || r.pointerAim!=null) && !this.autoMode) r.played=true;
    r.fishRetargetIn-=dt;
    if (r.fishRetargetIn<=0) {
      r.fishTarget=10+Math.random()*80;
      r.fishRetargetIn=.65+Math.random()*.85;
    }
    // A swimming fish eases through a turn, with a speed cap for long runs.
    const velocity=Math.max(-57,Math.min(57,(r.fishTarget-r.fishPos)*4.6));
    r.fishVel+=(velocity-r.fishVel)*(1-Math.exp(-dt*13));
    r.fishPos=Math.max(6,Math.min(94,r.fishPos+r.fishVel*dt));

    const end=100-r.barWidth;
    if (this.autoMode) {
      const desired=Math.max(0,Math.min(end,r.fishPos-r.barWidth/2));
      r.barPos+=(desired-r.barPos)*(1-Math.exp(-dt*4.8));
      r.barVel=0;
    } else if (r.pointerAim!=null) {
      const desired=Math.max(0,Math.min(end,r.pointerAim-r.barWidth/2));
      r.barPos+=(desired-r.barPos)*(1-Math.exp(-dt*22));
      r.barVel=0;
    } else if (r.played || r.elapsed>.36) {
      // Brake on reversal so a short press also works near the edges.
      const speed=r.holding?77:-68;
      const rate=r.barVel*speed<0?16:7.4;
      const delta=r.barVel-speed, decel=Math.exp(-dt*rate);
      r.barVel=speed+delta*decel;
      r.barPos+=speed*dt+delta*(1-decel)/rate;
      if(r.barPos<=0 || r.barPos>=end) {
        r.barVel=0;
        r.barPos=Math.max(0,Math.min(end,r.barPos));
      }
    }
    r.inZone=r.fishPos>=r.barPos-1 && r.fishPos<=r.barPos+r.barWidth+1;
    if (!this.autoMode && !r.played && r.elapsed<=.36) {r.grace=r.elapsed;return;}
    if (r.inZone) r.onTarget+=dt;
    r.progress+=(r.inZone?.38:-(.16-(this.level-1)*.007))*dt;
    if (r.progress>=1) {
      r.progress=1;
      this.resolveCatch(!this.autoMode && r.played);
    } else if (r.progress<=0 || r.elapsed>=13) {
      this.streak=0;
      this.nextCast();
      this.waitRemaining=Math.min(8,this.waitMax*.7);
      this.onUpdate({type:'BITE_MISSED'});
    }
  }

  onKeyPress(fromGlobal = false) {
    if (!fromGlobal) this.keyCount++;
    if (!this.full && this.state === 'WAITING' && this.keyBoostWindow < this.waitMax * 0.40) {
      const shave = Math.min(.25, this.waitMax * .4 - this.keyBoostWindow, this.waitRemaining - 1.2);
      if (shave <= 0) return;
      this.waitRemaining -= shave;
      this.keyBoostWindow += shave;
      this.onUpdate({ type: 'KEY_BOOST', shave });
    } else {
      this.onUpdate({ type: 'KEY_ONLY' });
    }
  }

  resolveCatch(isManual) {
    if (this.full || this.pending || this.state==='CAUGHT_SHOW') return;
    this.refreshDay();
    const perfect=isManual && this.reel.onTarget>=(this.reel.elapsed-(this.reel.grace||0))*.86;
    this.streak=isManual?this.streak+1:0;
    this.bestStreak=Math.max(this.bestStreak,this.streak);
    const usedBait=this.specialBait>0&&!this.rainbowBait;
    if (usedBait) this.specialBait--;
    const bonus=(this.level-1)*.015+(usedBait?.07:0)+
      (isManual?.04:0)+(this.precision?.08:0)+(perfect?.06:0)+Math.min(this.streak,5)*.008;
    const roll=Math.random();
    const rarity=roll<.02+bonus*.18?'legendary':roll<.10+bonus*.48?'epic':roll<.32+bonus*.84?'rare':'common';
    const variant=this.rainbowBait>0?'chromatic':this.variant();
    if (this.rainbowBait) this.rainbowBait--;
    const chosen=variant==='chromatic'?pickChromatic(this):pickSpecies(this,rarity,variant);
    const fish=this.createFishInstance(chosen,variant);
    fish.islandId=this.islandId;
    fish.caughtAt=Date.now();
    const isNewDex=!this.discovered.has(variantKey(fish));
    const record=this.records[fish.speciesId];
    this.inventory.unshift(fish);
    this.remember(fish);
    this.totalCaught++;
    this.log.catches++;
    if (this.precision) this.log.precision++;
    if (this.islandId===SEASONS[this.log.day%SEASONS.length].id) this.log.local++;
    if (fish.jumbo) this.jumboCount++;
    if (this.autoExhibit && this.aquarium.length<this.maxTankCapacity &&
      (fish.variant!=='normal' || fish.jumbo || fish.rarity!=='common')) this.aquarium.push(fish);
    this.lastCaught=fish;
    this.state='CAUGHT_SHOW';
    this.caughtShowTimer=3.2;
    const saved=this.save();
    this.onUpdate({type:'CAUGHT',fish,isManual,isNewDex,perfect,saved,newRecord:!!record&&record<fish.weightKg});
  }

  toggleInTank(uid) {
    if (this.pending) return;
    const fish=this.inventory.find(f=>f.uid===uid);
    if (!fish) return;
    const idx=this.aquarium.indexOf(fish);
    if (idx>=0) {
      this.aquarium.splice(idx,1);
      if (this.featured===uid) this.featured='';
    } else {
      if (this.aquarium.length>=this.maxTankCapacity) return this.onUpdate({type:'TANK_FULL'});
      this.aquarium.push(fish);
    }
    this.save();
    this.onUpdate({type:'TANK_CHANGED',action:idx<0?'added':'removed',fish});
  }
  toggleFavorite(uid) {
    if (this.pending) return;
    const fish=this.inventory.find(f=>f.uid===uid);
    if (!fish) return;
    fish.favorite=!fish.favorite;
    this.save();
    this.onUpdate({type:'FAVORITE',fish});
  }
  feature(uid) {
    if (this.pending || !this.aquarium.some(f=>f.uid===uid)) return;
    this.featured=this.featured===uid?'':uid;
    this.save();
    this.onUpdate({type:'FEATURED'});
  }
  protected(f) {return !!f.favorite || this.aquarium.includes(f);}
  canSell(f) {
    return !this.protected(f) && f.variant==='normal' && !f.jumbo && f.rarity==='common';
  }
  sellCommonNormalFish() {
    return this.trade('sale',this.inventory.filter(f=>this.canSell(f)).map(f=>f.uid));
  }
  trade(kind,target) {return trade(this,kind,target);}
}
