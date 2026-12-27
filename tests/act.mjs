import {resolveTrail} from './track-route.mjs';
import assert from 'node:assert/strict';
import {watch} from './watch-route.mjs';
import {test} from 'node:test';
import {height,createGame,object,objects,people,blocked,target,visibleNPC,active,goal,level,move,near,attack,tick,enlist,ward,travel,dist} from '../game/world.js';
import {conversation,gather,readyToShare} from '../game/story.js';
import {buildScene} from '../game/valley.js';
import {T} from '../game/art.js';
import {person} from '../game/figures.js';
import {assign,use} from '../game/loadout.js';
import {loot,meet,notice,relate} from '../game/life.js';
import {selectMode,lockOn,beginSwing,evade,rally,release,water} from '../game/world.js';

import {dream,atFlame,stepDream,wake,advance,rest,disturb,condition,startRaid,order,deadlines,night,remaining} from '../game/cycle.js';
import {upgrade,npcAt} from '../game/world.js';
import {guide,book} from '../game/ui.js';
import {arden} from '../game/arden.js';
const fresh=()=>createGame({name:'Лис',body:0,cloth:1,hair:0,style:1,skin:0,face:2,race:0},'1234567890abc123');
const noop=()=>{};
function choose(s,id,match){
  let option=conversation(s,id).choices.find(a=>a.label.includes(match));
  assert.ok(option,id+' missing '+match);
  assert.ok(!option.locked,id+' locked '+match);
  return option.action();
}
function cross(s,side='left'){
  for(let n=0;n<140;n++)stepDream(s.dream,{x:0,z:-1},.025);
  for(let n=0;n<30;n++)stepDream(s.dream,{x:side==='left'?-1:1,z:0},.025);
  assert.equal(atFlame(s.dream)?.key,side);
  assert.ok(wake(s,side));assert.equal(s.dream,null);
}
function prologue(side='left'){
  let s=fresh();
  choose(s,'rada','работа');choose(s,'lina','Беру');choose(s,'lamp','Зажечь');
  choose(s,'fire','рассвета');cross(s,side);
  const c=conversation(s,'ruan','grave').choices[0];assert.match(c.label,/паромщиком/);c.action();
  choose(s,'ledger','Взять журнал');choose(s,'sever','вернуть Яра');
  return s;
}
function march(){
  const s=prologue();
  choose(s,'elen','Научи');choose(s,'veya','слушать');choose(s,'elen','Взять спутником');
  choose(s,'sever','В поход');choose(s,'forge','Настроить');choose(s,'oak','Уснуть');cross(s);choose(s,'ork','Убедить');choose(s,'clan','пальцем');
  return s;
}
function ritual(){
  let s=march();
  choose(s,'alva','Отдать');choose(s,'bren','Отлить');choose(s,'rada','Ваш сын');
  for(let id of ['rune1','rune2','rune3'])choose(s,id,'огонь');
  return s;
}
test('world collision map includes an accessible path to every interaction',()=>{
  let scene=new T.Scene();buildScene(scene);
  let s=fresh();
  // Flood the real terrain with a player-sized probe, including every bridge.
  const key=(x,z)=>x+205+(z+225)*411,seen=new Set(),queue=[[0,24]];
  for(let i=0;i<queue.length;i++){
    let [x,z]=queue[i];
    for(let [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
      const k=key(a,b);
      if(seen.has(k)||blocked(a,b)||blocked((x+a)/2,(z+b)/2))continue;
      queue.push([a,b]);seen.add(k);
    }
  }
  assert.ok(seen.size>122000,'reachable grid: '+seen.size);
  for(let o of [...objects,...Object.keys(people).map(id=>({id,...target(s,id)}))]){
    const x=Math.round(o.x),z=Math.round(o.z);
    let available=false;
    for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++)if(Math.hypot(i-o.x,j-o.z)<2.5&&seen.has(key(i,j)))available=true;
    assert.ok(available,o.id+' inaccessible');
  }
  for(const x of [-136,0,129])assert.ok(seen.has(key(x,-11)));
  scene.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))});
});
test('human player and allied species support both body types and moving limbs',()=>{
  for(let race=0;race<3;race++)for(let body=0;body<2;body++){
    const p=person(null,{...fresh().hero,race,body,armed:true});p.animate(1,1,.55);
    p.root.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))});
  }
});
test('ritual works and each ending changes the world',()=>{
  for(let [choice,end] of [['Запечатать','keep'],['Разбить','break'],['Разделить','share']]){
    let s=ritual();
    assert.equal(s.flags.guard,true);assert.equal(s.foes.at(-1).hp,0);assert.ok(readyToShare(s));
    choose(s,'bell','Принять вахту');
    watch(s,()=>{},end==='keep'?'asleep':end==='break'?'mistaken':'warned');
    assert.equal(choose(s,'bell',choice),'ending');
    assert.equal(s.flags.end,end);
    assert.equal(visibleNPC(s,'yar'),end!=='keep');
    assert.equal(goal(s)[2],'rada');
    assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
  }
});
test('theft blocks the forge until repaid',()=>{
  const s=march(),before=s.trust;choose(s,'chest','Украсть');assert.equal(s.trust,before-2);
  assert.equal(conversation(s,'bren').choices[0].label.includes('Возместить'),true);
  choose(s,'bren','Возместить');choose(s,'bren','Отлить');assert.ok(s.flags.mold);
});
test('magic needs a mentor, play trains both skills, guardian can fall in combat',()=>{
  let s=fresh();
  assert.equal(attack(s,'spark',noop),false);
  choose(s,'elen','Научи');
  s.flags.signal='patrol';s.x=s.foes[0].x;s.z=s.foes[0].z+2;
  for(let magic of ['spark','blade','spark'])attack(s,magic,noop);
  assert.ok(s.skills.echo>1&&s.skills.blade>0);
  assert.equal(s.foes[0].hp,0);
  s=march();s.x=0;s.z=-193;s.party={};
  choose(s,'alva','Отдать');ward(s,noop);assert.ok(s.shield>0);
  for(let i=0;i<12;i++)attack(s,'blade',noop);
  assert.ok(s.flags.guard);assert.equal(goal(s)[2],'bell');assert.ok(level(s,'blade')>=2);
  choose(s,'bell','Принять вахту');watch(s);
  assert.ok(conversation(s,'bell').choices[2].locked);
});
test('orcs live in the north, one companion stays when the quest party leaves',()=>{
  let s=fresh();
  assert.ok(target(s,'ork').x>110&&active(s,s.foes[7]));
  assert.ok(s.foes.filter(e=>e.kind==='orc').every(e=>e.homeX>100&&e.homeZ< -70));
  s=march();assert.deepEqual(Object.keys(s.party),['elen']);assert.ok(!s.sortie&&!active(s,s.foes[7]));
  enlist(s,'lina');assert.deepEqual(Object.keys(s.party),['lina']);
  release(s);assert.deepEqual(s.party,{});
});
test('allies heal, rally for a temporary mission, fight and retain space on travel',()=>{
  const s=prologue();s.flags.spark=true;assert.ok(enlist(s,'elen'));
  assert.ok(rally(s));assert.equal(Object.keys(s.party).length,3);
  s.x=-121;s.z=105;assert.ok(travel(s,'home',noop));
  const all=[s,...Object.values(s.party)];
  for(const a of all)for(const b of all)if(a!==b)assert.ok(dist(a,b)>1.6);
  s.hp=49;
  Object.assign(s.foes[0],{x:s.x+1,z:s.z-2,homeX:s.x+1,homeZ:s.z-2,hp:21});
  for(let i=0;i<240;i++)tick(s,.02,{x:0,z:0},noop);
  assert.equal(s.foes[0].hp,0);assert.ok(s.hp>49);
});
test('a visit unlocks travel, and combat forbids travel',()=>{
  const s=fresh();assert.equal(travel(s,'oak',noop),false);
  s.x=146;s.z=34;tick(s,.02,{x:0,z:0},noop);
  assert.equal(travel(s,'home',noop),false);
  assert.ok(s.flags.visitledger);
  s.z=69;assert.equal(travel(s,'home',noop),false);
  s.x=-121;s.z=105;assert.ok(travel(s,'home',noop));assert.ok(travel(s,'ledger',noop));
});
test('resources cannot be collected twice until regrowth and revive keeps the story',()=>{
  let s=prologue();const o=object('h0');gather(s,o,noop);gather(s,o,noop);
  assert.equal(s.herb,1);s.seconds=170;tick(s,.03,{x:0,z:0},noop);gather(s,o,noop);assert.equal(s.herb,2);
  s.hp=0;tick(s,.02,{x:0,z:0},noop);assert.equal(s.hp,100);assert.ok(s.flags.truth);
});
test('no free equipment, investigation earns a bow and a charged shot lands after flight',()=>{
  const s=fresh();
  assert.equal(s.coins,2);assert.ok(!s.flags.armor);
  assert.equal(selectMode(s,'bow',noop),false);
  choose(s,'folk1','заказ');choose(s,'tracks','следам');resolveTrail(s);choose(s,'den','бечёвку');choose(s,'folk1','Сдать');
  assert.ok(selectMode(s,'bow',noop));
  s.flags.signal='infirmary';s.x=-42;s.z=8;s.pitch=.06;
  const enemy=s.foes[0];Object.assign(enemy,{x:-42,z:2,homeX:-42,homeZ:2});
  s.pitch=Math.atan2(height(s.x,s.z)+1.42-height(enemy.x,enemy.z)-1.04,6);
  assert.equal(attack(s,'bow',noop,'front',1),false);s.aiming=true;
  assert.ok(attack(s,'bow',noop,'front',1));
  assert.equal(enemy.hp,44);
  for(let i=0;i<16;i++)tick(s,.02,{x:0,z:0},noop);
  assert.equal(enemy.hp,7);assert.equal(s.skills.archery,1);
});
test('left and right swings, combo, blocking, parry and riposte window',()=>{
  const s=fresh();
  s.flags.signal='patrol';const a=s.foes[0],b=s.foes[1];
  s.x=30;s.z=3;a.x=28.6;a.z=2;b.x=31.4;b.z=2;
  attack(s,'blade',noop,'left');assert.equal(a.hp,30);assert.equal(b.hp,44);
  attack(s,'blade',noop,'right');assert.equal(b.hp,26);assert.equal(s.combo,2);
  a.wind=.01;tick(s,.02,{block:true,x:0,z:0},noop);assert.equal(s.hp,100);assert.ok(s.riposte>1);
  tick(s,.02,{block:false,x:0,z:0},noop);
  attack(s,'blade',noop,'left');assert.equal(a.hp,0);
  s.guardTime=1;b.wind=.01;tick(s,.02,{block:true,x:0,z:0},noop);
  assert.equal(s.hp,100);assert.ok(s.skills.guard>=4);
});
test('elf training unlocks frost and chain magic with target switching',()=>{
  const s=fresh();
  choose(s,'elen','Научи');s.herb=3;choose(s,'alva','Отдать');
  s.flags.signal='infirmary';s.x=30;s.z=5;
  Object.assign(s.foes[0],{x:30,z:1});s.foes[1].x=35;s.foes[1].z=-4;
  const a=lockOn(s,true);attack(s,'frost',noop);assert.ok(a.slow>0);
  choose(s,'elen','Грозовую');
  const b=lockOn(s,true);assert.notEqual(a,b);s.yaw=Math.atan2(b.x-s.x,s.z-b.z);
  const aHp=a.hp;attack(s,'chain',noop);
  assert.ok(b.hp<b.max&&a.hp<aHp);
});
test('earned armor requires the forge quest and payment',()=>{
  const s=fresh();s.ore=10;s.coins=40;
  assert.ok(conversation(s,'bren').choices.find(c=>c.label.includes('Доспех')).locked);
  const m=march();m.coins=18;choose(m,'bren','Выковать');
  assert.equal(m.coins,0);assert.ok(m.flags.armor);
});

