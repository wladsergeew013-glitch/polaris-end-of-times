// One type plate for every road in the valley. The timber really points at
// the destination. Text along the board remains legible from either side.
import {T} from './art.js';
import {sites,signpost} from './world.js';
export const names=['Заводь','Порт','Медный кряж','Древо имён','Три Весла','Архив','Застава','Колодец','Венец','Исток','Лесопилка','Тракт','Звонница','Переправа','Курганы','Штрек'];
let plate,texture,data;
function paint(){
  if(plate)return plate;
  const sheet=document.createElement('canvas'),w=1024,h=168;
  sheet.width=w*2;sheet.height=h*8;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='#180f0c';ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 112px Georgia, serif';ctx.letterSpacing='5px';
  for(let n=0;n<names.length;n++){
    const x=(n%2+.5)*w,y=(Math.floor(n/2)+.5)*h;
    ctx.fillStyle='#ffefd4';
    const title=names[n].toLocaleUpperCase('ru-RU');
    const tw=Math.min(812,ctx.measureText(title).width);
    ctx.fillText(title,x,y+7,812);
    ctx.fillStyle='#cca175';
    for(let i of [-1,1]){
      ctx.save();ctx.translate(x+(tw*.5+49)*i,y);ctx.rotate(.7854);
      ctx.fillRect(-14,-14,28,28);ctx.restore();
    }
  }
  return plate=sheet;
}
export function writing(){
  if(texture)return texture;
  texture=new T.CanvasTexture(paint());texture.anisotropy=8;
  return texture;
}
export const writingProof=()=>data??=paint().toDataURL('image/png');
const routes={
  home:['mill','south','ledger','belfry'],passage:['south','mill','ford'],south:['passage','home','mirror'],
  mill:['home','forge','passage'],forge:['passage','mine','oak'],oak:['forge','archive','belfry'],archive:['oak','bell','belfry'],
  bell:['archive','crown','belfry'],crown:['bell','clan'],clan:['crown','ledger','belfry'],ledger:['clan','home','mirror'],mirror:['south','ledger']
};
const extra={belfry:[12,0,-39],ford:[13,-136,-11],grave:[14,111,-128],mine:[15,-118,44]};
export function waypoints(key){
  const origin=signpost(key);
  return (routes[key]||routes.home).map(to=>{
    const [label,x,z]=extra[to]||[sites.indexOf(to),signpost(to).x,signpost(to).z];
    const heading=Math.atan2(origin.z-z,x-origin.x);
    return {heading,label};
  });
}
