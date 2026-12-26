import {join} from './joinery.js';
import {flame} from './flame.js';
import {T,tau,node,box,ball,cyl,bar,face,bake,iron,brass,edge,hide,steel} from './art.js';
import {height,barrier,clamp} from './world.js';
import {windlass,bellPost,clinic} from './pier.js';
import {ferryPose} from './ferry.js';

const oak=0x66392b,pine=0xa0653a,cord=0xc39862,teal=0x22585a,planks=[0xac734d,0x966043,0xbf8458,0x8a583e,0x965336];
function keg(p,x,y,z,s=1){
  const k=node(p,x,y,z);k.scale.setScalar(s);
  cyl(k,oak,0,.224,0,.34,.28,.448,12);cyl(k,pine,0,.612,0,.275,.34,.349,12);
  for(const [h,r] of [[.098,.305],[.374,.352],[.695,.307]])cyl(k,iron,0,h,0,r,r,.061,12);
  cyl(k,cord,0,.797,0,.242,.242,.022,12);
}
function pier(scene,items){
  const deck=node(scene,31.825,.134,-7.92);
  for(const x of [-1.52,0,1.52])box(deck,oak,x,-.186,0,.23,.21,3.2);
  for(let i=0;i<13;i++){
    const z=(i-6)*.229;
    box(deck,planks[i%5],.034*Math.cos(i),-.068,z,3.51+.055*Math.sin(i),.134,.223);
    for(const x of [-1.52,1.52])cyl(deck,iron,x,0,z,.021,.022,.008,6);
  }
  for(const x of [-1.67,1.67])for(const z of [-1.34,.86]){
    cyl(deck,oak,x,-.41,z,.112,.154,1.89,9);
    cyl(deck,pine,x,.52,z,.103,.119,.067,9);
    for(let i=0;i<4;i++)cyl(deck,cord,x,.226+i*.047,z,.134,.136,.045,10);
    barrier(31.825+x,-7.92+z,.105,true);
  }
  keg(deck,-1.34,0,.17,.89);barrier(30.485,-7.75,.28,true);
  for(let i=0;i<4;i++){
    const coil=new T.Mesh(new T.TorusGeometry(.24+i*.024,.022,5,16),new T.MeshStandardMaterial({color:cord}));
    coil.rotation.x=1.57;coil.position.set(-1.03,.024+.023*i,-.77);coil.userData.single=true;deck.add(coil);
  }
  join(deck);
  const win=items.winch,base=node(win),spool=node(win,0,.808,0);
  for(const side of [-1,1]){
    const x=side*.314;
    box(base,oak,x,.426,0,.14,.852,.224);
    box(base,pine,x,.079,0,.207,.158,.792);
    box(base,iron,x,.814,0,.16,.18,.263);
    for(const sign of [-1,1])bar(base,pine,[x,.077,.32*sign],[x,.6,0],.062);
    bar(spool,brass,[x*.72,0,0],[x*.86,0,0],.242);
  }
  bar(spool,iron,[-.54,0,0],[.51,0,0],.078);
  for(let i=0;i<9;i++)bar(spool,i%2?cord:0xac774a,[-.22+i*.049,0,0],[-.17+i*.049,0,0],.164);
  for(let i=0;i<8;i++){
    const point=(a,r)=>[-.457,r*Math.sin(a*tau/8),r*Math.cos(a*tau/8)];
    bar(spool,pine,point(i,.03),point(i,.426),.035);
    bar(spool,oak,point(i,.41),point(i+1,.41),.056);
    if(i===2)bar(spool,brass,point(i,.41),[-.74,.41,0],.048);
  }
  barrier(windlass.x,windlass.z,.32,true);
  join(base);join(spool);
  const frame=node(items.watchbell),bell=node(items.watchbell,0,2.1,0);
  for(const side of [-1,1]){
    const x=.61*side;
    box(frame,oak,x,1,0,.135,2.34,.16);
    for(const h of [.3,1.9,2.18])box(frame,brass,x,h,0,.154,.087,.178);
    bar(frame,pine,[x,1.52,0],[x*.3,2.19,0],.069);
    bar(frame,oak,[x*1.52,2.06,0],[0,2.635,0],.104);
    box(frame,teal,x*.76,2.42,0,1.23,.139,1.02).rotation.z=-side*.51;
    box(frame,brass,x*.76,2.39,.513,1.21,.06,.044).rotation.z=-side*.51;
    barrier(bellPost.x+x,bellPost.z,.1);
  }
  box(frame,pine,0,2.154,0,1.91,.182,.2);
  cyl(bell,iron,0,-.165,0,.057,.058,.33);
  for(const [h,a,b,d] of [[.34,.11,.217,.138],[.536,.212,.274,.303],[.729,.258,.359,.133],[.812,.35,.385,.066]])
    cyl(bell,0xb36a2d,0,-h,0,a,b,d,16);
  for(const [h,r] of [[.295,.178],[.43,.234],[.637,.283],[.796,.376]])cyl(bell,edge,0,-h,0,r,r,.031,16);
  ball(bell,iron,0,-.871,0,.088);
  bar(bell,cord,[0,-.86,0],[0,-1.56,.053],.021);
  ball(bell,pine,0,-1.56,.053,.069,.11,.069);
  join(frame);join(bell);
  const tag=items.tag;
  cyl(tag,brass,0,.063,0,.138,.139,.058,9);box(tag,teal,0,.097,0,.036,.012,.2);
  box(tag,teal,0,.099,0,.139,.012,.037);bake(tag);
  return {spool,bell};
}
function hull(scene){
  // The frames flare out at the gunwale and rise again at both ends.
  const boat=node(scene),timber=node(boat);
  const ribs=[[-2.81,.062,.5],[-2.27,.64,.19],[-1.42,.97,.061],[0,1.04,0],[1.54,.935,.025],[2.39,.64,.164],[2.61,.564,.258]];
  for(let i=1;i<ribs.length;i++){
    const point=(j,k,side)=>{
      const [x,width,lift]=ribs[j];
      return [x*(.861+.139*k),-.31+1.068*k+lift*k,side*width*(.51+.49*k)];
    };
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const a=point(i-1,j/7,side),b=point(i,j/7,side),c=point(i,(j+1)/7,side),d=point(i-1,(j+1)/7,side);
        face(timber,[hide,oak,0x6a392a,0x794133,0x95553b,teal,0x27696a][j],[a,b,c,a,c,d]);
        bar(timber,j===6?cord:j===4?brass:oak,d,c,j===6?.062:.015);
      }
      bar(timber,oak,point(i,.31,side),point(i,1,side),.061);
      ball(timber,brass,...point(i,.92,side),.052);
    }
  }
  box(timber,oak,2.423,.411,0,.15,1.05,1.228).rotation.z=-.31;
  for(let i=0;i<18;i++)box(timber,planks[i%5],i*.262-2.21,.517,0,.252,.106,i<3?1.13+i*.17:i>14?1.52-(i-14)*.09:1.75);
  for(const x of [-1.37,1.57])box(timber,oak,x,.82,0,.374,.112,1.865);
  keg(timber,1.67,.88,-.43,.8);keg(timber,1.08,.57,.46,.74);
  // Bent ash hoops, weathered oilcloth and rope ties over the cargo.
  const ribsAt=[.43,1.17,1.87];
  for(let i=0;i<ribsAt.length;i++){
    const arch=(v,j)=>[ribsAt[v],.76+1.52*Math.sin(Math.PI*j/10)-(v===1?.108:0),Math.cos(Math.PI*j/10)*(v===2?.82:.962)];
    for(let j=0;j<10;j++){
      const a=arch(i,j),b=arch(i,j+1);
      bar(timber,i===1?cord:oak,a,b,i===1?.023:.048);
      if(!i)continue;
      const c=arch(i-1,j+1),d=arch(i-1,j);
      face(timber,j===2||j===7?0xc68853:j%2?0x72362c:0x893e30,[a,b,c,c,d,a]);
    }
  }
  // The prow is carved in the shape of the ferryman's water bird.
  const neck=[[-2.48,.46,0],[-2.788,1.13,0],[-2.714,1.57,0],[-2.51,1.822,0],[-2.241,1.776,0]];
  for(let i=1;i<neck.length;i++)bar(timber,i===3?brass:oak,neck[i-1],neck[i],.17-i*.009,.161-i*.009,9);
  ball(timber,pine,-2.36,1.858,0,.261,.181,.178,1);
  bar(timber,brass,[-2.234,1.834,0],[-1.91,1.72,0],.1,.017);
  for(const side of [-1,1]){
    ball(timber,edge,-2.306,1.91,.152*side,.052);
    for(let i=0;i<3;i++)bar(timber,i===1?brass:pine,[-2.61,1.04,.126*side],[-2.17+i*.17,1.31-i*.145,(.344+i*.104)*side],.074,.016);
  }
  cyl(timber,iron,-1.94,1.123,0,.038,.071,.977);
  cyl(timber,brass,-1.94,1.628,0,.279,.153,.144,10);
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    bar(timber,brass,[-1.94+.23*Math.cos(a),1.649,.23*Math.sin(a)],[-1.94+.315*Math.cos(a),1.94,.315*Math.sin(a)],.046,.009);
  }
  bar(timber,oak,[1.82,1.355,-.4],[3.57,-.143,.578],.063);
  bar(timber,pine,[3.058,.292,.286],[3.773,-.301,.704],.121,.181);
  join(timber);
  return boat;
}
function infirmary(scene){
  const stall=node(scene,clinic.x,height(clinic.x,clinic.z),clinic.z);
  for(const side of [-1,1]){
    for(const z of [-.57,.82]){
      cyl(stall,oak,side*1.22,1,z,.047,.085,2.51);
      cyl(stall,brass,side*1.22,2.17,z,.084,.085,.133);
    }
    const a=side*1.54;
    face(stall,side===1?0xefe1b1:0xddc395,[[0,2.81,-.83],[a,2.192,-.83],[a,2.192,1.08],[0,2.81,-.83],[0,2.81,1.08],[a,2.192,1.08]]);
    bar(stall,oak,[0,2.76,1.073],[a,2.15,1.073],.054);
    box(stall,teal,a,2.115,.12,.046,.202,1.93);
  }
  bar(stall,oak,[0,2.75,-.9],[0,2.75,1.2],.062);
  box(stall,teal,0,.81,.799,2.32,.132,.52);
  box(stall,0xe8cfa0,.61,.877,.799,.887,.031,.531);
  for(const x of [-.98,.98])box(stall,oak,x,.404,.78,.101,.818,.452);
  for(let i=0;i<5;i++){
    const x=i*.215-1,h=.128+.081*Math.sin(i*2);
    const c=[0x46aa95,0xb55d33,0x748f48,0x9b6db9,0x4c958c][i];
    ball(stall,c,x,.895+h,.8,.099,h,.093,1);
    cyl(stall,c,x,.93+2*h,.8,.04,.055,.118);
    cyl(stall,cord,x,1.004+2*h,.8,.038,.038,.042);
  }
  for(const x of [.51,.68,.85])bar(stall,0xffefcf,[x,.97,.66],[x,.97,.92],.08);
  for(const x of [-1.11,-.93,-.781,.938,1.111]){
    const y=2.403-.19*Math.abs(x);
    bar(stall,cord,[x,y+.26,1.06],[x,y,1.06],.014);
    for(let i=0;i<6;i++)bar(stall,i%2?0x8cad4c:0x547538,[x,y,1.06],[x+.117*Math.cos(i),y-.196-.059*Math.sin(i*3),1.06+.097*Math.sin(i)],.019,.044);
  }
  const sign=node(stall,0,2.419,1.154);
  cyl(sign,teal,0,0,0,.245,.245,.042,8).rotation.x=1.57;
  for(let i=0;i<4;i++)box(sign,edge,0,0,.034,.048,.409,.026).rotation.z=i*.7854;
  join(stall);return stall;
}
function glowMap(){
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const r=Math.hypot((i%64)-31.5,(i>>6)-31.5)/32;
    pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**2.1)],i*4);
  }
  const map=new T.DataTexture(pixels,64,64);map.needsUpdate=true;return map;
}
function signal(parent,x,y,z,map){
  const g=node(parent,x,y,z);
  const lens=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,transparent:true,opacity:.77,depthWrite:false}));
  g.add(lens);
  const fire=flame(g,0,-.297,0,.713,.88);
  const light=new T.PointLight(0xffaf52,4.7,6);
  g.add(light);
  return (t,tint)=>{
    const pulse=.98+.055*Math.sin(t*5)+.028*Math.cos(t*11);
    lens.material.color.set(tint);lens.scale.set(2.93,3.54,1).multiplyScalar(pulse);
    fire(t,pulse,tint===0x3fe6ff);
    light.color.set(tint);light.intensity=pulse*7.7;
  };
}
export function harbor(scene,items){
  const {spool,bell}=pier(scene,items),boat=hull(scene),stall=infirmary(scene),map=glowMap();
  const lamp=node(items.lamp),beacon=signal(lamp,0,2.143,0,map),fire=signal(boat,-1.94,1.96,0,map);
  const ward=signal(stall,-1.195,1.64,.953,map);
  const rope=node(scene),axis=new T.Vector3(0,1,0),tip=new T.Vector3(),start=new T.Vector3(),vec=new T.Vector3();
  for(let j=0;j<12;j++)cyl(rope,j%2?cord:0xac774a,0,0,0,.026,.026,1,6);
  const mist=node(scene);
  for(let i=0;i<22;i++){
    const cloud=new T.Sprite(new T.SpriteMaterial({map,color:i%2?0x7ec5d5:0xb8cdda,transparent:true,depthWrite:false}));
    cloud.scale.set(7+3*(i%3),1.95+i%5*.47,1);mist.add(cloud);
  }
  const foam=node(scene);
  for(let j=0;j<25;j++)bar(foam,0x8dded8,[-.11,0,0],[.186,0,0],.014,.006,4);
  return (s,t,n)=>{
    const f=s.ferry,p=ferryPose(s),tied=f.rope===1,lit=f.purified||!f.deadline;
    stall.visible=f.phase==='clinic';if(stall.visible)ward(t,0xff9f38);
    lamp.visible=!!s.flags.lit;if(lamp.visible)beacon(t,0xff9b37);
    boat.visible=p.visible;boat.position.set(p.x,-.485+.041*Math.sin(t*1.76),p.z);
    boat.rotation.x=.021*Math.sin(t*1.8);boat.rotation.z=.017*Math.cos(t*2.39);
    if(p.visible)fire(t,lit?0xffad37:0x3fe6ff);
    spool.rotation.x=-tau*3*f.rope;
    const since=s.seconds-(f.rang??-10);
    bell.rotation.x=.74*Math.sin(6.6*since)*Math.exp(-1.04*since);
    rope.visible=p.visible&&f.phase!=='lost';
    if(rope.visible){
      const x=windlass.x,y=.953,z=windlass.z;
      start.set(x,y,z);
      rope.children.forEach((v,i)=>{
        const k=(i+1)/12;
        tip.set(x+(p.x+1.29-x)*k,y+(.352-y)*k-(f.hauling?.075:tied?.213:.42)*Math.sin(Math.PI*k),z+(p.z+.967-z)*k);
        vec.subVectors(tip,start);v.position.lerpVectors(tip,start,.5);v.scale.y=vec.length()+.01;
        v.quaternion.setFromUnitVectors(axis,vec.normalize());start.copy(tip);
      });
    }
    foam.visible=boat.visible;foam.position.set(p.x,-.459,p.z);
    if(foam.visible)foam.children.forEach((v,i)=>{
      const u=(i*.417+t*(f.hauling||p.t<1?.52:.16))%1;
      v.position.set(u*5.96-2.6,.01,(i%2?1:-1)*(.49+.74*Math.sin(u*2.65)+.06*Math.sin(i*2+t*3)));
      v.scale.y=.126+.683*Math.sin(u*3.14);v.rotation.y=(i%2?1:-1)*(.43-u*.62);
    });
    mist.visible=Math.abs(s.x-34)<50&&Math.abs(s.z+12)<36&&(n>.21||!!f.deadline||f.phase==='lost'&&p.visible);
    if(mist.visible)mist.children.forEach((v,i)=>{
      const x=14+((i*11.53-t*.51)%40+40)%40;
      v.position.set(x,-.048+.173*Math.sin(i+t*.57),-13.53+1.43*Math.cos(i*13.8));
      v.material.opacity=(f.deadline?.71:.346)*clamp(Math.min(x-14,54-x)/5,0,1);
    });
  };
}
