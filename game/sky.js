import * as T from './vendor/three.module.min.js';
import {season,noiseCode,randomSeed} from './land.js';
import {clamp} from './world.js';

const skyVert=`varying vec3 ray;
  void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w*.9999999;
  }`;
const skyFrag=`varying vec3 ray;
uniform vec3 sol,zenith,horizon;
uniform float time,dark,storm,dusk,veil;
${noiseCode}
float pin(vec2 p,float seed){
  vec2 i=floor(p);
  float mask=hash12(i+seed);
  vec2 dif=fract(p)-.17-.66*vec2(hash12(i+37.),hash12(i+2.));
  return smoothstep(.972,1.,mask)*exp(-dot(dif,dif)*145.)*(.6+.4*sin(175.*mask+time*1.52));
}
void main(){
  vec3 d=normalize(ray);
  float y=max(.001,d.y),a=clamp(dot(d,sol),0.,1.);
  vec3 c=mix(horizon,zenith,smoothstep(.0,1.06,pow(y,.73)));
  vec3 gold=mix(vec3(1.,.785,.416),vec3(1.,.41,.138),dusk);
  float bloom=pow(a,9.)*.32+pow(a,44.)*.84+pow(a,290.)*1.3;
  c+=mix(gold,vec3(.34,.66,.92),dark)*(1.-storm*.5)*bloom;
  vec2 plane=d.xz/(y+.09);
  vec2 q=plane*1.07+vec2(time*.004,0.);
  float base=cloud(q);
  float noise=cloud(q*4.85+base+vec2(time*.009,0.));
  float sheet=base*.74+noise*.26+.16*storm;
  float opacity=smoothstep(.455,.679,sheet);
  float silver=smoothstep(.445,.536,sheet)*(1.-smoothstep(.535,.633,sheet));
  float stratus=cloud(plane*vec2(.65,5.1)-vec2(time*.001,.51*base));
  float horizonMask=smoothstep(.001,.131,y);
  vec3 bottom=mix(vec3(.29,.434,.57),vec3(.216,.16,.232),dusk);
  vec3 lit=mix(bottom,vec3(1.34,1.17,.983)*mix(vec3(1.),vec3(1.,.53,.237),dusk),clamp(.65-(sheet-.58)*3.9+.38*noise,0.,1.));
  c=mix(c,mix(lit,vec3(.06,.099,.156)*(.74+noise*.6),dark),horizonMask*opacity*.85);
  c+=horizonMask*(silver*(pow(a,12.)*.97+.11)+smoothstep(.61,.78,stratus)*.29)*gold*(1.-dark);
  c*=1.-.33*storm;
  float sunDisc=smoothstep(.99971,.99985,a);
  c+=(1.-dark)*gold*sunDisc*11.*(1.-opacity*.85);
  vec3 moonlight=vec3(.44,.745,1.);
  c+=dark*(moonlight*2.7*smoothstep(.99957,.99965,a)*(.83+.25*noise));
  vec2 st=d.xz/(.57+y);
  float space=dark*(.99-opacity*.62)*horizonMask;
  c+=vec3(.75,.875,1.)*space*(pin(st*97.,0.)*2.41+pin(st*194.,3.));
  float north=clamp(.47-d.z*.6,.0,1.);
  // Folded curtains turn in the polar wind.
  vec3 glow=vec3(0.);
  vec2 u=vec2(d.x+.225*d.z,y);
  for(int j=0;j<3;j++){
    float layer=float(j);
    float t=.05*time+layer*2.82;
    float f=u.x*4.+t;
    float drape=.23+layer*.104+.09*sin(f*1.3)+.043*sin(f*3.1+t)+.052*sin(f*1.9-t)-.076*abs(d.x);
    float k=u.y-drape;
    float thread=grain(vec2(u.x*165.+time*.43-k*7.,time*.07))*.63+.52;
    float raylight=smoothstep(-.012,.025,k)*exp(-max(0.,k)*9.4)*thread;
    glow+=raylight*mix(vec3(.016,.69,.454),vec3(.11,.092,.52),smoothstep(.014,.22,k));
  }
  c+=glow*north*north*veil*(1.-opacity*.45);
  vec3 polar=normalize(vec3(.16,.396,-1.));
  vec3 delta=d-polar;
  float r=length(delta);
  float flare=exp(-r*41.)*.79+exp(-r*288.)*5.;
  flare+=exp(-min(abs(delta.x),abs(delta.y))*2950.-r*49.)*2.48;
  c+=moonlight*flare*max(dark,veil);
  c=mix(horizon,c,smoothstep(-.17,.008,d.y));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

function skyline(scene){
  // Concentric erosion ridges wrap the playable basin. Their tops are
  // different for every azimuth and still have parallax at the boundary.
  const hash=randomSeed(701230);
  const frost=new T.Color(0xd0e6ea),granite=new T.Color(0x374957);
  for(let k=0;k<3;k++){
    const g=new T.BufferGeometry(),pts=[],rgb=[],idx=[];
    const N=848,L=18,base=301+k*63;
    const a=hash()*5,b=hash()*5;
    const profile=i=>19+21*(1+Math.sin(i*9+a))*.5+17*Math.cos(i*17-b)+7*Math.cos(i*34.+a)+10*Math.sin(i*53.-b);
    const tops=[];
    for(let i=0;i<N;i++){
      const angle=Math.PI*2*i/N;
      tops.push((Math.max(15,profile(angle))+hash()*3.2)*(1+k*.36)+k*13.9);
    }
    for(let j=0;j<L;j++)for(let i=0;i<N;i++){
      const t=j/(L-1),angle=2*Math.PI*i/N;
      const height=tops[i]*Math.pow(t,.98)+t*(hash()-.5)*4-13*(1.-t);
      const r=base*(1.-.036*Math.sin(angle*5.7))+(t-.85)*91+13*Math.cos(angle*32.)+6*hash();
      const rot=angle+(1-t)*Math.sin(angle*4.)*.041;
      pts.push(Math.sin(rot)*r,height,Math.cos(rot)*r-38);
      const snow=clamp((height-55+hash()*15+Math.sin(angle*87)*11)/16,0,1);
      const c=granite.clone().lerp(frost,snow).multiplyScalar(.61+hash()*.49);
      rgb.push(c.r,c.g,c.b);
      if(j>0){
        const m=j*N+i,n=j*N+(i+1)%N;
        idx.push(m-N,m,n,n,n-N,m-N);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    scene.add(m);
  }
}
function suspendedCity(scene){
  // Nothing in the valley casts this reflection.
  const v=[],colors=[],attr=[],rnd=randomSeed(755);
  const C=new T.Color();
  function layer(x,z,y,h,base,top,sides,color){
    for(let j=0;j<sides;j++){
      const a=6.283*j/sides,b=6.283*(j+1)/sides;
      const c=C.set(color).multiplyScalar(.65+.4*rnd());
      const point=(angle,r,d)=>{v.push(x+Math.cos(angle)*r,-y-d,z+Math.sin(angle)*r);colors.push(c.r,c.g,c.b);attr.push(y+d)};
      point(a,base,0);point(b,base,0);point(a,top,h);
      point(a,top,h);point(b,base,0);point(b,top,h);
    }
  }
  for(let i=0;i<78;i++){
    const u=(rnd()-.5)*82,z=rnd()*16-8,w=.85+rnd()*2.2;
    const h=(8+Math.pow(rnd(),2)*16)*(1.-Math.abs(u)/49);
    layer(u,z,-2,h+2,w*1.1,w,6,0x366776);
    layer(u,z,h,.5,w*1.23,w*1.2,6,0x8ac9c6);
    layer(u,z,h+.5,1.8+w*2.4,w*1.17,.04,6,0x193b50);
    if(i%4===0)layer(u,z,h+2+w*2,4,.083,.012,4,0x94efda);
    for(let j=0;j<Math.ceil(h/3);j++)layer(u+.42,z+w,1+j*2.8,.72,.125,.11,4,0x75edc9);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('drop',new T.Float32BufferAttribute(attr,1));
  const intensity={value:0};
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{intensity},forceSinglePass:true,
    vertexShader:`attribute vec3 color;attribute float drop;varying vec3 pigment; varying float edge;
    void main(){pigment=color;edge=smoothstep(.3,12.,drop)*(1.-smoothstep(8.,45.,abs(position.x)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pigment;varying float edge;uniform float intensity;
    void main(){gl_FragColor=vec4(pigment*.45+.008,edge*intensity);
    #include <colorspace_fragment>
    }`});
  const city=new T.Mesh(geo,mat);city.renderOrder=-5;scene.add(city);
  return (pos,t,value)=>{
    intensity.value=value;
    city.visible=value>.002;
    city.position.set(pos.x+39,151+Math.sin(t*.07)*1.5,pos.z-247);
  };
}
export function heavens(scene){
  const u={sol:season.sun,zenith:{value:new T.Color()},horizon:{value:new T.Color()},time:season.time,dark:season.night,
    storm:{value:0},dusk:{value:0},veil:{value:0}};
  const sky=new T.Mesh(new T.SphereGeometry(541,36,26),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:skyVert,fragmentShader:skyFrag
  }));
  sky.frustumCulled=false;sky.renderOrder=5;scene.add(sky);
  skyline(scene);
  const city=suspendedCity(scene),gold=new T.Color(),night=new T.Color();
  return (s,t,camera,atmos)=>{
    const {n,dusk,storm,veil,threat}=atmos;
    sky.position.copy(camera.position);
    u.storm.value=storm;u.dusk.value=dusk;u.veil.value=veil;
    u.zenith.value.set(0x316999).lerp(gold.set(0x4c4272),dusk).lerp(night.set(0x061124),n);
    u.horizon.value.set(0xd7e9e9).lerp(gold.set(0xff9b58),dusk).lerp(night.set(0x284363),n);
    city(camera.position,t,clamp(veil*.61+threat*.21,0,.91));
  };
}
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
const temp=new T.Color(),cold=new T.Color();
export function setDay(s,t,pos,sun,ambient,fire,editor,threat,tide){
  const hour=editor?17.42:s.clock%24;
  const arc=(hour-6)*Math.PI/12;
  const daylight=Math.sin(arc),n=1-smooth(-.26,.105,daylight);
  const dusk=1-smooth(.015,.42,Math.abs(daylight));
  const pulse=editor?0:Math.sin(s.clock*.541+.5)*.49+.51;
  const north=smooth(88,174,-pos.z);
  const storm=editor?.12:clamp(pulse*.33+threat*.28+tide*.41,.05,1);
  const veil=editor?.29:clamp(n*.89+tide*.71+threat*.19+north*.24,0,1);
  const chill=clamp(north*.51+threat*.3+tide*.75+n*.22,0,1);
  season.night.value=n;
  season.time.value=t;
  season.snow.value=Math.max(tide,.15*threat);
  season.cold.value=chill;
  season.wind.value=.34+.29*Math.sin(t*.437)+.61*storm;
  season.wet.value=.42+pulse*.29;
  season.actor.value.copy(pos);
  // Preserve a readable strip of reflected skylight on the shadow side.
  ambient.color.set(0xa6ceeb).lerp(temp.set(0x8d99ce),dusk).lerp(cold.set(0x7ea3dc),n);
  ambient.groundColor.set(0x97756b).lerp(temp.set(0x435781),n);
  ambient.intensity=(1.34+.31*storm)*(1.-.56*n);
  sun.color.set(0xffe6ba).lerp(temp.set(0xff9e4e),dusk).lerp(cold.set(0x9bd5ff),n);
  sun.intensity=3.12*(1.-.56*storm)*(1.-.71*n)*(1.-.27*dusk*(1.-n));
  season.light.value.copy(sun.color).multiplyScalar(sun.intensity);
  const azimuth=arc-1.42;
  const direction=season.sun.value.set(Math.sin(azimuth),.23+.6*Math.abs(daylight),-.57*Math.cos(azimuth)-.37).normalize();
  sun.position.copy(pos).addScaledVector(direction,55);
  sun.target.position.copy(pos);
  fire.position.copy(pos).add(new T.Vector3(-1.6,2.4,1.6));
  fire.color.set(editor?0xffdda9:0xffe3c3);
  fire.intensity=editor?15.6:1.75+2.55*n;
  return {n,dusk,north,storm,veil,threat,tide,chill};
}
