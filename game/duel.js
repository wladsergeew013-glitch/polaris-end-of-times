import {T} from './art.js';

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
function sample(keys,t,out){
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

// Analytic two-bone chain. Use the actual wrist offset, including the small
// forward bend in the sculpt, and keep the prop fixed in hand space.
function reachSolver({arms,hands,torso}){
  const dir=new V(),pole=new V(),shoulder=new V(),upper=new V(),fore=new V(),z=new V(),x=new V();
  const mat=new T.Matrix4(),q=new Q(),handQ=new Q(),angles=new T.Euler();
  return (i,px,py,pz,azimuth,elevation,roll,weight=1)=>{
    const arm=arms[i],side=i?1:-1;
    shoulder.copy(arm.position).applyQuaternion(torso.quaternion).add(torso.position);
    dir.set(px,py,pz).sub(shoulder);
    const d=Math.min(.311+length-.001,Math.max(.085,dir.length()));
    dir.normalize();
    pole.set(side*.76,-1,-.46).addScaledVector(dir,-(dir.x*side*.76-dir.y-dir.z*.46)).normalize();
    const along=(d*d+.311**2-length**2)/(2*d);
    upper.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.311**2-along**2)));
    fore.copy(dir).multiplyScalar(d).sub(upper).normalize();
    upper.normalize().negate();
    z.copy(fore).addScaledVector(upper,-fore.dot(upper)).normalize();
    x.crossVectors(upper,z).normalize();
    mat.makeBasis(x,upper,z);
    q.setFromRotationMatrix(mat).premultiply(handQ.copy(torso.quaternion).invert());
    arm.quaternion.slerp(q,weight);
    arm.joint.rotation.x=mix(arm.joint.rotation.x,drop-Math.acos(T.MathUtils.clamp(-upper.dot(fore),-1,1)),weight);
    handQ.setFromEuler(angles.set(-elevation,azimuth,roll,'YXZ'));
    q.copy(torso.quaternion).multiply(arm.quaternion).multiply(arm.joint.quaternion).invert().multiply(handQ);
    hands[i].hand.quaternion.slerp(q,weight);
  };
}
export function duel(rig){
  const {arms:[a,b],legs,torso,head,body,hands,weapon,bow,quiver,backBow,sheathed,string,arrow,player,dead,tailored}=rig;
  const reach=reachSolver(rig),row=ready.slice(),up=new V(),nock=new V(),q=new Q(),axis=new V(0,0,1);
  function pivot(yaw,pitch,roll){
    torso.rotation.set(pitch,yaw,roll,'YXZ');
    up.set(0,1,0).applyQuaternion(torso.quaternion);
    torso.position.x=-up.x;torso.position.y+=1-up.y;torso.position.z=-up.z;
    head.rotation.y-=yaw*.69;head.rotation.x-=pitch*.76;
  }
  function feet(advance,drop,weight,run,sign){
    body.position.z=advance;
    body.position.y-=drop;
    // Keep a trailing foot under the body and let the forward foot step into
    // the lunge. Locomotion fades back in at the end of the move.
    for(let i=0;i<2;i++){
      const leg=legs[i],side=i?1:-1,forward=side*sign>0;
      const bend=.09+Math.sqrt(drop)*1.95+(forward?.073:0);
      const shift=(forward?.141:-.134)+(forward?.35:-.33)*advance;
      const k=weight*(1-.83*run);
      leg.rotation.x=mix(leg.rotation.x,-bend*.5-shift,k);
      leg.rotation.z=mix(leg.rotation.z,side*(.136+.18*drop),k);
      leg.joint.rotation.x=mix(leg.joint.rotation.x,bend,k);
    }
  }
  function archery(s,run,strength){
    const c=clamp(s.charge||0),pull=ease(c),lift=.77*ease(c/.19)+.23*pull;
    const guide=mix(.154,-.103,lift);
    pivot(-.38-.591*lift,.057,0);
    reach(1,guide,.988+.526*lift,.359+.292*lift,-.21*(1-lift)+.18*lift,1.01+.56*lift,.06*(1-lift));
    reach(0,-.285+.073*lift-.011*pull,.926+.643*lift,.153+.242*lift-.299*pull,.15,.15+1.27*lift,-.25*lift);
    feet(0,.035+.026*lift,.65,run,1);
    if(s.aiming){
      q.setFromAxisAngle(up.set(1,0,0),s.pitch*lift*.8);
      torso.position.y-=1.12;torso.position.applyQuaternion(q);torso.position.y+=1.12;
      torso.quaternion.premultiply(q);
    }
    hands[1].setGrip(true);hands[0].setGrip(c>0);
    // String and nocked arrow follow the hand, even on a short dwarf rig.
    hands[0].socket.getWorldPosition(nock);
    bow.worldToLocal(nock);
    if(!c)nock.set(0,0,-.174);
    else nock.lerp(up.set(0,0,-.174),1-ease(c/.145));
    const attr=string.geometry.getAttribute('position');
    attr.setXYZ(0,0,-.702,-.174);attr.setXYZ(1,nock.x,nock.y,nock.z);attr.setXYZ(2,0,.702,-.174);attr.needsUpdate=true;
    arrow.visible=c>.015;
    arrow.position.copy(nock);arrow.quaternion.setFromUnitVectors(axis,up.set(.037,.013,.055).sub(nock).normalize());
  }
  return (t,run,stride,s,swing)=>{
    const hauling=s.ferry?.hauling,m=s.motion;
    const usingBlade=(s.mode||'blade')==='blade';
    const free=!s.sheathed&&!hauling&&!s.swim&&!m&&!s.dreaming;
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
      palm.hand.quaternion.identity();
      palm.setGrip((!i&&showBlade)||hauling);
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
    pivot(f(1)+step*.114+Math.sin(1.43*t)*.018*sway,f(2)+run*.057*sway,step*.026);
    const low=f(4),advance=f(3);
    feet(advance,low,readyWeight,run*sway,attack?.side==='right'?-1:1);
    const swingArm=.155*step*relax;
    const x=f(5)-.067*run*sway,y=f(6)+.012*Math.sin(2*t)*sway+.036*run*sway,z=f(7)+swingArm;
    reach(0,x,y,z,f(8)-.22*run*sway,f(9)+.136*step*relax,f(10));
    // The free hand stays outside the blade path.
    const counter=f(11);
    b.rotation.set(.122-.38*counter-.55*step,-.13-.36*counter,.135+.16*Math.abs(counter),'YXZ');
    b.joint.rotation.x=-.215-.82*Math.max(0,counter)-.4*run*sway;
    if(guard>.01){
      reach(1,.125,1.259,.31,-.27,.825,-.42,guard);
      hands[1].setGrip(false);
    }
    if(dead&&!attack){
      head.rotation.x+=.128;torso.rotation.z+=.05*Math.cos(t*2.35);
    }
  };
}
const guardPose=guard;
