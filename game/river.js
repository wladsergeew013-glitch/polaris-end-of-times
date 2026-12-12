import {T,node,face,bake,bar,rand,pick,ball} from './art.js';
import {riverZ,height,bridges} from './world.js';
import {ferryPose} from './ferry.js';

// Keep the banks in sync with the terrain curve. Distance across the river
// comes from the vertex stream, avoiding dozens of separate strips of foam.
export function makeRiver(scene){
  const water=node(scene,0,-.485,0);
  for(let x=-276;x<276;x++){
    const a=riverZ(x),b=riverZ(x+1);
    face(water,0x357780,[[x,0,a+3.51],[x+1,0,b+3.51],[x,0,a-3.51],[x+1,0,b+3.51],[x+1,0,b-3.51],[x,0,a-3.51]]);
  }
  bake(water,false);
  const surface=water.children[0],g=surface.geometry,pts=g.attributes.position;
  const across=new Float32Array(pts.count);
  for(let i=0;i<pts.count;i++)across[i]=pts.getZ(i)-riverZ(pts.getX(i));
  g.setAttribute('across',new T.BufferAttribute(across,1));
  const when={value:0},night={value:0},prow={value:new T.Vector3()},light={value:new T.Color()},beacon={value:0};
  const m=surface.material.clone();surface.material=m;
  m.roughness=.54;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{when,dark:night,prow,fire:light,beacon});
    shader.vertexShader='attribute float across; varying vec3 stream;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstream=vec3(position.x,position.z,across);');
    shader.fragmentShader='varying vec3 stream; uniform float when,dark,beacon; uniform vec3 prow,fire;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=stream.xy;
        float bank=abs(stream.z);
        float w=sin(p.x*3.3+when*2.+sin(p.y*8.-when))*.39;
        float a=sin(p.y*16.+w*3.+when*1.1)+sin(p.y*32.+p.x*3.8+w*2.7-when*1.6);
        float b=sin(p.x*5.+sin(7.*p.y-when)+when*2.5);
        float ripple=smoothstep(1.43,2.38,a+b*.71);
        float foam=smoothstep(3.12,3.54,bank+w*.24+a*.071);
        diffuseColor.rgb=mix(vec3(.022,.103,.155),vec3(.076,.30,.303),smoothstep(.2,3.4,bank+w));
        diffuseColor.rgb+=vec3(.009,.025,.02)*a;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.77,.71),foam*.86+ripple*.28);
      `).replace('#include <opaque_fragment>',`
        vec2 d=p-prow.xy;
        float reflection=exp(-abs(d.x+w*.64)*2.1-.58*abs(d.y))*prow.z;
        float lamps=exp(-abs(p.x-34.+w*.43)*2.2-.59*abs(p.y+7.5))*beacon;
        outgoingLight+=vec3(.68,.87,1.)*ripple*(.068+dark*.064);
        outgoingLight+=(reflection*fire+lamps*vec3(1.,.38,.05))*(.2+.49*ripple+.074*a);
        #include <opaque_fragment>`);
  };
  const reeds=node(scene);
  for(let i=0;i<184;i++){
    const x=rand()*164-82,side=rand()<.5?-1:1;
    if(bridges.some(k=>Math.abs(k-x)<3)||side===1&&x>=26&&x<=38)continue;
    const z=riverZ(x)+side*(3.48+rand()*.36),y=height(x,z)-.06;
    for(let j=0;j<9;j++){
      const u=x+rand()*.65,k=z+rand()*.19,h=.24+rand()*.71;
      const tip=[u+.26*rand()-.11,y+h,k-side*.22*rand()];
      face(reeds,pick([0x97a039,0x567322,0x8e752d,0x356142]),[[u-.042,y,k],[u+.044,y,k+.016],tip]);
      if(j%4===0){
        bar(reeds,0x646631,[u,y,k],tip,.013,.008,4);
        ball(reeds,0x7d4426,tip[0],tip[1],tip[2],.03,.122,.034);
      }
    }
  }
  bake(reeds,false);
  return {river:water,update(s,t,n){
    when.value=t;night.value=n;
    const pose=ferryPose(s);
    prow.value.set(pose.x-1.94,pose.z,pose.visible?1:0);
    light.value.set(s.ferry.purified||!s.ferry.deadline?0xffba57:0x50e6ff);
    beacon.value=s.flags.lit?1:0;
  }};
}
