import {snowdrop} from './traces.js';
import {flourTrail} from './hunt.js';
import {cottage as house,copper,hearth,anvils} from './village.js';
import {resetSeed,T,tau,rand,pick,tint,node,mesh,ball,box,cyl,bar,face,bake,brass,edge,hide,iron,steel,cloths} from './art.js';
import {harbor} from './harbor.js';
import {makeRiver} from './river.js';
import {works} from './works.js';
import {ground,height,blocked,riverZ,resetBarriers,buildings,pathDistance,objects,clamp,regions,barrier,bridges} from './world.js';
const timber=0x5b3529,wood=0x995032,plaster=0xf5c679,stone=0x7d7981,tiles=[0x235473,0x337476,0xae4731,0x3c465e];
function place(parent,x,z,a=0){const p=node(parent,x,height(x,z),z);p.rotation.y=a;return p}
function terrain(scene){
  // Finer mesh in town, coarser rings out to the watershed.
  function axis(n,m){
    const a=[];
    for(let i=n;i< -50;i+=2)a.push(i);
    for(let i=-100;i<100;i++)a.push(i*.5);
    for(let i=50;i<=m;i+=2)a.push(i);
    return a;
  }
  const X=axis(-276,276),Z=axis(-270,188),nx=X.length,coords=[],colors=[],indices=[];
  for(let j=0;j<Z.length;j++)for(let i=0;i<nx;i++){
    const x=X[i],z=Z[j],d=pathDistance(x,z)+(rand()-.5)*.51;
    const meadow=Math.sin(x*.49+Math.sin(z*.39))+Math.sin(z*.49+x*.3)+rand()*.65;
    const co=new T.Color(meadow>1.3?0x94a53b:meadow<-.45?0x598338:0x7d9835);
    const mix=(color,t)=>co.lerp(new T.Color(color),clamp(t,0,1));
    const ax=x+11*Math.sin(z*.097)+4*meadow,az=z+9*Math.sin(x*.085)+meadow*3;
    mix(0xc1ac40,(az-46)/41);
    mix(0x9b6b44,(-ax-66)/47);
    if(z< -11){
      mix(0x468274,(-z-11)/13);
      mix(0xa7653a,(ax-59)/41);mix(0x177566,(-ax-52)/48);
      mix(0x607783,(-az-79)/52);mix(0xb4ccd6,(-az-124)/48);
    }
    if(Math.abs(z-riverZ(x))<4.4)co.set(0xa9a090);
    else co.lerp(new T.Color(z< -145?0x777e87:0xb08051),clamp((Math.max(Math.abs(x),Math.abs(z))>43?4.7:2.55)-d,0,1));
    co.multiplyScalar(.84+rand()*.3);
    coords.push(x,ground(x,z),z);colors.push(co.r,co.g,co.b);
    if(i>0&&j>0){const k=j*nx+i;indices.push(k-nx-1,k-1,k,k,k-nx,k-nx-1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.98});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 land;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nland=position;');
    shader.fragmentShader='varying vec3 land;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=land.xz;
      float v=.045*sin(q.x*4.+sin(q.y*11.))+.029*cos(q.y*12.+sin(6.*q.x))+.035*sin(q.y*62.+sin(70.*q.x));
      diffuseColor.rgb*=1.+v*(1.-smoothstep(8.,30.,length(land-cameraPosition)));
    `);
  };
  const m=new T.Mesh(g,mat);m.receiveShadow=true;scene.add(m);
}
function tower(group,x,z,big){
  const p=place(group,x,z),h=big?10:4.7;
  if(big)p.scale.set(1.15,1.12,1.15);
  cyl(p,stone,0,h*.32-.4,0,1.55,2.22,h*.64+.8,8);
  for(let i=0;i<8;i++){
    const q=node(p);q.rotation.y=i*tau/8;
    box(q,timber,0,h*.693,1.675,.25,h*.598,.248);
    box(q,0x39464d,0,h*.353,1.816,.287,1.25,.148);
    box(q,tint(stone,.9),0,h*.632,1.955,.399,.523,.398);
    if(big&&i%2===0){
      box(q,0x166484,0,h*.488,1.963,.836,2.236,.113);
      box(q,edge,0,h*.5,2.035,.371,.371,.042).rotation.z=.785;
    }
  }
  for(const y of [.18,h*.604,h*.974])cyl(p,timber,0,y,0,2.15,2.22,.366,8);
  cyl(p,brass,0,h*.823,0,.52,.925,h*.206,12);
  cyl(p,edge,0,h*.72,0,.964,1.17,.224,12);
  ball(p,timber,0,h*.701,0,.23);
  for(let j=0;j<6;j++)cyl(p,tint(tiles[0],1+j*.12),0,h+.28+j*.65,0,2.206-j*.414,2.785-j*.438,.832,8);
  bar(p,brass,[0,h+3.634,0],[0,h+5.416,0],.127,.05);
  ball(p,edge,0,h+4.282,0,.259);
  face(p,0xb32e28,[[0,h+5.29,0],[2.12,h+4.953,0],[0,h+4.569,0]]);
}
// Hide whole crowns between the boom and the hero. A fragment cutout
// would leave isolated triangles apparently suspended above the road.
const woods=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98,flatShading:true});
const viewDepth={value:0};
woods.onBeforeCompile=shader=>{
  shader.uniforms.viewDepth=viewDepth;
  shader.vertexShader='uniform float viewDepth; attribute vec4 crown;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    if(crown.w>0. && viewDepth>0.){
      vec3 center=(viewMatrix*vec4(crown.xyz,1.)).xyz;
      if(center.z<1.6 && center.z>-viewDepth-.34 && abs(center.x)<crown.w+.27 && center.y<1.72)gl_Position=vec4(3.,3.,3.,1.);
    }`);
};
function bakeTrees(group){
  let n=0;
  group.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count});
  const data=new Float32Array(4*n);
  let i=0;
  group.traverse(o=>{
    if(!o.isMesh)return;
    const size=o.geometry.attributes.position.count,p=o.parent,scale=p.scale.x;
    if(p.userData.fir&&o.userData.single){
      for(let j=i;j<i+size;j++){
        data[4*j]=p.position.x;data[4*j+1]=p.position.y+scale*1.23;
        data[4*j+2]=p.position.z;data[4*j+3]=scale*2.23;
      }
    }
    i+=size;
  });
  bake(group);
  if(!group.children[0])return;
  group.children[0].material=woods;
  group.children[0].geometry.setAttribute('crown',new T.BufferAttribute(data,4));
}
function fir(t,c,snow,close){
  t.userData.fir=true;
  const n=close?18:12,k=close?5:4;
  for(let j=0;j<k;j++){
    const y=1.81+j*4.54/k,w=2.14-j*(1.55/k),h=j===k-1?2.45:1.72;
    const pos=[],v=[.072*Math.sin(j),y+h,0];
    const branch=i=>{
      const a=i*tau/n+1.43*j;
      const f=1+.088*Math.sin(i*31.42+j*712)+.089*Math.sin(i*15+j*89)-(i%2?.21:0);
      return [Math.sin(a)*f*w,y+(i%2?.34:0)+.29*Math.sin(a*4+j*.47),Math.cos(a)*f*w];
    };
    for(let i=0;i<n;i++){
      const a=branch(i),b=branch((i+1)%n);
      pos.push(a,b,v,a,[0,y+.34,0],b);
    }
    const col=snow&&j>0?0xc1d4de:tint(c,.73+j*.154);
    face(t,col,pos);
    if(close)for(let i=0;i<n;i+=2){
      const a=branch(i);
      face(t,tint(col,1.18),[[a[0]*.63,a[1]+.58,a[2]*.63],[a[0]*1.09,a[1]-.12,a[2]*1.09],branch((i+1)%n)]);
    }
  }
}
function tree(p,x,z,scale,pine,local=false){
  if(!local)barrier(x,z,.405*scale);
  const t=local?node(p):place(p,x,z,rand()*tau);
  t.scale.setScalar(scale);
  cyl(t,0x56372e,0,1.678,0,.157,.427,4.031,7);
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    bar(t,0x65402c,[0,.64,0],[Math.cos(a)*.727,-.12,Math.sin(a)*.727],.209,.09);
  }
  if(pine){
    const c=pick([0x1c5546,0x205d56,0x1a4b49,0x356744]);
    fir(t,c,false,true);
  }else{
    const c=pick([0xe56921,0xee9226,0xf5b72b,0xb54a25,0x92b838]);
    for(let j=0;j<6;j++){
      const a=j*tau/5,x=Math.sin(a)*(j===5?0:1.381),z=Math.cos(a)*(j===5?0:1.381),y=3.56+j*.322;
      bar(t,timber,[0,1.75,0],[x,y,z],.24,.088);
      ball(t,tint(c,.68+j*.136),x,y,z,1.935,1.607,1.788,1);
    }
  }
}
function lantern(p,x,z,a=0){
  const g=place(p,x,z,a);
  cyl(g,timber,0,1.51,0,.085,.141,3.456,7);
  cyl(g,brass,0,3.23,0,.108,.122,.138);
  box(g,wood,.37,2.97,0,1.397,.127,.148);
  bar(g,timber,[0,2.211,0],[.57,2.934,0],.071);
  box(g,iron,.887,2.719,0,.055,.491,.055);
  cyl(g,0xffc448,.887,2.427,0,.187,.142,.451,6);
  cyl(g,iron,.887,2.691,0,.04,.282,.242,6);
  cyl(g,iron,.887,2.137,0,.207,.079,.161,6);

}
function goods(p,x,z){
  const g=place(p,x,z,rand()*3);
  for(let i=0;i<3;i++){
    const v=i*.67;
    cyl(g,i%2?wood:hide,v,.416,0,.303,.327,.87,10);
    for(let y of [.126,.651])cyl(g,iron,v,y,0,.343,.337,.085,10);
    cyl(g,0xcd8650,v,.86,0,.298,.301,.067,10);
  }
}
function wilds(scene){
  for(let x of [-136,129]){
    const bridge=node(scene);
    for(let i=0;i<27;i++){
      const z=-16+i*.386;
      box(bridge,i%2?wood:hide,x,height(x,z)-.085,z,3.98,.2,.39);
      if(i%4===0)for(let k of [-1,1])cyl(bridge,wood,x+k*1.94,.634,z,.118,.139,1.56);
    }
    bake(bridge);
  }
  for(let j=1;j<regions.length;j++){
    if(j===9||j===11)continue;
    const [,x,z]=regions[j],cluster=node(scene);
    for(let k=0;k<8;k++){
      const a=k*tau/8,u=x+Math.sin(a)*15,v=z+Math.cos(a)*15;
      if(pathDistance(u,v)<4.4)continue;
      const p=place(cluster,u,v,a+Math.PI);
      if([1,3,6,7].includes(j)){
        house(cluster,[u,v,6.6,5.6,a+Math.PI,j===3?3:j===1?2:0]);barrier(u,v,4.1);
        if(j===1){cyl(p,iron,3,4,0,.751,1.234,11);cyl(p,0xf98020,3,9.5,0,.537,.729,.279)}
        if(j===3)for(let l=0;l<4;l++)box(p,timber,l-1.6,2.4,3.12,.33,5.2,.25).rotation.z=.28;
      }else if(j===2){
        cyl(p,0xeed4a1,0,4,0,.58,1.36,9,10);
        for(let l=0;l<5;l++)cyl(p,0x337880,0,8.7+l*1.42,0,.15,3.2-.44*l,3.94,9);
        bar(p,brass,[0,13,0],[0,18,0],.18,.025);barrier(u,v,1.33);
      }else if(j===4){
        cyl(p,hide,0,2.3,0,.23,4.39,5.673,9);
        for(let l=-1;l<=1;l++)bar(p,0xffdaa4,[l*3.745,0,1.57],[-l*.948,7.83,0],.134,.063);
        box(p,0xb63323,0,6.432,0,2,.872,.09);barrier(u,v,3.31);
      }else{
        for(let l of [-1,1]){
          cyl(p,stone,l*2,4,0,.965,1.177,9.88,8);
          cyl(p,0x274264,l*2,9,0,0,1.513,4.286,7);
        }
        box(p,stone,0,6.195,0,5.89,1.74,2.27);
        box(p,0x3e5365,0,7.48,0,6.412,.922,2.51);barrier(u,v,2.65);
      }
    }
    if(j===8){tower(cluster,0,-207,true);barrier(0,-207,2.59)}
    if(j===2){tree(cluster,x,z-6,4.7,false);barrier(x,z-6,2)}
    for(let k=0;k<5;k++)lantern(cluster,x+Math.sin(k*1.256)*7,z+Math.cos(k*1.256)*7,k*1.256);
    bake(cluster);
  }
  for(let xx=-220;xx<220;xx+=44)for(let zz=-235;zz<170;zz+=45){
    const p=node(scene);
    for(let i=0;i<46;i++){
      let x=xx+rand()*44,z=zz+rand()*45;
      if(Math.abs(x)<52&&Math.abs(z)<51||Math.abs(z-riverZ(x))<5||pathDistance(x,z)<4.86)continue;
      if(objects.some(o=>Math.hypot(o.x-x,o.z-z)<5.4)||flourTrail.some(o=>Math.hypot(o.x-x,o.z-z)<5.3))continue;
      if(regions.some(([,u,v])=>Math.hypot(u-x,v-z)<19))continue;
      const snow=z< -150,verdant=x< -75&&z< -17&&z> -97,arid=x< -82&&z>0||x>73&&z< -22;
      const size=1+rand()*1.41;
      if(i%5===1||arid&&i%3||snow&&i%4===2){
        const rock=place(p,x,z);
        const r=.55+rand()**3*3.45;
        ball(rock,arid?0x915c4c:snow?0x7487a1:0x60636b,0,0,0,r*1.296,r*2.35,r,0);
        if(snow)ball(rock,0xc0e4eb,0,1.67*r,0,r,.964*r,r);
        barrier(x,z,r*1.04);
      }else{
        const trunk=place(p,x,z,rand()*tau);
        trunk.scale.setScalar(size);
        cyl(trunk,timber,0,1.689,0,.156,.321,4.2,5);
        const green=verdant?pick([0x1e9080,0x197367,0x50ac72]):z>30?pick([0xa3aa35,0xd78b28,0xc45920]):0x235c52;
        if((verdant||z>15)&&i%3===0){
          for(let m=-1;m<=1;m++)ball(trunk,tint(green,1+m*.17),m*1.16,4.26+Math.cos(m*2),0,1.98,2.01,2.16);
        }else fir(trunk,green,snow,false);
        barrier(x,z,.31*size);
      }
    }
    bakeTrees(p);
  }
}
export function buildScene(scene){
  resetBarriers();resetSeed();terrain(scene);
  wilds(scene);
  let group=node(scene);
  for(let b of buildings)house(group,b);
  anvils(group);
  tower(group,0,-39,true);tower(group,13,-21,false);tower(group,-13,-21,false);
  for(const [x,z] of [[-2.7,21],[3,12],[-3,2],[2,-7],[-2,-16],[-13,7],[20,5],[29,-2],[-25,8],[6,-24]])lantern(group,x,z,x>0?Math.PI:0);
  for(const [x,z] of [[-10.9,7.77],[-11.3,6.91],[11,8],[17,9],[18,10],[-20,4],[25,-3],[-16.44,15.2]])goods(group,x,z);
  for(let side of [-1,1]){
    for(let j=0;j<7;j++){
      const z=4+j*2,x=side*(j<4?2:3);
      if(j!==4&&j!==2){
        let ox=side*(j+1<4?2:3);
        for(let y of [.34,.77])bar(group,timber,[x,height(x,z)+y,z],[ox,height(ox,z+2)+y,z+2],.062);
      }
      cyl(group,wood,x,height(x,z)+.48,z,.09,.124,1.3,6);
    }
    for(let i=0;i<7;i++){
      const x=side*1.826,z=-15.92+i*1.64,y=height(x,z);
      cyl(group,timber,x,y+.438,z,.102,.136,1.187);
      cyl(group,brass,x,y+.98,z,.121,.133,.123);
      if(i<6)bar(group,wood,[x,y+.824,z],[x,height(x,z+1.64)+.824,z+1.64],.082);
    }
  }
  for(let j=0;j<25;j++){
    const z=-16+j*.41;
    box(group,j%2?wood:0xb96c39,0,height(0,z)-.104,z,3.94,.229,.393);
  }
  const boat=place(group,151,34.4,1.33);
  for(let j=-3;j<=3;j++){
    let w=1.65-j*j*.117;
    box(boat,timber,0,.19,j*.57,w,.33,.606);
    for(let i of [-1,1])box(boat,wood,i*w/2,.39,j*.57,.117,.638,.616);
  }
  const mill=place(group,-21,19,.65);
  cyl(mill,plaster,0,3,0,1.477,2.4,7,10);cyl(mill,tiles[2],0,7.77,0,.054,2.474,3.592,10);
  for(let y of [2,4,6])cyl(mill,timber,0,y,0,2.451-y*.119,2.486-y*.119,.232,10);
  const blades=node(scene,-19.67,height(-21,19)+5.565,20.738);blades.rotation.y=.65;
  for(let i=0;i<4;i++){const m=node(blades);m.rotation.z=i*Math.PI/2;box(m,timber,0,2.215,0,.17,4.539,.187);box(m,0xffdda0,.426,2.852,0,.71,3.152,.08)}
  ball(blades,brass,0,0,0,.383);bake(blades);
  bake(group);
  let mountains=node(scene);
  for(let j=0;j<73;j++){
    let a=j*2.399,r=259+rand()*32,x=Math.sin(a)*r,z=Math.cos(a)*r-42,h=27+rand()*47;
    const m=node(mountains,x,0,z);m.rotation.z=(rand()-.5)*.47;
    const w=10+rand()*13,c=pick([0x576987,0x637b87,0x51677e,0x536279]);
    cyl(m,c,0,h*.419,0,0,w,h*1.19,7);
    cyl(m,0xd3edf3,0,h*.887,0,0,w*.246,h*.3,7);
  }
  bake(mountains,false);
  let trees=node(scene);
  for(let j=0;j<560;j++){
    let x=rand()*112-56,z=rand()*100-55,r=pathDistance(x,z);
    if(objects.some(o=>Math.hypot(o.x-x,o.z-z)<2.3)||flourTrail.some(o=>Math.hypot(o.x-x,o.z-z)<3.6))continue;
    if(r<3.2||Math.abs(z-riverZ(x))<4||Math.abs(x)<4||Math.abs(x)<16&&z>12&&z<29)continue;
    if(Math.abs(x)<39&&Math.abs(z)<43){
      if(blocked(x,z,2.67)||rand()<.55||objects.some(o=>Math.hypot(x-o.x,z-o.z)<2.33))continue;

    }
    tree(trees,x,z,.64+rand()*1.08,z< -13||rand()<.562);
  }
  for(let j=0;j<500;j++){
    let x=rand()*90-45,z=rand()*88-47;
    if(pathDistance(x,z)<2.4||Math.abs(x)<11&&Math.abs(z+11)<6.31)continue;
    const r=(.115+rand()**3)*((Math.abs(x)>35||Math.abs(z-riverZ(x))<3)?2.4:.583);
    if(flourTrail.some(o=>Math.hypot(x-o.x,z-o.z)<r*1.5+3.1)||objects.some(o=>Math.hypot(x-o.x,z-o.z)<r+1.92)||Math.abs(z-riverZ(x))<3.91||blocked(x,z,r))continue;
    if(r>.259)barrier(x,z,r*1.17,r<.68);
    ball(trees,pick([0x65657a,0x877b74,0x686b67]),x,ground(x,z)-.1,z,r*1.5,r,r*1.13);
  }
  bakeTrees(trees);
  const meadow=node(scene);
  let flora=[],colors=[];
  for(let i=0;i<10400;i++){
    const x=rand()*82-41,z=rand()*82-46,y=ground(x,z),d=pathDistance(x,z);
    if(d<1.61){
      if(rand()<.15)ball(meadow,pick([0xd7ae76,0xc18959,0xb5754b]),x,y+.014,z,.09+rand()*.185,.048,.118);
      continue;
    }
    const flower=rand()<.053;
    const co=new T.Color(flower?pick([0xecaa24,0xfcdda9,0xc180d4,0xf1af33]):z< -16?0x538876:pick([0xb0be48,0x71932b,0x7c983c,0x427636]));
    for(let j=0;j<3;j++){
      const u=x+rand()*.22,v=z+rand()*.22,h=.13+rand()*.31;
      flora.push(u-.052,y-.032,v,u+.066,y-.028,v+.037,u+rand()*.32-.07,y+h,v+rand()*.271);
      for(let k=0;k<3;k++)colors.push(co.r,co.g,co.b);
    }
  }
  bake(meadow,false);
  const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(flora,3));grass.setAttribute('color',new T.Float32BufferAttribute(colors,3));grass.computeVertexNormals();
  const grassMesh=new T.Mesh(grass,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));grassMesh.receiveShadow=true;scene.add(grassMesh);
  const {river,update:flow}=makeRiver(scene);
  const deposits={};let flame;
  const items={};
  for(let o of objects){
    const p=place(scene,o.x,o.z);items[o.id]=p;
    if(['winch','watchbell','tag'].includes(o.type))continue;
    if(o.type==='door')continue;
    if(o.type==='cave'){
      const cave=node(p,0,0,-1.89);
      for(let j=0;j<11;j++){
        const a=j*.314;
        ball(cave,j%2?0x494654:0x5d5c61,Math.cos(a)*2.52,Math.sin(a)*3.54,0,1.47,1.62,1.981,1);
      }
      ball(cave,0x1c1c25,0,.84,-.19,2.22,2.74,.94,1);
      for(const k of [-1,1]){
        box(cave,timber,k*1.31,1.14,1.24,.297,3.23,.37);
        barrier(o.x+2.52*k,o.z-1.89,1.41);
      }
      box(cave,wood,0,2.59,1.36,3.48,.354,.432);
      barrier(o.x,o.z-2,1.47);
    }else if(o.type==='stone'){
      for(let n=0;n<4;n++)ball(p,n%2?0x726760:0x777885,.41*Math.cos(n*4),.15+.16*n,.39*Math.sin(n*4),.636,.479,.568,1);
      barrier(o.x,o.z,.51,true);
    }else if(o.type==='wood'){
      tree(p,0,0,1.07,true,true);barrier(o.x,o.z,.36,true);cyl(scene,timber,o.x,height(o.x,o.z)+.094,o.z,.376,.399,.318,9);
      for(let i of [-1,1])box(p,0xf3cb87,0,1.37,.311,.377,.078,.07).rotation.z=i*.36;
    }else if(o.type==='fleece'||o.type==='sheep'){
      for(const i of [-1,1])cyl(p,timber,i*.926,.47,-.4,.125,.133,1.387);
      box(p,wood,0,.625,-.4,2.21,.183,.16).rotation.z=.21;
      if(o.type==='fleece')ball(p,0xffefcc,.55,.88,-.362,.251,.264,.217,1);
      else{
        for(const k of [-1,1]){
          for(let i=0;i<5;i++)bar(p,0xdbcdb0,[k*.93,i*.27,-.4],[-k*.49,.14,.56],.017);
          for(let i=1;i<5;i++)bar(p,0xddd4c3,[k*.93,1.08,-.4],[-k*.43,.25+i*.12,.34],.012);
        }
      }
    }else if(o.type==='post'){
      cyl(p,timber,0,1.3,0,.088,.155,2.88,8);
      cyl(p,brass,0,2.69,0,.111,.114,.085);
      cyl(p,wood,0,2.91,0,.01,.256,.32,6);
      for(const i of [-1,1]){
        const q=node(p,.17*i,2.03+.23*i,.098);q.rotation.z=.067*i;
        box(q,wood,0,0,0,1.69,.359,.147);
        box(q,timber,.89*i,0,0,.25,.25,.14).rotation.z=.785;
        for(const z of [-1,1]){
          box(q,0xf5dca0,0,0,.079*z,1.18,.041,.016);
          for(const j of [-1,1])box(q,0xf5dca0,.518*i,.057*j,.081*z,.223,.038,.015).rotation.z=-j*i*.58;
        }
      }
      barrier(o.x,o.z,.18);
    }else if(o.id==='note'){
      const flask=node(p,0,.272,0);flask.rotation.z=1.09;
      cyl(flask,0x366553,0,0,0,.138,.152,.421,12);
      cyl(flask,0x44796c,0,.25,0,.064,.14,.12);
      cyl(flask,0x215349,0,.39,0,.059,.063,.17);
      cyl(flask,brass,0,.448,0,.076,.073,.04);
      cyl(flask,wood,0,.51,0,.057,.048,.095);
      cyl(flask,0xead8a4,0,-.013,0,.151,.156,.186,12);
      cyl(flask,0x653c2d,0,.022,0,.156,.158,.018);
      ball(flask,0x932922,0,.02,.157,.058,.068,.018);
    }else if(o.type==='lamp'){
      cyl(p,timber,0,.98,0,.084,.144,2.1);
      cyl(p,brass,0,1.81,0,.36,.25,.16);
      cyl(p,0x423739,0,1.918,0,.256,.256,.081);
      for(const i of [-1,1])for(const j of [-1,1])cyl(p,timber,i*.207,2.144,j*.207,.028,.028,.622);
      cyl(p,brass,0,2.423,0,.319,.342,.071);
      cyl(p,timber,0,2.65,0,.054,.4,.418);
      barrier(o.x,o.z,.24);
    }else if(o.type==='table'){
      box(p,wood,0,.8,0,2,.19,.95);
      for(const i of [-1,1])box(p,timber,.71*i,.36,0,.18,.79,.78);
      box(p,0xffd692,.14,.923,0,.81,.062,.64);
    }else if(o.type==='herb'){
      for(let i=-2;i<=2;i++){
        const a=i*1.256;
        bar(p,0x36713b,[0,0,0],[Math.sin(a)*.26,.656+Math.cos(a)*.129,Math.cos(a)*.26],.046,.026);
        ball(p,i%2?0x28efff:0x84f4fd,Math.sin(a)*.26,.668+Math.cos(a)*.129,Math.cos(a)*.26,.101,.142,.101);
      }
    }else if(o.type==='ore'){
      deposits[o.id]=copper(p,Number(o.id.slice(1)));barrier(o.x,o.z,.835,true);continue;
    }else if(o.type==='dummy'){
      cyl(p,timber,0,.9,0,.082,.099,2.06,9);
      bar(p,wood,[-.76,1.35,0],[.76,1.35,0],.078);
      cyl(p,0xb08b48,0,1.24,0,.283,.239,.713,11);ball(p,0xd1ad6b,0,1.814,0,.23,.26,.24,1);
      for(const y of [.976,1.39,1.653])cyl(p,timber,0,y,0,.29,.29,.048,12);
      for(let j=0;j<21;j++)bar(p,0xc3a059,[Math.cos(j)*.24,.95,Math.sin(j)*.24],[Math.cos(j)*.346,.72+Math.sin(j*6)*.18,Math.sin(j)*.346],.046,.012);
      for(let j=0;j<3;j++)cyl(p,j%2?0xddbe80:0x9e3f2a,0,1.244,.284+j*.012,.181-j*.059,.181-j*.059,.031,16).rotation.x=Math.PI/2;
      barrier(o.x,o.z,.28,true);
    }else if(o.id==='den'){
      const stump=place(scene,o.x,o.z);
      for(const k of [-1,1]){
        bar(stump,timber,[0,.64,-.83],[k*.89,.72,-.55],.41,.2);
        bar(stump,timber,[k*.89,.72,-.55],[k*1.14,.017,.62],.204,.063);
        bar(stump,timber,[k*1.09,.21,.391],[k*1.61,.03,.43],.089,.033);
      }
      cyl(stump,0x463128,0,.54,-.84,.439,.637,1.38);
      cyl(stump,0x947755,0,1.25,-.84,.422,.422,.034);bake(stump);
      for(let i=0;i<3;i++){
        const x=i*.51-.51;ball(p,0xb59975,x,.357,i%2*.29,.337,.48,.32,1);
        cyl(p,hide,x,.74,i%2*.29,.15,.13,.087,8);cyl(p,0xc6ab83,x,.848,i%2*.29,.156,.085,.133,8);
      }
    }else if(o.type==='tracks'){
      for(let j=0;j<7;j++)ball(p,0x52352a,j*.31,.042,j%2*.23,.17,.041,.092,1);
    }else if(o.id==='south'){
      box(p,timber,0,.37,0,.86,.764,.633);
      for(let j=0;j<7;j++){
        box(p,wood,(j-3)*.131,.428,.344,.119,.692,.054);
        box(p,j%2?0xd9b776:0xffe6af,.061*j-.168,.859+j*.027,.138,.38,.023,.228).rotation.y=Math.cos(j)*.41;
      }
      for(const x of [-.31,.31]){
        box(p,iron,x,.414,.381,.043,.773,.044);
        box(p,iron,x,.832,0,.048,.051,.725);
      }
      cyl(p,0xb33e29,.142,1.052,.129,.072,.062,.032,10);
      box(p,timber,0,1.137,-.412,.913,.681,.083).rotation.x=-.268;
      box(p,brass,0,1.139,-.358,.162,.177,.045).rotation.z=.785;
    }else if(o.type==='book'){
      box(p,hide,0,.242,0,1,.483,.811);box(p,0xffd787,0,.567,0,.684,.141,.477);box(p,0x9a4226,0,.644,0,.71,.043,.481);
    }else if(o.type==='rune'||o.type==='bell'){
      cyl(p,stone,0,.378,0,.53,.78,.826,7);cyl(p,brass,0,.79,0,.566,.586,.133);
      cyl(p,0x57f9eb,0,1.416,0,.006,.327,.817,5);cyl(p,0x4abcbc,0,.99,0,.322,.038,.313,5);
    }else if(o.type==='fire'){
      flame=hearth(p);continue;
    }else{box(p,wood,0,.359,0,1.12,.722,.721);for(let i of [-1,1])box(p,brass,i*.377,.368,0,.127,.757,.773)}
    bake(p);
  }
  const outer=node(scene),upgrade=node(scene);
  for(const [x,z,x2,z2] of [[-36,0,-36,3],[-36,9,-36,29],[-36,29,-5,31],[4,31,34,29],[34,29,36,4],[-34,-7,-13,-7],[13,-7,22,-7],[-34,-36,-13,-36],[14,-36,34,-36],[-34,-36,-34,-23],[34,-36,34,-23]]){
    const count=Math.ceil(Math.hypot(x2-x,z2-z)/.76);
    for(let i=0;i<=count;i++){
      const u=x+(x2-x)*i/count,v=z+(z2-z)*i/count;
      if(pathDistance(u,v)<2.06||objects.some(o=>Math.hypot(o.x-u,o.z-v)<1.9))continue;
      if(blocked(u,v,.47))continue;
      const a=place(outer,u,v,Math.atan2(z-z2,x2-x));
      cyl(a,timber,0,.49,0,.079,.119,1.67,7);
      for(const h of [.46,.91])box(a,wood,0,h,0,.835,.137,.112);
      barrier(u,v,.23,true);
      const b=place(upgrade,u,v,a.rotation.y);
      for(const side of [-1,1]){
        cyl(b,side>0?timber:wood,side*.174,.83,0,.197,.223,2.171,7);
        cyl(b,0xb67a4b,side*.174,2.103,0,.006,.2,.386,7);
      }
    }
  }
  bake(outer);bake(upgrade);
  const wool=node(scene),ewe=snowdrop(scene);
  for(let n=0;n<11;n++){
    const u=7+n*1.28+.57*Math.sin(n*2.17),v=35.6+n*1.17+.54*Math.cos(n*1.45);
    const size=.12+.036*Math.cos(n*2.4);
    for(let i=0;i<3;i++){
      const x=u+i*.11,z=v+.08*Math.sin(i+n);
      ball(wool,i===2?0xb9ac94:0xefe9c9,x,height(x,z)+.036,z,size*(1-i*.15),size*.55,size*.85,1);
    }
  }
  bake(wool);
  const updateWorks=works(scene),port=harbor(scene,items);
  return {blades,items,river,viewDepth,update(s,t,n){
    ewe(s,t);upgrade.visible=!!s.flags.stockade;wool.visible=!!s.flags.fleece&&!s.flags.rescuedSheep;
    updateWorks(s,t,n);flame(t);flow(s,t,n);port(s,t,n);
    for(const id in deposits)deposits[id].visible=!(id in s.taken);
  }};
}
