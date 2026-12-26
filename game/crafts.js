import {T,node,bar,box,ball,cyl,bake} from './art.js';
import {occupation,isWorking,lift} from './routines.js';

function toolsFor(task,model){
  if(!task||task==='teacher'||task==='lookout')return null;
  const tools=node(model.arms[0].grip,0,-.612,.096);
  const wood=0x875638,cord=0x553826,iron=0x595763,straw=0xc6a067;
  if(task==='smith'){
    bar(tools,wood,[0,-.094,0],[0,.32,0],.033);
    box(tools,iron,0,.298,0,.116,.127,.237);
    box(tools,0x9393a0,0,.298,.117,.127,.135,.026);
  }else if(task==='cut'){
    bar(tools,wood,[0,-.87,.22],[0,.19,-.04],.029);
    bar(tools,iron,[0,-.868,.22],[.32,-.86,.29],.042,.022);
    bar(tools,iron,[.32,-.86,.29],[.51,-.85,.19],.022,.008);
  }else if(task==='bundle'){
    for(let i=0;i<9;i++){
      const side=i*.019-.08;
      bar(tools,i%2?wood:cord,[side,-.13,-.31],[side,-.098,.39+Math.cos(i)*.07],.026);
    }
    for(const z of [-.16,.19])bar(tools,straw,[0,-.111,z],[0,-.111,z+.031],.104);
    for(const x of [-.09,.09])bar(tools,cord,[x,-.104,0],[0,0,0],.017);
  }else if(task==='saw'){
    box(tools,wood,0,0,.055,.062,.105,.147);
    box(tools,iron,0,-.033,.34,.022,.119,.45);
    for(let j=0;j<12;j++)box(tools,iron,0,-.097,.143+j*.036,.018,.03,.03).rotation.x=.74;
  }else if(task==='board'||task==='book'){
    const book=task==='book';
    box(tools,book?cord:wood,.112,0,.02,.359,.059,book?.25:.156);
    for(const x of [.026,.197])box(tools,book?0xeed499:straw,x,.037,.02,.162,.026,book?.225:.13);
    if(book)for(let i=0;i<6;i++)box(tools,cord,.035,.051,-.06+i*.029,.11,.004,.006);
  }else if(task==='rope'){
    for(let j=0;j<4;j++)for(let i=0;i<12;i++){
      const end=a=>[.125*Math.sin(a),.151*Math.cos(a)-.14,.026*j];
      bar(tools,j%2?straw:wood,end(i*Math.PI/6),end((i+1)*Math.PI/6),.018);
    }
  }else{
    cyl(tools,wood,0,-.203,0,.169,.133,.237,12);
    for(let j=0;j<4;j++)cyl(tools,j%2?straw:cord,0,-.108-j*.063,0,.173-.009*j,.173-.009*j,.018,12);
    for(let j=-1;j<=1;j++){
      bar(tools,cord,[j*.149,-.098,0],[0,0,0],.014);
      ball(tools,task==='ore'?0xc07142:task==='herbs'?0x649051:0x9d3e2e,.082*j,-.102,.067,.053,.065,.054,1);
    }
  }
  bake(tools);tools.visible=false;return tools;
}

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>x*x*(3-2*x);
const reach=(t,up,hold,down)=>ease(clamp(t/up))*ease(clamp((up+hold+down-t)/down));
const mix=(x,y,k)=>x+(y-x)*k;

