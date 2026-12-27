// Raised work on the chitin and on the watchman's brass. The coordinates are
// attached to the individual pieces, including their pose and roll, so the
// relief doesn't swim over the surface as the creature moves.
import {T,node,tau} from './art.js';
import {atlas,bindMaps,noiseCode} from './land.js';
export const enamel=0,brass=1,plume=2,brocade=3,iris=4,horn=5,voidSilk=6,star=7;
const enamelled=new T.MeshStandardMaterial({roughness:.49,vertexColors:true,side:T.DoubleSide});
const decl=`varying vec3 chased,restPoint;`;
enamelled.onBeforeCompile=gl=>{
  bindMaps(gl);gl.uniforms.veils={value:atlas('veils')};
  gl.vertexShader=decl+'attribute vec3 chase;\n'+gl.vertexShader
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      chased=chase;restPoint=position;`);
  gl.fragmentShader=decl+'uniform sampler2D veils;\n'+gl.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      float kind=floor(.5+chased.z);
      vec2 uv=chased.xy;
      vec2 origin=vec2(mod(kind,2.),1.-mod(floor(kind*.5),2.));
      vec3 layer=quadrant(veils,uv,origin);
      float patina=dot(layer,vec3(.31,.53,.16));
      float relief=sqrt(max(patina,.0001));
      float shine=.0,fiber=.0018;
      vec3 glow=vec3(0.);
      float weathering=grain(restPoint.xy*74.+32.*restPoint.z);
      float enamel=.34;
      if(kind<.5){
        diffuseColor.rgb*=.46+layer*3.1+relief*.97;
        shine=.122;
        enamel=.273+weathering*.195-.076*seasonWet;
      }else if(kind<1.5){
        diffuseColor.rgb*=.31+layer*vec3(2.6,3.54,4.14);
        shine=.44;
        enamel=.32+weathering*.13;
        fiber=.00123;
      }else if(kind<2.5){
        diffuseColor.rgb*=.34+layer*9.+relief*1.126;
        enamel=.617;
        fiber=.0022;
      }else if(kind<3.5){
        diffuseColor.rgb*=.329+layer*vec3(3.622,5.74,7.92)+relief*.49;
        enamel=.74;
      }else if(kind<4.5){
        glow=diffuseColor.rgb*(1.34+.163*cos(3.82*seasonTime)+seasonNight*.719);
        enamel=.113;fiber=0.;
      }else if(kind<5.5){
        diffuseColor.rgb*=.68+.46*weathering;
        enamel=.257;fiber=.0009;
      }else if(kind<6.5){
        diffuseColor.rgb*=.7+weathering*.3;
        float mist=cloud(uv*4.+vec2(.036,-.084)*seasonTime);
        float sparks=step(.987,hash12(floor(uv*157.)))*max(.0,cos(seasonTime+uv.y*94.));
        glow=(vec3(.114,.27,.39)*smoothstep(.59,.91,mist)+vec3(.32,.68,.981)*sparks);
        fiber=0.;enamel=.91;
      }else{
        glow=diffuseColor.rgb*(3.46+.776*sin(seasonTime*4.28+restPoint.y*5.2));
        fiber=0.;enamel=.197;
      }
    `).replace('#include <roughnessmap_fragment>','float roughnessFactor=enamel;')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=shine;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=surfaceBump(normal,-vViewPosition,relief,fiber*(1.-smoothstep(3.,16.,length(vViewPosition))));`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glow;');
};
const tint=new T.Color(),vx=new T.Vector3(),vy=new T.Vector3(),d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
// A set of profiles becomes one indexed mesh per moving piece. Parallel
// transport of the section frame avoids a discontinuity at the elbow.
export function chase(){
  const p=[],ink=[],uv=[],tri=[],seams=[];
  function loft(color,kind,knots,sides=10,detail={}){
    const base=p.length/3,scale=detail.uv??(kind===2?1.193:kind===3?1.32:1.88);
    const per=detail.around||Math.max(.112,Math.max(...knots.map(k=>k[3]))*tau*scale);
    tint.set(color);
    let distance=0;
    for(let i=0;i<knots.length;i++){
      const current=knots[i],last=knots[Math.max(0,i-1)],next=knots[Math.min(knots.length-1,i+1)];
      const [x,y,z,rx,ry=rx,mul=1]=current;
      if(i)distance+=Math.hypot(x-last[0],y-last[1],z-last[2]);
      d.fromArray(next).sub(a.fromArray(last)).normalize();
      if(!i)vx.fromArray(detail.axis||[1,0,0]);
      if(Math.abs(d.dot(vx))>.996)vx.set(0,0,1);
      if(Math.abs(d.dot(vx))>.996)vx.set(0,1,0);
      vx.addScaledVector(d,-d.dot(vx)).normalize();
      vy.crossVectors(d,vx);
      seams.push(base+i*(sides+1),base+i*(sides+1)+sides);
      for(let j=0;j<=sides;j++){
        const angle=j*tau/sides+(detail.roll||0);
        const plait=detail.folds?1+detail.folds*Math.cos(angle*(detail.ribs||12)+distance*1.76):1;
        a.copy(vx).multiplyScalar(Math.cos(angle)*rx*plait);
        a.addScaledVector(vy,Math.sin(angle)*ry*plait);
        p.push(x+a.x,y+a.y,z+a.z);
        const light=mul*(detail.flute&&j%2?detail.flute:1);
        ink.push(tint.r*light,tint.g*light,tint.b*light);
        uv.push(j*per/sides+(detail.u||0),distance*scale+(detail.v||0),kind);
        if(i&&j){
          const k=base+i*(sides+1)+j;
          tri.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1);
        }
      }
    }
    for(const i of [0,knots.length-1]){
      const [x,y,z,rx]=knots[i];
      if(rx<.0021||detail.open)continue;
      const end=p.length/3,first=base+i*(sides+1);
      p.push(x,y,z);uv.push(per*.5,i?distance*scale:0,kind);
      ink.push(tint.r,tint.g,tint.b);
      for(let j=0;j<sides;j++){
        if(!i)tri.push(end,first+j+1,first+j);
        else tri.push(end,first+j,first+j+1);
      }
    }
  }
  function orb(color,kind,x,y,z,w,h=w,l=w,res=12){
    const rings=[];
    for(let j=0;j<=res*.5;j++){
      const v=Math.PI*(j*2/res-.5),f=Math.max(.001,Math.cos(v));
      rings.push([x,y+h*Math.sin(v),z,w*f,l*f]);
    }
    loft(color,kind,rings,res);
  }
  function ring(color,kind,x,y,z,rad,width,segments=40,thickness=width){
    const path=[];
    for(let i=0;i<=segments;i++){
      const a=i/segments*tau;
      path.push([x+rad*Math.sin(a),y+rad*Math.cos(a),z,thickness,width]);
    }
    loft(color,kind,path,8,{axis:[0,0,1],open:true});
  }
  function finish(parent,x=0,y=0,z=0){
    const m=node(parent,x,y,z),g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(ink,3));
    g.setAttribute('chase',new T.Float32BufferAttribute(uv,3));
    g.setIndex(tri);g.computeVertexNormals();
    const n=g.attributes.normal;
    for(let i=0;i<seams.length;i+=2){
      const l=seams[i],r=seams[i+1];
      a.fromBufferAttribute(n,l).add(b.fromBufferAttribute(n,r)).normalize();
      for(const j of [l,r])n.setXYZ(j,a.x,a.y,a.z);
    }
    const surface=new T.Mesh(g,enamelled);
    m.add(surface);surface.castShadow=surface.receiveShadow=true;surface.userData.single=true;
    return m;
  }
  return {loft,orb,ring,finish};
}

// Disintegrate from the hem towards the crown. The shadow has the same
// cutout, so the cloak doesn't leave a full figure on the ground.
export function unweave(frame){
  const progress={value:0},space={value:new T.Matrix4()};
  const material=enamelled.clone();
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  const vary='varying vec3 spectre;\nuniform float unwound;\n';
  const insert=`
    float rim=0.;
    if(unwound>0.){
      vec2 uv0=spectre.xy*3.48+spectre.zy*vec2(4.21,.177);
      float noise=cloud(uv0)+.41*grain(uv0*7.84);
      float border=spectre.y*.237+.375*noise-.958*unwound;
      if(border<0.)discard;
      rim=1.-smoothstep(.0,.051,border);
    }
  `;
  const inject=gl=>{
    gl.uniforms.unwound=progress;gl.uniforms.intoRealm=space;
    gl.vertexShader=vary+'uniform mat4 intoRealm;\n'+gl.vertexShader
      .replace('#include <project_vertex>',`
        spectre=(intoRealm*modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`);
    gl.fragmentShader=vary+gl.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+insert);
  };
  material.onBeforeCompile=gl=>{
    enamelled.onBeforeCompile(gl);inject(gl);
    gl.fragmentShader=gl.fragmentShader.replace('totalEmissiveRadiance+=glow;',
      'totalEmissiveRadiance+=glow+vec3(.39,1.56,2.77)*rim;');
  };
  material.customProgramCacheKey=()=> 'arden-fray';
  depth.onBeforeCompile=gl=>{
    inject(gl);gl.fragmentShader=noiseCode+gl.fragmentShader;
  };
  let first=true;
  const locate=()=>{if(progress.value>0)space.value.copy(frame.parent.matrixWorld).invert()};
  frame.traverse(o=>{
    if(!o.isMesh)return;
    o.material=material;o.customDepthMaterial=depth;o.userData.privateMaterial=first;
    o.onBeforeRender=o.onBeforeShadow=locate;first=false;
  });
  return value=>{progress.value=value;frame.visible=value<1};
}
