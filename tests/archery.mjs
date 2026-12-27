import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../game/art.js';
import {armsRig} from '../game/first-person.js';
import {person} from '../game/figures.js';
import {shelf} from '../game/archery.js';
import {library} from '../game/motion-data.js';
import {actionPlayer,lengthOf} from '../game/motions.js';

const h={name:'Рен',body:0,cloth:1,hair:0,style:1,skin:0,face:2,race:0,armed:true};
const near=(x,y,d=.00001)=>assert.ok(Math.abs(x-y)<d,`${x} expected ${y} ±${d}`);
const V=T.Vector3;
const draws=()=>Array.from({length:101},(_,i)=>({mode:'bow',seconds:2+i*.0082,aiming:true,aimPhase:Math.min(1,i*.0386),charge:i/100}));
const shots=aiming=>Array.from({length:106},(_,i)=>({mode:'bow',seconds:3+i*.005,aiming,aimPhase:aiming?1:Math.max(0,1-i*.0215),charge:0,bowShot:i<102?{at:3,power:1}:null}));
const pos=o=>o.getWorldPosition(new V());
const nock=(a,i=1)=>new V().fromBufferAttribute(a.string.geometry.attributes.position,i);

test('every retargeted clip interpolates valid unit rotations and bone directions',()=>{
  const read=actionPlayer();
  for(const name in library){
    assert.ok(lengthOf(name)>0);
    for(let i=0;i<=60;i++){
      const frame=read(name,i/60);
      assert.ok(Number.isFinite(frame.stance));
      for(const v of [frame.neck,frame.spine,frame.pelvis,...Object.values(frame.right),...Object.values(frame.left)])near(v.length(),1);
    }
  }
});

for(const body of [0,1])for(const first of [true,false]){
  const hero={...h,body};
  const a=first?armsRig(hero):person(null,hero);
  const pose=s=>{
    s.hero=hero;
    if(first)a.pose(s,1,0,0);
    else a.animate(1,0,0,s);
    a.root.updateMatrixWorld(true);
  };
  test(`bow grip, shelf, string lengths and camera clearance (body ${body}, first ${first})`,()=>{
    for(const s of draws()){
      pose(s);
      near(pos(a.hands[1].socket).distanceTo(pos(a.bow)),0);
      const n=nock(a);
      near(n.distanceTo(nock(a,0)),.702+shelf.y);
      near(n.distanceTo(nock(a,2)),.702-shelf.y);
      if(s.charge<.15)continue;
      near(a.bow.localToWorld(n.clone()).distanceTo(pos(a.hands[0].socket)),0);
      near(n.distanceTo(a.arrow.position),0);
      const shaft=new V(0,0,1).applyQuaternion(a.arrow.quaternion);
      near(shaft.cross(shelf.clone().sub(n)).length(),0);
      if(s.charge===1){
        assert.ok(-n.z>.54&&-n.z<.73);
        if(first){
          a.camera.updateMatrixWorld();
          const tip=a.arrow.localToWorld(new V(0,0,.883)).project(a.camera);
          assert.ok(Math.abs(tip.x)<.065&&tip.y>-.09&&tip.y<-.01);
          assert.ok(pos(a.bow).project(a.camera).x<-.022);
        }
      }
    }
  });
  test(`release and recovery, including continuous aim (body ${body}, first ${first})`,()=>{
    for(const hold of [true,false]){
      pose(draws().at(-1));
      let last=a.hands.map(b=>pos(b.hand));
      for(const s of shots(hold)){
        pose(s);
        const next=a.hands.map(b=>pos(b.hand));
        next.forEach((v,i)=>assert.ok(v.distanceTo(last[i])<.044,`wrist ${i} moved ${v.distanceTo(last[i]).toFixed(3)} m in 5 ms at ${s.seconds}`));
        last=next;
        if(s.seconds>=3.041)assert.equal(a.arrow.visible,false);
        if(s.seconds>=3.11)near(nock(a).z,-.174,.011);
      }
    }
    a.dispose?.();
  });
}

test('the drawing wrist follows the line of pull, even when the draw crosses the shoulder',()=>{
  const q=new T.Quaternion(),dir=new V();
  for(const body of [0,1])for(const first of [true,false]){
    const hero={...h,body},a=first?armsRig(hero):person(null,hero);
    for(const hold of [true,false]){
      let last;
      for(const s of [...draws(),...shots(hold)]){
        if(first)a.pose(s,1,0,0);else a.animate(1,0,0,s);
        a.root.updateMatrixWorld(true);
        const hand=a.hands[0],finger=hand.hand;
        const fore=pos(finger).sub(pos(finger.parent)).normalize();
        dir.copy(hand.distal).applyQuaternion(finger.getWorldQuaternion(q));
        assert.ok(fore.angleTo(dir)<.254,'hyperextended wrist');
        if(last)assert.ok(last.angleTo(q)<.54,'hand flipped on release');
        last=q.clone();
      }
    }
    a.dispose?.();
  }
});
