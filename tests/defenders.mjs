import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../game/art.js';
import {adversary,resident} from '../game/casting.js';
import {residentMotion} from '../game/crafts.js';
import {people,createGame} from '../game/world.js';
import {prepare,proceed,assistPose,throwTime} from '../game/assist.js';
import {trade,stations} from '../game/routines.js';

const h={name:'Рен',face:2,skin:0,body:0,hair:0,style:1,cloth:1};
const temp=new T.Vector3(),v=new T.Vector3();
const point=node=>node.getWorldPosition(new T.Vector3());
const near=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<e,a+' differs from '+b);

test('bail, tools and book contact articulated hand sockets on all work cycles',()=>{
  for(const id of Object.keys(trade)){
    const rig=resident(null,id,people[id]),act=residentMotion(id,rig);
    const [x,z]=stations[id]??[0,0],actor={x,z,activity:trade[id],moving:0};
    for(let i=0;i<99;i++){
      act(i*.103,1,actor,false,{});
      rig.root.updateMatrixWorld(true);
      if(!act.prop)continue;
      assert.ok(act.prop.visible);
      const hand=rig.hands[0].socket;
      near(point(hand).distanceTo(point(act.prop)),0);
      if(['sen','sava','dora'].includes(id)){
        const other=act.prop.localToWorld(temp.set(.324,0,0));
        near(other.distanceTo(point(rig.hands[1].socket)),0,.012);
      }
      for(const palm of rig.hands){
        const fore=point(palm.hand).sub(point(palm.hand.parent)).normalize();
        v.copy(palm.distal).transformDirection(palm.hand.matrixWorld);
        assert.ok(fore.angleTo(v)<.879,id+' turned a wrist back');
      }
    }
    act(11,1,actor,true,{swim:true});
    assert.ok(!act.prop?.visible);
  }
});

test('release, travel, interrupted target and one-time impact survive serialisation',()=>{
  for(const id of ['veya','elen','lina'])for(const misses of [true,false]){
    let s=createGame(h,'fedcba981230abcd');
    const foe=s.foes[0];
    Object.assign(foe,{x:10,z:54});
    const p={x:10,z:id==='veya'?55:60};
    const log=[],contacts=[];
    prepare(s,id,p,foe,id==='veya'?2:9,8);
    assert.ok(p.action);
    let member=JSON.parse(JSON.stringify(p));
    for(let i=1;i<=130;i++){
      s.seconds=i*.01;
      if(misses&&i===(id==='veya'?22:id==='elen'?33:53))foe.x+=3;
      proceed(s,id,member,(key)=>log.push([key,s.seconds]),()=>contacts.push(s.seconds));
      if(i===56){
        member=JSON.parse(JSON.stringify(member));
        s=JSON.parse(JSON.stringify(s));
      }
    }
    assert.equal(member.action,undefined);assert.equal(contacts.length,misses?0:1);
    if(id==='lina'){
      assert.equal(log.length,1);assert.equal(log[0][0],'dart');
      near(log[0][1],throwTime,.01);
      if(!misses)near(contacts[0],throwTime+6/23,.014);
    }
    if(id==='veya'&&!misses)near(contacts[0],.287,.01);
  }
});

test('the dart leaves the hand at release, hit reactions settle and fallen weapons stay on the ground',()=>{
  const rig=resident(null,'lina',people.lina),act=residentMotion('lina',rig);
  const p={moving:0,action:{mode:'throw',at:0,done:true}};
  for(let j=0;j<=104;j++){
    act(j*.01,.01,p,true,assistPose(p,j*.01));
    assert.equal(rig.weapon.visible,j*.01<throwTime);
  }
  for(const kind of ['raider','dead','orc']){
    const foe=adversary(null,{kind});
    for(const action of ['falling','emerge']){
      let old;
      for(let i=0;i<=170;i++){
        foe.animate(1,0,0,{mode:'blade',[action]:i/170});foe.root.updateMatrixWorld(true);
        const tip=foe.weapon.localToWorld(new T.Vector3(0,kind==='raider'?.68:kind==='orc'?.714:1.027,0));
        if(old)assert.ok(tip.distanceTo(old)<.161,kind+' dropped weapon flipped');
        old=tip;
        assert.ok(tip.y>=-.008,'weapon fell below terrain');
      }
      const chest=foe.torso.localToWorld(v.set(0,1.31,0));
      assert.ok(chest.y>.065&&chest.y<.348,kind+' chest');
      assert.ok(point(foe.weapon).y<.08);
      const positions=foe.weapon.geometry.attributes.position;
      let min=2;
      for(let j=0;j<positions.count;j++)min=Math.min(min,temp.fromBufferAttribute(positions,j).applyMatrix4(foe.weapon.matrixWorld).y);
      assert.ok(min>-.001&&min<.006,kind+' contact '+min);
      foe.animate(1,0,0,{});foe.root.updateMatrixWorld(true);
      near(point(foe.weapon).distanceTo(point(foe.hands[0].socket)),0);
    }
  }
});
