// A single animated surface per animal, including eyes, teeth and antlers.
// Source skeletons are independent of Three. Each track stores the evaluated
// joint in bind space, so there is no dependency on Blender's IK constraints.
import {binary} from './binary.js';
import {node,T} from './art.js';
import {atlas,bindMaps} from './land.js';
import {wildlife} from './wildlife-data.js';

const breeds={
  // Metres per model unit. Strides are metres per complete left/right cycle.
  boar:  ['Boar',1,.816,1.744,[0x614d42,0x302725]],
  hare:  ['Hare',1,.418,.836,[0x96836a,0x553b2b]],
  ewe:   ['Ewe',1,.735,1.483,[0xe7d2ab,0x563e33]],
  wolf:  ['Wolf', .417, 1.21, 2.67,[0x635e5b,0x231e21,0xb7ae9e,0x140f0f]],
  fox:   ['Fox',  .209, .77, 1.42,[0xa74d26,0x1e1715,0x23110d,0xf7dec0,0x3f261c]],
  stag:  ['Stag', .416, 1.67, 3.74,[0x855536,0x69513b,0xc99867,0x422c21,0x191115]],
  deer:  ['Deer', .337, 1.44, 2.94,[0x995b39,0x322522,0xe2c194,0x3f231c,0x9a6636,0x120e0f,0xffffff]],
  cow:   ['Cow',  .332, 1.91, 4.12,[0x793f2c,0xd3c0a3,0x352c2c,0xb17b67,0x1d1415,0xfff6de,0xd2b689]],
  horse: ['Horse',.416, 2.11, 4.81,[0x8b4829,0x4a2d21,0xc4a28c,0x352321,0x2d1f1b,0x493634,0xffedc4,0x120d0c]],
  leshy: ['Yeti', .957, 1.72, 2.42,[0x211f0e,0x9fa841,0x34451e,0x5e4936,0x201e1a,0xd4c09a]],
  vodyanoy:['Frog',.68, 1.36, 2.63,[0x161b0e,0xaeebaf,0x37534b,0x8e8665]]
};
export const hasPelt=species=>!!breeds[species];
const resources=new Map(),tmp=new T.Vector3(),tmpQ=new T.Quaternion(),tmpR=new T.Quaternion();
const clamp=u=>Math.max(0,Math.min(1,u));
const smooth=u=>(u=clamp(u),u*u*(3-2*u));
const fract=u=>u-Math.floor(u);
const vCommon=`
  varying vec3 vBind,vNormalBind;
  varying vec2 vCoat;
`;
function material(name){
  const mat=new T.MeshStandardMaterial({roughness:.846,vertexColors:true});
  mat.onBeforeCompile=gl=>{
    bindMaps(gl);
    gl.uniforms.density={value:({Boar:2.27,Hare:4.29,Ewe:2.64,Wolf:1.336,Fox:1.37})[name]||1.24};
    gl.uniforms.peltMap={value:atlas('pelt')};gl.uniforms.forgeMap={value:atlas('forge')};
    gl.vertexShader=vCommon+'attribute vec2 coat;\n'+gl.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vBind=position;vNormalBind=normal;vCoat=coat;`);
    gl.fragmentShader=vCommon+'uniform float density;uniform sampler2D peltMap,forgeMap;\n'+gl.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 point=vBind;
      vec3 lightHair=normalize(vNormalBind);
      // Coordinates are sampled in rest space so the hair follows the skin.
      vec3 w=lightHair*lightHair;w*=w;w/=max(.001,w.x+w.y+w.z);
      float region=floor(vCoat.x+.5);
      float gloss=clamp(vCoat.y,0.,1.);
      float tuft=grain(point.xy*9.7+point.z*vec2(-7.3,1.3));
      vec3 pat=point*density*(region>2.5?1.34:.829);
      float lay=smoothstep(.72,1.52,point.y)*.86;
      vec2 side=vec2(pat.z-lay*pat.y,pat.y+lay*pat.z)*.73;
      vec3 tex;
      vec2 square=region<.5?vec2(0,1):region<1.5?vec2(1,1):region<2.5?vec2(1,0):region<3.5?vec2(0,0):vec2(1,0);
      if(region>1.5&&region<2.5){
        tex=quadrant(forgeMap,side,square)*w.x+
            quadrant(forgeMap,pat.xz,square)*w.y+
            quadrant(forgeMap,pat.xy,square)*w.z;
      }else{
        tex=quadrant(peltMap,region>2.5?pat.zy:side,square)*w.x+
            quadrant(peltMap,pat.xz,square)*w.y+
            quadrant(peltMap,pat.xy,square)*w.z;
      }
      float natural=dot(tex,vec3(.29,.57,.14));
      float relief=sqrt(max(.0,natural))*(region>2.5?2.761:2.684);
      float damp=smoothstep(.07,.96,seasonWet);
      float fleece=1.-smoothstep(.0,.44,gloss);
      vec3 pigment=mix(vec3(1.),mix(vec3(.421+.579*relief),tex*4.52,.092),fleece);
      diffuseColor.rgb*=pigment*(.901+.18*tuft)*(1.-fleece*damp*.14);
      diffuseColor.rgb+=fleece*max(0.,lightHair.y)*smoothstep(.47,.98,tuft)*seasonSnow*.36;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.895-.749*gloss-.061*damp+.038*tuft,.114,.98);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=surfaceBump(normal,-vViewPosition,relief,(region>2.5?.0021:.00091)*fleece);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(vCoat.y>1.1)totalEmissiveRadiance+=diffuseColor.rgb*(vCoat.y-1.)*(.46+seasonNight*2.7);`);
  };
  mat.customProgramCacheKey=()=> 'north-pelt-v1';
  return mat;
}
function joinPigment(p,color,coat,limit){
  // The source is split at hard palette edges. Weld the albedo of the
  // shared seam without merging the eyeball into the socket or the horn.
  const seen=new Map();
  for(let i=0;i<limit;i++){
    const v=p[3*i]+p[3*i+1]*65536+p[3*i+2]*4294967296;
    if(!seen.has(v)){seen.set(v,i);continue}
    const k=seen.get(v);
    for(let j=0;j<3;j++){
      const average=(color[k*3+j]+color[i*3+j])*.5;
      color[k*3+j]=color[i*3+j]=average;
    }
    const damp=(coat[k*2+1]+coat[i*2+1])*.5;
    coat[k*2+1]=coat[i*2+1]=damp;
  }
}
function decode(key){
  if(resources.has(key))return resources.get(key);
  const [name,scale,walk,run,colors]=breeds[key],e=wildlife[name],L=e.layout,N=e.count,K=e.bones.length;
  const raw=binary(e.bytes);
  const indices=new Uint16Array(raw.buffer,L.triangle,e.index),mat=raw.subarray(L.pigment,L.pigment+N);
  const p=Float32Array.from(new Int16Array(raw.buffer,L.point,N*3),v=>v/4096);
  const color=new Float32Array(N*3),coat=new Float32Array(N*2),ink=new T.Color();
  const tints=colors.map(v=>new T.Color(v));
  const dark=new T.Color(0x282325),pale=new T.Color(0xe5dcc4);
  for(let i=0;i<N;i++){
    const m=mat[i],slot=e.slots[m],x=Math.abs(p[i*3]),y=p[i*3+1],z=p[i*3+2];
    let region=0,gloss=0;
    ink.copy(tints[m]||pale);
    if(slot.startsWith('#')){
      ink.set(slot.slice(0,7));gloss=Number(slot.split('/')[1]||0);
      if(name==='Yeti')region=4;
      if(name==='Frog')region=3;
    }else if(name==='Yeti'){
      region=4;gloss=[.74,2.1,0,0,.62,.48][m];
    }else if(name==='Frog'){
      region=3;gloss=[.91,1.97,.172,.158][m];
    }else if(slot.includes('Eye')&&!slot.includes('Lighter')||name==='Stag'&&m===4)gloss=.93;
    else if(/Nose|Hooves|Muzzle|Black/.test(slot))gloss=.59;
    else if(name==='Wolf'){
      region=2;
      if(m===0){
        const mantle=smooth((y-1.76)/.584)*smooth((1.94-z)/.64);
        ink.lerp(dark,.51*mantle);
        ink.lerp(pale,.37*smooth((1.53-y)/.85));
      }
    }else if(name==='Stag'&&m===1&&z>2.72&&y>3&&y<3.74){
      ink.set(0x302324);gloss=.66;
    }else if(name==='Stag'&&m===1&&y>4.06){
      region=4;ink.lerp(pale,.89*smooth((y-4.1)/1.08));
    }else if(name==='Horse'&&m===4)region=1;
    else if(name==='Horse'&&m===2)ink.set(0x603727);
    else if(name==='Stag'&&m===2&&y>3.74&&z>2.09)ink.set(0x794731);
    else if(name==='Deer'&&m===0){
      const dots=Math.sin(z*16+y*7.1)*Math.cos(y*13.7-1.6*z);
      ink.lerp(pale,.51*smooth((dots-.28)/.54)*smooth((y-1.75)/.48)*smooth((1.17-z)/.411));
    }
    if(name==='Boar')region=1;
    if(name==='Ewe')region=2;
    if(name==='Hare'){
      region=2;
      if(!m)ink.lerp(pale,.68*smooth((.149-y)/.058));
    }
    color.set(ink.toArray(),i*3);coat[i*2]=region;coat[i*2+1]=gloss;
  }
  if(e.mouth?.coat)joinPigment(p,color,coat,e.mouth.coat);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(raw.buffer,L.normal,N*3),3,true));
  geo.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(raw.buffer,L.bone,N*4),4));
  geo.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(raw.buffer,L.weight,N*4),4,true));
  geo.setAttribute('color',new T.BufferAttribute(color,3));
  geo.setAttribute('coat',new T.BufferAttribute(coat,2));
  geo.setIndex(new T.BufferAttribute(indices,1));
  if(e.mouth?.chew){
    const {lip,chin,scale}=e.mouth;
    const offsets=new Float32Array(p.length),side=new Float32Array(p.length);
    for(let i=0;i<p.length;i+=3){
      const w=smooth((p[i+2]-chin+.197)/.217)*smooth((lip+.069-p[i+1])/.111)*smooth((p[i+1]-lip+.208)/.121);
      offsets[i+1]=-.049*w*scale;offsets[i+2]=.013*w*scale;
      side[i]=w*scale*.019;
    }
    geo.morphAttributes.position=[new T.BufferAttribute(offsets,3),new T.BufferAttribute(side,3)];
    geo.morphTargetsRelative=true;
  }else if(e.mouth){
    const {first,pivot,angle}=e.mouth;
    const offsets=new Float32Array(p.length),cs=Math.cos(angle),sn=Math.sin(angle);
    for(let i=first*3;i<p.length;i+=3){
      const y=p[i+1]-pivot[1],z=p[i+2]-pivot[2];
      offsets[i+1]=y*(cs-1)-z*sn;
      offsets[i+2]=y*sn+z*(cs-1);
    }
    geo.morphAttributes.position=[new T.BufferAttribute(offsets,3)];
    geo.morphTargetsRelative=true;
  }
  // Three expands this bound for all additive targets, including the jaw
  // delta as though it occurred at the sole. Frame on the closed animal.
  geo.boundingBox=new T.Box3().setFromBufferAttribute(geo.attributes.position);
  const bind=new Float32Array(raw.slice(L.inverse,L.inverse+K*64).buffer);
  const inverse=e.bones.map((_,i)=>new T.Matrix4().fromArray(bind,i*16));
  const clips=Object.fromEntries(Object.entries(e.motions).map(([id,[duration,count,offset]])=>[id,
    {duration,count,values:new Int16Array(raw.buffer,offset,K*count*8)}]));
  const asset={name,geo,mat:material(key),bones:e.bones,clips,inverse,scale,walk:e.stride?.walk*scale||walk,run:e.stride?.run*scale||run};
  resources.set(key,asset);return asset;
}

