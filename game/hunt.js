export const flourTrail=[[29,-5.7],[33,-3],[37,1],[42,2],[46,5.7],[46.8,11],[51,15],[56,16],[59,20],[62,24],[66,23],[68,21]].map(([x,z])=>({x,z}));


// Distance from the broken fence back to the south gate, in world units.
export const homeTrail=[[21,49],[19.1,47.6],[15,43],[10,39],[6,35],[2,33],[1.5,29],[3,27],[4,26]];
export function sheepAt(seconds){
  let remaining=Math.max(0,seconds-.48)*4.7;
  for(let i=1;i<homeTrail.length;i++){
    const [a,b]=homeTrail[i-1],[x,z]=homeTrail[i],dx=x-a,dz=z-b;
    const length=Math.hypot(dx,dz);
    if(remaining<length){
      const step=remaining/length;
      return {x:a+dx*step,z:b+dz*step,yaw:Math.atan2(dx,dz)*Math.min(1,Math.max(0,seconds/.48)),run:seconds>=.48};
    }
    remaining-=length;
  }
  const [x,z]=homeTrail.at(-1);
  return {x,z,yaw:2.356-Math.min(1,remaining/2)*1.51,run:false};
}

export function trailPhase(s){
  if(!s.flags.tracks)return 'start';
  if(!s.flags.ambush)return 'track';
  return s.foes.some(e=>e.ambush&&e.hp>0)?'fight':'found';
}
export function readGround(s,fx){
  const f=s.flags;
  if(!f.tracks||f.huntLost||f.den||f.ambush)return;
  const n=s.trace||0,next=flourTrail[n+1];
  if(!next||Math.hypot(s.x-next.x,s.z-next.z)>2.94)return;
  s.trace=n+1;
  if(n===2)fx('say','Мука осыпалась с пятки. Сапог свернул с дороги.');
  if(n===5)fx('say','Рядом с сапогами появились босые следы. С них капает вода.');
  if(n===flourTrail.length-3){
    f.ambush=true;s.trace=flourTrail.length-1;s.ambushAt=s.seconds;
    fx('say','Слышишь? Из-под корней доносится хрип…');
  }
}
