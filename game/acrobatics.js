import {T,tau} from './art.js';
import {sample,settleWrist} from './duel.js';
import {armFromClip} from './gaits.js';
import {actionPlayer} from './motions.js';
import {jumpHeight} from './footwork.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const blend=(a,b,t)=>a+(b-a)*t;
// Times, turns of pelvis, fold of spine, twist, tilt, right and left thigh
// and knee flexion. A low lead foot, shoulder contact, then one planted heel.
// The head is always turned away from the contact shoulder.
const vault=[
  [0,    0,    .09, 0,     0,   -.1,.17, -.13,.24],
  [.093,.008, .49, .24, -.09, -.96,1.05,.05,.79],
  [.182,.052, .91, .39, -.22,-1.54,1.63,-.31,1.16],
  [.25, .127,1.06, .48, -.41,-1.74,2.1, -.64,1.52],
  [.365,.274,1.14, .57, -.52,-1.94,2.32,-1.43,2.02],
  [.47, .45,1.24, .33, -.34,-2.14,2.35,-1.94,2.27],
  [.50, .5,1.235,.23,-.27,-2.17,2.38,-1.95,2.26],
  [.56, .597,1.19, .04, -.11,-2.24,2.38,-1.99,2.26],
  [.65, .726, 1.12,-.29, .17,-2.18,2.28,-1.91,2.19],
  [.755,.887, .91,-.39, .3,-1.67,1.72,-1.73,2.36],
  [.855,.977, .59,-.25, .14,-1.32,1.44,-.64,1.75],
  [.943,.999, .26,-.07, .04,-.69,.75,.03,.75],
  [1,   1,   .11, 0, 0, -.2,.29,-.04,.24]
];
// Squat, takeoff, high knee, trailing foot, soft landing. The vertical
// translation is shared with the camera and obstacle solver, never baked in.
const leap=[
  [0,   0, .04, -.09,.18, -.07,.19],
  [.061,-.113,.26, -.62,1.04,-.4,.91],
  [.16, .01,.13, .14,.31,-.85,.54],
  [.42, .04,.23, .42,1.12,-1.55,1.14],
  [.584,.04,.27, .38,1.24,-1.43,1.14],
  [.79, .019,.12,-.12,.62,-.68,.64],
  [.91, -.041,.15,-.17,.54,-.54,.56],
  [.949,-.119,.32,-.44,1.14,-.718,1.12],
  [1,0,.03,-.08,.18,-.07,.2]
];
export function rollHeading(m){
  if(m?.kind!=='roll')return 0;
  const t=m.t/m.duration;
  // Do not snap to face sideways or backwards on the first or last frame.
  return Math.atan2(-(m.side||0),m.forward??1)*ease(t/.22)*ease((1-t)/.21);
}
export function stunts(rig){
  const {body,torso,head,legs,hands,reach,weapon,bow}=rig;
  const v=new T.Vector3(),tmp=new T.Vector3(),q=new T.Quaternion(),row=[];
  const pitch=(angle,yaw,roll,weight)=>{
    q.setFromEuler(tmpAngles.set(angle,yaw,roll,'YXZ'));
    torso.quaternion.slerp(q,weight);
    v.set(0,.969,0).applyQuaternion(torso.quaternion);
    torso.position.set(-v.x,.969-v.y,-v.z);
  };
  const tmpAngles=new T.Euler();
  const fore=new T.Vector3(0,-.243,.061).normalize(),shaft=new T.Vector3(0,0,1);
  const play=actionPlayer(),contact=actionPlayer(),base=new T.Quaternion(),flat=new T.Quaternion().setFromEuler(new T.Euler(-.198,0,0));
  function freeArm(i,frame,w){
    const ref=i?frame.left:frame.right;
    // The clips include the global tumble. Express the arms in the
    // rotating pelvis frame before applying the custom landing height.
    base.copy(body.quaternion).invert();
    ref.upper.applyQuaternion(base);ref.fore.applyQuaternion(base);
    ref.palm.premultiply(base);
    armFromClip(rig,i,ref,w);
    hands[i].hand.quaternion.slerp(flat,w*.66);
    settleWrist(hands[i]);
  }
  function leg(i,x,knee,z,w,yaw=(i?1:-1)*.056){
    const bone=legs[i];
    bone.ankle?.quaternion.slerp(delta.identity(),w);
    q.setFromEuler(tmpAngles.set(x,yaw,z,'YXZ'));bone.quaternion.slerp(q,w);
    bone.joint.rotation.x=blend(bone.joint.rotation.x,knee,w);
  }
  // Support points in bone-local metres. Only used while tumbling. Solving
  // the tangent height every frame keeps both body sizes on the same floor.
  let floor;
  function support(bone,x,y,z,r){
    v.set(x,y,z);
    while(bone!==body){
      v.applyQuaternion(bone.quaternion).add(bone.position);bone=bone.parent;
    }
    v.multiply(body.scale).applyQuaternion(body.quaternion);
    floor=Math.min(floor,v.y-r*body.scale.y);
  }
  // Rotate the wrist, not the mesh in its socket. During a roll the long
  // axis stays tangent to the ground if the tip would dig into it.
  function clearance(palm,len,w,twoEnds=false){
    const hand=palm.hand;
    v.copy(palm.socket.position);
    q.identity();
    for(let b=hand;b!==body;b=b.parent){
      v.applyQuaternion(b.quaternion).add(b.position);
      q.premultiply(b.quaternion);
    }
    const y=v.multiply(body.scale).applyQuaternion(body.quaternion).y+body.position.y;
    q.premultiply(body.quaternion);
    v.set(0,0,1).applyQuaternion(q);
    const minimum=clamp((y-(twoEnds?.186:.094))/(len*body.scale.y));
    const dy=Math.max(-minimum,twoEnds?Math.min(minimum,v.y):v.y);
    if(Math.abs(dy-v.y)<.00001)return;
    const k=Math.sqrt(1-dy*dy)/Math.max(.0001,Math.hypot(v.x,v.z));
    tmp.set(k*v.x,dy,k*v.z).applyQuaternion(q.invert()).normalize();
    v.set(0,0,1);
    q.identity().slerp(delta.setFromUnitVectors(v,tmp),w);
    hand.quaternion.multiply(q);
    // Keep the edge clear by rolling the whole forearm about the grip,
    // instead of asking for a second, incompatible bend at the wrist.
    tmp.copy(fore).applyQuaternion(q.copy(hand.quaternion).invert());
    const d=palm.distal,cos=d.x*tmp.x+d.y*tmp.y,sin=d.x*tmp.y-d.y*tmp.x;
    const turn=Math.atan2(sin,cos);
    const bend=Math.acos(T.MathUtils.clamp(tmp.dot(d),-1,1));
    const loosen=.445*ease((bend-.42)/.55)*Math.abs(Math.sin(turn*.5)*Math.cos(turn*.5)*2);
    hand.quaternion.multiply(q.setFromAxisAngle(shaft,turn*loosen*w));
  }
  const delta=new T.Quaternion();
  function foot(i){
    const shin=legs[i].joint;
    support(shin,0,0,.021,.086);
    support(shin,0,-.441,-.041,.066);
    support(shin,0,-.452,.148,.055);
    support(shin,0,-.447,.214,.042);
  }
  function tuck(t,w){
    sample(vault,t,row);
    const f=ease(t/.3)*ease((1-t)/.32),load=ease(t/.17)*ease((1-t)/.215);
    body.rotation.set(tau*row[1],-.19*load,.19*Math.sin(Math.PI*2*t)*load,'YXZ');
    pitch(row[2],row[3],row[4],w);
    head.rotation.set(blend(head.rotation.x,.18+.81*f,w),.56*f,-.2*f);
    leg(0,row[5],row[6],-.11-.17*load,w,-.22*load);
    leg(1,row[7],row[8],.12+.27*load,w,.27*load);
    // Keep the steel outside the shoulder. The free forearm braces first,
    // folds towards the lead knee, then pushes off into a half kneel.
    const brace=ease((t-.05)/.135)*ease((.433-t)/.15);
    const clip=play('Roll',t*.694+.041*Math.sin(Math.PI*t));
    if(!weapon?.visible)freeArm(0,clip,w);
    else reach(0,-.42-.13*load,.927+.277*load,.102+.257*load,-.48-1.09*load,
      -.197+.18*load,.085+.95*load,w);
    if(!bow?.visible)freeArm(1,clip,w);
    else{
      // Keep the strung bow outside the rolling shoulder. This curve is
      // fitted over the full turn with clearance at both limb tips.
      const k=Math.sin(t*tau);
      reach(1,.549+.17*k,.925-.17*k,.515-.0285*k,
        1.4-.4575*k,.323-.119*k,-.875+.4615*k,w);
    }
    for(const hand of hands)settleWrist(hand,.44);
    floor=Infinity;
    foot(0);foot(1);
    support(body,0,.951,-.012,.164);
    support(torso,0,1.142,-.057,.154);
    support(torso,-.16,1.438,0,.118);
    support(torso,.16,1.438,0,.118);
    support(torso,0,1.36,-.09,.153);
    support(head,0,.077,.003,.121);
    for(const p of hands)support(p.hand,0,-.076,.016,.06);
    tmp.set(0,.947*body.scale.y,0).applyQuaternion(body.quaternion);
    const lift=.022*Math.sin(t*Math.PI)+.054*brace;
    body.position.set(blend(body.position.x,-tmp.x+.073*Math.sin(t*tau),w),
      blend(body.position.y,-floor+lift,w),blend(body.position.z,-tmp.z-.083*load,w));
    if(weapon?.visible)clearance(hands[0],1.046,w);
    if(bow?.visible)clearance(hands[1],.72,w,true);
  }
  return (m)=>{
    const t=clamp(m.t/m.duration),air=m.kind==='jump';
    const w=ease(t/(air?.087:.147))*ease((1-t)/(air?.074:.137));
    if(m.kind==='roll')return tuck(t,w);
    const side=m.side||0,fwd=m.forward??1;
    const stretch=Math.sin(Math.PI*t),kick=Math.sin(t*tau);
    if(air){
      sample(leap,t,row);
      body.position.y=blend(body.position.y,row[1]*body.scale.y,w)+jumpHeight(m);
      pitch(row[2]*(.82+.37*fwd),-.24*stretch,.13*side*stretch,w);
      head.rotation.x-=.164*w;
      for(let i=0;i<2;i++){
        const sign=i?1:-1;
        const bend=row[4+2*i];
        const swing=blend(-bend*.53,row[3+2*i],m.span>.3?.83+.17*Math.abs(fwd):.68);
        leg(i,swing,bend,sign*(.095+stretch*(.09+.18*side*sign)),w);
      }
    }else{
      // A loaded trailing leg, a burst, then the leading leg brakes. Choose
      // the leading foot from the actual eight-way input, not a canned side.
      const lean=ease(t/.155)*ease((1-t)/.4);
      const dip=.054*lean+.103*Math.abs(kick)*stretch;
      body.position.y=blend(body.position.y,-dip*body.scale.y,w);
      pitch(.133+.241*fwd*lean-.088*fwd*stretch,.162*side+.09*kick,.263*side*lean,w);
      head.rotation.x-=.08*w;head.rotation.z-=.18*side*lean;
      const lead=side>.29||Math.abs(side)<=.29&&fwd<0?0:1;
      for(let i=0;i<2;i++){
        const sign=i?1:-1,offset=i===lead?1:-1;
        const brake=i===lead?ease((t-.35)/.31):1-ease((t-.2)/.38);
        const spread=.129+.198*stretch+.107*(1-brake);
        const bend=.32+.43*stretch+.48*(1-brake);
        leg(i,-bend*.5-fwd*offset*spread,bend,sign*.15-side*offset*spread,w,sign*.104-side*.19*lean);
      }
      floor=Infinity;foot(0);foot(1);
      const hop=.057*ease((t-.19)/.29)*ease((.724-t)/.26);
      body.position.y=blend(body.position.y,-floor+hop,w);
    }
    const lift=air?.22:.07;
    const step=Math.abs(side)>.59?(side>0?'Dodge_Right':'Dodge_Left'):(fwd>=0?'Dodge_Forward':'Dodge_Backward');
    const clip=air?play('Jump_Loop',clamp((t-.18)/.64)):play(step,t);
    if(air&&(t<.29||t>.71)){
      const takeoff=t<.29;
      const shape=takeoff?contact('Jump_Start',clamp(t/.25)):contact('Jump_Land',clamp((t-.74)/.26));
      const k=ease((takeoff?.29-t:t-.71)/.184);
      for(const path of ['left','right']){
        const a=clip[path],b=shape[path];
        a.upper.lerp(b.upper,k).normalize();
        a.fore.lerp(b.fore,k).normalize();
        a.palm.slerp(b.palm,k);
      }
    }
    const spread=air?ease(t/.18)*ease((1-t)/.185):w;
    if(!bow?.visible)freeArm(1,clip,spread);
    if(weapon?.visible)reach(0,-.384-lift*stretch,1.046+lift*stretch,
      .215-.152*fwd*stretch-.072*kick,-.29-.54*stretch,.49+.18*kick,.41,w);
    else if(!bow?.visible)freeArm(0,clip,spread);
    for(const hand of hands)settleWrist(hand);
  };
}
