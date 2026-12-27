import {lineSeconds} from './voices.js';
import {addressed} from './address.js';
import {prepare,proceed} from './assist.js';
import {clinic,watch,waitingSpot,crankSpot} from './pier.js';
import {onWatch} from './ferry.js';
import {people,clearLine,blocked,move,dist,active,visibleNPC,point,object,region,water,train,log,level} from './world.js';
import {night,date} from './cycle.js';

import {trade,stations,atStation} from './routines.js';
export {trade};
const homes={
  rada:[[-5.7,10],[-8,10.4],[-3.4,10],[-5,12]],bren:[stations.bren,[13,11],stations.bren,[11.5,9]],torr:[stations.torr,[-145,48],stations.torr,[-146,50]],lina:[[26,-4],[29,-3],[25,3],[24,1]],
  guard:[[2,-5],[13,1],[29,2],[8,11],[0,20],[-17,7],[-25,3]],farmer:[[-24,16],[-26,18],[-22,16],[-17,24]],herder:[[6,26],[10,25],[14,24],[7,28]],
  elen:[[2.2,19],[3,15],[1,21]],alva:[[-15,4],[-17,5],[-13,3]],folk3:[[2,13],[2,5],[1,-3],[5,11]],
  dora:[[-17,18],[-18,23],[-16,22]],veya:[[-21,7],[-23,9],[-19,7]],sever:[[3,-2],[2,2],[4,-4]],
  folk1:[[6,12],[0,9],[-4,11],[2,16]],mira:[[-7,12],[-3,14],[-7,10]],dan:[[20,3],[30,-2],[24,4]]
};
export const defending=id=>['gateWest','gateEast','guard','dan','ruan','sever','elen','ork','lina','bren','veya'].includes(id);
export function mood(v){return v<=-3?'Вражда':v<0?'Недоверие':v>=5?'Дружба':v>=2?'Доверие':v===1?'Симпатия':'Нейтрально'}
export function notice(s,id,pos){
  const n=s.contacts[id]??={value:0,events:[],met:false};
  if(n.at==null||s.clock-n.at>=.012||dist(n,pos)>.8){
    n.x=pos.x;n.z=pos.z;n.at=s.clock;n.where=region(n);n.activity=pos.activity||'В пути';
  }
  return n;
}
export function relate(s,id,by,reason){
  const n=s.contacts[id];
  const record=addressed(s,reason);
  if(!n||n.events.includes(reason)||n.events.includes(record))return;
  n.value=Math.max(-5,Math.min(8,n.value+by));n.events.unshift(record);
}
export function meet(s,id,p){
  const n=notice(s,id,p);n.met=true;
  return n;
}
export function citizenDestination(s,id){
  const p=people[id],t=s.clock%24,f=s.flags;
  if(id==='ruta'){
    if(s.ferry.phase==='clinic')return {...clinic};
    if(s.ferry.phase==='watch')return f.book?point(143,35):{...watch};
    return s.seconds-s.ferry.landed<.26?point(31.67,-8.79):{...waitingSpot};
  }
  if(id==='sayana')return t<6||t>20?point(-8.67,27.7):t<14?point(-9.12,28.03):point(-7.38,28.41);
  if(id==='amar')return t<7||t>20?point(-6.19,9.7):t<13?point(19.39,6.59):point(19.13,5.991);
  if(id==='veya'&&s.ferry.phase==='clinic'&&night(t))return point(-4.37,12.76);
  if(id==='guard'&&onWatch(s)&&s.ferry.alarm)return s.ferry.callCrew?{...crankSpot}:point(28.55,-4.95);
  if(id==='lina'&&f.told&&(!f.lit||onWatch(s)))return point(30.2,-6.76);
  if(id==='folk1'&&f.huntLost)return point(-24,121);
  if(id==='folk1'&&f.exposed)return point(-18,17);
  if(id==='guard'&&f.mail==='guard'&&(night(t)||!f.vigil))return point(Math.floor(s.seconds/12)%2?-2.3:2.4,-5.7);
  if(id==='ruan')return f.knight?point(4,4):point(46,2);
  if(id==='lina'&&f.end==='break')return point(-2,10);
  if(id==='sever'&&f.end)return point(...({keep:[0,-32],share:[-6,11],break:[1,-6]})[f.end]);
  if(id==='folk3'&&s.town.tower===2&&t>=18)return point(-3.2,-6);
  if(id==='worker'&&s.town.mill==='staffing')return point(-76,30);
  if(id==='worker'||id==='sava'){
    if(t<5||t>=18)return id==='sava'?point(-16,20):point(-19,22);
    if(id==='sava')return s.town.mill==='work'?point(-80,31):point(-16,20);
    return t>12&&t<12.83?point(-80,30):point(...stations.worker);
  }
  if(id==='guard'&&s.town.tower===2&&night(t))return point(-3,-6);
  if(night(t)&&['rada','folk1','folk3','farmer','herder','veya','elen','bren','alva'].includes(id)){
    const index=['rada','folk1','folk3','farmer','herder','veya','elen','bren','alva'].indexOf(id);
    return point(...[[-5,10.8],[-4,11.7],[-6,13.7],[-22,20],[5,16],[-10,9],[-3,14],[11,10],[-15,3]][index]);
  }
  const route=homes[id]||p.spots,period=id==='guard'?13:19+id.length*2;
  const phase=s.seconds<7?0:Math.floor((s.seconds+id.length*3)/period);
  return point(...route[phase%route.length]);
}
// A short-lived grid path around solid trunks, walls and boulders. Travellers
// keep their own coordinates when their next shift or destination changes.
const paths=new WeakMap();
function clearStep(a,b,r=.22){
  const d=dist(a,b),n=Math.max(1,Math.ceil(d/.064));
  if(d>.018&&blocked(a.x+(b.x-a.x)*.018/d,a.z+(b.z-a.z)*.018/d,r))return false;
  for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false;
  return true;
}
function findPath(a,b){
  // At a slanting wall the nearest integer cell (or the line to it) can
  // be inside the wall. Only seed cells the actor can actually walk to.
  const queue=[],best=new Map();
  function add(x,z,cost,prev){
    const key=x*1000+z;
    if(cost>=(best.get(key)??Infinity))return;
    best.set(key,cost);queue.push({key,x,z,cost,f:cost+1.23*Math.hypot(x-b.x,z-b.z),prev});
  }
  for(let x=Math.floor(a.x)-1;x<=Math.ceil(a.x)+1;x++)for(let z=Math.floor(a.z)-1;z<=Math.ceil(a.z)+1;z++){
    const q={x,z};
    if(!blocked(x,z,.29)&&clearStep(a,q))add(x,z,dist(a,q),null);
  }
  let end=null;
  for(let i=0;i<2400&&queue.length;i++){
    let j=0;for(let k=1;k<queue.length;k++)if(queue[k].f<queue[j].f)j=k;
    const q=queue[j];queue[j]=queue.at(-1);queue.pop();
    if(q.cost!==best.get(q.key))continue;
    if(!end||dist(q,b)<dist(end,b))end=q;
    if(dist(q,b)<1.17&&(clearStep(q,b)||blocked(b.x,b.z,.22))){end=q;break}
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const x=q.x+u,z=q.z+v;
      const cost=q.cost+(u&&v?1.42:1)+(water(x,z)?4:0);
      if(cost>=(best.get(x*1000+z)??Infinity)||blocked(x,z,.31)||blocked(q.x+u*.5,q.z+v*.5,.31))continue;
      add(x,z,cost,q);
    }
  }
  const path=[];
  for(let p=end;p;p=p.prev)path.push(point(p.x,p.z));
  return path.reverse();
}
export function walkTo(p,goal,speed,dt,stop=.32){
  const d=dist(p,goal);
  if(d<stop){p.moving=0;return}
  let path=paths.get(p);
  if(path&&dist(path.goal,goal)>2){paths.delete(p);path=null}
  if(!path&&d>1.3&&!clearStep(p,{x:p.x+(goal.x-p.x)*1.25/d,z:p.z+(goal.z-p.z)*1.25/d})){
    path={goal:{...goal},steps:findPath(p,goal)};paths.set(p,path);
  }
  while(path?.steps.length&&dist(p,path.steps[0])<.145)path.steps.shift();
  const g=path?.steps[0]||goal;
  const step=Math.min(dist(p,g),speed*dt);
  const a=Math.atan2(g.x-p.x,g.z-p.z),x=p.x,z=p.z;
  const dx=step*Math.sin(a),dz=step*Math.cos(a);
  if(!blocked(p.x+dx,p.z+dz,.22)){p.x+=dx;p.z+=dz}
  else move(p,dx,dz,.22);
  p.moving=Math.hypot(p.x-x,p.z-z)/Math.max(dt,.001);
  p.odometer=(p.odometer||0)+p.moving*dt;
  p.face=a;
  if(p.moving<speed*.46)p.stuck=(p.stuck||0)+dt;
  else p.stuck=0;
  if(p.stuck>.21){
    paths.set(p,{goal:{...goal},steps:findPath(p,goal)});
    p.stuck=-.7;
  }
}
const chats=[
  ['rada','Лина, ты сына на воде не видела?','lina','Вижу только фонарь. Яр бы ответил.'],
  ['rada','Март, опять в мешке муки не хватает.','folk1','Мыши, хозяйка. С кулак каждая!'],
  ['herder','Лука, на выпасе снова повалена изгородь.','farmer','Скоро принесу жерди, Ася.'],
  ['folk1','С востока подуло. Паром опять встанет.','rada','Оставь две буханки Лине. Ночь будет долгой.'],
  ['elen','Тише. Из-под земли будто звон идёт.','folk3','А у нас колокол с ночи на замке.'],
  ['bren','Вея, где хорошая медь?','veya','На старой дороге. Только не ходи один.'],
  ['dora','Стай, лес нужен к утру.','worker','Я дотемна доработаю, хозяйка.'],
  ['guard','Кто ночью пойдёт к переправе?','lina','Я пойду. Всё равно не спится.']
];
export function tickLife(s,dt,fx,hurt){
  const time=s.seconds;
  s.heard??={};
  const pulse=time>=(s.lifeAt||0);
  if(pulse)s.lifeAt=time+.32;
  for(const [id,n] of Object.entries(people)){
    if(!visibleNPC(s,id)||s.party[id])continue;
    const p=s.residents[id]??={...citizenDestination(s,id),face:0};
    const range=dist(p,s);
    const responding=id==='worker'&&s.town.mill==='staffing'||id==='lina'&&s.flags.told&&(!s.flags.lit||onWatch(s))||id==='guard'&&s.ferry.alarm&&onWatch(s)||id==='ruta'&&dist(p,citizenDestination(s,id))>.5;
    if(pulse||!p.dest){
      p.dest=citizenDestination(s,id);
      const e=range<36?s.foes.filter(e=>active(s,e)&&!e.timid&&dist(e,p)<(defending(id)?9:7)&&dist(e,s)<28&&(!e.drowned||id==='lina'||id==='guard'&&s.ferry.alarm)).sort((a,b)=>dist(p,a)-dist(p,b))[0]:null;
      p.threat=e?s.foes.indexOf(e):-1;
      if(e&&!e.drowned&&!p.alarm&&range<11){
        p.alarm=true;fx('speech',id,defending(id)&&!id.startsWith('gate')?'Ко мне! Прикрою!':'Берегись! Бегите к домам!');
      }else if(!e)p.alarm=false;
      const forward=(p.x-s.x)*Math.sin(s.yaw)-(p.z-s.z)*Math.cos(s.yaw);
      if(range<15&&(range<3.6||forward>range*.53)&&clearLine(s,p))notice(s,id,p);
    }
    proceed(s,id,p,fx,hurt);
    const foe=s.foes[p.threat],danger=active(s,foe);
    p.activity=night(s.clock)&&id!=='guard'?'Отдыхает':trade[id]||'Осматривается';
    if(id==='folk1'&&s.flags.exposed)p.activity='Ищет работу';
    if(id==='ruta')p.activity=s.ferry.phase==='clinic'?'Готовит настой':s.ferry.phase==='watch'?'Следит за паромом':'Ждёт вас';
    if(danger&&defending(id)){
      p.activity='Защищает людей';
      const reach=['elen','lina'].includes(id)?7:2.1;
      if(dist(foe,p)>reach||!clearLine(p,foe))walkTo(p,foe,3.8,dt);
      else{
        p.face=Math.atan2(foe.x-p.x,foe.z-p.z);p.moving=0;
        if(time>(p.hitAt||0)){
          p.hitAt=time+2.35;prepare(s,id,p,foe,reach,id==='guard'?12:7,true);
        }
      }
    }else if(danger){
      p.activity='Ищет укрытие';
      let ang=Math.atan2(p.x-foe.x,p.z-foe.z);
      walkTo(p,point(p.x+Math.sin(ang)*5,p.z+Math.cos(ang)*5),4,dt);
    }else if(range<2.1&&!responding){
      p.moving=0;p.face=Math.atan2(s.x-p.x,s.z-p.z);p.activity='Прислушивается';
    }else{
      walkTo(p,p.dest,responding?(id==='guard'?5.72:id==='lina'?3.25:1.82):id==='guard'?2.08:1.55,dt,atStation(id,p.dest)?.025:.32);
      if(responding&&p.moving<=.3){
        if(id==='lina'||id==='guard'){p.face=Math.PI;p.activity='Следит за паромом'}
      }
      if(p.moving>.3)p.activity='В пути';
      else if(id==='guard'&&s.ferry.crewHaul){p.face=Math.PI-.09;p.activity='Тянет трос'}
      else if(id==='ruta'&&s.ferry.phase==='clinic')p.face=0;
      else if(id==='amar'&&p.x>16)p.face=1.145;
      else if(id==='sayana')p.face=-1.52;
      else if(stations[id]&&p.activity===trade[id]){
        if(atStation(id,p)){
          p.face=0;
          p.x=stations[id][0];p.z=stations[id][1];
        }
        else p.activity='Осматривает заготовки';
      }
    }
  }
  if(!pulse||time<9||time<(s.nextChat||0)||onWatch(s)||s.ferry.phase==='ashore')return;
  if(s.reply){
    const p=s.residents[s.reply.id];
    if(p&&dist(p,s)<13&&!p.alarm&&!s.party[s.reply.id])fx('speech',s.reply.id,s.reply.line);
    s.reply=null;s.nextChat=time+19;return;
  }
  for(const [a,text,b,reply] of chats){
    const p=s.residents[a],q=s.residents[b];
    if(p&&q&&!p.alarm&&!q.alarm&&!s.party[a]&&!s.party[b]&&dist(p,q)<8&&dist(p,s)<11&&(s.heard[text]||0)<=time&&!(s.flags.den&&a==='rada'&&b==='folk1')){
      fx('speech',a,text);s.heard[text]=time+255;s.reply={id:b,line:reply};
      s.nextChat=time+(lineSeconds(a,text)||3.6)+.41;return;
    }
  }
  s.nextChat=time+5;
}
export const xpLevel=s=>1+Math.floor(s.xp/100);
export function reward(s,e,fx,bystander,origin=s){
  e.died=s.seconds;e.wind=0;e.fall=Math.atan2(origin.x-e.x,origin.z-e.z);
  e.loot=e.keeper?e.species==='leshy'?{wood:3,herb:2}:{ore:2,coins:7}:e.species==='spider'?{silk:1}:e.kind==='beast'?{pelts:e.species==='hare'?1:2}:e.boss?{ore:6,coins:20}:{ore:1,coins:3,scrap:1};
  const earned=bystander&&!e.tagged?0:e.boss?100:e.keeper?42:e.timid?3:e.kind==='beast'?12:20;
  return gainExperience(s,earned);
}
export function gainExperience(s,earned){
  const before=xpLevel(s);s.xp+=earned;
  if(xpLevel(s)>before){s.potion++;log(s,'Уровень '+xpLevel(s)+' · получено зелье, максимальный запас сил вырос на 3.')}
  return earned;
}
export function loot(s,e,say,key='all'){
  if(e.hp>0||!e.loot||e.looted||dist(s,e)>2.7)return;
  const found=[];
  for(const [k,n] of Object.entries(e.loot)){
    if(key!=='all'&&key!==k)continue;
    if(k==='pelts'&&!s.flags.knife){say('Нужны нож и навык свежевания. Поговорите с Асей');continue}
    s[k]=(s[k]||0)+n;delete e.loot[k];
    if(k==='pelts')train(s,'gather',2,say);
    found.push(({wood:'Древесина',herb:'Синецвет',pelts:'Шкура',ore:'Медь',coins:'Монеты',scrap:'Пояс',silk:'Паучий шёлк'})[k]+' +'+n);
  }
  e.looted=!Object.keys(e.loot).length;if(found.length)say(found.join(' · '));
}
