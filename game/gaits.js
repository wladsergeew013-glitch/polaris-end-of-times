// Motion clips give rhythm, swing and weight transfer. While a sole bears
// weight, travel along the path determines the exact position of the ankle.
import {T,tau} from './art.js';
import {actionPlayer} from './motions.js';
import {stepSpan} from './footwork.js';

const {Vector3:V,Quaternion:Q,Matrix4:M,Euler:E}=T;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;
const frac=p=>p-Math.floor(p);
const pt=()=>({x:0,z:0,lift:0,turn:0,angle:0,bank:0,limit:0});
const knee=.434,shin=.379,hip=.945;
const dir=new V(),upper=new V(),y=new V(),z=new V(),x=new V(),pole=new V();
const matrix=new M(),rot=new Q(),orientation=new Q(),ang=new E();
function basis(dst,aim,bend){
  y.copy(aim).normalize().negate();
  z.copy(bend).addScaledVector(y,-bend.dot(y)).normalize();
  if(z.lengthSq()<.5)z.set(0,0,1).addScaledVector(y,-y.z).normalize();
  x.crossVectors(y,z).normalize();
  dst.setFromRotationMatrix(matrix.makeBasis(x,y,z));
}
export function armFromClip(rig,i,ref,amount=1,relaxed=false){
  const bone=rig.arms[i],hand=rig.hands[i],sign=i?1:-1;
  upper.copy(ref.upper);
  dir.copy(ref.fore);
  if(relaxed){
    upper.x=upper.x*.49+sign*(.068+(rig.armEase||0));upper.normalize();
    dir.x=dir.x*.66+.06*sign;dir.normalize();
  }
  const flex=Math.acos(T.MathUtils.clamp(dir.dot(upper),-1,1));
  pole.set(-sign*.32,.1,1).lerp(dir,ease((flex-.036)/.353));
  basis(rot,upper,pole);
  rot.premultiply(orientation.copy(rig.torso.quaternion).invert());
  bone.quaternion.slerp(rot,amount);
  bone.joint.rotation.x=mix(bone.joint.rotation.x,.223-flex,amount);
  // Retarget the closed palm separately. Correct excessive flexion in
  // clips recorded on broad chibi shoulders without altering finger curl.
  rot.copy(rig.torso.quaternion).multiply(bone.quaternion).multiply(bone.joint.quaternion);
  orientation.copy(rot).invert().multiply(ref.palm);
  if(orientation.w<0)orientation.set(-orientation.x,-orientation.y,-orientation.z,-orientation.w);
  hand.hand.quaternion.slerp(orientation,amount*Math.min(relaxed?.55:.81,.79/Math.max(.01,2*Math.acos(Math.min(1,orientation.w)))));
}
function legTo(leg,p,rootY){
  const {x:dx,z:dz,turn,angle}=p;
  dir.set(dx,p.lift-hip-rootY,dz);
  const length=Math.min(knee+shin-.001,Math.max(.31,dir.length()));
  dir.normalize();
  const along=(length*length+knee*knee-shin*shin)/(2*length);
  pole.set(Math.sin(turn),0,Math.cos(turn));
  pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  upper.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(.00001,knee*knee-along*along))).normalize();
  basis(leg.quaternion,upper,pole);
  leg.joint.rotation.x=Math.acos(T.MathUtils.clamp((length*length-knee*knee-shin*shin)/(2*knee*shin),-1,1));
  orientation.setFromEuler(ang.set(angle,turn,p.bank,'YXZ'));
  leg.ankle.quaternion.copy(leg.quaternion).multiply(leg.joint.quaternion).invert().multiply(orientation);
}
const footBones=['upper','fore','thigh','shin','foot'];
function blendPose(a,b,k){
  if(k<=0)return;
  a.spine.slerp(b.spine,k);a.pelvis.slerp(b.pelvis,k);a.neck.lerp(b.neck,k).normalize();
  a.stance=mix(a.stance,b.stance,k);
  for(const name of ['right','left']){
    const dst=a[name],src=b[name];
    for(const slot of footBones)dst[slot].lerp(src[slot],k).normalize();
    dst.palm.slerp(src.palm,k);
  }
}
function legsAtRest(feet,dead){
  for(let i=0;i<2;i++){
    const p=feet[i],sign=i?1:-1;
    p.x=sign*(dead?.066:.032);
    p.z=sign*(dead?.162:.03);
    p.angle=0;p.bank=0;p.turn=sign*.12;
    p.lift=.139;
  }
}
export function gaitLayer(rig){
  const {legs,body,torso,head,dead}=rig;
  const read=actionPlayer(),next=actionPlayer(),third=actionPlayer();
  const feet=[pt(),pt()];
  let lastDistance=null,beat=0;
  function ground(t,run,s){
    const g=s.gait,pace=g?.pace??s.pace??run*(dead?2.54:6.5);
    const runWeight=g?.weight??ease(run/.26);
    const forward=g?.forward??1,lateral=g?.side??0;
    const back=Math.max(0,-forward);
    const jog=dead?0:ease((pace-1.94)/1.71);
    const sprint=dead?0:ease((pace-4.1)/2.45);
    const span=stepSpan(pace,lateral,back,dead);
    if(g)beat=g.phase;
    else if(s.phase!=null)beat=frac(s.phase);
    else if(s.odometer!=null){
      const distance=s.odometer-(lastDistance??0);
      beat=frac(beat+distance/(span*body.scale.y));lastDistance=s.odometer;
    }else beat=frac(t*pace/span);
    const phase=frac(beat-(dead?.104:0));
    const clip=read(dead?'Zombie_Walk_Fwd_Loop':'Walk_Loop',phase);
    if(jog>0)blendPose(clip,next('Jog_Fwd_Loop',phase),jog);
    if(sprint>0)blendPose(clip,third('Sprint_Loop',phase),sprint);
    if(back>.01)blendPose(clip,next('Walking_Backwards',frac(phase+.24)),back*.88);
    if(Math.abs(lateral)>.01){
      const frame=third(lateral>0?'Running_Strafe_Left':'Running_Strafe_Right',phase);
      blendPose(clip,frame,Math.abs(lateral)*.9);
    }
    const width=Math.abs(lateral);
    const contact=dead?.525:(.497-.173*jog-.081*sprint)*(1-.19*width);
    const length=span*contact;
    const h=runWeight;
    const period=phase*tau;
    const shift=(dead?.037:.023)*Math.cos(period+.32)*h;
    let pelvis=mix(dead?-.049:-.006,-.041-.039*jog-.024*sprint-(dead?.05:0),h);
    pelvis+=h*(.019-.058*jog-.018*sprint)*Math.cos(period*2-2.67+.94*jog);
    legsAtRest(feet,dead);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,leg=i?clip.left:clip.right,p=feet[i];
      const v=frac(phase+.5*i+.512),swing=clamp((v-contact)/(1-contact));
      // Leave the ground at the velocity of the trailing foot. Approach
      // the heel plant at the same speed to avoid a hitch at the seam.
      const rise=Math.sin(Math.PI*swing);
      const rest=.434*leg.thigh.z+.379*leg.shin.z;
      const drag=-Math.sin(tau*swing)*(.053+.074*jog+.026*sprint);
      const arc=length*(ease(swing)-.5)+drag;
      let distance=v<contact?length*.5-v*span:mix(arc,rest*forward,.44*rise*rise);
      if(dead)distance*=1+sign*.065;
      const tap=ease((v-contact+.131)/.131)*(1-ease(swing/.21));
      const catchHeel=1-ease(Math.min(v,1-v)/.105);
      const roll=Math.atan2(-leg.foot.y,leg.foot.z)-.64;
      const toe=(.38+.187*jog)*tap-.18*catchHeel;
      const pitch=toe*(1-.59*width)+T.MathUtils.clamp(roll,-.22,1.128)*rise*(1-.66*width-.38*back);
      const arcLift=(.813+.434*leg.thigh.y+.379*leg.shin.y)*(1-.68*width);
      const swingLift=rise**1.42*(.025+jog*.08+sprint*.052+.53*arcLift)*(dead&&i?.58:1);
      const footY=.139*Math.cos(pitch*h)+Math.sin(pitch*h)*(pitch>0?.1984:-.0964);
      const swingSign=sign*lateral;
      let dx=distance*lateral;
      const cant=sign*.063+.36*lateral;
      // The passing foot moves around the other ankle on a sidestep.
      dx+=sign*(.019+.114*width)+.031*leg.shin.x*rise+.026*lateral*rise;
      // Leave planted ankles in place. Limit only the crossing portion
      // of the airborne stride, when the other foot has to pass.
      dx+=sign*Math.max(0,-.038-dx*sign)*ease(rise*4.1);
      const dz=distance*forward+.116*width*swingSign+.035*rise*width;
      p.x=mix(p.x,dx-shift,h);p.z=mix(p.z,dz,h);
      p.turn=mix(p.turn,cant,h);p.angle=mix(p.angle,pitch,h);
      p.lift=footY+swingLift*h;
      const length2=(knee+shin-.002)**2-p.x*p.x-p.z*p.z;
      p.limit=p.lift-hip+Math.sqrt(Math.max(0,length2));
      pelvis=Math.min(pelvis,p.limit);
    }
    body.position.set(shift*body.scale.x,pelvis*body.scale.y,0);
    for(let i=0;i<2;i++)legTo(legs[i],feet[i],pelvis);
    const idle=next(dead?'Zombie_Idle_Loop':'Idle_Loop',frac(t/(dead?2.97:4.7)));
    blendPose(clip,idle,1-h);
    const spine=ang.setFromQuaternion(clip.spine,'YXZ');
    const lean=dead?.151+.42*spine.x:.053*h+.123*jog*h+.265*spine.x;
    const twist=spine.y*(dead?.58:.57)+.025*Math.sin(t*1.35)*(1-h);
    const sway=.49*spine.z-.031*lateral*h;
    torso.rotation.set(lean,twist,sway,'YXZ');
    pole.set(0,.965,0).applyQuaternion(torso.quaternion);
    torso.position.set(-pole.x,.965-pole.y+.005*Math.sin(t*2.7),-pole.z);
    head.rotation.set((dead?.184:.017*Math.cos(t*2))-.64*lean,
      .063*Math.sin(t*1.47)-.69*twist,dead?-.164:-.6*sway);
    return {clip,stride:h*Math.sin(period),phase:period,weight:h};
  }
  function plant(advance,low,weight,run,lead){
    const blend=weight*(1-ease(run/.39));
    let pelvis=body.position.y/body.scale.y-low;
    body.position.z=advance;
    for(let i=0;i<2;i++){
      const p=feet[i],side=i?1:-1,first=side*lead>0;
      const shift=first?.154-.24*advance:-.157-.84*advance;
      p.x=mix(p.x,side*(.061+.19*low),blend);
      p.z=mix(p.z,shift,blend);
      p.turn=mix(p.turn,side*(first?.088:.41),blend);
      p.angle=mix(p.angle,first?0:.393*ease(advance/.236),blend);
      const rise=.139*Math.cos(p.angle)+(p.angle>0?.1984:-.0964)*Math.sin(p.angle);
      p.lift=Math.max(rise,mix(p.lift,rise,blend));
      const length2=(knee+shin-.002)**2-p.x*p.x-p.z*p.z;
      pelvis=Math.min(pelvis,p.lift-hip+Math.sqrt(Math.max(0,length2)));
    }
    body.position.y=pelvis*body.scale.y;
    for(let i=0;i<2;i++)legTo(legs[i],feet[i],pelvis);
  }
  // Match a boot to actual terrain triangles after all attack-specific
  // shifts. Keep the heel-to-toe roll of the motion and its airborne gap.
  // Compute in skeleton units. The dwarf's different horizontal scale
  // matters on a side slope as much as the shorter legs.
  const ankle=new V(),offset=new V();
  function conform(surface){
    const origin=rig.root.position,yaw=rig.root.rotation.y,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const {x:sx,y:sy,z:sz}=body.scale;
    let room=Infinity,mean=0;
    for(let i=0;i<2;i++){
      const p=feet[i],a=Math.sin(p.turn),c=Math.cos(p.turn);
      ankle.set(body.position.x+(legs[i].position.x+p.x)*sx,0,body.position.z+p.z*sz);
      const sample=(x,z)=>{
        const X=ankle.x+sx*x,Z=ankle.z+sz*z;
        const dy=surface(origin.x+cs*X+sn*Z,origin.z-sn*X+cs*Z)-origin.y;
        return T.MathUtils.clamp(dy/sy,-.397,.382);
      };
      const grade=(sample(a*.166,c*.166)-sample(-a*.135,-c*.135))/.301;
      const bank=(sample(c*.12,-a*.12)-sample(-c*.12,a*.12))/.24;
      const heel=p.angle<0?-.0964:.1984;
      const gap=Math.max(0,p.lift-.139*Math.cos(p.angle)-heel*Math.sin(p.angle));
      const grounded=1-.81*ease((gap-.048)/.177);
      const pitch=T.MathUtils.clamp(-Math.atan(grade),-.706,.706);
      p.angle+=grounded*pitch;
      p.bank=T.MathUtils.clamp(Math.atan(bank*Math.cos(pitch)),-.706,.706)*grounded;
      orientation.setFromEuler(ang.set(p.angle,p.turn,p.bank,'YXZ'));
      let contact=-Infinity;
      for(let j=0;j<6;j++){
        offset.set(j%2?.052:-.052,-.139,j<2?-.0964:j<4?.051:.1984).applyQuaternion(orientation);
        contact=Math.max(contact,sample(offset.x,offset.z)-offset.y);
      }
      mean+=(contact+gap-p.lift)*.5;
      p.lift=contact+gap;
      room=Math.min(room,p.lift-hip+Math.sqrt(Math.max(0,(knee+shin-.002)**2-p.x*p.x-p.z*p.z)));
    }
    const pelvis=Math.min(body.position.y/sy+mean,room);
    body.position.y=pelvis*sy;
    for(let i=0;i<2;i++)legTo(legs[i],feet[i],pelvis);
  }
  function arms(clip,h){
    for(let i=0;i<2;i++){
      const sign=i?1:-1,b=rig.arms[i],hand=rig.hands[i];
      const ref=i?clip.left:clip.right;
      b.rotation.set(.071,0,(.104+(rig.armEase||0))*sign,'YXZ');b.joint.rotation.x=-.18;
      hand.hand.quaternion.identity();
      armFromClip(rig,i,ref,dead?.8:.115+.822*h,true);
      if(dead)hand.pose('loose','reach',.62);
      else hand.pose('loose','guard',.06+.52*h);
    }
  }
  function swim(t,run){
    const v=ease(run/.32),a=read('Swim_Fwd_Loop',frac(t/1.53)),idle=next('Swim_Idle_Loop',frac(t/3.15));
    blendPose(a,idle,1-v);
    const angle=ang.setFromQuaternion(a.spine,'YXZ');
    const lift=.021*Math.cos(t*4.18);
    // Keep head and arms close to the moving surface in both phases.
    const lean=angle.x*.68;
    torso.rotation.set(lean,.23*angle.y,.38*angle.z,'YXZ');
    pole.set(0,hip,0).applyQuaternion(torso.quaternion);
    torso.position.set(-pole.x,hip-pole.y,-pole.z);
    body.position.set(0,-.024+lift+.39*v,-.702*v);
    head.rotation.set(-lean*.93,.12*Math.sin(t*4),-.04);
    for(let i=0;i<2;i++){
      const ref=i?a.left:a.right,leg=legs[i];
      armFromClip(rig,i,ref);
      rig.hands[i].pose('paddle','spell',.24);
      leg.rotation.set(Math.atan2(-ref.thigh.z,-ref.thigh.y),0,Math.asin(ref.thigh.x));
      leg.joint.rotation.x=Math.acos(T.MathUtils.clamp(ref.shin.dot(ref.thigh),-1,1));
      leg.ankle.rotation.set(.23,0,0);
    }
  }
  return {ground,plant,conform,arms,swim};
}
