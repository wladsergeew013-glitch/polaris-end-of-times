// The colour atlases are sampled in metres, so the scale stays constant
// across the valley, independent of tile size and camera distance.
import * as T from './vendor/three.module.min.js';
import {ground,riverZ,road,buildings,clamp} from './world.js';

const images=new Map(),pending=new Set();
export function painting(){return pending.size>0}
export function atlas(name){
  if(images.has(name))return images.get(name);
  // Node pose tests use the same material graph without a browser image loader.
  const done=()=>pending.delete(name);
  if(typeof document!=='undefined')pending.add(name);
  const texture=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load('./paint/'+name+'.png',done,undefined,done);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  images.set(name,texture);
  return texture;
}
export function randomSeed(seed){
  let x=seed;
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
}
export const season={
  time:{value:0},night:{value:0},wet:{value:.3},wind:{value:.56},snow:{value:0},
  sun:{value:new T.Vector3(-.6,.6,-.6).normalize()},light:{value:new T.Color()},
  actor:{value:new T.Vector3()},viewDepth:{value:0},cold:{value:0}
};
export const noiseCode=`
  float hash12(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float grain(vec2 v){
    vec2 i=floor(v),f=fract(v);
    f=f*f*(3.-2.*f);
    return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),
               mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);
  }
  float cloud(vec2 v){
    mat2 r=mat2(1.38,1.56,-1.56,1.38);
    float a=grain(v)*.52;v=r*v+17.;
    a+=grain(v)*.27;v=r*v+37.;
    a+=grain(v)*.14;v=r*v+21.;
    return a+.07*grain(v);
  }
`;
export const materialCode=`
  uniform sampler2D wildMap,woodMap;
  vec3 quadrant(sampler2D source,vec2 pos,vec2 quadrantIndex){
    return texture2D(source,quadrantIndex*.5+.009+.482*(1.-abs(fract(pos*.5)*2.-1.))).rgb;
  }
  vec3 slate(vec3 p){
    return quadrant(wildMap,p.xz*.265+p.y*vec2(.079,.27),vec2(0,0));
  }
  vec3 roughStone(vec3 p,vec3 n){
    vec3 w=n*n;w*=w;w/=max(.001,w.x+w.y+w.z);
    return quadrant(wildMap,p.zy,vec2(0,0))*w.x+
           quadrant(wildMap,p.xz,vec2(0,0))*w.y+
           quadrant(wildMap,p.xy,vec2(0,0))*w.z;
  }
  // Recover a small local relief from the painted lightness, in view space.
  vec3 surfaceBump(vec3 N,vec3 pos,float h,float strength){
    vec3 dx=dFdx(pos),dy=dFdy(pos);
    vec3 u=cross(dy,N),v=cross(N,dx);
    float d=dot(dx,u);
    vec3 bump=(u*dFdx(h)+v*dFdy(h))*sign(d)*strength;
    return normalize(N-bump/max(abs(d),.00000001));
  }
`;
export function bindMaps(shader){
  Object.assign(shader.uniforms,{
    wildMap:{value:atlas('wild')},woodMap:{value:atlas('hewn')},
    seasonTime:season.time,seasonNight:season.night,seasonSnow:season.snow,seasonWet:season.wet
  });
  shader.fragmentShader=`uniform float seasonTime,seasonNight,seasonSnow,seasonWet;
    ${noiseCode}
    ${materialCode}
  `+shader.fragmentShader;
}

