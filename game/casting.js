import {person} from './figures.js';
import {harbinger} from './harbinger.js';
import {spinner} from './spinner.js';
import {animal} from './fauna.js';

export function resident(scene,id,p){
const kind=p.race||(['elen','alva'].includes(id)?'elf':['bren','veya'].includes(id)?'dwarf':id==='ork'?'orc':'human');
    const female=['gateEast','rada','lina','veya','alva','vera','ursa','mira','dora','herder','ruta','sayana'].includes(id);
    const peasant=!['gateEast','gateWest','guard','dan','ruan','sever','ork','ursa','alva','elen','loth','sen'].includes(id);
    const hair=({amar:4,sayana:4,sever:5,rada:1,herder:0,folk3:1,dora:5,mira:4,gateWest:0,dan:2,worker:0,folk1:2,ost:1,yar:4,guard:0,lina:1,bren:1,ruta:0,ork:4,ursa:4,ruan:2,veya:2,torr:5,sen:5,sava:0})[id]??(kind==='elf'?3:p.color);
    const style=({sever:4,guard:3,gateEast:3,gateWest:3,dan:3,rada:5,lina:2,herder:5,ruta:3,
      vera:4,amar:1,alva:1,sen:1,loth:4,ruan:4,ursa:5,sayana:5,dora:2,mira:3,veya:5,
      farmer:3,worker:4,ost:3,torr:3,folk1:4,folk3:2,ork:2,elen:5})[id]??0;
    const dye=({amar:0x235c62,sayana:0x72374d,sever:0x444953,rada:0x984933,yar:0x968670,herder:0x91a08e,folk1:0xaa977a,
      folk3:0x928053,farmer:0x92816a,ruta:0x7d4342,guard:0x37536b,lina:0x405e60,bren:0x5a4136})[id];
    return person(scene,{id,peasant,scarf:['sever','ruan','mira','vera','amar','sayana'].includes(id),
      fighter:['guard','ruan','dan','gateWest','gateEast'].includes(id),armor:!peasant&&id!=='sever',sword:true,
      cloth:p.color,dye,hair,body:+female,face:['bren','torr','farmer','sava'].includes(id)?2:0,
      weaponChoice:kind==='orc'?'Reef axe':id==='bren'||id==='veya'?'Rivet hammer':id==='sever'?'Ferryman':id==='lina'?'River dart':null,
      skin:0,style},kind);
}
export function adversary(scene,e){
  return e.species==='spider'?spinner(scene):e.kind==='beast'?animal(scene,e.species):e.boss?harbinger(scene):person(scene,{visage:e.kind==='dead'?(e.ambush||e.drowned?'drowned':'draugr'):e.kind==='orc'?'reaver':'raider',
    weaponChoice:e.kind==='orc'?'Reef axe':e.kind==='raider'||e.ambush||e.scout?'Ferryman':null,
    hair:e.kind==='dead'?5:4,skin:0,style:e.kind==='orc'?3:e.scout||e.ambush?1:e.kind==='raider'?4:3,face:0,body:0,scout:e.scout,riverLost:e.ambush,raider:e.kind==='raider',cloth:e.kind==='orc'?2:e.kind==='raider'?5:4,fighter:true},e.kind==='raider'?'human':e.kind);
}
