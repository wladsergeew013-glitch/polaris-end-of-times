import test from 'node:test';
import assert from 'node:assert/strict';
import {T,dispose} from '../game/art.js';
import {animal} from '../game/fauna.js';
import {grazing,acrossGround} from '../game/ranges.js';
import {harbinger} from '../game/harbinger.js';
import {spinner} from '../game/spinner.js';
import {active,createGame} from '../game/world.js';
import {conversation} from '../game/story.js';
import {defaults} from '../game/ui.js';

const point=new T.Vector3();
const near=(x,y,n=.001)=>assert.ok(Math.abs(x-y)<n,`${x} vs ${y}`);
function low(actor,all){
  const mesh=actor.mesh,pos=mesh.geometry.attributes.position;
  actor.root.updateMatrixWorld(true);
  let min=Infinity;
  for(let i=0;i<pos.count;i++){
    if(!all&&pos.getY(i)>.283)continue;
    mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);
    min=Math.min(min,point.y);
  }
  return min;
}

test('hooves and paws touch the floor through a walk and remain after a fall',()=>{
  for(const species of grazing){
    const actor=animal(null,species);
    assert.ok(actor.head&&actor.mesh.isSkinnedMesh,species);
    for(let i=0;i<=24;i++){
      actor.animate(i/24,.37,0,{phase:i/24,pace:1.04});
      const min=low(actor,false);
      assert.ok(min>-.043&&min<.024,species+' walk '+min);
    }
    actor.animate(1,0,0,{falling:1});
    const min=low(actor,true);
    assert.ok(min>-.073&&min<.058,species+' fallen '+min);
    const before=actor.head.getWorldPosition(new T.Vector3());
    actor.animate(4,0,0,{falling:1});
    near(actor.head.getWorldPosition(point).distanceTo(before),0,.007);
    dispose(actor.root);
  }
});
test('wolf opens the jaw on approach, closes at the damage tick and returns under control',()=>{
  const rig=animal(null,'wolf');
  function sample(t){
    rig.animate(1.33,0,1,{strike:{t}});
    return {jaw:rig.mesh.morphTargetInfluences[0],z:rig.mesh.position.z};
  }
  const alert=sample(0),bite=sample(.206),hit=sample(.32),recover=sample(.675);
  assert.ok(alert.jaw<.11&&bite.jaw>.87&&hit.jaw<.1&&recover.jaw<.1);
  assert.ok(alert.z<.02&&bite.z>.073&&hit.z>.361&&recover.z<.013);
  const x=sample(.31);
  near(x.jaw,hit.jaw);near(x.z,hit.z);
  dispose(rig.root);
});
test('grazing changes both the head height and the movable lower jaw',()=>{
  for(const species of ['cow','horse','deer','stag']){
    const actor=animal(null,species),samples=[],heights=[];
    for(let i=0;i<=24;i++){
      actor.animate(i/4,0,0,{action:'eat',part:i/24});
      samples.push(actor.mesh.morphTargetInfluences[0]);
      heights.push(actor.head.getWorldPosition(point).y);
    }
    assert.ok(Math.max(...samples)-Math.min(...samples)>.67,species);
    assert.ok(Math.max(...heights)-Math.min(...heights)>.78,species);
    dispose(actor.root);
  }
});
test('the two sets of four spider feet alternate without sliding',()=>{
  const spider=spinner(null);
  assert.equal(spider.legs.length,8);
  for(let i=0;i<144;i++){
    const odometer=i/144*1.393;
    spider.animate(i/144,1,0,{odometer});
    const grounded=spider.legs.filter(l=>l.grounded);
    assert.ok(grounded.length>=4);
    for(const l of spider.legs){
      const offset=l.tip.z+odometer;
      if(l.grounded){
        near(l.tip.y,0,.005);
        if(l.last!=null)near(offset,l.last);
      }
      l.last=l.grounded?offset:null;
    }
  }
  spider.animate(0,0,0,{attack:.289});
  const gap=spider.jaws[1].hook.rotation.z;
  spider.animate(0,0,0,{strike:{t:.32}});
  assert.ok(spider.jaws[1].hook.rotation.z<gap*.42);
  assert.ok(spider.head.getWorldPosition(point).z>1.3);
  spider.animate(0,0,0,{falling:1});
  assert.ok(spider.legs.every(l=>l.tip.y>.17));
  dispose(spider.root);
});
test('both the animal and the rescued ewe can follow a side slope',()=>{
  for(const species of ['ewe','wolf','horse','hare']){
    const actor=animal(null,species),h=(x,z)=>.147*x-.109*z+1.7;
    for(const face of [-1.61,.327,2.1,Math.PI]){
      acrossGround(actor,-7,11,face,h);
      actor.root.updateMatrixWorld(true);
      for(const x of [-.21,.21])for(const z of [-.59,.59]){
        const v=point.set(x,0,z).applyMatrix4(actor.root.matrixWorld);
        near(v.y,h(v.x,v.z),.008);
      }
    }
    dispose(actor.root);
  }
});
test('lighting the three runes dismisses the watchman without a kill, leaving the dial',()=>{
  const s=createGame({...defaults},'1234567890abcdef');
  Object.assign(s.flags,{forge:true,truth:true,oak:true,clan:true,candle:true});
  const watcher=s.foes.at(-1);
  assert.equal(watcher.boss,true);assert.ok(active(s,watcher));
  s.lock=s.foes.length-1;
  for(const id of ['rune1','rune2','rune3']){
    const opt=conversation(s,id).choices.find(a=>a.label.includes('Передать огонь'));
    assert.ok(opt&&!opt.locked,id);opt.action();
  }
  assert.ok(s.flags.guard&&watcher.departed&&!watcher.loot&&!active(s,watcher));
  assert.equal(s.lock,-1);assert.equal(watcher.died,s.seconds);
  const boss=harbinger(null);
  for(let i=0;i<=60;i++){
    boss.animate(i/60,0,0,{falling:i/60});
    boss.root.updateMatrixWorld(true);
    boss.root.traverse(v=>assert.ok(v.matrixWorld.elements.every(Number.isFinite)));
  }
  assert.equal(boss.head.parent.visible,false);
  assert.ok(boss.crown.visible&&boss.crown.position.y<.103);
  dispose(boss.root);
});
