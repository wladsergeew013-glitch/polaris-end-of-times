// A single drawing sequence for the two cameras, workshop and field.
// Local +Y along the riser, +Z towards the mark. Distances are in metres.
import {T} from './art.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
export const shelf=new T.Vector3(-.0275,.079,.003);
const brace=.174,half=.702;
export function drawCycle(s){
  const shot=s.bowShot;
  const since=shot?(s.seconds||0)-shot.at:2;
  const release=since>=0&&since<.51;
  const relaxing=!s.aiming&&s.bowEase>0;
  const pull=clamp(relaxing?s.bowEase:(s.charge||0));
  const aim=ease(s.aimPhase??+!!(s.aiming||pull));
  const attach=+!!(s.aiming||relaxing||pull);
  const forward=release?ease(since/.045):0;
  const recoil=release?Math.sin(Math.PI*ease(since/.34))*shot.power:0;
  const relax=release?ease((since-.123)/.219):0;
  const reach=release?1-ease((since-.097)/.207):attach?ease(pull/.143):0;
  const pressure=release?shot.power:pull;
  const draw=ease((pressure-.136)/.864)*(1-relax);
  const lift=aim*(.49+.51*ease(pressure/.693)*(1-relax))-.051*recoil;
  const contact=ease(pressure/.14);
  const hook=release?1-ease(since/.052):ease(pull/.085);
  const follow=release?ease(since/.1)*reach:0;
  const oscillation=release?Math.sin(Math.max(0,since-.041)*123)*Math.exp(-since*16)*.049*shot.power:0;
  return {since,release,aim,lift,draw,reach,hook,follow,recoil,forward,oscillation,contact,
    arrow:release?since<.037:!!attach&&pull>.011,drawn:!release&&!!attach};
}

export function stringHand(hand,c){
  if(c.release&&c.since<.104)hand.pose('string','release',1-c.hook);
  else if(c.release)hand.pose('release',c.aim?'pinch':'loose',1-c.reach);
  else if(c.drawn)hand.pose('string','pinch',1-c.hook);
  else hand.pose('loose','reach',c.aim);
}

// Deform only the working limbs. Each half of the string has constant
// length during the draw. Its end fixes the tip position, including recoil.
export function bendBow({bow,string,arrow},near=false){
  const positions=bow.geometry.getAttribute('position');
  const rest=positions.array.slice();
  const cord=string.geometry.getAttribute('position');
  const nock=new T.Vector3(),home=new T.Vector3(0,shelf.y,-brace);
  const axis=new T.Vector3(0,0,1),flight=new T.Vector3(),loose=new T.Vector3();
  const tips=[new T.Vector3(),new T.Vector3()];
  const segments=[];
  for(const sign of [-1,1]){
    const thread=new T.Mesh(new T.CylinderGeometry(.00074,.00074,1,6),
      new T.MeshStandardMaterial({color:0x9e824e,roughness:.87}));
    thread.frustumCulled=false;thread.userData.single=thread.userData.privateMaterial=true;
    bow.add(thread);segments.push(thread);
    for(const [f,w,h,color] of [[.057,.00167,.114,0x382119],[.019,.00199,.003,0xecc17e],[.026,.0017,.002,0xb07625]]){
      const winding=new T.Mesh(new T.CylinderGeometry(w,w,h,7),new T.MeshStandardMaterial({color,roughness:.78}));
      winding.position.y=-.5+f;winding.userData.single=winding.userData.privateMaterial=true;
      winding.frustumCulled=false;thread.add(winding);
    }
  }
  string.material.color.set(0x715631);
  // The portion of the string by the archer's cheek is inside the near
  // focus limit. Suppress it in the view model only.
  if(near){
    for(const obj of [...segments,string])obj.traverse(o=>{
      o.material.transparent=true;o.material.depthWrite=false;
      o.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          'diffuseColor.a*=smoothstep(.107,.284,gl_FragCoord.w>0.?1./gl_FragCoord.w:0.);\n#include <opaque_fragment>');
      };
    });
  }
  const yAxis=new T.Vector3(0,1,0),diff=new T.Vector3(),previous=new T.Vector3(Infinity,0,0);
  return function flex(hand,c){
    hand.socket.getWorldPosition(loose);
    bow.worldToLocal(loose);
    if(c.drawn)nock.lerpVectors(home,loose,ease((c.contact-.74)/.26));
    else if(c.release&&c.since<.048)nock.lerpVectors(loose,home,c.forward);
    else nock.copy(home);
    nock.z+=c.oscillation;
    const tension=clamp((-nock.z-brace)/.492);
    const depth=-brace-.152*tension-.023*tension*tension+c.oscillation*.34;
    arrow.visible=!!c.arrow;
    const loading=c.drawn&&c.contact<1;
    arrow.position.copy(loading?loose:nock);
    flight.subVectors(shelf,arrow.position).normalize();
    if(loading)flight.lerp(axis,1-(c.drawn?c.contact:c.reach)).normalize();
    arrow.quaternion.setFromUnitVectors(axis,flight);
    if(nock.distanceToSquared(previous)<1e-12)return;
    previous.copy(nock);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,span=half-sign*home.y;
      const rise=Math.sqrt(Math.max(.04,span*span-(depth-nock.z)**2-nock.x**2));
      const tip=tips[i].set(0,nock.y+sign*rise,depth);
      const thread=segments[i];
      thread.position.lerpVectors(nock,tip,.5);thread.scale.y=span;
      thread.quaternion.setFromUnitVectors(yAxis,diff.subVectors(tip,nock).normalize());
      cord.setXYZ(i*2,0,tip.y,tip.z);
    }
    cord.setXYZ(1,nock.x,nock.y,nock.z);cord.needsUpdate=true;
    for(let j=0;j<positions.count;j++){
      const y=rest[3*j+1],z=rest[3*j+2];
      const v=Math.max(0,(Math.abs(y)-.15)/(half-.15));
      const dy=tips[+(y>0)].y-Math.sign(y)*half;
      positions.setY(j,y+v*v*dy);
      positions.setZ(j,z+v*v*(1.56-.56*v)*(depth+brace));
    }
    positions.needsUpdate=true;
  };
}