test('dream signals bring different people to town and change combat, independent of hero race',()=>{
  const left=prologue(),right=prologue('right');
  assert.ok(visibleNPC(left,'mira')&&!visibleNPC(left,'dan'));
  assert.ok(!visibleNPC(right,'mira')&&visibleNPC(right,'dan'));
  assert.equal(left.foes[11].hp,44);assert.equal(right.foes[11].hp,24);
  choose(left,'mira','перевязать');assert.equal(left.potion,4);
  choose(right,'forge','Настроить');choose(right,'oak','Уснуть');cross(right,'right');
  assert.ok(right.flags.oak&&right.flags.rune3);
  assert.equal(right.foes.at(-1).hp,175);assert.equal(march().foes.at(-1).hp,105);
  assert.ok(arden().draw);
});
test('the game can be saved on the wall, the clock stops and no choice works from far away',()=>{
  const s=fresh();
  s.flags.lit=true;rest(s,20);const hour=s.clock;
  assert.equal(s.dream.id,'ferry');assert.equal(night(s.clock),true);
  const t=JSON.parse(JSON.stringify(s));tick(t,20,{x:1,z:0},noop);
  assert.equal(t.clock,hour);assert.equal(wake(t,'right'),undefined);
  cross(t);assert.equal(t.flags.signal,'infirmary');assert.equal(s.flags.signal,undefined);
});
test('nightmares are optional, rest restores resources, clues survive sleep and trigger one rescue',()=>{
  const s=fresh();
  const start=s.clock;
  advance(s,24*5);assert.equal(s.clock,start+120);assert.equal(s.hp,100);assert.equal(s.energy,100);assert.equal(s.mind,0);
  s.hp=2;s.energy=7;s.wardTime=10;disturb(s,99);
  assert.equal(condition(s),'На грани');
  s.nextWhisper=0;tick(s,.01,{x:0,z:0},noop);assert.ok(s.vision);
  rest(s,6);
  assert.equal(s.mind,44);assert.equal(s.hp,100);assert.equal(s.energy,100);assert.equal(s.wardTime,0);
  assert.equal(s.dream.id,'well');cross(s);
  assert.equal(guide(s,'sleeper')[2],'mirror');
  choose(s,'mirror','верёвку');assert.ok(s.flags.rescued);assert.ok(visibleNPC(s,'sava'));
  assert.ok(!conversation(s,'mirror').choices.some(c=>c.label.includes('верёвку')));
  rest(s,12);assert.equal(s.dream,null);assert.equal(s.mind,0);assert.equal(night(s.clock),false);
});
test('time limits apply to all time skips, remain visible before sleep and never restart',()=>{
  const s=fresh();startRaid(s,noop);choose(s,'folk1','заказ');
  assert.equal(deadlines(s).length,2);advance(s,47);
  assert.match(book(s,'journal','',true),/До отъезда/);
  assert.ok(conversation(s,'fire').choices.some(c=>c.label.includes('Март сбежит')));
  rest(s,20);assert.ok(s.flags.huntLost);assert.equal(npcAt(s,'folk1').z,121);
  assert.equal(deadlines(s).length,1);assert.equal(s.town.mill,'siege');
  advance(s,13.4);assert.match(remaining(s,s.town.deadline),/мин/);
  s.x=-121;s.z=105;assert.ok(travel(s,'home',noop));assert.equal(s.town.mill,'burnt');
  assert.ok(!s.foes.some(e=>e.raid&&active(s,e)));assert.equal(deadlines(s).length,0);
  choose(s,'dora','Разобрать');assert.equal(s.town.mill,'repairs');
  const saved=JSON.parse(JSON.stringify(s));advance(saved,48);assert.equal(saved.town.mill,'work');
  advance(saved,48);assert.equal(saved.town.tower,2);assert.ok(saved.flags.millLost);
  startRaid(saved,noop);assert.equal(saved.town.mill,'work');
  assert.ok(!conversation(saved,'folk1').choices.some(c=>c.label.includes('заказ')));
});
test('clearing a mill is permanent, opens orders, workers change shifts, completed watch protects the ferry',()=>{
  const s=fresh();startRaid(s,noop);
  for(const e of s.foes.filter(x=>x.raid)){
    s.x=e.x;s.z=e.z+1;s.energy=100;
    for(let i=0;i<5;i++)attack(s,'blade',noop);
  }
  assert.equal(s.town.mill,'cleared');assert.equal(s.town.boards,0);
  assert.ok(!visibleNPC(s,'worker'));advance(s,24);assert.equal(s.town.boards,0);
  choose(s,'sever','отправить артель');assert.equal(s.town.mill,'staffing');assert.ok(visibleNPC(s,'worker'));
  advance(s,1.5);assert.equal(s.town.mill,'work');assert.equal(s.town.boards,2);
  const a=npcAt(s,'worker');choose(s,'mill','Ясеневый');
  assert.equal(s.town.order,'bow');assert.ok(!s.flags.bow);
  const before=s.coins;order(s,'bow',noop);assert.equal(before,s.coins);
  rest(s,20);assert.notDeepEqual(a,npcAt(s,'worker'));
  rest(s,6);assert.ok(s.flags.bow&&s.flags.made_bow);assert.equal(s.town.tower,1);
  s.flags.end='break';assert.ok(s.foes.some(e=>e.refugee&&active(s,e)));
  choose(s,'mill','Оберег');rest(s,6);assert.equal(s.town.tower,2);
  assert.ok(!s.foes.some(e=>e.refugee&&active(s,e)));disturb(s,20);assert.equal(s.mind,10);
  advance(s,168);assert.equal(s.town.boards,8);assert.ok(!s.foes.some(e=>e.raid&&e.hp>0));
});
test('preview rejects other campaigns and starts with eight blank quick slots',()=>{
  const s=fresh();
  assert.throws(()=>upgrade({...s,campaign:2}));
  assert.deepEqual(s.quick,Array(8).fill(null));assert.ok(!assign(s,'bow',0));
  assert.ok(assign(s,'blade',2));assert.ok(assign(s,'blade',3));assert.equal(s.quick[2],null);
  choose(s,'elen','Научи');assign(s,'spark',6);use(s,s.quick[6],noop);assert.equal(s.mode,'spark');
});
test('blade contacts once after windup, retreat does not block and loot is unique',()=>{
  const s=fresh(),e=s.foes[0];s.x=56;s.z=10;Object.assign(e,{x:s.x,z:s.z-1.6,hp:10});
  const step=()=>tick(s,.02,{x:0,z:.12},noop);
  assert.ok(beginSwing(s,'front'));assert.ok(!beginSwing(s,'left'));
  for(let i=0;i<10;i++)step();assert.equal(e.hp,10);
  step();assert.equal(e.hp,0);assert.equal(s.guardTime,0);
  assert.equal(s.xp,20);assert.equal(s.coins,2);assert.ok(near(s).some(p=>p.type==='loot'));
  loot(s,e,noop);loot(s,e,noop);assert.equal(s.coins,5);assert.ok(e.looted);
  assert.ok(e.died>0);assert.ok(!active(s,e));
});
test('swim without a quest, roll, armoured step and jump are separate movements',()=>{
  const s=fresh();s.x=6;s.z=-6.5;
  let wet=false;for(let i=0;i<185;i++){tick(s,.02,{x:0,z:-1},noop);wet||=s.swim}
  assert.ok(wet&&s.z< -15&&!water(s.x,s.z));
  const dir={x:0,z:-1};
  for(let kind of ['roll','step','jump']){
    s.flags.armor=kind==='step';assert.ok(evade(s,dir,kind==='jump',kind==='roll'));
    assert.equal(s.motion.kind,kind);
    for(let i=0;i<41;i++)tick(s,.02,{x:0,z:0},noop);
    assert.ok(!s.motion);
  }
});
test('a contact pin remembers the encounter and changes only when spotted again',()=>{
  const s=fresh();meet(s,'rada',{x:3,z:2});relate(s,'rada',2,'Помог');
  s.clock=18;tick(s,.02,{x:0,z:0},noop);
  assert.equal(target(s,'seen:rada').x,3);
  assert.match(book(s,'map','seen:rada',true,'blade','contacts'),/Доверие/);
  notice(s,'rada',{x:8,z:8});assert.equal(target(s,'seen:rada').x,8);
});
test('hero turns and returns without the companion crossing their position',()=>{
  const s=fresh();s.flags.spark=true;enlist(s,'elen');
  const p=s.party.elen;let min=Infinity;
  for(let i=0;i<490;i++){
    s.yaw=i>=185?Math.PI:0;
    tick(s,.02,{x:0,z:i<160?-1:i<185?0:i<340?1:0},noop);
    min=Math.min(min,dist(s,p));
  }
  assert.ok(min>=1.42,'minimal separation '+min);assert.ok(dist(s,p)<4);
});
test('the movement rig bends knees and elbows and the hand carries the blade',()=>{
  const p=person(null,{...fresh().hero,armed:true});
  p.animate(1,1,0,{odometer:.78});assert.ok(p.legs.some(l=>l.joint.rotation.x>.41));
  const pos=frac=>{
    p.animate(1,0,0,{strike:{t:frac,duration:1,side:'left'}});p.root.updateMatrixWorld(true);
    return p.weapon.localToWorld(new T.Vector3(0,1.08,0));
  };
  const a=pos(.24),b=pos(.45),c=pos(.61);assert.ok(b.z>a.z&&b.z>c.z&&c.x-a.x>1);
  p.animate(2,0,0,{motion:{kind:'roll',t:.31,duration:.62}});assert.ok(Math.abs(p.body.rotation.x-Math.PI)<.02);
  const scout=person(null,{...fresh().hero,armed:false},'dead');
  scout.animate(1,.77,0,{odometer:.3});const angle=scout.legs[0].rotation.x;
  scout.animate(1,.77,0,{odometer:1.04});assert.ok(Math.abs(angle-scout.legs[0].rotation.x)>.5);
});
test('only the shared shift ending spends one hour at midnight and a dawn rest still ends at six',()=>{
  const s=fresh();s.clock=23.5;s.flags.end='share';
  advance(s,.5);assert.equal(s.clock,25);
  rest(s,0);assert.equal(s.clock,49);
  rest(s,6);assert.equal(s.clock,54);
  s.flags.end='break';rest(s,0);assert.equal(s.clock,72);
});
