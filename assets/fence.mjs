// Constrained retarget of the standard animation tracks onto the two arm
// rigs. Solve whole clips, including anticipation and recovery. No optimiser
// or source-model dependencies at game startup. Run node assets/fence.mjs.
import {writeFileSync} from 'node:fs';
import {T} from '../game/art.js';
import {armsRig} from '../game/first-person.js';
import {cycles} from '../game/duel.js';
import {person} from '../game/figures.js';

const V=T.Vector3,Q=T.Quaternion;
const pos=o=>o.getWorldPosition(new V()),rot=o=>o.getWorldQuaternion(new Q());
const armLen=.311,foreLen=Math.hypot(.243,.061);
const armDir=(a,b)=>a.clone().sub(b).normalize();
const hero={skin:0,body:0,cloth:1,hair:0,style:1,face:2,armed:true};
const end=56,keys=['u','f','edge','hand'],tmp=new V(),v=new V(),w=new V(),turn=new Q();
const bank={};
function targets(eye,rig,side,cycle){
  const frames=[],palm=rig.hands[0],root=eye?rig.root:rig.body;
  palm.calibrate=true;
  for(let i=0;i<=end;i++){
    const s={lock:-1,flags:{bow:true},hero,mode:'blade',ready:1,pitch:0,
      strike:{...cycle,t:i/end*cycle.duration,side,from:1}};
    if(eye)rig.pose(s,0,0,0);else rig.animate(0,0,0,s);
    rig.root.updateMatrixWorld(true);
    const shoulder=root.worldToLocal(pos(palm.hand.parent.parent));
    const elbow=root.worldToLocal(pos(palm.hand.parent)),wrist=root.worldToLocal(pos(palm.hand));
    const hold=rot(root).invert().multiply(rot(palm.hand));
    const raw={
      u:armDir(elbow,shoulder),f:armDir(wrist,elbow),edge:new V(0,0,1).applyQuaternion(hold),
      hand:palm.distal.clone().applyQuaternion(hold)
    };
    const f={shoulder,wrist,hold,raw,palm:palm.distal.clone(),bias:palm.socket.position.clone(),
      jab:side==='front',rotation:new V(),cost:Math.exp(-((i/end-cycle.contact/cycle.duration)**2)/.0037)};
    for(const k of keys){f[k]=raw[k].clone();f['d'+k]=new V()}
    frames.push(f);
  }
  return frames;
}
function rotate(a,b,grad,step){
  tmp.crossVectors(a,grad);
  const ang=tmp.length();
  if(ang>1e-8){
    turn.setFromAxisAngle(tmp.divideScalar(ang),-step*ang);
    if(b)b.premultiply(turn);else a.applyQuaternion(turn);
  }
}
function solve(frames,eye){
  const dt=.0034;
  for(let pass=0;pass<1430;pass++){
    for(let i=0;i<=end;i++){
      const a=frames[i],{raw,u,f,edge,hand,du,df,dedge,dhand}=a;
      const b=frames[Math.max(0,i-1)],c=frames[Math.min(end,i+1)];
      const l=frames[Math.max(0,i-2)],r=frames[Math.min(end,i+2)];
      const regular=[.26,.19,2.4+a.cost*1.6,.184];
      for(let j=0;j<4;j++){
        const k=keys[j],g=a['d'+k];
        g.subVectors(a[k],raw[k]).multiplyScalar(regular[j]);
        const stiffness=j===2?12:5.7,damper=j===2?9:4.7;
        g.addScaledVector(a[k],6*stiffness+2*damper)
          .addScaledVector(b[k],-4*stiffness-damper).addScaledVector(c[k],-4*stiffness-damper)
          .addScaledVector(l[k],stiffness).addScaledVector(r[k],stiffness);
      }
      // The wrist may move slightly near the wind-up. Forward reach and
      // alignment along the blade take priority when the hit is registered.
      v.subVectors(a.shoulder,a.wrist).addScaledVector(u,armLen).addScaledVector(f,foreLen);
      if(eye&&a.shoulder.z+armLen*u.z+foreLen*f.z<.204)v.z-=.101;
      du.addScaledVector(v,armLen*(18+11*a.cost));df.addScaledVector(v,foreLen*(18+11*a.cost));
      if(a.cost>.002){
        // Put the moving point onto the same line as the game hit. Both
        // cameras share the target, but only the eye rig is centred at y=0.
        const level=eye?-.007:1.324;
        const tip=v.copy(a.shoulder).addScaledVector(u,armLen).addScaledVector(f,foreLen)
         .add(w.copy(a.bias).applyQuaternion(a.hold)).addScaledVector(edge,.902);
        tip.y-=level;
        tip.z=a.jab?.67*(tip.z-(eye?1.441:1.574)):0;
        const pressure=a.jab?14*Math.sqrt(a.cost):9*a.cost*a.cost;
        du.addScaledVector(tip,armLen*pressure);df.addScaledVector(tip,foreLen*pressure);
        dedge.addScaledVector(tip,.902*pressure);
      }
      v.subVectors(hand,f);
      const bend=v.length(),force=.31+Math.max(0,bend-.525)*23/Math.max(.001,bend);
      dhand.addScaledVector(v,force);df.addScaledVector(v,-force);
      // Avoid a straight, singular elbow.
      v.subVectors(u,f);
      const reserve=Math.min(0,v.length()-.232)*11.3;
      du.addScaledVector(v,reserve);df.addScaledVector(v,-reserve);
      a.rotation.crossVectors(edge,dedge).add(w.crossVectors(hand,dhand));
    }
    for(let i=1;i<end;i++){
      const a=frames[i];
      rotate(a.u,null,a.du,dt);rotate(a.f,null,a.df,dt);
      const ang=a.rotation.length();
      if(ang>1e-8){
        turn.setFromAxisAngle(a.rotation.divideScalar(ang),-dt*ang);
        a.hold.premultiply(turn).normalize();
        a.edge.set(0,0,1).applyQuaternion(a.hold);
        a.hand.copy(a.palm).applyQuaternion(a.hold);
      }
    }
  }
  const bytes=Buffer.alloc(frames.length*20);
  let speed=0,wrist=0,tip,contact,elbow=1;
  frames.forEach((f,i)=>{
    const point=f.shoulder.clone().addScaledVector(f.u,armLen).addScaledVector(f.f,foreLen)
      .add(f.bias.clone().applyQuaternion(f.hold)).addScaledVector(f.edge,.86);
    if(tip)speed=Math.max(speed,point.distanceTo(tip));
    tip=point;
    wrist=Math.max(wrist,f.f.angleTo(f.hand));elbow=Math.min(elbow,f.u.angleTo(f.f));
    if(f.cost>.97)contact=point;
    const values=[...f.u.toArray(),...f.f.toArray(),...f.hold.toArray()];
    if(!values.every(Number.isFinite))throw Error('Non-finite joint');
    values.forEach((u,j)=>bytes.writeInt16LE(Math.round(u*32760),20*i+2*j));
  });
  console.log('peak',speed.toFixed(3),'bend',Math.round(wrist*57.3),'elbow',Math.round(elbow*57.3),
    'tip@contact',contact?.toArray().map(x=>x.toFixed(2)).join(' '));
  return bytes.toString('base64');
}
for(const eye of [true,false]){
  const rig=eye?armsRig(hero):person(null,hero);
  for(const [side,cycle] of Object.entries(cycles)){
    const label=(eye?'eye-':'body-')+side;
    process.stdout.write(label+' ');
    bank[label]=solve(targets(eye,rig,side,cycle),eye);
  }
}
writeFileSync(new URL('../game/fencing-data.js',import.meta.url),
  '// Baked by assets/fence.mjs. See motion-source.mjs.\nexport const fencing='+JSON.stringify(bank,null,1)+';\n');
