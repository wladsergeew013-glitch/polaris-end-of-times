// An actor owns one seekable recording. A single reply can combine a memory,
// a choice-dependent response and a second line about the current objective.
import {readings} from './readings.js';
const tidy=line=>line.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const banks=new Map(Object.entries(readings).map(([id,rows])=>[id,rows.map(([time,ms,words])=>({
  key:tidy(words),start:time/1000,duration:ms/1000,words
}))]));
export function dialogueParts(id,text){
  const bank=banks.get(id);
  if(!bank||!text)return [];
  const line=' '+tidy(text)+' ',parts=[];
  for(const entry of bank){
    const at=line.indexOf(' '+entry.key+' ');
    if(at>=0)parts.push({...entry,at});
  }
  parts.sort((a,b)=>a.at-b.at||b.key.length-a.key.length);
  let stop=-1;
  return parts.filter(p=>{
    if(p.at<stop)return false;
    stop=p.at+p.key.length;return true;
  });
}
export function lineSeconds(id,text){
  const items=dialogueParts(id,text);
  return items.reduce((t,p)=>t+p.duration,Math.max(0,items.length-1)*.201);
}
const clamp=v=>Math.max(0,Math.min(1,v));
const speechRate=48;
// Low/mid ratio determines rounding, brightness draws the lip corners apart.
// The jaw uses energy above the room floor. Compute once on the decoded PCM
// for this line. Never read the master mix (music must not move mouths).
export function syllables(pcm,hz,start,duration){
  const n=Math.ceil(duration*speechRate)+1;
  const curve=new Float32Array(3*n);
  let l=0,m=0,h=0;
  const pole=f=>1-Math.exp(-2*Math.PI*f/hz);
  const a=pole(305),b=pole(985),c=pole(2860);
  let lo=0,vow=0,mid=0,air=0;
  for(let i=0;i<n;i++){
    const u=Math.round(hz*(start+i/speechRate)),v=Math.min(pcm.length,Math.round(hz*(start+(i+1)/speechRate)));
    let q0=0,q1=0,q2=0,q3=0;
    for(let j=u;j<v;j++){
      const x=pcm[j];
      l+=a*(x-l);m+=b*(x-m);h+=c*(x-h);
      q0+=l*l;q1+=(m-l)**2;q2+=(h-m)**2;q3+=(x-h)**2;
    }
    const k=1/Math.max(1,v-u);
    lo+=.68*(q0*k-lo);vow+=.69*(q1*k-vow);mid+=.7*(q2*k-mid);air+=.73*(q3*k-air);
    const energy=lo+vow+mid+air;
    const loud=clamp((Math.log10(energy+1e-10)+5.53)/3.48);
    const colour=1/(energy+.00002),fricative=clamp(air*colour*1.14);
    const open=(1-fricative*.84)*loud*loud*(.61+clamp(vow*colour*2.7)*.49);
    curve[3*i]=clamp(open);
    curve[3*i+1]=loud*clamp((lo*colour-.22)*1.69);
    curve[3*i+2]=loud*clamp((mid+air*.52)*colour*1.95);
  }
  for(let i=0;i<n-1;i++)for(let j=0;j<3;j++){
    const e=3*i+j;
    curve[e]=.21*curve[Math.max(0,i-1)*3+j]+.53*curve[e]+.26*curve[e+3];
  }
  return curve;
}
export function articulationAt(data,elapsed){
  const f=Math.max(0,elapsed*speechRate),i=Math.floor(f),p=3*i;
  if(p+5>=data.length)return [0,0,0];
  const mix=j=>data[p+j]+(f-i)*(data[p+j+3]-data[p+j]);
  return [mix(0),mix(1),mix(2)];
}
export const heroCue={
  grass:'Странно. Вся трава примята в одну сторону.',
  footsteps:'Здесь кто-то был. Совсем недавно.',
  song:'Откуда я знаю эту песню?',
  whistles:'Два коротких свистка. Руан, ты здесь?',
  tired:'Надо перевести дух.'
};
// Pass an audio clock to every projection of the same face, including the
// portrait in the dialogue screen while the simulation is paused.
export function narrator(ctx,destination,load,spatial,duck,onError){
  let generation=0,active,latest=0;
  const curves=new WeakMap();
  function hush(){
    generation++;
    const now=ctx.currentTime;
    if(active){
      const {gain,sources}=active;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.008);
      for(const src of sources)src.stop(now+.055);
      active=undefined;
      duck(false);
    }
    latest=now;
  }
  function speak(actor,line,point,priority=2){
    const pieces=dialogueParts(actor,line);
    if(active&&priority<2&&active.priority>=priority&&ctx.currentTime<latest)return false;
    if(!pieces.length){
      if(priority>=2)hush();
      return false;
    }
    hush();
    const id=generation;
    latest=ctx.currentTime+.75;
    active={actor,point,priority,pending:true,sources:[],gain:ctx.createGain(),timeline:[]};
    load('ru/'+actor).then(buffer=>{
      if(id!==generation||!active)return;
      const {gain,sources,timeline}=active,pan=ctx.createStereoPanner();
      const onset=ctx.currentTime+.027;
      gain.connect(pan).connect(destination);
      active.pan=pan;active.onset=onset;
      const [weight,balance]=point?spatial(point):[1,0];
      gain.gain.value=weight;pan.pan.value=balance;
      let t=onset;
      let shapes=curves.get(buffer);
      if(!shapes)curves.set(buffer,shapes=new Map());
      for(const {start,duration} of pieces){
        if(!shapes.has(start)){
          shapes.set(start,syllables(buffer.getChannelData(0),buffer.sampleRate,start,duration));
        }
        const src=ctx.createBufferSource();
        src.buffer=buffer;src.connect(gain);sources.push(src);
        timeline.push({at:t,until:t+duration,shape:shapes.get(start)});
        src.start(t,start,duration);
        t+=duration+.201;
      }
      active.pending=false;
      latest=t-.201;
      duck(true,priority);
      sources.at(-1).onended=()=>{
        gain.disconnect();pan.disconnect();
        if(id===generation){active=null;duck(false)}
      };
    }).catch(err=>{
      if(id===generation)hush();
      onError(err);
    });
    return true;
  }
  function update(){
    if(!active?.point||!active.pan)return;
    const [weight,balance]=spatial(active.point),t=ctx.currentTime;
    active.gain.gain.setTargetAtTime(weight,t,.073);
    active.pan.pan.setTargetAtTime(balance,t,.068);
  }
  function mouth(id){
    if(!active||active.pending||active.actor!==id)return;
    const t=ctx.currentTime+.031-Math.min(.065,ctx.outputLatency||0);
    for(const cue of active.timeline){
      if(t>=cue.at&&t<cue.until)return articulationAt(cue.shape,t-cue.at);
    }
  }
  function speaking(id){
    if(!active||active.pending||active.actor!==id)return 0;
    return clamp((ctx.currentTime-active.onset)*4.5)*clamp((latest-ctx.currentTime)*4.5);
  }
  return {speak,hush,update,mouth,speaking,get current(){return active?.actor||''},get end(){return latest}};
}
