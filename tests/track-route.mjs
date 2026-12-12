import {flourTrail,readGround,trailPhase} from '../game/hunt.js';
export function resolveTrail(s){
  const before={x:s.x,z:s.z};
  for(const p of flourTrail.slice(1)){
    Object.assign(s,p);readGround(s,()=>{});
  }
  if(trailPhase(s)!=='fight')throw Error('Missing drowned ambush');
  s.foes.find(e=>e.ambush).hp=0;
  Object.assign(s,before);
}
