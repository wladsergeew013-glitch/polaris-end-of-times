// The camera looks along local +Z, as does a standing character. All aim
// offsets below are in metres. The hand socket, blade and sleeves come from
// the same Blender meshes and the same two-bone solution as the world rig.
import {T,node,skins,hairs,cloths,dispose,tau} from './art.js';
import {handsFor,part,paint,gear} from './atelier.js';
import {clothing} from './wardrobe.js';
import {hinge} from './movement.js';
import {reachSolver,sample,cycles,settleWrist} from './duel.js';
import {choreography} from './choreography.js';
import {bendBow,drawCycle,stringHand} from './archery.js';
import {spellcraft} from './spellcraft.js';
import {jumpHeight} from './footwork.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const blend=(a,b,t)=>a+(b-a)*t;
const V=T.Vector3,Q=T.Quaternion;
const base=[0,-.254,-.214,.501,-.105,.962,.786];
const focus=[0,-.219,-.167,.498,.087,1.121,.686];
const block=[0,-.21,-.121,.525,1.312,.401,-1.84];
const hit=cycles.left.contact/cycles.left.duration,poke=cycles.front.contact/cycles.front.duration;
// Shared contact instants, including the short middle-button thrust.
const attacks={
  left:[focus,
    [.145,-.31,-.141,.387,-.625,.86,.54],
    [.286,-.372,.036,.244,-1.62,.734,.776],
    [.338,-.359,.058,.32,-1.13,.53,1.16],
    [hit,-.151,-.071,.476,.306,.184,1.253],
    [.576,.171,-.168,.375,1.114,-.15,1.59],
    [.68,.182,-.22,.316,1.276,-.36,1.314],
    [.83,-.008,-.234,.43,.364,.24,.89],[1,...focus.slice(1)]],
  right:[focus,
    [.16,.005,-.153,.402,.603,.621,-.218],
    [.278,.172,.051,.292,1.456,.41,-.873],
    [.346,.165,.062,.357,1.123,.266,-1.146],
    [hit,.031,-.052,.473,-.093,.138,-1.295],
    [.578,-.353,-.171,.363,-1.224,-.31,-1.48],
    [.695,-.374,-.244,.284,-1.415,-.251,-1.138],
    [.855,-.246,-.22,.369,-.522,.32,-.17],[1,...focus.slice(1)]],
  front:[focus,
    [.146,-.219,-.173,.32,.256,.215,.37],
    [.249,-.196,-.142,.279,.398,.118,.582],
    [poke,-.072,-.086,.561,.107,.116,.823],
    [.497,-.063,-.079,.568,.084,.093,.818],
    [.683,-.142,-.151,.438,.206,.127,.378],
    [.809,-.225,-.16,.378,.123,.36,.19],[1,...focus.slice(1)]]
};

export function eyeHeight(s){
  if(s.swim)return .32;
  const h=s.hero.body?1.595:1.711;
  const m=s.motion;
  if(!m)return h;
  const v=clamp(m.t/m.duration);
  if(m.kind==='roll')return h*(1-.646*ease(v/.46)*ease((1-v)/.44));
  if(m.kind==='jump')return h+jumpHeight(m)-.084*(ease((.15-v)/.072)*ease(v/.069)+ease((v-.86)/.079)*ease((1-v)/.052));
  return h-.153*Math.sin(Math.PI*v);
}

