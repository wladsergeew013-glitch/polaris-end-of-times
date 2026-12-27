// Pigment and relief travel with the surface on the Blender UVs, even at
// very wide viewing angles. The eye, lash and skin share the same atlas but
// have independent reflectance and different animation weights.
import {T} from './art.js';
import {atlas,season,noiseCode} from './land.js';
const materials=new Map();
const reliefCode=`
  vec3 heightNormal(vec3 N,vec3 p,float h){
    vec3 dp1=dFdx(p),dp2=dFdy(p);
    vec3 l=cross(dp2,N),r=cross(N,dp1);
    float det=dot(dp1,l);
    vec3 slope=(dFdx(h)*l+dFdy(h)*r)*sign(det)/max(1e-12,abs(det));
    return normalize(N-slope);
  }
  float grey(vec3 c){return dot(c,vec3(.255,.663,.082));}
`;

function skin(key){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6});
  const [tile,culture]=key.split('|');
  const vary='varying vec2 uv0;varying float region;varying vec3 localPos;\n';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.skinMap={value:atlas('hide')};
    shader.uniforms.portraitMap={value:atlas(tile)};
    shader.uniforms.blood={value:({orc:1,elf:2,dwarf:3,dead:4,gulf:5})[culture]||0};
    shader.uniforms.whiskers={value:tile==='ren'?1:0};
    shader.uniforms.nightSkin=season.night;
    shader.uniforms.secondsSkin=season.time;
    shader.vertexShader='attribute float grain;attribute vec3 neutral;\n'+vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      uv0=uv;region=grain;localPos=neutral;
    `);
    shader.fragmentShader='uniform sampler2D portraitMap,skinMap;uniform float nightSkin,secondsSkin,blood,whiskers;\n'+vary+reliefCode+noiseCode+shader.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 pigment=texture2D(portraitMap,uv0).rgb;
      vec3 soft=texture2D(portraitMap,uv0,3.8).rgb;
      float detail=grey(pigment-soft);
      vec3 alb=pigment+clamp(pigment-soft,vec3(-.052),vec3(.052))*.113;
      vec3 point=localPos;
      float front=smoothstep(.017,.062,point.z)*smoothstep(-.127,-.112,point.y);
      front*=1.-smoothstep(.059,.073,abs(point.x));
      front*=1.-smoothstep(.049,.073,point.y);
      front*=smoothstep(-.116,-.099,point.y)+.32*(1.-smoothstep(-.116,-.099,point.y));
      vec2 wrapSkin=vec2(abs(point.x)*.66+point.z,-abs(point.x)*.18+point.y+.173*point.z);
      vec2 sideUV=1.-abs(2.*fract(wrapSkin*5.87+.776)-1.);
      vec3 stubble=texture2D(skinMap,sideUV*.47+.015).rgb;
      vec3 cheek=texture2D(skinMap,sideUV*.47+vec2(.015,.515)).rgb;
      float stubbleLine=smoothstep(.0,.018,-point.y-.013+grain(point.xy*85.+point.z*71.)*.008);
      stubbleLine*=smoothstep(-.005,.014,point.z)*smoothstep(-.142,-.114,point.y);
      float ear=smoothstep(.068,.081,abs(point.x))*(1.-smoothstep(.001,.028,point.z));
      ear*=(1.-smoothstep(.004,.033,point.y))*smoothstep(-.068,-.041,point.y);
      vec3 sampleSide=mix(cheek,stubble,stubbleLine*whiskers);
      vec3 sidePigment=sampleSide*vec3(.817,.757,.732);
      sidePigment*=.97-.11*stubbleLine+.27*(grain(point.xy*135.+point.z*168.)-.5);
      sidePigment*=mix(vec3(1.),vec3(1.047,.79,.78),ear);
      if(blood==5.)sidePigment*=vec3(.42,.327,.293);
      if(blood==4.)sidePigment*=vec3(.51,.68,.77);
      if(blood==1.)sidePigment*=vec3(.608,.75,.49);
      alb=mix(sidePigment,alb,front);
      if(blood==1.)alb=grey(alb)*vec3(1.13,1.034,.557)+.124*(alb-vec3(grey(alb)));
      if(blood==2.)alb=grey(alb)*vec3(1.63,.843,.632)+.164*(alb-vec3(grey(alb)));
      if(blood==3.)alb=grey(alb)*vec3(1.799,.811,.528)+.212*(alb-vec3(grey(alb)));
      if(blood==4.)alb=mix(grey(alb)*vec3(.782,1.044,1.108),alb,.35);
      float scalp=point.y-.012-.047*smoothstep(.011,.081,point.z)+.058*(1.-smoothstep(-.095,-.011,point.z));
      scalp-=.007*sin(55.*abs(point.x)+.05)+.009*smoothstep(.074,.095,abs(point.x));
      float sideBurn=smoothstep(.004,.012,point.z)*(1.-smoothstep(.021,.048,point.z))*smoothstep(.061,.074,abs(point.x));
      scalp=max(scalp,sideBurn*.06-.048+min(.0,point.y));
      float strand=grain(point.xy*1610.+point.z*823.);
      vec2 stubbleUV=vec2(atan(point.x,point.z+.006)*.09,point.y);
      float stub=grain(vec2(stubbleUV.x+.22*point.y,point.y)*vec2(1750.,980.));
      float growth=smoothstep(-.006,.018,scalp+strand*.008+.004*grain(stubbleUV*124.));
      growth*=1.-ear;
      vec3 cropped=mix(vec3(.016,.01,.007),vec3(.113,.071,.047),stub)*(.37+strand*1.12);
      alb=mix(alb,cropped,growth*(.78+.18*strand));
      alb*=.923+.115*grain(point.xy*55.+point.z*105.);
      float pore=grain((uv0+localPos.xy*.41+localPos.z*.51)*1490.);
      float farFade=1.-smoothstep(.75,2.1,length(vViewPosition));
      float iris=1.-step(.4,abs(region-4.));
      float rim=1.-step(.4,abs(region));
      float tzone=1.-smoothstep(.0,.046,abs(point.x));
      vec3 specLight=vec3(0.);
      float moist=.709+.036*pore-.059*tzone-.051*farFade;
      float layer=1.;
      if(iris>.5){
        // The socket follows the face, but the lens has its own centre,
        // pupil response and catchlights. Do not retain eyes from the plate.
        float s=sign(point.x);
        vec2 shift=vec2(.00039*sin(2.2*secondsSkin+.3)+.00031*tanh(4.*sin(1.43*secondsSkin)),.000139*sin(secondsSkin*2.7));
        vec2 E=vec2(point.x-s*.03287,point.y+.00029)-shift;
        E.x+=s*.00016;
        vec2 e=E/.00658;
        float r=length(e*vec2(1.,.992)),phase=atan(e.y,e.x);
        float pupil=.475+.151*nightSkin;
        float rays=sin(phase*37.+2.5*r)+.9*sin(phase*71.+4.*r)+.39*sin(123.*phase);
        float strip=grain(vec2(phase*39.,r*4.7));
        vec3 lens=mix(vec3(.092,.054,.021),vColor.rgb*1.04,smoothstep(.35,.91,r));
        lens*=.74+.45*strip+.084*rays;
        lens=mix(lens,vec3(.014,.019,.016),smoothstep(.76,1.,r));
        lens=mix(vec3(.0026,.0023,.003),lens,smoothstep(pupil-.046,pupil+.032,r));
        float vein=smoothstep(.69,.94,grain(vec2(e.x*4.,e.y*26.7+sin(e.x*4.2))));
        vec3 white=mix(vec3(.514,.466,.419),vec3(.187,.075,.061),smoothstep(.59,2.77,r)+.179*vein);
        vec3 eye=mix(lens,white,smoothstep(.957,1.05,r));
        float inner=smoothstep(.42,.93,max(0.,-.45*s*e.x));
        eye=mix(eye,vec3(.245,.079,.065),inner*.6);
        vec3 V=normalize(vViewPosition);
        vec2 glint=vec2(-.261,.218)+V.xy*.155;
        float lidShade=1.-smoothstep(-.19,.483,e.y+.156*e.x*e.x);
        float falloff=(.521+.37*lidShade)*(1.-smoothstep(.84,2.4,abs(e.x))*.69);
        diffuseColor.rgb=max(vec3(.002),eye*falloff);
        float reflection=1.-smoothstep(.068,.153,length((e-glint)*vec2(.81,1.27)));
        float two=1.-smoothstep(.042,.09,length(e-glint-vec2(.23,.023)));
        specLight=vec3(.318,.326,.36)*(reflection+.32*two)+vec3(.046,.068,.071)*exp(-6.*length(e+vec2(.32,-.17)));
        specLight+=vec3(.046,.063,.071)*smoothstep(.14,.66,-e.y)*(1.-smoothstep(.52,.9,r));
        if(blood==4.){
          diffuseColor.rgb=mix(vec3(.018,.014,.024),mix(vec3(.201,.321,.343),lens,.22),1.-smoothstep(.41,1.22,r));
          specLight+=vec3(.035,.087,.134)*(1.-smoothstep(.25,1.27,r));
        }
        moist=.411;layer=.0;
      }else if(region>16.5){
        float hush=clamp(1.05-15.*abs(point.x),.37,1.);
        diffuseColor.rgb*=region>17.5?.206*hush:.122;
        moist=.81;layer=0.;
      }else if(rim>.5){
        diffuseColor.rgb*=.79;moist=.45;layer=.0;
      }else{
        // Neutral reference skin under diffuse daylight. Toning in linear
        // space retains the blue of veins and local redness around the eyes.
        vec3 gains=clamp(vColor.rgb/vec3(.664,.386,.248),vec3(.036),vec3(2.));
        vec3 skinTint=pow(gains,vec3(.86));
        if(blood!=0.)skinTint=vec3(gains.r);
        vec3 faceTone=clamp(alb*skinTint,vec3(.003),vec3(1.1));
        vec2 lids=(vec2(abs(point.x)-.0326,point.y+.0039))*vec2(49.,141.);
        float orbital=exp(-dot(lids,lids));
        faceTone*=1.-.117*orbital;
        float shadow=1.-smoothstep(-.022,.032,point.z);
        faceTone*=1.-.104*shadow;
        // The roughness of the eyelid and cheek differs, as does the
        // diffuse response above the eye, where the brow shades the socket.
        float foldTint=1.-smoothstep(-.132,-.095,point.y);
        faceTone*=1.-.116*foldTint;
        moist+=orbital*.27;
        diffuseColor.rgb=faceTone;
        diffuseColor.rgb*=mix(vec3(.942,.943,.974),vec3(1.),front);
        diffuseColor.rgb*=.989+.024*pore;
      }
      float skinHeight=(.000137*clamp(detail,-.26,.24)+.0000051*pore)*farFade*layer;
    `)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=moist;')
    .replace('#include <normal_fragment_maps>','normal=heightNormal(normal,-vViewPosition,skinHeight);')
    .replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      float fres=1.-clamp(dot(normal,V),.0,1.);
      float edge=fres*fres*fres;
      outgoingLight+=specLight*(1.-.6*nightSkin);
      float backlit=max(0.,dot(normal,normalize(vec3(.36,.15,-.58))));
      vec3 tint=diffuseColor.rgb*vec3(.141,.069,.049);
      outgoingLight+=layer*((.43+.192*fres)*tint+vec3(.12,.046,.023)*backlit*edge)*(.95-.38*nightSkin);
      #include <opaque_fragment>`);
  };
  return mat;
}

