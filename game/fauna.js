import {node,ball,bar,tint,bake,beast,tau} from './art.js';

export function animal(scene,species){
  if(species==='boar')return beast(scene);
  const root=node(scene),body=node(root),deer=species==='deer',hare=species==='hare';
  const fur=deer?0xb37244:hare?0x988369:0x636270,dark=tint(fur,.49),pale=deer?0xe7c18a:0xc2b7a5;
  const h=deer?1.27:hare?.46:.81,legs=[];
  if(hare)root.scale.setScalar(.52);
  ball(body,fur,0,h,-.14,.36,.404,.78,1);ball(body,dark,0,h+.153,-.18,.28,.284,.71,1);
  ball(body,pale,0,h-.154,.29,.26,.256,.43,1);
  ball(body,fur,0,h,.368,.334,.44,.376,1);
  ball(body,fur,0,h,-.569,.34,.396,.424,1);
  const head=node(root,0,h+(deer?.79:hare?.39:.331),hare?.526:.725);
  bar(body,fur,[0,h,.32],[0,head.position.y,.71],.32,.19,9);
  ball(head,fur,0,0,0,.24,.254,.32,1);
  const wolf=!deer&&!hare,jaw=node(head,0,-.133,.138);
  ball(head,pale,0,wolf?-.047:-.076,.234,.172,wolf?.095:.143,hare?.12:.29,1);
  if(wolf){
    ball(jaw,dark,0,-.038,.171,.128,.057,.198,1);
    ball(jaw,0x9f4b4c,0,.001,.171,.083,.024,.153,1);
    for(const side of [-1,1]){
      bar(head,0xffe6bc,[.08*side,-.11,.393],[.081*side,-.208,.401],.029,.003);
      bar(jaw,0xf5dfb6,[.068*side,-.029,.272],[.061*side,.043,.292],.021,.003);
    }
    bake(jaw);
  }
  ball(head,0x211e26,0,-.034,hare?.329:.491,.091,.073,.064,1);
  for(const a of [-1,1]){
    ball(head,0x191320,a*.162,.049,.203,.053,.044,.061,1);
    ball(head,0xf8df93,a*.169,.061,.247,.025,.023,.021);
    const top=[a*(deer?.49:.27),hare?.837:deer?.36:.44,-.13];
    bar(head,fur,[a*.139,.111,0],top,.128,.018);
    bar(head,0x674139,[a*.157,.152,.089],[top[0],top[1]*.92,-.069],.071,.009);
    if(deer){
      bar(head,0x684437,[a*.115,.14,-.11],[a*.473,.616,-.22],.052,.044);
      bar(head,0x935e35,[a*.473,.616,-.22],[a*.59,1.012,.021],.045,.007);
      for(let j=0;j<3;j++)bar(head,0xd3a067,[a*(.21+j*.114),.27+j*.159,-.13-j*.037],[a*(.18+j*.128),.562+j*.166,.127],.033,.006);
      for(let j=0;j<6;j++)ball(body,pale,a*.299,h+.185*Math.sin(j),-.62+j*.11,.028,.034,.049);
    }else if(!hare)for(let j=0;j<4;j++)bar(body,dark,[a*.14,h+.31,.531-j*.11],[a*.4,h+.09,.213-j*.12],.147,.017);
    for(const j of [1,-1]){
      const leg=node(root,a*.18,h-.08,j*.477-.065),len=h-.09,k=j===1?.054:-.149;
      ball(leg,fur,0,-.108,0,.132,.247,.159,1);
      bar(leg,fur,[0,0,0],[0,-len*.51,k],.126,deer?.054:.082);
      bake(leg);
      const shin=node(leg,0,-len*.51,k);
      bar(shin,dark,[0,0,0],[0,-len*.49+.046,.02-k],deer?.048:.072,.054);
      ball(shin,0x392c32,0,-len*.49+.066,.067-k,.082,.08,deer?.094:.131,1);bake(shin);legs.push({leg,shin});
    }
  }
  const tail=node(root,0,h+.073,-.788);
  if(hare||deer)ball(tail,pale,0,.057,-.102,.14,.164,.133,1);
  else{
    bar(tail,dark,[0,0,0],[0,-.219,-.421],.095,.177);
    bar(tail,fur,[0,-.219,-.421],[0,-.47,-.81],.184,.038);
  }
  bake(head);bake(body);bake(tail);
  return {root,jaw,legs,animate(t,run,bite,s={}){
    const phi=(s.odometer||0)*(hare?8.1:deer?2.77:4.15),speed=Math.min(1,run*2.15);
    const v=s.strike?Math.min(1,s.strike.t/s.strike.duration):0;
    const snap=wolf&&bite?Math.sin(v*Math.PI)**2:0;
    const leap=speed*(hare?.26:.068)*Math.sin(phi)**2;
    legs.forEach(({leg,shin},i)=>{
      const phase=phi+(hare?i%2:i===1||i===2?1:0)*Math.PI;
      const fold=(i%2?1:-1)*Math.pow(Math.max(Math.cos(phase),0),2)*speed*.98;
      leg.rotation.x=Math.sin(phase)*speed*.594-.48*fold-.21*snap;
      shin.rotation.x=fold;leg.position.y=h-.08+leap*.52;
    });
    body.position.set(0,leap+.067*snap,.156*snap);body.rotation.x=-snap*.112;
    head.position.set(0,h+(deer?.79:hare?.39:.331)+leap-.206*snap,(hare?.526:.725)+.281*snap);
    head.rotation.x=.081*Math.sin(t*2)-.245*Math.sin(v*tau)*bite+.17*snap;
    jaw.rotation.x=wolf?(.075+.028*Math.sin(t*2)+bite*.81*Math.sin(Math.PI*Math.min(1,v/.54))**2):0;
    tail.rotation.y=.27*Math.sin(t*4);
  }};
}
