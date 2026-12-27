// Static architecture shares batches. Grain follows each original beam, even
// on a curved roof. Lighting sources remain in world space after consolidation.
import {T,bake,node,box,bar,cyl,ball,tint} from './art.js';
import {bindMaps,season,atlas,randomSeed} from './land.js';
import {height,clamp} from './world.js';
import {writing} from './waymarks.js';
const kinds={pine:0,bark:1,slab:2,plaster:3,tiles:4,thatch:5,horn:6,metal:7,wool:8,braid:9,glass:10,fire:11,cut:12,raw:13,ice:14,ember:15,pike:16,rosette:17,knot:18,shutter:19};
export const finish=(object,kind)=>{object.userData.finish=typeof kind==='number'?kind:kinds[kind];return object};
let lanterns=[],chimneys=[];
export function newTownLights(){lanterns=[];chimneys=[]}
export function heat(root,x,y,z,smoke=false,force=1){
  const pos=root.localToWorld(new T.Vector3(x,y,z));
  if(smoke)chimneys.push({pos,force});
  else lanterns.push({pos,force,phase:pos.x*.31+pos.z*.29});
}
const v=new T.Vector3();
const facade=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83,flatShading:true});
const register={
  material:facade,
  map(o,target){
    const {position:p,uv,normal:n,joinery}=o.geometry.attributes;
    if(joinery)return (j,i)=>{target[i]=joinery.getX(j);target[i+1]=joinery.getY(j);target[i+2]=joinery.getZ(j)};
    const {x:w,y:h,z:d}=o.scale,c=o.material.color,primitive=o.userData.primitive;
    const k=o.userData.finish??(c.b>c.r*1.1?7:c.g>c.r*.72&&c.g>c.b*.73?2:primitive===2?6:0);
    v.setFromMatrixPosition(o.matrixWorld);
    const u=((v.x*7.31+v.z*1.4+v.y*2.7)%7),l=(v.y*2.39+v.z*.24)%4;
    if(k===11)heat(o,0,0,0,false,1.17);
    const axes=w>=h&&w>=d?0:h>=d?1:2;
    return (j,i)=>{
      const x=p.getX(j)*w,y=p.getY(j)*h,z=p.getZ(j)*d;
      let s=x,t=y;
      let code=k;
      if(k===4||k===5){
        if(primitive===3){s=uv.getX(j)*w*6.28;t=y;}
        else if(primitive===1){s=z;t=x*(o.userData.flipped?-1:1)}
        else if(uv){s=uv.getX(j);t=uv.getY(j)}
      }else if(k===10||k===11||k===12||k>=16){s=uv?.getX(j)??x;t=uv?.getY(j)??y}
      else if(k===9){s=x;t=y/Math.max(h,.01)}
      else if(primitive===3){
        s=y;t=uv.getX(j)*6.283*w;
        if(k===0&&Math.abs(n.getY(j))>.98){code=12;s=x/(2*w)+.5;t=z/(2*w)+.5}
      }else if(primitive===1){
        if(axes===0)t=Math.abs(n.getY(j))>.7?z:y;
        if(axes===1){s=y;t=Math.abs(n.getX(j))>.7?z:x}
        if(axes===2){s=z;t=Math.abs(n.getY(j))>.7?x:y}
      }
      if(k<4||k===8){s+=u;t+=l}
      target[i]=s;target[i+1]=t;target[i+2]=code;
    };
  }
};
export const join=(root,shadow=true)=>bake(root,shadow,register);
facade.onBeforeCompile=shader=>{
  bindMaps(shader);
  shader.uniforms.homeMap={value:atlas('homestead')};
  shader.uniforms.carver={value:atlas('carver')};shader.uniforms.writing={value:writing()};
  shader.vertexShader='attribute vec3 joinery;varying vec3 cuts,site;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    cuts=joinery;site=(modelMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 cuts,site;uniform sampler2D homeMap,carver,writing;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
    #include <color_fragment>
    float tag=floor(cuts.z+.5);
    vec3 surface=diffuseColor.rgb;
    vec3 grainTint=vec3(1.);
    vec3 lighting=vec3(0.);
    vec3 normalW=normalize(cross(dFdx(site),dFdy(site)));
    float wear=grain(site.xz*.87+site.y*.54);
    float depth=.025;
    float gloss=.86;
    float spec=0.;
    vec2 uv=cuts.xy;
    if(tag<.5){
      vec3 wood=quadrant(woodMap,uv*vec2(.45,.87),vec2(1,1));
      grainTint=.17+wood*vec3(2.98,4.35,6.45);
      surface=mix(surface,vec3(dot(surface,vec3(.39,.47,.14))),.12);
      // Height in metres. A board should read as fibres when viewed at
      // arm's length. Clamp the generated normal on glancing highlights.
      depth=.0078;
    }else if(tag<1.5){
      grainTint=quadrant(woodMap,uv.yx*vec2(1.,.55),vec2(0,1))*3.39;
      depth=.12;
    }else if(tag<2.5){
      vec3 wall=quadrant(woodMap,vec2(abs(normalW.x)>.72?site.z:site.x,site.y)*vec2(.49,.54),vec2(1,0));
      grainTint=wall*4.85+.08;depth=.093;
    }else if(tag<3.5){
      grainTint=quadrant(homeMap,site.xy*.51+site.zy*vec2(.39,.13),vec2(1,1))*1.37;
    }else if(tag<4.5){
      vec3 shingle=quadrant(woodMap,uv*vec2(.39,.41),vec2(0,0));
      grainTint=mix(shingle*vec3(6.78,5.63,4.99),vec3(.89,.92,.81),.14);
      gloss=.69;depth=.058;
    }else if(tag<5.5){
      vec3 reed=quadrant(homeMap,uv*vec2(.52,.56),vec2(0,1));
      grainTint=.067+reed*vec3(2.3,2.77,3.83);depth=.038;
    }else if(tag<6.5){
      grainTint=vec3(.47+grain(site.xy*13.+site.zy*7.));
    }else if(tag<7.5){
      grainTint=.23+slate(site*5.)*3.35;gloss=.41;spec=.42;depth=.012;
    }else if(tag<8.5){
      grainTint=.22+quadrant(homeMap,uv*1.16,vec2(1,0))*2.4;depth=.01;
    }else if(tag<9.5){
      grainTint=quadrant(homeMap,uv*vec2(.64,1.)+vec2(.5,.5),vec2(0,0))*1.62;depth=.009;
    }else if(tag<11.5){
      float bright=tag>10.5?1.54:1.;
      float timing=.95+.043*sin(seasonTime*6.85+site.x)+.051*sin(seasonTime*2.31+site.z);
      float radiance=.067+.85*smoothstep(.0,.56,seasonNight+.067);
      vec2 distanceToBorder=abs(uv-.5);
      float halo=1.-.94*max(distanceToBorder.x,distanceToBorder.y);
      surface*=.36;
      lighting=vec3(2.67,.88,.205)*timing*radiance*(.54+halo*.9)*bright;
      lighting+=vec3(.071,.061,.054)*(1.-seasonNight)*(.45+.93*wear);
    }else if(tag<12.5){
      depth=.0021;
      float rings=length(uv-.5)*53.+1.68*grain(site.xz*4.79+site.y*7.8);
      grainTint=vec3(1.34,1.28,1.12)*(.86+.19*cos(rings*2.)+.07*sin(rings*.61));
    }else if(tag>13.5&&tag<14.5){
      surface*=.53+slate(site)*2.5;
      lighting=surface*(.6+.94*seasonNight);
    }else if(tag>19.5){
      float i=tag-20.;
      vec2 cell=vec2(mod(i,2.),7.-floor(i*.5));
      vec2 tc=(cell+.014+uv*.972)/vec2(2.,8.);
      float ink=smoothstep(.22,.91,texture2D(writing,tc).r+.13*(wear-.5));
      vec3 plank=.16+quadrant(woodMap,uv*vec2(.9,.17),vec2(1,1))*vec3(3.2,4.4,6.);
      grainTint=mix(surface*plank,vec3(.98,.793,.49)*(.86+.21*wear),ink);
      surface=vec3(1.);
      lighting=vec3(.061,.039,.013)*ink;
    }else if(tag>15.5){
      bool top=tag<17.5;
      vec2 origin=vec2(mod(tag,2.)*.5,top?.534:0.);
      vec2 scale=vec2(.5,top?.466:.534);
      vec2 pos=uv;
      if(tag==18.)pos.y=.665+pos.y*.305;
      grainTint=texture2D(carver,origin+scale*(.016+pos*.968)).rgb;
      depth=.037;
    }else if(tag>14.5){
      lighting=surface*(1.9+.68*sin(seasonTime*4.+site.x*2.));
    }
    surface*=grainTint;
    if(tag<9.5){
      float base=grain(site.xz*2.84+site.y*.76);
      float moss=smoothstep(.51,.91,wear*.72+base*.32+.13*normalW.y);
      surface*=.81+wear*.28+.193*base;
      if(tag<5.5)surface=mix(surface,vec3(.104,.129,.054)*(.52+base),moss*.41);
      float snow=smoothstep(.09,.86,(-site.z-110.)*.025+seasonSnow*.82+(wear-.5)*.81);
      surface=mix(surface,vec3(.43,.58,.71)*(.78+base*.43),snow*smoothstep(.34,.78,normalW.y+base*.38));
      surface*=.56+.44*smoothstep(-.46,.43,site.y+.14*base);
    }
    diffuseColor.rgb=surface;
    float relief=dot(surface,vec3(.37,.47,.16))+.018*wear;
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=gloss;')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=spec;')
    .replace('#include <normal_fragment_maps>','vec3 raised=surfaceBump(normal,-vViewPosition,relief,depth*(1.-smoothstep(7.,24.,length(vViewPosition))));normal=normalize(mix(normal,raised,.36+.64*smoothstep(.22,.91,dot(normal,raised))));')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=lighting;');
};

