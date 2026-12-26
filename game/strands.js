// The same guide in the Blender asset is both a textured strip and the
// root-to-tip control cage for these fine fibres. Geometry is shared and
// only built the first time the camera actually gets close to that style.
import {T} from './art.js';
import {randomSeed,season} from './land.js';
const generated=new WeakMap(),materials=new Map();
const tmp=new T.Vector3(),eye=new T.Vector3();

function trace(source){
  if(generated.has(source))return generated.get(source);
  const {pos,n,uv}=source;
  const roll=randomSeed(n+543),brown=()=>2*roll()-1;
  const loc=[],dirs=[],gloss=[],faces=[];
  const point=new T.Vector3(),prev=new T.Vector3(),dir=new T.Vector3();
  const a=new T.Vector3(),b=new T.Vector3(),norm=new T.Vector3();
  const limit=x=>Math.min(1,Math.max(0,x));
  for(let first=0,stop;first<n;first=stop){
    stop=first+5;
    while(stop<n&&uv[stop*2+1]<uv[(stop-5)*2+1])stop+=5;
    const steps=(stop-first)/5-1;
    if(steps<3)continue;
    const center=first+Math.round(.47*steps)*5;
    const span=a.fromArray(pos,center*3).distanceTo(b.fromArray(pos,(center+4)*3));
    const total=Math.max(4,Math.min(24,Math.round(1130*span)));
    for(let i=0;i<total;i++){
      const wild=roll()<.156;
      const offset=(i+.33+.46*brown())/total;
      const curl=brown()*.171,phase=roll()*Math.PI*2;
      const stray=wild?.29:.054;
      const grey=.23+.37*roll()+.52*roll()**4;
      const height=(.00046+.0019*roll())*(wild?2.16:1);
      const drift=(wild?.0016:.0007)*brown();
      let previous=-1;
      const start=roll()*.074,end=1-roll()**2*.134;
      for(let j=0;j<=steps;j++){
        const t=j/steps;
        if(t>end&&t-end>1/steps)break;
        const id=first+j*5;
        let x=4*(offset+curl*t+stray*Math.sin(phase+t*6.37));
        const l=Math.max(0,Math.min(3,Math.floor(x)));
        a.fromArray(pos,3*(id+l));b.fromArray(pos,3*(id+l+1));
        point.lerpVectors(a,b,x-l);
        norm.subVectors(point,tmp.set(0,.01,-.02)).normalize();
        if(point.y<-.05)norm.y*=.34;
        point.addScaledVector(norm,height*(.34+.87*Math.sin(t*2.83))+drift*Math.sin(t*8.81+phase));
        if(t<.16){
          point.addScaledVector(norm,-.00051*(1-t/.16));
          point.y-=(.0037+.009*offset)*(.47+.53*Math.cos(phase))*(1-t/.16);
        }
        if(t>0&&wild)point.x+=.0032*Math.sin(phase+4.4*t)*t;
        const idx=loc.length/3;
        loc.push(point.x,point.y,point.z);
        const coverage=limit((t-start)*12+.052)*limit(6.7*(end-t));
        gloss.push(Math.round(230*grey),Math.round(coverage*(wild?84:139)));
        if(previous<0)dirs.push(0,127,0);
        else{
          dir.subVectors(point,prev).normalize();
          const x=Math.round(dir.x*127),y=Math.round(dir.y*127),z=Math.round(dir.z*127);
          dirs.push(x,y,z);
          dirs[previous*3]=x;dirs[previous*3+1]=y;dirs[previous*3+2]=z;
          faces.push(previous,idx);
        }
        prev.copy(point);previous=idx;
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(loc,3));
  geo.setAttribute('flow',new T.Int8BufferAttribute(dirs,3,true));
  geo.setAttribute('gloss',new T.Uint8BufferAttribute(gloss,2,true));
  geo.setIndex(faces);geo.computeBoundingSphere();
  generated.set(source,geo);
  return geo;
}

function ink(color){
  const k=color.getHex();
  if(materials.has(k))return materials.get(k);
  const material=new T.ShaderMaterial({
    uniforms:{night:season.night,tone:{value:color.clone()}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 flow;
      attribute vec2 gloss;
      uniform float night;
      uniform vec3 tone;
      varying vec4 coat;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        vec3 viewDir=normalize(-mv.xyz);
        vec3 guide=normalize(mat3(modelViewMatrix)*flow);
        vec3 n=normalize(normalMatrix*(position-vec3(.0,.01,-.017)));
        float backLight=dot(n,normalize(vec3(.74,1.,-.51)));
        vec3 key=normalize(vec3(-.69,.75,.45));
        float a=abs(dot(guide,normalize(key+viewDir)));
        float glint=pow(max(0.,1.-a*a),14.);
        float cover=max(.0,dot(n,key));
        float value=gloss.x*gloss.x*2.83;
        vec3 core=tone*(.41+cover*.91+.18*glint)*value;
        core+=vec3(.048,.038,.03)*glint*value+vec3(.39,.246,.136)*pow(max(0.,backLight),5.)*gloss.x;
        core*=mix(vec3(1.),vec3(.41,.5,.75),night);
        float density=1.-smoothstep(1.34,2.85,length(mv.xyz));
        coat=vec4(core,gloss.y*density);
      }`,
    fragmentShader:`
      varying vec4 coat;
      void main(){
        gl_FragColor=coat;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  materials.set(k,material);return material;
}
export function underlight(parent,sources,palette){
  const near=new T.LOD();parent.add(near);
  near.name='Пушковые волосы';
  near.update=camera=>{
    const distance=tmp.setFromMatrixPosition(near.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    const visible=distance<2.87;
    if(visible&&!near.children.length){
      for(const src of sources){
        const fibres=new T.LineSegments(trace(src),ink(palette[src.ink[0]]));
        fibres.name='Пряди';fibres.renderOrder=2;
        fibres.raycast=()=>{};near.add(fibres);
      }
    }
    for(const child of near.children)child.visible=visible;
  };
}
