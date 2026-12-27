// Build the coarser triangle lists once per Blender part. Each range uses
// the same vertex buffers, including expression, UV, joints and pose.
import {T} from './art.js';

const generated=new WeakMap(),variants=new WeakMap(),actors=new WeakMap();
function weave({uv,n},level){
  const tri=[];
  // Every guide has a strip five vertices wide. Preserve every hairline
  // root and tip. Intermediate rows and columns affect the curved profile.
  const across=level===1?2:4,along=level===1?2:4;
  for(let first=0,end;first<n;first=end){
    end=first+5;
    while(end<n&&uv[2*end+1]<uv[2*(end-5)+1])end+=5;
    for(let i=first;i<end-5;i+=5*along){
      const j=Math.min(i+5*along,end-5);
      for(let u=0;u<4;u+=across){
        tri.push(i+u,i+u+across,j+u+across,i+u,j+u+across,j+u);
      }
    }
  }
  return Uint16Array.from(tri);
}
function reduce({pos,n,faces,ink,uv,weave},level){
  if(n<740)return faces;
  const cell=uv?(level===1?.0036:.0061):(level===1?.0053:.0112);
  const hits=new Float32Array(n).fill(10),closest=new Uint16Array(n);
  const links=new Map(),table=new Uint16Array(n),remapped=[];
  for(let i=0;i<n;i++){
    const X=Math.abs(pos[3*i]),Y=pos[3*i+1],Z=pos[3*i+2];
    // Preserve the skin rim over the eyeball and the inner edge of the
    // mouth. At a reduced tessellation both can otherwise cut through.
    const inset=uv&&Z>.049&&(X<.039&&Math.abs(Y+.069)<.018
      ||X>.008&&X<.058&&Math.abs(Y)<.016||X<.026&&Math.abs(Y+.04)<.009);
    const unit=inset?(level===1?.00113:.00168):cell;
    const x=Math.round(pos[3*i]/unit),y=Math.round(pos[3*i+1]/unit),z=Math.round(pos[3*i+2]/unit);
    // Material boundaries and UV seams remain independent vertices.
    const sector=uv?(inset?64:0)+Math.floor(uv[i*2]*6)+8*Math.floor(uv[i*2+1]*6):weave?((Math.round(weave[2*i])&15)+16*Math.floor(weave[2*i+1]*4)):0;
    const k=x+1024*(y+1024*(z+1024*(ink[i]+sector*256)));
    if(!links.has(k))links.set(k,i);
    const set=table[i]=links.get(k);
    const err=(pos[3*i]/unit-x)**2+(pos[3*i+1]/unit-y)**2+(pos[3*i+2]/unit-z)**2;
    if(err<hits[set]){hits[set]=err;closest[set]=i}
  }
  for(let i=0;i<n;i++)table[i]=closest[table[i]];
  for(let j=0;j<faces.length;j+=3){
    const a=table[faces[j]],b=table[faces[j+1]],c=table[faces[j+2]];
    if(a!==b&&a!==c&&b!==c)remapped.push(a,b,c);
  }
  return Uint16Array.from(remapped);
}
function elements(src,level){
  let levels=generated.get(src);
  if(!levels){levels=[];generated.set(src,levels)}
  return levels[level]??=(src.plate==='silk'?weave(src,level):reduce(src,level));
}
function change(set,level){
  if(set.levels[level])return set.levels[level];
  const [full]=set.levels;
  const list=set.sources.map(p=>elements(p,level));
  const size=list.reduce((s,p)=>s+p.length,0);
  if(size>full.index.count*.86)return set.levels[level]=full;
  const index=new full.index.array.constructor(size);
  let base=0,j=0;
  for(let k=0;k<list.length;k++){
    const src=list[k];
    for(let i=0;i<src.length;i+=3){
      index[j++]=base+src[i];index[j++]=base+src[i+(set.mirror?2:1)];index[j++]=base+src[i+(set.mirror?1:2)];
    }
    base+=set.sources[k].n;
  }
  const g=new T.BufferGeometry();
  for(const key in full.attributes)g.setAttribute(key,full.attributes[key]);
  g.setIndex(new T.BufferAttribute(index,1));g.userData=full.userData;
  g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;
  g.addEventListener('dispose',set.clear);
  set.levels[level]=g;variants.set(g,set);
  return g;
}

export function variableDetail(g,sources,mirror){
  if(g.index.count<5000)return;
  const set={sources,mirror,levels:[g],clear(ev){
    if(set.cleared)return;
    set.cleared=true;
    const unique=new Set(set.levels);
    for(const variant of unique)if(variant&&variant!==ev.target)variant.dispose();
  }};
  g.addEventListener('dispose',set.clear);variants.set(g,set);
}
export function rangeFor(actor,eye,fov=54){
  if(!actor?.root.visible||!actor.hands)return;
  let cache=actors.get(actor.root);
  if(!cache){
    const collection=[];
    actor.root.traverse(o=>{
      if(!o.isMesh)return;
      const set=variants.get(o.geometry);
      if(set||o.castShadow)collection.push({o,set,casts:o.castShadow});
    });
    cache={collection,level:0,casts:true};actors.set(actor.root,cache);
  }
  const at=actor.root.position;
  const d=eye?Math.hypot(at.x-eye.x,at.y+1.444*actor.body.scale.y-eye.y,at.z-eye.z):0;
  const scale=d*Math.tan(fov*Math.PI/360)/.5095;
  const level=scale>(cache.level===2?10.7:11.92)?2:scale>(cache.level?3.89:4.632)?1:0;
  const casts=d<(cache.casts?24.75:23);
  if(cache.level===level&&cache.casts===casts)return;
  cache.level=level;cache.casts=casts;
  actor.head.far=level>0;
  for(const item of cache.collection){
    const {o,set}=item;
    if(set)o.geometry=change(set,level);
    o.castShadow=casts&&item.casts;
  }
}
