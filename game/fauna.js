import {node,ball,bar,tint,bake,beast} from './art.js';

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
  ball(head,pale,0,-.076,.234,.172,.143,hare?.12:.29,1);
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
      bar(leg,dark,[0,-len*.51,k],[0,-len+.046,.02],deer?.048:.072,.054);
      ball(leg,0x392c32,0,-len+.066,.067,.082,.08,deer?.094:.131,1);bake(leg);legs.push(leg);
    }
  }
  const tail=node(root,0,h+.073,-.788);
  if(hare||deer)ball(tail,pale,0,.057,-.102,.14,.164,.133,1);
  else{
    bar(tail,dark,[0,0,0],[0,-.219,-.421],.095,.177);
    bar(tail,fur,[0,-.219,-.421],[0,-.47,-.81],.184,.038);
  }
  bake(head);bake(body);bake(tail);
  return {root,animate(t,run,bite,s={}){
    const phi=(s.odometer||0)*(hare?6.6:deer?2.54:4.12);
    legs.forEach((v,i)=>v.rotation.x=Math.sin(phi+(hare?i%2:i===1||i===2?1:0)*Math.PI)*run*.61);
    const leap=run*Math.abs(Math.cos(phi))*(hare?.26:.06);
    body.position.y=leap;head.rotation.x=.14*Math.sin(t*2)-bite*.33;
    head.position.y=h+(deer?.79:hare?.39:.33)+leap;tail.rotation.y=.27*Math.sin(t*4);
  }};
}
