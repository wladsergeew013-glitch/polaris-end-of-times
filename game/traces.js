import {T,node,mesh,ball,box,bake} from './art.js';
import {acrossGround} from './ranges.js';
import {wildActor} from './wildlife.js';
import {height,dist} from './world.js';
import {flourTrail,sheepAt} from './hunt.js';

// Reusable outlines in the tangent plane of the slope. Heel, sole and toes
// are separate so they remain legible on a path or on dark grass.
function outline(points){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  return new T.ShapeGeometry(shape).toNonIndexed().rotateX(-Math.PI/2);
}
const sole=outline([[-.049,-.051],[-.086,.034],[-.096,.124],[-.072,.186],[-.011,.209],[.047,.195],[.084,.161],[.093,.101],[.061,-.018],[.053,-.067]]);
const heel=outline([[-.068,-.087],[-.067,-.168],[-.033,-.197],[.038,-.197],[.072,-.173],[.066,-.087]]);
const bare=outline([[-.062,-.094],[-.069,.048],[-.091,.089],[-.078,.123],[-.017,.148],[.072,.131],[.088,.093],[.075,.044],[.025,-.03],[.034,-.087],[.051,-.131],[.039,-.161],[-.009,-.182],[-.049,-.169],[-.068,-.132]]);
function footprint(group,x,z,yaw,side,wet){
  const print=node(group,x,height(x,z)+.032,z),front=Math.sin(yaw),aside=Math.cos(yaw);
  const rise=(u,v)=>Math.atan2(height(x+u*.16,z+v*.16)-height(x-u*.16,z-v*.16),.32);
  print.rotation.set(-rise(front,aside),yaw,rise(aside,-front),'YXZ');
  const foot=node(print);foot.rotation.y=side*.095;
  foot.scale.x=side;
  if(wet){
    mesh(foot,bare,0x234453);
    for(let i=0;i<5;i++){
      const radius=.024-i*.00255;
      ball(foot,i===0?0x245764:0x203f54,-.068+i*.035,0,.148+.049*Math.sin(i*.65),radius,.006,radius*1.18,1);
    }
    for(let i=0;i<3;i++)ball(foot,0x87cecf,.051-.044*i,.003,.105+i*.009,.019,.004,.006);
    for(let i=0;i<4;i++)ball(foot,0x2a6673,.117*Math.cos(4*i+x),0,-.213-i*.034,.017,.007,.023);
  }else{
    for(const shape of [sole,heel]){
      mesh(foot,shape,0x67452b).scale.set(1.16,1,1.08);
      mesh(foot,shape,0xf4dea9,0,.005);
    }
    for(let i=0;i<3;i++)box(foot,0xa48b69,0,.008,.036+i*.048,.122,.003,.009).rotation.y=-.14;
    for(const a of [-1,1])ball(foot,0x896040,.04*a,.011,-.149,.012,.004,.012);
    for(let j=1;j<=5;j++)ball(foot,0xffefcf,.104+.088*Math.sin(z+j),.002,Math.sin(j*x)*.196,.012+j*.002,.007,.016);
  }
}

export function traces(scene){
  const stages=[];
  for(let i=1;i<flourTrail.length;i++){
    const a=flourTrail[i-1],b=flourTrail[i],steps=Math.ceil(dist(a,b)/.78);
    const group=node(scene),yaw=Math.atan2(b.x-a.x,b.z-a.z);
    const aside=Math.cos(yaw),front=Math.sin(yaw);
    for(let n=0;n<steps;n++){
      const k=(n+.5)/steps,side=n%2?1:-1;
      const x=a.x+(b.x-a.x)*k+aside*.14*side,z=a.z+(b.z-a.z)*k-front*.14*side;
      footprint(group,x,z,yaw,side,false);
      if(i>=7){
        const drift=.85+.12*Math.sin(i+3*k);
        footprint(group,x-aside*drift+front*.26,z+front*drift+aside*.26,yaw,-side,true);
      }
    }
    bake(group,false);stages.push(group);
  }
  return s=>{
    for(let i=0;i<stages.length;i++){
      const n=stages[i];n.visible=!!(s.flags.tracks&&!s.flags.den&&!s.flags.huntLost&&i<=(s.trace||0)&&dist(s,flourTrail[i])<25);
    }
  };
}


// The same ewe stays in the scene after the rescue, including across saves.
export function snowdrop(scene){
  const actor=wildActor(scene,'ewe'),ewe=actor.root;
  return (s,t)=>{
    ewe.visible=!!(s.flags.fleece||s.flags.rescuedSheep);
    if(!ewe.visible)return;
    const age=s.flags.rescuedSheep?s.seconds-(s.savedSheepAt??-10):0;
    const {x,z,yaw,run}=sheepAt(age);
    acrossGround(actor,x,z,yaw,height);
    const grazing=age>9?(age-9)%12:11;
    actor.animate(t,+run,0,{action:grazing<5.81?'eat':'field',part:grazing/5.81,
      pace:run?4.7:0,odometer:Math.max(0,age-.48)*4.7});
  };
}
