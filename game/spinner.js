// A spider alternates two sets of four planted feet. A foot travels backwards
// by exactly the distance covered by the body while it is on the ground.
import {node,tau,T} from './art.js';
import {chase,enamel,iris,horn} from './chasing.js';
import {randomSeed} from './land.js';
const dark=0x2d2330,red=0x963428,rust=0xbf5b2c,black=0x190f1c;
const y=new T.Vector3(0,1,0),d=new T.Vector3(),a=new T.Vector3(),up=new T.Vector3(),knee=new T.Vector3(),heel=new T.Vector3(),start=new T.Vector3();
const smooth=u=>(u=Math.min(1,Math.max(0,u)),u*u*(3-2*u));
function shell(){
  const b=chase(),rng=randomSeed(3214);
  b.loft(0x44333b,enamel,[[0,.18,-1.11,.009],[0,.18,-1.04,.201],[0,.175,-.949,.345,.326],
    [0,.16,-.79,.448,.419],[0,.132,-.592,.49,.468],[0,.094,-.406,.46,.424],
    [0,.062,-.248,.379,.327],[0,.037,-.172,.306,.242],[0,.012,-.056,.197,.173],[0,.012,.013,.124]],28,{ribs:8,folds:.018});
  // A pair of forked ochre markings meets over the median stripe.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const n=-.838+i*.158,f=(.837+Math.sin(i*.94)*.14);
      const h=.596+(.018-.009*i)-.66*(n+.625)**2;
      b.loft(i===0?red:rust,enamel,[[.012*s,h-.011,n-.045,.009],[s*.134,h-.022,n,.047,.029],
        [s*.27*f,h-.076,n+.047,.037,.024],[s*.386*f,h-.184,n+.058,.025],[s*.39*f,h-.243,n+.036,.002]],9);
    }
    for(let i=0;i<4;i++){
      b.loft(i%2?dark:0x622932,enamel,[[.18*s,-.073,-.16+i*.166,.086],
        [.276*s,-.028,-.176+i*.166,.118,.123],[.321*s,.071,-.175+i*.166,.098,.101],
        [.18*s,.212,-.108+i*.166,.041,.086],[s*.061,.234,-.048+i*.166,.011]],10);
    }
    for(let j=0;j<93;j++){
      const t=rng()*tau*.5,u=rng()*.91+.03;
      const end=(.024+.073*rng()),w=.48*Math.sin(u*Math.PI)**.65;
      const x=w*Math.sin(t)*s,z=-1.076+u*1.03,h=.17-.15*u+w*.917*Math.cos(t);
      b.loft(j%5?0x493237:0xbd8b5f,horn,[[x*.85,h*.81,z+.025,.0066],[x*1.01,h*1.01,z-.022,.0038],[x*1.055,h*1.018+.016,z-end,.0002]],4);
    }
  }
  return b;
}
function mouth(){
  const b=chase(),rng=randomSeed(789);
  b.loft(0x49313a,enamel,[[0,.017,-.424,.17],[0,.011,-.25,.331,.257],[0,.035,-.11,.357,.256],
    [0,.028,.097,.325,.226],[0,-.013,.217,.254,.198],[0,-.073,.28,.138,.117],[0,-.096,.301,.014],[0,-.099,.304,.001]],22);
  for(const s of [-1,1]){
    for(const [x,h,z,r] of [[.082,.071,.241,.077],[.208,.028,.213,.049],[.16,.154,.161,.044],[.259,.117,.127,.039]]){
      b.orb(0x6a2c20,enamel,s*x,h,z,r*1.234,r*1.191,r*1.22,16);
      b.orb(0x090408,horn,s*x,h+.006,z+r*.588,r*1.084,r,r,20);
      b.orb(0x822312,iris,s*x,h+.005,z+r*.91,r*.81,r*.771,r*.732,16);
      b.orb(0x120c10,horn,s*x,h+.011,z+r*1.291,r*.659,r*.637,r*.545,16);
      b.orb(0xff9d36,iris,s*x-.017,h+r*.433,z+r*1.671,r*.153);
    }
    b.loft(0x39212c,enamel,[[s*.212,.118,.082,.046],[s*.264,.076,.187,.055],[s*.302,-.019,.226,.069],
      [s*.347,-.109,.267,.049],[s*.333,-.188,.31,.033],[s*.267,-.217,.376,.004]],10);
    b.loft(rust,enamel,[[s*.051,.148,.194,.012],[s*.098,.227,.122,.019],[s*.119,.242,.029,.019],
      [s*.072,.271,-.078,.017],[s*.039,.259,-.186,.003]],9);
    for(let i=0;i<5;i++){
      const x=s*(.038+i*.024),f=i*.003;
      b.loft(0x5d1b14,horn,[[x,-.095,.197,.025],[x,-.145,.256,.023],
        [x*.79,-.193+f,.293,.014],[x*.414,-.207+f,.277,.0006]],7);
    }
    for(let j=0;j<93;j++){
      const u=rng(),x=s*(.217+.114*u),z=.113-rng()*.317,
        dy=.056+.043*rng(),h=.058+.067*(1-u)+.055*rng();
      b.loft(j%4?0x372124:0x9d5739,horn,[[x*.69,h*.76,z-.015,.0057],[x,h,z,.0043],
        [x+s*dy,h+dy*.57,z-.037,.0002]],4);
    }
    for(let i=0;i<9;i++){
      const n=i*.011;
      b.loft(0x773c2a,horn,[[s*(.026+n),.095,.164,.006],[s*(.037+n),.172,.202,.005],
        [s*(.047+n),.198,.25-n*.31,.0004]],4);
    }
  }
  return b;
}
function fang(s){
  const b=chase();
  b.loft(0x622931,enamel,[[0,0,-.029,.072],[.027*s,-.029,.032,.097],[.073*s,-.076,.099,.085],
    [s*.078,-.127,.124,.063],[s*.067,-.168,.126,.039]],13);
  b.loft(0xc5a379,horn,[[s*.075,-.13,.124,.056],[s*.069,-.186,.152,.058],[s*.052,-.217,.166,.043],
    [.014*s,-.25,.176,.031],[-.038*s,-.271,.172,.019],[-.09*s,-.271,.141,.002]],12);
  return b;
}
function limb(lower,s,j){
  const b=chase();
  if(!lower){
    b.loft(0x512835,enamel,[[0,-.07,0,.048],[0,.037,0,.095],[0,.156,0,.083],[0,.211,0,.059],
      [0,.381,0,.047],[0,.628,0,.061],[0,.859,0,.08],[0,.942,0,.068],[0,1.05,0,.033]],11);
    b.loft(red,enamel,[[0,.798,0,.074],[0,.832,0,.081],[0,.887,0,.085],[0,.909,0,.074]],11);
    b.orb(0x3e1b25,enamel,0,1,0,.089,.092,.089);
    b.loft(rust,enamel,[[s*.011,.894,0,.036],[s*.017,1.02,0,.064],[s*.017,1.108,.008,.023],[s*.012,1.157,-.006,.002]],8);
  }else{
    b.loft(0x331f26,enamel,[[0,-.034,0,.059],[0,.08,0,.085],[0,.221,0,.069],
      [0,.365,0,.051],[0,.703,0,.041],[0,.775,0,.03],[0,.848,0,.023],[0,.916,.014,.028],[0,1,0,.002]],11);
    for(const n of [.079,.171,.634,.75]){
      const r=n>.5?.049:.085;
      b.loft(n>.5?0x8c4f30:0xbd5530,enamel,[[0,n,0,r*.98],[0,n+.044,0,r*.967],[0,n+.055,0,r*.74]],11);
    }
  }
  for(let i=0;i<16;i++){
    const n=i/24+.157,v=i*2.381+j,f=.088+.034*Math.sin(i*17+j),x=Math.cos(v)*f,z=Math.sin(v)*f;
    b.loft(i%4?dark:0x815439,horn,[[x*.27,n,z*.27,.009],[x*.712,n+.039,z*.731,.006],[x,n+.115,z,.0002]],4);
  }
  return b;
}
function link(m,u,v){
  m.position.copy(u);
  d.copy(v).sub(u);m.scale.y=d.length();
  m.quaternion.setFromUnitVectors(y,d.normalize());
}
export function spinner(scene){
  const root=node(scene),body=shell().finish(root),head=mouth().finish(body,0,.01,.443),legs=[],jaws=[];
  for(const s of [-1,1]){
    const hook=fang(s).finish(head,s*.096,-.071,.228);
    jaws.push({s,hook});
    for(let j=0;j<4;j++){
      const anchor=new T.Vector3(.258*s,-.043,.338-.171*j);
      const top=limb(false,s,j).finish(root),bot=limb(true,s,j).finish(root);
      legs.push({top,bot,anchor,s,j,tip:new T.Vector3(),grounded:false});
    }
  }
  const actor={root,head,wild:true,scale:1,species:'spider',legs,jaws,animate(t,run,bite,p={}){
    const age=p.strike?.t,elapsed=age>=.32?.5+(age-.32)/.72:age/.62;
    const k=p.attack??(age===undefined?0:elapsed);
    const q=smooth((p.falling||0)/.72),f=smooth((p.falling||0)/.39);
    const jerk=Math.sin((p.recoil||0)*Math.PI)*(1-q);
    const coil=smooth(k/.263)*(1-smooth((k-.251)/.201));
    const leap=smooth((k-.234)/.249)*(1-smooth((k-.524)/.44));
    const rise=Math.sin(Math.PI*smooth((k-.215)/.435))**1.25;
    const spread=smooth((k-.065)/.154)*(1-smooth((k-.396)/.141));
    const walk=smooth(run*2.17)*(1-f);
    const cycle=(p.phase??(p.odometer??t*run*3.1)/1.393)*tau;
    const clock=t*(1-q);
    body.position.set(.03*walk*Math.sin(cycle), .531-.213*f-.128*coil+.26*rise+.026*Math.cos(clock*3.54)+.028*walk*Math.sin(cycle*2),
      .912*leap-.201*coil-.155*jerk);
    body.rotation.set(-.131*coil+.115*leap-.169*jerk+.008*f,.039*walk*Math.sin(cycle+.31),.117*q+.033*walk*Math.cos(cycle));
    head.rotation.set(.052*Math.sin(clock*1.91)-.247*spread+.056*leap-.296*q,.066*Math.sin(clock*1.17),-.074*q);
    for(const {s,hook} of jaws){
      hook.rotation.set(-.18+spread*.536-.467*q,s*(.404*spread+.061*Math.cos(clock*4.44)),s*(.047+.512*spread+.041*Math.cos(clock*7.32)));
    }
    for(const leg of legs){
      const {top,bot,s,j,anchor,tip}=leg;
      start.copy(anchor).applyQuaternion(body.quaternion).add(body.position);
      let h=cycle/tau+(j+(s<0?1:0))*.5;h-=Math.floor(h);
      const raised=h>.5;
      const step=raised?-.34825+.6965*smooth((h-.5)*2):.34825-1.393*h;
      const high=walk*(raised?Math.sin((h-.5)*tau)**1.37:0);
      const reach=[.996,1.361,1.396,1.067][j],forward=[1.196,.478,-.404,-1.123][j];
      const tug=(j<2?1:.34)*rise;
      heel.set(s*(reach*(1-.706*q)-.146*high-.205*tug),
        .003+.206*high+.477*tug+q*(.232+j*.068),
        forward*(1-.594*q)+walk*step+.913*leap-.029*coil);
      leg.grounded=!q&&high<.00001&&tug<.00001;tip.copy(heel);
      // Triangle IK, with a different plane for the two outer leg pairs.
      const diagonal=d.copy(heel).sub(start).length();
      d.normalize();up.set(.174*s,1,(1.5-j)*.153).addScaledVector(d,-up.dot(d)).normalize();
      const l1=.941+.073*(j%2),l2=1.168;
      const pivot=(diagonal*diagonal+l1*l1-l2*l2)/(2*Math.max(diagonal,.19));
      knee.copy(start).addScaledVector(d,pivot).addScaledVector(up,Math.sqrt(Math.max(.004,l1*l1-pivot*pivot)));
      a.set(.748*s,.49+.149*j,forward*.939);knee.lerp(a,f);
      link(top,start,knee);link(bot,knee,heel);
    }
  }};
  actor.animate(0,0,0);return actor;
}
