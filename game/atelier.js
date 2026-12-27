import {binary} from './binary.js';
import {variableDetail} from './detail.js';
import {pairedHands} from './hands.js';
import {stainShader} from './steel.js';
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
const fabric=new Set(['shirt','cloth','wool','seam','hemp','stitch','fray','linen','indigo','gore']);
const leathers=new Set(['hide','suede','wax','dark','rim','pitch','oak','trim']);
const hairSlots=new Set(['hairDark','hair','hairEdge','brow','stubble']);
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:0,side:T.DoubleSide});
const slot=label=>metal.has(label)?1:fabric.has(label)?2:label==='flesh'?3:label==='eyes'?4:
  hairSlots.has(label)?5:leathers.has(label)?6:label==='pattern'?7:label==='madder'||label==='north'?8:
    label==='skin'||label==='nail'?9:label==='lip'?10:label==='mail'?11:
    label==='plates'||label==='worn'?12:label==='quilt'?13:label==='lamb'||label==='pelt'?14:label==='plait'?15:label==='plateCap'?16:label==='mouth'?17:label==='tooth'?18:0;
function characterMaterial(shader,stains=null){
  shader.uniforms.guildMap={value:atlas('guilds')};
  shader.uniforms.forgeMap={value:atlas('forge')};
  if(stains)shader.uniforms.deposits={value:stains};
  const vary='varying vec2 loomUV; varying vec3 localP; varying float grainType;\n';
  bindMaps(shader);
  shader.uniforms.underMap={value:atlas('hide')};
  shader.uniforms.dressMap={value:atlas('cloth')};
  shader.uniforms.homeMap={value:atlas('homestead')};
  shader.vertexShader=vary+'attribute float grain;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nlocalP=position; grainType=grain; loomUV=uv;');
  shader.fragmentShader=(stains?'uniform vec4 deposits;':'')+'uniform sampler2D homeMap,dressMap,underMap,forgeMap,guildMap;\n'+vary+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=localP;float kind=floor(.5+grainType);
      float distanceFade=1.-smoothstep(2.4,8.,length(vViewPosition));
      vec2 uv=vec2(p.x+.62*p.z,p.y+.077*p.z);
      float tooth=hash12(floor(uv*3570.));
      float shade=grain(uv*39.);
      float fibre=grain(uv*643.);
      float freshness=grain(uv*134.);
      float steel=1.-step(.45,abs(grainType-1.));
      float wet=0.,stain=0.;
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
      }else if(kind==12.){
        // The UV seam is at the back. Keep the studs at the foot of every
        // shingle, even on the opposite side of the ribs.
        vec2 tile=fract(loomUV);
        vec3 scale=textureGrad(guildMap,vec2(.004,.504)+.492*tile,dFdx(loomUV)*.492,dFdy(loomUV)*.492).rgb;
        float patina=dot(scale,vec3(.27,.64,.09));
        diffuseColor.rgb*=.197+3.46*scale;
        relief=.0067*patina+.003*(1.-fract(loomUV.y*7.));
        steel=.386+.185*patina;
      }else if(kind==13.){
        vec3 batting=quadrant(guildMap,loomUV,vec2(1,1));
        diffuseColor.rgb*=vec3(1.38,1.64,1.92)*batting+.179;
        relief=.0053*batting.r+.00019*tooth;
      }else if(kind==14.){
        vec2 flow=vec2(uv.x*2.6,uv.y*3.1)+.14*shade;
        vec3 fleece=quadrant(guildMap,flow,vec2(1,0));
        diffuseColor.rgb*=(.063+vec3(1.19,1.51,1.73)*fleece)*(.71+.38*shade+.09*tooth);
        relief=.00195*fleece.r+.00044*fibre;
        wet=.087;
      }else if(kind==15.){
        vec3 braid=textureGrad(guildMap,.5*vec2(.008+.984*fract(loomUV.x),loomUV.y),
          dFdx(loomUV)*.5,dFdy(loomUV)*.5).rgb;
        diffuseColor.rgb=braid*(.75+.43*freshness+.22*shade)*vColor.r*1.35;
        relief=.00077*braid.r+.00024*fibre;
      }else if(kind==16.){
        vec3 fold=quadrant(forgeMap,vec2(p.z*3.1+p.x*2.35,p.y*2.38),vec2(0,1));
        diffuseColor.rgb*=.265+2.6*fold;
        steel=.372;
        relief=.000741*fold.r;
      }else if(kind==11.){
        vec2 chainUV=vec2(p.x+p.z*.51,p.y+p.z*.112)*2.68;
        vec3 link=quadrant(forgeMap,chainUV,vec2(0,0));
        relief=.00198*link.r;
        diffuseColor.rgb*=.117+link*1.41;
        steel=.272;
      }else if(kind==6.||kind==1.){
        vec3 scratch=quadrant(dressMap,uv*(kind==6.?2.16:1.75),vec2(0,kind==6.?1.:0.));
        float l=dot(scratch,vec3(.4,.45,.15));
        diffuseColor.rgb*=.72+.35*freshness+.26*fibre;
        if(kind==6.){
          scratch=mix(scratch,quadrant(underMap,uv*3.4,vec2(1,0)),.42);
          vec3 wear=quadrant(forgeMap,vec2(p.x-p.z*.72,p.y+p.z*.46)*3.11+.324,vec2(1,1));
          scratch=mix(scratch,wear,.38*distanceFade);
          l+=wear.r*.59*distanceFade;
          diffuseColor.rgb*=.47+scratch*vec3(2.26,3.98,5.75);
          wet=.045+.17*shade+.331*l;
        }else{
          vec2 forged=vec2(p.z+.51*p.x,p.y)*vec2(4.5,1.08)+vec2(.242,.063);
          vec3 folded=quadrant(forgeMap,forged,vec2(0,1));
          l=dot(folded,vec3(.317,.58,.103));
          diffuseColor.rgb*=.41+4.14*l;
        }
        relief=.00078*l+.000039*fibre;
      }
      ${stains?stainShader:''}
    `)
    .replace('#include <normal_fragment_maps>',`
      normal=surfaceBump(normal,-vViewPosition,relief,.26*distanceFade);
    `)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor-.67*wet,.25+.087*tooth+.15*grain(p.zy*149.),steel);
      roughnessFactor=mix(roughnessFactor,.437-.277*clamp(wet,0.,1.),stain);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=.61*steel*(1.-stain);`)
    .replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float rimLight=pow(1.-facing,3.);
      vec3 rimColour=mix(vec3(.158,.24,.31),vec3(.88,.68,.39),smoothstep(.22,.96,normal.y));
      float bare=steel*(1.-stain);
      if(grainType>10.9&&grainType<12.1||grainType>15.9)bare*=.26;
      outgoingLight+=rimLight*(.094+.27*bare)*rimColour;
      float sheen=pow(max(0.,dot(normal,normalize(vec3(-.57,.32,.71)))),6.);
      vec3 reflected=reflect(normalize(-vViewPosition),normal);
      float mirror=smoothstep(-.4,.36,reflected.y);
      vec3 ambientReflection=mix(vec3(.018,.012,.007),vec3(.187,.263,.335),mirror);
      float sunBand=exp(-abs(reflected.y+.12+reflected.x*.23)*15.);
      outgoingLight+=bare*(ambientReflection*(.29+.36*abs(normal.x)+.39*sheen)+sunBand*.24);
      outgoingLight+=stain*(.037+wet*.57)*pow(max(0.,dot(normal,normalize(vec3(-.69,.13,.73)))),32.);
      outgoingLight+=bare*vec3(.18,.13,.087)*pow(max(0.,dot(normal,normalize(vec3(.71,.55,.42)))),8.);
      if(abs(grainType-5.)<.47)outgoingLight=min(outgoingLight,diffuseColor.rgb*.61+vec3(.006,.004,.003));
      outgoingLight+=glintLight+scatterSkin*(diffuseColor.rgb*vec3(.063,.044,.036)+rimLight*vec3(.107,.043,.018));
      #include <opaque_fragment>`);
};
surface.onBeforeCompile=shader=>characterMaterial(shader);
function unpack(key){
  if(cache.has(key))return cache.get(key);
  const bytes=binary(meshes[key]);
  const view=new DataView(bytes.buffer),header=view.getUint32(0,true),mapped=header>>>31,n=header&65535;
  const weave=header&0x40000000?new Float32Array(n*2):null;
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
    if(weave){
      weave[2*i]=view.getUint16(o+11,true)/4096;weave[2*i+1]=view.getUint16(o+13,true)/4096;o+=4;
    }
    if(mapped){
      uv[2*i]=view.getUint16(o+11,true)/65535;uv[2*i+1]=view.getUint16(o+13,true)/65535;
      lids[2*i]=view.getInt8(o+15);lids[2*i+1]=view.getInt8(o+16);o+=6;
    }
  }
  const faces=new Uint16Array((bytes.length-o)/2);
  for(let j=0;j<faces.length;j++)faces[j]=view.getUint16(o+j*2,true);
  const pack={n,pos,normal,shade,ink,grain,faces,uv,lids,weave,plate:plates[key]};
  cache.set(key,pack);return pack;
}