function fibres(){
  const map=atlas('silk');
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.304,side:T.DoubleSide,roughness:.827,alphaToCoverage:true});
  mat.shadowSide=T.DoubleSide;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.nightSkin=season.night;
    shader.fragmentShader='uniform float nightSkin;\n'+reliefCode+noiseCode+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 raw=texture2D(map,vMapUv);
      float glints=grain(vMapUv*vec2(2284.,13.));
      float fibre=clamp(grey(raw.rgb)*21.,.19,1.81)*(.53+.81*glints);
      float silkNoise=grain(vMapUv*vec2(1007.,6.));
      diffuseColor.rgb*=fibre;
      float tip=1.-smoothstep(.0,.243,vMapUv.y);
      float root=1.-smoothstep(.012,.139,1.-vMapUv.y);
      float feather=smoothstep(.071,.23,1.-vMapUv.y+silkNoise*.108)*smoothstep(.0,.16,vMapUv.y);
      float sideLocal=fract(vMapUv.x*3.35);
      float spaced=smoothstep(.017,.167,sideLocal)*smoothstep(.0,.136,1.-sideLocal);
      feather*=.81+spaced*.19;
      feather*=.27+.92*smoothstep(.079,.419,silkNoise);
      diffuseColor.rgb*=.79+.61*silkNoise;
      diffuseColor.a*=raw.a*feather;
      diffuseColor.rgb*=1.-.24*root;
    `)
    .replace('#include <opaque_fragment>',`
      vec3 dp1=dFdx(vViewPosition),dp2=dFdy(vViewPosition);

      vec3 fiberDir=dp1*dFdy(vMapUv.x)-dp2*dFdx(vMapUv.x);
      fiberDir/=max(length(fiberDir),1e-10);
      vec3 L=normalize(vec3(-.245,.97,-.21));
      vec3 V=normalize(vViewPosition);
      float f=clamp(abs(dot(fiberDir,normalize(L+V))),.0,1.);
      float stripe=pow(max(.0,1.-f*f),15.);
      float rim=pow(1.-clamp(abs(dot(normal,V)),.0,1.),2.);
      outgoingLight*=vec3(.92,.97,1.)*(.92+.113*silkNoise);
      outgoingLight=outgoingLight*.58+diffuseColor.rgb*(.25+.39*glints)*(1.-.461*nightSkin);
      outgoingLight=min(outgoingLight,diffuseColor.rgb*1.42+vec3(.013,.009,.006));
      outgoingLight+=vec3(.76,.64,.53)*(stripe*.022+rim*.029)*(.48+.53*fibre)*(1.-.45*nightSkin);
      #include <opaque_fragment>`);
  };
  return mat;
}
export function humanSurface(key){
  if(!materials.has(key))materials.set(key,key==='silk'?fibres():skin(key));
  return materials.get(key);
}
