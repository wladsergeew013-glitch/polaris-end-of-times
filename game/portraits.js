// The control points are expressed in the original 1254 px portrait
// sheets. They are used once to register the UVs on each neutral head.
// Brows, lids, nose, jaw, cheek and eye spacing can move independently.
import {T} from './art.js';
import {humanSurface} from './skin.js';
const records={
  // centre X, eye line, half IPD, nose base, mouth, chin, iris, shape.
  // Shape slots are jaw width, cheek projection, nose length and width,
  // brow weight, chin length, orbit slant and pupil separation (mm).
  folk1:['stead',328,211,100.5,351,438,582,0x687a42,[-3,-2,4,-1.2,0,2,.8,.2]],
  folk3:['stead',946,213,101,346,432,579,0x824925,[-1,3,2,-1.6,-1.9,-1,-.5,2.1]],
  mira:['stead',327,849,103.5,991,1079,1221,0x667772,[1,4,-6,1.3,1.6,-1,-1.2,1.8]],
  dora:['stead',954,847,103,986,1073,1218,0x654730,[8,5,-1,1.8,1,1,1.1,-.9]],
  gateWest:['arden',323,196,101,335,418,589,0x52311e,[4,3,2,1.6,-1,-4,.2,.6]],
  ruan:['arden',951,196,100,344,426,591,0x4a749a,[2,6,3,-.7,1,2,-.3,1]],
  dan:['arden',327,820,105,980,1064,1207,0x74764c,[-3,-2,3,-1.7,2,3,.3,-1.7]],
  raider:['arden',951,813,104,966,1059,1200,0x483120,[2,-1,-3,1,2.4,-3,.5,2]],
  worker:['dales',318,209,105.5,336,419,603,0x557c95,[6,3,-3,4,0,-1,.3,1]],
  torr:['dales',951,206,108,344,430,611,0x7d4924,[10,6,-3,5,4,0,-1,1.8]],
  ost:['dales',315,821,104,998,1070,1218,0x667056,[-3,5,3,-1,3,1,1,-.4]],
  loth:['dales',949,830,106,980,1070,1212,0x667635,[-3,4,1,-.7,1,2,-.3,1.1]],
  ursa:['barrow',320,235,97,354,443,580,0xa27925,[6,8,-4,4,4,4,1.3,1]],
  draugr:['barrow',945,228,103,357,446,581,0xace0e7,[-3,-7,4,-.9,5,3,-2,.4]],
  drowned:['barrow',321,872,94,1000,1085,1206,0x7abcd3,[-7,-6,3,-1,2,-1,-1,1]],
  sen:['barrow',946,862,98,999,1088,1225,0x78918c,[-4,-3,6,.1,3,6,1.5,-1]],
  ren:['ren',0,0,0,0,0,0,0x547270,[0,0,0,0,0,0,0,0]],
  saga:['saga',0,0,0,0,0,0,0x685633,[0,0,0,0,0,0,0,0]],
  sever:['elders',320,243,95,378,463,599,0x52667c,[-5,-2,7,2,2,4,-1,-1]],
  rada:['elders',951,255,94,375,451,591,0x6a4328,[6,5,-2,2,1,-1,0,1.3]],
  bren:['elders',330,865,97,983,1067,1211,0x816338,[9,4,-3,4,4,2,-1,1]],
  alva:['elders',951,879,97,1017,1099,1215,0x638384,[-5,4,4,-1.7,-1,2,2,1]],
  lina:['crossing',325,255,94,375,456,587,0x687947,[2,3,-4,.4,-1.5,-4,1.1,.2]],
  oarsman:['crossing',942,228,95,366,448,587,0x557387,[-3,-2,4,-.7,1,6,-.3,-1]],
  sayana:['crossing',328,871,93.5,1000,1081,1218,0x533120,[3,4,-1,1,1,2,2.1,1.2]],
  yar:['crossing',954,868,93,990,1076,1215,0x75633d,[1,1,-4,.4,-1,-4,.7,-.6]],
  ruta:['courtyard',320,246,93,376,459,582,0x70552b,[-3,-2,4,-.9,-1,-3,-1.5,-1]],
  farmer:['courtyard',948,239,98,357,437,606,0x523520,[9,6,-1,4,3.8,1,.1,1.4]],
  amar:['courtyard',321,867,99,995,1079,1210,0x443028,[1,5,-6,5,.3,.2,1,1]],
  vera:['courtyard',946,876,96,1000,1082,1205,0x6b7978,[-4,3,2,-.4,1,0,.4,-.3]],
  elen:['clans',315,242,97,386,463,592,0x707e44,[-5,3,3,-1.4,2,4,1.5,-.4]],
  veya:['clans',943,244,99,362,443,579,0x694022,[7,6,-3,3,1.6,-4,-1,1.7]],
  ork:['clans',317,842,102,947,1046,1207,0xa48b37,[11,7,-5,6,6,6,-.5,2.7]],
  reaver:['clans',947,853,102,952,1057,1210,0x98722f,[13,6,-5,6,9,7,.2,2.3]],
  vlas:['watch',325,245,97,372,455,592,0x596a76,[5,2,1,2.2,2.9,1,-1.6,1]],
  asya:['watch',949,265,92,383,459,578,0x654422,[2,5,-4,-1,-1.7,-5,0,.5]],
  taya:['watch',330,886,99,1030,1113,1236,0x717249,[-2,-1,4,-1,1.2,5,0,-1]],
  sava:['watch',945,888,96,1013,1095,1237,0x725335,[1,1,3,2.3,-1,1,-1.1,-.8]]
};
export const faces=[
  ['ren','yar','oarsman','vlas','sava','sever'],
  ['saga','lina','asya','taya','vera','rada']
];
export const faceOptions=[
  ['Странник','Молодой','Мореход','Ратник','Мастер','Старейшина'],
  ['Странница','Веснушки','Лето','Ратница','Северянка','Старшая']
];
const names={guard:'vlas',gateEast:'taya',herder:'asya'};
const u=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
const ease=(v,a,b)=>{v=u(v,a,b);return v*v*(3-2*v)};
const bell=(v,x,w)=>Math.exp(-(((v-x)/w)**2));
function lookup(h,race){
  const k=h.visage||h.id;
  const renamed=names[k];
  const preset=faces[+!!h.body][h.features||0];
  const fallback=race==='orc'?'reaver':race==='dwarf'?h.body?'veya':'bren':
    race==='elf'?h.body?'alva':'elen':h.raider?'oarsman':preset;
  const pick=renamed||(records[k]?k:fallback);
  return {key:pick,record:records[pick]||records[h.body?'saga':'ren']};
}
function vertexAt(keys,y){
  let j=0;
  while(j<keys.length-2&&y>keys[j+1][0])j++;
  const [a,v]=keys[j],[b,w]=keys[j+1];
  return v+(w-v)*u(y,a,b);
}
function surface(sex,record){
  const [sheet,x,e,eye,nose,lip,jaw]=record;
  const brow=e-(sex?44:39);
  const c=Math.floor(x/627)*627,t=Math.floor(e/627)*627;
  const ys=[[-141,t+616],[-116,jaw],[-85,lip+44],[-(sex?69:71.5),lip],
   [-56,lip-(lip-nose)*.457],[-(sex?40:43.7),nose],[-32,nose-30],
   [-15,e+46],[-6,e+19],[0,e],[5,e-17],[15,brow],[36,brow-62],[84,t+4]];
  return (attr,i,px,py)=>{
    const x0=Math.abs(px);
    const eyeWeight=bell(py,-1,8.5)*bell(x0,33,16);
    const compressed=px>0?1:-1;
    const dx=Math.abs(px)*eye/32.87;
    const a=dx-.276*Math.max(0,dx-140);
    const b=vertexAt(ys,py)+(py<-.8?1:-1)*3*eyeWeight;
    attr.setXY(i,T.MathUtils.clamp(x+compressed*a,c+11,c+616)/1254,1-T.MathUtils.clamp(b,t+9,t+616)/1254);
  };
}
export function shapeFace(head,h,race){
  const {key,record}=lookup(h,race);
  const [sheet,,,,,,,iris,values]=record;
  const [jaw,cheek,length,nose,brow,chinDrop,tilt,spacing]=values;
  const g=head.geometry,{position:p,uv,grain,color}=g.attributes;
  const eyes=new T.Color(h.iris||iris);
  const soft=!!h.body,elf=race==='elf',orc=race==='orc';
  const reg=record[1]?surface(soft,record):null;
  const mate=sheet+(orc?'|orc':race==='dead'?'|dead':key==='amar'?'|gulf':race==='elf'?'|elf':race==='dwarf'?'|dwarf':'');
  head.material=humanSurface(mate);
  g.userData.profile=key;
  for(let i=0;i<p.count;i++){
    const dx=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,x=Math.abs(dx),s=dx<0?-1:1;
    if(grain.getX(i)===4)color.setXYZ(i,eyes.r,eyes.g,eyes.b);
    if(reg)reg(uv,i,dx,y);
    if(Math.abs(y)>155)continue;
    const front=ease(z,6,68),orbit=bell(x,33,17)*bell(y,0,14.4);
    const slope=bell(y,-41,18)*bell(x,10,9);
    const width=bell(y,-78,33)*bell(x,49,26);
    const zone=bell(x,41,23)*bell(y,-27,21);
    let X=x,Y=y,Z=z;
    X+=jaw*width*ease(z,-14,31)+cheek*zone*.59;
    X+=nose*slope*front+spacing*orbit;
    Y+=tilt*orbit*(x-33)*.15;
    Y-=chinDrop*bell(y,-108,28)*ease(z,-21,56);
    Y-=length*bell(y,-44,17)*bell(x,0,19)*front*.37;
    Z+=length*bell(x,0,13)*bell(y,-32,23)*front;
    Z+=(brow*bell(y,16,9.3)*bell(x,27,22)+cheek*zone*.83)*front;
    Z+=jaw*.35*bell(x,3,34)*bell(y,-105,21)*front;
    if(elf||orc){
      const ear=ease(x,75,88)*ease(y,-43,6)*ease(z,-53,-31)*(1-ease(z,0,19))*(1-ease(y,11,22));
      X+=ear*(elf?38:14);Y+=ear*(elf?53:18);Z-=ear*(elf?27:16);
    }
    if(orc){
      const snout=bell(y,-77,28)*bell(x,0,37)*front;
      X+=x*snout*.23;Z+=13*snout;Y-=snout*2.7;
    }
    p.setXYZ(i,X*s*.001,Y*.001,Z*.001);
  }
  g.computeVertexNormals();
  g.computeBoundingBox();g.computeBoundingSphere();
}
