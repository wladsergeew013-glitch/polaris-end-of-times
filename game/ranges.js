// An animal chooses a place to walk to, lingers, then chooses again.
// Distance, not the animation timer, advances the step cycle. The accumulator
// is serialisable so loading at a trot doesn't reset the animal to a bind pose.
const species={
  wolf:[1.048,2.098],fox:[.527,1.055],stag:[1.169,2.692],deer:[.954,2.174],
  boar:[.816,1.744],hare:[.418,.836],horse:[1.24,2.729],cow:[.983,2.178],
  ewe:[.735,1.483],leshy:[1.72,2.42],vodyanoy:[1.36,2.63]
};
export const grazing=Object.keys(species);
export const keepers={
  leshy:{x:-66,z:86,kind:'grove',id:'bridle',title:'Узда на рябине',owner:'sayana'},
  vodyanoy:{x:105,z:9.58,kind:'hull',id:'keel',title:'Нос затонувшей ладьи',owner:'amar'}
};
export const animalHeight={wolf:.663,boar:.641,fox:.357,stag:1.027,deer:.819,hare:.236,leshy:1.313,vodyanoy:.952};
export const animalTitle={wolf:'Серый волк',boar:'Кабан',deer:'Лань',stag:'Благородный олень',fox:'Лиса',
  hare:'Заяц',leshy:'Хозяин развилки',vodyanoy:'Водяной'};
const farmland=[
  ['cow',-17.35,25.46,1.48],['cow',-20.19,25.72,1.32],
  ['horse',-10.759,28.13,.983],['horse',-28.78,115.68,1.7],
  ['ewe',7.4,29.3,1.85],['ewe',9.8,27.5,1.51],['ewe',11.3,29.8,1.36]
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=u=>Math.max(0,Math.min(1,u));
const smooth=u=>(u=clamp(u),u*u*(3-2*u));
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t));
export function stock(free){
  return farmland.map(([species,x,z,range],i)=>{
    const p=free(x,z);
    return {...p,species,range,homeX:p.x,homeZ:p.z,face:2.271*i,calm:true};
  });
}
export function settleWilds(s,free){
  s.herd??=stock(free);
  if(s.foes.some(e=>e.keeper))return;
  const old=s.foes.length-1,extra=[];
  const spawn=(species,x,z,hp,keeper=false)=>{
    const p=free(x,z);
    extra.push({...p,species,kind:'beast',homeX:p.x,homeZ:p.z,face:x*.73,wind:0,cooldown:0,hp,max:hp,timid:!keeper,keeper});
  };
  for(const [x,z] of [[-141,112],[-52,67],[-23,42],[41,15],[122,68],[114,-66],[-99,-114]])spawn('fox',x,z,16);
  for(const [x,z] of [[-42,51],[-131,-49],[29,58],[112,108],[-62,99]])spawn('stag',x,z,33);
  for(const [id,p] of Object.entries(keepers))spawn(id,p.x-1.6,p.z+1.48,id==='leshy'?106:89,true);
  s.foes.splice(old,0,...extra);
  if(s.lock===old)s.lock+=extra.length;
  for(const a of s.arrows||[])if(a.index===old)a.index+=extra.length;
  for(const a of [...Object.values(s.residents||{}),...Object.values(s.party||{})]){
    if(a.threat===old)a.threat+=extra.length;
    if(a.action?.foe===old)a.action.foe+=extra.length;
  }
}
function step(e,dx,dz,dt,blocked,water){
  const front=Math.atan2(dx,dz),turn=angle(front-(e.face??front));
  const l=Math.min(dt*(e.flee?7.62:e.keeper?3.81:5.72),Math.abs(turn));
  e.face=(e.face??front)+Math.sign(turn)*l;
  const pace=Math.hypot(dx,dz)*Math.max(0,Math.cos(turn-l*Math.sign(turn)));
  const x=e.x,z=e.z;
  const small=e.species==='hare'||e.species==='fox',r=small?.169:.361;
  for(const da of [0,.83,-.83,1.37,-1.37]){
    const a=e.face+da;
    const nx=x+Math.sin(a)*pace,nz=z+Math.cos(a)*pace;
    // Leave a clear strip next to open water for the animal's front foot.
    if(blocked(nx,nz,r)||water(nx,nz)||water(nx+.384*Math.sin(a),nz+.384*Math.cos(a)))continue;
    if(e.flee&&Math.abs(nx)<35&&nz>-6&&nz<27)continue;
    e.x=nx;e.z=nz;break;
  }
  const span=Math.hypot(e.x-x,e.z-z);
  e.odometer=(e.odometer||0)+span;
  e.moving=span/Math.max(.0001,dt);
}
function advanceGait(e,dt){
  const [walk,run]=species[e.species]||[1,2],v=e.moving||0;
  e.pace=(e.pace||0)+(v-(e.pace||0))*(1-Math.exp(-dt*12.3));
  const sprint=smooth((e.pace-1.396)/1.31);
  e.cycle=((e.cycle||0)+v*dt/(walk+(run-walk)*sprint))%1;
}
export function crossing(e,dx,dz,dt,blocked,water){
  step(e,dx,dz,dt,blocked,water);
  e.sniff=null;e.flee=false;
  advanceGait(e,dt);
}
export function atRest(e,dt){
  e.moving=0;advanceGait(e,dt);
}
export function wander(s,e,dt,blocked,water,fx){
  const t=s.seconds,home={x:e.homeX,z:e.homeZ},range=e.range||
    (e.species==='hare'?3.57:e.keeper?1.39:e.timid?5.03:2.91);
  const a=e.homeX*2.293+e.homeZ*.236;
  const night=s.clock%24<5||s.clock%24>20;
  const speed=e.calm?.664:e.keeper?.684:e.species==='hare'?1.13:e.timid?.85:.929;
  const d=distance(s,e);
  e.moving=0;
  // A herd flees one disturbance together rather than waiting its turn.
  if(e.timid&&(d<(e.species==='stag'?9.41:6.82)||e.hitAt!=null&&t-e.hitAt<1.46)){
    if(!e.flee){
      for(const other of s.foes)if(other.hp>0&&other.timid&&other!==e&&distance(e,other)<5.74){
        other.alert=t+1.29;
      }
    }
    e.alert=t+.78;
  }
  if(e.timid&&e.alert>t){
    const from=Math.atan2(e.x-s.x,e.z-s.z)+.207*Math.cos(a);
    const v=e.species==='hare'?3.51:e.species==='fox'?4.1:5.14;
    e.flee=true;e.sniff=null;e.roam=null;
    step(e,Math.sin(from)*dt*v,Math.cos(from)*dt*v,dt,blocked,water);
  }else{
    e.flee=false;
    const homeward=distance(e,home)>range*1.72;
    if(!e.roam||e.roam.until<t||homeward&&!e.roam.returning){
      const theta=a+Math.floor(t*.126)*2.399;
      const r=homeward?.52*range:range*(.614+.318*Math.sin(a*.315+t*.21));
      e.roam={x:home.x+Math.sin(theta)*r,z:home.z+Math.cos(theta)*r,until:t+Math.max(6,range/speed*2.51),returning:homeward};
      e.sniff=null;
    }
    const p=e.roam,dist=distance(e,p);
    if(!e.sniff&&dist>.17&&!blocked(p.x,p.z,.301)&&!water(p.x,p.z)){
      const k=Math.min(1,dt*speed*(homeward?2.54:1)/dist);
      step(e,(p.x-e.x)*k,(p.z-e.z)*k,dt,blocked,water);
      if(e.moving<.02)p.stuck=(p.stuck||0)+dt;
    }else if(!e.sniff)p.stuck=1;
    if(!e.sniff&&p.stuck>.89){
      const graze=!e.keeper&&(e.calm||e.timid||e.species==='boar')&&Math.sin(a+t*.51)<.356;
      const span=(graze?6.63:3.71)*(night&&e.calm?1.76:1);
      e.sniff={action:graze?'eat':'look',start:t,end:t+span};
      p.until=t+span;
      if(d<15&&s.seconds>(s.faunaCall||0)&&['wolf','boar','ewe','cow','horse'].includes(e.species)){
        fx('animal',e);s.faunaCall=t+7.186+Math.sin(a)*1.7;
      }
    }
  }
  advanceGait(e,dt);
}
export function animalPose(e,t,seed){
  const {sniff:a}=e;
  return {pace:e.pace??e.moving,phase:e.cycle,seed,odometer:e.odometer,
    action:a?.action,part:a?clamp((t-a.start)/(a.end-a.start)):undefined};
}

