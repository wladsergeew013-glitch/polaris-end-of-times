import {armFromClip} from './gaits.js';
import {T} from './art.js';
import {choreography,fence} from './choreography.js';
import {bendBow,drawCycle,stringHand} from './archery.js';

const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,t)=>a+(b-a)*t;
const V=T.Vector3,Q=T.Quaternion;
const drop=Math.atan2(.061,.243),length=Math.hypot(.243,.061);
// Timings are shared by the hit event, rig and equipment preview.
export const cycles={
  left:{duration:.64,contact:.287},right:{duration:.64,contact:.287},front:{duration:.52,contact:.215}
};
const slash=cycles.left.contact/cycles.left.duration,poke=cycles.front.contact/cycles.front.duration;
// Phase, torso turn, lean, root advance & drop, hand target, prop azimuth,
// elevation, roll and left-arm counterbalance. Coordinates are model local.
const ready=[0,-.17,.085,0,.043, -.345,1.087,.317, .16,.94,.13, .52];
const rest=[0,0,.028,0,0, -.338,.894,.098, -.33,-.40,.08, 0];
const guard=[0,.317,.114,.036,.089, -.244,1.339,.452, 1.15,.59,-.34, .94];
const moves={
  left:[ready,
    [.14,-.43,.04,-.042,.073, -.51,1.273,.206, -.7,.99,.32, .77],
    [.28,-.698,.013,-.092,.094, -.618,1.527,.043, -1.62,.49,.79, .84],
    [.331,-.637,.038,-.049,.101, -.671,1.507,.152, -1.49,.33,.94, .72],
    [slash,.137,.142,.162,.083, -.169,1.351,.568, .084,.06,1.12, .12],
    [.581,.75,.178,.227,.107, .242,1.11,.461, 1.302,-.194,.94, -.36],
    [.697,.87,.151,.181,.113, .254,1.028,.324, 1.567,-.415,.57, -.17],
    [.844,.386,.092,.064,.067, -.067,.974,.391, .852,.113,.28, .27],
    [1,...ready.slice(1)]],
  right:[ready,
    [.153,.324,.104,-.041,.074, .008,1.289,.395, .756,.99,-.42, .69],
    [.283,.85,.086,-.073,.101, .266,1.49,.348, 1.604,.626,-.827, .41],
    [.334,.802,.1,-.03,.099, .239,1.462,.475, 1.516,.41,-.928, .16],
    [slash,.22,.134,.161,.078, -.137,1.324,.576, .101,.051,-1.01, -.22],
    [.575,-.49,.179,.214,.114, -.622,1.107,.194, -1.27,-.147,-.84, .21],
    [.693,-.647,.122,.17,.103, -.596,.969,.022, -1.624,-.397,-.46, .71],
    [.854,-.37,.095,.032,.069, -.43,.957,.213, -.65,.349,-.06, .83],
    [1,...ready.slice(1)]],
  front:[ready,
    [.154,-.404,.091,-.058,.096, -.372,1.222,.147, .237,.349,.19, .68],
    [.271,-.516,.103,-.113,.13, -.331,1.283,.124, .194,.079,.36, .86],
    [poke,.402,.225,.264,.127, -.062,1.335,.695, .024,.037,.66, -.415],
    [.513,.452,.239,.296,.14, -.046,1.329,.715, .016,.029,.714, -.487],
    [.634,.29,.184,.198,.121, -.104,1.287,.608, .038,.052,.56, -.112],
    [.82,-.203,.107,-.017,.074, -.346,1.187,.255, .161,.287,.32, .68],
    [1,...ready.slice(1)]]
};
// Monotone cubic interpolation, no overshoot at the ends of the clip.
export function sample(keys,t,out){
  let j=1;while(j<keys.length-1&&keys[j][0]<t)j++;
  const a=keys[Math.max(0,j-2)],b=keys[j-1],c=keys[j],d=keys[Math.min(j+1,keys.length-1)];
  const dt=c[0]-b[0],x=clamp((t-b[0])/dt);
  for(let i=1;i<b.length;i++){
    const m=(c[i]-b[i])/dt;
    const prev=a===b?0:(b[i]-a[i])/(b[0]-a[0]);
    const next=c===d?0:(d[i]-c[i])/(d[0]-c[0]);
    const u=m*prev>0?dt*2*m*prev/(m+prev):0,v=m*next>0?dt*2*m*next/(m+next):0;
    out[i]=b[i]+x*u+x*x*(3*(c[i]-b[i])-2*u-v+x*(2*(b[i]-c[i])+u+v));
  }
}

