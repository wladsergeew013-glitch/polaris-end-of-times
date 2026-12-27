import * as T from './vendor/three.module.min.js';
export {T};
export const tau=Math.PI*2;
let seed=70354;
export function resetSeed(){seed=70354}
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const pick=arr=>arr[Math.floor(rand()*arr.length)];
export const tint=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
const shapes=new Map(),paint=new Map();
function cached(id,make){
  if(!shapes.has(id)){let g=make();if(g.index)g=g.toNonIndexed();g.computeVertexNormals();shapes.set(id,g)}
  return shapes.get(id);
}
export function node(parent,x=0,y=0,z=0){
  const n=new T.Group();n.position.set(x,y,z);parent?.add(n);return n;
}
export function mesh(parent,g,c,x=0,y=0,z=0){
  if(!paint.has(c))paint.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.82}));
  let m=new T.Mesh(g,paint.get(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
export function box(p,c,x,y,z,w,h,d){
  const m=mesh(p,cached('box',()=>new T.BoxGeometry()),c,x,y,z);m.scale.set(w,h,d);m.userData.primitive=1;return m;
}
export function ball(p,c,x,y,z,a,b=a,d=a,k=0){
  const m=mesh(p,cached('ico'+k,()=>new T.IcosahedronGeometry(1,k)),c,x,y,z);m.scale.set(a,b,d);m.userData.primitive=2;return m;
}
export function cyl(p,c,x,y,z,t,b,h,n=8){
  let ratio=Math.round(100*t/b)/100;
  const m=mesh(p,cached('c'+ratio+'-'+n,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z);
  m.scale.set(b,h,b);m.userData.primitive=3;return m;
}
export function bar(p,c,a,b,r,t=r,n=6){
  const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v);v.addScaledVector(d,.5);
  const m=cyl(p,c,v.x,v.y,v.z,t,r,d.length(),n);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
}
export function face(p,c,verts){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.computeVertexNormals();
  const m=mesh(p,g,c);m.userData.single=true;return m;
}
const solid=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.86,side:T.DoubleSide});
export function bake(root,shadow=true,finish=null){
  if(!root.children.length)return;
  root.updateWorldMatrix(true,true);
  const world=new T.Matrix4().copy(root.matrixWorld).invert(),v=new T.Vector3(),m=new T.Matrix4();
  let length=0;root.traverse(o=>{if(o.isMesh)length+=(o.geometry.index?.count??o.geometry.attributes.position.count)*3});
  const pos=new Float32Array(length),colors=new Float32Array(length);
  const grain=finish?new Float32Array(length):null;
  let i=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    const attr=o.geometry.attributes.position,cc=o.geometry.attributes.color,c=o.material.color;m.multiplyMatrices(world,o.matrixWorld);
    const write=finish?.map(o,grain);
    // Indexed primitives such as a buckle ring must contribute one
    // vertex per triangle corner before we concatenate triangle lists.
    const index=o.geometry.index;
    for(let j=0,count=index?.count??attr.count;j<count;j++){
      const k=index?index.getX(j):j;
      if(write)write(k,i);
      v.fromBufferAttribute(attr,k).applyMatrix4(m);v.toArray(pos,i);
      if(cc){colors[i]=cc.getX(k);colors[i+1]=cc.getY(k);colors[i+2]=cc.getZ(k)}
      else c.toArray(colors,i);
      i+=3;
    }
    if(o.userData.single)o.geometry.dispose();
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();
  if(grain)g.setAttribute("joinery",new T.BufferAttribute(grain,3));
  root.clear();const result=new T.Mesh(g,finish?.material||solid);result.castShadow=shadow;result.receiveShadow=true;result.userData.single=true;root.add(result);
}
export function dispose(root){root.traverse(o=>{if(o.userData.single)o.geometry.dispose();if(o.userData.privateMaterial){o.material.dispose();o.customDepthMaterial?.dispose()}if(o.skeleton)o.skeleton.dispose()});root.removeFromParent()}
export const skins=[0xe0aa84,0xbd8164,0x8c533a,0x57372c,0xbd8b79,0xb99a74];
export const hairs=[0x462e25,0x70381f,0xaf7944,0xe2cca0,0x282424,0x908679];
export const cloths=[0x295a83,0x2d6851,0x8d3f32,0x60475f,0x444557,0xb77936];
export const brass=0xe6a348,edge=0xffd685,iron=0x465269,steel=0x8195a9,ink=0x242034,hide=0x5c3027,leather=0x8e482c;
