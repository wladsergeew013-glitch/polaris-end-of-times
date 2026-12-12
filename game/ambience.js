import {riverZ,bridges,dist} from './world.js';
import {dock} from './pier.js';
import {night} from './cycle.js';
import {beat,isWorking} from './routines.js';

// Two continuous beds share a noise buffer. Short sounds depend on where
// the listener is, the hour and actual distance walked, even at low FPS.
export function soundscape(ctx,noise,ping){
  const wind=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=wind.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  function bed(freq,q,speed){
    const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),amp=ctx.createGain();
    src.buffer=wind;src.loop=true;src.playbackRate.value=speed;
    bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q;
    amp.gain.value=0;src.connect(bp).connect(amp).connect(ctx.destination);src.start();
    return amp.gain;
  }
  const air=bed(282,.92,.72),river=bed(1530,.49,1.05);
  let sampleAt=0,lull=false,step=0,lastFoot=-1,call=0,smith=0;
  function trill(t,hz,end,vol,duration){
    const src=ctx.createOscillator(),gain=ctx.createGain();
    src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(vol,t+duration*.3);
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration);src.connect(gain).connect(ctx.destination);
    src.start(t);src.stop(t+duration+.01);
  }
  return (s,walked,off)=>{
    const t=ctx.currentTime,quiet=!!off;
    if(t>=sampleAt||lull!==quiet){
      const water=s.dream?0:Math.max(0,1-Math.abs(s.z-riverZ(s.x))/18);
      air.setTargetAtTime(quiet?0:(s.dream?.13:.041)+.014*Math.cos(t*1.35),t,.18);
      river.setTargetAtTime(quiet?0:water*(.068+Math.sin(t*2.7)*.011),t,.15);
      sampleAt=t+.15;lull=quiet;
    }
    if(quiet)return;
    const wood=!s.dream&&(dock(s.x,s.z)||bridges.some(x=>Math.abs(x-s.x)<2.3&&Math.abs(s.z+11)<5));
    if(s.motion||walked<=0)step=0;
    else if((step+=walked)>(s.swim?1.84:1.55)&&t-lastFoot>.315){
      step=0;lastFoot=t;
      const pitch=.88+.24*Math.random();
      if(s.swim)noise(1600*pitch,380,.45,.11);
      else if(wood){noise(310*pitch,121,.131,.083);ping(101*pitch,.11,'sine',.015)}
      else {noise(287*pitch,91,.115,.045);noise(s.dream?1500:820*pitch,423,.12,.016)}
    }
    if(s.dream)return;
    const forge=s.residents.bren;
    const hit=beat('bren',s.seconds),strike=hit>smith;
    smith=hit;
    if(strike&&forge&&isWorking('bren',forge)&&!s.party.bren&&dist(s,forge)<16){
      const v=.058*(1-dist(s,forge)/16);
      ping(1824,.53,'sine',v);ping(823,.38,'triangle',v*.8);noise(4012,872,.19,v*2);
    }
    if(t>call){
      call=t+3+Math.random()*7;
      if(s.ferry.deadline||s.mind>52)return;
      if(night(s.clock)){
        for(let i=0;i<5;i++)trill(t+.135*i,3810,4020,.0036,.11);
      }else{
        const f=1230+Math.random()*840;
        trill(t,f,f*1.52,.012,.27);trill(t+.26,f*1.42,f*.88,.009,.29);
        if(Math.random()>.5)trill(t+.62,f*1.36,f*1.22,.007,.18);
      }
    }
  };
}
