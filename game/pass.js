import {person} from './figures.js';
import {flame} from './flame.js';
import {T,node,bar,cyl,ball,box,bake,face,tau} from './art.js';

const snow=0xb3c9e8,basalt=0x32395b,slate=0x57628b,brass=0xcd9250;
function patrol(scene,lit,i){
  const actor=person(scene,{fighter:lit,armor:true,cloth:lit?i%3===0?2:4:4,body:0,hair:i%4,skin:i%3,face:i%2?2:0,style:0,scout:!lit&&i%3!==0},lit?'human':'dead');
  const {root,arms}=actor;
  const shade=new T.Mesh(new T.CircleGeometry(.506,15),new T.MeshBasicMaterial({color:0x182446,transparent:true,opacity:.44}));
  shade.rotation.x=-1.63;shade.position.y=.018;root.add(shade);
  let burn,torch;
  if(lit){
    torch=node(arms[1].grip,0,-.619,.113);
    const handle=node(torch);
    cyl(handle,0x523221,0,.285,0,.043,.036,1.08);
    cyl(handle,brass,0,.762,0,.11,.08,.23);
    bake(handle,false);burn=flame(torch,0,.838,0,.724,1.03);
  }
  return (x,z,t,angle,distance)=>{
    root.position.set(x,-z*.06,z);root.rotation.y=angle;
    root.visible=z<12.5&&z> -21.2;
    if(!root.visible)return;
    actor.animate(t,.74,0,{odometer:distance+i*2.7});
    if(lit){
      arms[1].rotation.set(-.86,.06,.36);
      arms[1].joint.rotation.x=-.96;
      torch.quaternion.copy(arms[1].quaternion).multiply(arms[1].joint.quaternion).invert();
      burn(t+i*1.345);
    }else{
      actor.weapon.visible=false;
      actor.torso.rotation.x+=.107;
      actor.head.rotation.z+=.17*Math.cos(i*3.812);
    }
  };
}
export function mountainPass(sky){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.08,223),rocks=node(scene);
  let seed=8683;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  scene.fog=new T.FogExp2(0x697fba,.015);
  const dome=new T.Mesh(sky.geometry,sky.material);scene.add(dome);
  const moon=new T.DirectionalLight(0xcbe8ff,1.84);moon.position.set(13,17,-12);
  scene.add(new T.HemisphereLight(0xa6c8ff,0x443253,1.37),moon);
  const trail=z=>6.93+1.24*Math.sin(z*.272)+.54*Math.sin(z*.12);
  function bluff(x,y,z,r,h){
    const p=node(rocks,x,y,z);
    p.rotation.y=rng()*tau;
    cyl(p,rng()>.4?basalt:slate,0,h*.5-5,0,r*.58,r,h+9,6);
    cyl(p,snow,0,h-.31,0,r*.41,r*.621,.433,6);
    for(let j=0;j<3;j++)bar(p,0x99ccf5,[0,h-.424,r*(.38+j*.079)],[0,h-.98-rng(),r*(.39+j*.079)],.101,.012,4);
  }
  for(let i=0;i<58;i++){
    const x=(rng()-.5)*140,z=-33-rng()*40,h=9+rng()*21;
    cyl(rocks,basalt,x,h*.5-6,z,.13,11,h+6,7);
    cyl(rocks,snow,x,h*.83-3,z,.18,4,h*.34,7);
  }
  for(const side of [-1,1]){
    for(let j=-24;j<14;j++){
      const x=side*trail(j),u=side*trail(j+1),y=-j*.06;
      const a=[x-3.52,y,j],b=[x+3.52,y,j],c=[u+3.52,y-.06,j+1],d=[u-3.52,y-.06,j+1];
      face(rocks,j%3?0xa9bfdc:0xa7bad6,[a,c,b,a,d,c]);
      for(const sign of [-1,1]){
        bar(rocks,slate,[x+3.39*sign,y-.35,j],[u+3.39*sign,y-.41,j+1],.41);
        const point=x+(3.91+rng()*1.28)*sign;
        if(j%2===0)bluff(point,y-1.6,j,1.4+rng()*1.62,1.5+rng()*2.9);
        if(sign===side&&j%3===0){
          const h=3+3*rng();
          for(let k=0;k<4;k++)cyl(rocks,k%2?0x607491:0x25445e,point,y+h*(.27+k*.21),j,.035,(1-k*.19)*1.44,.48*h,7);
        }
      }
      for(let k=0;k<3;k++){
        const a=x+(rng()>.5?1:-1)*(2.37+rng()*.76);
        ball(rocks,rng()>.4?0x8597ae:snow,a,y,j+rng(),.13+rng()*.2,.154,.28);
      }
    }
    for(let i=0;i<12;i++)bluff(side*(15+rng()*6),-1,i*3-24,3+rng()*3.4,6+rng()*12);
    for(const k of [-1,1]){
      const x=side*trail(-22)+k*3.1;
      cyl(rocks,slate,x,3,-22,1.51,2,12,8);
      cyl(rocks,snow,x,9,-22,1.83,1.9,.441,8);
      cyl(rocks,basalt,x,11.7,-22,.05,1.67,5.6,8);
      box(rocks,brass,x,6.58,-20.47,.36,1.73,.256);
    }
    bar(rocks,basalt,[side*trail(-22)-3,7,-22],[side*trail(-22)+3,7,-22],.74);
  }
  for(let i=0;i<11;i++)bluff(.61*Math.sin(i),0,9-i*3.3,1.56+rng()*1.3,1.35+rng()*4.57);
  bake(rocks,false);
  const groups=[false,true].map(lit=>Array.from({length:lit?11:21},(_,i)=>patrol(scene,lit,i)));
  const light=Array.from({length:5},()=>{
    const l=new T.PointLight(0xff9828,14,5.6);scene.add(l);return l;
  });
  const flakes=new Float32Array(1500);
  for(let i=0;i<flakes.length;i++)flakes[i]=(rng()-.5)*34;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(flakes,3));
  const snowflakes=new T.Points(g,new T.PointsMaterial({color:0xd9eaff,size:.053}));scene.add(snowflakes);
  return (renderer,d)=>{
    const t=d.time;
    const pos=g.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setY(j,(200+j*13.53-1.2*t)%20-7);
    pos.needsUpdate=true;
    let index=0;
    groups.forEach((g,b)=>{
      const side=(d.enemy==='left'?-1:1)*(b?-1:1);
      g.forEach((move,i)=>{
        const distance=(t-d.looked)*1.034;
        const z=((distance+31.61-3.23*Math.floor(i/(b?1:2)))%35.53)-24.73;
        const x=trail(z)*side+(b?0:i%2?.61:-.61)+.21*Math.sin(i);
        move(x,z,t+i*5.31,Math.atan2(side*(trail(z+.36)-trail(z)),.36),distance);
        if(b&&z> -10.2&&z<6.1&&index<light.length){
          const l=light[index++];l.intensity=10+Math.cos(t*7+i);
          l.position.set(x+.52,2.1-.06*z,z+.73);
        }
      });
    });
    for(let i=index;i<light.length;i++)light[i].intensity=0;
    cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1.46?54:42;cam.updateProjectionMatrix();
    cam.position.set(.03*Math.sin(t),8.56,20.44);cam.lookAt(0,1.03+.041*Math.cos(t*1.6),-1.8);
    dome.position.copy(cam.position);renderer.render(scene,cam);
  };
}
