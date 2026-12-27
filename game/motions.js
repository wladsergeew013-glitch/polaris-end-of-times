// Joint directions in character space. No source body dimensions or root
// translation can override the actor's build or the gameplay collision sweep.
import {binary} from './binary.js';
import {T} from './art.js';
import {library} from './motion-data.js';
const bank=new Map();
export function lengthOf(id){return library[id][0]*.001}
const V=T.Vector3,Q=T.Quaternion;
const limb=()=>({upper:new V(),fore:new V(),palm:new Q(),thigh:new V(),shin:new V(),foot:new V()});
const columns=['upper','fore','palm','thigh','shin','foot'];
const norm=1/24000;
const temp=new V(),orientation=new Q();
export function actionPlayer(){
  const out={spine:new Q(),pelvis:new Q(),neck:new V(),stance:0,right:limb(),left:limb()};
  const sides=[out.right,out.left];
  let d,i,k;
  function vec(v){
    v.fromArray(d,i).lerp(temp.fromArray(d,i+50),k).normalize();i+=3;
  }
  function rotation(q){
    orientation.fromArray(d,i+50).normalize();q.fromArray(d,i).normalize().slerp(orientation,k);
    i+=4;
  }
  return (name,phase)=>{
    const [,count,bytes]=library[name];
    d=bank.get(name);
    if(!d){
      d=new Int16Array(binary(bytes).buffer);
      bank.set(name,d);
    }
    const p=Math.min(1,Math.max(0,phase))*(count-1),frame=Math.min(count-2,Math.floor(p));
    i=frame*50;k=p-frame;
    rotation(out.spine);rotation(out.pelvis);vec(out.neck);
    out.stance=(d[i]+(d[i+50]-d[i])*k)*norm;i++;
    for(const side of sides)for(const col of columns){
      if(col==='palm')rotation(side.palm);else vec(side[col]);
    }
    return out;
  };
}
