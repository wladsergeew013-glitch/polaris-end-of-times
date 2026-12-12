import {T,node,tau} from './art.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>x*x*(3-2*x);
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
const slash=[
  // time / turn / reach / sweep / elbow / blade x y z / weight shift
  [0,0,-.24,-.14,-.27,-.32,-.4,.85,0],
  [.19,-.52,-.72,-.9,-1.12,-.86,.89,-.75,-.10],
  [.30,-.69,-1.14,-1.02,-.88,-1,.78,-.56,-.11],
  [.45,.24,-1.46,.01,-.16,.06,.02,1,.20],
  [.60,.83,-1.12,.83,-.47,.96,-.44,-.01,.31],
  [.71,.71,-.86,.94,-.65,.84,-.61,-.23,.24],
  [1,0,-.24,-.14,-.27,-.32,-.4,.85,0]
];
const thrust=[
  [0,0,-.24,-.14,-.27,-.32,-.4,.85,0],
  [.24,-.64,.21,-.19,-1.62,.08,.08,1,-.18],
  [.413,.36,-1.49,.18,-.07,-.12,.02,1,.34],
  [.56,.38,-1.47,.18,-.09,-.12,.02,1,.36],
  [.78,-.21,-.3,-.08,-1.14,.02,-.12,1,.07],
  [1,0,-.24,-.14,-.27,-.32,-.4,.85,0]
];
function sample(frames,t){
  let j=1;while(j<frames.length-1&&frames[j][0]<t)j++;
  const a=frames[j-1],b=frames[j],v=clamp((t-a[0])/(b[0]-a[0]));
  const k=.48*v+.52*ease(v);
  return a.map((f,i)=>f+(b[i]-f)*k);
}
export function animation({body,torso,head,legs,arms,cape,weapon,bow,dead}){
  const axis=new T.Vector3(0,1,0),aim=new T.Vector3(),q=new T.Quaternion();
  const [a,b]=arms,[l,r]=legs;
  torso.add(a,b);
  return function pose(t,run=0,swing=0,s={}){
    const phi=s.odometer!=null?s.odometer*(dead?4.7:3.58):t*9;
    const stride=Math.sin(phi)*run,load=Math.abs(stride);
    body.position.set(0,-load*.047,0);body.rotation.set(0,0,0);
    torso.rotation.set(dead?.13:run*.055,stride*.129+Math.sin(t*1.35)*.027,dead?.067*Math.sin(phi*.5):stride*.027);
    torso.position.y=Math.sin(t*2.7)*.009;
    head.rotation.set(dead?.19:.018*Math.cos(t*2),.059*Math.sin(t*1.563)-stride*.066,dead?-.19:.019*Math.cos(t));
    cape.rotation.x=Math.sin(t*3)*.035+run*.243;
    for(let i=0;i<2;i++){
      const side=i?1:-1,k=(i?-1:1)*stride;
      const flex=Math.pow(Math.max(0,-side*Math.cos(phi)),2)*run;
      legs[i].rotation.set(k*(dead?.47:.60)-.36*flex-.06,side*.11,side*.088);
      legs[i].joint.rotation.x=.11+flex*(dead?.87:1.04);
      arms[i].rotation.set(-k*.47-(dead?.67:.19),0,side*(dead?.31:.18),'YXZ');
      arms[i].joint.rotation.x=-.24-.45*run-(dead?.22:0);
    }
    const mode=s.mode||'blade',m=s.motion;
    if(weapon)weapon.visible=mode==='blade'&&!s.swim&&m?.kind!=='roll';
    if(bow)bow.visible=mode==='bow'&&!m&&!s.swim;
    aim.set(-.37,-.42,.84);
    if(s.ferry?.hauling){
      if(weapon)weapon.visible=false;
      if(bow)bow.visible=false;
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
    }else if(s.strike){
      const strike=s.strike,t=clamp(strike.t/strike.duration),sign=strike.side==='right'?-1:1;
      const [,turn,pitch,across,elbow,x,y,z,shift]=sample(strike.side==='front'?thrust:slash,t);
      torso.rotation.y=sign*turn;torso.rotation.x+=Math.max(0,shift)*.45;
      head.rotation.y=-sign*turn*.71;
      const f=Math.sin(t*Math.PI);
      a.rotation.set(pitch,0,sign*across+(sign<0?-.29+.19*f:0),'YXZ');a.joint.rotation.x=elbow;
      b.rotation.set(-.16+.63*f,-.2*f,.24+.53*f);b.joint.rotation.x=-.33-.96*f;
      aim.set(x*(sign<0?1-2*clamp(f*2):1),y,z);
      body.position.z=shift*.62;body.position.y-=f*.079;
      r.rotation.x-=.4*f;l.rotation.x+=.26*f;r.joint.rotation.x+=.46*f;
    }else if(s.guardTime>0){
      torso.rotation.y=-.34;torso.rotation.x=.097;
      a.rotation.set(-.69,.11,.44);a.joint.rotation.x=-1.24;
      b.rotation.set(-.77,0,-.42);b.joint.rotation.x=-1.08;aim.set(.86,.61,.05);
      r.rotation.x-=.34;r.joint.rotation.x+=.56;body.position.y-=.064;
    }else if(mode==='bow'&&bow){
      const f=s.charge||0;
      b.rotation.set(-.54-.94*f,.52*f,.13);b.joint.rotation.x=-.17;
      a.rotation.set(-.32-.33*f,0,-.73*f);a.joint.rotation.x=-.6-1.64*f;
      bow.rotation.z=1.23+.355*f;torso.rotation.y=-.61*f;
    }else if(mode!=='blade'){
      a.rotation.x=-.73-swing;b.rotation.x=-.89-swing;
    }else if(swing){
      a.rotation.x-=swing*1.26;a.rotation.z-=swing*.61;torso.rotation.y+=swing*.54;
      aim.set(-.44,.68,1);
    }
    if(weapon){
      q.copy(a.quaternion).multiply(a.joint.quaternion).invert();
      weapon.quaternion.setFromUnitVectors(axis,aim.normalize().applyQuaternion(q));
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
        const f=ease(clamp(v/.31))*ease(clamp((1-v)/.31)),angle=tau*(v-.067*Math.sin(v*tau)),h=body.scale.y*.91;
        body.rotation.set(angle,0,-.19*f,'ZXY');
        body.position.set(0,h*(1-Math.cos(angle))+.085*f,-h*Math.sin(angle));
        torso.rotation.x=.46*f;head.rotation.x=1.04*f;
        for(let i=0;i<2;i++){
          legs[i].rotation.x=-f*(1.91+i*.2);legs[i].joint.rotation.x=2.16*f;
          arms[i].rotation.set(-1.04*f,0,(i?1:-1)*.22);arms[i].joint.rotation.x=-1.66*f;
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
  };
}