export function paint(skin,hair,dye,race,gloves=false){
  const tone=new T.Color(dye).lerp(new T.Color(0x766c62),.26).multiplyScalar(.67);
  const wool=tone.getHex();
  const colors={
    cloth:wool,seam:tint(wool,1.54),skin,flesh:race==='human'?skin:0xe0aa84,cheek:tint(skin,.77),
    quilt:tint(wool,1.07),indigo:tint(wool,.47),
    eyes:race==='elf'?0x527f63:race==='dwarf'?0x885429:0x507774,
    lip:new T.Color(skin).lerp(new T.Color(0x9b443c),.67).getHex(),
    iris:race==='elf'?0x38bfab:race==='dwarf'?0xa67134:0x53756b,
    hair:tint(hair,.63),hairDark:tint(hair,.29),hairEdge:tint(hair,1.05),brow:tint(hair,.23)
  };
  if(gloves){colors.skin=0x5b3827;colors.cheek=0x794731}
  return names.map(k=>new T.Color(colors[k]??parseInt(swatches[k],16)));
}
export function part(parent,parts,colors,mirror=false,articulated=false){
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
  if(articulated){
    let start=0;
    g.userData.panels=list.map((p,i)=>{
      const first=start;start+=p.n;
      return {first,end:start,name:(Array.isArray(parts)?parts[i]:parts).replace(/\.F$/,'')};
    });
  }
  for(const [name,array,size] of [['position',pos,3],['normal',norm,3],['color',rgb,3],['grain',grain,1]]){
    g.setAttribute(name,new T.BufferAttribute(array,size));
  }
  g.setIndex(new T.BufferAttribute(faces,1));
  const record=list.find(r=>r.uv);
  if(list.some(src=>src.weave)){
    const uv=new Float32Array(n*2);
    let at=0;
    for(const src of list){if(src.weave)uv.set(src.weave,at);at+=2*src.n}
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
  }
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
  variableDetail(g,list,mirror);
  const Shape=articulated?T.SkinnedMesh:T.Mesh;
  const mesh=new Shape(g,record?humanSurface(record.plate):surface);
  mesh.name=String(parts);mesh.userData.single=true;mesh.castShadow=mesh.receiveShadow=true;
  if(record?.plate==='silk')underlight(mesh,list,colors);
  parent.add(mesh);return mesh;
}