export function armsRig(h){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.028,5);
  camera.rotation.y=Math.PI;
  const fill=new T.HemisphereLight(),sun=new T.DirectionalLight(),rim=new T.DirectionalLight(0xffdeb4,.84);
  scene.add(sun,fill,rim);rim.position.set(.56,.65,-1);
  const root=node(scene),torso=node(root),arms=[],colors=paint(skins[h.skin]??skins[0],
    hairs[h.hair]??hairs[0],h.dye??cloths[h.cloth]??cloths[0],'human');
  const wear=clothing({...h,armed:true},'human');
  for(const side of [-1,1]){
    const arm=node(torso,side*(h.body?.193:.215),-.193,-.043);
    hinge(arm,part(arm,wear.arms[arms.length].map(id=>h.body?id+'.F':id),colors,side>0),-.311);
    arms.push(arm);
  }
  const hands=handsFor(arms,colors,true,true);
  const {weapon,bow,arrow,string,quiver,sheathed,backBow}=gear(torso,{...h,armed:true},colors,hands,'human');
  quiver.visible=sheathed.visible=backBow.visible=false;
  const flex=bendBow({bow,string,arrow},true),swingClip=choreography(true);
  root.traverse(o=>{o.castShadow=o.receiveShadow=o.frustumCulled=false});
  const reach=reachSolver({torso,hands,arms}),sigil=spellcraft({hands,reach},root,true);
  const offset=new V(),nock=new V(),q=new Q(),e=new T.Euler(),bowQ=new Q();
  const upright=new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2);
  const row=base.slice(),cloth=h.body?.957:1;
  root.scale.setScalar(cloth);
  function hold(i,x,y,z,orientation,steer=.48,hint=null,amount=0,frame=null){
    offset.copy(hands[i].socket.position).applyQuaternion(orientation);
    reach(i,x-offset.x,y-offset.y,z-offset.z,0,0,0,1,orientation,steer,hint,amount,frame);
  }
  function grip(i,x,y,z,yaw,lift,roll,steer,hint,amount,frame=null){
    q.setFromEuler(e.set(-lift,yaw,roll,'YXZ'));
    hold(i,x,y,z,q,steer,hint,amount,frame);
  }
  function blade(s,wave){
    const a=s.strike,guard=ease(s.guardBlend??((s.guardTime||0)/.145));
    const k=a?clamp(a.t/a.duration):0;
    const ready=s.ready??(s.lock>=0?1:ease(((s.lastHit??-9)+2.73-(s.seconds??0))/.61));
    if(a)sample(attacks[a.side]||attacks.front,k,row);
    const push=a?blend(a.from??1,1,ease(k/.146)):ready;
    const at=i=>blend(blend(base[i],a?row[i]:focus[i],push),block[i],guard);
    hands[0].turn(-.275);
    const clip=swingClip.sample(a?.side,k,guard);
    arms[0].position.z=blend(-.042,.009,Math.max(push,guard));
    q.setFromEuler(e.set(-at(5),at(4),at(6),'YXZ'));
    const f=clip.weight;
    swingClip.orient(q,.251*f);
    const v=a?f*.126:0;
    hold(0,blend(at(1),-.159+clip.track.x*.65,v),blend(at(2),-.097+clip.track.y*.42,v),
      blend(at(3),.271+clip.track.z*.44,v),q,.47,clip.arm,.46*f,clip.curve);
    const b=Math.max(.31*push,guard,wave*.19);
    hands[1].pose('loose','guard',.26+.73*b);
    grip(1,.246+.044*wave,-.36+.133*b,.397+.046*b,-.42,1.406,-.68,.37);
  }
  function archery(s){
    const c=drawCycle(s),clip=swingClip.archery(c);
    const {draw,lift,aim,follow,reach:recover,recoil}=c;
    // The bow arm extends before the string moves towards the cheek.
    // The grip cant rotates the limbs, string and rest as a single object.
    const cock=draw*aim;
    arms[1].position.z=blend(-.018,.032,aim);
    arms[0].position.x=blend(h.body?-.193:-.215,-.089,lift);
    arms[0].position.z=-.065-.143*lift;
    hands[1].pose('bow');hands[1].turn(-.238);
    const x=.248-.174*lift-.045*cock,y=-.264+.102*lift+.034*cock-.009*recoil;
    const z=.469+.086*aim+.058*cock-.014*recoil;
    const lean=-.73+.515*lift+.045*draw-.103*recoil;
    bowQ.setFromEuler(e.set(.057-.057*aim+.123*recoil,-.29+.635*aim-.267*cock,lean,'YXZ'));
    q.copy(bowQ).multiply(upright);
    hold(1,x,y,z,q,.34,clip.left.upper,.464);
    stringHand(hands[0],c);
    nock.set(-.003-.007*draw,.079-.054*draw,-.174-.451*draw).applyQuaternion(bowQ);
    nock.x+=x;nock.y+=y;nock.z+=z;
    const a=recover;
    const away=.093*follow;
    grip(0,blend(-.216,nock.x,a)-away,blend(-.317,nock.y,a)+away*.42,
      blend(.258,nock.z,a)-away,.193+.125*draw,1.31+.225*a,-.41+.563*a,.255,clip.right.upper,.428,'draw');
    flex(hands[0],c);
    return aim;
  }
  function empty(s,t,stride,sway){
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      if(s.swim){
        // Breaststroke. Slide the hands together while recovering, rotate
        // both palms out for the pull and tuck the elbows against the ribs.
        const h=ease(sway/.34);
        const u=(t/1.53)%1;
        const reach=ease(u/.337)*ease((1-u)/.373),sweep=ease((u-.34)/.29)*ease((1-u)/.265);
        const press=Math.sin(tau*t/3.15);
        const y=blend(-.274+.032*press,-.281+.066*reach-.081*sweep,h);
        hands[i].pose('paddle','spell',.068+.275*sweep);
        q.setFromEuler(e.set(-1.42-.123*press+.51*sweep*h,side*(-.383+.53*sweep*h),
          side*(1.331-.926*sweep*h),'YZX'));
        hold(i,side*blend(.348+.08*press,.137+.227*sweep,h),y,
          blend(.322+.093*Math.cos(tau*t/3.15),.204+.329*reach,h),q,.47);
      }else{
        const drive=(.5+.5*side*Math.cos(stride))*sway;
        hands[i].pose('loose','guard',.17+.56*sway);
        grip(i,side*(.244-.035*drive),-.427+.285*drive,.26+.184*drive,
          side*(-.425-.108*drive),.863+.127*drive,-side*(.313+.272*drive),.42);
      }
    }
  }
  function pose(s,t,run,wave,aspect=1.6){
    const moving=s.gait;
    if(moving)run=Math.min(1,moving.pace/6.5)*moving.weight;
    const change=!s.strike&&!s.swim&&!s.aiming&&!s.motion&&!s.guardTime&&s.equip
      &&!(s.cast?.at>=s.equip.at&&!s.sheathed&&s.cast.mode===s.mode)?s.equip:null;
    const elapsed=change?s.seconds-change.at:1;
    const lowering=elapsed<.16,draw=elapsed>=0&&elapsed<.415?ease(elapsed/.16)*ease((.415-elapsed)/.255):0;
    const mode=s.swim?'':lowering?change.prev:s.sheathed?'':s.mode;
    const steel=mode==='blade',archer=mode==='bow';
    weapon.visible=steel;bow.visible=archer;
    let zoom=0;
    arms[0].position.x=h.body?-.193:-.215;
    arms[0].position.z=arms[1].position.z=-.043;
    if(steel)hands[0].setGrip(true);
    sigil.light.root.visible=!!mode&&!steel&&!archer;
    const m=s.motion,u=m?clamp(m.t/m.duration):0;
    const roll=m?.kind==='roll'?ease(u/.28)*ease((1-u)/.28):0;
    const dodge=m?.kind==='step'?Math.sin(Math.PI*u):0;
    const stride=moving?moving.phase*tau:(s.odometer||0)*2.62,sway=s.aiming?0:run;
    const side=(m?.side||0)*dodge;
    const hustle=moving?ease((moving.pace-4.1)/2.5)*moving.weight:+!!s.sprinting;
    const dip=draw*.54+roll*.49+dodge*.054+(m?.kind==='jump'?.062*Math.cos(tau*u):0);
    root.position.set(.017*Math.sin(stride)*sway+.092*side,
      .003*Math.sin(2.75*t)+.014*Math.cos(stride*2)*sway-.038*hustle-dip,
      .016*Math.sin(stride)*sway);
    root.rotation.set(.44*draw+.083*hustle+.05*sway*Math.sin(stride)+.664*roll,.071*sway*Math.sin(stride),-.198*side-.086*roll);
    if(!mode)empty(s,t,stride,sway);
    else if(steel)blade(s,wave);
    else if(archer)zoom=archery(s);
    else sigil.draw(lowering?{...s,mode}:s,t,wave);
    if(!archer){
      settleWrist(hands[1],mode?.493:.364);
      if(!steel)settleWrist(hands[0],mode?.493:.364);
    }
    camera.aspect=aspect;
    camera.fov=(65-8*zoom)+Math.min(13,Math.max(0,(1.27-aspect)*34));
    camera.updateProjectionMatrix();
    // Reserve a narrow near-depth interval for hands. World depth is kept
    // intact for fog and contact shadows, even right up against a wall.
    const mat=camera.projectionMatrix.elements,k=.15;
    mat[10]=k*mat[10]-(1-k)*mat[11];mat[14]*=k;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    return root;
  }
  function draw(renderer,s,t,run,wave,view,worldSun,sky,inspection=null){
    if(inspection){
      camera.zoom=inspection.zoom;
      camera.rotation.set(inspection.tilt,Math.PI+inspection.spin,0,'YXZ');
      const {pan,heightOffset}=inspection;
      camera.setViewOffset(view.aspect,1,pan,heightOffset,view.aspect,1);
    }
    pose(s,t,run,wave,view.aspect);
    fill.color.copy(sky.color);fill.groundColor.copy(sky.groundColor);
    fill.intensity=.52+sky.intensity*.78;
    sun.color.copy(worldSun.color);sun.intensity=worldSun.intensity;
    sun.position.copy(worldSun.position).sub(worldSun.target.position).transformDirection(view.matrixWorldInverse);
    if(!inspection){sun.position.x*=-1;sun.position.z*=-1}
    const reset=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate;
    renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;
    try{renderer.render(scene,camera)}finally{
      renderer.autoClear=reset;renderer.shadowMap.autoUpdate=shadow;
    }
  }
  return {draw,pose,root,camera,weapon,bow,hands,arrow,string,scene,spell:sigil.light.root,dispose(){
    dispose(root);string.material.dispose();
  }};
}
