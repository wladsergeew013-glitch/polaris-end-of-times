import {T} from './art.js';
import {actionPlayer} from './motions.js';
import {lume} from './runes.js';

// The pose defines two different hand targets. Raising the palm gathers
// the spell while the opposite shoulder counterbalances the push.
export function spellcraft({hands,reach},parent,first){
  const light=lume(parent,first);
  const target=new T.Vector3(),palm=new T.Vector3(),travel=new T.Vector3(),side=new T.Vector3();
  const elbow=new T.Vector3(),hint=new T.Vector3();
  const basis=new T.Matrix4(),q=new T.Quaternion(),send=new T.Quaternion(),offset=new T.Vector3();
  function orient(dst,sign){
    palm.addScaledVector(travel,-palm.dot(travel)).normalize().multiplyScalar(-sign);
    travel.negate();
    side.crossVectors(palm,travel).normalize();
    dst.setFromRotationMatrix(basis.makeBasis(palm,travel,side));
  }
  const play=actionPlayer(),release=actionPlayer();
  return {light,draw(s,t,wave){
    const chain=+(s.mode==='chain'),frost=+(s.mode==='frost'),heat=+(s.mode==='spark');
    const prep=play('Ranged_Magic_Raise',.423+.135*Math.sin(t*1.21));
    const strike=release('Ranged_Magic_Shoot',.06+wave*.29);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,k=i?'left':'right';
      const a=prep[k],b=strike[k];
      elbow.lerpVectors(a.upper,b.upper,.85*wave);
      hint.lerpVectors(a.fore,b.fore,.85*wave);
      const pulse=.007*Math.sin(t*2.7+.61*i);
      const shove=wave*(i?.46+.31*chain:.93);
      if(i){
        hands[i].pose('loose','spell',.39+.32*chain+.27*shove);
        target.set(.259-.088*shove-.048*chain,-.231+.114*shove+.046*chain+pulse,.375+.058*shove+.049*frost);
      }else{
        hands[i].pose('reach','spell',.24+.19*frost+.081*Math.sin(t*2)+.41*shove);
        target.set(-.22+.154*shove+.024*chain,-.211+.13*shove+.025*frost+pulse,.397+.143*shove+.027*chain);
      }
      if(!first){
        target.x+=sign*(.063-.039*shove);
        target.y+=1.46;
        target.z-=.072;
      }
      target.addScaledVector(elbow,.03).addScaledVector(hint,.025);
      // The centre fingers point forwards and then rise as the palm turns
      // towards the target. Right and left hands have opposite palm axes.
      travel.set(-sign*.484,.128+.07*heat,.93).normalize();
      palm.set(-sign*(.46+.33*chain),.77,.06).normalize();
      orient(q,sign);
      travel.set(-sign*.328,.7+.07*heat,.568).normalize();
      palm.set(-sign*(.553+.25*chain),.22,1.27).normalize();
      orient(send,sign);
      q.slerp(send,shove);
      offset.copy(hands[i].socket.position).applyQuaternion(q);
      target.sub(offset);
      reach(i,target.x,target.y,target.z,0,0,0,1,q,.46,elbow,.44);
    }
    light.hover(t,s.mode,wave,hands[0].hand);
    const time=s.cast?.mode===s.mode?s.seconds-s.cast.at:-1;
    if(time>=.066&&time<.42){
      const fade=1-T.MathUtils.smoothstep(time,.066,.132)+T.MathUtils.smoothstep(time,.282,.42);
      light.root.scale.multiplyScalar(fade);
      light.root.visible=fade>.003;
    }
  }};
}
