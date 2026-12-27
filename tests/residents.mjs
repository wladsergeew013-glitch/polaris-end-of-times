import test from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../game/art.js';
import {person} from '../game/figures.js';
import {residentMotion} from '../game/crafts.js';
import {trade,stations,smiths,sawTable,lift,beat,isWorking} from '../game/routines.js';

function resident(id){
  const dwarf=!!stations[id];
  const model=person(new T.Scene(),{peasant:id!=='elen',hair:0,body:0,skin:0,cloth:1,face:0,style:1},dwarf?'dwarf':id==='elen'?'elf':'human');
  const animate=residentMotion(id,model);
  const [x,z]=stations[id]??[0,0],actor={x,z,activity:trade[id],moving:0};
  const frame=(time,dt=1/30,party=false,state={})=>{
    animate(time,dt,actor,party,state);
    model.root.updateMatrixWorld(true);
  };
  const hand=i=>model.hands[i].socket.getWorldPosition(new T.Vector3());
  const prop=animate.prop;
  if(prop)assert.equal(prop.parent,model.hands[0].socket);
  return {actor,frame,hand,prop,model};
}
test('villagers do not pump both arms while teaching, carrying or standing watch',()=>{
  for(const id of ['rada','folk1','herder','folk3','sever','elen','alva','veya','lina','bren','torr','farmer','guard']){
    const {frame,hand}=resident(id);
    frame(0,1);
    const low=[Infinity,Infinity],high=[-Infinity,-Infinity];
    for(let i=0;i<360;i++){
      frame(i/30);
      for(const arm of [0,1]){
        const y=hand(arm).y;
        low[arm]=Math.min(y,low[arm]);high[arm]=Math.max(y,high[arm]);
      }
    }
    assert.ok(Math.min(high[0]-low[0],high[1]-low[1])<.09,id+' needs a steady support hand');
    if(id==='elen')assert.ok(high[0]-low[0]>.12,'the mentor still gestures');
  }
});
test('a carried basket stays upright and villagers stop work when interrupted',()=>{
  const {actor,frame,prop}=resident('rada');
  for(let i=0;i<90;i++){
    frame(i/30);
    if(i>14){
      assert.ok(prop.visible);
      const up=new T.Vector3(0,1,0).applyQuaternion(prop.getWorldQuaternion(new T.Quaternion()));
      assert.ok(up.y>.999);
    }
  }
  actor.activity='Прислушивается';frame(3,.05);assert.ok(prop.visible,'blend out before removing the prop');
  frame(3.35,.3);assert.ok(!prop.visible);
  for(const state of [{swim:true},{strike:{t:.2,side:'left',duration:.6}},{ferry:{hauling:true,rope:.2}}]){
    actor.activity=trade.rada;frame(4,1);assert.ok(prop.visible);
    frame(4.05,.05,false,state);assert.ok(!prop.visible);
  }
  frame(6,1,true);assert.ok(!prop.visible);
  actor.activity='Ищет укрытие';assert.ok(!isWorking('rada',actor));
  actor.activity=trade.rada;actor.moving=1.5;assert.ok(!isWorking('rada',actor));
});
test('blacksmiths make two audible contacts with the anvil, rest, and leave the tool behind',()=>{
  for(const [id,[x,z]] of Object.entries(smiths)){
    const {actor,frame,prop}=resident(id);
    let last=beat(id,0),hits=0,rest=0;
    for(let i=1;i<=580;i++){
      const t=i/100,v=beat(id,t);
      frame(t,i===1?1:.01);
      if(v>last){
        const face=prop.localToWorld(new T.Vector3(0,.298,.13));
        assert.ok(Math.abs(face.y-.652)<.027&&Math.abs(face.x+.31)<.09&&Math.abs(face.z-.86)<.067,id+' missed the workpiece');
        hits++;
      }
      if(lift(id,t)<.01)rest++;
      last=v;
    }
    assert.equal(hits,2);assert.ok(rest>300);
    actor.x=x+1;actor.z=z;frame(7,1);assert.ok(!prop.visible);
  }
});
test('the saw runs through the kerf, with the other hand clear and holding the peg',()=>{
  const {actor,frame,prop,hand}=resident('worker'),{line,slot,top}=sawTable;
  const peg=new T.Vector3(.198,top+.062,.485);
  let minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<350;i++){
    frame(i/30,i?1/30:1);
    const a=prop.localToWorld(new T.Vector3(0,-.114,.134)),b=prop.localToWorld(new T.Vector3(0,-.098,.646));
    assert.ok(a.z<line-.077&&b.z>line+.077);
    minZ=Math.min(minZ,a.z);maxZ=Math.max(maxZ,a.z);
    const cut=a.lerp(b,(line-a.z)/(b.z-a.z));
    assert.ok(Math.abs(cut.x-slot)<.0025&&Math.abs(cut.y-top+.028)<.009);
    assert.ok(peg.distanceTo(hand(1))<.003);
  }
  assert.ok(maxZ-minZ>.21);
  actor.z-=1;frame(16,1);assert.ok(!prop.visible);
});
test('equal-length names no longer put neighbours on the same breathing and gaze cycle',()=>{
  const left=resident('lina'),right=resident('rada');
  left.actor.activity=right.actor.activity='Отдыхает';
  left.frame(4,1);right.frame(4,1);
  assert.notEqual(left.model.head.rotation.y,right.model.head.rotation.y);
  const y=left.hand(0).y;
  left.frame(4,0);assert.equal(left.hand(0).y,y);
});