// Turn around the base of the skull. The clavicles have to stay under the
// collar, even with a shoulder drawn all the way back in the archery pose.
function cervicalJoint(head,torso){
  const g=head.geometry,p=g.attributes.position;
  const indices=new Uint8Array(4*p.count),weights=new Float32Array(4*p.count);
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),z=p.getZ(i);
    const base=1-T.MathUtils.smoothstep(y,-.16,-.079-.046*T.MathUtils.smoothstep(z,-.01,.066));
    const collar=1-T.MathUtils.smoothstep(y,-.165,-.128);
    p.setX(i,p.getX(i)*(1-.32*collar));
    p.setZ(i,z+(z+.037)*(-.22*collar));
    indices[i*4+1]=1;weights[i*4]=1-base;weights[i*4+1]=base;
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  g.computeVertexNormals();
  const skull=new T.Bone(),base=new T.Bone();
  head.add(skull);torso.add(base);
  base.position.copy(head.position);base.scale.copy(head.scale);
  head.bind(new T.Skeleton([skull,base],[new T.Matrix4(),new T.Matrix4()]),new T.Matrix4());
  const pivot=new T.Vector3(0,-.074,-.039),v=new T.Vector3();
  head.updateMatrix=function(){
    v.copy(pivot).applyQuaternion(this.quaternion).negate().add(pivot).add(this.position);
    this.matrix.compose(v,this.quaternion,this.scale);
    this.matrixWorldNeedsUpdate=true;
  };
}
// Below the belt the outer cloth spans both legs. It can spread across
// the two knees but a toe turning out must not twist the entire hem with it.
const apronMotion=`
  #include <skinning_vertex>
  if(position.y<.94&&hanging>.0){
    vec3 k0=(bindMatrixInverse*getBoneMatrix(2.)*vec4(-.104,.511,0.,1.)).xyz;
    vec3 k1=(bindMatrixInverse*getBoneMatrix(3.)*vec4( .104,.511,0.,1.)).xyz;
    vec3 a0=(bindMatrixInverse*getBoneMatrix(4.)*vec4(-.104,.132,0.,1.)).xyz;
    vec3 a1=(bindMatrixInverse*getBoneMatrix(5.)*vec4( .104,.132,0.,1.)).xyz;
    float l=clamp((.935-position.y)/.43,0.,1.);
    float hem=1.-smoothstep(.21,.62,position.y);
    float cover=smoothstep(-.19,.19,position.x);
    vec3 q0=mix(k0,a0,hem*.67);
    vec3 q1=mix(k1,a1,hem*.67);
    float ahead=smoothstep(-.183,.183,position.z);
    float breadth=abs(q0.z-q1.z);
    float extension=abs(a0.z-a1.z);
    float gather=mix(q0.z,q1.z,cover);
    float edge=.5*(q0.z+q1.z)+(ahead-.5)*breadth;
    float outer=mix(gather,edge,.39+.521*smoothstep(.03,.176,abs(position.z)));
    float smoothStep=.105*hem*(k0.z+k1.z);
    vec3 cloth=position;
    cloth.x+=l*mix(q0.x+.104,q1.x-.104,cover);
    cloth.y+=l*(.41*mix(k0.y-.511,k1.y-.511,cover)
                     +hem*(.126*extension+.048*breadth)+.086*outer*outer);
    cloth.z+=outer*l+smoothStep;
    float z=max(sleeve(cloth,k0,a0,-.104),sleeve(cloth,k1,a1,.104));
    float front=smoothstep(.019,.124,position.z);
    // Retain the difference in depth between the apron and the skirt
    // under it as they pass over the leg, even at full extension.
    cloth.z+=front*.934*max(0.,z+.043+.022*hanging-cloth.z);
    cloth.z+=front*.016*(hanging-1.);
    transformed=mix(transformed,cloth,1.-smoothstep(.789,.941,position.y));
  }
`;
const linen=surface.clone(),linenDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
const drapeSurface=`
  attribute float hanging;
  float sleeve(vec3 p,vec3 k,vec3 a,float x){
    // Line of the leg at the current cloth height. Carry enough slack
    // above the bent knee so the advancing boot does not cut the lining.
    vec3 hip=vec3(x,.945,0.);
    float rise=clamp((.946-p.y)/max(.03,.945-k.y),0.,1.);
    float dip=clamp((k.y-p.y)/max(.147,k.y-a.y),0.,1.);
    vec3 q=mix(mix(hip,k,rise),a,dip);
    float radius=.134-.015*dip;
    float beyond=max(0.,abs(q.x-p.x)-.034);
    return q.z+radius-3.98*beyond*beyond+.032*smoothstep(.094,.334,k.z);
  }
`;
const flex=shader=>{shader.vertexShader=drapeSurface+shader.vertexShader.replace('#include <skinning_vertex>',apronMotion)};
linenDepth.onBeforeCompile=flex;
linen.onBeforeCompile=shader=>{characterMaterial(shader);flex(shader)};
linen.customProgramCacheKey=()=> 'polaris-hem';
export function tailor(body,torso,legs,parts,colors){
  const shirt=part(body,parts,colors,false,true),waist=node(body);
  const long=parts.some(id=>/^(Kirtle|Coattails|Skirt mantle|Fire apron|Arden)/.test(id));
  if(long){
    shirt.material=linen;shirt.customDepthMaterial=linenDepth;
  }
  const g=shirt.geometry,p=g.attributes.position;
  const hanging=long?new Float32Array(p.count):null;
  const ids=new Uint8Array(4*p.count),weights=new Float32Array(4*p.count);
  for(const panel of g.userData.panels){
    const cloth=!['Workbelt','Harness','Duty belt','Sash','Madder','Sheepskin','Wolf cape'].includes(panel.name);
    for(let i=panel.first;i<panel.end;i++){
      const y=p.getY(i),x=p.getX(i);
      const under=panel.name==='Waycoat'||panel.name==='Gambeson';
      if(long&&cloth&&!under)hanging[i]=panel.name==='Linen apron'?2:1;
      if(long&&panel.name==='Waycoat'&&y<.877)p.setY(i,.873+.06*(y-.877));
      if(under&&long&&y<1.002){
        const scale=.379+.621*T.MathUtils.smoothstep(y,.817,1.005);
        p.setX(i,x*scale);p.setZ(i,p.getZ(i)*scale);
      }
      if(panel.name==='Madder'&&y<1.522&&p.getZ(i)>.037&&parts.some(id=>/^(Lamellar|Brigandine|Hauberk)/.test(id))){
        p.setZ(i,p.getZ(i)+.026*(1-T.MathUtils.smoothstep(y,1.417,1.522)));
      }
      const chest=T.MathUtils.smoothstep(y,1.051,1.361);
      const hem=cloth?.968*(1-T.MathUtils.smoothstep(y,.816,.977)):0;
      const side=T.MathUtils.smoothstep(x,-.111,.111);
      const j=i*4;
      if(y<.644&&cloth){
        const shin=1-T.MathUtils.smoothstep(y,.412,.644);
        for(let l=0;l<2;l++){
          const k=side*l+(1-side)*(1-l);
          ids[j+l]=2+l;ids[j+2+l]=4+l;
          weights[j+l]=(1-shin)*k;weights[j+2+l]=shin*k;
        }
      }else{
        ids[j+1]=1;ids[j+2]=2;ids[j+3]=3;
        weights[j]=chest;weights[j+1]=1-chest-hem;
        weights[j+2]=hem*(1-side);weights[j+3]=hem*side;
      }
    }
  }
  if(long)g.setAttribute('hanging',new T.BufferAttribute(hanging,1));
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  shirt.bind(new T.Skeleton([torso,waist,...legs,...legs.map(leg=>leg.joint)],
    [new T.Matrix4(),new T.Matrix4(),...legs.map(leg=>new T.Matrix4().makeTranslation(-leg.position.x,-leg.position.y,0)),
      ...legs.map(leg=>new T.Matrix4().makeTranslation(-leg.position.x,-leg.position.y-leg.joint.position.y,0))]),new T.Matrix4());
  return waist;
}
export function portrait(parent,h,race,colors){
  const dwarf=race==='dwarf',fine=!!h.body;
  const head=part(parent,fine?'Softer':'Angular',colors,false,true);
  const cut=fine?'.F':'';
  const keys=['Undercoat'+cut];
  shapeFace(head,h,race);
  if(race==='elf')keys.push('Earrings');
  if(h.face===1)keys.push('Notch');
  const plaited=dwarf&&h.id!=='worker';
  if(plaited&&!fine)part(head,'Beard clasps',colors);
  if(race==='orc')part(head,'Tusks'+cut,colors);
  const hats={gateWest:'Spangenhelm',gateEast:'Spangenhelm',dan:'Spangenhelm',
    ost:'Felt hat',torr:'Felt hat',farmer:'Felt hat',ruta:'Kerchief',mira:'Kerchief'};
  if(hats[h.id])keys.push(hats[h.id]);
  if(h.style===5)keys.push('Braid rings');
  part(head,keys,colors);
  const hair=[(['Windswept','River','Topknot','Reedcut','Parted','Plaits'][h.style]||'Windswept')+cut];
  if((h.face===2||dwarf)&&!fine)part(head,plaited?'Braids':'Salt beard',colors);
  if(hair.length)part(head,hair,colors);
  const size=1.8/(fine?1.63937:1.69003);
  head.position.set(0,.026+size*(fine?1.53246:1.57931),.044);
  if(dwarf)head.scale.set(size*.921,size*1.319,size*1.096);
  else head.scale.set(size,size,size);
  cervicalJoint(head,parent);
  return head;
}

