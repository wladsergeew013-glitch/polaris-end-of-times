// Distances in metres, durations in seconds. Armour adds recovery time but
// never changes which action a key performs. Travel is an integral, so a
// long frame cannot buy extra range or take the last step away.
const limit=x=>Math.min(1,Math.max(0,x));
const ease=t=>limit(t)**2*(3-2*limit(t));
// One cycle returns the same heel to the ground. Accumulate cycles rather
// than multiplying total distance by the current speed at every change of gait.
export function stepSpan(speed,side=0,back=0,dead=false){
  if(dead)return 1.49+.43*ease((speed-1.6)/1.7);
  const normal=1.46+.85*ease((speed-1.93)/1.65)+.81*ease((speed-4.25)/2.13);
  return normal*(1-.224*side*side-.182*back*back);
}
export function stride(s,dx,dz,dt){
  const g=s.gait??={phase:0,pace:0,side:0,forward:1,weight:0};
  const length=Math.hypot(dx,dz),speed=Math.min(9,length/Math.max(.0001,dt));
  const turn=1-Math.exp(-dt*17),moving=speed>.056;
  g.weight+=((moving?1:0)-g.weight)*(1-Math.exp(-dt*(moving?19:15)));
  if(!moving){
    if(g.weight<.002)g.weight=0;
    return;
  }
  const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
  const side=-(dx*cs+dz*sn)/length,forward=(dx*sn-dz*cs)/length;
  const k=g.weight<.42?1:turn;
  g.side+=(side-g.side)*k;g.forward+=(forward-g.forward)*k;
  g.pace+=(speed-g.pace)*k;
  const stature=s.hero?.body?.934:1;
  g.phase=(g.phase+length/(stepSpan(speed,side,Math.max(0,-forward))*stature))%1;
}
export function jumpHeight(m){
  if(m?.kind!=='jump')return 0;
  const u=limit((m.t/m.duration-.086)/.827);
  return 4*u*(1-u)*(m.apex??.84);
}
export function distanceAt(m,t){
  const u=limit(t/m.duration);
  const legacy=m.kind==='step'?2.01:m.kind==='roll'?3.69:3.68;
  const span=m.span??legacy;
  if(m.kind==='jump')return span*(u-.046*Math.sin(2*Math.PI*u));
  if(m.kind==='step')return span*ease(1-(1-u)**1.68);
  return span*(.15*ease(u)+.85*ease((u-.026)/.913));
}
export function footwork(s,dir,jump,sprint,engaged,blocked){
  const length=Math.hypot(dir.x,dir.z);
  const moving=length>.05,heavy=!!s.flags.armor;
  const running=moving&&sprint&&!s.aiming&&!s.guardTime;
  const kind=jump?'jump':running?'roll':'step';
  const cost=(jump?14:running?18:11)+(heavy?3:0);
  if(s.energy<cost)return null;
  const sign=engaged&&!jump?-1:1;
  const x=moving?dir.x/length:sign*Math.sin(s.yaw),z=moving?dir.z/length:-sign*Math.cos(s.yaw);
  const side=Math.cos(s.yaw)*x+Math.sin(s.yaw)*z;
  const forward=Math.sin(s.yaw)*x-Math.cos(s.yaw)*z;
  let span=jump?(running?4.31:moving?2.54:0):running?4.03:1.71;
  if(heavy)span*=jump?.94:running?.89:.91;
  const duration=(jump?.742:running?.714:.346)+(heavy?.048:0);
  const m={kind,x,z,side,forward,t:0,duration,span,cost,armored:heavy};
  if(jump)m.apex=heavy?.73:.864;
  // Validate a fixed set of points along the entire manoeuvre. A frame
  // on the landing side must not strand the player inside a rock passed
  // at the apex. A shortened leap also has a different arc, so retest it.
  for(let n=0;n<6;n++){
    let safe=0,hit=false;
    const steps=Math.ceil(m.span/.017);
    for(let i=1;i<=steps;i++){
      m.t=i*duration/steps;
      const d=distanceAt(m,m.t),px=s.x+x*d,pz=s.z+z*d;
      if(!blocked(px,pz,.32)){safe=d;continue}
      if(jump&&jumpHeight(m)>=.58&&!blocked(px,pz,.32,true))continue;
      m.span=safe;hit=true;break;
    }
    m.t=0;
    if(!hit||!jump||!m.span)break;
    if(n===5)m.span=0;
  }
  m.planned=true;
  return m;
}
export function displacement(m,dt){
  const was=m.t;
  m.t=Math.min(m.t+dt,m.duration);
  const u=m.t/m.duration;
  const air=m.kind==='jump';
  const invulnerable=m.kind==='roll'?u>.145&&u<.704:!air&&u>.077&&u<.614;
  const speed=(distanceAt(m,m.t)-distanceAt(m,was))/Math.max(.000001,dt);
  return {x:m.x*speed,z:m.z*speed,busy:true,run:false,dodge:invulnerable,block:false,
    motion:true,clearLow:air&&(m.planned||jumpHeight(m)>=.58),air};
}
