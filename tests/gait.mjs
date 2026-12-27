import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../game/art.js';
import {stride,stepSpan} from '../game/footwork.js';
import {person} from '../game/figures.js';
import {armsRig} from '../game/first-person.js';
import {selectMode} from '../game/world.js';

const hero={name:'Рен',face:2,skin:0,body:0,hair:0,style:1,cloth:1,armed:true};
const point=new T.Vector3(),probe=new T.Vector3();
const at=object=>object.getWorldPosition(new T.Vector3());
const near=(x,y,e=.0001)=>assert.ok(Math.abs(x-y)<e,JSON.stringify({x,y,e}));

test('traversed distance drives stride in the local frame at any frame rate',()=>{
  for(const body of [0,1])for(const fps of [20,30,60,165]){
    for (const [dx,dz,side,forward] of [[0,-1,0,1],[-1,0,1,0],[1,0,-1,0],[0,1,0,-1]]){
      const yaw=1.27,c=Math.cos(yaw),a=Math.sin(yaw);
      const s={yaw,hero:{...hero,body}};
      for(let t=0;t<fps;t++)stride(s,(dx*c-dz*a)*3.85/fps,(dx*a+dz*c)*3.85/fps,1/fps);
      const g=s.gait,full=stepSpan(3.85,side,Math.max(-forward,0))*(body?.934:1);
      near(g.side,side);near(g.forward,forward);near(g.pace,3.85);
      near(g.phase,(3.85/full)%1);
      const was=g.phase;
      for(let t=0;t<fps;t++)stride(s,0,0,1/fps);
      near(g.phase,was);near(g.weight,0);
    }
  }
});

test('each heel plants without sliding in both axes, soles clear the floor, cycle wraps',()=>{
  for(const body of [0,1]){
    const rig=person(null,{...hero,body});
    const options=[[1.45,0,1],[3.85,0,1],[6.6,0,1],[3.85,1,0],[3.85,-1,0],[3.85,0,-1],
      [3.85,.6,.8],[3.85,0,1,'bow'],[6.6,0,1,'blade']];
    for(const [pace,side,forward,mode] of options){
      const span=stepSpan(pace,side,Math.max(-forward,0))*rig.body.scale.y;
      const feet=rig.legs.map(()=>({}));
      for(let n=0;n<=120;n++){
        const phase=n/120,gait={phase,pace,side,forward,weight:1};
        rig.animate(1+phase,pace/6.5,0,{mode,gait,sheathed:!mode,ready:1,aiming:mode==='bow',charge:1});
        rig.root.updateMatrixWorld(true);
        for(const [i,leg] of rig.legs.entries()){
          const foot=leg.ankle,s=feet[i],p=at(foot);
          const height=Math.min(...[-.0964,.1984].map(z=>probe.set(0,-.139,z).applyMatrix4(foot.matrixWorld).y));
          assert.ok(height>-.001 && height<.45,'sole height '+height);
          if(n===0)s.start=p;
          if(n===120)near(s.start.distanceTo(p),0);
          if(s.last)assert.ok(s.last.distanceTo(p)<.071,'ankle jumped');
          s.last=p;
          const local=(phase+i*.5+.512)%1;
          if(local>.036&&local<.178){
            const planted=point.set(p.x+phase*span*side,0,p.z+phase*span*forward);
            near(height,0,.001);
            if(!s.station)s.station=planted.clone();
            near(s.station.distanceTo(planted),0,.001);
          }
        }
      }
      assert.ok(feet.every(f=>!!f.station));
    }
  }
});