// Light pools follow the same terrain triangles as the road. Only the four
// nearest sources need real dynamic lighting for faces and moving equipment.
export function duskLights(scene){
  const flame=lanterns.slice(),flue=chimneys.slice(),live=Array.from({length:4},()=>{
    let light=new T.PointLight(0xff9c45,0,6.6,1.76);scene.add(light);return {light,source:null};
  });
  const lamp=[],strength=[],p=[],glow=[],ids=[];
  for(const {pos,force} of flame){
    lamp.push(...pos.toArray());strength.push(force);
    if(force<.34)continue;
    const r=force*2.15,K=10;
    for(let i=0;i<=K;i++)for(let j=0;j<=K;j++){
      const u=i/K*2-1,w=j/K*2-1,x=pos.x+u*r,z=pos.z+w*r;
      const h=height(x,z);
      const k=p.length/3;
      p.push(x,h+.033,z);
      glow.push(Math.max(0,1-u*u-w*w)**2*force*(Math.abs(h-pos.y)>4?0:1));
      if(i&&j)ids.push(k-K-2,k-1,k,k,k-K-1,k-K-2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('glow',new T.Float32BufferAttribute(glow,1));geo.setIndex(ids);
  const lights={night:season.night,t:season.time};
  const pools=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:lights,side:T.DoubleSide,
    vertexShader:`attribute float glow;varying float value;uniform float night,t;
      void main(){value=glow*night*(.93+.055*sin(position.x+5.23*t));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float value;void main(){gl_FragColor=vec4(.54,.196,.035,value*.43);}`
  }));
  scene.add(pools);
  const motes=new T.BufferGeometry();
  motes.setAttribute('position',new T.Float32BufferAttribute(lamp,3));
  motes.setAttribute('strength',new T.Float32BufferAttribute(strength,1));
  const shine=new T.Points(motes,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:lights,vertexShader:`
      attribute float strength;uniform float t,night;varying float g;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        mv.z+=.23;
        g=strength*night*(.88+.12*sin(position.y+position.x*16.+t*7.4));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(2350.*strength/max(.28,-mv.z),3.,392.);
      }`,
    fragmentShader:`varying float g;
      void main(){float r=distance(gl_PointCoord,vec2(.5));if(r>.5)discard;
        float a=(1.-smoothstep(.0,.5,r))*(.15+.68*exp(-r*13.));
        gl_FragColor=vec4(1.,.317,.059,g*a);
      }`
  }));
  shine.renderOrder=8;scene.add(shine);
  const pos=[],attr=[],rng=randomSeed(177);
  for(const {pos:loc,force} of flue)for(let k=0;k<19;k++){
    pos.push(...loc.toArray());attr.push(k/19,rng()*8,force);
  }
  const air=new T.BufferGeometry();
  air.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  air.setAttribute('source',new T.Float32BufferAttribute(attr,3));
  const smoke=new T.Points(air,new T.ShaderMaterial({
    uniforms:{night:season.night,t:season.time,wind:season.wind},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 source;uniform float t,wind,night;varying float alpha,rotation;varying vec3 tint;
      void main(){
        float life=fract(t*.083+source.x+position.z*.3);
        rotation=source.y+life*3.;
        vec3 p=position;
        p.y+=life*6.;
        p.z+=life*(sin(rotation*2.)*.71+.61);
        p.x+=life*(cos(rotation*3.1)*.92+1.6)+wind*1.6*life*life;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((590.+2500.*life)*source.z/max(-mv.z,.1),1.,380.);
        alpha=(1.-life)*(1.-life*.82)*.32*smoothstep(.0,.18,life)*(1.-smoothstep(58.,122.,-mv.z));
        tint=mix(vec3(.41,.429,.452),vec3(.118,.136,.152),night);
      }`,
    fragmentShader:`varying float alpha,rotation;varying vec3 tint;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float angle=atan(q.y,q.x);
        float r=length(q)*(1.+.139*sin(4.*angle+rotation)+.076*sin(7.*angle+2.*rotation));
        gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.05,.46,r)));
      }`
  }));
  scene.add(smoke);
  const slot=[];
  return (t,n)=>{
    shine.visible=pools.visible=n>.025;
    slot.length=0;
    for(let f of flame){
      f.distance=season.actor.value.distanceTo(f.pos);
      if(f.distance<14)slot.push(f);
    }
    slot.sort((x,y)=>x.distance/x.force-y.distance/y.force);
    for(let i=0;i<live.length;i++){
      const {light}=live[i],target=slot[i];
      if(!target){light.intensity=0;continue}
      light.position.copy(target.pos);
      light.intensity=(1.-clamp((target.distance-7)/7,0,1))*target.force*(.64+n*9.87)*(.96+.037*Math.sin(t*7.2+target.phase));
    }
  };
}
export function fixture(p,x,y,z,scale=1){
  const q=node(p,x,y,z);q.scale.setScalar(scale);
  finish(cyl(q,0xffcb72,0,0,0,.196,.152,.414,8),'fire');
  for(let i=0;i<4;i++){
    const a=1.571*i+.785;
    finish(bar(q,0x44332b,[.158*Math.sin(a),-.21,.158*Math.cos(a)],[.201*Math.sin(a),.21,.201*Math.cos(a)],.016,.016,5),'metal');
  }
  for(const h of [-.207,.207])finish(cyl(q,0x654932,0,h,0,.224,.205,.048,8),'metal');
  finish(cyl(q,0x392f2c,0,.313,0,.04,.282,.183,8),'metal');
  finish(cyl(q,0x523e36,0,-.303,0,.231,.083,.162,8),'metal');
  finish(ball(q,0xd78f39,0,-.392,0,.047),'metal');
  return q;
}
