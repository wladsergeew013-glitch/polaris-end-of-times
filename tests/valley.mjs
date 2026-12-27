import test from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../game/art.js';
import {person} from '../game/figures.js';
import {cycles} from '../game/duel.js';
import {createGame,object,visibleObject,active,dist,attack,selectMode,beginSwing,tick,height,bowRay,postHere,signpost,travel,visibleNPC,stamina,upgrade,sites,blocked,water,train,resetBarriers,barrier} from '../game/world.js';
import {guide,book,requestMark,defaults,changeHero} from '../game/ui.js';
import {loot} from '../game/life.js';
import {conversation,gather} from '../game/story.js';
import {make} from '../game/trades.js';
import {flourTrail,trailPhase,readGround,sheepAt} from '../game/hunt.js';
import {features,enterRoom,moveInside,roomNear,explore} from '../game/homes.js';
import {advance} from '../game/cycle.js';
import {mapPin,mapView,markerAt,focusContact} from '../game/paper.js';
import {buildScene} from '../game/valley.js';
const fresh=()=>createGame({...defaults},'1234567890abcdef'),noop=()=>{},idle={x:0,z:0};
function choose(s,id,match){
  const c=conversation(s,id).choices.find(a=>a.label.includes(match));
  assert.ok(c&&!c.locked,id+' / '+match);c.action();
}
function finish(s,e){
  s.x=e.x;s.z=e.z+1;s.yaw=0;s.energy=100;
  for(let i=0;i<5&&e.hp;i++)attack(s,'blade',noop);
  assert.equal(e.hp,0);
}
test('only human heroes, both appearances, each companion background changes practice or production',()=>{
  let h={...defaults,race:2};
  for(let i=0;i<30;i++){changeHero(h,'random');assert.equal(h.race,0);if(h.body)assert.notEqual(h.face,2)}
  const s=createGame({...defaults,race:1},'');assert.equal(s.hero.race,0);
  s.party.guard={};train(s,'blade',10,noop);assert.equal(s.skills.blade,11);
  s.party={veya:{}};choose(s,'veya','слушать');gather(s,object('m0'),noop);assert.equal(s.ore,3);
  assert.match(book(s,'party','',true),/Созвучие/);
});
test('editor and runtime share continuous, finite grip poses and nocked bow geometry',()=>{
  for(const body of [0,1]){
    const rig=person(null,{...defaults,body,face:0,armed:true});
    const p=new T.Vector3(),q=new T.Vector3();
    assert.equal(rig.weapon.parent,rig.hands[0].socket);
    assert.equal(rig.bow.parent,rig.hands[1].socket);
    for(const [side,clip] of Object.entries(cycles)){
      let prev=null;
      for(let j=0;j<=90;j++){
        rig.animate(j/100,.0,0,{mode:'blade',strike:{...clip,side,t:j*clip.duration/90,from:1}});
        rig.root.updateMatrixWorld(true);
        assert.equal(rig.hands[0].hold,'sword');
        assert.ok(rig.hands[0].mesh.isSkinnedMesh&&rig.hands[0].bones.length===26);
        rig.hands[0].socket.getWorldPosition(p);rig.weapon.getWorldPosition(q);
        assert.ok(p.distanceTo(q)<1e-6&&p.length()<2.4);
        if(prev)assert.ok(prev.distanceTo(p)<.12,side+' discontinuity');
        prev=p.clone();
      }
    }
    rig.animate(1,0,0,{sheathed:true,mode:'blade'});assert.ok(rig.sheathed.visible&&!rig.weapon.visible&&rig.hands[0].hold==='loose');
    for(const pitch of [-.6,0,.4])for(const charge of [.24,.76,1]){
      rig.animate(2,0,0,{mode:'bow',charge,aiming:true,pitch,flags:{bow:true}});rig.root.updateMatrixWorld(true);
      const nock=rig.bow.localToWorld(p.fromBufferAttribute(rig.string.geometry.attributes.position,1));
      assert.ok(nock.distanceTo(rig.hands[0].socket.getWorldPosition(q))<1e-5);
      assert.ok(rig.arrow.visible&&rig.hands[1].hold==='bow'&&rig.hands[0].hold==='string');
    }
    rig.animate(1,0,0,{motion:{kind:'roll',duration:.62,t:.31}});
    assert.ok(Math.abs(rig.body.rotation.x-Math.PI)<.005&&Math.abs(rig.body.rotation.z)<.4);
    rig.animate(0,0,0,{});assert.ok(Math.abs(rig.body.position.y)<.01);
  }
});
test('manual sight ignores stale lock, misses empty space and cannot redirect after release',()=>{
  const s=fresh();s.flags.bow=true;s.x=0;s.z=70;selectMode(s,'bow',noop);
  const a=s.foes[0],b=s.foes[1];
  Object.assign(a,{x:-1.6,z:62});Object.assign(b,{x:.61,z:62});s.lock=0;
  const point={x:.61,y:height(.61,62)+1,z:62};
  const ray={origin:new T.Vector3(.61,height(0,70)+1.55,72)};
  ray.dir=new T.Vector3(point.x,point.y,point.z).sub(ray.origin).normalize();
  assert.ok(!attack(s,'bow',noop,'front',1,false,ray));s.aiming=true;
  assert.equal(bowRay(s,ray).index,1);
  assert.ok(attack(s,'bow',noop,'front',1,false,ray));assert.equal(s.arrows.length,1);
  assert.equal(s.arrows[0].index,1);
  b.x+=2;tick(s,.31,idle,noop);assert.equal(a.hp,44);assert.equal(b.hp,44);
  assert.equal(bowRay(s,ray).index,-1);
  assert.ok(attack(s,'bow',noop,'front',1,false,ray));assert.equal(s.arrows[0].index,-1);
  b.x=.61;barrier(.61,66,.58);assert.equal(bowRay(s,ray).index,-1);resetBarriers();
  s.sheathed=true;assert.ok(!attack(s,'bow',noop,'front',1,false,ray));assert.ok(!beginSwing(s));
});
test('flour trail reveals successive ground clues, no spider, no bypass via a direct visit',()=>{
  const s=fresh(),dead=s.foes.find(e=>e.ambush),spider=s.foes.find(e=>e.weaver);
  for(const id of ['sheep','den','fleece'])assert.equal(visibleObject(s,object(id)),false);
  assert.equal(requestMark(s,'folk1'),'!');choose(s,'folk1','заказ');choose(s,'tracks','следам');
  assert.equal(guide(s,'hunt')[2],'trail');
  s.x=68;s.z=21;readGround(s,noop);assert.ok(!visibleObject(s,object('den'))&&!active(s,dead));
  for(let i=1;i<=10;i++){
    Object.assign(s,flourTrail[i]);readGround(s,noop);
    if(i<10){assert.equal(s.trace,i);assert.equal(trailPhase(s),'track');assert.ok(!active(s,dead))}
    assert.ok(!active(s,spider));
  }
  assert.ok(active(s,dead));assert.equal(trailPhase(s),'fight');
  assert.equal(visibleObject(s,object('den')),true);
  assert.ok(!conversation(s,'den').choices.some(c=>c.label.includes('бечёвку')));
  finish(s,dead);choose(s,'den','бечёвку');assert.equal(requestMark(s,'folk1'),'?');
  choose(s,'folk1','Сдать');assert.ok(s.flags.bow);advance(s,76);assert.ok(!active(s,dead));
});
test('both investigations survive the same save without mixing enemies, clues or rewards',()=>{
  let s=fresh();
  choose(s,'herder','Тихий бубенец');choose(s,'folk1','заказ');
  choose(s,'tracks','следам');choose(s,'fleece','Осмотреть');
  for(const p of flourTrail.slice(1)){Object.assign(s,p);readGround(s,noop)}
  s=upgrade(JSON.parse(JSON.stringify(s)));
  const spider=s.foes.find(e=>e.weaver),dead=s.foes.find(e=>e.ambush);
  assert.ok(active(s,spider)&&active(s,dead));
  assert.ok(dist(dead,spider)>45);
  assert.equal(requestMark(s,'den'),'');
  finish(s,dead);
  assert.equal(requestMark(s,'den'),'?');assert.equal(requestMark(s,'sheep'),'');
  assert.ok(active(s,spider));choose(s,'den','бечёвку');
  finish(s,spider);assert.equal(requestMark(s,'sheep'),'?');
  choose(s,'sheep','выпустить');assert.equal(requestMark(s,'herder'),'?');
  choose(s,'folk1','Сдать');assert.ok(s.flags.bow&&!s.flags.flockDone);
  choose(s,'herder','овца спасена');assert.ok(s.flags.flockDone);
  assert.equal(requestMark(s,'sheep'),'');assert.equal(requestMark(s,'den'),'');
});
test('Asya and the trapped sheep are an independent quest with a single reward',()=>{
  const s=fresh(),spider=s.foes.find(e=>e.weaver);
  choose(s,'herder','Тихий бубенец');assert.ok(visibleObject(s,object('fleece')));
  choose(s,'fleece','Осмотреть');assert.ok(active(s,spider));assert.ok(!s.flags.hunt);
  assert.ok(!conversation(s,'sheep').choices.some(c=>c.label.includes('выпустить')));
  finish(s,spider);choose(s,'sheep','выпустить');choose(s,'herder','овца спасена');
  assert.ok(s.flags.flockDone&&!visibleObject(s,object('sheep')));assert.equal(s.coins,16);
  assert.ok(!conversation(s,'herder').choices.some(c=>c.label.includes('овца спасена')));
  assert.ok(!active(s,s.foes.find(e=>e.ambush)));
});
test('gathering, skinning, leatherwork, trade, sawmill pickup and guards stay persistent',()=>{
  const s=fresh(),at=k=>gather(s,object(k),noop);
  for(const k of ['m0','stone0','tree0'])assert.ok(!at(k));
  choose(s,'veya','кирку');choose(s,'dora','топор');at('tree0');at('tree1');at('m0');at('stone0');
  assert.equal(s.ore,2);assert.equal(s.wood,4);
  const wolf=s.foes.find(e=>e.species==='wolf');finish(s,wolf);
  loot(s,wolf,noop);assert.ok(!wolf.looted);choose(s,'herder','нож');loot(s,wolf,noop);loot(s,wolf,noop);assert.equal(s.pelts,2);
  make(s,'leather',noop);assert.equal(s.leather,0);choose(s,'herder','выделке');
  make(s,'leather',noop);make(s,'leather',noop);make(s,'boots',noop);assert.ok(s.flags.boots&&stamina(s)===112);
  make(s,'kit',noop);s.town.mill='work';advance(s,24);assert.equal(s.town.stock,2);
  const before=s.wood;choose(s,'mill','Забрать древесину');assert.equal(s.wood,before+2);assert.equal(s.town.stock,0);
  choose(s,'sever','Укрепить');assert.ok(visibleNPC(s,'gateWest')&&visibleNPC(s,'gateEast'));
  s.seconds=290;tick(s,.03,idle,noop);assert.ok(!at('m0')&&!at('tree0'));
  const e=s.foes[1];finish(s,e);loot(s,e,noop,'scrap');assert.ok(!e.looted&&s.scrap===1);
  const c=s.coins;choose(s,'bren','Продать пояса');assert.equal(s.coins,c+4);
});
test('all houses have an exit, owner record and persistent cellars, both caves have finite seams',()=>{
  const s=fresh();let cellars=0;
  for(let i=0;i<15;i++){
    enterRoom(s,object('house'+i));assert.equal(roomNear(s).id,'out');assert.ok(!travel(s,'home',noop));
    const r=s.room;moveInside(s,{x:0,z:-1},1.26);assert.equal(roomNear(s).id,'record');
    assert.ok(explore(s,roomNear(s),gather,noop,noop));
    const trap=features(r).find(o=>o.id==='cellar');
    if(trap){
      cellars++;explore(s,trap,gather,noop,noop);assert.ok(r.cellar);
      assert.equal(upgrade(JSON.parse(JSON.stringify(s))).room.cellar,true);
      explore(s,roomNear(s),gather,noop,noop);assert.ok(!r.cellar);
    }
    explore(s,features(r)[0],gather,noop,noop);assert.equal(s.room,null);
  }
  assert.equal(cellars,3);choose(s,'veya','кирку');
  for(const id of ['cave0','cave1']){
    enterRoom(s,object(id));const a=features(s.room).find(o=>o.type==='ore');
    assert.ok(gather(s,a,noop));assert.ok(!gather(s,a,noop));
    explore(s,features(s.room)[0],gather,noop,noop);
  }
});
test('map pointer conversion preserves the point under zoom and accounts for panning',()=>{
  const canvas={width:1410,height:1220,getBoundingClientRect:()=>({width:705,height:610,left:0,top:0})};
  const ctx=new Proxy({},{get:()=>()=>({addColorStop:noop})});
  canvas.getContext=()=>ctx;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const s=fresh();s.contacts.rada={x:7,z:6,value:2};
  return import('../game/paper.js').then(({paper})=>{
    paper(canvas,s,'home',true);const before=mapPin(canvas,210,239,true);
    mapView(canvas,true,2,210,239);assert.deepEqual(mapPin(canvas,210,239,true),before);
    mapView(canvas,true,1,null,null,42,18);assert.deepEqual(mapPin(canvas,252,257,true),before);
    const p=canvas.residents[0],v=canvas.viewport;
    assert.equal(markerAt(canvas,(p.x*v.zoom+v.x)/2,(p.y*v.zoom+v.y)/2).id,'rada');
    focusContact(canvas,true,'rada');paper(canvas,s,'seen:rada',true);
    assert.ok(canvas.viewport.zoom>=2);
    assert.equal(markerAt(canvas,352.5,305).id,'rada');
    delete globalThis.document;
  });
});
test('all signposts and both clue paths are traversable on generated terrain',()=>{
  buildScene(new T.Scene());const s=fresh();
  for(const id of sites){
    const o=signpost(id);assert.ok(!water(o.x,o.z),id);
    s.x=o.x;s.z=o.z+1;assert.equal(postHere(s),id);
    assert.ok(!blocked(s.x,s.z),id);
  }
  for(const p of flourTrail)assert.ok(!blocked(p.x,p.z,.12),JSON.stringify(p));
  assert.ok(!blocked(-148,117));
  for(let i=0;i<840;i++){
    const {x,z}=sheepAt(i/100);
    assert.ok(!blocked(x,z,.43),'sheep path '+x+' '+z);
  }
  assert.ok(dist(sheepAt(20),object('sheep'))>20);
  for(const e of s.foes.filter(e=>e.species==='wolf'))assert.ok(dist(e,object('mill'))>21);
});
