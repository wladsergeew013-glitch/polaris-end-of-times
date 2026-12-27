// Props share the same wrist sockets and fingers as the fighting rig.
// Time and a small set of deterministic job clocks also drive the sounds.
import {T} from './art.js';
import {part} from './atelier.js';
import {occupation,isWorking,lift,sawTable,stroke} from './routines.js';
import {armFromClip} from './gaits.js';
import {settleWrist} from './duel.js';
import {actionPlayer,lengthOf} from './motions.js';

export const toolNames={
  smith:'Rivet hammer',saw:'Frame saw',cut:'Grass sickle',board:'Pine boards',
  book:'Account book',ore:'Ore basket',herbs:'Medicinals',basket:'Apples',
  bundle:'Firewood',rope:'Towline'
};
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(x,y,k)=>x+(y-x)*k;
const reach=(t,up,hold,down)=>ease(t/up)*ease((up+hold+down-t)/down);
const frac=t=>t-Math.floor(t);
const V=T.Vector3,Q=T.Quaternion;
const noTool=new Set(['bren','veya','sever','lina']);

function workbench(task,model){
  const key=toolNames[task];
  if(!key)return;
  const tool=part(model.hands[0].socket,key,model.colors);
  tool.name=key;
  tool.visible=false;
  return tool;
}

