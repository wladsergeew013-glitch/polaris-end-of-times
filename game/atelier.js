// The Blender export is an ES module so the same offline game directory works
// with WebView2's strict connect-src policy, in a browser host and under Node.
import {T,node,tint} from './art.js';
import {meshes,swatches} from './atelier-data.js';

const names=Object.keys(swatches),cache=new Map();
const metal=new Set(['silver','edge','steel','old','iron','brass','blue']);
const fabric=new Set(['shirt','cloth','wool','seam','hemp','stitch']);
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:0,side:T.DoubleSide});
surface.onBeforeCompile=shader=>{
  const vary='varying vec3 localP; varying float grainType;\n';
  shader.vertexShader=vary+'attribute float grain;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nlocalP=position; grainType=grain;');
  shader.fragmentShader=vary+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=localP*89.;
      float fibre=sin(2.4*p.x+1.6*p.z+.8*sin(p.y))+sin(p.y*4.5+.7*sin(p.z*3.+p.x));
      float tooth=fract(sin(dot(floor(p*4.),vec3(13.45,72.16,42.7)))*418.39);
      float cloth=step(1.5,grainType);
      float near=1.-smoothstep(2.7,7.,length(vViewPosition));
      diffuseColor.rgb*=1.+near*(.029*fibre+.062*(tooth-.5)+cloth*(.067*fibre+.171*(tooth-.5)));
    `)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float steel=1.-step(.45,abs(grainType-1.));
      roughnessFactor=mix(roughnessFactor,.33+.07*tooth,steel);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=.36*steel;`)
    .replace('#include <opaque_fragment>',`float rimLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=rimLight*(.035+.14*steel)*vec3(.62,.79,.92);
      #include <opaque_fragment>`);
};
function unpack(key){
  if(cache.has(key))return cache.get(key);
  const bytes=Uint8Array.from(atob(meshes[key]),x=>x.charCodeAt(0));
  const view=new DataView(bytes.buffer),n=view.getUint32(0,true);
  const pos=new Float32Array(n*3),normal=new Float32Array(n*3),shade=new Uint8Array(n),ink=new Uint8Array(n),grain=new Uint8Array(n);
  let o=4;
  for(let i=0;i<n;i++,o+=11){
    for(let j=0;j<3;j++){
      pos[3*i+j]=view.getInt16(o+2*j,true)/10000;
      normal[3*i+j]=view.getInt8(o+6+j)/127;
    }
    const label=names[ink[i]=bytes[o+9]];
    shade[i]=bytes[o+10];
    grain[i]=metal.has(label)?1:fabric.has(label)?2:0;
  }
  const faces=new Uint16Array((bytes.length-o)/2);
  for(let j=0;j<faces.length;j++)faces[j]=view.getUint16(o+j*2,true);
  const pack={n,pos,normal,shade,ink,grain,faces};
  cache.set(key,pack);return pack;
}

export function paint(skin,hair,dye,race,gloves=false){
  const tone=new T.Color(dye).lerp(new T.Color(0x766c62),.26).multiplyScalar(.67);
  const wool=tone.getHex();
  const colors={
    cloth:wool,seam:tint(wool,1.54),skin,cheek:tint(skin,.77),
    iris:race==='elf'?0x38bfab:race==='dwarf'?0xa67134:0x53756b,
    hair:tint(hair,.63),hairDark:tint(hair,.29),hairEdge:tint(hair,1.05),brow:tint(hair,.23)
  };
  if(gloves){colors.skin=0x5b3827;colors.cheek=0x794731}
  return names.map(k=>new T.Color(colors[k]??parseInt(swatches[k],16)));
}
export function part(parent,parts,colors,mirror=false){
  const list=(Array.isArray(parts)?parts:[parts]).map(unpack);
  const n=list.reduce((a,p)=>a+p.n,0);
  const pos=new Float32Array(n*3),norm=new Float32Array(n*3),rgb=new Float32Array(n*3),grain=new Uint8Array(n);
  const faces=new (n>65535?Uint32Array:Uint16Array)(list.reduce((a,p)=>a+p.faces.length,0));
  let base=0,k=0;
  for(const p of list){
    pos.set(p.pos,3*base);norm.set(p.normal,3*base);grain.set(p.grain,base);
    for(let i=0;i<p.n;i++){
      const c=colors[p.ink[i]],j=(i+base)*3,s=p.shade[i]/145;
      rgb[j]=c.r*s;rgb[j+1]=c.g*s;rgb[j+2]=c.b*s;
      if(mirror){pos[j]*=-1;norm[j]*=-1}
    }
    for(let i=0;i<p.faces.length;i+=3){
      faces[k++]=base+p.faces[i];faces[k++]=base+p.faces[i+(mirror?2:1)];faces[k++]=base+p.faces[i+(mirror?1:2)];
    }
    base+=p.n;
  }
  const g=new T.BufferGeometry();
  for(const [name,array,size] of [['position',pos,3],['normal',norm,3],['color',rgb,3],['grain',grain,1]]){
    g.setAttribute(name,new T.BufferAttribute(array,size));
  }
  g.setIndex(new T.BufferAttribute(faces,1));
  const mesh=new T.Mesh(g,surface);
  mesh.name=String(parts);mesh.userData.single=true;mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);return mesh;
}

