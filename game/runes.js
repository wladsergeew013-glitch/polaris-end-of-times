// Palm-sized spells and their travelling echoes share the same small
// billboard. The core is procedural, the motes orbit it in hand space.
import {T,node} from './art.js';

const colors={spark:0xff7c28,frost:0x63c4ff,chain:0xbe89ff,link:0x9775ff,ally:0x5efbba};
const kind={spark:0,frost:1,chain:2,link:2,ally:3};
const field=`
  float hash(vec2 p){
    vec3 n=fract(vec3(p.xyx)*vec3(.1031,.1021,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  float grain(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  float drift(vec2 p){
    mat2 m=mat2(1.75,1.42,-1.42,1.75);
    float v=.58*grain(p);
    p=m*p;v+=.28*grain(p+23.);
    p=m*p;v+=.14*grain(p+18.);
    return v;
  }
  float swathe(vec2 p,vec2 a,vec2 b){
    p-=a;b-=a;
    return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));
  }
  float line(float d,float w){return 1.-smoothstep(w*.17,w+max(.003,fwidth(d)*.7),d);}
`;
const glow=`varying vec2 p;
uniform float time,power,mode;
uniform vec3 tint;
${field}
void main(){
  float t=time;
  float r=length(p);
  float angle=atan(p.y,p.x+.00001);
  float a=1.-smoothstep(.72,.993,r);
  vec3 flame=vec3(0.);
  if(mode<.5){
    vec2 uv=vec2(p.x*1.6,p.y+.18);
    float rise=smoothstep(-.4,.74,uv.y);
    float curl=drift(uv*vec2(3.1,2.)-vec2(0.,2.55*t));
    uv.x+=(curl-.5)*(.17+.49*rise)+.082*sin(6.6*uv.y-4.*t)*rise;
    float smoke=drift(uv*vec2(8.,3.7)-vec2(.1*t,3.8*t)+curl);
    float heat=1.-length(uv*vec2(1.8,1.14))+(.32*curl+.74*smoke-.51)*(.74+rise);
    float base=smoothstep(-.43,-.057,uv.y+.14*smoke);
    flame=vec3(.87,.079,.003)*smoothstep(.21,.7,heat)*base;
    flame+=vec3(1.68,.46,.016)*smoothstep(.53,.89,heat)*base;
    flame+=vec3(.85,1.4,.51)*smoothstep(.74,1.04,heat)*base;
    flame+=vec3(.42,.061,.004)*exp(-r*r*5.6);
  }else if(mode<1.5){
    // Frost condenses behind the rotating shards. Several faint arcs are
    // broken by currents of vapour, leaving the colour of the facets clear.
    float noise=drift(p*7.+.47*t);
    float mist=smoothstep(.12,.95,noise)*exp(-r*r*5.7);
    float arc=0.;
    for(int i=0;i<3;i++){
      float k=float(i);
      vec2 uv=rotate(k*2.094+t*(.22+.14*k))*p;
      uv.y*=1.14+.26*k;
      float rr=length(uv);
      float stop=smoothstep(-.12,.54,uv.x);
      arc+=stop*line(abs(rr-(.53+.12*k)+.047*(noise-.5)),.006);
    }
    flame=tint*(.34*mist+.24*arc+.13*exp(-r*r*5.31));
  }else{
    for(int i=0;i<3;i++){
      float k=float(i);
      vec2 uv=rotate(k*2.094+t*(.4+k*.15))*p;
      float radius=(.32+.086*k)+.061*sin(angle*4.+t*3.+k);
      vec2 v=uv*7.+vec2(3.*t,2.*k-t);
      float d=abs(r-radius+.217*(drift(v)-.5)+.036*(grain(v*6.)-.5));
      float warp=(.67+.33*sin(angle*2.+t*4.+k*3.))*smoothstep(-.42,.25,uv.x);
      flame+=warp*(tint*(line(d,.068)*.88+line(d,.018)*1.9)+vec3(1.)*line(d,.007));
      float slash=abs(uv.y+(.41*grain(v*1.84)-.21)*r);
      flame+=tint*1.4*line(slash,.015)*(1.-smoothstep(.13,.5,uv.x))*step(0.,uv.x);
    }
    flame+=tint*.51*exp(-r*r*4.66)+vec3(1.35,1.07,1.81)*exp(-r*r*109.);
  }
  gl_FragColor=vec4(flame*(1.+power*1.57),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function privateShape(o){
  o.userData.single=o.userData.privateMaterial=true;
  o.frustumCulled=false;
  return o;
}
export function lume(parent,light=false){
  const root=node(parent);
  root.name='Руна';
  const uniforms={tint:{value:new T.Color()},time:{value:0},mode:{value:0},power:{value:0}};
  const diffuse={uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
  const sheet=new T.ShaderMaterial({...diffuse,
    vertexShader:`varying vec2 p;
    void main(){
      p=uv*2.-1.;
      vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
      v.xy+=position.xy*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*v;
    }`,fragmentShader:glow});
  const core=privateShape(new T.Mesh(new T.PlaneGeometry(.225,.225),sheet));
  const dots=new T.BufferGeometry(),pts=[];
  for(let i=0;i<57;i++)pts.push(Math.cos(i*2.39),Math.sin(i*2.39),i/57);
  dots.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const sparks=new T.ShaderMaterial({...diffuse,
    vertexShader:`
      uniform float time,mode,power;
      varying float a;
      void main(){
        float p=position.z,life=fract(time*(.54+.34*p)+p*3.1);
        float spin=time*(.74+mod(p*32.,4.));
        vec2 rim=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy;
        float r=.052+.029*sin(13.*p+time)+.014*power;
        vec3 q=vec3(rim.x,sin(p*25.+time),rim.y)*r;
        if(mode<.5){q*=vec3(1.-life*.82,0.,1.-life*.82);q.y=life*.168-.052;}
        if(mode>.5&&mode<1.5)q.y+=.043-.086*life;
        if(mode>1.5){q*=1.24;q.y+=.018*sin(p*81.+time*21.);}
        a=.89*sin(3.14159*life)*(.4+.56*p);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        gl_PointSize=clamp((.36+1.93*a)/gl_Position.w,1.,7.);
      }`,
    fragmentShader:`varying float a;uniform vec3 tint;
      void main(){vec2 v=gl_PointCoord*2.-1.;float k=max(0.,1.-dot(v,v));gl_FragColor=vec4(tint+vec3(.21),k*k*a);}`
  });
  const cloud=privateShape(new T.Points(dots,sparks));
  root.add(core,cloud);
  const shards=ice(root,uniforms);
  const lamp=light?new T.PointLight(0xff7d3b,0,.81,1.47):null;
  if(lamp)root.add(lamp);
  function paint(t,mode,wave=0,s=1){
    const tint=uniforms.tint.value;
    uniforms.time.value=t;uniforms.power.value=wave;uniforms.mode.value=kind[mode]||0;
    tint.set(colors[mode]||colors.spark);
    shards.visible=mode==='frost';
    if(lamp){lamp.color.copy(tint);lamp.intensity=.064+.013*Math.sin(t*7)+wave*.137}
    root.scale.setScalar(s*(1+wave*.219));
  }
  function hover(t,mode,wave,hand){
    hand.localToWorld(root.position.set(.089,-.095,.013));
    parent.worldToLocal(root.position);
    root.position.y+=.043+.008*Math.sin(t*4.9);
    root.position.z+=wave*.05;
    paint(t,mode,wave);
  }
  return {root,paint,hover};
}

// Low-poly ice with internal veins, two-colour attenuation and polished
// edges. Spin and nutation are evaluated in the vertex shader per shard.
function ice(parent,uniforms){
  const vertices=[],edge=[],seed=[],face=[];
  for(let n=0;n<8;n++){
    const ring=(i,y,size)=>[Math.cos(1.0472*i)*.017*size,y,Math.sin(1.0472*i)*.017*size];
    function triangle(a,b,c,k){
      vertices.push(...a,...b,...c);edge.push(1,0,0,0,1,0,0,0,1);seed.push(n,n,n);face.push(k,k,k);
    }
    for(let i=0;i<6;i++){
      const a=ring(i,-.017,.72),b=ring(i+1,-.017,.72),c=ring(i,.021,1),d=ring(i+1,.021,1);
      triangle(a,b,[.002,-.053,-.002],i+.12);triangle(c,[-.003,.061,0],d,i+.34);
      triangle(a,c,b,i+.23);triangle(c,d,b,i+.23);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,arr,k] of [['position',vertices,3],['edgeCoord',edge,3],['seed',seed,1],['facet',face,1]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(arr,k));
  }
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec3 edgeCoord;
      attribute float seed,facet;
      varying vec3 bary,stone;
      varying float flash;
      uniform float time;
      mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        float phi=time*1.12+seed*3.47,orbit=time*(.73+.073*seed)+seed*4.291;
        stone=position;bary=edgeCoord;
        vec3 p=position;
        p.xz=spin(phi)*p.xz;
        p.xy=spin(.267+.28*sin(.86*time))*p.xy;
        p.zy=spin(.24*sin(1.32*time))*p.zy;
        if(seed>.5){
          p*=.12+.053*mod(seed,4.);
          p.xy=spin(.57*phi)*p.xy;
          p+=vec3(cos(orbit)*.058,.041*sin(2.*orbit+seed),.051*sin(orbit));
        }
        flash=clamp(.51+.57*cos(phi+facet*1.048)+.14*sin(facet*7.),.008,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 bary,stone;
      varying float flash;
      uniform float time;
      ${field}
      void main(){
        float d=min(bary.x,min(bary.y,bary.z));
        float e=1.-smoothstep(.0,.017+.34*fwidth(d),d);
        float fissure=abs(drift(stone.xy*58.+stone.z*33.)-.526);
        float glint=smoothstep(.8,1.,flash)*exp(-abs(stone.y-.069*sin(time*2.73))*64.);
        vec3 c=mix(vec3(.002,.047,.124),vec3(.183,.867,1.51),flash*flash);
        c+=vec3(.7,1.,1.16)*(.59*e+line(fissure,.026)*.18+glint*3.2);
        gl_FragColor=vec4(c,.71+.18*e);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const gems=privateShape(new T.Mesh(geo,mat));gems.renderOrder=2;
  parent.add(gems);
  return gems;
}

// One local pool for fast casts and the three possible chain arcs. Reuse
// geometry and uniforms instead of allocating materials in the hit loop.
export function bolts(scene){
  const pool=[];
  function make(){
    const root=node(scene),core=lume(root);
    const uniforms={tint:{value:new T.Color()},start:{value:new T.Vector3()},end:{value:new T.Vector3()},
      time:{value:0},frac:{value:0},fade:{value:0},burst:{value:0},mode:{value:0}};
    const material={uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false};
    const seeds=[],trail=new T.BufferGeometry();
    for(let i=0;i<172;i++)seeds.push(Math.cos(2.4*i),Math.sin(2.4*i),i/172);
    trail.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
    const streaks=new T.Points(trail,new T.ShaderMaterial({...material,
      vertexShader:`
        uniform vec3 start,end;
        uniform float time,frac,fade,burst,mode;
        varying float glow;
        void main(){
          float p=position.z,seed=fract(p*33.67);
          vec3 stepper=vec3(position.x,cos(53.*p),position.y);
          bool scatter=p>.52;
          float d=scatter?burst:max(.0,frac-p*.68);
          vec3 current=mix(start,end,d);
          if(scatter){
            current=end+stepper*(burst*(.39+.65*seed));
            current.y-=.53*burst*burst;
            glow=smoothstep(.0,.08,burst)*(1.-burst)*(.33+.56*seed);
          }else{
            float s=sin(3.14159265*d);
            current.y+=mode>1.5?.0:.25*s;
            current+=stepper*(.018+p*(.14+.26*seed));
            glow=step(.02,d)*(.82-p)*fade;
          }
          gl_Position=projectionMatrix*modelViewMatrix*vec4(current,1.);
          gl_PointSize=clamp((scatter?11.:17.)*(.44+seed)/max(.2,gl_Position.w),1.,22.);
        }`,
      fragmentShader:`
        varying float glow;uniform vec3 tint;
        void main(){vec2 uv=gl_PointCoord*2.-1.;gl_FragColor=vec4(tint+.23,glow*max(0.,1.-dot(uv,uv)));}
      `
    }));
    streaks.frustumCulled=false;
    const lace=new T.BufferGeometry(),pts=[],idx=[];
    for(let j=0;j<3;j++){
      const offset=pts.length/3;
      for(let i=0;i<=54;i++){
        for(const sign of [-1,1])pts.push(i/54,sign,j);
        const k=offset+i*2;
        if(i<54)idx.push(k,k+1,k+2,k+1,k+3,k+2);
      }
    }
    lace.setAttribute('position',new T.Float32BufferAttribute(pts,3));lace.setIndex(idx);
    const arcs=new T.Mesh(lace,new T.ShaderMaterial({...material,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        uniform vec3 start,end;uniform float time;
        varying vec2 uv0;
        float jitter(float n){return fract(sin(n*51.7+3.1)*1249.37)-.5;}
        void main(){
          float p=position.x,wire=position.z;
          float n=floor(time*26.)*.031+wire*941.+p*117.;
          float v=sin(p*3.14159265);
          vec3 center=mix(start,end,p)+vec3(jitter(n),jitter(n+.35),jitter(n+2.32))*v*(.249+.074*wire);
          vec3 dir=normalize(end-start);
          vec3 side=normalize(cross(dir,cameraPosition-center)+vec3(.00001));
          float width=.002+(.052-.015*wire)*smoothstep(.0,.109,p);
          vec3 q=center+side*position.y*width;
          uv0=position.yz;
          gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
        }`,
      fragmentShader:`
        uniform float fade;uniform vec3 tint;varying vec2 uv0;
        void main(){
          float k=abs(uv0.x),m=1.-k;
          gl_FragColor=vec4(tint*1.6+vec3(.68*exp(-k*13.)),fade*(1.-uv0.y*.29)*(m*.33+1.49*exp(-k*9.)));
        }
      `
    }));
    arcs.frustumCulled=false;root.add(arcs,streaks);
    root.visible=false;
    const e={root,arcs,core,u:uniforms};
    pool.push(e);return e;
  }
  function send(mode,a,b,hand=null){
    if(a.distanceToSquared(b)<.00001)return;
    const e=pool.find(v=>!v.root.visible)||(pool.length<12?make():pool.reduce((a,b)=>a.age>b.age?a:b));
    const u=e.u,link=mode==='link';
    e.root.visible=true;e.core.root.visible=e.arcs.visible=false;
    e.age=0;e.hand=hand;e.mode=mode;e.arc=mode==='chain'||link;
    e.delay=link?.104:hand?.075:0;
    e.span=e.arc?.056:Math.min(.267,.083+a.distanceTo(b)*.011);
    u.tint.value.set(colors[mode]);u.start.value.copy(a);u.end.value.copy(b);u.mode.value=kind[mode];
    u.fade.value=u.burst.value=u.frac.value=0;
  }
  function draw(t,dt){
    for(const e of pool){
      if(!e.root.visible)continue;
      e.age+=dt;
      const age=e.age-e.delay;
      if(age<0)continue;
      const u=e.u;
      if(e.hand){e.hand(u.start.value);if(!e.arc||age>=.182)e.hand=null}
      const f=clamp01(age/e.span),dust=clamp01((age-e.span)/.263);
      if(dust>=1){e.root.visible=false;continue}
      const jagged=e.arc&&(age<.186);
      e.arcs.visible=jagged;
      u.time.value=t;u.fade.value=e.arc?1-T.MathUtils.smoothstep(age,.096,.186):1-dust;
      u.frac.value=f;u.burst.value=dust;
      const current=e.core.root;
      current.visible=dust<.75;
      current.position.lerpVectors(u.start.value,u.end.value,f);
      if(!e.arc)current.position.y+=Math.sin(Math.PI*f)*.25;
      e.core.paint(t,e.mode,.48,Math.min(1,f*3)*(1.79+Math.sin(dust*4.18)*3.76)*(1-T.MathUtils.smoothstep(dust,.16,.75)));
    }
  }
  const clamp01=x=>Math.max(0,Math.min(1,x));
  return {send,draw,clear(){for(const e of pool){e.root.visible=false;e.hand=null}}};
}
