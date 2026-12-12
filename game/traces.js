import {T,node,mesh,ball,bar,box,bake,cyl,brass} from './art.js';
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
  const ewe=node(scene),coat=node(ewe),head=node(ewe,0,.724,.512),legs=[];
  for(let i=0;i<10;i++)ball(coat,i%2?0xd9c298:0xe9dbbc,.186*Math.cos(i*3),.544+.112*Math.sin(i*3),i*.106-.49,.298,.42,.297,1);
  for(const x of [-.21,.21])for(const z of [-.39,.38]){
    const leg=node(ewe,x,.444,z);
    cyl(leg,0x5d4938,0,-.191,0,.087,.07,.39,7);ball(leg,0x2c2122,0,-.393,.014,.078,.062,.1,1);
    bake(leg);legs.push({leg,phase:x*z<0?Math.PI:0});
  }
  ball(head,0x53463f,0,.037,.215,.214,.253,.251,1);
  for(const k of [-1,1]){
    ball(head,0x694e40,.241*k,.146,.219,.133,.067,.067);
    ball(head,0x251d1d,.113*k,.085,.416,.041);
    ball(head,0xffedcc,.12*k,.101,.451,.011);
    ball(head,0x251d1d,.045*k,-.05,.447,.016);
  }
  cyl(head,0x9f3426,0,-.087,.154,.187,.178,.059);
  cyl(head,brass,0,-.214,.276,.056,.091,.11);
  bake(head);bake(coat);
  return (s,t)=>{
    ewe.visible=!!(s.flags.fleece||s.flags.rescuedSheep);
    if(!ewe.visible)return;
    const age=s.flags.rescuedSheep?s.seconds-(s.savedSheepAt??-10):0;
    const {x,z,yaw,run}=sheepAt(age),phase=age*14;
    ewe.position.set(x,height(x,z)+(run?.074*Math.sin(phase)**2:0),z);
    ewe.rotation.y=yaw;
    for(const {leg,phase:offset} of legs)leg.rotation.x=run?.54*Math.cos(phase+offset):0;
    head.rotation.x=(age>8?.57+.62*Math.sin(t*1.8):.048*Math.sin(t*4))+(run?.16*Math.sin(phase):0);
    head.rotation.y=.19*Math.sin(t*2.7);coat.position.y=.019*Math.sin(t*3);
  };
}

export function spinner(scene){
  const root=node(scene),body=node(root),legs=[];
  ball(body,0x372c34,0,.57,-.39,.51,.51,.645,1);
  ball(body,0x533437,0,.49,.21,.391,.324,.494,1);
  for(const a of [-1,1]){
    for(let i=0;i<3;i++){
      ball(body,0xa44130,.169*a,.981-i*.015,-.22-i*.195,.113,.09,.124,1);
      ball(body,0xff841e,(.085+.08*i)*a,.594-i*.021,.672-.038*i,.06,.062,.059,1);
    }
    bar(body,0xe4c484,[a*.14,.45,.65],[a*.201,.184,.814],.084,.009);
    for(let j=0;j<4;j++){
      const foot=node(root,.27*a,.49,.368-.18*j),knee=[a*(.633+j%2*.16),.35+.12*(j%2),(.5-j/3)*1.46];
      bar(foot,0x402631,[0,0,0],knee,.071,.089);
      ball(foot,0x9a4e3a,...knee,.098,.091,.098,1);
      bar(foot,0x251e27,knee,[knee[0]*1.3,-.48,knee[2]*1.64],.088,.013);
      bake(foot);legs.push({foot,a,j});
    }
  }
  bake(body);
  return {root,animate(t,run,swing,s){
    const phase=(s.odometer||0)*6,hop=s.strike?Math.sin(s.strike.t/.71*Math.PI):0;
    body.rotation.x=hop*.44;
    body.position.y=hop*.34+.024*Math.cos(t*3);
    body.position.z=.42*hop;
    for(const {foot,a,j} of legs){
      const q=phase+j*Math.PI+(a>0?Math.PI:0);
      foot.rotation.y=.23*Math.cos(q)*run;
      foot.rotation.z=a*(Math.max(0,Math.sin(q))*.26*run+hop*.47);
    }
  }};
}