export function portrait(parent,h,race,colors){
  const dwarf=race==='dwarf',fine=!!h.body;
  const keys=[fine?'Softer':'Angular',race==='elf'?'Elven ears':'Ears',
    ['Windswept','River','Topknot'][h.style]||'Windswept'];
  if(h.face===1)keys.push('Notch');
  if(h.face===2||dwarf&&!fine)keys.push(dwarf?'Braids':'Salt beard');
  const face=part(parent,keys,colors);
  face.position.set(0,h.armed||h.fighter?1.743:1.757,.021);
  const size=dwarf?1.23:h.armed?1.015:1.093;
  face.scale.set(size*(fine?1.04:1),size,size);return face;
}

// Every grasp shares its palm socket with the prop. The fingers, thumb and
// pommel cannot slip relative to each other on a blended animation frame.
export function handsFor(arms,colors){
  return arms.map((limb,i)=>{
    const hand=node(limb.joint,0,-.243,.061);
    hand.name=i?'Wrist.L':'Wrist.R';
    const closed=part(hand,'Grasp',colors,!!i),open=part(hand,'Rest',colors,!!i);
    const socket=node(hand,i?-.019:.019,-.082,.017);
    socket.name=i?'Grip.L':'Grip.R';socket.rotation.x=Math.PI/2;
    const setGrip=yes=>{closed.visible=!!yes;open.visible=!yes};
    setGrip(false);
    return {hand,open,closed,socket,setGrip};
  });
}
export function gear(torso,h,colors,hands,kind){
  const edge=h.armed&&!h.sword?'Wayfarer':'Ward';
  const weapon=part(hands[0].socket,edge,colors);
  if(!h.armed)return {weapon};
  const sheathed=part(torso,[edge,h.sword?'Long sheath':'Sheath'],colors);
  sheathed.position.set(.245,1.056,.077);sheathed.rotation.set(-1.95,.11,.08,'YXZ');
  const bow=part(hands[1].socket,'Yew',colors);
  const line=new T.BufferGeometry();
  line.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));
  const string=new T.Line(line,new T.LineBasicMaterial({color:0xe6cf9e}));
  string.userData.single=true;string.frustumCulled=false;bow.add(string);
  const arrow=part(bow,'Reed',colors);
  const quiver=part(torso,'Quiver',colors);quiver.position.set(-.065,1.002,-.212);
  quiver.rotation.set(-.125,0,-.515);
  const backBow=part(torso,'Yew',colors);
  backBow.position.set(-.09,1.224,-.345);backBow.rotation.set(.02,-1.47,.37,'ZXY');
  const backLine=new T.BufferGeometry().setFromPoints([new T.Vector3(0,-.702,-.174),new T.Vector3(0,.702,-.174)]);
  const cord=new T.Line(backLine,string.material);cord.userData.single=true;backBow.add(cord);
  return {weapon,bow,quiver,backBow,sheathed,string,arrow};
}
