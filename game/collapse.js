// A body can be revisited after loading, fast travel or looting. Sample
// from the encounter time alone, including the weapon falling from the fist.
import {T} from './art.js';
import {actionPlayer} from './motions.js';
import {armFromClip} from './gaits.js';
import {settleWrist} from './duel.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;
const V=T.Vector3,Q=T.Quaternion;
export const fallTime=1.27;
export function collapse(rig){
  const {head,torso,arms,hands,legs,body,weapon}=rig,play=actionPlayer();
  const aim=new V(),dir=new V(),pole=new V(),side=new V(),basis=new T.Matrix4(),point=new V();
  const rot=new Q(),offset=new Q(),tilt=new T.Euler();
  const resting=new Q().setFromEuler(new T.Euler(-Math.PI/2,.287,0,'YXZ')).multiply(new Q().setFromAxisAngle(new V(0,1,0),Math.PI/2));
  let floor=0;
  let clearance=.028;
  if(weapon){
    if(!weapon.geometry.boundingBox)weapon.geometry.computeBoundingBox();
    clearance=weapon.geometry.boundingBox.max.x+.002;
  }
  function ground(bone,x,y,z,r){
    point.set(x,y,z);
    for(let b=bone;b&&b!==body;b=b.parent)point.applyQuaternion(b.quaternion).add(b.position);
    floor=Math.min(floor,point.y-r);
  }
  function legPose(leg,ref,k,i){
    dir.copy(ref.thigh).negate();
    pole.set(i?.146:-.34,0,1);
    pole.addScaledVector(dir,-pole.dot(dir));
    aim.copy(ref.shin).addScaledVector(dir,-ref.shin.dot(dir)).negate();
    pole.lerp(aim.normalize(),ease((ref.thigh.angleTo(ref.shin)-.21)/.57)*.82);
    // Transition to the up vector for a supine pose. This prevents a
    // nearly extended knee from snapping through its own straight line.
    pole.y+=ease((ref.thigh.z-.47)/.41)*.94;
    side.crossVectors(dir,pole).normalize();
    pole.crossVectors(side,dir);
    rot.setFromRotationMatrix(basis.makeBasis(side,dir,pole));
    leg.quaternion.slerp(rot,k);
    leg.joint.rotation.x=mix(leg.joint.rotation.x,ref.thigh.angleTo(ref.shin),k);
    rot.setFromEuler(tilt.set(.097,(i?1:-1)*.243,0,'YXZ'));
    leg.ankle.quaternion.slerp(rot,k);
  }
  function letGo(k){
    if(!weapon)return;
    const grip=hands[0].socket;
    // Keep the drop relative to the body, even when the actor is
    // mirrored, scaled or standing on an incline.
    point.set(0,0,0);rot.identity();
    for(let p=grip;p!==body;p=p.parent){
      point.applyQuaternion(p.quaternion).add(p.position);
      rot.premultiply(p.quaternion);
    }
    aim.set(-.552,clearance-body.position.y/body.scale.y,-.186-body.position.z/body.scale.z);
    aim.sub(point).applyQuaternion(rot.invert());
    weapon.position.copy(aim).multiplyScalar(k);
    weapon.position.y+=.087*k*(1-k);
    weapon.quaternion.identity().slerp(rot.multiply(resting),k);
  }
  return (stage,emerge=false)=>{
    const u=clamp(stage);
    const k=ease(u/.208);
    const frame=play('Death01',.045+.645*u);
    const low=ease((u-.414)/.274);
    if(emerge){
      // Keep the feet under the waking body. A prone corpse rising should
      // not repeat the uncontrolled leg motion of an impact in reverse.
      for(const [i,ref] of [frame.right,frame.left].entries()){
        const weight=ease((u-.398)/.207),sign=i?1:-1;
        ref.thigh.lerp(aim.set(sign*.249,i?.186:.476,.863).normalize(),weight).normalize();
        ref.shin.lerp(aim.set(sign*.125,i?-.267:-.869,.785).normalize(),weight).normalize();
      }
    }
    // The animation stores body directions, never the source skeleton's
    // absolute height. Retain the game's own boots, shoulders and neck.
    torso.quaternion.slerp(frame.spine,k);
    aim.set(0,.965,0).applyQuaternion(torso.quaternion);
    torso.position.lerp(point.set(-aim.x,.965-aim.y,-aim.z),k);
    head.rotation.x=mix(head.rotation.x,.121+.38*Math.sin(u*Math.PI)-.068*low,k);
    head.rotation.y=mix(head.rotation.y,-.782*low,k);
    head.rotation.z=mix(head.rotation.z,.108+.14*low,k);
    floor=Infinity;
    for(let i=0;i<2;i++){
      const leg=legs[i],ref=i?frame.left:frame.right;
      legPose(leg,ref,k,i);
      armFromClip(rig,i,ref,k);
      hands[i].hand.quaternion.slerp(offset.identity(),k*.52);
      settleWrist(hands[i]);
      ground(leg.ankle,0,-.139,.195,0);
      ground(leg.ankle,0,-.139,-.096,0);
      ground(leg.ankle,0,0,-.044,.056);
      ground(leg.joint,0,0,0,.088);
      ground(arms[i].joint,0,0,0,.066);
      ground(hands[i].hand,0,-.065,.016,.045);
      ground(torso,(i?1:-1)*.14,1.421,-.024,.103);
    }
    ground(body,0,.95,-.041,.114);
    ground(torso,0,1.241,-.069,.107);
    ground(head,0,.108,-.009,.12);
    body.position.y=mix(body.position.y,-floor*body.scale.y,k);
    body.position.z=mix(body.position.z,(-.62*low-.16*Math.sin(u*Math.PI))*body.scale.z,k);
    if(emerge){
      // A river corpse hauls itself out of the shallows with its free arm.
      hands[1].pose('reach','guard',1-k);
      if(weapon){
        const lift=ease((u-.265)/.323);
        hands[0].pose('sword','loose',lift);
        letGo(lift);
      }
    }else{
      const loose=ease((u-.35)/.241);
      if(weapon){
        hands[0].pose('sword','loose',loose);
        letGo(loose);
      }
      hands[1].pose('loose','reach',.32*k);
    }
  };
}
