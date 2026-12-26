import {T,node,tau} from './art.js';
import {duel} from './duel.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
// Two bones per limb. Blend the sleeve or boot through the joint and carry
// anything in the hand with the forearm, including the orientation of the grip.
export function hinge(parent,source,y){
  const g=source.geometry,p=g.getAttribute('position');
  const indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const k=ease(clamp((y+.072-p.getY(i))/.144));
    indices[4*i+1]=1;weights[4*i]=1-k;weights[4*i+1]=k;
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const limb=new T.SkinnedMesh(g,source.material),upper=new T.Bone(),lower=new T.Bone();
  source.removeFromParent();limb.add(upper);upper.add(lower);lower.position.y=y;
  limb.bind(new T.Skeleton([upper,lower]));
  limb.castShadow=limb.receiveShadow=true;limb.userData.single=true;
  parent.add(limb);
  const grip=node(lower,0,-y,0);
  parent.joint=lower;parent.grip=grip;
}
export function animation(rig){
  const {body,torso,head,legs,arms,cape,dead}=rig;
  const fight=duel(rig);
  const [a,b]=arms,[l,r]=legs;
  torso.add(a,b);
  return function pose(t,run=0,swing=0,s={}){
    const phi=s.odometer!=null?s.odometer*(dead?3.78:2.62):t*9;
    const heft=ease(run),hurry=ease((run-.56)/.44);
    const stride=Math.sin(phi)*run,load=Math.abs(stride);
    body.position.set(Math.sin(phi+.29)*run*.022,-.019*heft-.04*heft*Math.cos(phi*2+.23)+.033*hurry,0);body.rotation.set(0,0,0);
    torso.rotation.set(dead?.073:run*.038,stride*.102+Math.sin(t*1.35)*.027,dead?.044*Math.sin(phi*.5):stride*.023);
    torso.position.set(0,Math.sin(t*2.7)*.008,0);
    head.rotation.set(dead?.19:.018*Math.cos(t*2),.059*Math.sin(t*1.563)-stride*.066,dead?-.19:.019*Math.cos(t));
    cape.rotation.x=Math.sin(t*3)*.035+run*.243;
    for(let i=0;i<2;i++){
      const side=i?1:-1,phase=phi+(i?Math.PI:0),sine=Math.sin(phase),push=Math.cos(phase);
      const gait=Math.min(1,run*1.45)*(dead&&i?.86:1);
      const recovery=Math.max(0,push),reach=Math.max(0,sine);
      const bend=.079+gait*(.11+.63*recovery**2+.23*reach+.42*hurry*Math.max(0,Math.cos(phase+.56))**2);
      legs[i].rotation.set(-sine*gait*(.46+.22*hurry)-.48*bend,side*(.115-.068*gait),side*(.077-.044*gait));
      legs[i].joint.rotation.x=bend;
      arms[i].rotation.set(sine*gait*.54+(dead?-.38:.082)-.197*hurry,0,side*(dead?.205:.126),'YXZ');
      arms[i].joint.rotation.x=-.188-.415*gait-.547*hurry-(dead?.219:0);
    }
    const mode=s.mode||'blade',m=s.motion;
    fight(t,run,stride,s,swing);
    if(s.ferry?.hauling){
      const a=s.ferry.rope*tau*3;
      torso.rotation.set(.25+.094*Math.cos(a),.12*Math.sin(a),0);
      body.position.y-=.077+.039*Math.cos(a);
      head.rotation.x=.18;
      for(let i=0;i<2;i++){
        const turn=a+i*Math.PI;
        arms[i].rotation.set(-1.09-.38*Math.cos(turn),0,i?-.26:.26);
        arms[i].joint.rotation.x=-.69-.49*Math.sin(turn);
        legs[i].rotation.x=-.27+i*.32;legs[i].joint.rotation.x=.47-i*.27;
      }
    }else if(mode!=='blade'&&mode!=='bow'&&!m){
      a.rotation.set(-.37-swing*.91,.15,-.201,'YXZ');a.joint.rotation.x=-.56-.19*swing;
      b.rotation.set(-.16-.24*swing,-.31,.27,'YXZ');b.joint.rotation.x=-.29-.67*swing;
      torso.rotation.y+=swing*.33;
    }
    if(s.recoil>0){torso.rotation.x-=s.recoil*.19;head.rotation.x-=s.recoil*.32}
    if(s.swim){
      body.rotation.x=1.05;body.position.set(0,.27+Math.sin(t*4)*.06,-.88);
      head.rotation.x=-.96;
      for(let i=0;i<2;i++){
        arms[i].rotation.set(0,0,(i?1:-1)*(1.55+1.29*Math.sin(t*4)));
        legs[i].rotation.x=(i?1:-1)*.35*Math.cos(t*7);
      }
    }else if(m){
      const v=clamp(m.t/m.duration),amount=Math.sin(Math.PI*v);
      if(m.kind==='roll'){
        // A tuck around one shoulder, with a low arc instead of a full-height pivot.
        const f=ease(v/.24)*ease((1-v)/.29),a=tau*ease((v-.055)/.89);
        const h=.923*body.scale.y,rad=.525*body.scale.y;
        body.rotation.set(a,-.205*f,-.327*f,'YXZ');
        const center=new T.Vector3(0,h,-.111*f).applyEuler(body.rotation);
        body.position.set(-center.x,h+(rad-h)*f+.127*Math.sin(Math.PI*v)-center.y,-center.z);
        torso.rotation.set(.072+.88*f,.213*f,-.139*f);
        torso.position.set(-.062*f,.39*f,-.671*f);
        head.rotation.x=.886*f;
        for(let i=0;i<2;i++){
          legs[i].rotation.x=-.06-f*(1.71+i*.32);legs[i].joint.rotation.x=.11+2.03*f;
          arms[i].rotation.set(-.08-(1.26+i*.23)*f,.22*f,(i?1:-1)*.177);arms[i].joint.rotation.x=-.233-1.42*f;
        }
      }else if(m.kind==='jump'){
        body.position.y=3.82*v*(1-v);torso.rotation.x=.23*amount;
        r.rotation.x=-1.26*amount;l.rotation.x=.31*amount;
        l.joint.rotation.x=r.joint.rotation.x=1.09*amount;
        a.rotation.z=-.96*amount;b.rotation.z=.92*amount;
      }else{
        body.position.y-=.17*amount;torso.rotation.z=.23*amount;l.rotation.z=-.55*amount;r.joint.rotation.x+=.84*amount;
      }
    }
    rig.blink?.(t,run);
    rig.drape?.(t,run,torso.rotation.y,phi,m?.kind==='roll'?Math.sin(m.t/m.duration*Math.PI):0);
  };
}