test('first-person swaps dip before the new grip, aiming bypasses the transition, no sword while swimming',()=>{
  for(const body of [0,1]){
    const actor=armsRig({...hero,body});
    const s={mode:'blade',flags:{bow:true,spark:true},hero,seconds:1};
    selectMode(s,'bow',()=>{});
    actor.pose(s,1,0,0);assert.ok(actor.weapon.visible&&!actor.bow.visible);
    s.aiming=true;actor.pose(s,1,0,0);assert.ok(actor.bow.visible&&!actor.weapon.visible);
    s.aiming=false;
    s.seconds+=.5;
    actor.pose(s,1,0,0);assert.ok(actor.bow.visible);
    selectMode(s,'spark',()=>{});
    s.seconds+=.52;
    actor.pose(s,1,0,0);assert.ok(actor.spell.visible&&!actor.bow.visible);
    s.swim=true;s.mode='blade';
    const last=[];
    for(let n=0;n<=180;n++){
      actor.pose(s,n/60,.38,0);
      assert.ok(!actor.weapon.visible&&!actor.bow.visible&&!actor.spell.visible);
      actor.root.updateMatrixWorld(true);
      for(const [i,h] of actor.hands.entries()){
        const p=at(h.hand);assert.ok(p.z>.07&&p.length()<.87);
        if(n)assert.ok(p.distanceTo(last[i])<.055,'swim discontinuity');
        last[i]=p;
      }
    }
    actor.dispose();
  }
});

test('stunts support the wrist and keep the tip and recurve limbs above the floor',()=>{
  for(const body of [0,1]){
    const rig=person(null,{...hero,body});
    const q=new T.Quaternion();
    for(const mode of ['blade','bow','empty'])for(const kind of ['step','roll','jump']){
      const last=[null,null];
      for(let j=0;j<=200;j++){
        const motion={kind,t:j/200,duration:1,forward:kind==='step'?0:1,side:kind==='step'?1:0,span:3.85};
        rig.animate(0,0,0,{mode,sheathed:mode==='empty',seconds:10,motion,ready:1});
        rig.root.updateMatrixWorld(true);
        for(const [i,palm] of rig.hands.entries()){
          const p=at(palm.hand);
          const fore=p.clone().sub(at(palm.hand.parent)).normalize();
          const dir=probe.copy(palm.distal).applyQuaternion(palm.hand.getWorldQuaternion(q));
          assert.ok(fore.angleTo(dir)<.844,'injurious wrist angle');
          if(last[i]){
            assert.ok(last[i].q.angleTo(q)<.315,'wrist snapped');
            assert.ok(last[i].p.distanceTo(p)<.071,'teleporting hand');
          }
          last[i]={p,q:q.clone()};
        }
        if(mode==='blade')assert.ok(rig.weapon.localToWorld(point.set(0,.866,0)).y>.04);
        if(mode==='bow')for(const side of [-.7,.7])assert.ok(rig.bow.localToWorld(point.set(0,side,-.17)).y>.04);
      }
    }
  }
});

test('planted boots conform to the sloping terrain under toe and heel, even on a dwarf',()=>{
  const slopes=[[0,0],[.277,.081],[-.155,.157],[.389,-.361]];
  for(const [kind,body] of [['human',0],['human',1],['dwarf',1],['orc',0],['dead',0]]){
    const rig=person(null,{...hero,body},kind);
    for(const [dx,dz] of slopes)for(const yaw of [-1.4,.51,2.447]){
      const surface=(x,z)=>7.1+x*dx+z*dz;
      rig.root.position.set(-5,surface(-5,7),7);rig.root.rotation.y=yaw;
      for(const pace of [0,1.52,3.78]){
        for(let i=0;i<36;i++){
          const phase=i/36,weight=pace?1:0;
          rig.animate(1+phase,pace/6,0,{sheathed:true,gait:{phase,pace,side:0,forward:1,weight}});
          rig.conform(surface);rig.root.updateMatrixWorld(true);
          for(const [j,l] of rig.legs.entries()){
            const gaps=[];
            for(const x of [-.052,.052])for(const z of [-.0964,.051,.1984]){
              const q=probe.set(x,-.139,z).applyMatrix4(l.ankle.matrixWorld);
              gaps.push(q.y-surface(q.x,q.z));
            }
            const local=(phase+.5*j+.512-(kind==='dead'?.104:0))%1;
            const bottom=Math.min(...gaps);
            assert.ok(bottom>-.0056,JSON.stringify({kind,pace,phase,j,yaw,dx,dz,bottom}));
            if(!pace||(local>.034&&local<.178))near(bottom,0,.0056);
            if(!pace)near(Math.max(...gaps),0,.0056);
          }
        }
      }
    }
  }
});
