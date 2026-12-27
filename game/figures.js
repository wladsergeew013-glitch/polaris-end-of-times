import {articulation} from './diction.js';
import {clothing} from './wardrobe.js';
import {hinge,animation} from './movement.js';
import {paint,part,portrait,handsFor,gear,scarf,expression,tailor} from './atelier.js';
import {node,skins,hairs,cloths} from './art.js';

export function person(parent,h,kind){
  const race=kind||['human','elf','dwarf','orc'][h.race||0];
  const elf=race==='elf',orc=race==='orc',dwarf=race==='dwarf',dead=race==='dead',g=!!h.body,player=!!h.armed;
  const root=node(parent),body=node(root),torso=node(body),legs=[],arms=[];
  const height=dwarf?.699:orc?1.109:elf?1.049:g?.934:1;
  body.scale.set(orc?1.25:dwarf?1.087:g?height:1,height,orc?1.19:g?height:1);
  if(h.raider||h.scout)body.scale.x*=.93;
  const skin=h.id==='amar'?0x97613b:orc?0x918653:dead?0x778784:dwarf?0xc68864:elf?0xd4a281:skins[h.skin]??skins[0];
  const colors=paint(skin,hairs[h.hair]??hairs[0],h.dye??cloths[h.cloth]??cloths[0],race);
  const fittedParts=keys=>g?keys.map(s=>s+'.F'):keys;
  const wear=clothing(h,race);
  const cape=node(torso);
  const drape=wear.scarf?scarf(torso,colors,g):null;
  for(const side of [-1,1]){
    const arm=node(body,side*(g?.173:.189),g?1.446:1.437,g?-.008:-.006),leg=node(body,side*.104,.945,0);
    hinge(arm,part(arm,fittedParts(wear.arms[arms.length]),colors,side>0),-.311);
    hinge(leg,part(leg,fittedParts(wear.legs),colors,side>0),-.434);
    legs.push(leg);arms.push(arm);
  }
  const waist=tailor(body,torso,legs,fittedParts(wear.coat),colors);
  const head=portrait(torso,h,race,colors),hands=handsFor(arms,colors,player);
  const kit=player||orc||dead||h.fighter||h.weaponChoice?gear(torso,h,colors,hands,race):{};
  if(kit.sheathed)waist.add(kit.sheathed);
  const rig={root,head,arms,legs,body,torso,hands,cape,drape,waist,colors,dead,player,id:h.id,armEase:wear.ease,
    magic:{},speak:articulation(head,g,race),
    blink:dead?null:expression(head,(h.hair||0)+(h.id?.charCodeAt(1)||.01)),...kit};
  rig.animate=animation(rig);
  return rig;
}
