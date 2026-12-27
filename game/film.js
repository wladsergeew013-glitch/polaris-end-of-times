import * as T from './vendor/three.module.min.js';
import {season,noiseCode} from './land.js';
const fullscreen=`varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const blur=`varying vec2 v;
uniform sampler2D image;uniform vec2 stepSize;uniform float threshold;
vec3 take(vec2 p){
  vec3 c=texture2D(image,p).rgb;
  float lum=max(max(c.r,c.g),c.b);
  return min(vec3(3.),c)*smoothstep(threshold-.48,threshold+.99,lum);
}
void main(){
  vec3 c=.227*take(v);
  c+=.316*(take(v+stepSize*1.3846)+take(v-stepSize*1.3846));
  c+=.0703*(take(v+stepSize*3.23)+take(v-stepSize*3.23));
  gl_FragColor=vec4(c,1.);
}`;
const process=`
  varying vec2 v;
  uniform sampler2D frame,depths,halo;
  uniform mat4 inv,eye;
  uniform vec3 haze,air,sol;
  uniform vec2 size;
  uniform float t,dark,dusk,veil,threat,tide,density,indoor,damage,editor,quality;
  uniform vec2 lamp;
  uniform float scatter;
  ${noiseCode}
  vec3 space(vec2 uv){
    vec4 p=inv*vec4(uv*2.-1.,texture2D(depths,uv).r*2.-1.,1.);
    return p.xyz/p.w;
  }
  float contact(vec3 p,float grain){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float a=grain*6.283;
    vec2 d=vec2(cos(a),sin(a));
    // A view-space spiral, in metres. Reject steep depth discontinuities.
    float occ=0.;
    float radius=clamp(.24*size.y/(-p.z),3.,48.);
    for(int i=0;i<9;i++){
      d=mat2(-.73737,.67549,-.67549,-.73737)*d;
      vec3 delta=space(v+d*(1.+radius*(float(i)+1.)*.095)/size)-p;
      float len=length(delta);
      occ+=max(0.,dot(n,delta)/(len+.00003)-.09)*smoothstep(.004,.022,len)*(1.-smoothstep(.08,.51,len));
    }
    return max(.54,1.-.189*occ*(1.-smoothstep(7.,23.,-p.z)));
  }
  float shafts(float k){
    vec2 delta=(lamp-v)*.055;
    vec2 uv=v+delta*k;
    float f=0.;
    for(int j=0;j<13;j++){
      float z=texture2D(depths,clamp(uv,.001,.999)).r;
      f+=smoothstep(.99945,.99987,z)*(1.-float(j)*.048);
      uv+=delta;
    }
    return f*.106;
  }
  vec3 tonemap(vec3 v){
    // Gently roll off sunlit skin and preserve the hue of coloured glass.
    v=max(v,vec3(0.));
    vec3 curve=(v*(1.72*v+.16))/(v*(1.54*v+.88)+.19);
    return mix(curve,v/(v+.68),.42);
  }
  void main(){
    vec3 c=texture2D(frame,v).rgb;
    float grit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 p=space(v);
    vec3 delta=(eye*vec4(p,0.)).xyz;
    vec3 loc=eye[3].xyz+delta;
    float dist=length(delta);
    vec3 dir=normalize(delta);
    float dp=max(0.,dot(sol,dir));
    if(quality>.5&&-p.z<26.&&-p.z>.091)c*=contact(p,grit);
    // The farthest ridge is more than 590 m away on the southern shelf.
    // Test the sky sample itself. A distance threshold bisects the rock face.
    if(texture2D(depths,v).r<.999998&&indoor<.5){
      float d=max(.0,dist-3.4);
      float valley=1.-smoothstep(1.,24.,loc.y);
      float mist=0.;
      if(d>7.)mist=(grain(loc.xz*.043+vec2(.02*t,.0))+.5*grain(loc.xz*.092+vec2(.0,.017*t))-.72)*smoothstep(7.,20.,d);
      float w=(1.+.42*valley+.23*mist)*density;
      float lowFog=1.-exp(-d*w);
      float highFog=1.-exp(-d*.00232);
      float a=mix(lowFog,highFog,smoothstep(29.,91.,loc.y)*.91);
      vec3 scatterCol=mix(haze,air,smoothstep(24.,335.,dist));
      scatterCol+=vec3(.44,.298,.137)*pow(dp,6.)*(1.-dark);
      scatterCol*=1.+.26*mist;
      scatterCol*=mix(vec3(1.),vec3(.59,.778,.93),smoothstep(12.,97.,loc.y)*.81);
      float floorFog=smoothstep(.04,1.,valley)*max(.0,mist)*.38;
      c=mix(c,scatterCol,min(.974,a+floorFog*(1.-a)));
      if(editor>.5){
        float lens=smoothstep(7.,19.,dist);
        c=mix(c,c*vec3(.23,.41,.475),lens*.77);
      }
    }
    if(scatter>.0&&dp>.3&&quality>.5&&indoor<.5){
      float rays=shafts(grit)*pow(dp,4.);
      c+=rays*scatter*mix(vec3(1.,.693,.36),vec3(.23,.52,.76),dark);
    }
    c+=texture2D(halo,v).rgb*(.153+.124*dark+.08*veil);
    float r=length((v-.5)*vec2(1.14,.91));
    c*=1.-.37*smoothstep(.245,.838,r);
    c*=mix(1.005,1.31,dark);
    if(indoor>.5)c*=1.08;
    c=tonemap(c);
    // Cold slate shadows, copper highlights.
    float l=dot(c,vec3(.22,.685,.095));
    c=mix(vec3(l),c,1.12-.06*dark);
    c+=vec3(.002,.006,.014)*(1.-l);
    c*=mix(vec3(.899,1.015,1.062),vec3(1.057,1.,.959),smoothstep(.049,.59,l));
    c=mix(c,c*vec3(.694,1.,1.1),tide*.36+threat*.10);
    c+=damage*vec3(.27,.01,.004)*smoothstep(.22,.7,r);
    gl_FragColor=vec4(clamp(c,0.,1.),1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grit-.5)*.009;
  }
