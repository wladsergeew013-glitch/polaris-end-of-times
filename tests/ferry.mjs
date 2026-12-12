import assert from 'node:assert/strict';
import test from 'node:test';
// Keep import order identical to the EXE, including the clock before world.
import {advance,deadlines,rest} from '../game/cycle.js';
import {attack,active,blocked,createGame,dist,enlist,facing,goal,height,near,npcAt,object,rally,selectMode,target,tick,travel,visibleNPC,visibleObject,water} from '../game/world.js';
import {castAtProw,ferryPose,lampTarget,ringWatch,onWatch} from '../game/ferry.js';
import {clinic} from '../game/pier.js';
import {conversation} from '../game/story.js';
import {T} from '../game/art.js';
import {buildScene} from '../game/valley.js';
import {defaults,book,guide} from '../game/ui.js';
import {walkTo} from '../game/life.js';

const valley=buildScene(new T.Scene());
const noop=()=>{};
function choose(s,id,match){
  const c=conversation(s,id,'',noop).choices.find(a=>a.label.includes(match));
  assert.ok(c&&!c.locked,id+' / '+match);return c.action();
}
function run(s,seconds,haul=false,fx=noop){
  for(let i=0;i<Math.round(seconds*40);i++)tick(s,.025,{x:0,z:0,haul},fx);
}
function job(dusk=true){
  const s=createGame({...defaults},'abcd000100000001');
  choose(s,'rada','работа');choose(s,'lina','Беру');choose(s,'lamp',dusk?'сумерках':'прямо сейчас');
  Object.assign(s,{x:32,z:-6.23,yaw:.25});
  return s;
}
function saved(){
  const s=job();
  choose(s,'elen','Научи');
  run(s,7.1);assert.ok(selectMode(s,'spark',noop));
  assert.ok(attack(s,'spark',noop));
  run(s,3,true);assert.equal(s.ferry.phase,'ashore');
  return s;
}
test('ferry follows the river. The deck, mooring and clickable targets match their scene coordinates',()=>{
  const s=job();assert.equal(s.clock,19.25);
  assert.equal(visibleNPC(s,'ruta'),false);
  assert.equal(deadlines(s)[0][0],21.25);
  assert.equal(goal(s)[2],'winch');
  assert.equal(water(31,-8.8),false);assert.equal(height(31,-8.8),.134);
  assert.ok(blocked(33.12,-7.68));
  assert.equal(near(s)[0].id,'winch');
  assert.equal(guide(s,'ferry')[2],'winch');
  assert.match(book(s,'journal','ferry',false),/Паром без рулевого/);
  let prev=52;
  for(let i=0;i<30;i++){
    const boat=ferryPose(s);
    assert.ok(water(boat.x,boat.z)&&boat.x<=prev);
    prev=boat.x;valley.update(s,s.seconds,.8);run(s,.25);
  }
  assert.equal(s.ferry.phase,'adrift');
  assert.equal(job(false).clock,9.5);
});
test('winch holds progress across interruptions, has range and triggers two moving enemies just once',()=>{
  const s=job();
  run(s,2,true);assert.equal(s.ferry.rope,0);
  run(s,5.25);run(s,1,true);const rope=s.ferry.rope;
  assert.ok(rope>.34&&rope<.39);
  run(s,.6);assert.equal(s.ferry.rope,rope);
  s.x-=4;run(s,.51,true);assert.equal(s.ferry.rope,rope);
  s.x+=4;run(s,1.9,true);
  const enemies=s.foes.filter(e=>e.drowned&&active(s,e));
  assert.equal(enemies.length,2);
  assert.ok(enemies.includes(target(s,goal(s)[2])));
  const a=enemies.map(e=>e.z);
  run(s,1.2);
  enemies.forEach((e,i)=>{assert.ok(e.z>a[i]+1&&e.odometer>1&&e.moving>0)});
  assert.equal(travel(s,'home',noop),false);
  for(let i=0;i<70&&s.ferry.phase==='defence';i++){
    const e=target(s,'drowned');s.yaw=facing(s,e);
    attack(s,'blade',noop,'left');run(s,.34);
  }
  assert.equal(s.ferry.phase,'ashore');assert.equal(goal(s)[2],'ruta');
  assert.equal(visibleNPC(s,'ruta'),true);
  assert.ok(enemies.every(e=>e.hp===0&&e.loot));
  const xp=s.xp;run(s,3,true);assert.equal(s.xp,xp);
  assert.ok(!conversation(s,'lamp').choices.some(a=>a.label.includes('Зажечь')));
});
test('only a learned and aimed Spark can cleanse the ferry. Craft, XP and the level reward apply once',()=>{
  const s=job();run(s,7.1);s.xp=70;
  assert.equal(castAtProw(s,noop),false);
  choose(s,'elen','Научи');
  s.lock=0;assert.equal(lampTarget(s),undefined);s.lock=-1;
  s.yaw=Math.PI;assert.equal(lampTarget(s),undefined);s.yaw=.12;
  s.energy=14;assert.equal(castAtProw(s,noop),false);
  s.energy=75;const potions=s.potion,craft=s.skills.craft,bond=s.contacts.lina.value;
  assert.ok(attack(s,'spark',noop));assert.equal(s.energy,60);
  assert.equal(castAtProw(s,noop),false);
  run(s,3,true);
  assert.equal(s.ferry.phase,'ashore');assert.equal(s.xp,125);
  assert.equal(s.skills.craft,craft+2);assert.equal(s.potion,potions+1);
  assert.ok(!s.foes.some(e=>e.drowned&&active(s,e)));
  assert.equal(s.contacts.lina.value,bond+2);
});
test('two fast journeys or sleeping through the watch lose the boat and expose the one-time clue',()=>{
  const s=job();
  assert.ok(!visibleObject(s,object('tag')));
  assert.equal(ringWatch(s,noop),false);
  assert.ok(travel(s,'home',noop));assert.ok(onWatch(s));
  assert.ok(travel(s,'home',noop));assert.equal(s.ferry.phase,'lost');
  assert.ok(!visibleNPC(s,'ruta'));
  assert.ok(visibleObject(s,object('tag')));assert.equal(guide(s,'ferry')[2],'tag');
  choose(s,'tag','Спрятать');assert.ok(s.flags.tagRead);
  assert.ok(!visibleObject(s,object('tag')));
  assert.equal(goal(s)[2],'fire');advance(s,76);assert.equal(s.ferry.phase,'lost');
  const asleep=job();rest(asleep,6);
  assert.equal(asleep.ferry.phase,'lost');assert.equal(asleep.dream.id,'ferry');
});
test('the watch hears the bell and runs to the pier. The passenger survives a missed deadline',()=>{
  const s=job();run(s,.5);
  Object.assign(s,{x:26.4,z:-5.2});
  const old={...npcAt(s,'guard')};
  assert.ok(ringWatch(s,noop));assert.ok(!ringWatch(s,noop));
  run(s,.45);assert.ok(dist(npcAt(s,'guard'),old)<3.1);
  run(s,7);assert.ok(dist(npcAt(s,'guard'),s)<4);
  advance(s,2);assert.equal(s.ferry.phase,'watch');assert.ok(s.ferry.byWatch);
  assert.ok(!visibleObject(s,object('tag')));assert.ok(visibleNPC(s,'ruta'));
});
test('if the player waits, Vlas works the winch in real time, then defends the dock',()=>{
  const s=job();run(s,.5);
  Object.assign(s,{x:26.4,z:-5.2});
  assert.ok(ringWatch(s,noop));
  let pulling=false;
  for(let i=0;i<260;i++){
    run(s,.1);
    if(s.ferry.crewHaul){
      pulling=true;assert.ok(dist(npcAt(s,'guard'),object('winch'))<1.6);
      assert.equal(s.ferry.hauling,false);
    }
    if(s.ferry.phase==='defence')break;
  }
  assert.ok(pulling);assert.equal(s.ferry.phase,'defence');
  assert.equal(s.skills.craft,0);
  assert.equal(s.ferry.crewHaul,false);
  run(s,23);assert.equal(s.ferry.phase,'ashore');
});
test('healer can walk around angled houses into the clinic and can treat the player once each day',()=>{
  const s=saved();
  choose(s,'ruta','перевязочную');
  assert.equal(s.ferry.phase,'clinic');
  run(s,48);assert.ok(dist(npcAt(s,'ruta'),clinic)<.43);
  const atWall={x:-2.70905222,z:8.67932108};
  for(let i=0;i<320;i++)walkTo(atWall,clinic,1.82,.025);
  assert.ok(dist(atWall,clinic)<.4);
  s.mind=41;s.hp=28;choose(s,'ruta','Принять настой');
  assert.equal(s.mind,21);assert.equal(s.hp,63);
  assert.ok(!conversation(s,'ruta').choices.some(a=>a.label.includes('Принять настой')));
  advance(s,24);choose(s,'ruta','Принять настой');assert.equal(s.mind,1);assert.equal(s.hp,98);
  assert.ok(!rally(s,'port'));
});
test('the guide and the guard join after the knight, heal en route and depart at the ledger',()=>{
  const s=saved();choose(s,'ruta','Власу');enlist(s,'elen');
  assert.ok(!rally(s,'port'));s.flags.knight=s.flags.signal=true;
  choose(s,'ruta','В порт');assert.equal(s.sortie.quest,'port');
  assert.match(book(s,'party','',true),/Рута/);
  assert.ok(!rally(s,'port'));assert.equal(goal(s)[2],'ledger');
  s.hp=71;run(s,2);assert.equal(s.hp,89);
  const earned=s.xp;choose(s,'ledger','Взять журнал');
  assert.ok(s.flags.book);assert.equal(s.xp,earned+35);
  assert.equal(s.sortie,null);assert.deepEqual(Object.keys(s.party),['elen']);
});
