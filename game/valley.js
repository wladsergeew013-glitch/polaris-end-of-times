import {hostTraders} from './caravans.js';
import {crossingObject} from './relics.js';
import {belfry,bell} from './belfry.js';
import {guide,lamppost} from './lodge.js';
import {join,finish,fixture,newTownLights,duskLights} from './joinery.js';
import {barrier as registerBarrier} from './world.js';
import {growForest,birch} from './woods.js';
import {groundCover,terrain,season} from './land.js';
import {snowdrop} from './traces.js';
import {flourTrail} from './hunt.js';
import {cottage as house,copper,hearth,anvils} from './village.js';
import {resetSeed,T,tau,rand,pick,tint,node,mesh,ball,box,cyl,bar,face,bake,brass,edge,hide,iron,steel,cloths} from './art.js';
import {harbor} from './harbor.js';
import {makeRiver} from './river.js';
import {works} from './works.js';
import {ground,height,blocked,riverZ,resetBarriers,buildings,pathDistance,objects,clamp,regions,barrier,bridges} from './world.js';
const timber=0x5b3529,wood=0x995032,plaster=0xf5c679,stone=0x7d7981,tiles=[0x235473,0x337476,0xae4731,0x3c465e];
function place(parent,x,z,a=0){const p=node(parent,x,height(x,z),z);p.rotation.y=a;return p}
export const tower=belfry;
export const lantern=lamppost;
export function goods(p,x,z){
  const g=place(p,x,z,rand()*3);
  for(let i=0;i<3;i++){
    const v=i*.67;
    cyl(g,i%2?wood:hide,v,.416,0,.303,.327,.87,10);
    for(let y of [.126,.651])cyl(g,iron,v,y,0,.343,.337,.085,10);
    cyl(g,0xcd8650,v,.86,0,.298,.301,.067,10);
  }
}
function wilds(scene){
  for(let x of [-136,129]){
    const bridge=node(scene);
    for(let i=0;i<27;i++){
      const z=-16+i*.386;
      box(bridge,i%2?wood:hide,x,height(x,z)-.085,z,3.98,.2,.39);
      if(i%4===0)for(let k of [-1,1])cyl(bridge,wood,x+k*1.94,.634,z,.118,.139,1.56);
    }
    join(bridge);
  }
  for(let j=1;j<regions.length;j++){
    if(j===9||j===11)continue;
    const [,x,z]=regions[j],cluster=node(scene);
    for(let k=0;k<8;k++){
      const a=k*tau/8,u=x+Math.sin(a)*15,v=z+Math.cos(a)*15;
      if(pathDistance(u,v)<4.4)continue;
      const p=place(cluster,u,v,a+Math.PI);
      if([1,3,6,7].includes(j)){
        house(cluster,[u,v,6.6,5.6,a+Math.PI,j===3?3:j===1?2:0]);barrier(u,v,4.1);
        if(j===1){cyl(p,iron,3,4,0,.751,1.234,11);cyl(p,0xf98020,3,9.5,0,.537,.729,.279)}
        if(j===3)for(let l=0;l<4;l++)box(p,timber,l-1.6,2.4,3.12,.33,5.2,.25).rotation.z=.28;
      }else if(j===2){
        cyl(p,0xeed4a1,0,4,0,.58,1.36,9,10);
        for(let l=0;l<5;l++)cyl(p,0x337880,0,8.7+l*1.42,0,.15,3.2-.44*l,3.94,9);
        bar(p,brass,[0,13,0],[0,18,0],.18,.025);barrier(u,v,1.33);
      }else if(j===4){
        cyl(p,hide,0,2.3,0,.23,4.39,5.673,9);
        for(let l=-1;l<=1;l++)bar(p,0xffdaa4,[l*3.745,0,1.57],[-l*.948,7.83,0],.134,.063);
        box(p,0xb63323,0,6.432,0,2,.872,.09);barrier(u,v,3.31);
      }else{
        for(let l of [-1,1]){
          cyl(p,stone,l*2,4,0,.965,1.177,9.88,8);
          cyl(p,0x274264,l*2,9,0,0,1.513,4.286,7);
        }
        box(p,stone,0,6.195,0,5.89,1.74,2.27);
        box(p,0x3e5365,0,7.48,0,6.412,.922,2.51);barrier(u,v,2.65);
      }
    }
    if(j===8){tower(cluster,0,-207,true);barrier(0,-207,2.59)}
    if(j===2){const oak=birch(scene,142);oak.position.set(x,height(x,z-6),z-6);oak.scale.set(3.43,2.77,3.43);barrier(x,z-6,2)}
    for(let k=0;k<5;k++)lantern(cluster,x+Math.sin(k*1.256)*7,z+Math.cos(k*1.256)*7,k*1.256);
    join(cluster);
  }
}
export function buildRelic(scene,p,o,screen=false){
  const barrier=screen?()=>{}:registerBarrier;
    if(o.type==='grove'||o.type==='hull')return crossingObject(p,o,barrier);
    if(o.type==='cave'){
      const cave=node(p,0,0,-1.89);
      for(let j=0;j<11;j++){
        const a=j*.314;
        ball(cave,j%2?0x494654:0x5d5c61,Math.cos(a)*2.52,Math.sin(a)*3.54,0,1.47,1.62,1.981,1);
      }
      ball(cave,0x1c1c25,0,.84,-.19,2.22,2.74,.94,1);
      for(const k of [-1,1]){
        box(cave,timber,k*1.31,1.14,1.24,.297,3.23,.37);
        barrier(o.x+2.52*k,o.z-1.89,1.41);
      }
      box(cave,wood,0,2.59,1.36,3.48,.354,.432);
      barrier(o.x,o.z-2,1.47);
    }else if(o.type==='stone'){
      for(let n=0;n<4;n++)ball(p,n%2?0x726760:0x777885,.41*Math.cos(n*4),.15+.16*n,.39*Math.sin(n*4),.636,.479,.568,1);
      barrier(o.x,o.z,.51,true);
    }else if(o.type==='wood'){
      birch(p,0).scale.setScalar(1.13);barrier(o.x,o.z,.36,true);cyl(scene,timber,o.x,height(o.x,o.z)+.094,o.z,.376,.399,.318,9);
      for(let i of [-1,1])box(p,0xf3cb87,0,1.37,.311,.377,.078,.07).rotation.z=i*.36;return;
    }else if(o.type==='fleece'||o.type==='sheep'){
      for(const i of [-1,1])cyl(p,timber,i*.926,.47,-.4,.125,.133,1.387);
      box(p,wood,0,.625,-.4,2.21,.183,.16).rotation.z=.21;
      if(o.type==='fleece')ball(p,0xffefcc,.55,.88,-.362,.251,.264,.217,1);
      else{
        for(const k of [-1,1]){
          for(let i=0;i<5;i++)bar(p,0xdbcdb0,[k*.93,i*.27,-.4],[-k*.49,.14,.56],.017);
          for(let i=1;i<5;i++)bar(p,0xddd4c3,[k*.93,1.08,-.4],[-k*.43,.25+i*.12,.34],.012);
        }
      }
    }else if(o.type==='post'){
      guide(p,o.id.replace(/^post-/,''));barrier(o.x,o.z,.235);
    }else if(o.id==='note'){
      const flask=node(p,0,.272,0);flask.rotation.z=1.09;
      cyl(flask,0x366553,0,0,0,.138,.152,.421,12);
      cyl(flask,0x44796c,0,.25,0,.064,.14,.12);
      cyl(flask,0x215349,0,.39,0,.059,.063,.17);
      cyl(flask,brass,0,.448,0,.076,.073,.04);
      cyl(flask,wood,0,.51,0,.057,.048,.095);
      cyl(flask,0xead8a4,0,-.013,0,.151,.156,.186,12);
      cyl(flask,0x653c2d,0,.022,0,.156,.158,.018);
      ball(flask,0x932922,0,.02,.157,.058,.068,.018);
    }else if(o.type==='lamp'){
      cyl(p,timber,0,.98,0,.084,.144,2.1);
      cyl(p,brass,0,1.81,0,.36,.25,.16);
      cyl(p,0x423739,0,1.918,0,.256,.256,.081);
      for(const i of [-1,1])for(const j of [-1,1])cyl(p,timber,i*.207,2.144,j*.207,.028,.028,.622);
      cyl(p,brass,0,2.423,0,.319,.342,.071);
      cyl(p,timber,0,2.65,0,.054,.4,.418);
      barrier(o.x,o.z,.24);
    }else if(o.type==='table'){
      box(p,wood,0,.8,0,2,.19,.95);
      for(const i of [-1,1])box(p,timber,.71*i,.36,0,.18,.79,.78);
      box(p,0xffd692,.14,.923,0,.81,.062,.64);
    }else if(o.type==='herb'){
      for(let i=-2;i<=2;i++){
        const a=i*1.256;
        bar(p,0x36713b,[0,0,0],[Math.sin(a)*.26,.656+Math.cos(a)*.129,Math.cos(a)*.26],.046,.026);
        ball(p,i%2?0x28efff:0x84f4fd,Math.sin(a)*.26,.668+Math.cos(a)*.129,Math.cos(a)*.26,.101,.142,.101);
      }
    }else if(o.type==='ore'){
      const seams=copper(p,Number(o.id.slice(1)));barrier(o.x,o.z,.835,true);return seams;
    }else if(o.type==='dummy'){
      cyl(p,timber,0,.9,0,.082,.099,2.06,9);
      bar(p,wood,[-.76,1.35,0],[.76,1.35,0],.078);
      cyl(p,0xb08b48,0,1.24,0,.283,.239,.713,11);ball(p,0xd1ad6b,0,1.814,0,.23,.26,.24,1);
      for(const y of [.976,1.39,1.653])cyl(p,timber,0,y,0,.29,.29,.048,12);
      for(let j=0;j<21;j++)bar(p,0xc3a059,[Math.cos(j)*.24,.95,Math.sin(j)*.24],[Math.cos(j)*.346,.72+Math.sin(j*6)*.18,Math.sin(j)*.346],.046,.012);
      for(let j=0;j<3;j++)cyl(p,j%2?0xddbe80:0x9e3f2a,0,1.244,.284+j*.012,.181-j*.059,.181-j*.059,.031,16).rotation.x=Math.PI/2;
      barrier(o.x,o.z,.28,true);
    }else if(o.id==='den'){
      const stump=place(scene,o.x,o.z);
      for(const k of [-1,1]){
        bar(stump,timber,[0,.64,-.83],[k*.89,.72,-.55],.41,.2);
        bar(stump,timber,[k*.89,.72,-.55],[k*1.14,.017,.62],.204,.063);
        bar(stump,timber,[k*1.09,.21,.391],[k*1.61,.03,.43],.089,.033);
      }
      cyl(stump,0x463128,0,.54,-.84,.439,.637,1.38);
      cyl(stump,0x947755,0,1.25,-.84,.422,.422,.034);bake(stump);
      for(let i=0;i<3;i++){
        const x=i*.51-.51;ball(p,0xb59975,x,.357,i%2*.29,.337,.48,.32,1);
        cyl(p,hide,x,.74,i%2*.29,.15,.13,.087,8);cyl(p,0xc6ab83,x,.848,i%2*.29,.156,.085,.133,8);
      }
    }else if(o.type==='tracks'){
      for(let j=0;j<7;j++)ball(p,0x52352a,j*.31,.042,j%2*.23,.17,.041,.092,1);
    }else if(o.id==='south'){
      box(p,timber,0,.37,0,.86,.764,.633);
      for(let j=0;j<7;j++){
        box(p,wood,(j-3)*.131,.428,.344,.119,.692,.054);
        box(p,j%2?0xd9b776:0xffe6af,.061*j-.168,.859+j*.027,.138,.38,.023,.228).rotation.y=Math.cos(j)*.41;
      }
      for(const x of [-.31,.31]){
        box(p,iron,x,.414,.381,.043,.773,.044);
        box(p,iron,x,.832,0,.048,.051,.725);
      }
      cyl(p,0xb33e29,.142,1.052,.129,.072,.062,.032,10);
      box(p,timber,0,1.137,-.412,.913,.681,.083).rotation.x=-.268;
      box(p,brass,0,1.139,-.358,.162,.177,.045).rotation.z=.785;
    }else if(o.type==='book'){
      box(p,hide,0,.242,0,1,.483,.811);box(p,0xffd787,0,.567,0,.684,.141,.477);box(p,0x9a4226,0,.644,0,.71,.043,.481);
    }else if(o.type==='bell'){
      for(const i of [-1,1]){
        finish(cyl(p,0x676875,i*1.277,1.323,0,.24,.341,3.376,8),'slab');
        finish(box(p,0xce9047,i*1.277,2.966,0,.68,.225,.681),'metal');
        finish(box(p,0xfce6b8,i*1.277,2.132,.293,.311,.322,.082),'rosette').rotation.z=.785;
        barrier(o.x+i*1.277,o.z,.312);
      }
      finish(box(p,0x453731,0,3.113,0,3.762,.393,.546),'pine');
      bell(p,0,2.812,0,.996,true);
    }else if(o.type==='rune'){
      cyl(p,stone,0,.378,0,.53,.78,.826,7);cyl(p,brass,0,.79,0,.566,.586,.133);
      cyl(p,0x57f9eb,0,1.416,0,.006,.327,.817,5);cyl(p,0x4abcbc,0,.99,0,.322,.038,.313,5);
    }else if(o.type==='fire'){
      return hearth(p);
    }else{box(p,wood,0,.359,0,1.12,.722,.721);for(let i of [-1,1])box(p,brass,i*.377,.368,0,.127,.757,.773)}
    join(p);

}
export function buildScene(scene){
  newTownLights();
  resetBarriers();resetSeed();const mask=groundCover();terrain(scene,mask);
  wilds(scene);
  let group=node(scene);
  for(let b of buildings)house(group,b);
  anvils(group);
  tower(group,0,-39,true);tower(group,13,-21,false);tower(group,-13,-21,false);
  for(const [x,z] of [[-2.7,21],[3,12],[-3,2],[2,-7],[-2,-16],[-13,7],[22.33,4.323],[29,-2],[-25,8],[6,-24]])lantern(group,x,z,x>0?Math.PI:0);
  for(const [x,z] of [[-10.9,7.77],[-11.3,6.91],[11,8],[17,9],[18,10],[-20,4],[25,-3],[-16.44,15.2]])goods(group,x,z);
  for(let side of [-1,1]){
    for(let j=0;j<7;j++){
      const z=4+j*2,x=side*(j<4?2:3);
      if(j!==4&&j!==2){
        let ox=side*(j+1<4?2:3);
        for(let y of [.34,.77])bar(group,timber,[x,height(x,z)+y,z],[ox,height(ox,z+2)+y,z+2],.062);
      }
      cyl(group,wood,x,height(x,z)+.48,z,.09,.124,1.3,6);
    }
    for(let i=0;i<7;i++){
      const x=side*1.826,z=-15.92+i*1.64,y=height(x,z);
      cyl(group,timber,x,y+.438,z,.102,.136,1.187);
      cyl(group,brass,x,y+.98,z,.121,.133,.123);
      if(i<6)bar(group,wood,[x,y+.824,z],[x,height(x,z+1.64)+.824,z+1.64],.082);
    }
  }
  for(let j=0;j<25;j++){
    const z=-16+j*.41;
    box(group,j%2?wood:0xb96c39,0,height(0,z)-.104,z,3.94,.229,.393);
  }
  const boat=place(group,151,34.4,1.33);
  for(let j=-3;j<=3;j++){
    let w=1.65-j*j*.117;
    box(boat,timber,0,.19,j*.57,w,.33,.606);
    for(let i of [-1,1])box(boat,wood,i*w/2,.39,j*.57,.117,.638,.616);
  }
  const mill=place(group,-21,19,.65);
  cyl(mill,plaster,0,3,0,1.477,2.4,7,10);cyl(mill,tiles[2],0,7.77,0,.054,2.474,3.592,10);
  for(let y of [2,4,6])cyl(mill,timber,0,y,0,2.451-y*.119,2.486-y*.119,.232,10);
  const blades=node(scene,-19.67,height(-21,19)+5.565,20.738);blades.rotation.y=.65;
  for(let i=0;i<4;i++){const m=node(blades);m.rotation.z=i*Math.PI/2;box(m,timber,0,2.215,0,.17,4.539,.187);box(m,0xffdda0,.426,2.852,0,.71,3.152,.08)}
  ball(blades,brass,0,0,0,.383);join(blades);
  join(group);

  const traders=hostTraders(scene);
  const refreshForest=growForest(scene,mask),viewDepth=season.viewDepth;
  const {river,update:flow}=makeRiver(scene);
  const deposits={},pacts=[];let flame;
  const items={};
  for(let o of objects){
    const p=place(scene,o.x,o.z);items[o.id]=p;
    if(['winch','watchbell','tag'].includes(o.type))continue;
    if(o.type==='door')continue;
    const update=buildRelic(scene,p,o);
    if(o.type==='ore')deposits[o.id]=update;
    if(o.type==='grove'||o.type==='hull')pacts.push(update);
    if(o.type==='fire')flame=update;
  }
  const outer=node(scene),upgrade=node(scene);
  for(const [x,z,x2,z2] of [[-36,0,-36,3],[-36,9,-36,29],[-36,29,-5,31],[4,31,34,29],[34,29,36,4],[-34,-7,-13,-7],[13,-7,22,-7],[-34,-36,-13,-36],[14,-36,34,-36],[-34,-36,-34,-23],[34,-36,34,-23]]){
    const count=Math.ceil(Math.hypot(x2-x,z2-z)/.76);
    for(let i=0;i<=count;i++){
      const u=x+(x2-x)*i/count,v=z+(z2-z)*i/count;
      if(pathDistance(u,v)<2.06||objects.some(o=>Math.hypot(o.x-u,o.z-v)<1.9))continue;
      if(blocked(u,v,.47))continue;
      const a=place(outer,u,v,Math.atan2(z-z2,x2-x));
      cyl(a,timber,0,.49,0,.079,.119,1.67,7);
      for(const h of [.46,.91])box(a,wood,0,h,0,.835,.137,.112);
      barrier(u,v,.23,true);
      const b=place(upgrade,u,v,a.rotation.y);
      for(const side of [-1,1]){
        cyl(b,side>0?timber:wood,side*.174,.83,0,.197,.223,2.171,7);
        cyl(b,0xb67a4b,side*.174,2.103,0,.006,.2,.386,7);
      }
    }
  }
  join(outer);join(upgrade);
  const wool=node(scene),ewe=snowdrop(scene);
  for(let n=0;n<11;n++){
    const u=7+n*1.28+.57*Math.sin(n*2.17),v=35.6+n*1.17+.54*Math.cos(n*1.45);
    const size=.12+.036*Math.cos(n*2.4);
    for(let i=0;i<3;i++){
      const x=u+i*.11,z=v+.08*Math.sin(i+n);
      ball(wool,i===2?0xb9ac94:0xefe9c9,x,height(x,z)+.036,z,size*(1-i*.15),size*.55,size*.85,1);
    }
  }
  bake(wool);
  const updateWorks=works(scene),port=harbor(scene,items),lighting=duskLights(scene);
  return {blades,items,river,viewDepth,update(s,t,n){
    refreshForest();lighting(t,n);ewe(s,t);upgrade.visible=!!s.flags.stockade;wool.visible=!!s.flags.fleece&&!s.flags.rescuedSheep;
    traders(s);for(const repaint of pacts)repaint(s);
    updateWorks(s,t,n);flame(t);flow(s,t,n);port(s,t,n);
    for(const id in deposits)deposits[id].visible=!(id in s.taken);
  }};
}
