import {animalHeight} from './ranges.js';
import {T} from './art.js';
import {height,water} from './world.js';
import {noiseCode} from './land.js';

// One bounded mesh of terrain-conforming splashes, one draw for all flying
// droplets. Nothing gets attached permanently to the scene on a hit.
const patches=48,grid=8,N=(grid+1)**2,drops=244;
const fracture=`
  varying vec2 uv0;
  varying vec4 impactData;
  uniform float seconds;
  uniform float dark;
  ${noiseCode}
  float spat(vec2 at,float density,float seed,float chance){
    vec2 p=at*density;
    vec2 c=floor(p);
    vec2 off=(vec2(hash12(c+seed),hash12(c+seed+8.114))-.5)*.49;
    vec2 d=fract(p)-.5-off;
    float r=hash12(c-seed*2.7);
    float rad=.034+.168*pow(hash12(c+14.771),2.);
    d.x*=.76+.74*r;
    float dist=length(d);
    float aa=clamp(fwidth(dist)*.61,.011,.073);
    return step(1.-chance,r)*(1.-smoothstep(rad-aa,rad+aa,dist));
  }
  void main(){
    float age=seconds-impactData.x;
    if(age<0.||age>107.)discard;
    vec2 p=uv0;
    float seed=impactData.y,fatal=impactData.z,force=impactData.w;
    float radius=length(p);
    float fade=(1.-smoothstep(.77,1.,radius))*smoothstep(.0,.087,age)*(1.-smoothstep(75.,107.,age));
    if(fade<.005)discard;
    float broken=grain(p*16.+seed);
    float grit=grain(p*58.-seed);
    float w=grain(p*6.+seed*.33);
    vec2 centre=p-vec2(-.147+.115*w,0.);
    centre.x*=.91;
    float level=.067+.115*force+.155*fatal*smoothstep(.03,2.4,age);
    level*=.21+.53*broken+.13*grit+.78*w;
    float pool=1.-smoothstep(level-.016,level+.016,length(centre));
    vec2 line=vec2(p.x*1.6,p.y+.125*(w-.5));
    float cone=1.-smoothstep(.07,.6,abs(line.y)*(1.36-p.x));
    float spot=spat(p,5.6,seed,.085+.36*cone)*.99;
    spot=max(spot,spat(p,11.9,seed+.39,.132+.16*cone));
    spot=max(spot,spat(line,17.4,seed*1.28,.197*cone)*.81);
    float fleck=smoothstep(.58,.713,grit*.6+.46*broken)*smoothstep(.08,1.,cone)*.49;
    float mask=max(spot,max(fleck,pool*(.88+.12*broken)));
    if(mask<.047)discard;
    float wet=1.-smoothstep(.0,39.,age);
    vec3 rich=mix(vec3(.029,.006,.003),vec3(.202,.0016,.0032),wet);
    vec3 c=rich*(.42+.83*grit+.57*w-.37*pool);
    c+=vec3(.49,.327,.258)*wet*wet*smoothstep(.727,.91,grit)*pool*smoothstep(.42,.82,broken);
    c*=1.-.67*dark;
    gl_FragColor=vec4(c,fade*mask*(.84+.13*wet));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function impact(scene){
  const vertices=new Float32Array(patches*N*3),uv=new Float32Array(patches*N*2),data=new Float32Array(patches*N*4),faces=[];
  for(let n=0;n<patches;n++)for(let y=0;y<=grid;y++)for(let x=0;x<=grid;x++){
    const i=N*n+y*(grid+1)+x;
    uv[i*2]=x*2/grid-1;uv[i*2+1]=y*2/grid-1;
    if(x&&y)faces.push(i-grid-2,i-1,i,i-grid-2,i,i-grid-1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setAttribute('castData',new T.BufferAttribute(data,4).setUsage(T.DynamicDrawUsage));geo.setIndex(faces);
  const surface=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-2,uniforms:{seconds:{value:0},dark:{value:0}},
    vertexShader:`attribute vec4 castData; varying vec2 uv0;varying vec4 impactData;
    void main(){uv0=uv;impactData=castData;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:fracture});
  surface.forceSinglePass=true;
  const splash=new T.Mesh(geo,surface);splash.frustumCulled=false;splash.renderOrder=1;scene.add(splash);
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshStandardMaterial({color:0x850916,roughness:.27,metalness:.08}),drops);
  spray.frustumCulled=false;spray.count=0;scene.add(spray);
  const marker=new T.Object3D(),axis=new T.Vector3(0,1,0),v=new T.Vector3();
  const fly=Array.from({length:drops},()=>({age:1e6}));
  let mark=0,emit=0,alive=0,seconds=0,expiration=0,dirty=false;
  function paint(x,z,dx,dz,size,width,force,killed,delay){
    if(water(x,z))return;
    const a=mark++%patches,seed=Math.random()*32;
    for(let i=a*N;i<(a+1)*N;i++){
      const u=uv[2*i]*size,w=uv[2*i+1]*width;
      const X=x+dx*u-dz*w,Z=z+dz*u+dx*w;
      vertices[3*i]=X;vertices[3*i+1]=height(X,Z)+.009;vertices[3*i+2]=Z;
      data[i*4]=seconds+delay;data[i*4+1]=seed;data[i*4+2]=+killed;data[i*4+3]=force;
    }
    expiration=seconds+108;dirty=true;
  }
  function scatter(victim,source,damage=12){
    if(victim.boss)return;
    const {x,z}=victim;
    const yaw=source?.yaw||0;
    const dx=x-(source?.x??x),dz=z-(source?.z??z);
    const a=Math.hypot(dx,dz)>.01?Math.atan2(dz,dx):yaw-Math.PI/2;
    const bias=source?.strike?.side,dir=a+(bias==='left'?-.65:bias==='right'?.65:(Math.random()-.5)*.55);
    const hit=height(x,z)+(victim.kind==='beast'?(animalHeight[victim.species]??.68):victim.boss?1.77:1.174);
    const killed=victim.hp<=0,force=Math.min(1,.21+damage*.023);
    const mult=victim.hero?.52:victim.species==='hare'?.49:1;
    for(let i=0;i<Math.round(15+force*18);i++){
      const d=fly[emit++%drops];
      const angle=dir+(Math.random()-.5)*(i%4?1.81:5.72);
      const velocity=(.51+Math.random()**1.64*3.14)*(.65+.63*force);
      d.x=x+.09*Math.cos(angle);d.z=z+.09*Math.sin(angle);d.y=hit+.19*(Math.random()-.5);
      d.u=Math.cos(angle)*velocity;d.w=Math.sin(angle)*velocity;d.v=(Math.random()-.27)*(1.96+force);
      d.r=mult*(.004+Math.random()**3*.021);d.age=0;d.fleck=i<4;
    }
    alive=1.75;
    const u=Math.cos(dir),w=Math.sin(dir);
    paint(x+.224*u,z+.224*w,u,w,(.638+.47*force)*mult,.51*mult,force,false,.199);
    if(killed){
      // Pool beneath the retargeted chest after the shoulders settle.
      // Quadrupeds and the spider have a different pivot.
      const distance=victim.kind==='beast'?.08:1.04;
      const face=Number.isFinite(victim.fall)?victim.fall:Math.atan2(-dx,-dz);
      const prone=victim.kind!=='beast';
      const u=prone?-Math.sin(face):-Math.cos(face),w=prone?-Math.cos(face):Math.sin(face);
      paint(x+distance*u,z+distance*w,u,w,.92*mult,.77*mult,.99,true,prone?.807:.475);
    }
  }
  function clear(){mark=alive=expiration=0;spray.visible=splash.visible=false;spray.count=0;for(const d of fly)d.age=1e6}
  function update(dt,visible,n){
    seconds+=dt;
    if(!visible){if(alive||mark)clear();return}
    spray.count=0;
    if(alive>0){
      alive-=dt;
      for(const d of fly){
        if(d.age>1.63)continue;
        d.age+=dt;
        d.x+=d.u*dt;d.z+=d.w*dt;d.v-=10.62*dt;d.y+=d.v*dt;
        if(d.y<=height(d.x,d.z)+.004){
          if(d.fleck)paint(d.x,d.z,d.u/Math.hypot(d.u,d.w),d.w/Math.hypot(d.u,d.w),.189,.081,.39,false,0);
          d.age=1e6;continue;
        }
        marker.position.set(d.x,d.y,d.z);
        marker.quaternion.setFromUnitVectors(axis,v.set(d.u,d.v,d.w).normalize());
        marker.scale.set(d.r*.697,d.r*(1.17+.433*Math.abs(d.v)),d.r*.698);
        marker.updateMatrix();spray.setMatrixAt(spray.count++,marker.matrix);
      }
    }
    spray.visible=spray.count>0;
    if(spray.visible)spray.instanceMatrix.needsUpdate=true;
    if(dirty){
      geo.setDrawRange(0,Math.min(patches,mark)*grid*grid*6);
      geo.attributes.position.needsUpdate=geo.attributes.castData.needsUpdate=true;dirty=false;
    }
    splash.visible=seconds<expiration;
    surface.uniforms.seconds.value=seconds;surface.uniforms.dark.value=n;
  }
  return {scatter,update,clear};
}
