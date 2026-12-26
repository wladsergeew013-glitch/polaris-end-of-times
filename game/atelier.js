import {bindMaps,atlas} from './land.js';
// The Blender export is an ES module so the same offline game directory works
// with WebView2's strict connect-src policy, in a browser host and under Node.
import {T,node,tint} from './art.js';
import {shapeFace} from './portraits.js';
import {underlight} from './strands.js';
import {humanSurface} from './skin.js';
import {meshes,swatches,plates} from './atelier-data.js';

const names=Object.keys(swatches),cache=new Map();
const metal=new Set(['silver','edge','steel','old','iron','brass','blue']);
const fabric=new Set(['shirt','cloth','wool','seam','hemp','stitch']);
const leathers=new Set(['hide','suede','wax','dark','rim','pitch','oak']);
const hairSlots=new Set(['hairDark','hair','hairEdge','brow','stubble']);
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:0,side:T.DoubleSide});
const slot=label=>metal.has(label)?1:fabric.has(label)?2:label==='flesh'?3:label==='eyes'?4:
  hairSlots.has(label)?5:leathers.has(label)?6:label==='pattern'?7:label==='madder'||label==='north'?8:
    label==='skin'?9:label==='lip'?10:0;
surface.onBeforeCompile=shader=>{
  const vary='varying vec3 localP; varying float grainType;\n';
  bindMaps(shader);
  shader.uniforms.underMap={value:atlas('hide')};
  shader.uniforms.dressMap={value:atlas('cloth')};
  shader.uniforms.homeMap={value:atlas('homestead')};
  shader.vertexShader=vary+'attribute float grain;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nlocalP=position; grainType=grain;');
  shader.fragmentShader='uniform sampler2D homeMap,dressMap,underMap;\n'+vary+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=localP;float kind=floor(.5+grainType);
      float distanceFade=1.-smoothstep(2.4,8.,length(vViewPosition));
      vec2 uv=vec2(p.x+.62*p.z,p.y+.077*p.z);
      float tooth=hash12(floor(uv*3570.));
      float shade=grain(uv*39.);
      float fibre=grain(uv*643.);
      float freshness=grain(uv*134.);
      float steel=1.-step(.45,abs(grainType-1.));
      float wet=0.;
      float scatterSkin=0.;
      float relief=.00;
      vec3 glintLight=vec3(0.);
      if(kind==4.){
        vec2 ep=vec2((abs(p.x)-.036)*sign(p.x),p.y-.0011);
        vec2 eye=ep/.00615;
        float r=length(eye);
        float ray=atan(eye.y,eye.x);
        vec3 iris=diffuseColor.rgb*(1.29-.67*eye.y);
        iris=mix(iris,vec3(.25,.154,.063),.61*(1.-smoothstep(.41,.78,r)));
        iris*=.78+.14*sin(23.*ray+1.6*r)+.14*sin(43.*ray)+.21*tooth;
        iris=mix(vec3(.006,.009,.008),iris,1.-smoothstep(.79,.992,r));
        iris=mix(vec3(.003,.002,.003),iris,smoothstep(.363,.442,r));
        vec3 sclera=vec3(.576,.508,.448)*(1.-.3*abs(ep.x)*51.);
        diffuseColor.rgb=mix(iris,sclera,smoothstep(.986,1.08,r));
        diffuseColor.rgb*=1.-.6*smoothstep(.14,.89,eye.y);
        float key=1.-smoothstep(.096,.191,length(eye-vec2(-.327,.326)));
        key+=.46*(1.-smoothstep(.069,.127,length(eye-vec2(.367,-.37))));
        glintLight=key*vec3(1.,.923,.78)+vec3(.038,.055,.059)*pow(max(0.,-eye.y),2.7)*(1.-smoothstep(.51,1.25,r));
        wet=.86;
      }else if(kind==3.||kind==9.||kind==10.){
        scatterSkin=1.;
        float warmth=.1;float spot=0.;
        if(kind==3.){
          vec2 pos=vec2(abs(p.x),p.y);
          float pink=length((pos-vec2(.048,-.028))*vec2(34.,43.));
          float muzzle=length((pos-vec2(0.,-.038))*vec2(42.,62.));
          float socket=length((pos-vec2(.037,.004))*vec2(33.,64.));
          float chin=(1.-smoothstep(-.097,-.051,p.y))*.21;
          warmth=.04+.46*exp(-pink*pink)+.58*exp(-muzzle*muzzle)+.24*exp(-socket*socket);
          float hairline=smoothstep(.037,.099,p.y);
          diffuseColor.rgb*=1.-.46*hairline;
          diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.66,.72),exp(-socket*socket)*.71+chin);
          vec2 seed=uv*256.;
          float fleck=hash12(floor(seed)+vColor.xy*.013);
          spot=smoothstep(.839,.98,fleck)*(1.-smoothstep(.05,.301,length(fract(seed)-.5)));
          spot*=.32*exp(-pink*pink*.54)+.075;
        }
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.13,.685,.689),warmth);
        diffuseColor.rgb*=1.+distanceFade*(.038*(tooth-.5)+.063*(fibre-.5)+.049*(shade-.5)+.06*(freshness-.5)-spot);
        vec3 epidermis=quadrant(underMap,(p.xy+p.zy*vec2(.68,.21))*6.28,kind==9.&&p.y<-.17?vec2(1,1):vec2(0,1));
        diffuseColor.rgb*=.27+epidermis*vec3(.876,1.235,1.422);
        // Neck darkens gradually in the shadow of the hair and jaw.
        if(p.y>1.46)diffuseColor.rgb*=.86-.33*smoothstep(1.498,1.713,p.y);
        wet=.087+.039*fibre;
        relief=.000028*(fibre+freshness+tooth)+.00013*epidermis.r;
      }else if(kind==5.){
        float strands=grain(vec2((p.x+.41*p.z)*1103.+3.*sin(p.y*40.+p.x*6.),p.y*64.));
        diffuseColor.rgb*=.589+.37*strands+.19*shade+.14*fibre;
        wet=.22;relief=.00017*strands;
      }else if(kind==2.||kind==8.||kind==7.){
        vec2 st=p.xy+vec2(.61,.185)*p.z;
        if(kind==7.){
          vec2 ribbon=vec2((p.x+p.z)*2.89,p.y*3.47);
          vec3 trim=quadrant(homeMap,ribbon,vec2(0,0));
          diffuseColor.rgb=trim*1.35;
        }else{
          if(kind==8.)st=(p.xy+vec2(.32,.147)*p.z)*1.72;
          vec3 wool=quadrant(dressMap,st*2.07,vec2(1,1));
          wool=mix(wool,quadrant(homeMap,st*1.14,vec2(1,0)),.22);
          relief=.000331*dot(wool,vec3(.27,.53,.2));
          float yarn=dot(vec3(.26,.64,.1),wool);
          diffuseColor.rgb*=mix(vec3(.69+.94*yarn),.31+wool*2.49,.81);
        }
        diffuseColor.rgb*=.53+.46*shade+.331*freshness+.116*tooth;
        relief+=.000152*(fibre+.4*tooth);
      }else if(kind==6.||kind==1.){
        vec3 scratch=quadrant(dressMap,uv*(kind==6.?2.16:1.75),vec2(0,kind==6.?1.:0.));
        float l=dot(scratch,vec3(.4,.45,.15));
        diffuseColor.rgb*=.72+.35*freshness+.26*fibre;
        if(kind==6.){
          scratch=mix(scratch,quadrant(underMap,uv*3.4,vec2(1,0)),.36);
          diffuseColor.rgb*=.47+scratch*vec3(2.26,3.98,5.75);
          wet=.045+.17*shade+.331*l;
        }else diffuseColor.rgb*=.51+2.18*l;
        relief=.00078*l+.000039*fibre;
      }
    `)
    .replace('#include <normal_fragment_maps>',`
      normal=surfaceBump(normal,-vViewPosition,relief,.26*distanceFade);
    `)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor-.67*wet,.29+.11*tooth,steel);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=.42*steel;`)
    .replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float rimLight=pow(1.-facing,3.);
      vec3 rimColour=mix(vec3(.158,.24,.31),vec3(.88,.68,.39),smoothstep(.22,.96,normal.y));
      outgoingLight+=rimLight*(.134+.39*steel)*rimColour;
      float sheen=pow(max(0.,dot(normal,normalize(vec3(-.57,.32,.71)))),6.);
      outgoingLight+=steel*vec3(.14,.17,.21)*(.13+.61*abs(normal.x+.26*normal.y)+1.08*sheen);
      outgoingLight+=steel*vec3(.18,.13,.087)*pow(max(0.,dot(normal,normalize(vec3(.71,.55,.42)))),8.);
      if(abs(grainType-5.)<.47)outgoingLight=min(outgoingLight,diffuseColor.rgb*.61+vec3(.006,.004,.003));
      outgoingLight+=glintLight+scatterSkin*(diffuseColor.rgb*vec3(.063,.044,.036)+rimLight*vec3(.107,.043,.018));
      #include <opaque_fragment>`);
};
function unpack(key){
  if(cache.has(key))return cache.get(key);
  const bytes=Uint8Array.from(atob(meshes[key]),x=>x.charCodeAt(0));
  const view=new DataView(bytes.buffer),header=view.getUint32(0,true),mapped=header>>>31,n=header&65535;
  const uv=mapped?new Float32Array(n*2):null,lids=mapped?new Int8Array(n*2):null;
  const pos=new Float32Array(n*3),normal=new Float32Array(n*3),shade=new Uint8Array(n),ink=new Uint8Array(n),grain=new Uint8Array(n);
  let o=4;
  for(let i=0;i<n;i++,o+=11){
    for(let j=0;j<3;j++){
      pos[3*i+j]=view.getInt16(o+2*j,true)/10000;
      normal[3*i+j]=view.getInt8(o+6+j)/127;
    }
    const label=names[ink[i]=bytes[o+9]];
    shade[i]=bytes[o+10];
    grain[i]=slot(label);
    if(mapped){
      uv[2*i]=view.getUint16(o+11,true)/65535;uv[2*i+1]=view.getUint16(o+13,true)/65535;
      lids[2*i]=view.getInt8(o+15);lids[2*i+1]=view.getInt8(o+16);o+=6;
    }
  }
  const faces=new Uint16Array((bytes.length-o)/2);
  for(let j=0;j<faces.length;j++)faces[j]=view.getUint16(o+j*2,true);
  const pack={n,pos,normal,shade,ink,grain,faces,uv,lids,plate:plates[key]};
  cache.set(key,pack);return pack;
}