// Mask channels: distance to track, forest litter, occlusion, river bank.
// Rasterising road segments once lets the road curve through any number of chunks.
export function groundCover(){
  const density=4,width=448*density,depth=404*density;
  const data=new Uint8Array(width*depth*4);
  const ox=224,oz=236;
  for(let i=0;i<width;i++){
    const x=(i+.5)/density-ox,r=riverZ(x);
    for(let j=0;j<depth;j++){
      const index=(j*width+i)*4;
      data[index]=255;
      data[index+3]=Math.min(255,Math.round(30*Math.abs((j+.5)/density-oz-r)));
    }
  }
  function visit(x1,z1,x2,z2,callback){
    const l=Math.max(0,Math.floor((x1+ox)*density)),r=Math.min(width-1,Math.ceil((x2+ox)*density));
    const a=Math.max(0,Math.floor((z1+oz)*density)),b=Math.min(depth-1,Math.ceil((z2+oz)*density));
    for(let j=a;j<=b;j++)for(let i=l;i<=r;i++)
      callback((i+.5)/density-ox,(j+.5)/density-oz,(j*width+i)*4);
  }
  function path(a,b,c,d,scale=1){
    const u=c-a,v=d-b,inv=1/Math.max(.0001,u*u+v*v);
    visit(Math.min(a,c)-5,Math.min(b,d)-5,Math.max(a,c)+5,Math.max(b,d)+5,(x,z,i)=>{
      const t=clamp(((x-a)*u+(z-b)*v)*inv,0,1),p=x-a-u*t,q=z-b-v*t;
      data[i]=Math.min(data[i],Math.round(60*Math.sqrt(p*p+q*q)*scale));
    });
  }
  for(const line of road)for(let k=1;k<line.length;k++)path(...line[k-1],...line[k]);
  function spot(x,z,r,litter=0,shadow=0){
    visit(x-r,z-r,x+r,z+r,(u,v,i)=>{
      const k=Math.max(0,1-((u-x)**2+(v-z)**2)/(r*r));
      data[i+1]=Math.min(255,data[i+1]+Math.round(255*k*k*litter));
      data[i+2]=Math.max(data[i+2],Math.round(255*k*k*shadow));
    });
  }
  for(const [x,z,w,d,a] of buildings){
    const k=Math.cos(a),s=Math.sin(a);
    visit(x-7,z-7,x+7,z+7,(u,v,i)=>{
      const dx=Math.abs((u-x)*k-(v-z)*s)-w*.5,dz=Math.abs((u-x)*s+(v-z)*k)-d*.5;
      const t=Math.max(0,Math.max(dx,dz));
      data[i+2]=Math.max(data[i+2],Math.round(180*Math.max(0,1-t*.58)**2));
    });
    path(x+s*d*.45,z+k*d*.45,x+s*(d*.5+1.6),z+k*(d*.5+1.6),1.85);
  }
  const texture=new T.DataTexture(data,width,depth,T.RGBAFormat);
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  const pixel=(x,z)=>4*(clamp(Math.floor((x+ox)*density),0,width-1)+width*clamp(Math.floor((z+oz)*density),0,depth-1));
  return {texture,spot,path,at:(x,z)=>data[pixel(x,z)]/60,shade:(x,z)=>data[pixel(x,z)+2]/255,litter:(x,z)=>data[pixel(x,z)+1]/255};
}
export function terrain(scene,mask){
  const mat=new T.MeshStandardMaterial({roughness:.87});
  mat.onBeforeCompile=shader=>{
    bindMaps(shader);
    shader.uniforms.paths={value:mask.texture};
    shader.vertexShader='varying vec3 land,gradient;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nland=position; gradient=normal;');
    shader.fragmentShader='uniform sampler2D paths;varying vec3 land,gradient;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=land.xz;
      vec4 mask=texture2D(paths,(p+vec2(224.,236.))/vec2(448.,404.));
      float dist=length(cameraPosition-land);
      float wide=grain(p*.098);
      float fleck=grain(p*.93+.27*wide);
      float detail=grain(p*4.4);
      float mottled=.52*wide+.33*fleck+.15*detail;
      float roadDist=mask.r*4.25+(wide-.5)*.49+(fleck-.5)*.44+(detail-.5)*.165;
      float roadWidth=1.6+.3*wide+.44*(1.-smoothstep(20.,32.,length(p)));
      float roadMix=1.-smoothstep(roadWidth-.66,roadWidth+.3,roadDist);
      float bank=1.-smoothstep(.42,.66,mask.a+.115*(fleck-.5));
      float rut=1.-smoothstep(.052,.23,abs(abs(roadDist)-.79));
      float snow=smoothstep(.03,.93,(-p.y-104.)*.019+seasonSnow*.83+(mottled-.5)*1.58);
      float cliffs=smoothstep(.036,.235,1.-gradient.y+.051*(fleck-.5));
      float forest=smoothstep(.13,.76,mask.g+(mottled-.51)*1.34);
      vec2 uv=p+.22*vec2(fleck,wide)+.097*sin(p.yx*2.6);
      mat2 rot=mat2(.806,-.592,.592,.806);
      vec3 meadow=quadrant(wildMap,uv*.445,vec2(0,1));
      vec3 autumn=quadrant(wildMap,rot*uv*.527,vec2(1,0));
      vec3 dirt=quadrant(wildMap,uv*.418,vec2(1,1));
      vec3 rock=slate(land);
      float warm=smoothstep(-65.,66.,p.y+wide*74.-40.);
      vec3 moss=meadow*mix(vec3(.56,1.08,1.32),vec3(1.05,1.,.84),warm);
      moss=mix(moss,autumn*vec3(1.29,1.02,.92),forest);
      vec3 earth=mix(dirt,autumn,.07+.15*fleck)*vec3(1.43,1.22,1.06);
      earth*=1.-rut*.28;
      float scatter=(.34-dirt.r)*.8+(detail-.5)*.4;
      vec3 groundColor=mix(moss,earth,clamp(roadMix+scatter*roadMix*(1.-roadMix)*3.2,0.,1.));
      groundColor=mix(groundColor,rock*vec3(.86,.95,1.05),max(bank*.88,cliffs*(1.-.86*roadMix)));
      float hollows=wide*.7+fleck*.29+.06*detail;
      float wet=roadMix*(1.-smoothstep(.265,.385,hollows-rut*.13-seasonWet*.11))*(1.-cliffs);
      wet=max(wet,bank*(1.-smoothstep(-.44,.08,land.y)));
      groundColor*=.92+fleck*.19+.22*grain(rot*uv*2.33);
      groundColor*=mix(.67,1.33,smoothstep(.08,.98,wide));
      groundColor*=1.-wet*.51;
      vec3 frost=vec3(.48,.602,.705)*(.93+.12*detail+.19*wide);
      float ice=snow*(1.-.83*cliffs)*(1.-.6*roadMix);
      groundColor=mix(groundColor,frost,ice)*(1.-mask.b*.82);
      diffuseColor.rgb=groundColor;
      float relief=(dot(groundColor,vec3(.4,.36,.24))+.072*detail)*(1.-wet*.91);
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=mix(.94,.115,wet);
    `).replace('#include <normal_fragment_maps>',`
      normal=surfaceBump(normal,-vViewPosition,relief,.035*(1.-smoothstep(8.,26.,dist)));
    `).replace('#include <opaque_fragment>',`
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=wet*(.031+grazing*.41)*mix(vec3(.47,.669,.79),vec3(.049,.1,.18),seasonNight);
      #include <opaque_fragment>
    `);
  };
  function axis(n,m){
    const a=[];
    for(let i=n;i<=m;i+=i>=-50&&i<50?.5:1)a.push(i);
    return a;
  }
  // Tile boundaries share positions and normals. Collision uses this same diagonal.
  const X=axis(-260,260),Z=axis(-266,182),stride=40;
  const rows=Z.map(z=>X.map(x=>ground(x,z)));
  for(let u=0;u<X.length-1;u+=stride)for(let v=0;v<Z.length-1;v+=stride){
    const xs=Math.min(stride+1,X.length-u),zs=Math.min(stride+1,Z.length-v);
    const pos=new Float32Array(xs*zs*3),norm=new Float32Array(pos.length),indices=[];
    for(let j=0;j<zs;j++)for(let i=0;i<xs;i++){
      const a=i+u,b=j+v,k=i+j*xs,x=X[a],z=Z[b];
      const l=Math.max(0,a-1),r=Math.min(X.length-1,a+1),t=Math.max(0,b-1),d=Math.min(Z.length-1,b+1);
      const dx=(rows[b][l]-rows[b][r])/(X[r]-X[l]),dz=(rows[t][a]-rows[d][a])/(Z[d]-Z[t]);
      const f=1/Math.sqrt(1+dx*dx+dz*dz);
      pos.set([x,rows[b][a],z],k*3);norm.set([dx*f,f,dz*f],k*3);
      if(i&&j)indices.push(k-xs-1,k-1,k,k,k-xs,k-xs-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(norm,3));g.setIndex(indices);
    const land=new T.Mesh(g,mat);land.receiveShadow=true;scene.add(land);
  }
}
