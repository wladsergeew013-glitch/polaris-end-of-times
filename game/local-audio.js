// All material is installed alongside the game. The cache holds decoded clips,
// not fetch responses, and keeps overlapping requests for the same take together.
import {narrator} from './voices.js';
const safeKey=/^(ru\/)?[A-Za-z0-9_-]+$/;
const limit=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));

export const initialVolume={master:86,score:57,place:70,action:79,speech:100};
export const volumeName={master:'Общая громкость',score:'Музыка',place:'Окружение',action:'Действия',speech:'Голоса'};
export function levels(raw){
  const v={...initialVolume};
  for(const key of Object.keys(v))if(Number.isFinite(raw?.[key]))v[key]=Math.round(limit(raw[key],0,100));
  return v;
}
const fileFor=key=>{
  if(!safeKey.test(key))throw new Error('Неизвестная запись');
  return 'audio/'+key+'.mp3';
};
export async function decode(ctx,key){
  const res=await fetch(fileFor(key),{credentials:'omit'});
  if(!res.ok)throw new Error('Нет записи '+key+' ('+res.status+')');
  const bytes=await res.arrayBuffer();
  const pcm=await ctx.decodeAudioData(bytes);
  if(!pcm.length)throw new Error('Пустая запись '+key);
  return pcm;
}
export function audioBank(decodeTrack,byteLimit=146*1024*1024){
  const decoded=new Map(),pending=new Map();
  let total=0;
  function load(key){
    const hit=decoded.get(key);
    if(hit){
      decoded.delete(key);
      decoded.set(key,hit);
      return Promise.resolve(hit.buffer);
    }
    if(!pending.has(key)){
      const promise=decodeTrack(key).then(buffer=>{
        const bytes=4*buffer.length*buffer.numberOfChannels;
        while(decoded.size&&total+bytes>byteLimit){
          const oldest=decoded.keys().next().value;
          total-=decoded.get(oldest).bytes;
          decoded.delete(oldest);
        }
        if(bytes<=byteLimit){
          decoded.set(key,{bytes,buffer});
          total+=bytes;
        }
        return buffer;
      }).finally(()=>pending.delete(key));
      pending.set(key,promise);
    }
    return pending.get(key);
  }
  return {load,get total(){return total},get items(){return [...decoded.keys()]},get busy(){return pending.size}};
}
// The game faces -Z at yaw zero. Preserve front and centre for close voices,
// unlike an equal-distance sound at the far side of the player's shoulder.
export function positionOf(s,p,radius=16){
  if(!p||!s)return [1,0];
  const dx=p.x-s.x,dz=p.z-s.z;
  const r=Math.hypot(dx,dz),pan=(dx*Math.cos(s.yaw)+dz*Math.sin(s.yaw))/Math.max(r,2.1);
  const x=limit((r-1.42)/Math.max(.5,radius-1.42));
  return [(1-x)*(1-.32*x),limit(.89*pan,-1,1)];
}
export function gainBus(ctx,out,amount=1){
  const g=ctx.createGain();
  g.gain.value=amount;
  g.connect(out);
  return g;
}
export function playback(ctx,options,pose=()=>[1,0],report=console.warn){
  const bank=audioBank(key=>decode(ctx,key));
  const failures=new Set();
  function warn(err){
    const msg=err?.message||String(err);
    if(!failures.has(msg)){failures.add(msg);report(err)}
  }
  const ceiling=ctx.createDynamicsCompressor();
  ceiling.threshold.value=-5.4;ceiling.knee.value=6;
  ceiling.ratio.value=8;ceiling.attack.value=.003;ceiling.release.value=.24;
  ceiling.connect(ctx.destination);
  const master=gainBus(ctx,ceiling,0);
  const channels={master};
  for(const key of ['score','place','action','speech'])channels[key]=gainBus(ctx,master);
  const score=gainBus(ctx,channels.score),place=gainBus(ctx,channels.place),action=gainBus(ctx,channels.action);
  let speaking=true;
  const duck=(on,priority=0)=>{
    const t=ctx.currentTime;
    score.gain.setTargetAtTime(on?(priority>0?.36:.57):1,t,on?.092:.71);
    place.gain.setTargetAtTime(on?.69:1,t,on?.104:.53);
    action.gain.setTargetAtTime(on&&priority>1?.62:1,t,on?.09:.52);
  };
  const reader=narrator(ctx,channels.speech,bank.load,pose,duck,warn);
  function apply(settings){
    const v=levels(settings?.levels);
    if(settings?.muted)v.master=0;
    if(settings?.voices===false)v.speech=0;
    speaking=!!(v.speech&&v.master);
    if(!speaking&&reader.current)reader.hush();
    for(const [key,output] of Object.entries(channels)){
      const amplitude=Math.pow(v[key]/100,1.42);
      output.gain.setTargetAtTime(amplitude,ctx.currentTime,.034);
    }
  }
  function speak(actor,line,point,priority){
    if(!speaking)return false;
    return reader.speak(actor,line,point,priority);
  }
  apply(options);
  return {ctx,bank,reader,speak,apply,master,place,score,action,warn};
}

// Keep the same cue through the map, a short dodge, or a pause. A new area
// must last for a moment before it can replace the current arrangement.
export function scorePlayer(mix){
  const {ctx,bank,score,warn}=mix;
  const volume={solstice:1.04,hearth:.58,fords:.247,hollow:.281};
  let current,wanted='',since=0,request=0,loading='',retry=0,until=0;
  const rest=new Map();
  function switchTo(key){
    const serial=++request;
    loading=key;
    bank.load(key).then(pcm=>{
      if(serial!==request||key!==wanted)return;
      loading='';
      const t=ctx.currentTime,fade=key==='fords'?.85:2.55;
      if(current){
        const {track,gain,source,began}=current;
        rest.set(track,(t-began)%source.buffer.duration);
        gain.gain.cancelAndHoldAtTime(t);
        gain.gain.linearRampToValueAtTime(0,t+fade);
        source.stop(t+fade+.02);
      }
      const source=ctx.createBufferSource(),gain=gainBus(ctx,score,0),offset=rest.get(key)||0;
      source.buffer=pcm;source.loop=true;
      source.connect(gain);source.onended=()=>{source.disconnect();gain.disconnect()};
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(volume[key],t+(current?fade:.7));
      source.start(t,offset);
      current={track:key,gain,source,began:t-offset};
    }).catch(err=>{if(serial===request){loading='';retry=ctx.currentTime+15}warn(err)});
  }
  function update(s,editor,panel){
    const t=ctx.currentTime;
    if(!editor&&!panel&&!s.dream&&s.foes.some(e=>e.hp>0&&e.wind>0&&Math.hypot(s.x-e.x,s.z-e.z)<13))until=t+6.6;
    if(editor)until=0;
    const dark=s.dream||s.clock%24<5||s.clock%24>=21||s.mind>58;
    const key=editor?'solstice':!s.dream&&(t<until||s.ferry.phase==='defence')?'fords':dark?'hollow':'hearth';
    if(key!==wanted){wanted=key;since=t;request++;loading='';retry=0}
    if(key===current?.track||loading||t<retry)return;
    if(!current||key==='fords'||t-since>.93)switchTo(key);
  }
  return {update,get playing(){return current?.track||''}};
}