export function residentMotion(id,model){
  const {arms,head,torso,hands,body}=model;
  const task=occupation(id),prop=workbench(task,model);
  const seed=[...id].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
  const offset=(seed%1373)/113,rate=.89+((seed>>>12)%223)*.001;
  const angle=new Q(),spine=new Q(),tilt=new T.Euler(),contact=new V(),v=new V(),axis=new V(1,0,0);
  const motions=actionPlayer(),ambient=actionPlayer();
  let amount=0;
  function lean(pitch,yaw,roll,k){
    spine.setFromEuler(tilt.set(pitch,yaw,roll,'YXZ'));
    torso.quaternion.slerp(spine,k);
    v.set(0,.965,0).applyQuaternion(torso.quaternion);
    torso.position.lerp(contact.set(-v.x,.965-v.y,-v.z),k);
  }
  function hold(i,x,y,z,pitch,yaw,roll,k,clip,rigid=false){
    const hand=hands[i];
    hand.pose('sword');// The saw handle is a vertical spindle. Allow the hand to turn around
    // it on the return stroke without moving the teeth out of the kerf.
    hand.turn(i?-.179:task==='saw'?.417:-.126);
    angle.setFromEuler(tilt.set(pitch-Math.PI/2,yaw,roll,'YXZ'));
    contact.copy(hand.socket.position).applyQuaternion(angle);
    model.reach(i,x-contact.x,y-contact.y,z-contact.z,0,0,0,k,angle,.43,clip?.upper,.43,'tool');
    if(!rigid)settleWrist(hand,.44);
  }
  function levelProp(pitch=0){
    // A hanging load turns freely around the bail. A book rests on both
    // thumbs. Neither follows the rotation of the elbow or a breathing cycle.
    angle.copy(torso.quaternion).multiply(arms[0].quaternion).multiply(arms[0].joint.quaternion)
      .multiply(hands[0].hand.quaternion).multiply(hands[0].socket.quaternion);
    prop.quaternion.copy(angle.invert()).multiply(spine.setFromAxisAngle(axis,pitch));
  }
  function gesture(t,weight){
    const frame=ambient('Idle_Talking_Loop',frac(t/lengthOf('Idle_Talking_Loop')));
    const side=seed%2;
    armFromClip(model,side,side?frame.left:frame.right,weight*.76,true);
    hands[side].pose('loose','spell',.34*weight);
    head.rotation.y-=.107*weight*Math.sin(1.7*t);
    head.rotation.x+=.125*weight*Math.sin(4.127*t);
  }
  function working(time,t,k){
    const clock=t%9.7;
    if(task==='smith'){
      const h=lift(id,time);
      const frame=motions('Hammering',.236*(1-h));
      // Solve backwards from the hot iron. The dwarves are broader and
      // lower than people. Their anvils sit 65.2 cm above ground level.
      lean(.248-.192*h,-.051+.095*h,.031-.075*h,k);
      head.rotation.x+=(.149+.046*h)*k;
      const pitch=1.522-1.339*h;
      hold(0,-.31/body.scale.x-.047*h,
        (.652-body.position.y)/body.scale.y-.298*Math.cos(1.522)+.13*Math.sin(1.522)+.337*h,
        .86-.298*Math.sin(1.522)-.13*Math.cos(1.522)-.213*h,pitch,0,0,k,frame.right,true);
      armFromClip(model,1,frame.left,.134*k,true);
      prop.quaternion.identity();
    }else if(task==='teacher'){
      const g=reach(clock,.93,.61,1.27);
      lean(.041*g,-.143*g,-.044*g,k);
      const lecturer=motions('Idle_Talking_Loop',frac(clock/3.2));
      armFromClip(model,0,lecturer.right,.81*g*k,true);
      hands[0].pose('loose','spell',.62*g*k);
      head.rotation.y+=.183*g*k;
    }else if(task==='lookout'){
      head.rotation.y+=.53*k*Math.sin(t*.57);
      head.rotation.x-=.113*k;
      if(id==='sever')armFromClip(model,1,motions('Idle_FoldArms_Loop',frac(t/4)).left,.331*k,true);
    }else if(task==='cut'){
      const cycle=t%6.9;
      const sweep=reach(cycle,.89,.12,1.17)+reach(cycle-2.67,.82,.16,1.31);
      const frame=motions('Farm_Harvest',sweep*.57);
      lean(.21+.106*sweep,-.23+.61*sweep,.043,k);
      head.rotation.x+=.147*k;
      // Thumb towards the shoe. The haft now passes between the fingers
      // along the pull of the cut while the heel of the blade stays low.
      hold(0,-.39+.32*sweep,.899+.016*(1-sweep),.468+.014*sweep,Math.PI+.062,Math.PI-.435+.91*sweep,0,k,frame.right,true);
      prop.rotation.set(0,0,Math.PI);
    }else if(task==='book'||task==='board'){
      const read=reach(clock,1.12,3.98,1.01);
      const pitch=-.119-.23*read,y=1.072+.151*read;
      lean(.043,.029*Math.sin(.995*t),-.017,k);
      head.rotation.x+=(.37+.11*read)*k;
      for(let i=0;i<2;i++)hold(i,i?.162:-.162,y,.361,.803,(i?-.36:.36),.08,k);
      levelProp(pitch);
    }else if(task==='saw'){
      const f=reach(clock,.57,6.12,.813);
      const cycle=frac(time*.957);
      const frame=motions('Sawing',cycle);
      const push=f*stroke(time);
      lean(.192+.219*push,-.087+.242*push,.023,k);
      head.rotation.x+=.287*k;
      const {slot,line,top}=sawTable,blade=.034+.008*Math.cos(cycle*6.283),z=.193+.244*push;
      // The teeth slide in the same cut throughout the stroke. The other
      // hand braces on the wooden peg, outside the path of the blade.
      const y=(top-.028-body.position.y)/body.scale.y+.105+(line-z)*Math.tan(blade);
      hold(0,slot/body.scale.x,y,z,blade,0,0,k,frame.right,true);
      hold(1,.182,(top+.062-body.position.y)/body.scale.y,.485,.08,0,0,k,frame.left,true);
      prop.quaternion.identity();
    }else if(['herbs','ore','rope'].includes(task)){
      const g=reach(clock,.997,.548,1.26)+reach(clock-4.3,.81,.61,1.13);
      lean(.091+.028*g,.151*g,0,k);
      head.rotation.y-=.165*k;head.rotation.x+=.348*k;
      hold(0,-.158,1.14,.42,1.07,.043,.039,k);
      const inspect=motions('PickUp_Table',.142+.332*g);
      hands[1].pose('loose','pinch',k*g);
      model.reach(1,.27-.295*g,.965+.28*g,.114+.261*g,-.095-.337*g,1.24-.425*g,.146,k,null,.42,inspect.left.upper,.179);
      settleWrist(hands[1]);
      levelProp();
    }else if(prop){
      const look=reach(clock,.914,1.115,.723);
      lean(.014,.039*look,-.037,k);
      head.rotation.x+=.17*look*k;
      hold(0,-.412,.834+.024*Math.cos(.92*t),.201,1.514,.137,-.094,k);
      levelProp();
    }
  }
  const normal=new V(),blade=new V(),cross=new V(),mat=new T.Matrix4();
  function throwDart(u,released){
    const t=ease(u/.517);
    const weight=ease(u/.162)*ease((1-u)/.267);
    // Keep the barbed dart parallel to the throw. The fingers open at
    // release, then the empty arm follows the measured overhead stroke.
    const phase=u<.489?.024+.246*t:.27+.632*ease((u-.489)/.511);
    const frame=motions('OverhandThrow',phase);
    torso.quaternion.slerp(frame.spine,weight*.684);
    v.set(0,.965,0).applyQuaternion(torso.quaternion);
    torso.position.lerp(contact.set(-v.x,.965-v.y,-v.z),weight);
    head.rotation.x-=.225*t*weight;head.rotation.y-=.53*torso.rotation.y;
    model.plant(.173*t*weight,.077*weight,weight,0,1);
    for(let i=0;i<2;i++)armFromClip(model,i,i?frame.left:frame.right,weight*(i?.69:1),i===1);
    model.weapon.visible=!released;
    const free=ease((u-.486)/.133);
    hands[0].pose('sword','release',free);
    blade.set(-.31*(1-t),.53*(1-t)+.014,1).normalize();
    normal.copy(frame.right.fore).lerp(v.set(-.38,.98,.18),.34);
    normal.addScaledVector(blade,-blade.dot(normal)).normalize().negate();
    cross.crossVectors(normal,blade);
    angle.copy(torso.quaternion).multiply(arms[0].quaternion).multiply(arms[0].joint.quaternion).invert();
    spine.setFromRotationMatrix(mat.makeBasis(cross,normal,blade));
    hands[0].hand.quaternion.slerp(angle.multiply(spine),weight*(1-free));
    settleWrist(hands[0]);
    settleWrist(hands[1]);
  }
  function act(time,dt,p,party,state={}){
    const run=Math.min(1,(p.moving||0)/2.9),t=offset+time*rate;
    const busy=state.strike||state.ferry?.hauling||state.swim||state.fighting;
    const work=!party&&!busy&&isWorking(id,p);
    amount=busy?0:clamp(amount+dt*(work?2.45:-3.7));
    const k=ease(amount);
    const sheathed=noTool.has(id)&&!state.strike&&!state.fighting;
    const mode=state.mode??'blade';
    model.animate(t,run,state.wave||0,{...state,mode,sheathed,flags:{bow:!!model.bow}});
    if(prop)prop.visible=k>.18;
    if(state.toss!=null&&model.weapon&&!state.swim)throwDart(state.toss,state.released);
    if(busy)return;
    const rest=1-ease(run*2.7);
    if(p.activity!=='Прислушивается')head.rotation.y+=.213*rest*Math.sin(.53*t)*Math.sin(.36*t);
    if(!model.weapon||sheathed){
      if(k)working(time,t,k);
      if(state.speaking&&!k)gesture(t,rest*state.speaking);
    }
  }
  act.prop=prop;
  return act;
}