// A string exerts a pull at the hooked fingers, ten centimetres past the
// wrist. Solve for that endpoint directly. If the wrist is treated as the
// endpoint, the elbow crosses the arrow as the fingers approach the cheek.
function drawArm(){
  const target=new V(),span=new V(),hook=new V(),line=new V(),elbow=new V();
  const pre=new Q(),delta=new Q(),normal=new V(),offset=new V();
  return (palm,aim,elbowHint,upper,fore,orientation)=>{
    offset.copy(palm.socket.position);
    target.copy(aim).add(hook.copy(offset).applyQuaternion(orientation));
    const distance=Math.max(.001,target.length());
    line.copy(target).multiplyScalar(1/distance);
    const high=ease((target.y+.107)/.214);
    // The horizontal normal stays on the outside as the nock travels
    // across the chest. A fixed world-space pole can reverse at release.
    elbow.set(-line.z,-.565+.52*high,line.x);
    if(elbowHint)elbow.lerp(elbowHint,.18);
    elbow.addScaledVector(line,-elbow.dot(line));
    if(elbow.lengthSq()<.0001)elbow.set(0,-1,0).addScaledVector(line,line.y);
    elbow.normalize();
    // Bound the hinge in palm space and re-evaluate the exact effective
    // length to preserve both links as the fingers release.
    pre.copy(orientation).invert();
    normal.copy(palm.distal);
    for(let i=0;i<2;i++){
      span.copy(normal).multiplyScalar(length).add(offset);
      const b=span.length(),d=T.MathUtils.clamp(distance,b-.31,b+.3108);
      const along=(d*d+.311**2-b*b)/(2*d);
      upper.copy(line).multiplyScalar(along).addScaledVector(elbow,Math.sqrt(Math.max(.000001,.311**2-along**2)));
      hook.copy(line).multiplyScalar(d).sub(upper).normalize().applyQuaternion(pre);
      delta.setFromUnitVectors(span.normalize(),hook);
      if(!i){
        const angle=2*Math.acos(Math.min(1,Math.abs(delta.w)));
        const k=.247/Math.max(.001,angle)*Math.tanh(angle/.247);
        pre.identity().slerp(delta,k);
        normal.applyQuaternion(pre);
        pre.copy(orientation).invert();
      }
    }
    upper.normalize();
    orientation.multiply(delta);
    fore.copy(normal).applyQuaternion(orientation).normalize();
  };
}

const fasten=new Q(),forearm=new V(0,-.243,.061).normalize(),knuckle=new V(),axisBend=new V();
export function settleWrist(palm,range=.493){
  knuckle.copy(palm.distal).applyQuaternion(palm.hand.quaternion);
  axisBend.crossVectors(knuckle,forearm);
  const a=Math.atan2(axisBend.length(),knuckle.dot(forearm));
  if(a<range)return;
  palm.hand.quaternion.premultiply(fasten.setFromAxisAngle(axisBend.normalize(),a-range-.168*Math.tanh((a-range)/.168)));
}

