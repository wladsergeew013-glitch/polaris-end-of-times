import {T,node,tau} from './art.js';
import {collapse} from './collapse.js';
import {actionPlayer} from './motions.js';
import {duel,reachSolver} from './duel.js';
import {gaitLayer} from './gaits.js';
import {stunts} from './acrobatics.js';
import {spellcraft} from './spellcraft.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
// Keep the full sole rigid. Blend it into the lower leg above the instep.
export function hinge(parent,source,y){
  const g=source.geometry,p=g.getAttribute('position');
  const boot=y<-.4;
  const indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const k=ease(clamp((y+.072-p.getY(i))/.144));
    const ankle=boot?ease((-.729-p.getY(i))/.129):0;
    indices[4*i+1]=1;weights[4*i]=1-k;weights[4*i+1]=k-ankle;
    if(boot){indices[4*i+2]=2;weights[4*i+2]=ankle}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const limb=new T.SkinnedMesh(g,source.material),upper=new T.Bone(),lower=new T.Bone();
  source.removeFromParent();limb.add(upper);upper.add(lower);lower.position.y=y;
  const bones=[upper,lower];
  if(boot){
    const ankle=new T.Bone();
    ankle.position.set(0,-.813-y,0);lower.add(ankle);bones.push(ankle);parent.ankle=ankle;
  }
  limb.bind(new T.Skeleton(bones));
  limb.castShadow=limb.receiveShadow=true;limb.userData.single=true;
  parent.add(limb);
  const grip=node(lower,0,-y,0);
  parent.joint=lower;parent.grip=grip;
}
export function animation(rig){
  const {body,torso,head,legs,arms,cape,dead}=rig;
  rig.reach=reachSolver(rig);
  const gait=gaitLayer(rig);
  rig.plant=gait.plant;
  rig.conform=gait.conform;
  const fight=duel(rig),stunt=stunts(rig);
  let spell,fall,flinch,fallen=false;
  torso.add(...arms);
  return function pose(t,run=0,swing=0,s={}){
    body.rotation.set(0,0,0);
    if(fallen&&rig.weapon){
      rig.weapon.position.set(0,0,0);
      rig.weapon.quaternion.identity();
    }
    fallen=false;
    const {clip,stride,phase:phi,weight}=gait.ground(t,run,s);
    if(s.gait)run=Math.min(1,s.gait.pace/6.5)*weight;
    cape.rotation.x=Math.sin(t*3)*.035+run*.243;
    gait.arms(clip,weight);
    const mode=s.mode||'blade',m=s.motion;
    fight(t,run,stride,s,swing,clip);
    if(spell)spell.light.root.visible=false;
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
    }else if(mode!=='blade'&&mode!=='bow'&&!m&&!s.sheathed&&!s.swim&&!s.dreaming){
      torso.rotation.y+=swing*.241;
      spell??=spellcraft(rig,body,false);
      rig.magic.root=spell.light.root;
      spell.light.root.visible=true;spell.draw(s,t,swing);
    }
    if(s.recoil>0&&!s.swim&&!m){
      flinch??=actionPlayer();
      const f=flinch(dead?'Hit_B':'Hit_Chest',clamp(1-s.recoil));
      const hit=Math.sin(Math.PI*clamp(1-s.recoil));
      torso.quaternion.slerp(f.spine,hit*(s.strike?.13:.49));
      torso.rotation.x-=s.recoil*.146;head.rotation.x-=s.recoil*.246;
    }
    if(s.falling>0||s.emerge>0){
      fallen=true;fall??=collapse(rig);
      fall(s.falling||s.emerge,!!s.emerge);
    }else if(s.swim)gait.swim(t,run);
    else if(m)stunt(m);
    if(rig.waist)rig.waist.rotation.y=torso.rotation.y*.319;
    rig.blink?.(t,run,s.falling||0);
    rig.drape?.(t,run,torso.rotation.y,phi,m?.kind==='roll'?Math.sin(m.t/m.duration*Math.PI):0);
  };
}