`;
export function lens(renderer){
  const advanced=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float');
  if(!advanced)return {draw:(scene,camera,opts,quality,editor,indoor,damage,overlay)=>{
    const fog=scene.fog;
    if(!fog)scene.fog=new T.FogExp2(opts.n>.5?0x284465:0x9dbcc7,.013);
    renderer.render(scene,camera);scene.fog=fog;overlay?.();
  },resize(){}};
  const frame=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
  const half=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const first=half(),second=half();
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,3);
  const surface=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:fullscreen,fragmentShader,uniforms,depthWrite:false,depthTest:false});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad);
  const soften=surface(blur,{image:{value:null},stepSize:{value:new T.Vector2()},threshold:{value:0}});
  const u={frame:{value:frame.texture},depths:{value:frame.depthTexture},halo:{value:second.texture},size:{value:new T.Vector2()},
    inv:{value:new T.Matrix4()},eye:{value:new T.Matrix4()},sol:season.sun,lamp:{value:new T.Vector2()},t:season.time,
    haze:{value:new T.Color()},air:{value:new T.Color()}};
  for(let k of ['dark','dusk','tide','threat','indoor','editor','veil','density','damage','quality','scatter'])u[k]={value:0};
  const film=surface(process,u);
  function resize(quality=true){
    const size=renderer.getDrawingBufferSize(u.size.value);
    const samples=quality?2:0;
    if(samples!==frame.samples){frame.dispose();frame.samples=samples}
    frame.setSize(size.x,size.y);
    first.setSize(Math.max(2,size.x>>2),Math.max(2,size.y>>2));
    second.setSize(first.width,first.height);
  }
  function pass(src,dest,x,y,threshold){
    const b=soften.uniforms;
    b.image.value=src.texture;b.stepSize.value.set(x/first.width,y/first.height);b.threshold.value=threshold;
    quad.material=soften;renderer.setRenderTarget(dest);renderer.render(scene,camera);
  }
  const screenSun=new T.Vector3(),warm=new T.Color(),night=new T.Color();
  function draw(stage,view,atmos,quality=true,editor=false,indoor=false,damage=0,overlay=null){
    const {n,dusk,veil,tide,threat,storm}=atmos;
    const saved=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    renderer.setRenderTarget(frame);renderer.render(stage,view);overlay?.();
    pass(frame,first,1.3,0,.92-.29*n);
    pass(first,second,0,1.3,-1.1);
    if(quality){
      pass(second,first,2.25,0,-1.1);
      pass(first,second,0,2.25,-1.1);
    }
    u.dark.value=n;u.dusk.value=dusk;u.veil.value=veil;u.tide.value=tide;u.threat.value=threat;
    u.editor.value=editor?1:0;u.indoor.value=indoor?1:0;u.damage.value=damage;
    u.density.value=editor?.022:.0086+.0033*storm+.006*threat+.021*tide;
    u.haze.value.set(0x87a9b5).lerp(warm.set(0xb48573),dusk*.56).lerp(night.set(0x294363),n);
    u.air.value.set(0xaecdda).lerp(warm.set(0xff9b58),dusk*.72).lerp(night.set(0x385572),n);
    u.haze.value.lerp(warm.set(0x448290),tide*.61);
    u.inv.value.copy(view.projectionMatrixInverse);u.eye.value.copy(view.matrixWorld);u.quality.value=quality?1:0;
    screenSun.copy(season.sun.value).transformDirection(view.matrixWorldInverse);
    const a=screenSun.z;
    screenSun.applyMatrix4(view.projectionMatrix);
    u.lamp.value.set(.5+.5*screenSun.x,.5+.5*screenSun.y);
    u.scatter.value=a<-.15?Math.max(0,1.23-Math.max(Math.abs(screenSun.x),Math.abs(screenSun.y))*.95)*.163:0;
    quad.material=film;renderer.setRenderTarget(null);renderer.render(scene,camera);renderer.info.autoReset=saved;
  }
  return {resize,draw};
}