// Analytic two-bone chain. Use the actual wrist offset, including the small
// forward bend in the sculpt, and keep the prop fixed in hand space.
export function reachSolver({arms,hands,torso}){
  const pull=drawArm(),target=new V();
  const dir=new V(),pole=new V(),shoulder=new V(),upper=new V(),fore=new V(),z=new V(),x=new V();
  const mat=new T.Matrix4(),q=new Q(),tempQ=new Q(),handQ=new Q(),angles=new T.Euler(),guide=new V(),axisHint=new V();
  return (i,px,py,pz,azimuth,elevation,roll,weight=1,orientation=null,steer=0,elbow=null,weightHint=0,frame=null)=>{
    const arm=arms[i],side=i?1:-1;
    shoulder.copy(arm.position).applyQuaternion(torso.quaternion).add(torso.position);
    dir.set(px,py,pz).sub(shoulder);
    const d=Math.min(.311+length-.001,Math.max(.085,dir.length()));
    dir.normalize();
    pole.set(side*.76,-1,-.46).addScaledVector(dir,-(dir.x*side*.76-dir.y-dir.z*.46)).normalize();
    if(steer){
      if(orientation)q.copy(orientation);else q.setFromEuler(angles.set(-elevation,azimuth,roll,'YXZ'));
      guide.copy(hands[i].distal).applyQuaternion(q).negate();
      guide.addScaledVector(dir,-guide.dot(dir));
      // Elbow swivel. Minimise the angle at the wrist but keep the elbow
      // on its anatomical side even as the arm passes full extension.
      pole.lerp(guide,steer).normalize();
    }
    if(elbow&&weightHint>0){
      axisHint.copy(elbow).addScaledVector(dir,-elbow.dot(dir));
      pole.lerp(axisHint,weightHint).normalize();
    }
    const along=(d*d+.311**2-length**2)/(2*d);
    upper.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.311**2-along**2)));
    fore.copy(dir).multiplyScalar(d).sub(upper).normalize();
    upper.normalize();
    if(orientation)handQ.copy(orientation);else handQ.setFromEuler(angles.set(-elevation,azimuth,roll,'YXZ'));
    if(frame==='draw'){
      pull(hands[i],target.set(px,py,pz).sub(shoulder),elbow,upper,fore,handQ);
    }else if(!hands[i].calibrate)fence(frame,upper,fore,handQ);
    upper.negate();
    z.copy(fore).addScaledVector(upper,-fore.dot(upper)).normalize();
    x.crossVectors(upper,z).normalize();
    mat.makeBasis(x,upper,z);
    q.setFromRotationMatrix(mat).premultiply(tempQ.copy(torso.quaternion).invert());
    arm.quaternion.slerp(q,weight);
    arm.joint.rotation.x=mix(arm.joint.rotation.x,drop-Math.acos(T.MathUtils.clamp(-upper.dot(fore),-1,1)),weight);
    if(!hands[i].calibrate&&hands[i].hold==='sword'&&orientation&&frame!=='tool'){
      guide.copy(hands[i].distal).applyQuaternion(handQ);
      axisHint.crossVectors(guide,fore);
      const bend=Math.atan2(axisHint.length(),guide.dot(fore));
      if(bend>.51)handQ.premultiply(q.setFromAxisAngle(axisHint.normalize(),bend-.51-.214*Math.tanh((bend-.51)/.214)));
    }
    q.copy(torso.quaternion).multiply(arm.quaternion).multiply(arm.joint.quaternion).invert().multiply(handQ);
    hands[i].hand.quaternion.slerp(q,weight);
  };
}
export function duel(rig){
  const {arms:[a,b],torso,head,body,hands,weapon,bow,quiver,backBow,sheathed,string,arrow,player,dead,tailored}=rig;
  const reach=rig.reach||reachSolver(rig),row=ready.slice(),up=new V(),nock=new V(),q=new Q(),axis=new V(0,0,1);
  const swingClip=choreography(),bend=bow&&bendBow({bow,string,arrow});
  const releaseQ=new Q(),cant=new Q(),gripOffset=new V(),articulated=new T.Euler(),strikeDir=new V();
  const upright=new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2);
  function pivot(yaw,pitch,roll){
    torso.rotation.set(pitch,yaw,roll,'YXZ');
    up.set(0,1,0).applyQuaternion(torso.quaternion);
    torso.position.x=-up.x;torso.position.y+=1-up.y;torso.position.z=-up.z;
    head.rotation.y-=yaw*.69;head.rotation.x-=pitch*.76;
  }
  function archery(s,run){
    const c=drawCycle(s),clip=swingClip.archery(c);
    const lift=c.lift,pull=c.draw*c.aim,u=c.follow;
    const spine=articulated.setFromQuaternion(clip.spine,'YXZ');
    pivot(mix(-.29-.961*lift,spine.y,.19*lift),.023+.13*spine.x,.011);
    hands[1].pose('bow');hands[1].turn(-.203);
    stringHand(hands[0],c);
    cant.setFromEuler(articulated.set(.07-.07*lift+.1*c.recoil,-.16+.165*lift,
      -.96+.842*lift-.09*c.recoil,'YXZ'));
    q.copy(cant).multiply(upright);
    gripOffset.copy(hands[1].socket.position).applyQuaternion(q);
    reach(1,.154-.293*lift-.01*pull-gripOffset.x,1.076+.502*lift-gripOffset.y,
       .385+.242*lift+.076*pull-gripOffset.z,0,0,0,1,q,.46,clip.left.upper,.465);
    hands[1].socket.localToWorld(nock.set(-.008-.038*pull,.079-.011*pull,-.174-.41*pull));
    body.worldToLocal(nock);
    const bind=c.reach;
    releaseQ.setFromEuler(articulated.set(-.21-1.18*bind,.16+.52*pull,-.03-.065*bind,'YXZ'));
    gripOffset.copy(hands[0].socket.position).applyQuaternion(releaseQ);
    reach(0,mix(-.292,nock.x,bind)-.091*u-gripOffset.x,
      mix(1.02,nock.y,bind)+.046*u-gripOffset.y,mix(.192,nock.z,bind)-.152*u-gripOffset.z,
      0,0,0,1,releaseQ,.46,clip.right.upper,.47,'draw');
    rig.plant(0,.026+.036*lift,.65,run,1);
    bend(hands[0],c);
    if(lift){
      q.setFromAxisAngle(up.set(1,0,0),(s.pitch||0)*lift*.89);
      torso.position.y-=1.441;torso.position.applyQuaternion(q);torso.position.y+=1.441;
      torso.quaternion.premultiply(q);
    }
  }
  return (t,run,stride,s,swing,gait)=>{
    const hauling=s.ferry?.hauling,m=s.motion;
    const usingBlade=(s.mode||'blade')==='blade';
    const free=!s.sheathed&&!hauling&&!s.swim&&!s.dreaming;
    const showBlade=!!weapon&&usingBlade&&free;
    const showBow=!!bow&&s.mode==='bow'&&free;
    if(weapon)weapon.visible=showBlade;
    if(bow){
      bow.visible=showBow;
      quiver.visible=!!s.flags?.bow&&!s.dreaming;
      backBow.visible=quiver.visible&&!showBow;
      sheathed.visible=!showBlade&&!s.dreaming;
    }
    for(const [i,palm] of hands.entries()){
      if(showBlade||showBow||hauling){
        palm.hand.quaternion.identity();
        palm.setGrip((!i&&showBlade)||hauling);
      }
    }
    if(!free)return;
    if(showBow)return archery(s,run,swing);
    if(!showBlade&&!s.strike)return;
    const attack=s.strike,guard=ease(s.guardBlend??((s.guardTime||0)/.145));
    const frac=attack?clamp(attack.t/attack.duration):0;
    const held=s.ready??(s.lock>=0||!player&&dead?.8:ease(((s.lastHit??-9)+2.73-(s.seconds??0))/.61));
    const readyWeight=attack?mix(attack.from??1,1,ease(frac/.16)):Math.max(held,guard);
    const push=attack?ease(frac/.24)*ease((1-frac)/.19):0;
    if(attack)sample(moves[attack.side]||moves.front,frac,row);
    const f=i=>mix(rest[i],attack?row[i]:mix(ready[i],guardPose[i],guard),readyWeight);
    const sway=1-Math.max(push,guard),step=stride*sway,relax=1-readyWeight;
    const clip=swingClip.sample(attack?.side,frac,guard);
    const k=clip.weight;
    pivot(mix(f(1),clip.turn,.31*k)+step*.114+Math.sin(1.43*t)*.018*sway,
      mix(f(2),clip.lean,.27*k)+run*.057*sway,step*.026);
    const low=f(4),advance=f(3);
    rig.plant(advance,low,readyWeight,run*sway,attack?.side==='right'?-1:1);
    const swingArm=.155*step*relax;
    const x=f(5)-.067*run*sway,y=f(6)+.012*Math.sin(2*t)*sway+.036*run*sway,z=f(7)+swingArm;
    strikeDir.set(x,y,z);
    if(k>0){
      up.copy(a.position).applyQuaternion(torso.quaternion).add(torso.position).add(clip.track);
      strikeDir.lerp(up,(attack?.side==='front'?.195:.285)*k);
    }
    q.setFromEuler(articulated.set(-f(9)-.136*step*relax,f(8)-.22*run*sway,f(10),'YXZ'));
    swingClip.orient(q,.49*k);
    hands[0].turn(-.076);
    reach(0,strikeDir.x,strikeDir.y,strikeDir.z,0,0,0,1,q,.352,clip.arm,.516*k,clip.curve);
    // The free hand stays outside the blade path.
    const counter=f(11);
    b.rotation.set(.122-.38*counter-.55*step,-.13-.36*counter,.135+.16*Math.abs(counter),'YXZ');
    b.joint.rotation.x=-.215-.82*Math.max(0,counter)-.4*run*sway;
    const natural=run*sway*(.63+.32*relax);
    if(gait&&natural>.001){
      armFromClip(rig,1,gait.left,natural,true);
      hands[1].pose('loose','guard',.61*natural);
    }
    if(guard>.01){
      reach(1,.125,1.259,.31,-.27,.825,-.42,guard);
      hands[1].pose('loose','guard',.73*guard);
    }
    settleWrist(hands[1]);
    if(dead&&!attack){
      head.rotation.x+=.128;torso.rotation.z+=.05*Math.cos(t*2.35);
    }
  };
}
const guardPose=guard;
