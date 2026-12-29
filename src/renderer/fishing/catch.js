import { group, piece, starPoints } from './shapes.js';
import { styleFor } from './fish-style.js';
import { finishSkin } from './porcelain.js';
import { oceanModel } from './ocean.js';
import { reefFish } from './reef.js';
import { seahorse, shellfish } from './shellfish.js';
import { drifter } from './drifters.js';

const builders={
  turtle:oceanModel,shark:oceanModel,pelagic:oceanModel,ray:oceanModel,
  reef:reefFish,koi:reefFish,tang:reefFish,puffer:reefFish,
  seahorse,crab:shellfish,jelly:drifter,octopus:drifter
};

export function createSwimmer(parent,material,fish) {
  const c=styleFor(fish),{arch,pattern}=c;
  const g=group(parent);
  const horizontal=!['jelly','crab','octopus','seahorse'].includes(arch)||pattern==='shell'&&arch==='octopus';
  g.userData.horizontal=horizontal;
  g.userData.bank=arch==='ray'?.61:arch==='turtle'?.287:horizontal?.1:0;
  g.userData.swim=builders[arch](g,material,c,fish.speciesId);
  if(fish.variant!=='normal'||pattern==='crown'||pattern==='stars')piece(g,material,s=>{
    if(pattern==='crown'){
      const x=horizontal?-.076:0,y=horizontal?.211:.242;
      for(let i=-1;i<=1;i++)s.pole([x+i*.038,y,0],[x+i*.067,y+.078-.021*Math.abs(i),0],.035,'#ffc24c',.007);
      s.blob([x,y,.01],[.095,.021,.051],'#ffc24c',2);
    }
    const colors=fish.variant==='chromatic'?['#ff89ba','#6ae2ff','#ffde75']:
      fish.variant==='shiny'?['#ffc649','#ffffac']:[c.white];
    colors.forEach((tone,i)=>{
      const x=-.237+.208*i,y=.233+.108*(i%2),z=.119;
      const rim=starPoints(x,y,z,i===0?.034:.043,4,.36);
      for(const dz of [-.012,.012])s.fan([x,y,z+dz],rim,tone);
    });
  });
  if(material.isMeshBasicMaterial&&material.userData.skin)finishSkin(g);
  return {g,arch,horizontal,fish};
}

export const catchModel=(parent,mat,fish)=>createSwimmer(parent,mat,fish).g;
