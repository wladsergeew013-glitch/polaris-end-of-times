// Skeletal hands from Godot XR Tools (Miodrag Sejic, CC0). Coordinate
// conversion lives above the skeleton. Each finger keeps the authored local
// bone axes, so intermediate poses interpolate joints rather than surfaces.
import {binary} from './binary.js';
import {T,node} from './art.js';
import {atlas} from './land.js';
import {joints,holds,shell} from './hands-data.js';

const V=T.Vector3,Q=T.Quaternion;
const quat=([w,x,y,z])=>new Q(x,y,z,w).normalize();
const poses=Object.fromEntries(Object.entries(holds).map(([k,a])=>[k,a.map(quat)]));
const buffers=[],materials=new Map();
function flesh(detail){
  if(buffers[detail])return buffers[detail];
  const {n,bytes}=shell[detail],g=new T.BufferGeometry();
  const data=binary(bytes);
  let i=0;
  function attr(name,format,dim,scale=1){
    const end=i+n*dim*format.BYTES_PER_ELEMENT;
    const packed=new format(data.slice(i,end).buffer);
    const array=scale===1?packed:Float32Array.from(packed,x=>x/scale);
    g.setAttribute(name,new T.BufferAttribute(array,dim));
    i=end;
  }
  attr('position',Int16Array,3,100000);
  attr('normal',Int8Array,3,127);
  attr('uv',Uint16Array,2,65535);
  attr('skinIndex',Uint8Array,4);
  attr('skinWeight',Uint8Array,4,255);
  g.setIndex(new T.BufferAttribute(new Uint16Array(data.slice(i).buffer),1));
  g.computeBoundingSphere();
  return buffers[detail]=g;
}
function skinMaterial(skin,full){
  const key=skin.getHexString()+full;
  if(materials.has(key))return materials.get(key);
  const texture=atlas('gloveless'),orm=atlas('gloveless-orm'),normal=atlas('gloveless-normal');
  normal.colorSpace=orm.colorSpace=T.NoColorSpace;
  const tone=skin.clone().multiply(new T.Color(.96,1.869,2.556)).multiplyScalar(.74);
  const material=new T.MeshStandardMaterial({color:tone,map:texture,roughness:.93,aoMap:orm,
    normalMap:full?normal:null,normalScale:new T.Vector2(.44,.44),metalness:0});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 palm;\n'+shader.vertexShader
      .replace('#include <skinning_vertex>','#include <skinning_vertex>\npalm=transformed;');
    shader.fragmentShader='varying vec3 palm;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=palm-vec3(-.028,.062,0.);
        float toGrip=length(cross(p,normalize(vec3(.101,.31,1.))));
        float cavity=1.-smoothstep(.013,.029,toGrip);
        float wrist=1.-smoothstep(-.012,.037,palm.y);
        float pores=fract(sin(dot(floor(vMapUv*1630.),vec2(12.99,85.57)))*3011.);
        diffuseColor.rgb*=1.-.57*cavity-.48*wrist;
        diffuseColor.rgb*=mix(vec3(1.0),vec3(.75,.74,.72),smoothstep(.085,.116,palm.y));
        diffuseColor.rgb*=vec3(.966,.964,.993);
        diffuseColor.rgb*=mix(vec3(.69,.67,.61),vec3(1.05,1.03,1.),smoothstep(-.012,.067,palm.y));
        diffuseColor.rgb*=.973+.053*pores;
      `);
  };
  material.customProgramCacheKey=()=> 'polaris-skin-xr';
  materials.set(key,material);
  return material;
}

function articulated(skin,full,close){
  const mesh=new T.SkinnedMesh(flesh(+close),skinMaterial(skin,full));
  const bones=joints.map(j=>{
    const b=new T.Bone();
    b.name=j.id;
    b.position.fromArray(j.offset);b.quaternion.copy(quat(j.q));
    return b;
  });
  for(const [i,j] of joints.entries())(j.parent<0?mesh:bones[j.parent]).add(bones[i]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled=false;
  mesh.castShadow=mesh.receiveShadow=true;
  return {mesh,bones};
}

export function pairedHands(arms,skin,full=false,close=false){
  return arms.map((limb,i)=>{
    const hand=node(limb.joint,0,-.243,.061),side=i?-1:1;
    hand.name=i?'Wrist.L':'Wrist.R';
    const {mesh,bones}=articulated(skin,full,close);
    // Blender +Y points to the knuckles, +Z runs towards the index.
    const wrap=node(hand);
    mesh.scale.set(-side,-1,1);
    wrap.add(mesh);
    const socket=node(hand);
    socket.name=i?'Grip.L':'Grip.R';socket.rotation.x=Math.PI/2;
    const prop=new Q().setFromUnitVectors(new V(-side*(i?.109:.098),i?-.311:-.306,1).normalize(),new V(0,0,1));
    const grip=new V(side*(i?.02823:.02767),-.062,0).applyQuaternion(prop);
    const contact=new V(side*.0165,-.1085,.013);
    const loose=new Q(),open=new V(.012*side,-.073,.008);
    const axis=new V(0,-1,0),distal=new V();
    const zAxis=new V(0,0,1),around=new Q();
    function turn(theta){
      around.setFromAxisAngle(zAxis,theta);
      wrap.quaternion.copy(prop).premultiply(around);
      socket.position.copy(grip).applyQuaternion(around);
      distal.copy(axis).applyQuaternion(wrap.quaternion);
    }
    let last='',lastTo='',lastWeight;
    function pose(name,next=name,weight=0){
      if(last===name&&lastTo===next&&weight===lastWeight)return;
      const a=poses[name],b=poses[next];
      const tool=['sword','bow','guard','fist'].includes(name);
      const hook=name==='string'||name==='pinch'||name==='release';
      for(let j=0;j<bones.length;j++)bones[j].quaternion.slerpQuaternions(a[j],b[j],weight);
      socket.position.copy(hook?contact:tool?grip:open);
      wrap.quaternion.copy(tool?prop:loose);
      distal.copy(axis).applyQuaternion(wrap.quaternion);
      last=name;lastTo=next;lastWeight=weight;
    }
    const setGrip=yes=>pose(yes?(i?'bow':'sword'):'loose');
    setGrip(false);
    return {hand,socket,mesh,bones,distal,pose,setGrip,turn,get hold(){return last}};
  });
}
