import {T,node,cyl,box,bar,bake,ball,brass,tau} from './art.js';
import {barrier,height} from './world.js';

export function works(scene){
  const logs=0x9e5632,grain=0xf6c482,trunk=0x543227,stone=0x5c6474;
  const group=(x,z)=>node(scene,x,height(x,z),z);
  const yard=group(-78,26),roof=node(yard),ash=node(yard),frame=node(yard),saw=node(yard,0,1.3,2.14),supply=node(yard);
  barrier(-78,26,3.35);barrier(-78,32,.65,true);barrier(-8.8,11.87,.59,true);
  box(frame,stone,0,-.52,0,8.7,1.56,4.2);
  for(let i=0;i<17;i++)box(frame,i%2?trunk:logs,i*.51-4.1,.35,0,.49,.21,4.36);
  for(let k of [-1,1]){
    for(let i of [-1,0,1]){
      box(frame,trunk,3.85*i,2,1.88*k,.26,4,.26);
      box(ash,0x292027,3.85*i,.16,1.88*k,.28,2.4,.28).rotation.z=i*.22;
    }
    for(let j=0;j<15;j++){
      box(roof,j%3?0x87392b:0xab5432,(j-7)*.61,4.38,1.3*k,.596,.25,3.24).rotation.x=.51*k;
    }
    box(frame,logs,0,3.62,k*2,8.6,.33,.32);
    for(let i of [-1,1])bar(frame,trunk,[3.86*i,2.2,k*1.88],[2.5*i,3.55,k*1.88],.144);
    bar(frame,logs,[4*k,3.68,-2.36],[4*k,5.1,0],.14);
    bar(frame,logs,[4*k,3.68,2.36],[4*k,5.1,0],.14);
  }
  box(roof,trunk,0,5.15,0,9.3,.24,.31);
  box(roof,trunk,0,2.78,2.12,3.21,.66,.14);
  for(let i=-1;i<=1;i++)box(roof,brass,i*.55,2.78,2.21,.29,.29,.07).rotation.z=.785;
  for(let j=0;j<6;j++){
    const x=(j%3)*.65+1.67,y=.8+Math.floor(j/3)*.55;
    bar(roof,logs,[x,y,-2.15],[x,y,2.2],.32);
    bar(roof,grain,[x,y,2.196],[x,y,2.225],.26);
  }
  box(saw,0x7d8eaa,-1.27,0,0,.32,1.81,.16);
  for(let i=-3;i<=3;i++)box(saw,0xd4e1ee,-1.1,i*.21,0,.16,.16,.14).rotation.z=.785;
  bar(roof,logs,[-2.63,1.17,1.98],[.81,1.17,1.98],.32);
  for(let j=0;j<8;j++){
    const x=(j%2)*.72-1.6;
    box(supply,j%2?grain:logs,x,.597+Math.floor(j/2)*.156,-.61,.71,.12,3.65);
    ball(ash,0x403439,x*2,0,j*.57-2,1.4,.51,.95);
    box(ash,0x231e23,0,.36,j*.49-1.8,6.1,.27,.25).rotation.y=Math.sin(j*12)*.39;
  }
  const tower=group(-5.3,-4.57),base=node(tower),posts=node(tower),top=node(tower);
  barrier(-5.3,-4.57,1.54);
  cyl(base,stone,0,-.25,0,1.61,1.92,1.06,8);
  for(const k of [-1,1]){
    for(const j of [-1,1]){
      bar(posts,trunk,[k*1.24,0,j*1.24],[k*.98,5.16,j*.98],.17);
      bar(posts,logs,[k*1.24,.42,j*1.24],[k,3.47,-j],.092);
      box(top,trunk,k*1.26,6.14,j*1.26,.19,2.33,.19);
    }
    for(let j=-1;j<2;j++)box(top,logs,j*1.1,5.61,k*1.35,.97,.99,.14);
    box(top,0x1e5869,k,7.6,0,2.65,.27,4.1).rotation.z=-k*.6;
  }
  for(let i=0;i<10;i++)box(posts,grain,-1.19,i*.437+.44,0,.22,.102,.94);
  box(top,trunk,0,5,0,3.64,.3,3.66);
  cyl(top,brass,0,8.74,0,.056,.067,2.08);
  box(top,0xbf3929,.733,9.28,0,1.47,.74,.07);
  for(const m of [roof,frame,ash,supply,saw,posts,top,base])bake(m);
  const candles=[];
  for(const [x,z,y] of [[-8.8,11.87,.83],[34,-5,2.18],[-5.3,-4.57,6.1],[-2.7,21,2.28],[2,-7,2.23],[13,7,2.3],[-13,7,2.3]]){
    const glow=new T.PointLight(0xff9d46,0,8.7);
    glow.position.set(x,height(x,z)+y,z);scene.add(glow);candles.push(glow);
  }
  return (s,t,n)=>{
    const state=s.town;
    frame.visible=state.mill!=='burnt';ash.visible=!frame.visible;
    roof.visible=frame.visible&&state.mill!=='repairs';
    saw.visible=state.mill==='work';supply.visible=state.mill==='work'&&state.boards>0;
    supply.scale.y=.39+state.boards*.075;
    if(saw.visible&&s.clock%24>=6&&s.clock%24<18&&s.residents.worker?.x<-68)saw.position.y=1.38+Math.sin(t*7)*.42;
    posts.visible=state.tower>0;top.visible=state.tower===2;
    candles.forEach((c,i)=>{
      const d=Math.hypot(s.x-c.position.x,s.z-c.position.z);
      c.intensity=d>23?0:i===0?8+3*Math.sin(t*8):i===1?s.flags.lit?13:0:i===2&&!top.visible?0:n*(10+Math.sin(4*t+i));
    });
  };
}
