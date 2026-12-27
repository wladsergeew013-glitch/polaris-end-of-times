// Feed both cameras with the same measured motion. Contact points and the
// projection to a player's field of view remain under gameplay control.
import {binary} from './binary.js';
import {T} from './art.js';
import {fencing} from './fencing-data.js';
import {actionPlayer} from './motions.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const V=T.Vector3,Q=T.Quaternion;
const arcs=[[0,0],[.143,.103],[.28,.247],[.339,.313],[.4484375,.407],[.576,.495],[.691,.602],[.83,.746],[1,1]];
const point=[[0,0],[.146,.116],[.25,.182],[.4134615,.312],[.49,.378],[.68,.527],[.81,.729],[1,1]];
function phaseAt(table,t){
  let j=1;while(j<table.length-1&&t>table[j][0])j++;
  const [a,u]=table[j-1],[b,v]=table[j];
  return u+(v-u)*clamp((t-a)/(b-a));
}

// The offline pass smooths adjacent frames as a chain. A single-frame
// wrist clamp can move the tip backwards as the blade crosses the body.
const curves=new Map();
const tmpDir=new V(),tmpQ=new Q();
export function fence(frame,upper,fore,orientation){
  if(!frame||!frame.weight)return;
  const {phase,id,weight}=frame;
  const code=fencing[id];
  if(!code)return;
  let d=curves.get(id);
  if(!d){
    d=Float32Array.from(new Int16Array(binary(code).buffer),v=>v/32760);
    curves.set(id,d);
  }
  const f=clamp(phase)*(d.length/10-1),k=Math.min(Math.floor(f),d.length/10-2),t=f-k;
  const j=k*10;
  tmpDir.fromArray(d,j).lerp(tmpV.fromArray(d,j+10),t);
  upper.lerp(tmpDir,weight).normalize();
  tmpDir.fromArray(d,j+3).lerp(tmpV.fromArray(d,j+13),t);
  fore.lerp(tmpDir,weight).normalize();
  tmpQ.fromArray(d,j+6).normalize().slerp(endQ.fromArray(d,j+16).normalize(),t);
  orientation.slerp(tmpQ,weight);
}
const tmpV=new V(),endQ=new Q();
export function choreography(first=false){
  const at=actionPlayer(),arm=new V(),blade=new V(),knuckle=new V(),bodyTurn=new T.Euler();
  const origin=new V(),track=new V(),edge=new V(),palm=new V(),mat=new T.Matrix4(),q=new Q();
  const result={weight:0,turn:0,lean:0,curve:{},arm,track,blade,knuckle,offArm:new V()};
  function sample(side,phase,guard){
    const thrust=side==='front',mirrored=side==='left';
    const k=side?ease(phase/.176)*ease((1-phase)/.204):guard;
    result.weight=k;
    result.curve.phase=phase;
    result.curve.id=(first?'eye-':'body-')+side;
    result.curve.weight=side?ease(phase/.102)*ease((1-phase)/.119):0;
    if(!k)return result;
    const frame=side?at(thrust?'Melee_1H_Attack_Stab':'Melee_1H_Attack_Slice_Diagonal',phaseAt(thrust?point:arcs,phase)):
      at('Sword_Block',.015+.328*guard);
    const a=frame.right;
    arm.copy(a.upper);result.offArm.copy(frame.left.upper);
    blade.set(0,0,1).applyQuaternion(a.palm);
    knuckle.set(0,-1,0).applyQuaternion(a.palm);
    track.copy(a.upper).multiplyScalar(.311).addScaledVector(a.fore,.25054);
    bodyTurn.setFromQuaternion(frame.spine,'YXZ');
    result.turn=bodyTurn.y;result.lean=bodyTurn.x;
    if(mirrored){
      arm.x*=-1;blade.x*=-1;knuckle.x*=-1;track.x*=-1;result.turn*=-1;
    }
    return result;
  }
  function orient(dst,k){
    if(k<=0)return dst;
    edge.set(0,0,1).applyQuaternion(dst).lerp(blade,k).normalize();
    palm.set(0,-1,0).applyQuaternion(dst).lerp(knuckle,k).normalize().negate();
    origin.crossVectors(palm,edge).normalize();
    palm.crossVectors(edge,origin).normalize();
    mat.makeBasis(origin,palm,edge);
    return dst.setFromRotationMatrix(mat);
  }
  function archery(c){
    const frame=c.release?at('Ranged_Bow_Release',clamp(c.since/.505)):
      at('Ranged_Bow_Draw',.23+.176*c.lift+.28*c.draw);
    return frame;
  }
  return {sample,orient,archery};
}
