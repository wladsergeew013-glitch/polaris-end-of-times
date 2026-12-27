// The figure in a menu has its own bones. A clone of just a skinned head
// still points to the bones in the valley, which leaves hair floating
// over an empty portrait when the resident is several metres away.
import {T,dispose} from './art.js';
import {resident} from './casting.js';
import {person} from './figures.js';
import {people} from './world.js';
import {painting} from './land.js';
const still={mode:'blade',sheathed:true,lock:-1,ready:0,flags:{}};

export function portraitRoom(screen){
  const stage=new T.Scene(),lens=new T.PerspectiveCamera(26,1,.01,20);
  // Share the valley's context, compiled materials and loaded textures.
  // Read only the small portrait, never the whole game framebuffer.
  const surfaces=new Map(),clear=new T.Color();
  function buffer(c){
    const size=c.width+'x'+c.height;
    if(!surfaces.has(size)){
      const sample=new T.WebGLRenderTarget(c.width,c.height,{samples:screen.capabilities.isWebGL2?4:0});
      sample.texture.colorSpace=T.SRGBColorSpace;
      const data=new ImageData(c.width,c.height);
      const raw=new Uint8Array(data.data.length);
      surfaces.set(size,{sample,data,raw});
    }
    return surfaces.get(size);
  }
  const sun=new T.DirectionalLight(0xffe6c6,2.1),rim=new T.DirectionalLight(0x9fe5ff,3.24);
  sun.position.set(-2,3,3);rim.position.set(1,1,-1.7);
  stage.add(sun,rim,new T.HemisphereLight(0xf5ebda,0xcdb19f,1.56));
  const cache=new Map();
  let active,queue=[],request=0,visitor,turn=0;
  function actorFor(id,s){
    if(id==='player'){
      return person(stage,{...s.hero,armed:true,armor:s.flags.armor,sword:s.flags.sword});
    }
    return resident(stage,id,people[id]);
  }
  function portrait(item,t,mouth){
    const {actor:a,canvas:c,full,id,hero,live}=item;
    const cc=c.getContext('2d');
    a.root.rotation.y=full?-.268+turn:live?-.249:.22;
    a.animate(t,0,0,hero?{...still,flags:item.flags}:still);
    if(!live)a.blink?.(.377,0);
    if(live){
      a.head.rotation.y+=.166;
      if(mouth)a.speak(...mouth);
      else a.speak();
    }
    const stature=a.body.scale.y;
    const scale=stature*a.head.scale.y;
    const y=full?.963*stature:stature*a.head.position.y-(live?.079:.037)*scale;
    const z=full?4.56*stature:(live?1.24:.955)*scale;
    lens.position.set(0,y+.034,z);lens.lookAt(0,y,0);
    lens.aspect=c.width/c.height;lens.updateProjectionMatrix();
    const {sample,data,raw}=buffer(c);
    const prev=screen.getRenderTarget(),alpha=screen.getClearAlpha(),stride=c.width*4;
    screen.getClearColor(clear);
    screen.setClearColor(0,0);
    screen.setRenderTarget(sample);
    try{
      screen.render(stage,lens);
      screen.readRenderTargetPixels(sample,0,0,c.width,c.height,raw);
    }finally{
      screen.setRenderTarget(prev);screen.setClearColor(clear,alpha);
    }
    for(let i=0;i<c.height;i++){
      const row=(c.height-i-1)*stride;
      data.data.set(raw.subarray(row,row+stride),i*stride);
    }
    cc.putImageData(data,0,0);
    if(id!=='player'&&!live&&!painting())cache.set(item.key,c);
  }
  function warm(){
    // Kick off compilation before the first conversation. Only the common
    // resident materials are needed. Do not retain a second full party.
    const a=resident(null,'rada',people.rada);
    const before=screen.getRenderTarget();
    screen.setRenderTarget(buffer({width:144,height:144}).sample);
    try{screen.compile(a.root,lens,stage)}
    finally{screen.setRenderTarget(before);dispose(a.root)}
  }
  function drop(){
    if(active)dispose(active.actor.root);
    if(visitor)dispose(visitor.actor.root);
    active=visitor=null;
    queue=[];
    if(request)cancelAnimationFrame(request);
    request=0;
  }
  function drawNext(){
    request=0;
    for(let i=0;queue.length&&i<2;i++){
      const target=queue[0];
      if(!target.canvas.isConnected){queue.shift();continue}
      visitor??={...target,actor:actorFor(target.id,target)};
      if(active)active.actor.root.visible=false;
      portrait(visitor,.38);
      if(active)active.actor.root.visible=true;
      if(painting()){
        // Some faces are outside the initial camera range. First use of
        // their portrait loads the atlas, so defer caching this frame.
        visitor.actor.root.visible=false;
        break;
      }
      dispose(visitor.actor.root);visitor=null;
      queue.shift();
    }
    if(queue.length){
      request=requestAnimationFrame(()=>{
        if(visitor)visitor.actor.root.visible=true;
        drawNext();
      });
    }
  }
  function describe(s){
    const prev=active?.id;
    drop();
    const seen=new Set();
    for(const canvas of document.querySelectorAll('canvas[data-actor]')){
      const id=canvas.dataset.actor,hero=id==='player',live=canvas.hasAttribute('data-live');
      if(!hero&&!people[id])continue;
      const key=id+':'+canvas.width+'x'+canvas.height;
      if(!live&&cache.has(key)){
        canvas.getContext('2d').drawImage(cache.get(key),0,0);continue;
      }
      const item={id,canvas,key,hero,full:hero&&!canvas.hasAttribute('data-bust'),live:live||hero,flags:s.flags};
      if(item.live&&!active){
        if(prev!==id)turn=0;
        active={...item,actor:actorFor(id,s)};
        portrait(active,.488);
        if(item.full){
          let last;
          canvas.addEventListener('pointerdown',e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)});
          canvas.addEventListener('pointermove',e=>{
            if(!canvas.hasPointerCapture(e.pointerId))return;
            turn+=(e.clientX-last)*.014;last=e.clientX;
          });
          canvas.addEventListener('dblclick',()=>turn=0);
        }
      }else if(!hero&&!seen.has(key)){seen.add(key);queue.push(item)}
    }
    if(queue.length)drawNext();
  }
  function update(sec,voices){
    if(!active)return;
    if(!active.canvas.isConnected){drop();return}
    if(active.t!=null&&sec-active.t<1/36)return;
    active.t=sec;
    portrait(active,sec,voices?.(active.id));
  }
  return {describe,update,drop,warm};
}