export function paint(skin,hair,dye,race,gloves=false){
  const tone=new T.Color(dye).lerp(new T.Color(0x766c62),.26).multiplyScalar(.67);
  const wool=tone.getHex();
  const colors={
    cloth:wool,seam:tint(wool,1.54),skin,flesh:race==='human'?skin:0xe0aa84,cheek:tint(skin,.77),
    eyes:race==='elf'?0x527f63:race==='dwarf'?0x885429:0x507774,
    lip:new T.Color(skin).lerp(new T.Color(0x9b443c),.67).getHex(),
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
  const record=list.find(r=>r.uv);
  if(record){
    if(list.some(x=>x.plate!==record.plate))throw Error('Different UV sets in a single draw');
    const uv=new Float32Array(n*2);
    let at=0;
    for(const src of list){uv.set(src.uv,at);at+=2*src.n}
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(record.plate!=='silk'){
      g.setAttribute('neutral',new T.BufferAttribute(pos.slice(),3));
      g.userData.lids=record.lids;
    }
  }
  const mesh=new T.Mesh(g,record?humanSurface(record.plate):surface);
  mesh.name=String(parts);mesh.userData.single=true;mesh.castShadow=mesh.receiveShadow=true;
  if(record?.plate==='silk')underlight(mesh,list,colors);
  parent.add(mesh);return mesh;
}

export function portrait(parent,h,race,colors){
  const dwarf=race==='dwarf',fine=!!h.body;
  const head=part(parent,fine?'Softer':'Angular',colors);
  const cut=fine?'.F':'';
  const keys=['Undercoat'+cut];
  shapeFace(head,h,race);
  if(race==='elf')keys.push('Earrings');
  if(h.face===1)keys.push('Notch');
  if(dwarf&&!fine)keys.push('Beard clasps');
  if(keys.length)part(head,keys,colors);
  const hair=[(['Windswept','River','Topknot'][h.style]||'Windswept')+cut];
  if((h.face===2||dwarf)&&!fine)hair.push(dwarf?'Braids':'Salt beard');
  if(hair.length)part(head,hair,colors);
  const size=1.8/(fine?1.63937:1.69003);
  head.position.set(0,.026+size*(fine?1.53246:1.57931),.044);
  if(dwarf)head.scale.set(size*.921,size*1.319,size*1.096);
  else head.scale.set(size,size,size);
  return head;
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
  sheathed.position.set(.222,1.036,.068);sheathed.rotation.set(-2.224,-.06,.062,'YXZ');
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

// Animate the two loose panels locally, keeping the vertices under the knot
// pinned. The same deformation is visible to the shadow pass and the viewer.
export function scarf(torso,colors,fine=false){
  const ends=part(torso,fine?'Ends.F':'Ends',colors);
  const a=ends.geometry.attributes.position,rest=a.array.slice(),k=new Float32Array(a.count);
  for(let i=0;i<k.length;i++)k[i]=Math.max(0,Math.min(1,(1.499-a.getY(i))/.863));
  const sway=new Float32Array(k.length),lift=new Float32Array(k.length),fall=new Float32Array(k.length);
  return (t,run,twist,phase,fold=0)=>{
    const wind=.54+.29*Math.sin(t*.92);
    const turn=T.MathUtils.clamp(twist,-1,1);
    for(let i=0;i<k.length;i++){
      const d=k[i],j=i*3;
      const rip=t*3.23-5*d;
      const drag=run*(.701+.118*Math.cos(phase-3*d))+.172*wind;
      sway[i]=d*(.031*Math.sin(rip)+.082*wind*Math.cos(rip*.63+rest[j])-.27*turn*d);
      lift[i]=d*d*(.372*drag*drag+.28*fold+.015*Math.sin(rip*1.72));
      fall[i]=-d*(.413*drag+.009*Math.sin(rip*2.7)+.09*Math.abs(turn));
      a.setXYZ(i,rest[j]+sway[i],rest[j+1]+lift[i],rest[j+2]+fall[i]);
    }
    a.needsUpdate=true;
    ends.geometry.computeVertexNormals();
  };
}
// Closing an eyelid moves its edge down onto the lower lid. A short hold
// keeps the motion recognisable at 30 Hz without a visible blank frame.
export function expression(head,seed){
  const g=head.geometry,p=g.attributes.position,lids=g.userData.lids;
  if(!lids)return;
  const rows=[];
  for(let i=0;i<p.count;i++){
    const dy=lids[2*i]/10000,dz=lids[2*i+1]/10000;
    if(dy||dz)rows.push([i,p.getY(i),p.getZ(i),dy,dz]);
  }
  let prev=-1;
  return (t,run)=>{
    const phase=(t+seed*.831)%(4.1+.36*Math.sin(seed*17));
    const blink=clamped(1-Math.abs(phase-1.36)/.106);
    const relaxed=.21+.084*run+.022*Math.sin(t*.92+seed);
    const v=relaxed+(1-relaxed)*blink*blink*(3-2*blink);
    if(prev===v)return;
    for(const [i,y,z,dy,dz] of rows){
      p.setY(i,y+v*dy);p.setZ(i,z+v*dz);
    }
    p.needsUpdate=true;prev=v;
  };
}
const clamped=x=>Math.max(0,Math.min(1,x));
