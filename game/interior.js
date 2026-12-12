import {T,node,bar,cyl,box,ball,bake,dispose,tau,tint} from './art.js';
import {features} from './homes.js';
import {copper} from './village.js';

function chamber(r){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.04,45);
  const c=r.cave,stone=0x5d6069,wood=[0x8c542d,0x93603c,0x71503c,0x905738][r.index%4],beam=0x47302a;
  const dark=c||r.cellar,floor=node(scene),walls=[],ore=[];
  scene.background=new T.Color(dark?0x100f19:0x251e1c);
  scene.fog=new T.FogExp2(dark?0x171122:0x291e15,dark?.081:.046);
  const fire=new T.PointLight(0xffad59,8,11),light=new T.DirectionalLight(0xffedcd,.8);
  light.position.set(-1,4,2);fire.position.set(c?0:-.97,1.58,-2.16);
  scene.add(light,new T.HemisphereLight(dark?0xc0d9fc:0xfff0d7,0xa4786d,dark?.74:1.13),fire);
  const w=c?4.95:3.72,d=c?5.56:3.28;
  box(floor,beam,0,-.17,0,2*w,.26,2*d);
  for(let i=0;i<21;i++){
    box(floor,tint(dark?stone:wood,.68+Math.sin(i*9.18)*.14),0,-.064,d*(i/10-1),2*w,.112,d*.098);
  }
  for(let i=0;i<4;i++){
    const wall=node(scene),length=i%2?d:w;
    walls.push(wall);wall.rotation.y=i*Math.PI/2;
    const z=-(i%2?w:d);
    for(let j=0;j<13;j++){
      if(c){
        for(let l=0;l<3;l++)ball(wall,tint(stone,.62+.24*Math.cos(i*j+l*1.1)),(j/6-1)*length,l*1.52,z,.96,1.56,1.02+.27*Math.sin(i+j*8),1);
      }else bar(wall,tint(dark?stone:wood,.75+.15*Math.sin(j*8+i)),[-length,.13+j*.29,z],[length,.13+j*.29,z],.181,.181,8);
    }
    for(const k of [-1,1])box(wall,beam,k*length*.884,1.72,z+.21,.21,3.54,.21);
    box(wall,beam,0,3.42,z+.26,2*length,.24,.31);
    if(i===2){
      box(wall,beam,0,1.17,z+(c?1:.21),1.98,2.52,.38);
      for(let j=-3;j<=3;j++)box(wall,wood,j*.214,1.14,z+(c?1.27:.44),.211,2.25,.13);
      ball(wall,0xedc478,-.51,1.11,z+(c?1.41:.54),.086);
    }else if(!dark&&i){
      box(wall,beam,0,1.74,z+.26,1.58,1.65,.17);
      for(let k of [-1,1])for(let n of [-1,1])box(wall,0x9cdbec,k*.34,1.75+n*.36,z+.36,.55,.63,.039);
    }
    bake(wall);
  }
  if(!c){
    const rug=[0x74332b,0x956545,0x364d69,0x28504a,0x813a42][r.index%5];
    box(floor,rug,0,.009,.43,2.45,.027,3.83);
    for(const k of [-1,1]){
      box(floor,0xc09865,k*1.104,.026,.43,.048,.01,3.69);
      box(floor,0xd1a270,0,.026,.43+k*1.76,2.21,.01,.05);
      for(let i=0;i<10;i++)box(floor,0xae7858,k*.94,.028,i*.32-1.04,.132,.011,.132).rotation.y=.785;
    }
    box(floor,wood,-.59,.841,-2.09,2.07,.15,1);
    for(const k of [-1,1])for(const j of [-1,1])box(floor,beam,-.59+k*.79,.42,-2.09+j*.29,.14,.83,.14);
    box(floor,0xffe6ae,-.37,.94,-1.96,.61,.039,.41).rotation.y=.23;
    cyl(floor,0xecc988,-1.04,1.09,-2.22,.058,.068,.37);
    ball(floor,0xffc15e,-1.04,1.36,-2.22,.053,.124,.058);
    for(let j=0;j<4;j++){
      box(floor,beam,-2.98,.54+j*.58,-.34,.66,.095,2.43);
      for(let k=0;k<6;k++){
        const hue=[0x82826c,0xae7754,0x417068,0x734838][(r.index+k+j)%4];
        if((k+j+r.index)%3===0)box(floor,hue,-2.94,.76+j*.58,k*.37-1.27,.41,.388,.268).rotation.x=.12;
        else cyl(floor,hue,-2.94,.732+j*.58,k*.37-1.27,.093,.162,.291,9);
      }
    }
    if(dark||[0,1,3,7].includes(r.index)){
      for(let i=0;i<3;i++){
        cyl(floor,wood,2.58,.58,-2.39+i*.68,.349,.385,1.16);
        for(let j of [.22,.92])cyl(floor,0x373136,2.58,j,-2.39+i*.68,.39,.39,.081);
      }
    }else{
      box(floor,wood,2.47,.36,-1.87,1.34,.54,2.46);
      box(floor,rug,2.47,.706,-1.61,1.31,.172,1.89);
      ball(floor,0xd9c699,2.48,.78,-2.66,.58,.174,.32,1);
    }
  }else{
    for(const z of [-3.35,0,3.35]){
      for(const k of [-1,1])bar(floor,beam,[k*3.47,0,z],[k*3.15,3.82,z],.211);
      box(floor,wood,0,3.71,z,7.44,.401,.42);
    }
    for(const k of [-1,1])box(floor,0x6c5a51,k*.67,.03,-.35,.105,.1,8.74);
    for(let i=-6;i<=6;i++)box(floor,beam,0,.026,i*.65,1.83,.078,.164);
  }
  for(const o of features(r)){
    if(o.id==='cellar'){
      for(let i=-3;i<=3;i++)box(floor,beam,o.x+i*.164,.044,o.z,.151,.093,1.37);
      for(const k of [-1,1])box(floor,0x896a45,o.x,.12,o.z+k*.43,1.25,.083,.15);
      ball(floor,0xe8c25d,o.x,.172,o.z,.092);
    }
    if(o.type){
      const rock=node(scene,o.x,0,o.z);
      if(o.type==='ore')ore.push([o.id,copper(rock,3)]);
      else{ball(rock,0x808594,0,.25,0,.86,.74,.91,1);ore.push([o.id,rock])}
    }
  }
  bake(floor);
  return {scene,draw(renderer,s,player,run){
    const {x,z}=s.room,first=s.zoom<1.6;
    for(const [id,p] of ore)p.visible=!(id in s.taken);
    fire.intensity=(c?14:7.8)+Math.sin(s.seconds*9)*.58;
    if(c)fire.position.set(x+1.17,2.18,z-.24);
    scene.add(player.root);player.root.visible=!first;player.root.position.set(x,0,z);
    player.root.rotation.set(0,Math.PI-s.yaw,0);
    player.animate(s.seconds,run,0,{...s,sheathed:true});
    const boom=first?.08:Math.min(s.zoom,3.24),pitch=first?s.pitch:Math.max(.18,s.pitch);
    const y=first?1.75:1.17;
    camera.position.set(x-Math.sin(s.yaw)*Math.cos(pitch)*boom,y+Math.sin(pitch)*boom,z+Math.cos(s.yaw)*Math.cos(pitch)*boom);
    camera.lookAt(x,y,z);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    walls[0].visible=camera.position.z>-d+.38;walls[2].visible=camera.position.z<d-.38;
    walls[1].visible=camera.position.x>-w+.38;walls[3].visible=camera.position.x<w-.38;
    renderer.render(scene,camera);
  }};
}
export function inside(){
  let current,room;
  return (renderer,s,player,run)=>{
    const r=s.room,key=[r.index,r.cave,r.cellar].join('.');
    if(key!==current){if(room)dispose(room.scene);current=key;room=chamber(r)}
    room.draw(renderer,s,player,run);
  };
}
