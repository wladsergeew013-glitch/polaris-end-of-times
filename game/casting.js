import {person} from './figures.js';
import {beast} from './art.js';
import {spinner} from './traces.js';
import {animal} from './fauna.js';

export function resident(scene,id,p){
const kind=p.race||(['elen','alva'].includes(id)?'elf':['bren','veya'].includes(id)?'dwarf':id==='ork'?'orc':'human');
    const female=['gateEast','rada','lina','veya','alva','vera','ursa','mira','dora','herder','ruta'].includes(id);
    const peasant=!['gateEast','gateWest','guard','dan','ruan','sever','ork','ursa','alva','elen','loth','sen'].includes(id);
    const hair=({sever:5,rada:1,herder:0,folk3:2,yar:4,guard:0,lina:1,bren:1,ruta:0,ork:4,ursa:4,ruan:2,veya:2,torr:5,sen:5,sava:0})[id]??(kind==='elf'?3:p.color);
    const style=['sever','guard','yar','gateWest','bren','folk1','herder','dan','ost'].includes(id)?0:
      ['lina','alva','ruta','vera','sen','loth','ruan','dora','ursa'].includes(id)?1:2;
    const dye=({sever:0x444953,rada:0x984933,yar:0x968670,herder:0x91a08e,folk1:0xaa977a,
      folk3:0x928053,farmer:0x92816a,ruta:0x7d4342,guard:0x37536b,lina:0x405e60,bren:0x5a4136})[id];
    return person(scene,{id,peasant,scarf:['sever','ruan','mira','vera'].includes(id),
      fighter:['guard','ruan','dan','gateWest','gateEast'].includes(id),armor:!peasant&&id!=='sever',sword:true,
      cloth:p.color,dye,hair,body:+female,face:['bren','torr','ost','ruan','farmer','sava'].includes(id)?2:id==='gateWest'?1:0,
      skin:0,style},kind);
}
export function adversary(scene,e){
  return e.species==='spider'?spinner(scene):e.kind==='beast'?animal(scene,e.species):e.boss?beast(scene,true):person(scene,{visage:e.kind==='dead'?(e.ambush||e.drowned?'drowned':'draugr'):e.kind==='orc'?'reaver':'raider',
    hair:e.kind==='dead'?5:4,skin:0,style:e.kind==='orc'?2:e.scout||e.ambush?1:0,face:e.kind==='raider'?1:0,body:0,scout:e.scout,riverLost:e.ambush,raider:e.kind==='raider',cloth:e.kind==='orc'?2:e.kind==='raider'?5:4,fighter:true},e.kind==='raider'?'human':e.kind);
}
