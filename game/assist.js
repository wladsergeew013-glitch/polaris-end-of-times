// A defending villager and a recruited member use the same release and
// contact instants. Keep a target index rather than a second copy of a foe.
import {cycles} from './duel.js';
import {active,clearLine,dist,water} from './world.js';

export const throwTime=.508;
const duration={throw:1.04,spark:.69,blade:cycles.left.duration};
const moment={throw:throwTime,spark:.31,blade:cycles.left.contact};

export function prepare(s,id,p,target,range,damage,civilian=false){
  if(p.action||!active(s,target)||water(p.x,p.z))return;
  const mode=id==='lina'?'throw':id==='elen'?'spark':'blade';
  const foe=s.foes.indexOf(target);
  if(foe<0)return;
  p.action={foe,at:s.seconds,mode,damage,range,civilian};
  p.face=Math.atan2(target.x-p.x,target.z-p.z);
}
export function proceed(s,id,p,fx,hurt){
  const a=p.action;
  if(!a)return;
  const time=s.seconds-a.at,foe=s.foes[a.foe];
  if(!foe||time<0||water(p.x,p.z)||time>duration[a.mode]+.23){
    delete p.action;
    return;
  }
  if(!a.released&&!a.done){
    if(!active(s,foe))a.done=true;
    else{
      p.face=Math.atan2(foe.x-p.x,foe.z-p.z);
      if(time>=moment[a.mode]){
        const d=dist(foe,p);
        if(d>a.range+.27||!clearLine(p,foe))a.done=true;
        else{
          const flight=a.mode==='blade'?0:a.mode==='throw'?Math.max(.096,d/23):.162;
          a.released={x:foe.x,z:foe.z,contact:time+flight};
          if(a.mode==='throw')fx('dart',p,{foe,flight});
          else if(a.mode==='spark')fx('ally',foe,p);
          else fx('swipe',p);
        }
      }
    }
  }
  if(!a.done&&a.released&&time>=a.released.contact){
    a.done=true;
    if(active(s,foe)&&dist(a.released,foe)<(foe.boss?1.64:.976)){
      if(!a.civilian&&(id==='veya'||id==='ruan')){foe.wind=0;foe.cooldown=1.35}
      hurt(s,foe,a.damage,fx,null,a.civilian,p);
    }
  }
  if(time>=duration[a.mode]&&a.done)delete p.action;
}

export function assistPose(p,now){
  const a=p.action;
  if(!a)return {};
  const age=Math.max(0,now-a.at);
  if(a.mode==='throw')return {fighting:true,mode:'blade',toss:Math.min(1,age/duration.throw),released:!!a.released||a.done&&age>=throwTime};
  if(a.mode==='spark')return {fighting:true,mode:'spark',wave:Math.sin(Math.PI*Math.min(1,age/.62))};
  return {fighting:true,strike:{side:'left',duration:cycles.left.duration,t:age,from:0}};
}
