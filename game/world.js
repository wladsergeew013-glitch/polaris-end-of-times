import {settleWilds,wander,crossing,atRest,spiritNear,peaceable,animalTitle,animalHeight,keepers} from './ranges.js';
import {prepare,proceed,throwTime} from './assist.js';
import {markBlade,washSteel} from './steel.js';
import {entrances,moveInside} from './homes.js';
import {flourTrail,readGround} from './hunt.js';
import {cycles} from './duel.js';
import {footwork,displacement,stride} from './footwork.js';
import {threats,trespass} from './letter.js';
import {dock,windlass,bellPost,crankSpot} from './pier.js';
import {freshFerry,rescued,castAtProw,stepFerry,ferryGoal} from './ferry.js';
import {citizenDestination,walkTo,tickLife,reward,gainExperience,xpLevel,notice,relate} from './life.js';
import {newTown,firstEntry,log,disturb,advance,haunting,startRaid,settleRaid,startHunt} from './cycle.js';
export {log};
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const point=(x,z)=>({x,z});
export const road=[
  [[-154,120],[-143,116],[-134,107],[-124,105]],
  [[-5,40],[0,24],[0,11],[1,4],[0,-8],[0,-17],[0,-38]],
  [[-39,4],[-28,6],[-15,5],[0,8],[13,10],[22,3],[30,0],[39,-1]],
  [[-16,6],[-20,14],[-16,22],[0,24],[15,21],[14,10]],
  [[0,-17],[-9,-23],[-10,-29],[0,-36],[10,-29],[9,-23],[0,-17]],
  [[0,2],[9,1],[18,-4],[29,-5]], [[-21,6],[-24,-4],[-33,-5]],
  [[-5,40],[5,62],[-19,88],[-28,121],[-18,148]],
  [[-39,4],[-53,9],[-78,32],[-111,34],[-142,52],[-158,73],[-124,105],[-61,95],[-19,88]],
  [[39,-1],[59,8],[77,22],[96,12],[127,18],[151,32],[174,22],[195,16]],
  [[151,32],[141,74],[93,103],[42,94],[5,62]],
  [[-111,34],[-136,4],[-136,-24],[-149,-56],[-161,-90],[-117,-132],[-71,-109],[-18,-93]],
  [[-10,-29],[-39,-50],[-84,-39],[-119,-64],[-149,-56]],
  [[10,-29],[45,-53],[92,-57],[136,-88],[165,-42],[129,-21],[129,4],[127,18]],
  [[0,-35],[-9,-49],[4,-72],[-18,-93],[-7,-131],[-17,-158],[0,-190],[0,-208]],
  [[-117,-132],[-96,-171],[-49,-177],[-17,-158]],
  [[136,-88],[110,-126],[59,-138],[-7,-131]],
  [[110,-126],[146,-172],[101,-196],[61,-178],[0,-190]],
  [[-17,-158],[-32,-190],[0,-208],[31,-188],[-7,-151]]
];
export const bridges=[0,-136,129];
export const regions=[
  ['Тихая Заводь',0,8],['Медный кряж',-142,52],['Лес тысячи имён',-149,-56],
  ['Утонувший порт',151,32],['Три Весла',136,-88],['Белый архив',-117,-132],
  ['Застава путников',-28,121],['Зеркальные поля',93,103],['Исток тумана',0,-200],
  ['Старая звонница',0,-39],['Ледяной венец',101,-196],['Лесопилка',-78,32]
];
export const region=s=>s.x<-101&&s.z>91?'Старый тракт':regions.reduce((a,b)=>Math.hypot(s.x-b[1],s.z-b[2])<Math.hypot(s.x-a[1],s.z-a[2])?b:a)[0];
const stretches=road.flatMap(line=>line.slice(1).map(([x,z],i)=>{
  const [a,b]=line[i],u=x-a,v=z-b;
  return {a,b,u,v,inv:1/(u*u+v*v)};
}));
export function pathDistance(x,z){
  let d=99*99;
  for(let i=0;i<stretches.length;i++){
    const {a,b,u,v,inv}=stretches[i];
    const px=x-a,pz=z-b,t=clamp((px*u+pz*v)*inv,0,1);
    const dx=px-u*t,dz=pz-v*t;
    d=Math.min(d,dx*dx+dz*dz);
  }
  return Math.sqrt(d);
}
export function riverZ(x){
  const k=clamp((Math.abs(x)-38)/34,0,1)*clamp(Math.abs(x-(x<0?-136:129))/30,0,1);
  return -11+k*(8*Math.sin(x*.066)+3*Math.cos(x*.17)+(x<0?-1:1)*19*Math.sin(Math.min(1,(Math.abs(x)-38)/94)*Math.PI)**2);
}
export const water=(x,z)=>!dock(x,z)&&Math.abs(z-riverZ(x))<3.25&&!bridges.some(b=>Math.abs(x-b)<2.05);
export const stamina=s=>100+3*(xpLevel(s)-1)+(s.flags.boots?12:0);
export function ground(x,z){
  const river=Math.abs(z-riverZ(x));
  const base=(.42*Math.sin(x*.17+z*.12)+.28*Math.cos(z*.27)+.14*Math.sin(x*.37-z*.32))*
      clamp((river-4)/5,0,1)*clamp((Math.hypot(x,z+34)-5)*.24,0,1);
  const hill=clamp((-z-16)*.12,0,2.1)+clamp((z-16)*.24,0,4.0)
       +clamp(Math.abs(x)-26,0,14)*.21;
  const outer=clamp((Math.max(Math.abs(x),Math.abs(z))-37)/28,0,1);
  const ridge=4.8+3*Math.sin(x*.066)*Math.cos(z*.051)+2.5*Math.sin(z*.09+x*.024)
       +clamp((-z-90)*.18,0,18)+clamp((Math.abs(x)-165)*.46,0,19)+clamp((z-122)*.47,0,18);
  // The old road crosses a glacial shelf above the river. Keep the
  // gate, ferry, shallows and the three playable bridge approaches level.
  const a=clamp((-x-79)/76,0,1),b=clamp((z-61)/66,0,1);
  const shelf=(23*a*b+2.1*a*b*Math.sin((x+z)*.12))*(1-.09*clamp((-148-x)*.13,0,1));
  const rim=clamp((Math.max(Math.abs(x),Math.abs(z+36))-176)/55,0,1);
  const spine=3.6*Math.sin(x*.071+Math.sin(z*.088))*Math.cos(z*.051+x*.009);
  const crag=clamp((-z-67)/75,0,1);
  return (base+hill*(1-outer)+(ridge+crag*(6+spine)+rim*(18+3*spine)+shelf)*outer)*clamp((river-4)/18,0,1)**(.1+.74*clamp((Math.abs(x)-18)/12,0,1))-1.6*clamp((4-river)/1.8,0,1);
}
export function height(x,z){
  if(dock(x,z))return .134;
  if(bridges.some(b=>Math.abs(x-b)<2.5)&&Math.abs(z+11)<5)return .12+.35*Math.cos((z+11)*Math.PI/10);
  // Match the exact diagonal and spacing used for the rendered ground.
  // Especially on steep north slopes, the coarse mesh differs from the noise function.
  const dx=x>=-50&&x<50?.5:1,dz=z>=-50&&z<50?.5:1;
  const u=Math.floor(x/dx)*dx,v=Math.floor(z/dz)*dz,i=(x-u)/dx,j=(z-v)/dz;
  return (1-Math.max(i,j))*ground(u,v)+Math.min(i,j)*ground(u+dx,v+dz)+
    (i>j?(i-j)*ground(u+dx,v):(j-i)*ground(u,v+dz));
}
export const buildings=[
  [-7,6,6.6,5.6,.15,0],[-13,14,5.3,4.6,-.38,1],[8,6,5.3,4.5,-.35,2],
  [18,13,5.6,5.1,-.38,3],[-18,0,5.2,4.8,.22,1],[8,18,4.7,4.1,-.27,0],
  [-9,20,4.1,3.8,.36,2],[-29,13,6,5.2,.23,1],[22,-1.7,4,3.6,.42,3],
  [-10,-3,4.7,4.1,.5,2],[10,-4.5,4.6,4.2,-.12,1],
  [-20,-29,6,5,.25,3],[22,-32,6,5,-.45,3],[31,22,6,5,-.4,1],[-28,23,6,5,.12,3]
];
export const solids=buildings.map(([x,z,w,d,a])=>({x,z,w:w*.5+.32,d:d*.5+.32,a}));
solids.push({x:0,z:-39,r:2.55},{x:-21,z:19,r:2.4},{x:13,z:-21,r:1.55},{x:-13,z:-21,r:1.55});
const obstacles=new Map();
export const resetBarriers=()=>obstacles.clear();
const cell=(x,z)=>Math.floor(x/8)*1000+Math.floor(z/8);
export function barrier(x,z,r,low=false){
  for(let u=x-r-1;u<x+r+10;u+=8)for(let v=z-r-1;v<z+r+10;v+=8){
    const key=cell(u,v);
    if(!obstacles.has(key))obstacles.set(key,[]);
    obstacles.get(key).push({x,z,r,low});
  }
}
export function blocked(x,z,r=.32,aboveGround=false) {
  if(Math.abs(x)>205||z>150||z< -225)return true;
  for(const p of obstacles.get(cell(x,z))||[])if(!(aboveGround&&p.low)&&(x-p.x)**2+(z-p.z)**2<(p.r+r)**2)return true;
  if(Math.abs(x)>40||Math.abs(z)>48)return false;
  for(const s of solids){
    let u=x-s.x,v=z-s.z;
    if(s.r){if(u*u+v*v<(r+s.r)**2)return true;continue}
    const c=Math.cos(s.a),d=Math.sin(s.a);
    if(Math.abs(u*c-v*d)<s.w+r&&Math.abs(v*c+u*d)<s.d+r)return true;
  }
  return false;
}
export function move(p,x,z,r=.32) {
  if(!blocked(p.x+x,p.z,r))p.x+=x;
  if(!blocked(p.x,p.z+z,r))p.z+=z;
}
export const people={
  rada:{name:'Рада',role:'Хозяйка «Двух щук»',spots:[[-3.4,10],[-5,10],[-4,10]],color:2},
  sever:{name:'Север',role:'Смотритель колокола',spots:[[3,-2],[3,2],[3,-5]],color:0},
  lina:{name:'Лина',role:'Паромщица',spots:[[26,-4],[27,1],[25,3]],color:1},
  alva:{name:'Альва',role:'Эльфийка • хранительница рощи',spots:[[-15,4],[-18,5],[-16,4]],color:1},
  elen:{name:'Элен',role:'Эльф • наставник созвучия',spots:[[2.2,19],[2.5,17],[2.2,20]],color:3},
  bren:{name:'Брен',role:'Литейщик',spots:[[13,12],[13,9],[13,14]],color:4},
  ork:{name:'Горн',role:'Вожак клана Трёх Вёсел',spots:[[130,-85],[132,-89],[128,-86]],color:2},
  yar:{name:'Яр',role:'Сын Рады',spots:[[-2,11],[-3,12],[-2,11]],color:5},
  folk1:{name:'Март',role:'Разносчик',spots:[[6,12],[1,9],[-3,12]],color:5},
  veya:{name:'Вея',role:'Гномка • рудознатец',spots:[[-21,7],[-22,5],[-21,9]],color:5},
  folk3:{name:'Иль',role:'Ученик звонаря',spots:[[3,15],[3,8],[3,4]],color:1}
};
for(const [id,name,role,x,z,color,race] of [
  ['gateWest','Мирон','Дозорный западных ворот',-4,-28,3,'human'],
  ['gateEast','Тая','Дозорная восточных ворот',5,-29,1,'human'],
  ['guard','Влас','Старший дозора',2,-5,0,'human'],
  ['ruta','Рута','Лекарка с парома',31.77,-8.63,1,'human'],
  ['farmer','Лука','Крестьянин',-24,16,5,'human'],
  ['herder','Ася','Пастушка',6,26,1,'human'],
  ['ruan','Руан','Рыцарь из Ардена',46,2,2,'human'],
  ['mira','Мира','Лекарь из лазарета',-4,15,3,'human'],
  ['dan','Дан','Дозорный Ардена',20,3,0,'human'],
  ['dora','Дора','Старшая лесопилки',-18,18,5,'dwarf'],
  ['sava','Сава','Плотник',-81,34,2,'human'],
  ['worker','Стай','Подмастерье Доры',-75,34,0,'dwarf'],
  ['vera','Вера','Сторож затопленного причала',141,37,5,'human'],
  ['torr','Торр','Гном • глухой литейщик',-147,48,2,'dwarf'],
  ['loth','Лот','Эльф • хранитель рощи',-143,-53,1,'elf'],
  ['ursa','Урса','Орчиха • тень у камня',141,-85,4,'orc'],
  ['ost','Ост','Почтмейстер южной заставы',-23,117,4,'human'],
  ['sen','Сен','Эльф • последний писец',-112,-128,0,'elf'],
  ['sayana','Саяна','Посланница Степного союза',-8.3,28.1,3,'human'],
  ['amar','Амар','Купец из Медных Гаваней',20,6.65,4,'human']
])people[id]={name,role,spots:[[x,z],[x+2,z],[x+1,z+2]],color,race};
export const raceOf=id=>people[id]?.race||(['elen','alva'].includes(id)?'elf':['bren','veya'].includes(id)?'dwarf':id==='ork'?'orc':'human');
export const peoples={human:['Человек','Универсал · быстрее учит в пути'],elf:['Эльф','Созвучие · +4 к силе заклинаний'],dwarf:['Гном','Горное дело · +1 руды и камня'],orc:['Орк','Стойкость']};
export const withFolk=(s,race)=>Object.keys(s.party).some(id=>raceOf(id)===race);
export const objects=[
  ['winch','Лебёдка',windlass.x,windlass.z,'winch'],['watchbell','Колокол дозора',bellPost.x,bellPost.z,'watchbell'],
  ['tag','Медный жетон',38,-6.71,'tag'],
  ...Object.values(keepers).map(p=>[p.id,p.title,p.x,p.z,p.kind]),
  ['mill','Стол заказов',-78,32,'table'],['lamp','Паромный фонарь',34,-5,'lamp'],
  ['ledger','Судовой журнал',151,32,'book'],['bell','Первый колокол',0,-201,'bell'],
  ['forge','Гномья плавильня',-142,52,'rune'],['oak','Древо имён',-149,-56,'rune'],
  ['clan','Клятвенный камень',136,-88,'rune'],['archive','Белый архив',-117,-132,'book'],
  ['south','Почтовый тайник',-28,121,'chest'],['mirror','Зеркальный колодец',93,103,'rune'],
  ['crown','Ледяной венец',101,-196,'rune'],['home','Путевой столб · Заводь',-4.9,25,'post'],
  ['chest','Сундук литейщика',14,16,'chest'],['fire','Костёр у трактира',-8.8,11.87,'fire'],['dummy','Соломенное чучело',-3.8,21,'dummy'],
  ['tracks','Следы у воды',29,-5.7,'tracks'],['den','Украденная мука',68,21,'book'],
  ['rune1','Северная вязь',0,-185,'rune'],['rune2','Западная вязь',-32,-190,'rune'],['rune3','Восточная вязь',31,-188,'rune'],
  ...entrances(buildings),
  ['cave0','Старый штрек',-52,2,'cave'],['cave1','Синие своды',-118,44,'cave'],
  ['note','Записка в бутылке',-25,-6,'book'],
  ...[[-4,18],[4,21],[-12,8],[-14,3],[-19,7],[-23,9],[-20,-3],[17,5],[29,-4],[12,16],[-8,-17],[5,-20],[7,-31],[19,20],[-30,3]].map(([x,z],i)=>['h'+i,'Синецвет',x,z,'herb']),
  ['fleece','Клочок шерсти',6,35,'fleece'],['sheep','Овца в паутине',21,49,'sheep'],
  ...[[-35,19],[-42,12],[-48,8],[-44,4],[28,31],[38,20],[-61,13],[37,47],[18,39],[-72,46]].map(([x,z],i)=>['tree'+i,'Сосна с зарубкой',x,z,'wood']),
  ...[[-39,12],[-46,6],[-50,7],[-34,21],[43,23],[30,37],[-79,44],[-115,82]].map(([x,z],i)=>['stone'+i,'Каменная осыпь',x,z,'stone']),
  ...[[-43,7],[-46,3],[-49,9],[-106,47],[-148,43],[-112,-88],[109,-31],[-119,49],[-56,-70],[83,-47]].map(([x,z],i)=>['m'+i,'Медная жила',x,z,'ore'])
].map(([id,name,x,z,type])=>({id,name,x,z,type}));
export const object=id=>objects.find(o=>o.id===id);
export const skillNames={blade:'Клинок',guard:'Блок',archery:'Стрельба',echo:'Созвучие',step:'Ловкость',gather:'Сбор',craft:'Ремесло',voice:'Речь'};
export const endings={
  keep:['По эту сторону','С последним ударом проход закрылся. На рассвете в Заводи впервые за неделю пропели петухи. Рада надела фартук, села у парома и до вечера так и не открыла трактир. Яр остался в Ардене.'],
  break:['Открытая река','Бронза треснула. По реке поплыли сотни огней. Яр пришвартовал первый паром с людьми из Ардена. На дне второй лодки зашевелились мёртвые. Лина повела беженцев к трактиру.'],
  share:['Час добровольцев','Малые колокола подхватили зов. Впервые Арден увидел рассвет. Яр вернулся, а часы Заводи перескочили с полуночи на час. Так будет каждую ночь, пока добровольцы держат проход.']
};
function newcomers(){
  return [[-77,30],[-82,32],[-73,32],[22,3],[26,1]].map(([x,z],i)=>{
    const raid=i<3,max=raid?54:44;
    return {x,z,homeX:x,homeZ:z,hp:max,max,kind:raid?'raider':'dead',raid,refugee:!raid,boss:false,cooldown:0,wind:0};
  });
}
export function upgrade(s){
  if(s.campaign!==4)throw new Error('В тестовой версии начните заново');
  s.hero.race=0;
  for(const key of ['wood','stone','silk','scrap','leather'])s[key]??=0;
  if(s.flags.mine)s.flags.pick=true;
  s.town.stock??=0;
  if(!s.foes.some(e=>e.ambush)){
    const missing=createGame(s.hero,s.id).foes.filter(e=>e.ambush||e.weaver);
    s.foes.splice(-1,0,...missing);
  }
  settleWilds(s,nearestFree);
  return s;
}
export function speciesName(e){
  if(e.species&&animalTitle[e.species])return animalTitle[e.species];
  return e.weaver?'Луговой тенётник':e.ambush?'Сухой утопленник':e.drowned?'Утопленник':e.raid?'Налётчик':e.scout?'Мёртвый лазутчик':({dead:'Мёртвый латник',orc:'Орк-варвар',boss:'Вестник'})[e.species||e.kind]||'Зверь';
}
export function createGame(hero,id){
  hero={...hero,race:0};
  const mobs=[[63,-1],[69,5],[-59,47],[-63,52],[4,-52],[-38,-47],[29,-59],[114,-97],[116,-94],
    [81,16],[83,29],[144,29],[156,31],[150,40],[-87,-37],[-127,72],[-134,80],[-138,-73],[-157,-79],
    [-113,-131],[-122,-129],[150,-98],[148,-96],[144,-106],[66,-56],[45,-50],[92,93],[85,106],[-51,91],[-11,83],
    [103,-192],[88,-194],[-10,-128],[-19,-153],[-26,-183],[21,-173],[2,-178],[0,-195]];
  const s={version:1,campaign:4,ferry:freshFerry(),contacts:{},residents:{},xp:0,pelts:0,wood:0,stone:0,leather:0,scrap:0,silk:0,quick:Array(8).fill(null),lessons:0,permanent:null,sortie:null,mind:0,nextWhisper:40,dream:null,town:newTown(),id,hero,seconds:0,clock:9.5,x:0,z:24,yaw:0,pitch:.156,zoom:4.15,hp:100,energy:100,party:{},trail:[],
    mode:'blade',lock:-1,guardTime:0,charge:0,riposte:0,combo:0,lastHit:-5,arrows:[],
    coins:2,herb:0,ore:0,potion:1,trust:0,flags:{},taken:{},skills:Object.fromEntries(Object.keys(skillNames).map(k=>[k,0])),
    foes:mobs.map(([x,z],i)=>{
      const kind=i===mobs.length-1?'boss':i===7||i===8||i>=21&&i<=23?'orc':
        [2,3,5,9,10,14,15,16,17,18,24,25,26,27,28,29].includes(i)?'beast':'dead';
      const max={dead:44,beast:39,orc:72,boss:175}[kind];
      return {x,z,homeX:x,homeZ:z,hp:max,max,kind,scout:kind==='dead'&&[0,4,11,19,32,35].includes(i),...(kind==='beast'?{species:i%2?'boar':'wolf'}:{}),boss:kind==='boss',cooldown:0,wind:0};
    }),
    journal:[firstEntry]};
  s.foes.splice(s.foes.length-1,0,...newcomers());
  const wild=[];
  for(const [species,points] of Object.entries({
    wolf:[[-94,-61],[-90,-65],[-57,-93],[-61,-90],[74,-40],[81,-44],[-88,56],[99,53],[166,67],[43,82],[-163,23]],
    boar:[[-48,24],[-109,19],[-172,97],[-152,-33],[59,42],[31,63],[117,77],[163,-33],[-105,-97]],
    hare:[[-12,35],[35,25],[-41,14],[-49,21],[-58,36],[28,38],[76,-68],[-81,-56],[-143,26],[-132,81],[83,79]],
    deer:[[-44,54],[-46,57],[-123,-44],[-107,-68],[24,54],[30,55],[102,32],[114,111],[171,97],[-71,119]]
  }))for(let [x,z] of points){
    const timid=['hare','deer'].includes(species);
    let home=nearestFree(x,z);
    const max=timid?18:species==='wolf'?34:46;
    wild.push({...home,homeX:home.x,homeZ:home.z,hp:max,max,kind:'beast',species,timid,wind:0,cooldown:0});
  }
  s.foes.splice(-1,0,...wild,...[29.36,34.34].map((x,i)=>({
    x,z:-9.03,homeX:x,homeZ:-7.08,hp:32,max:32,kind:'dead',drowned:true,scout:!!i,boss:false,cooldown:1.55,wind:0
  })));
  s.foes.splice(-1,0,...[[-3,-30],[3,-32]].map(([x,z])=>({
    x,z,homeX:x,homeZ:z,hp:41,max:41,kind:'dead',breach:true,scout:true,boss:false,cooldown:1.55,wind:0
  })));
  s.foes.splice(-1,0,...[[20,47,'beast',39],[68,23,'dead',42]].map(([x,z,kind,hp],i)=>({
    x,z,kind,hp,max:hp,homeX:x,homeZ:z,ambush:!!i,weaver:!i,species:i?null:'spider',cooldown:.54,wind:0
  })));
  for(const e of s.foes)if(blocked(e.x,e.z)){
    Object.assign(e,nearestFree(e.x,e.z));e.homeX=e.x;e.homeZ=e.z;
  }
  settleWilds(s,nearestFree);
  return s;
}
function nearestFree(x,z){
  for(let n=0;n<100;n++){
    const u=x+Math.sin(n*2.4)*n*.1,v=z+Math.cos(n*2.4)*n*.1;
    if(!blocked(u,v,.45)&&!water(u,v))return point(u,v);
  }
  return point(x,z);
}
export function npcAt(s,id){
  return s.party[id]||s.residents[id]||citizenDestination(s,id);
}
export function visibleNPC(s,id){
  const f=s.flags;
  if(id==='ruta')return rescued(s);
  if(id==='ork')return true;
  if(id==='ursa')return !!f.oak;
  if(id==='yar')return ['share','break'].includes(f.end);
  if(id==='ruan')return !!f.signal;
  if(id==='mira')return f.signal==='infirmary';
  if(id==='dan')return f.signal==='patrol';
  if(id==='gateWest'||id==='gateEast')return !!f.stockade;
  if(id==='worker')return ['staffing','repairs','work'].includes(s.town.mill);
  if(id==='sava')return !!f.rescued;
  return true;
}
export const opened=f=>!!(f.forge&&f.oak&&f.clan);
export function active(s,e){
  if(!e||e.hp<=0)return false;
  if(e.keeper)return s.flags[e.species]==='wrath';
  if(e.weaver)return !!s.flags.fleece;
  if(e.ambush)return !!s.flags.ambush;
  if(e.breach)return trespass(s.flags);
  if(e.drowned)return s.ferry.phase==='defence'&&!s.ferry.purified;
  if(e.raid)return s.town.mill==='siege';
  if(e.refugee)return s.flags.end==='break'&&s.town.tower<2;
  if(e.boss)return opened(s.flags);
  if(e.kind==='orc')return !s.flags.alliance;
  return true;
}
export const sites=['home','ledger','forge','oak','clan','archive','south','mirror','crown','bell','mill','passage'];
const posts={ledger:[146,33],forge:[-139,55],oak:[-144,-53],clan:[130,-91],archive:[-111,-133],south:[-24,118],mirror:[96,106],crown:[97,-193],bell:[4,-198],mill:[-73,34],passage:[-121,104]};
for(const [site,[x,z]] of Object.entries(posts))objects.push({site,id:'post-'+site,x,z,type:'post',name:'Путевой столб · '+(site==='passage'?'Старый тракт':region({x,z}))});
object('home').site='home';
export const signpost=id=>object(id==='home'?id:'post-'+id);
export const postHere=s=>!s.room&&!s.dream&&sites.find(id=>dist(signpost(id),s)<=2.9);
export const siteName=id=>id==='passage'?'Старый тракт':region(signpost(id));
export const unlocked=(s,id)=>id==='home'||s.flags['visit'+id];
function landing(s,o){
  const taken=[];
  for(const [i,p] of [s,...Object.values(s.party)].entries()){
    for(let n=0;n<100;n++){
      const a=i===0&&n===0?0:2.4*(i+n),d=2+Math.floor(n/9)*.54;
      const x=o.x+d*Math.sin(a),z=o.z+d*Math.cos(a);
      if(!blocked(x,z,.44)&&!water(x,z)&&taken.every(q=>Math.hypot(q.x-x,q.z-z)>1.65)){
        p.x=x;p.z=z;p.moving=0;p.face=Math.PI;taken.push(p);break;
      }
    }
  }
}
export function travel(s,id,say){
  const from=postHere(s);
  if(!from){say('Подойдите к путевому столбу');return false}
  if(from===id||!sites.includes(id)||!unlocked(s,id)||s.ferry.hauling||s.swim)return false;
  if(s.motion||s.strike||s.foes.some(e=>active(s,e)&&!e.timid&&dist(e,s)<8)){say('Сначала отойдите от врагов');return false}
  const o=signpost(id);
  landing(s,o);s.trail=[];advance(s,1,say);s.yaw=0;s.lock=-1;s.swim=false;s.arrows=[];
  say('Переход • '+siteName(id));return true;
}
export function visibleObject(s,o){
  const f=s.flags;
  if(o.id in s.taken)return false;
  switch(o.id){
    case 'fleece':return !!f.flock&&!f.fleece;
    case 'sheep':return !!f.fleece&&!f.rescuedSheep;
    case 'den':return !!f.ambush&&!f.huntLost;
    case 'tag':return s.ferry.phase==='lost';
    case 'ledger':return !f.book;
    case 'chest':return !f.stolen;
    default:return true;
  }
}
export const level=(s,skill)=>Math.min(6,1+Math.floor(Math.sqrt(s.skills[skill]/4)));
export const goal=(s)=>{
  const f=s.flags;
  if(f.end)return ['Акт I завершён',endings[f.end][0]+' • Вернитесь к Раде','rada'];
  if(!f.start)return ['Крыша на ночь','Спросите Раду о работе у «Двух щук»','rada'];
  if(!f.told)return ['Ночная вахта','Найдите Лину у восточной переправы','lina'];
  if(!f.lit)return ['Ночная вахта','Зажгите фонарь у воды','lamp'];
  const job=ferryGoal(s);if(job)return job;
  if(!f.signal)return ['Смена окончена','Поспите у костра возле трактира','fire'];
  if(!f.knight)return ['Друг со стены','Найдите раненого на дороге в порт','ruan'];
  if(s.sortie?.quest==='port')return ['К затопленным домам','Ведите Руту и Власа в Утонувший порт','ledger'];
  if(!f.book)return ['Чужой почерк','Ищите судовой журнал в Утонувшем порту','ledger'];
  if(!f.truth)return ['Тайна колокола','Покажите журнал Северу в Заводи','sever'];
  if(!f.forge)return ['Поход на север','Исследуйте плавильню Медного кряжа','forge'];
  if(!f.oak)return ['Под одним небом','Коснитесь Древа имён, чтобы вернуться в Арден','oak'];
  if(!f.clan)return ['Бегущие с севера','Найдите клятвенный камень в Трёх Вёслах','clan'];
  if(!f.guard&&f.candle){
    let rune=['rune2','rune1','rune3'].filter(k=>!f[k]).sort((a,b)=>dist(s,object(a))-dist(s,object(b)))[0];
    return ['Вестник ночи','Зажгите три вязи или одолейте Вестника',rune||'bell'];
  }
  if(!f.guard)return ['Вестник ночи','Одолейте Вестника на севере или найдите Альву','boss'];
  if(!f.vigil)return ['Вахта под Полярисом','Коснитесь колокола, чтобы вернуться в ночь до падения Ардена','bell'];
  return ['Голос Заводи','Решите судьбу Яра у колокола','bell'];
};
export function target(s,id){
  if(id.startsWith('post:'))return signpost(id.slice(5));
  if(id==='pin')return s.pin;
  if(sites.includes(id)&&id==='passage')return signpost(id);
  if(id==='trail')return flourTrail[s.trace||0];
  if(id.startsWith('seen:'))return s.contacts[id.slice(5)];
  if(people[id])return npcAt(s,id);
  if(id==='breach')return threats(s).sort((a,b)=>dist(s,a)-dist(s,b))[0]||npcAt(s,'guard');
  if(id==='drowned')return s.foes.filter(e=>e.drowned&&active(s,e)).sort((a,b)=>dist(s,a)-dist(s,b))[0]||windlass;
  if(id==='boss')return s.foes.at(-1);
  if(id in keepers)return s.foes.find(e=>e.species===id)||keepers[id];
  if(id==='herb'||id==='ore')return objects.filter(o=>o.type===id&&visibleObject(s,o)).sort((a,b)=>dist(a,s)-dist(b,s))[0]||object(id==='ore'?'cave0':'fire');
  return object(id);
}
export function near(s){
  const nearby=Object.keys(people).filter(id=>visibleNPC(s,id)&&!s.party[id]).map(id=>({id,...npcAt(s,id),name:people[id].name,type:'person'}))
    .concat(objects.filter(o=>visibleObject(s,o))).filter(o=>dist(o,s)<(o.type==='bell'?3.3:o.type==='door'?1.69:2.55));
  s.foes.forEach((e,i)=>{if(e.loot&&!e.looted&&dist(e,s)<2.5)nearby.push({id:'loot'+i,index:i,x:e.x,z:e.z,name:'Обыскать · '+speciesName(e),type:'loot'})});
  const priority=o=>s.ferry.deadline&&o.id==='winch'&&s.ferry.phase!=='defence'?5:
    s.ferry.deadline&&o.id==='watchbell'&&!s.ferry.alarm?5:
    s.ferry.phase==='ashore'&&o.id==='ruta'?6:o.type==='loot'?1:o.type==='door'?-.32:0;
  return nearby.sort((a,b)=>priority(b)-priority(a)+dist(a,s)-dist(b,s));
}
export function train(s,k,x,say){
  let old=level(s,k);
  s.skills[k]+=x*(withFolk(s,'human')?1.1:1);
  if(old<level(s,k))say(skillNames[k]+'  •  Уровень '+level(s,k));
}
export function potion(s,say){
  if(!s.potion||s.hp>=100)return say(s.potion?'Здоровье полное':'Зелья закончились');
  s.potion--;s.hp=Math.min(100,s.hp+48+level(s,'craft')*4);say('Выпито зелье');
}
export function brew(s,say){
  if(s.herb<2)return say('Нужно два синецвета');
  s.herb-=2;s.potion+=level(s,'craft')>=3?2:1;
  train(s,'craft',3,say);say('Приготовлено зелье');
}
export const modes={
  blade:['Клинок',null,3.05],bow:['Лук','bow',27],spark:['Искра','spark',17],
  frost:['Иней','frost',18],chain:['Грозовая цепь','chain',16]
};
export const facing=(s,e)=>Math.atan2(e.x-s.x,s.z-e.z);
const relative=(s,e)=>Math.atan2(Math.sin(facing(s,e)-s.yaw),Math.cos(facing(s,e)-s.yaw));
export function clearLine(a,b){
  const n=Math.ceil(dist(a,b)*2);
  for(let i=1;i<n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
    if(blocked(x,z,0,true))return false;
  }
  return true;
}
export function lockOn(s,cycle=false){
  const options=s.foes.filter(e=>active(s,e)&&dist(s,e)<29&&clearLine(s,e))
    .sort((a,b)=>(Number(!!a.timid)-Number(!!b.timid))*48+Math.abs(relative(s,a))*9+dist(s,a)-Math.abs(relative(s,b))*9-dist(s,b));
  const last=s.foes[s.lock];
  if(!cycle&&options.includes(last))return last;
  const e=options[(options.indexOf(last)+1)%options.length];
  s.lock=e?s.foes.indexOf(e):-1;
  return e;
}
export function selectMode(s,name,say){
  let [title,need]=modes[name];
  if(need&&!s.flags[need]){
    say({bow:s.flags.huntLost?'Закажите лук у Доры после запуска лесопилки':'Лук у Марта за расследование или у Доры на лесопилке',spark:'Научитесь у Элена на южной дороге',frost:'Альва учит Инею за три синецвета',chain:'Элен учит Цепи при Созвучии II'}[name]);return false;
  }
  if(s.sheathed||name!==s.mode)s.equip={prev:s.sheathed?'':s.mode,at:s.seconds};
  s.mode=name;s.aiming=false;if(name==='bow')s.lock=-1;s.sheathed=false;s.charge=0;s.guardTime=0;
  say(title);return true;
}
function damageFoe(s,e,damage,fx,skill,civilian=false,origin=s){
  if(e.hp<=0)return;
  e.hp=Math.max(0,e.hp-damage);e.hitAt=s.seconds;
  if(!civilian)e.tagged=true;
  if(skill==='blade'&&!e.boss)markBlade(s,e);
  if(skill)train(s,skill,1,txt=>fx('say',txt));
  fx('hit',e,damage,origin);
  if(!e.hp){
    const earned=reward(s,e,fx,civilian,origin);
    if(e.breach&&!threats(s).length){
      log(s,'Следы у калитки оборвались. На северной дороге снова можно ходить без дозора.');
      s.trust++;relate(s,'guard',1,'Очистил северную дорогу');
    }
    if(e.boss){s.flags.guard=true;log(s,'Вестник исчез. Сквозь трещину в небе видна крепость Арден.');disturb(s,16)}
    if(s.foes[s.lock]===e)s.lock=-1;
    if(e.keeper){
      s.flags[e.species]='slain';
      log(s,e.species==='leshy'?'Последний корень отцепился от узды. Надо рассказать Саяне, как открылась дорога.':'В волне мелькнуло имя. На мокром дереве снова видны буквы. Пора к Амару.');
    }
    if(e.weaver){s.flags.weaverDead=true;log(s,'Тенётник погиб. Надо вызволить овцу из паутины.')}
    if(e.ambush&&!s.foes.some(m=>m.ambush&&m.hp>0))log(s,'Под корнями видны тюки. Стоит осмотреть бечёвку.');
    if(e.raid)settleRaid(s,txt=>fx('say',txt));
    fx('kill',e,earned);
  }
}
export function beginSwing(s,side='left'){
  if(s.room||s.sheathed||s.motion||s.strike||s.ferry.hauling||s.guardTime>0||s.energy<9||s.swim)return false;
  if(!Object.hasOwn(cycles,side))return false;
  const from=Math.max(s.guardBlend||0,s.lock>=0?1:clamp((s.lastHit+2.73-s.seconds)/.61,0,1));
  s.strike={side,t:0,...cycles[side],hit:false,from};
  s.energy-=9;return true;
}
export function evade(s,dir,jump=false,sprint=dir.run??s.sprinting){
  if(s.room||s.dream||s.motion||s.strike||s.swim||s.ferry.hauling||s.hp<=0)return false;
  const engaged=s.lock>=0||s.guardTime>0||s.seconds-s.lastHit<2.7||
    s.foes.some(e=>!e.timid&&active(s,e)&&dist(s,e)<4.8);
  const motion=footwork(s,dir,jump,sprint,engaged,blocked);
  if(!motion)return false;
  s.motion=motion;s.sprinting=false;
  s.energy-=motion.cost;s.guardTime=0;s.guardBlend=0;s.aiming=false;s.charge=0;
  if(!jump&&s.lessons===3)s.lessons=4;
  return true;
}
function combatStep(s,dt,p,fx){
  const a=s.strike,m=s.motion;
  if(a){
    a.t+=dt;
    if(!a.hit&&a.t>=a.contact){
      a.hit=true;attack(s,'blade',fx,a.side,0,true);
      const dummy=object('dummy');
      if(dist(s,dummy)<3.05&&Math.abs(relative(s,dummy))<1.38){
        fx('practice',dummy);
        if((s.lessons===0&&a.side!=='front')||(s.lessons===1&&a.side==='front'))s.lessons++;
      }
    }
    if(a.t>=a.duration)s.strike=null;
    p={...p,x:p.x*.42,z:p.z*.42,block:false,busy:true,run:false};
  }
  if(m){
    p=displacement(m,dt);
    if(m.t>=m.duration)s.motion=null;
  }
  if(p.block&&s.lessons===2&&dist(s,object('dummy'))<4)s.lessons=3;
  if(s.lessons===4&&!s.flags.trained){s.flags.trained=true;gainExperience(s,25);s.potion++;log(s,'Урок у чучела пройден. Элен отдал зелье.');fx('say','Урок окончен · +25 опыта и зелье')}
  return p;
}
// The reticle uses the same camera ray as the shot. Lock-on belongs to spells and melee only.
export function bowRay(s,view,range=modes.bow[2]){
  const dir=view?.dir||{x:Math.sin(s.yaw)*Math.cos(s.pitch),y:-Math.sin(s.pitch),z:-Math.cos(s.yaw)*Math.cos(s.pitch)};
  const origin=view?.origin||{x:s.x,y:height(s.x,s.z)+1.42,z:s.z};
  const skip=view?Math.max(0,(s.x-origin.x)*dir.x+(s.z-origin.z)*dir.z+(height(s.x,s.z)+1.42-origin.y)*dir.y):0;
  let end=skip+range,index=-1;
  for(let i=0;i<s.foes.length;i++){
    const e=s.foes[i];if(!active(s,e)||dist(s,e)>range+.4)continue;
    const [w,h]=e.boss?[1,1.58]:e.kind==='beast'?[e.species==='hare'?.247:e.species==='fox'?.29:e.keeper?.634:.55,animalHeight[e.species]||.56]:[.427,1.02];
    const x=e.x-origin.x,y=height(e.x,e.z)+h-origin.y,z=e.z-origin.z;
    const k=(w/h)**2,a=1+(k-1)*dir.y*dir.y,b=x*dir.x+y*k*dir.y+z*dir.z;
    const disc=b*b-a*(x*x+y*y*k+z*z-w*w);
    if(disc<0||b<=0)continue;
    const hit=(b-Math.sqrt(disc))/a;
    if(hit>=skip-.2&&hit<end){index=i;end=hit}
  }
  const along=t=>({x:origin.x+dir.x*t,y:origin.y+dir.y*t,z:origin.z+dir.z*t});
  for(let d=skip+.06;d<end;d+=.14){
    const p=along(d);
    if(p.y<=height(p.x,p.z)||blocked(p.x,p.z,0,true)){index=-1;end=d;break}
  }
  const p=along(end);
  if(!clearLine(s,p))index=-1;
  return {...p,index};
}
export function attack(s,mode,fx,side='front',charge=0,reserved=false,view=null){
  if(s.room||s.sheathed)return false;
  if(mode==='spark'&&castAtProw(s,fx))return true;
  const [name,need,range]=modes[mode];
  if(need&&!s.flags[need])return false;
  const melee=mode==='blade',arrow=mode==='bow',skill=arrow?'archery':melee?'blade':'echo';
  const cost={blade:side==='front'?7:9,bow:10,spark:15,frost:22,chain:30}[mode];
  if(s.swim||s.motion||(!reserved&&s.energy<cost)||s.guardTime>0)return false;
  if(arrow){
    if(!s.aiming||s.motion||s.ferry.hauling||s.mode!=='bow')return false;
    const aim=bowRay(s,view,range),e=s.foes[aim.index],power=clamp(charge,0,1);
    const shot={index:aim.index,x:e?.x,z:e?.z,time:Math.max(.055,dist(s,aim)/37),
      damage:Math.round(9+power*25+level(s,skill)*3+(s.flags.made_bow?7:0))};
    s.bowShot={at:s.seconds,power};
    s.energy-=cost;s.arrows.push(shot);fx('arrow',aim,shot.time);return true;
  }
  const locked=s.foes[s.lock],candidates=s.foes.filter(e=>{
    if(!active(s,e)||dist(s,e)>range||!clearLine(s,e))return false;
    const a=relative(s,e);
    if(locked&&!melee)return e===locked&&Math.abs(a)<1.72;
    if(!melee)return Math.abs(a)<.84;
    if(side==='left')return a> -1.84&&a<.57;
    if(side==='right')return a<1.84&&a>-.57;
    return Math.abs(a)<.52;
  });
  const score=e=>e===locked?-1:dist(s,e)+Math.abs(relative(s,e))*(melee?1:9);
  candidates.sort((a,b)=>score(a)-score(b));
  const chosen=candidates[0];
  if(!melee&&!chosen){fx('say','Нет цели в пределах '+range+' м  ·  Tab');return false}
  if(!reserved)s.energy-=cost;
  if(melee){
    const chain=s.seconds-s.lastHit<1.26&&s.lastSide!==side;
    s.combo=chain?Math.min(3,s.combo+1):1;
    s.lastSide=side;s.lastHit=s.seconds;
    fx('slash',chosen,side);
    let riposte=s.riposte>0?16:0;
    for(const e of candidates.slice(0,side==='front'?1:3)){
      const damage=(side==='front'?15:11)+level(s,'blade')*3+(s.flags.sword?8:0)+riposte+(s.combo-1)*4;
      damageFoe(s,e,damage,fx,skill);
    }
    if(chosen)s.riposte=0;
    if(!chosen)s.combo=0;
  }else{
    s.cast={mode,at:s.seconds};
    fx(mode,chosen);
    const power=level(s,'echo')*3+(withFolk(s,'elf')?4:0)+(s.flags.charm?5:0);
    if(mode==='frost'){chosen.slow=4.5;chosen.wind=0;chosen.cooldown=1.8}
    damageFoe(s,chosen,({spark:15,frost:10,chain:18}[mode])+power,fx,skill);
    if(mode==='chain'){
      let last=chosen;
      const used=[last];
      for(let j=0;j<3;j++){
        const next=s.foes.filter(e=>active(s,e)&&!used.includes(e)&&dist(e,last)<9&&clearLine(last,e))
          .sort((a,b)=>dist(last,a)-dist(last,b))[0];
        if(!next)break;
        fx('link',next,last);damageFoe(s,next,14+power-j*2,fx,skill);used.push(next);last=next;
      }
    }
  }
  return true;
}
function walkFoe(e,dx,dz,dt){
  const x=e.x,z=e.z;
  move(e,dx,dz,.26);
  const step=Math.hypot(e.x-x,e.z-z);
  e.moving=step/dt;
  if(step>.001){
    e.face=Math.atan2(e.x-x,e.z-z);
    e.odometer=(e.odometer||0)+step;
  }
}
export function tick(s,dt,player,fx){
  if(s.dream)return 0;
  if(s.training&&dist(s,object("dummy"))>14)s.training=false;
  s.seconds+=dt;advance(s,dt/45,txt=>fx('say',txt));
  if(s.flags.onRoad&&dist(s,object('home'))<16){s.flags.onRoad=false;s.training=true}
  if(s.room){
    tickLife(s,dt,fx,damageFoe);
    return moveInside(s,player,dt);
  }
  if(s.town.mill==='idle'&&dist(s,object('mill'))<24)startRaid(s,txt=>fx('say',txt));
  haunting(s,fx);
  const stage=s.flags.clan?4:s.flags.oak?3:s.flags.book?2:s.flags.signal?1:0;
  if(!s.flags.end&&stage>(s.omen||0)){
    s.omen=stage;s.ominousAt=s.seconds+5;
  }
  if(s.ominousAt&&s.seconds>s.ominousAt){
    s.ominousAt=0;
    const text=['','На ладони остался ожог от сигнального огня.','На миг вместо домов встают стены Ардена.',s.party.elen?'Элен тихо говорит, что Полярис светит даже днём.':'Тени деревьев падают на юг. Даже ночью.','За перевалом гаснут звёзды.'][s.omen];
    if(s.omen>1)s.vision={x:s.x+Math.sin(s.yaw)*14,z:s.z-Math.cos(s.yaw)*14,until:s.seconds+3.4};
    log(s,text);fx('omen',text,s.omen);
  }
  s.swim=water(s.x,s.z);if(s.swim)player={...player,block:false,run:false};
  stepFerry(s,dt,player,fx);
  if(s.ferry.hauling){
    const spot=crankSpot,d=dist(s,spot);
    const k=Math.min(1/d,1/(dt*3.85));
    player={...player,x:(spot.x-s.x)*k,z:(spot.z-s.z)*k,run:false,busy:true,block:false};
  }
  player=combatStep(s,dt,player,fx);
  s.aimPhase=s.mode==='bow'&&!s.sheathed?clamp((s.aimPhase||0)+dt*(s.aiming?4.7:-4.3),0,1):0;
  if(s.bowShot&&(s.seconds-s.bowShot.at>=.51||s.mode!=='bow'))s.bowShot=null;
  if(s.bowEase)s.bowEase=s.mode!=='bow'||s.sheathed?0:Math.max(0,s.bowEase-dt*4.5);
  s.guardTime=player.block&&s.energy>0?s.guardTime+dt:0;
  s.guardBlend=s.motion||s.strike?0:clamp((s.guardBlend||0)+dt*(s.guardTime>0?7.3:-5.4),0,1);
  s.riposte=Math.max(0,s.riposte-dt);s.recoil=Math.max(0,(s.recoil||0)-dt*4.4);
  if(s.lock>=0&&(!active(s,s.foes[s.lock])||dist(s,s.foes[s.lock])>31))s.lock=-1;
  for(let i=s.arrows.length-1;i>=0;i--){
    let a=s.arrows[i];a.time-=dt;
    if(a.time<=0){
      s.arrows.splice(i,1);
      let e=s.foes[a.index];
      if(active(s,e)&&dist(e,a)<(e.boss?1.24:.77))damageFoe(s,e,a.damage,fx,'archery');
    }
  }
  for(let id of sites){
    if(!s.flags['visit'+id]&&dist(signpost(id),s)<5){
      s.flags['visit'+id]=true;
      if(id!=='home')fx('say','Открыт переход • '+siteName(id));
    }
  }
  for(let o of objects)if(o.id in s.taken&&s.seconds-s.taken[o.id]>160&&o.type==='herb')delete s.taken[o.id];
  const speed=player.motion?1:s.swim?2.54:player.run&&!player.block&&s.energy>2?6.6:3.85;
  const ox=s.x,oz=s.z;
  if(player.motion){
    const dx=player.x*dt,dz=player.z*dt,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.095));
    for(let i=0;i<steps;i++){
      // In flight, keep both coordinates on the tested path. Sidestepping
      // along one axis could place the other foot inside the rock.
      const x=s.x+dx/steps,z=s.z+dz/steps;
      if(blocked(x,z,.32,player.clearLow))break;
      s.x=x;s.z=z;
    }
  }else move(s,player.x*dt*speed,player.z*dt*speed);
  s.swim=!(player.air&&s.motion)&&water(s.x,s.z);
  washSteel(s,dt);
  readGround(s,fx);
  tickLife(s,dt,fx,damageFoe);
  if(s.sortie?.quest==='mill'&&s.town.mill!=='siege')finishSortie(s);
  const walked=Math.hypot(s.x-ox,s.z-oz);
  s.sprinting=speed===6.6&&walked>.001;
  stride(s,player.motion?0:s.x-ox,player.motion?0:s.z-oz,dt);
  if(!player.motion)s.odometer=(s.odometer||0)+walked;
  if(s.swim)s.motion=null;
  follow(s,dt,fx);
  if(walked>.001){
    train(s,'step',walked/27,msg=>fx('say',msg));
    if(speed===6.6)s.energy=Math.max(0,s.energy-dt*(11-level(s,'step')));
  }
  if(!player.busy&&!player.block&&(speed!==6.6||walked===0))s.energy=Math.min(stamina(s),s.energy+dt*(17+level(s,'step')));
  for(const e of s.herd||[])if(dist(e,s)<39)wander(s,e,dt,blocked,water,fx);
  for(const e of s.foes){
    if(e.keeper&&e.hp>0){
      spiritNear(s,e,fx);
      if(peaceable(s,e)){
        e.face=Math.atan2(s.x-e.x,s.z-e.z);
        e.sniff=null;atRest(e,dt);
      }
    }
    if(!active(s,e))continue;
    if(e.drowned&&s.seconds-s.ferry.moored<1.53){
      walkFoe(e,0,dt*1.41,dt);continue;
    }
    let d=dist(e,s);
    if(d>35){e.wind=0;continue}
    e.moving=0;
    if(!e.timid&&d<9&&s.seconds>(s.cryAt||0)){
      fx('growl',e);s.cryAt=s.seconds+5.6;
    }
    if(e.timid){wander(s,e,dt,blocked,water,fx);continue}
    e.slow=Math.max(0,(e.slow||0)-dt);
    e.cooldown=Math.max(0,e.cooldown-dt);
    if(e.wind>0){
      if(e.kind==='beast')atRest(e,dt);
      e.wind-=dt;
      if(e.wind<=0){
        e.swingAt=s.seconds;
        const beast=e.kind==='beast'&&!e.weaver;
        if(beast)fx('snap',e);
        const inRange=!player.dodge&&d<(e.boss?3.5:e.keeper?2.45:beast?1.946:2.35)&&clearLine(s,e);
        const parry=s.guardTime>0&&s.guardTime<.32;
        const blockCost=parry?3:(e.boss?24:14)-level(s,'guard');
        if(inRange&&s.guardTime>0&&Math.abs(relative(s,e))<1.38&&s.energy>=blockCost){
          s.energy-=blockCost;
          train(s,'guard',parry?3:1,msg=>fx('say',msg));fx('block',e);
          if(parry){s.riposte=1.35;e.cooldown=2.15;fx('say','Парирование!  ·  Ответный удар');continue}
        }else if(inRange&&s.shield>0){
          train(s,'echo',1,txt=>fx('say',txt));fx('block',e);
        }else if(inRange){
          const damage=(e.keeper?18:({boss:24,dead:12,beast:10,orc:16,raider:14}[e.kind]))-(s.flags.armor?5:0);
          s.hp=Math.max(0,s.hp-damage);s.recoil=1;fx('hurt',e,damage);
        }
        e.cooldown=e.boss?1.35:1.6;
      }
      continue;
    }
    if(d>32)continue;
    const home=point(e.homeX,e.homeZ);
    const beast=e.kind==='beast'&&!e.weaver;
    const huntRange=e.keeper||e.ambush||e.weaver?10:e.boss?11:beast?5.4:7;
    const chase=d<huntRange&&dist(s,home)<(e.boss?15:10)&&(!s.flags.end||s.flags.end==='break'||e.raid||e.breach||e.ambush||e.weaver||beast);
    if(!chase&&beast){wander(s,e,dt,blocked,water,fx);continue}
    if(chase&&d<(e.boss?2.9:e.keeper?2.01:1.7)&&e.cooldown===0){
      e.wind=e.boss?.97:.72;
      e.face=Math.atan2(s.x-e.x,s.z-e.z);
      if(beast){e.sniff=e.roam=null;atRest(e,dt)}
      continue;
    }
    if(chase&&d<(e.keeper?1.82:1.46)){if(beast)atRest(e,dt);continue}
    const dest=chase?s:point(home.x+Math.sin(s.seconds*.53+e.homeX)*1.4,home.z+.82*Math.cos(s.seconds*.61+e.homeX));
    const k=dt*(chase?({boss:2.05,beast:3.34,dead:1.9,orc:2.45,raider:2.4}[e.kind]):.8)/Math.max(dist(dest,e),.1);
    const pace=e.slow>0?k*.28:k;
    if(beast)crossing(e,(dest.x-e.x)*pace,(dest.z-e.z)*pace,dt,blocked,water);
    else walkFoe(e,(dest.x-e.x)*pace,(dest.z-e.z)*pace,dt);
  }
  s.shield=Math.max(0,(s.shield||0)-dt);
  s.wardTime=Math.max(0,(s.wardTime||0)-dt);
  if(s.hp<=0){
    s.hp=100;s.energy=stamina(s);s.motion=s.strike=null;landing(s,object('fire'));advance(s,3,txt=>fx('say',txt));disturb(s,8);s.yaw=0;
    s.trail=[];s.arrows=[];s.lock=-1;
    s.coins=Math.max(0,s.coins-3);
    for(let e of s.foes)if(e.hp>0){e.wind=0;e.x=e.homeX;e.z=e.homeZ}
    fx('fall');
  }
  return walked;
}

