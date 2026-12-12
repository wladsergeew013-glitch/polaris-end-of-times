import {flourTrail} from '../game/hunt.js';
import {enterRoom} from '../game/homes.js';
import {watch} from './watch-route.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createGame,people,blocked,target,visibleNPC,active,goal,near,beginSwing,tick,dist,level,potion,travel,selectMode,attack} from '../game/world.js';
import {conversation,gather} from '../game/story.js';
import {buildScene} from '../game/valley.js';
import {T} from '../game/art.js';
import {defaults} from '../game/ui.js';
buildScene(new T.Scene());
import {atFlame,stepDream,wake,advance} from '../game/cycle.js';
const s=createGame({...defaults,name:'Тихон'},'e11e000000000001');
let count=0,falls=0,attacks=0;
const noop=()=>{};
function fx(kind){if(kind==='fall')falls++}
function directionTo(p){return Math.atan2(p.x-s.x,s.z-p.z)}
function wayTo(dest){
  const limit=205,w=411,key=(x,z)=>x+limit+(z+225)*w;
  const from=new Int32Array(377*w);from.fill(-1);
  const x=Math.round(s.x),z=Math.round(s.z),root=key(x,z),q=[[x,z]];from[root]=root;
  const tx=Math.round(dest.x),tz=Math.round(dest.z);
  for(let i=0;i<q.length;i++){
    const [u,v]=q[i];
    if(u===tx&&v===tz||Math.hypot(u-dest.x,v-dest.z)<(['ore','post','door','stone','wood','cave'].includes(dest.type)||['mill','fire','lamp','winch','watchbell'].includes(dest.id)?1.65:.83)){
      let trace=[],k=key(u,v);
      while(k!==root){trace.push({x:k%w-limit,z:Math.floor(k/w)-225});k=from[k]}
      return trace.reverse();
    }
    for(let [a,b] of [[u,v-1],[u,v+1],[u-1,v],[u+1,v]]){
      const k=key(a,b);
      if(a< -limit||a>limit||b>150||b< -225||from[k]!==-1)continue;
      if(blocked(a,b,.41)||blocked((u+a)/2,(v+b)/2,.4))continue;
      from[k]=key(u,v);q.push([a,b]);
    }
  }
  throw new Error('No route to '+JSON.stringify(dest));
}
function visit(id){
  const dest=typeof id==='string'?target(s,id):id,path=wayTo(dest);
  for(const p of path){
    for(let frame=0;dist(p,s)>.17;frame++){
      assert.ok(frame<60,'stuck on way to '+id+' at '+s.x+','+s.z);
      const yaw=directionTo(p),enemy=s.foes.find(e=>active(s,e)&&dist(e,s)<2.65);
      s.yaw=enemy?directionTo(enemy):yaw;
      if(enemy&&s.seconds>attacks){
        if(beginSwing(s,'front'))attacks=s.seconds+.53;
      }
      if(s.hp<42&&s.potion)potion(s,noop);
      tick(s,.025,{x:Math.sin(yaw),z:-Math.cos(yaw),run:true,busy:s.seconds<attacks},fx);
      assert.equal(falls,0,'unexpected death at '+id);
    }
  }
  if(typeof id!=='string')return;
  if(!near(s).some(p=>p.id===id)&&people[id])return visit(id);
  assert.ok(near(s).some(p=>p.id===id),'out of reach '+id);
  count++;
}
function interact(id,choice,page){
  visit(id);
  if(!choice)return gather(s,target(s,id),noop);
  const a=conversation(s,id,page).choices.find(a=>a.label.includes(choice));
  assert.ok(a&&!a.locked,'missing '+id+' '+choice);
  a.action();
}
if(process.argv.includes('--fixture')){
  mkdirSync('playtest4',{recursive:true});
  for(const [name,x,z,yaw,pitch,zoom] of [
    ['smith',9.9,15.21,1.15,.297,1.3],['inn',-3.4,11.3,-1.05,.289,1.25],
    ['signpost',-121,105,1.08,.22,4],['flour',51.13,15.2,2.13,.492,3.49],['cache',65.5,26.8,.565,.24,3.45],['flock',2.45,28.75,.104,.34,3.45],['room',-6,10,0,.24,3.6],['cave',-52,2,0,.34,4],['archer',-1,31,0,.20,5],['weaver',20,51,0,.31,4],['ore',-41.46,8.76,-.355,.52,3.8],['north',-9,-47,0,.12,6],['pass',-17,-158,0,.08,5.4],['wolves',-94,-56,0,.18,4],['fight',-1,32,0,.36,4.3]]){
    const sample=structuredClone({...s,x,z,pitch,yaw,zoom});
    if(name==='room'||name==='cave')enterRoom(sample,target(sample,name==='room'?'house0':'cave0'));
    if(name==='flour'){sample.flags.hunt=sample.flags.tracks=true;sample.tracking='hunt';sample.trace=6}
    if(name==='cache'){Object.assign(sample.flags,{hunt:true,tracks:true,ambush:true});sample.tracking='hunt';sample.trace=11;sample.ambushAt=-2}
    if(name==='flock'){Object.assign(sample.flags,{flock:true,fleece:true,weaverDead:true,rescuedSheep:true});sample.tracking='flock';sample.foes.find(e=>e.weaver).hp=0;sample.savedSheepAt=-15}
    if(name==='signpost')sample.flags.onRoad=true;
    if(name==='weaver'){sample.tracking='flock';Object.assign(sample.flags,{flock:true,fleece:true})}
    if(name==='archer'){
      sample.flags.bow=true;sample.mode='bow';
      Object.assign(sample.foes[0],{x:-.39,z:22,homeX:-.39,homeZ:22,hp:28});
    }
    if(name==='fight'){
      Object.assign(sample.foes[0],{x:x+.55,z:z-1.8,homeX:x+.55,homeZ:z-1.8,hp:28});
    }
    writeFileSync('playtest4/'+name+'.json',JSON.stringify(sample));
  }
}
interact('elen','Научи');
interact('elen','Взять спутником');
interact('rada','работа');
interact('folk1','заказ');
interact('lina','Беру');interact('lamp','Зажечь');
function fixture(name,state=s){
  if(process.argv.includes('--fixture')){
    mkdirSync('playtest4',{recursive:true});writeFileSync('playtest4/'+name+'.json',JSON.stringify(state));
  }
}
visit('winch');
function waitForBoat(state,seconds,haul=false){
  for(let n=0;n<40*seconds;n++)tick(state,.025,{x:0,z:0,haul},fx);
}
s.yaw=directionTo({x:33.11,z:-11.67});
assert.ok(selectMode(s,'spark',noop));
const view={x:32,z:-6.23,yaw:.24,pitch:.208,zoom:4.54};
fixture('coming',{...s,...view,yaw:.94,pitch:.13});
waitForBoat(s,7.23);
assert.equal(s.ferry.phase,'adrift');
fixture('ferry',{...s,...view});
fixture('boarders',{...s,...view,mode:'blade'});
assert.ok(attack(s,'spark',fx));
assert.equal(s.ferry.purified,true);
selectMode(s,'blade',noop);
waitForBoat(s,4,true);
assert.equal(s.ferry.phase,'ashore');
const healed=structuredClone(s);
conversation(healed,'ruta','',noop).choices.find(a=>a.label.includes('перевязочную')).action();
waitForBoat(healed,42);
assert.ok(dist(healed.residents.ruta,healed.residents.ruta.dest)<.42,'Ruta stuck on the way to the clinic');
fixture('clinic',{...healed,x:-8.05,z:13.33,yaw:-.81,pitch:.213,zoom:2.99,clock:17.2,party:{}});
interact('ruta','Власу');
assert.equal(s.ferry.phase,'watch');
function cross(side){
  assert.ok(s.dream);
  for(let n=0;n<140;n++)stepDream(s.dream,{x:0,z:-1},.025);
  for(let n=0;n<30;n++)stepDream(s.dream,{x:side==='left'?-1:1,z:0},.025);
  assert.equal(atFlame(s.dream).key,side);
  if(s.dream.id==='ferry')fixture('choice');
  assert.ok(wake(s,side));assert.equal(s.dream,null);
}
visit('fire');
const hour=s.clock;s.clock=22;fixture('night');s.clock=hour;
interact('fire','рассвета');fixture('dream');cross('left');
interact('ruan','паромщиком','grave');
interact('ruta','В порт');
assert.deepEqual(Object.keys(s.party).sort(),['elen','guard','ruta']);
interact('mira','будила');
assert.ok(s.flags.promise);
interact('tracks','следам');
for(const p of flourTrail.slice(1,11))visit(p);
assert.ok(s.flags.ambush);
visit('den');
for(let i=0;i<320&&s.foes.some(e=>e.ambush&&e.hp>0);i++){
  s.yaw=directionTo(s.foes.find(e=>e.ambush));if(i%22===0)beginSwing(s,'front');
  tick(s,.025,{x:0,z:0},fx);
}
interact('den','бечёвку');
interact('ledger','Взять');
assert.equal(s.sortie,null);
assert.deepEqual(Object.keys(s.party),['elen']);
interact('vera','припасы');
interact('folk1','Сдать');
interact('south','Вскрыть тайник');interact('ost','Сверить печати');
interact('guard','Передать подложный');
assert.equal(s.flags.mail,'guard');
interact('sever','вернуть Яра');
interact('rada','Ваш сын');
interact('h2');interact('h3');interact('h4');
interact('alva','Отдать');
interact('veya','слушать');
interact('m0');interact('m1');interact('m2');
interact('bren','Отлить');
interact('sever','В поход');
assert.equal(Object.keys(s.party).length,3);
visit('mill');
for(const e of s.foes.filter(e=>e.raid)){
  for(let i=0;i<190&&e.hp>0;i++){
    s.yaw=directionTo(e);
    if(i%22===0)beginSwing(s,'front');
    tick(s,.025,{x:0,z:0},fx);
  }
}
assert.equal(s.town.mill,'cleared');
interact('sever','отправить артель');advance(s,1.5);assert.equal(s.town.mill,'work');
interact('mill','Ясеневый');
s.yaw=0;s.pitch=.13;
if(process.argv.includes('--fixture')){
  const a=structuredClone(s);
  a.x=-78;a.z=36.8;a.zoom=6.9;a.yaw=0;a.pitch=.19;a.party={};
  writeFileSync('playtest4/mill.json',JSON.stringify(a));
  a.town.mill='burnt';a.town.boards=0;a.town.order='';a.town.delivery=0;
  writeFileSync('playtest4/burnt.json',JSON.stringify(a));
  const t=structuredClone(s);
  advance(t,48);t.x=1;t.z=6;t.yaw=-.48;t.pitch=-.129;t.zoom=4.7;t.party={};
  writeFileSync('playtest4/tower.json',JSON.stringify(t));
}
interact('forge','Настроить');
interact('torr','коснуться');
interact('bren','Выковать');
interact('bren','Перековать');
visit('fire');
if(process.argv.includes('--fixture')){
  mkdirSync('playtest4',{recursive:true});
  s.yaw=0;s.pitch=.36;s.zoom=7.6;selectMode(s,'bow',noop);
  writeFileSync('playtest4/party.json',JSON.stringify(s));
  selectMode(s,'blade',noop);
}
interact('oak','Уснуть');cross('left');
interact('archive','Выучить');
interact('ork','Убедить');interact('ursa','проститься');
interact('clan','пальцем');
interact('rune3','огонь');interact('rune1','огонь');interact('rune2','огонь');
assert.ok(s.flags.oath);
interact('bell','Принять вахту');
watch(s,fixture);
assert.equal(s.flags.comrade,true);
interact('bell','Разделить');
assert.equal(s.flags.end,'share');
assert.equal(visibleNPC(s,'yar'),true);
assert.equal(goal(s)[2],'rada');
visit('post-bell');assert.ok(travel(s,'home',noop));visit('yar');
console.log(JSON.stringify({interactions:count,falls,seconds:Math.round(s.seconds),party:Object.keys(s.party),mail:s.flags.mail,vigil:s.flags.vigil,ending:s.flags.end}));