function blend(bones,clip,time,weight=1){
  if(!clip||weight<=0)return;
  const {count,values:v}=clip;
  const step=Math.min(count-1,Math.max(0,time*(count-1)));
  const f=Math.min(Math.floor(step),count-2),t=step-f,d=bones.length*8;
  let j=f*d;
  for(let i=0;i<bones.length;i++,j+=8){
    const b=bones[i],a=j+d;
    tmp.set(v[j]+(v[a]-v[j])*t,v[j+1]+(v[a+1]-v[j+1])*t,v[j+2]+(v[a+2]-v[j+2])*t).multiplyScalar(1/1024);
    tmpQ.fromArray(v,j+3).normalize().slerp(tmpR.fromArray(v,a+3).normalize(),t);
    const s=(v[j+7]+(v[a+7]-v[j+7])*t)/4096;
    if(weight>=1){b.position.copy(tmp);b.quaternion.copy(tmpQ);b.scale.setScalar(s)}
    else{b.position.lerp(tmp,weight);b.quaternion.slerp(tmpQ,weight);b.scale.setScalar(b.scale.x+(s-b.scale.x)*weight)}
  }
}
export function wildActor(scene,species){
  const data=decode(species),{geo,mat,scale,clips:c}=data;
  const root=node(scene),mesh=new T.SkinnedMesh(geo,mat);
  root.add(mesh);mesh.scale.setScalar(scale);mesh.castShadow=mesh.receiveShadow=true;
  const bones=data.bones.map(name=>{const b=new T.Bone();b.name=name;mesh.add(b);return b});
  mesh.bind(new T.Skeleton(bones,data.inverse),new T.Matrix4());
  mesh.frustumCulled=false;
  const anim={root,mesh,wild:true,bones,head:bones[data.bones.indexOf('Head')],scale,species,animate(t,run,bite,s={}){
    const seed=s.seed||0,clock=t+seed;
    const dist=s.odometer??clock*(run>.68?3.43:1.04);
    const speed=s.pace??run*3.1,weight=s.weight??smooth(speed/.67),rush=smooth((speed-1.41)/1.37);
    const action=s.action,engaged=s.strike;
    const u=s.part??.5;
    const influence=smooth(Math.min(u,1-u)/.093)*(1-weight);
    const look=action==='look'?influence:0,eat=action==='eat'?influence:0;
    blend(bones,c.rest,fract(clock/c.rest.duration));
    if(c.look&&look)blend(bones,c.look,s.part??fract(clock/c.look.duration),look);
    if(c.eat&&eat)blend(bones,c.eat,s.part??fract(clock/c.eat.duration),eat);
    if(weight>.0001){
      if(rush<1)blend(bones,c.walk,s.phase??fract(dist/data.walk),weight);
      if(rush>0)blend(bones,c.run,s.phase??fract(dist/data.run),weight*rush);
    }
    const p=s.attack??(engaged?.t<.32?engaged.t*.5/.31:engaged?.t>=.32?.5+(engaged.t-.32)*.5/.36:-1);
    const strike=smooth(Math.min(p/.18,(1-p)/.17));
    if(strike>0)blend(bones,c.attack,p,strike);
    if(s.recoil>0)blend(bones,c.flinch,(1-s.recoil)*.8,.75*Math.sin((1-s.recoil)*Math.PI));
    if(s.falling>0)blend(bones,c.death,s.falling,smooth(s.falling/.154));
    if(mesh.morphTargetInfluences?.length===2){
      const weight=(1-(s.falling||0))*(eat*.753+.148*(1-rush)),chew=clock*6.86;
      mesh.morphTargetInfluences[0]=weight*(.5+.5*Math.cos(chew));
      mesh.morphTargetInfluences[1]=weight*Math.sin(chew);
    }else if(mesh.morphTargetInfluences){
      const gap=.061+.022*Math.sin(clock*3.4)+rush*.361*weight;
      // The teeth close at damage time, not at the end of the recovery.
      const jaw=smooth((p-.028)/.206)*(1-smooth((p-.385)/.137));
      mesh.morphTargetInfluences[0]=(gap*(1-strike)+.966*jaw)*(1-(s.falling||0))+.22*(s.falling||0);
    }
    const lunge=Math.sin(Math.PI*smooth((p-.147)/.717))**2*strike;
    mesh.position.z=(species==='wolf'?.368:species==='boar'?.306:.14)*lunge;
  }};
  anim.animate(0,0,0);
  return anim;
}