export function spiritNear(s,e,fx){
  const k=e.species,f=s.flags;
  if(f[k]!=='seek'||distance(s,keepers[k])>12)return;
  f[k]='omen';e.risen=s.seconds;
  fx('growl',e);
  fx('say',k==='leshy'?'Ветки трещат за спиной. Уберите оружие [H] у рябины.':'Под водой стучат в борт. Подойдите к носу ладьи без оружия [H].');
}
export function peaceable(s,e){
  return e.keeper&&e.hp>0&&(['omen','spared'].includes(s.flags[e.species])||s.flags[e.species]==='done');
}

// Average the terrain under front and back paws. Use the same rule for pets,
// farm animals, roaming creatures and the rescued ewe on the way home.
export function acrossGround(actor,x,z,face,height,rise=0){
  const u=Math.sin(face),v=Math.cos(face),base=height(x,z);
  const large=actor.species==='horse'||actor.species==='cow';
  const span=actor.species==='hare'?.164:large?.667:.479;
  const width=large?.258:actor.species==='spider'?.686:.195;
  const f=height(x+u*span,z+v*span),b=height(x-u*span,z-v*span);
  const r=height(x+v*width,z-u*width),l=height(x-v*width,z+u*width);
  const tilt=Math.atan2(b-f,2*span),bank=Math.atan2(r-l,2*width);
  const limit=actor.species==='harbinger'?.044:actor.species==='leshy'?.178:.487;
  actor.root.rotation.set(Math.max(-limit,Math.min(limit,tilt)),face,
    Math.max(-limit,Math.min(limit,bank)),'YXZ');
  const contact=actor.species==='harbinger'?0:Math.min(.134,Math.max(-.113,(f+b-2*base)*.424+(l+r-2*base)*.076));
  actor.root.position.set(x,base+contact+.003+rise,z);
}
