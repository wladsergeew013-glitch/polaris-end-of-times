import {T} from './art.js';
import {height,water} from './world.js';

// One draw call for a soft contact shadow under each character, following
// the same terrain triangles as the soles. Keep it even in economy mode.
export function contactShadows(scene){
  const count=84,n=7,row=n+1,v=row*row;
  const xyz=new T.BufferAttribute(new Float32Array(count*v*3),3);
  const rgba=new T.BufferAttribute(new Float32Array(count*v*4),4);
  const g=new T.BufferGeometry(),indices=[];
  for(let k=0;k<count;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=k*v+j*row+i;
    indices.push(a,a+row,a+row+1,a,a+row+1,a+1);
  }
  g.setIndex(indices);g.setAttribute('position',xyz);g.setAttribute('color',rgba);
  xyz.setUsage(T.DynamicDrawUsage);rgba.setUsage(T.DynamicDrawUsage);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  scene.add(mesh);mesh.frustumCulled=false;mesh.renderOrder=-2;
  let next=0;
  function shade(actor,r,k=1,behind=0){
    if(!actor?.visible||next>=count)return;
    const x=actor.position.x-behind*Math.sin(actor.rotation.y),z=actor.position.z-behind*Math.cos(actor.rotation.y);
    const y=actor.position.y;
    if(water(x,z))return;
    const delta=Math.abs(height(x,z)-y);
    if(delta>1.15)return;
    const start=v*next++,strength=k*Math.max(.2,1-delta);
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=i*2/n-1,w=j*2/n-1,p=x+u*r,q=z+w*r*.84,index=start+j*row+i;
      const t=Math.max(0,1-u*u-w*w);
      xyz.setXYZ(index,p,height(p,q)+.019,q);
      rgba.setXYZW(index,.011,.008,.025,.64*strength*t*t);
    }
  }
  return (s,editor,player,npcs,foes,herd=[])=>{
    mesh.visible=!editor;
    if(editor)return;
    next=0;
    shade(player.root,.67,s.motion?.kind==='jump'?.36:1);
    const nearby=p=>Math.abs(p.x-s.x)<16&&Math.abs(p.z-s.z)<16;
    for(const id in npcs){
      const o=npcs[id].root;if(o.visible&&nearby(o.position))shade(o,.608);
    }
    for(const e of herd)if(e.root.visible&&nearby(e.root.position))shade(e.root,e.species==='ewe'?.66:1.081);
    foes.forEach((e,i)=>{
      if(!e.root.visible||!nearby(e.root.position))return;
      const a=s.foes[i];
      if(e.hands&&a.hp<=0){
        const fall=Math.min(1,(s.seconds-a.died)*1.36);
        shade(e.root,.567,.88);
        shade(e.root,.782,.825*fall,.638*fall);
        shade(e.root,.621,.753*fall,1.14*fall);
      }else shade(e.root,a.boss?1.54:a.kind==='beast'?a.species==='hare'?.31:.89:.643);
    });
    g.setDrawRange(0,n*n*6*next);
    xyz.needsUpdate=rgba.needsUpdate=true;
  };
}
