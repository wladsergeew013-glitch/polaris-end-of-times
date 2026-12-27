// Trees are asymmetric whorls and bent branch fans on split, tapered trunks.
// The same local frame drives foliage, shadow and wind in every snow zone.
import * as T from './vendor/three.module.min.js';
import {height,ground,barrier,blocked,pathDistance,objects,regions,riverZ,clamp} from './world.js';
import {flourTrail,homeTrail} from './hunt.js';
import {bindMaps,season,atlas,randomSeed} from './land.js';
const tau=2*Math.PI,cos=Math.cos,sin=Math.sin,hypot=Math.hypot;
const point=(x,y,z)=>new T.Vector3(x,y,z);
const unit=point(0,1,0);
const spin=(a,r,y)=>point(sin(a)*r,y,cos(a)*r);
const random=(rng,a,b)=>a+rng()*(b-a);
const colour=(hex,value=1)=>new T.Color(hex).multiplyScalar(value);

class Builder {
  p=[];n=[];tone=[];uv=[];branch=[];ind=[];
  vert(v,normal,c,u,vv,w=0,k=0){
    this.p.push(v.x,v.y,v.z);
    this.n.push(normal.x,normal.y,normal.z);
    this.tone.push(c.r,c.g,c.b);this.uv.push(u,vv);this.branch.push(w,k);
    return this.p.length/3-1;
  }
  quad(a,b,c,d){this.ind.push(a,b,d,b,c,d)}
  tube(a,b,r,s,count=6,shade=0xffffff,kind=0){
    const l=this.p.length/3;
    const axis=b.clone().sub(a);
    const ref=Math.abs(axis.normalize().y)>.97?point(1,0,0):unit;
    const u=axis.clone().cross(ref).normalize(),v=axis.clone().cross(u);
    for(let i=0;i<=count;i++){
      const n=u.clone().multiplyScalar(cos(tau*i/count)).addScaledVector(v,sin(tau*i/count));
      const ct=colour(shade,.98-.05*sin(i*3));
      this.vert(a.clone().addScaledVector(n,r),n,ct,i/count,a.y,0,kind);
      this.vert(b.clone().addScaledVector(n,s),n,ct,i/count,b.y,0,kind);
      const m=l+i*2;
      if(i)this.quad(m-2,m,m+1,m-1);
    }
  }
  // Bent fan, with independent normals for soft light through the leaves.
  spray(type,from,a,reach,rise,width,droop,turn,c,wind,simple=false){
    const q=type%2*.5,y=type<2?.5:0;
    const rows=simple?1:2,cols=simple?1:2;
    const h=point(cos(a),0,-sin(a)).multiplyScalar(cos(turn)).addScaledVector(unit,sin(turn));
    const axis=spin(a,reach,rise),normal=spin(a,.45,.84).normalize();
    const l=this.p.length/3;
    for(let i=0;i<=rows;i++){
      const v=i/rows,center=from.clone().addScaledVector(axis,v);
      center.y+=droop*v*(1-v);
      for(let j=0;j<=cols;j++){
        const u=j/cols,w=u-.5;
        let p=center.clone().addScaledVector(h,width*w*(1.04-.18*v));
        p.y-=width*w*w*(type===0?.73:.21);
        const f=normal.clone().addScaledVector(h,w*.77).normalize();
        const col=c.clone().multiplyScalar(.64+.36*v+.088*sin((u+v)*4));
        this.vert(p,f,col,q+.008+.484*u,y+.008+.484*v,wind*(.11+.89*v),type===2?3:1);
        let b=l+i*(cols+1)+j;
        if(i&&j)this.quad(b-cols-2,b-cols-1,b,b-1);
      }
    }
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [name,data,size] of [['position',this.p,3],['normal',this.n,3],['color',this.tone,3],['uv',this.uv,2],['branch',this.branch,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(this.ind);g.computeBoundingSphere();return g;
  }
}
function spruce(seed,far=false){
  const b=new Builder(),rng=randomSeed(seed),r=(a,d)=>random(rng,a,d);
  const tilt=r(-.041,.039),bend=r(-.035,.035),base=r(1.03,3.8),wide=r(1.85,2.4);
  const tone=colour(seed%2?0xaacabf:0xc2cebf,1.52);
  const trunk=y=>point(tilt*y+.11*sin(y*.52),y,bend*y);
  b.tube(trunk(-1.35),trunk(2),.354,.19,far?4:9,0xc0ad9b);
  b.tube(trunk(1.83),trunk(10.5),.207,.018,far?4:7,0xb4a79a);
  if(!far){
    for(let i=0;i<8;i++){
      let a=r(0,.35)+i*.79;
      b.tube(spin(a,r(.66,1.3),-.4),trunk(.64),.04,.185,5,0xa59c90);
    }
    for(let i=0;i<21;i++){
      let a=i*2.4,y=r(1.18,Math.max(1.33,base+1.6));
      b.tube(trunk(y),trunk(y).add(spin(a,r(.16,.75),r(-.31,.28))),.063,.01,4,0xc09f84);
    }
  }
  const rings=far?10:13;
  for(let i=0;i<rings;i++){
    const t=i/rings,qty=far?6:i<8?7:5;
    const h=base+(10.47-base)*t;
    let offset=r(0,6.28);
    for(let j=0;j<qty;j++){
      const a=offset+j*tau/qty+r(-.26,.26);
      const len=(.16+wide*(1-t)**.81)*r(.74,1.18);
      const y=h+r(-.25,.25),center=trunk(y);
      const slope=Math.min(.73,1.04*t-.59)+r(-.19,.17);
      const end=len*slope;
      const tint=tone.clone().multiplyScalar(r(.7,1.34)*(.69+t*.69));
      const w=len*(far?1.33:1.04);
      b.spray(0,center,a,len,far?end-.68*len:end,w,-.77*len,r(-.56,.56),tint,.105,far);
      if(!far){
        if(i%3===0)b.tube(center,center.clone().add(spin(a,len*.77,end*.87-len*.13)),.058*(1.-t)+.01,.012,4,0x927966);
        // Secondary twigs descend from each main limb.
        const knot=center.clone().add(spin(a,.34*len,.31*end-.083*len));
        for(let side of [-1,1])b.spray(0,knot,a+side*.54,len*.52,end*.53-r(.09,.38)*len,w*.69,.51*len,side*.72,tint,.136,true);
      }
    }
  }
  for(let i=0;i<4;i++)b.spray(0,trunk(9.74),i*1.57,.32,.98,.53,.13,i*.28,tone,.14,true);
  return b.geometry();
}
function broad(seed,far=false,bush=false){
  const b=new Builder(),rng=randomSeed(seed),r=(a,d)=>random(rng,a,d);
  const pale=seed%2===0&&!bush;
  const tone=colour(bush?0xd4e7b5:pale?0xffe6a4:0xff9f68,1.05);
  const a=r(0,6.28),bend=r(.52,1.35),trunk=t=>spin(a,bend*t*t,t*8.46);
  const branches=bush?7:far?9:15;
  if(!bush){
    b.tube(trunk(-.15),trunk(.48),.245,.124,far?5:9,0xffefd8,pale?2:0);
    b.tube(trunk(.46),trunk(.99),.132,.034,far?4:8,0xffffff,pale?2:0);
    if(!far)for(let i=0;i<6;i++)b.tube(trunk(.086),spin(a+i*1.02,r(.65,1.19),-.23),.132,.05,4,0xb69b77);
  }
  for(let i=0;i<branches;i++){
    const t=i/branches,y=.22+.68*t;
    const theta=i*2.399+r(-.37,.37),from=bush?point(0,-.074,0):trunk(y);
    let len=bush?r(.26,.64):r(1.25,2.54)*(1.-t*.65),rise=bush?r(.16,.77):r(.94,2.11)*(1.-t*.46);
    const fork=from.clone().add(spin(theta,len*.66,rise*.46));
    const type=pale&&i%3?2:0;
    if(!far||bush)b.tube(from,fork,bush?.022:.101-t*.05,bush?.014:.047-t*.034,far?3:5,0xcdb492,type);
    else b.tube(from,fork,.078,.026,3,0xcdc0a3,type);
    const swigs=bush||far?1:3;
    for(let j=0;j<swigs;j++){
      const side=theta+(j===0?0:j===1?.71:-.85);
      let stem=fork.clone().add(spin(side,len*(j===0?.52:.32),rise*r(.48,.85)));
      if(!far)b.tube(fork,stem,bush?.019:.05-t*.024,.01,4,0x826b5b);
      const end=stem.clone().lerp(fork,.35);
      const col=tone.clone().multiplyScalar(r(.65,1.08)*(.72+t*.67));
      const w=bush?r(.43,.88):r(1.27,1.92)*(far?1.52:1.);
      let fans=bush?2:far?4:3;
      for(let k=0;k<fans;k++){
        let angle=side+tau*k/fans+r(-.45,.45);
        b.spray(bush?3:1,end,angle,w*r(.32,.68),w*(k===0?.7:r(-.51,.56)),w,r(-.4,.94)*w,r(-1.14,1.14),col,bush?.044:.16,far||j===2||bush);
      }
      if(pale&&!far&&j===0)b.spray(1,stem,side,.59,-r(1.14,2),1.08,1.35,.67,col,.17);
    }
  }
  return b.geometry();
}

function thicket(seed,type=0){
  const b=new Builder(),rng=randomSeed(seed),r=(a,d)=>random(rng,a,d);
  if(type!==3)for(let i=0;i<3;i++){
    const a=seed+i*1.95;
    const c=colour(type===1?0x9ea69a:0xc2c9a4,r(.91,1.3));
    b.spray(2,spin(a,.066,-.053),a,type===1?.37:.174,r(.28,.61),.65,.094,.03,c,.074,true);
  }
  for(let i=0;i<(type===3?14:7);i++){
    const a=i*2.39+seed,c=colour([0x768337,0x928442,0x406133,0x596f26][type],r(.71,1.36));
    const at=spin(a,r(.014,.19),-.038);
    const h=r(.128,type===3?.345:.39),w=r(.009,.034);
    const n=spin(a,.41,.8).normalize(),side=spin(a+1.57,w,0);
    const m=b.vert(at.clone().sub(side),n,c.clone().multiplyScalar(.45),0,0,0,4);
    b.vert(at.clone().add(side),n,c.clone().multiplyScalar(.45),0,0,0,4);
    b.vert(at.clone().add(spin(a,h*.55,h)),n,c.clone().multiplyScalar(1.33),0,0,h*.14,4);
    b.ind.push(m,m+1,m+2);
  }
  if(type===2){
    for(let i=0;i<4;i++){
      const p=spin(i*2.42,.156,r(.308,.528));
      b.tube(spin(i*2.42,.098,-.055),p,.008,.003,3,0x62702c,4);
      for(let j=0;j<5;j++){
        const c=colour(i%2?0xe4ccb8:0xe98e32,1.55);
        const a=j*1.256;
        const m=b.vert(p,unit,colour(0xe4a623),0,0,.03,4);
        for(let k=-1;k<=1;k++)b.vert(p.clone().add(spin(a+.47*k,k===0?.054:.032,r(.005,.031))),unit,c,0,0,.03,4);
        b.quad(m,m+1,m+2,m+3);
      }
    }
  }
  return b.geometry();
}
function leafShader(shader,depth=false){
  const u=shader.uniforms;
  Object.assign(u,{leafMap:{value:atlas('foliage')},windT:season.time,windG:season.wind,focus:season.actor,eyeD:season.viewDepth});
  shader.vertexShader=`attribute vec2 branch;
    uniform float windT,windG,eyeD;
    uniform vec3 focus;
    varying vec2 fanUV;
    varying vec3 treeWorld;
    varying float coating;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    fanUV=uv;coating=branch.y;
    mat4 localTree=modelMatrix;
    #ifdef USE_INSTANCING
      localTree=modelMatrix*instanceMatrix;
    #endif
    vec3 wp=(localTree*vec4(position,1.)).xyz;
    float heightFactor=clamp(position.y*.092,0.,1.);
    float d2=dot(wp.xz-focus.xz,wp.xz-focus.xz);
    float wave=sin(dot(wp.xz,vec2(.52,.22))+windT*1.42+wp.y*.45);
    float s=sin(windT*2.23+localTree[3].x*.62+localTree[3].z*.18);
    float localWave=mix(.17*s+.76*wave,s,.47);
    transformed.xz+=windG*vec2(.32+localWave,.66*wave)*(branch.x+.147*heightFactor*heightFactor);
    if(branch.y>2.5&&position.y<.92){
      transformed.y*=1.-smoothstep(595.,1320.,d2);
      transformed.xz+=(wp.xz-focus.xz)*(1.-smoothstep(0.,.83,d2))*position.y*1.17;
    }
    treeWorld=(localTree*vec4(transformed,1.)).xyz;
    `);
  const defs=`varying vec2 fanUV;varying vec3 treeWorld;varying float coating;uniform sampler2D leafMap;
    uniform vec3 focus;uniform float eyeD;
  `;
  const cut=`
    bool leaves=abs(coating-1.)<.1||abs(coating-3.)<.1;
    vec4 leaf=vec4(1.);
    if(leaves){
      leaf=texture2D(leafMap,fanUV);
      if(leaf.a<.405)discard;
    }
  `;
  if(depth){
    shader.fragmentShader=defs+shader.fragmentShader.replace('#include <map_fragment>',cut);
    return;
  }
  bindMaps(shader);
  shader.fragmentShader=defs+shader.fragmentShader.replace('#include <color_fragment>',cut+`
    #include <color_fragment>
    float snowLine=smoothstep(.15,.83,(-treeWorld.z-108.)*.022+seasonSnow*.82);
    vec3 shade=vec3(1.);
    if(leaves){
      shade=leaf.rgb*1.34;
      float lum=dot(leaf.rgb,vec3(.3,.57,.13));
      shade=mix(shade,vec3(.51,.68,.78)*(.52+lum*1.59),snowLine*smoothstep(.065,.25,lum));
      vec3 toCam=cameraPosition-focus-vec3(0.,1.16,0.);
      float d=clamp(dot(treeWorld-focus-vec3(0.,1.01,0.),toCam)/max(.01,dot(toCam,toCam)),0.,1.);
      vec3 delta=treeWorld-mix(focus+vec3(0.,1.1,0.),cameraPosition,d);
      delta.y*=.67;
      if(eyeD>.4&&d>0.&&dot(delta,delta)<1.17)discard;
    }else if(coating<2.5){
      vec2 uv=fanUV*vec2(1.15,.54);
      shade=quadrant(woodMap,uv,vec2(0,1))*1.13;
      if(coating>1.5){
        float cracks=grain(uv*vec2(4.,39.))+.16*grain(uv*128.);
        shade=mix(shade*.5,vec3(.49,.446,.379)+shade*.89,smoothstep(.26,.41,cracks));
      }
      shade=mix(shade,vec3(.37,.442,.53),snowLine*.21);
    }else if(snowLine>.1)shade=mix(shade,vec3(3.2,3.8,4.2),snowLine);
    diffuseColor.rgb*=shade;
  `).replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    if(leaves||coating>3.5)normal*=faceDirection;
  `).replace('#include <opaque_fragment>',`
    if(leaves)outgoingLight+=diffuseColor.rgb*(.079+.063*leaf.r)*(1.-.7*seasonNight);
    #include <opaque_fragment>
  `);
}
let needles,outline;
function foliage(scene,g,n=0){
  if(!needles){
    needles=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,shadowSide:T.DoubleSide});
    needles.onBeforeCompile=shader=>leafShader(shader);
    outline=new T.MeshDepthMaterial({side:T.DoubleSide,depthPacking:T.RGBADepthPacking});
    outline.onBeforeCompile=shader=>leafShader(shader,true);
  }
  const m=n?new T.InstancedMesh(g,needles,n):new T.Mesh(g,needles);
  if(n)m.count=0;
  m.customDepthMaterial=outline;
  m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
export function birch(scene,kind=2){
  return foliage(scene,kind===0?spruce(0x9af):broad(kind));
}

let slate;
function crags(seed){
  const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;
  const rng=randomSeed(seed),u=rng()*9,v=rng()*8;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const scale=1+.095*sin(x*5+u+z*2)*cos(y*6+v)+.09*sin(z*5.2-v)*cos(x*4.8+u);
    const a=clamp(x*scale,-.77-y*.11,.9),b=clamp(z*scale,-.81,.91+.11*x);
    const c=Math.min(y*scale,.78-x*.2+z*.13)+.04*sin(x*7+u);
    p.setXYZ(i,a+.18*c,c,b-.09*c);
  }
  g.computeVertexNormals();return g;
}
export function granite(){
  if(slate)return slate;
  slate=new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide});
  slate.onBeforeCompile=shader=>{
    bindMaps(shader);
    shader.vertexShader='varying vec3 stonePos,stoneNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mat4 stone=modelMatrix;
      #ifdef USE_INSTANCING
        stone=modelMatrix*instanceMatrix;
      #endif
      stonePos=(stone*vec4(transformed,1.)).xyz;
      stoneNormal=normalize(mat3(stone)*normal);
    `);
    shader.fragmentShader='varying vec3 stonePos,stoneNormal;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=stonePos;
      float wear=grain(p.xz+p.y*.47);
      vec3 faceN=normalize(cross(dFdx(p),dFdy(p)));
      vec3 v=roughStone(p*.62,faceN);
      vec3 faceV=roughStone(p*.195,faceN);
      float seams=grain(p.xz*.87+p.y*vec2(4.,1.4)+wear*.42);
      float lines=smoothstep(.34,.52,seams);
      float moss=smoothstep(.47,.81,faceN.y*.53+wear*.51+seams*.15);
      vec3 green=quadrant(wildMap,p.xz*.695+.11*p.y,vec2(0,1))*vec3(.69,.75,.49);
      float snow=smoothstep(.16,.76,(-p.z-105.)*.025+seasonSnow*.82);
      vec3 frozen=vec3(.57,.74,.85)*(.72+wear*.61);
      diffuseColor.rgb*=mix(v*(.57+.39*lines)*(.52+faceV*2.7),mix(green,frozen,snow),moss*.95);
      float detail=dot(diffuseColor.rgb,vec3(.4,.36,.24))+.09*seams;
    `).replace('#include <normal_fragment_maps>',`
      normal=surfaceBump(normal,-vViewPosition,detail,.11*(1.-smoothstep(4.,28.,length(vViewPosition))));
    `);
  };
  return slate;
}
export function outcrop(scene,x,y,z,rx,ry,rz,a=0,seed=4){
  const m=new T.Mesh(crags(seed),granite());m.position.set(x,y,z);m.scale.set(rx,ry,rz);
  m.rotation.y=a;m.receiveShadow=true;m.castShadow=true;scene.add(m);return m;
}
// Reuse a fixed collection of draws. Repacking takes place only when the viewer
// enters the next 3-metre square, with a large margin for a full camera turn.
function pool(scene,geo,farGeo,limit,capacity=6400,stone=false){
  const veins=g=>{
    const mesh=new T.InstancedMesh(g,granite(),capacity);
    mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;
  };
  const make=g=>{
    const m=stone?veins(g):foliage(scene,g,capacity);
    m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0,colour(0xffffff));
    m.instanceColor.setUsage(T.DynamicDrawUsage);
    return m;
  };
  const close=make(geo),far=farGeo?make(farGeo):null;
  if(far)far.castShadow=false;
  if(limit<41)close.castShadow=false;
  const poses=[],tones=[],sites=[],q=new T.Quaternion(),m=new T.Matrix4(),v=new T.Vector3();
  function add(x,y,z,scale,a,c=colour(0xffffff)){
    m.compose(v.set(x,y,z),q.setFromAxisAngle(unit,a),scale);
    poses.push(...m.elements);tones.push(c.r,c.g,c.b);sites.push(x,z);
  }
  const dirty=m=>{
    m.visible=m.count>0;
    for(const a of [m.instanceMatrix,m.instanceColor]){
      a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
    }
  };
  function update(x,z){
    close.count=0;if(far)far.count=0;
    const max2=limit*limit;
    for(let i=0;i<sites.length/2;i++){
      const u=sites[2*i]-x,v=sites[2*i+1]-z,d=u*u+v*v;
      if(d>max2)continue;
      const draw=(far&&d>39*39)?far:close,k=draw.count;
      if(k>=capacity)continue;
      const dst=draw.instanceMatrix.array,colors=draw.instanceColor.array;
      for(let j=0;j<16;j++)dst[k*16+j]=poses[16*i+j];
      for(let j=0;j<3;j++)colors[k*3+j]=tones[3*i+j];
      draw.count++;
    }
    dirty(close);if(far)dirty(far);
  }
  return {add,update};
}

// Local grass tiles keep the same seeds when restored. The cache bounds
// memory in long walks, without limiting vegetation to the starting town.
function verge(scene,mask){
  const kinds=[0,1,2,3].map(i=>foliage(scene,thicket(99+i,i),i===2?890:9200));
  for(const m of kinds){m.frustumCulled=false;m.castShadow=false;m.setColorAt(0,colour(0xffffff))}
  const tileSize=9,tiles=new Map();
  function tile(tx,tz){
    const rng=randomSeed(0xabba^Math.imul(tx+79,1093553)^Math.imul(tz+119,93870183));
    const data=[],m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),size=point(0,0,0);
    for(let i=0;i<241;i++){
      const x=(tx+rng())*tileSize,z=(tz+rng())*tileSize;
      const path=mask.at(x,z),shore=Math.abs(z-riverZ(x));
      const amount=.34+.19*sin(z*.82+x*.44)+rng()*.52;
      if(path<1.6+amount*.42||shore<3.62||mask.shade(x,z)>.5||z< -108&&rng()<clamp((-z-108)*.028,0,.92))continue;
      const patch=(sin(x*.48+cos(z*.7))+.67*cos(z*.84+x*.17))*.29+.49;
      if(rng()<.13*mask.litter(x,z)+.06*patch)continue;
      const reed=shore<5.13;
      const kind=reed?1:rng()<.022&&path<4?2:rng()<.41?3:patch<.42||rng()<.22?0:1;
      const h=(.38+amount*.47+patch*.65)*(reed?2:kind===3?.87:.87)*(path<2.34?.56:1),w=.57+rng()*.92;
      const y=height(x,z);
      const c=colour(reed?0xb3956c:kind===1?0xeed4a5:kind===0?0xabca6a:0xf9ebbb,.68+rng()*.58);
      m.compose(v.set(x,y-.025,z),q.setFromAxisAngle(unit,tau*rng()),size.set(w,h,w));
      data.push(kind,...m.elements,c.r,c.g,c.b);
    }
    return Float32Array.from(data);
  }
  let ix=1000,iz=1000;
  return (x,z)=>{
    const tx=Math.floor(x/tileSize),tz=Math.floor(z/tileSize);
    if(tx===ix&&tz===iz)return;
    ix=tx;iz=tz;
    for(const m of kinds)m.count=0;
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      if(i*i+j*j>24)continue;
      let key=(tx+i)*1000+tz+j;
      if(!tiles.has(key))tiles.set(key,tile(tx+i,tz+j));
      let q=tiles.get(key);
      for(let n=0;n<q.length;n+=20){
        const m=kinds[q[n]],k=m.count;
        if(k>=m.instanceMatrix.count)continue;
        const dst=m.instanceMatrix.array,colors=m.instanceColor.array;
        for(let l=0;l<16;l++)dst[16*k+l]=q[n+1+l];
        for(let l=0;l<3;l++)colors[3*k+l]=q[n+17+l];
        m.count++;
      }
    }
    for(const m of kinds){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
    while(tiles.size>190)tiles.delete(tiles.keys().next().value);
  };
}
export function growForest(scene,mask){
  const rng=randomSeed(816359),r=(a,d)=>random(rng,a,d);
  const conifers=[17,941,7233].map(seed=>pool(scene,spruce(seed),spruce(seed,true),177,3500));
  const deciduous=[130,67,84].map(seed=>pool(scene,broad(seed),broad(seed,true),153,2200));
  const shrubs=pool(scene,broad(579,false,true),null,46,810);
  const rocks=[9,471].map(seed=>pool(scene,crags(seed),new T.DodecahedronGeometry(1),122,4100,true));
  const all=[...conifers,...deciduous,shrubs,...rocks],grass=verge(scene,mask);
  const fence=(x,z,d)=>objects.some(o=>(o.x-x)**2+(o.z-z)**2<d*d)||flourTrail.some(o=>(o.x-x)**2+(o.z-z)**2<d*d);
  // Keep the ford and the return path from the broken fence clear. Check
  // the actual trunk and boulder sizes without reseeding the forest.
  function onPath(x,z,r){
    if(x> -23-r&&x< -6+r&&z>23-r&&z<32+r)return true;
    if((x+66)**2+(z-88)**2<(r+6.826)**2)return true;
    if((x-105)**2+(z-9.6)**2<(r+5.73)**2)return true;
    if(Math.abs(x-6)<r+1.23&&z< -5&&z> -19.5)return true;
    if(x< -3||x>26||z<20||z>55)return false;
    for(let i=1;i<homeTrail.length;i++){
      const [a,b]=homeTrail[i-1],[u,v]=homeTrail[i],dx=u-a,dz=v-b;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
      if((x-a-t*dx)**2+(z-b-t*dz)**2<(r+.81)**2)return true;
    }
    return false;
  }
  const choose=a=>a[Math.floor(rng()*a.length)];
  function plant(x,z,pine,size=1,kind=-1){
    const wid=r(.79,1.23)*size;
    const c=pine?choose([0xe5f3ed,0xa6bacd,0xc0e2d9,0xc7dcc1,0xacc897]):choose([0xfff0cc,0xffcb93,0xeccba9,0xffe6c6]);
    const options=pine?conifers:deciduous;
    const group=kind===-1?choose(options):options[kind];
    const yaw=r(0,tau),shade=colour(c,r(.79,1.18));
    if(onPath(x,z,(pine?.268:.214)*wid))return;
    group.add(x,height(x,z),z,point(wid,size,wid),yaw,shade);
    mask.spot(x,z,wid*3.68,pine?.51:1.04,.46);mask.spot(x,z,wid*.97,.16,.901);
    barrier(x,z,(pine?.268:.214)*wid);
  }
  function rock(x,z,size,tall=1){
    const co=colour(choose([0xdaccbb,0xb4bbd0,0xffe5cc,0xc3b9ab,0xcacdd0]),r(.82,1.16));
    const group=choose(rocks),yaw=rng()*tau;
    if(onPath(x,z,size*.88))return;
    group.add(x,height(x,z)-.13*size,z,point(size*1.14,size*tall,size*.93),yaw,co);
    if(size>.263){barrier(x,z,size*.88,tall*size<.82);mask.spot(x,z,size*1.69,.2,.97)}
  }
  for(let i=0;i<5810;i++){
    const x=r(-224,224),z=r(-235,165);
    const inhabited=Math.abs(x)<44&&Math.abs(z)<47;
    const d=pathDistance(x,z),river=Math.abs(z-riverZ(x));
    if(river<5||d<3.16||fence(x,z,3.8))continue;
    if(inhabited&&(blocked(x,z,2.52)||Math.abs(x)<5.9||rng()<.68))continue;
    if(regions.some(([,u,v])=>(x-u)**2+(z-v)**2<324))continue;
    const onRoad=(x+148)*.88-(z-117)*.48,across=(x+148)*.48+(z-117)*.88;
    if(onRoad> -8&&onRoad<100&&Math.abs(across)<5.6+onRoad*.09)continue;
    const far=Math.abs(x)>201||z>145||z< -221;
    if(!far&&blocked(x,z,1.37))continue;
    const moor=.49+.24*sin(.093*x+z*.051)+.26*cos(.112*z-.03*x);
    const pine=z< -123||rng()<clamp(.38-.0014*z+moor*.51,.17,.89);
    const crag=z< -115||x< -91&&z>32||far;
    if(rng()<(crag?.41:.1)&&d>5.4){
      const size=r(.41,crag?3.92:2.45);
      if(!far&&blocked(x,z,size))continue;
      rock(x,z,size,crag?r(.87,2.64):r(.58,1.77));
    }else if(moor>.21||rng()>.63)plant(x,z,pine,r(.65,1.37+moor*.52));
  }
  // The ridge frames the eastern pass. Keep the low view from the cart open.
  for(const [x,z,size,pine] of [[-144.8,120.9,1.22,0],[-151.7,113.1,1.6,1],[-147,111.7,1.08,0],[-139,119.7,1.73,1],
    [-137,116.2,.92,0],[-142.7,106.9,1.4,1],[-133.8,101.4,1.01,0],[-124,112,1.06,1],[-115,112,1.35,0],
    [5.36,23.5,.87,0],[-3.65,14.75,.74,0],[12.16,4.21,.83,0],[-15.72,7.86,.8,0],[5.03,-19.58,1.31,1],
    [-6.19,-18.61,1.06,0],[3.6,-4.1,.71,0],[-8.26,27.47,1.13,1]])
    if(!blocked(x,z,.56)&&!fence(x,z,1.47))plant(x,z,pine,size);
  for(let i=0;i<2790;i++){
    const x=r(-201,203),z=r(-221,147),d=mask.at(x,z);
    if(d<2.34||Math.abs(z-riverZ(x))<3.98||mask.shade(x,z)>.61||blocked(x,z,.27)||fence(x,z,1.75))continue;
    if(i%4||d<3.31){
      const size=r(.51,1.71);
      shrubs.add(x,height(x,z),z,point(size,size*r(.68,1.22),size),rng()*tau,colour(choose([0xc3c096,0xc7c8bf,0xe5ab79,0xffce73])));
      mask.spot(x,z,size*.83,.23,.49);
    }else rock(x,z,r(.17,.8),r(.63,1.48));
  }
  for(const [x,z] of [[-145.5,118.82],[-151,114.53],[-142.3,112.12],[3.7,23.7],[-2.81,14.96],[3.15,-3.8],[5.5,10.36]]){
    shrubs.add(x,height(x,z),z,point(1.47,1.38,1.52),r(0,tau),colour(0xe4cdb0));
    mask.spot(x,z,1.7,.67,.53);
  }
  for(let i=0;i<3410;i++){
    const x=r(-220,220),z=riverZ(x)+choose([-1,1])*r(2.4,5.25);
    if(fence(x,z,2.82)||Math.min(...[-136,0,129].map(v=>Math.abs(v-x)))<3.42||x>19&&x<50)continue;
    rock(x,z,r(.062,.65),r(.44,1.07));
  }
  let lastX=Infinity,lastZ=Infinity;
  return ()=>{
    const {x,z}=season.actor.value;
    if(Math.abs(x-lastX)+Math.abs(z-lastZ)<3)return;
    lastX=x;lastZ=z;
    for(const batch of all)batch.update(x,z);
    grass(x,z);
  };
}
