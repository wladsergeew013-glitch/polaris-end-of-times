import {cycles} from './duel.js';

let key='',clock=0,held=false,zoom=0;
export function selectPreview(name){
  key=key===name?'':name;clock=0;held=false;
}
export function magnify(wheel){zoom=Math.max(0,Math.min(1,zoom-wheel*.0008))}
export function scrub(value){held=true;clock=Number(value)/1000}
export function previewFrame(dt){
  const progress=document.getElementById('pose-time');
  const controls=document.getElementById('poses');
  if(progress){
    progress.hidden=!key;
    for(const b of controls.querySelectorAll('button')){
      b.setAttribute('aria-pressed',String(b.dataset.do==='pose-'+key));
    }
  }
  if(!held)clock=(clock+dt/(key==='bow'?2.8:2.08))%1;
  if(progress)progress.value=String(Math.round(clock*1000));
  const result={zoom,ready:0,lock:-1,mode:'blade',flags:{}};
  if(!key)return result;
  const phase=Math.min(1,clock*1.16);
  if(key==='guard'){result.guardBlend=held?phase:Math.min(1,clock*5,(1-clock)*6);return result}
  if(key==='bow'){result.mode='bow';result.flags.bow=true;result.charge=held?phase:Math.min(1,clock*1.8,(1-clock)*5);return result}
  result.strike={...cycles[key],t:cycles[key].duration*phase,side:key,from:1};
  return result;
}