export function handsFor(arms,colors,hero=false,close=false){
  return pairedHands(arms,colors[names.indexOf('skin')],hero,close);
}
export function gear(torso,h,colors,hands,kind){
  const edge=h.weaponChoice||(h.armed&&!h.sword?'Wayfarer':'Ward');
  const weapon=part(hands[0].socket,edge,colors);
  if(!h.armed)return {weapon};
  weapon.material=surface.clone();
  weapon.userData.stains=new T.Vector4(0,0,0,0);
  weapon.material.onBeforeCompile=shader=>characterMaterial(shader,weapon.userData.stains);
  weapon.material.customProgramCacheKey=()=> 'polaris-blade';
  weapon.userData.privateMaterial=true;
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

// Pin both panels at the knot. The displacement is shared with the
// shadow pass. Update the local normal with the inverse transpose of the
// deformation instead of recomputing a whole mesh on the CPU every frame.
const mantle=`
  uniform vec4 garment;
  uniform float tuck;
  vec3 shawl(vec3 p){
    float d=clamp((1.499-p.y)/.863,0.,1.);
    float t=garment.x,phase=garment.y,turn=garment.z;
    float wind=.54+.29*sin(t*.92);
    float rip=t*3.23-5.*d;
    float drag=garment.w*(.701+.118*cos(phase-3.*d))+.172*wind;
    return d*vec3(.031*sin(rip)+.082*wind*cos(rip*.63+p.x)-.27*turn*d,
       d*(.372*drag*drag+.28*tuck+.015*sin(rip*1.72)),
       -.413*drag-.009*sin(rip*2.7)-.09*abs(turn));
  }
`;
export function scarf(torso,colors,fine=false){
  const ends=part(torso,fine?'Ends.F':'Ends',colors);
  const motion={garment:{value:new T.Vector4()},tuck:{value:0}};
  const inject=shader=>{
    Object.assign(shader.uniforms,motion);
    shader.vertexShader=mantle+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed+=shawl(position);');
  };
  const mat=ends.material=surface.clone();
  ends.userData.privateMaterial=true;
  ends.frustumCulled=false;
  mat.onBeforeCompile=shader=>{
    characterMaterial(shader);inject(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      vec3 dy=vec3(0.,1.,0.)+(shawl(position+vec3(0.,.002,0.))-shawl(position))/.002;
      vec3 dx=vec3(1.,0.,0.)+(shawl(position+vec3(.002,0.,0.))-shawl(position))/.002;
      vec3 dz=vec3(0.,0.,1.);
      objectNormal=mat3(cross(dy,dz),cross(dz,dx),cross(dx,dy))*objectNormal;
    `);
  };
  mat.customProgramCacheKey=()=> 'polaris-mantle';
  ends.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  ends.customDepthMaterial.onBeforeCompile=inject;
  return (t,run,twist,phase,fold=0)=>{
    motion.garment.value.set(t,phase,T.MathUtils.clamp(twist,-1,1),run);
    motion.tuck.value=fold;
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
  return (t,run,down=0)=>{
    const phase=(t+seed*.831)%(4.1+.36*Math.sin(seed*17));
    const blink=clamped(1-Math.abs(phase-1.36)/.106);
    const relaxed=.21+.084*run+.022*Math.sin(t*.92+seed);
    const v=Math.max(clamped((down-.28)*3),head.far?.216:relaxed+(1-relaxed)*blink*blink*(3-2*blink));
    if(prev===v)return;
    for(const [i,y,z,dy,dz] of rows){
      p.setY(i,y+v*dy);p.setZ(i,z+v*dz);
    }
    p.needsUpdate=true;prev=v;
  };
}
const clamped=x=>Math.max(0,Math.min(1,x));