export const companions={
  ruan:['Руан','Прикрывает в ближнем бою, прерывает замах', 'comrade'],
  lina:['Лина Дальний Бросок','Метает гарпун издалека', 'book'],
  elen:['Элен Солнцевей','Исцеляет раны и бьёт искрой', 'spark'],
  veya:['Вея Камнеслух','Оглушает врагов и находит медь', 'mine'],
};
function recruit(s,id){
  if(s.party[id])return;
  const pos=npcAt(s,id);
  // Preserve the one-second reaction to recruitment. Wind-up is part of
  // that delay, including the first interrupt from Veya or Ruan.
  const wind=id==='lina'?throwTime:['veya','ruan','guard'].includes(id)?cycles.left.contact:0;
  s.party[id]={x:pos.x,z:pos.z,cool:1-wind,face:Math.PI};
}
function dismiss(s,id){
  if(!s.party[id])return;
  s.residents[id]={...s.party[id],moving:0};
  delete s.party[id];
}
export function enlist(s,id){
  if(!companions[id]||!s.flags[companions[id][2]])return false;
  if(s.permanent&&s.permanent!==id&&!s.sortie?.members?.includes(s.permanent))dismiss(s,s.permanent);
  recruit(s,id);s.permanent=id;return true;
}
export function release(s){
  const id=s.permanent;s.permanent=null;
  if(id&&!s.sortie?.members.includes(id))dismiss(s,id);
}
export function rally(s,quest='north'){
  if(!['mill','north','port'].includes(quest)||quest==='port'&&(s.ferry.phase!=='watch'||!s.flags.knight||s.flags.book)||s.sortie||quest==='mill'&&s.town.mill!=='siege'||quest==='north'&&(!s.flags.truth||s.flags.clan))return false;
  const members=quest==='port'?['guard','ruta']:quest==='mill'?['guard','veya']:['lina','veya','elen'];
  for(const id of members)recruit(s,id);
  s.sortie={quest,members};
  if(quest==='north')s.flags.march=true;
  return true;
}
export function finishSortie(s){
  if(!s.sortie)return;
  for(const id of s.sortie.members)if(id!==s.permanent)dismiss(s,id);
  log(s,'Поход окончен. Добровольцы отправились домой.');s.sortie=null;
}
// The last stretch of the hero's actual route determines the formation.
// Turning the camera while standing still must never pull followers through the hero.
function follow(s,dt,fx){
  if(s.trail.length&&dist(s,s.trail[0])>5)s.trail=[];
  if(!s.trail.length||dist(s,s.trail[0])>.31){
    s.trail.unshift(point(s.x,s.z));s.trail.length=Math.min(36,s.trail.length);
  }
  const route=s.trail[Math.min(s.trail.length-1,5)];
  const yaw=dist(s,route)>.22?facing(route,s):s.yaw;
  const party=Object.entries(s.party);
  party.forEach(([id,p],i)=>{
    p.cool=Math.max(0,p.cool-dt);p.moving=0;
    const back=2.1+Math.floor(i/2)*1.75,side=(i%2?1:-1)*1.68;
    const gap=dist(s,p),old=point(p.x,p.z);
    const path=s.trail[Math.min(s.trail.length-1,Math.floor(back*3))];
    let dest=point(s.x+side*Math.cos(yaw)-back*Math.sin(yaw),s.z+side*Math.sin(yaw)+back*Math.cos(yaw));
    if(water(path.x,path.z)||blocked(dest.x,dest.z)||gap>8)dest=path;
    const enemy=s.foes.filter(e=>active(s,e)&&!e.timid&&dist(e,s)<(e.boss?10:e.kind==='beast'?5:6)&&(!s.flags.end||s.flags.end==='break'||e.raid||e.breach))
      .sort((a,b)=>dist(p,a)-dist(p,b))[0];
    const melee=id==='guard'||id==='veya'||id==='ruan';
    const fight=melee&&enemy;
    if(fight)dest=enemy;
    if(!fight&&gap<3.12&&gap>1.92&&i<2&&dist(s,route)<.22)dest=p;
    // Steer round the hero instead of taking a straight shortcut on reversals.
    let a=Math.atan2(p.x-s.x,p.z-s.z);
    if(gap<3.6&&dist(p,dest)>.7){
      const rel=Math.atan2(dest.x-s.x,dest.z-s.z)-a;
      if(Math.cos(rel)<.18)dest=point(s.x+2.2*Math.sin(a+Math.sign(Math.sin(rel)||side)*.82),s.z+2.2*Math.cos(a+Math.sign(Math.sin(rel)||side)*.82));
    }
    const d=dist(dest,p);
    if(gap<1.78)dest=point(s.x+Math.sin(a)*2.22,s.z+Math.cos(a)*2.22);
    if(gap<1.78||d>(fight?1.32:.55))walkTo(p,dest,gap<1.78?8.7:gap>7?8.8:d>2?6.95:Math.min(5,d*3.4),dt);
    else p.face=enemy?Math.atan2(enemy.x-p.x,enemy.z-p.z):Math.PI-yaw;
    for(const other of [s,...party.slice(0,i).map(entry=>entry[1])]){
      const min=other===s?1.53:1.04,sep=dist(p,other);
      if(sep>=min)continue;
      const angle=sep>.01?Math.atan2(p.x-other.x,p.z-other.z):yaw+Math.sign(side)*1.65;
      const step=Math.min(min-sep,dt*9);
      for(const extra of [0,.82,-.82,1.43,-1.43]){
        const x=p.x+Math.sin(angle+extra)*step,z=p.z+Math.cos(angle+extra)*step;
        if(!blocked(x,z,.22)){p.x=x;p.z=z;break}
      }
    }
    p.moving=dist(old,p)/dt;
    if(dist(s,p)<15&&clearLine(s,p))notice(s,id,p);
    proceed(s,id,p,fx,damageFoe);
    if(p.cool>0||p.action)return;
    if(id==='ruta'){
      if(s.hp<77&&dist(s,p)<6){s.hp=Math.min(100,s.hp+18);fx('heal',p);p.cool=7}return;
    }
    if(id==='elen'&&s.hp<68&&dist(s,p)<9){
      s.hp=Math.min(100,s.hp+16);fx('heal',p);p.cool=6;return;
    }
    if(!enemy||dist(p,enemy)>(melee?2.45:9)||!clearLine(p,enemy))return;
    p.face=Math.atan2(enemy.x-p.x,enemy.z-p.z);
    p.cool={ruan:2.35,guard:1.55,veya:2.9,lina:2.75,elen:3.1}[id];
    const damage={ruan:14,guard:10,veya:7,lina:8,elen:7}[id];
    prepare(s,id,p,enemy,melee?2.45:9,damage);
  });
}
export function ward(s,say){
  if(!s.flags.candle)return say('Защитной магии учит Альва');
  if(s.wardTime>0||s.energy<28)return say('Щит ещё не готов');
  s.shield=3+level(s,'echo')*.5;s.energy-=28;s.wardTime=10;say('Круг света • защита');
}