// One clock per resident. Nothing is written to the game state by the renderer.
export function residentMotion(id,model){
  const {arms:[a,b],torso,head}=model;
  const task=occupation(id),prop=toolsFor(task,model);
  const seed=[...id].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
  const offset=(seed%1373)/113,rate=.89+((seed>>>12)%223)*.001;
  const angle=new T.Quaternion(),tilt=new T.Euler();
  let amount=0;
  function arm(limb,pitch,roll,elbow,k,yaw=0){
    const r=limb.rotation;
    r.set(mix(r.x,pitch,k),mix(r.y,yaw,k),mix(r.z,roll,k),'YXZ');
    limb.joint.rotation.x=mix(limb.joint.rotation.x,elbow,k);
  }
  return (time,dt,p,party,state)=>{
    const run=Math.min(1,(p.moving||0)/2.9),t=offset+time*rate;
    const busy=state.strike||state.ferry?.hauling||state.swim;
    const work=!party&&!busy&&isWorking(id,p);
    amount=busy?0:clamp(amount+dt*(work?2.45:-3.7));
    const k=ease(amount);
    model.animate(t,run,0,state);
    if(prop){
      prop.visible=k>.18;
      if(prop.visible)model.hands[0].setGrip(true);
    }
    if(busy||model.weapon)return;
    // At rest hands hang by the hips. Walking keeps the opposite arm/leg swing.
    const rest=1-ease(clamp(run*2.7));
    const shift=Math.sin(.77*t);
    arm(a,.133+.021*shift,-.107,-.184,rest);
    arm(b,.115-.017*shift,.097,-.196,rest);
    torso.rotation.z+=.017*shift*rest;
    if(p.activity!=='Прислушивается')head.rotation.y+=.21*rest*Math.sin(.53*t)*Math.sin(.36*t);
    if(!k)return;
    let pitch=0,roll=0,lean=0,down=0;
    const cycle=t%9.7;
    if(task==='smith'){
      const h=lift(id,time);
      lean=.101-.107*h;down=.26-.055*h;
      // Bring the narrower shoulder out over the left side of the anvil.
      arm(a,-.39-.71*h,-.18,-.812-.678*h,k);
      model.body.position.y-=.029*(1-h)*k;
      arm(b,.046,.128,-.36,k);
      pitch=1.53-1.08*h;
      torso.rotation.y*=1-k;
    }else if(task==='teacher'){
      const g=reach(cycle,.73,.68,1.12);
      arm(a,.13-.48*g,-.11-.12*g,-.18-.68*g,k);
      torso.rotation.y+=.098*g*k;
    }else if(task==='lookout'){
      head.rotation.y+=.39*k*Math.sin(t*.71);
      head.rotation.x-=.113*k;
    }else if(task==='cut'){
      const v=t%6.9;
      const sweep=reach(v,.89,.12,1.17)+reach(v-2.67,.82,.16,1.31);
      lean=.076;down=.24;
      arm(a,-.178,.07,-.39,k,.09);arm(b,.056,.158,-.19,k);
      torso.rotation.y+=k*(.72*sweep-.35);
      pitch=-.29;
    }else if(task==='board'||task==='book'){
      const read=reach(cycle,1.1,3.8,.89);
      lean=.048;down=.25+.18*read;
      arm(a,-.29,.21,-.91-.17*read,k,.08);
      arm(b,-.29,-.21,-.91-.17*read,k,-.08);
      pitch=-.17-.23*read;
    }else if(task==='saw'){
      const f=reach(cycle,.7,2.1,.94)*Math.sin(4.5*t);
      lean=.16;down=.28;
      arm(a,-.28-.31*f,-.04,-.94+.5*f,k);
      pitch=.11;
    }else if(task==='herbs'||task==='ore'||task==='rope'){
      const g=reach(cycle,.97,.67,1.31)+reach(cycle-4.3,.82,.58,1.14);
      lean=.083;down=.31;
      arm(a,-.31,.09,-.99,k,.113);
      arm(b,.106-.53*g,.12-.51*g,-.19-.96*g,k,-.49*g);
      head.rotation.y-=.11*k;
    }else{
      // One hand bears the load, the free arm stays at the side.
      arm(a,.079,-.286,-.345,k);
      torso.rotation.z-=.036*k;
      down=.16*reach(cycle,.92,1.16,.7);
    }
    torso.rotation.x=mix(torso.rotation.x,lean,k);
    head.rotation.x+=down*k;
    if(prop&&prop.visible){
      // Counter-rotate the wrist so the bucket stays upright throughout a bend.
      angle.setFromEuler(tilt.set(pitch,0,roll));
      prop.quaternion.copy(torso.quaternion).multiply(a.quaternion).multiply(a.joint.quaternion).invert().multiply(angle);
    }
  };
}
