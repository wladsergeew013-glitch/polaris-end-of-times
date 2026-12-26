// The same foundry made the little ferry bells, the one above the
// crossing, and the great split bell pinned to its cradle on the ridge.
import {node,box,cyl,ball,tint,tau,bar,face} from './art.js';
import {finish,heat,fixture} from './joinery.js';
import {ring,beam,patch,horse} from './lodge.js';
import {height} from './world.js';
const bronze=0x9f6637,gold=0xd49d54,tar=0x302320,oak=0x6d432e,amber=0xa46939,slate=0x465968,
      iron=0x363539,red=0x8e362b,stone=0x7d7772;
export function bell(p,x,y,z,size=1,crack=false){
  const q=node(p,x,y,z);q.scale.setScalar(size);
  const section=[
    [.118,0],[.252,-.07],[.265,-.19],[.369,-.232],[.535,-.287],[.571,-.33],[.554,-.376],
    [.598,-.459],[.642,-.478],[.65,-.534],[.63,-.564],[.698,-1.03],[.772,-1.223],
    [.815,-1.26],[.857,-1.332],[.84,-1.346],[.997,-1.542],[1.08,-1.574],[1.08,-1.653],
    [.977,-1.675],[.84,-1.465],[.641,-1.083],[.484,-.554],[0,-.483]];
  const n=28;
  for(let i=0;i<section.length-1;i++){
    const [r,h]=section[i],[r2,h2]=section[i+1];
    patch(q,[3,4,8,12,16,17].includes(i)?gold:i>18?0x452e22:i===7?0x71503b:bronze,'metal',n,1,(u,t)=>{
      const a=u*tau,R=t?r2:r,v=i+t,broken=crack&&v>9&&v<22;
      const shift=broken?.072*Math.sin(v*1.692)+.022*(v-9):0;
      const gap=broken?.023*Math.max(0,8-Math.abs(18-v)):0;
      const theta=a+shift+gap*(.5-u);
      return [Math.sin(theta)*R,t?h2:h,Math.cos(theta)*R,u,t];
    });
  }
  for(let i=0;i<14;i++){
    const t=i*tau/14;
    const g=node(q,Math.sin(t)*.667,-.846,Math.cos(t)*.667);g.rotation.y=t;
    finish(box(g,tint(gold,i%2?.71:.8),0,0,.005,.154,.154,.027),'metal').rotation.z=.7854;
    finish(box(g,0x865937,0,0,.026,.097,.097,.027),'metal').rotation.z=.7854;
    finish(ball(g,gold,0,0,.039,.037),'metal');
    if(i%2===0)finish(box(g,0xc58943,0,-.026,0,.03,.441,.041),'metal').rotation.x=-.121;
  }
  for(let i of [-1,0,1])ring(q,bronze,.114*i,0,0,.189,.054).rotation.y=i?1.57:0;
  const tongue=node(q,0,-.331,0);
  finish(cyl(tongue,iron,0,-.789,0,.079,.063,1.58,8),'metal');
  finish(ball(tongue,0x544238,0,-1.456,0,.179,.221,.179,1),'metal');
  ring(tongue,0x896443,0,-1.784,0,.112,.031);
  return {q,tongue};
}
// Each tier is a concave, shingled skirt with separate ridge beams and
// a procession of carved gable ends silhouetted against the sky.
export function skirt(p,r,y,top,rise,cap=slate,count=8,deep=.23){
  const span=tau/count,angle=span*.5,cos=Math.cos(angle),sin=Math.sin(angle),length=Math.hypot(r-top,rise);
  for(let i=0;i<count;i++){
    const q=node(p);q.rotation.y=i*span;
    const point=(u,t,off=0)=>{
      const e=r*(1-t)+top*t-deep*4*t*(1-t)+off;
      return [(u*2-1)*sin*e,y+rise*t+.067*(1-t)*Math.cos(u*tau),e*cos,u*r*.746,t*length];
    };
    patch(q,cap,'tiles',4,7,point);
    for(let j=0;j<7;j++){
      const a=point(0,j/7),b=point(0,(j+1)/7);
      beam(q,j===0?amber:oak,a.slice(0,3),b.slice(0,3),.119);
    }
    beam(q,tar,point(0,0).slice(0,3),point(1,0).slice(0,3),.175,.189);
    beam(q,amber,[-r*sin,y-.09,cos*r],[r*sin,y-.09,cos*r],.061);
    if(r>2&&i%2===0)for(let k of [-1,1]){
      beam(q,oak,[0,y+.706,r*cos-.033],[k*.573,y-.178,r*cos+.156],.138,.19);
      beam(q,oak,[0,y+.706,r*cos-.033],[k*.573,y+.211,r*cos-.621],.141,.163);
      beam(q,oak,[k*.573,y-.178,r*cos+.156],[k*.573,y+.211,r*cos-.621],.136,.139);
      finish(face(q,tar,[[0,y+.706,r*cos-.03],[k*.573,y-.142,r*cos+.14],[0,y-.142,r*cos+.14]]),'pine');
      finish(face(q,cap,[[0,y+.706,r*cos-.03],[k*.573,y-.142,r*cos+.14],[k*.573,y+.211,r*cos-.621]]),'tiles');
      if(k>0)finish(box(q,0xf6e2bb,0,y+.178,r*cos+.118,.382,.382,.124),'rosette').rotation.z=.785;
    }
  }
}
function gutter(p,r,y,rails=1){
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    const q=node(p,0,y,0);q.rotation.y=a;
    const z=r*.925,w=r*.39;
    box(q,tar,0,0,z,2*w,.176,.212);
    finish(box(q,0xcaae88,0,-.001,z+.113,2*w,.161,.037),'knot');
    beam(q,oak,[-w,-.793,z-.52],[-w,.082,z],.138);
    box(q,oak,-w,.598,z,.135,1.211,.141);
    box(q,amber,0,.918,z,w*2,.128,.177);
    for(let j=1;j<9;j++){
      let m=box(q,j%2?oak:0x89502d,(j/4.5-1)*w,.477,z,.128,.857,.081);
      m.rotation.z=(j%2?1:-1)*.168;
    }
    if(i%2||!rails)continue;
    const g=node(q,0,0,z+.161);
    finish(box(g,red,0,-.213,0,.701,1.543,.059),'wool');
    finish(box(g,0xedc191,0,-.21,.037,.451,.451,.032),'rosette').rotation.z=.785;
    for(let k of [-1,1]){
      finish(box(g,gold,k*.317,-.213,.044,.024,1.543,.032),'metal');
      finish(face(g,red,[[k*.35,-.98,0],[0,-.98,0],[k*.35,-1.327,0]]),'wool');
    }
    fixture(q,0,1.343,z,.694);
  }
}
export function belfry(group,x,z,big=true){
  const p=node(group,x,height(x,z),z);
  if(!big)p.scale.set(.729,.652,.729);
  const h=big?6.632:5.82,R=big?2.287:2.08;
  finish(cyl(p,stone,0,h*.5-1.026,0,1.91,R,h+2.037,8),'slab').rotation.y=.3927;
  for(let i=0;i<8;i++){
    const q=node(p);q.rotation.y=i*tau/8;
    const d=R*.891;
    beam(q,oak,[.39*R,.024,d],[.719,h,1.758],.237);
    if(i===0){
      box(q,tar,0,1.176,d,1.516,2.685,.23);
      for(let k of [-1,1]){
        finish(box(q,0x8c9797,k*.316,1.102,d+.161,.611,2.137,.134),'shutter');
        for(let y of [.611,1.741])finish(box(q,iron,k*.318,y,d+.241,.483,.087,.042),'metal');
        ring(q,gold,k*.131,1.093,d+.265,.082,.021);
        fixture(q,k*.829,2.647,d+.28,.861);
      }
      finish(box(q,0xae8b61,0,2.43,d+.164,1.62,.242,.132),'knot');
    }
    for(let y of [2.83,3.126,h-.061])box(q,y===2.83?tar:oak,0,y,(d+.093)-(y/h)*(d-1.775),1.838,.181,.178);
    const wy=(3.126+h)*.5;
    box(q,tar,0,wy,1.911,.552,1.362,.281);
    finish(box(q,0xb36a2f,0,wy,2.066,.281,1.102,.089),'glass');
    box(q,oak,0,wy+.13,2.118,.375,.097,.108);
    for(let k of [-1,1]){
      beam(q,amber,[0,wy+.913,2.102],[k*.511,wy+.512,2.102],.119);
      box(q,oak,k*.244,wy,2.106,.108,1.275,.141);
    }
    const crown=big?4.279:3.328;
    const post=node(q,.804,h+.218,1.924);
    box(post,oak,0,crown*.5,0,.299,crown,.297);
    for(let j of [.371,1.011,crown-1.127,crown-.251]){
      box(post,j<1?tar:amber,0,j,0,.368,.159,.372);
    }
    beam(q,oak,[.804,h+crown-.886,1.924],[-.173,h+crown+.186,1.924],.164);
    beam(q,oak,[-.804,h+crown-.886,1.924],[.173,h+crown+.186,1.924],.164);
    box(q,amber,0,h+crown+.043,1.924,1.771,.241,.287);
  }
  const cap=h+(big?4.279:3.328);
  finish(cyl(p,0x6c4830,0,h,0,2.618,2.438,.388,8),'pine').rotation.y=.3927;
  gutter(p,2.59,h+.114,big);
  if(big){
    box(p,tar,0,cap-.26,0,4.307,.415,.518);
    bell(p,0,cap-.494,0,1.292);
    bar(p,bronze,[0,cap-2.831,0],[.468,h+.041,1.388],.043);
    skirt(p,3.351,cap+.141,1.03,2.136,slate);
    finish(cyl(p,oak,0,cap+2.36,0,1.089,1.172,.781,8),'pine').rotation.y=.3927;
    skirt(p,1.627,cap+2.714,.165,3.266,0x456470,8,.35);
  }else{
    skirt(p,3.16,cap+.184,.183,3.421,0x534449);
  }
  const k=cap+(big?6.104:3.619);
  finish(cyl(p,bronze,0,k+.561,0,.027,.077,1.78,8),'metal');
  finish(ball(p,gold,0,k+.206,0,.206,.258,.206,1),'metal');
  if(big){
    ring(p,gold,0,k+.893,0,.387,.051);
    beam(p,bronze,[-.595,k+.893,0],[.595,k+.893,0],.061);
    horse(p,0,k+1.516,0,.823,1,bronze);
    heat(p,0,h+1.3,1.89,false,1.05);
  }else{
    patch(p,red,'wool',9,1,(u,t)=>[1.87*u,k+1.397-.867*t+.129*u*Math.sin(5.7*u),Math.sin(u*6.4)*.226,u,t]);
  }
  return p;
}
