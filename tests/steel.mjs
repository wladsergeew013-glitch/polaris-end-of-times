import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../game/art.js';
import {person} from '../game/figures.js';
import {armsRig,eyeHeight} from '../game/first-person.js';
import {cycles} from '../game/duel.js';
import {impact} from '../game/impact.js';
import {markBlade,washSteel,readSteel,applySteel} from '../game/steel.js';
import {attack,createGame} from '../game/world.js';

const h={name:'Рен',body:0,cloth:1,hair:0,style:1,skin:0,face:2,race:0,armed:true};
const fresh=()=>Object.assign(createGame(h,'fedcba981230abcd'),{x:1,z:69,yaw:0,energy:100});
const noop=()=>{};
const at=(s,x,z)=>{const a=s.foes[0];Object.assign(a,{x,z,hp:119});s.foes=[a];return a};

test('a miss, a spell or a shot cannot leave a mark on the sword',()=>{
  const s=fresh(),e=at(s,9,65);
  attack(s,'blade',noop,'left');assert.ok(!readSteel(s));
  e.x=1;e.z=67;
  s.flags.spark=true;assert.ok(attack(s,'spark',noop,'front'));assert.ok(!readSteel(s));
  s.aiming=s.flags.bow=true;s.mode='bow';
  attack(s,'bow',noop,'front',1);assert.ok(!readSteel(s));
  s.aiming=false;s.mode='blade';
  assert.ok(attack(s,'blade',noop,'right'));assert.ok(readSteel(s));assert.equal(readSteel(s).edge,-1);
});
test('both cameras use the same stain, age, sword selection and water wash',()=>{
  for(const body of [0,1]){
    const s=fresh(),hero={...h,body},first=armsRig(hero),third=person(null,hero);
    markBlade(s,{x:1,z:64});s.seconds+=2;
    for(const enabled of [true,false]){
      applySteel(first.weapon,s,enabled);applySteel(third.weapon,s,enabled);
      assert.ok(first.weapon.userData.stains.equals(third.weapon.userData.stains));
      assert.equal(first.weapon.userData.stains.x>0,enabled);
    }
    const saved=JSON.parse(JSON.stringify(s));
    assert.deepEqual(readSteel(s),readSteel(saved));
    s.flags.sword=true;assert.ok(!readSteel(s));markBlade(s,{x:2,z:64});
    s.seconds+=50;applySteel(first.weapon,s);assert.equal(first.weapon.userData.stains.y,0);
    s.swim=true;washSteel(s,3);assert.ok(!readSteel(s));
    s.flags.sword=false;assert.ok(!readSteel(s));
    saved.seconds+=325;washSteel(saved,.01);assert.ok(!readSteel(saved));
    first.dispose();
  }
});
test('wrist socket, string and reticle alignment for left and right hands',()=>{
  const s=fresh(),p=new T.Vector3(),v=new T.Vector3();
  for(const body of [0,1]){
    const a=armsRig({...h,body});
    s.hero={...h,body};assert.ok(eyeHeight(s)>1.55&&eyeHeight(s)<1.76);
    for(const mode of ['blade','bow','spark','frost','chain']){
      for(const charge of [0,.28,.59,1]){
        a.pose({...s,mode,charge,aiming:charge>0},1,0,0);
        a.root.updateMatrixWorld(true);
        assert.equal(a.weapon.visible,mode==='blade');assert.equal(a.bow.visible,mode==='bow');
        if(mode==='bow'&&charge>.15){
          const nock=a.bow.localToWorld(p.fromBufferAttribute(a.string.geometry.attributes.position,1));
          assert.ok(nock.distanceTo(a.hands[0].socket.getWorldPosition(v))<1e-5);
          assert.ok(nock.distanceTo(a.arrow.getWorldPosition(v))<1e-5);
        }
      }
    }
    for(const [side,c] of Object.entries(cycles)){
      let prev;
      for(let j=0;j<=96;j++){
        const strike={...c,t:j*c.duration/96,side,from:1};
        a.pose({...s,mode:'blade',strike},1,0,0);
        a.root.updateMatrixWorld(true);
        const point=a.weapon.localToWorld(v.set(0,.866,0));
        assert.ok(point.length()<1.72&&point.z>-.03);
        if(prev)assert.ok(point.distanceTo(prev)<.186,side+' skips a frame');
        prev=point.clone();
        assert.ok(a.hands[0].socket.getWorldPosition(p).distanceTo(a.weapon.getWorldPosition(v))<1e-6);
      }
    }
    a.dispose();
  }
});
test('impact geometry is bounded, can be hidden and clears between campaigns',()=>{
  const scene=new T.Scene(),v=impact(scene);
  for(let i=0;i<96;i++){
    v.scatter({x:1+i*.012,z:48,hp:0,kind:'beast'},fresh(),15);
    v.update(.014,true,.32);
  }
  assert.equal(scene.children.length,2);
  const [ink,spray]=scene.children;
  assert.ok(spray.count<=244&&ink.geometry.drawRange.count<=48*384);
  assert.ok([...ink.geometry.attributes.position.array].every(Number.isFinite));
  v.update(.5,false,0);assert.ok(!ink.visible&&!spray.visible);
  v.update(.1,true,0);assert.ok(!ink.visible&&!spray.visible);
});
