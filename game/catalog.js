// Authoring catalogue. Both this module and the playable valley call the
// same constructors, including variations worn by named residents.
import {writingProof} from './waymarks.js';
import {node,T,skins,hairs,cloths} from './art.js';
import {meshes} from './atelier-data.js';
import {part,paint} from './atelier.js';
import {person} from './figures.js';
import {resident,adversary} from './casting.js';
import {cottage,pikeSign} from './lodge.js';
import {homes} from './homes.js';
import {buildRelic,tower,lantern,goods} from './valley.js';
import {buildings,people,object,resetBarriers} from './world.js';
import {join,newTownLights} from './joinery.js';
import {birch,outcrop} from './woods.js';

export const groups={hero:'Герои',folk:'Жители',foe:'Враги',fauna:'Звери',arms:'Снаряжение',village:'Дома',props:'Предметы',grove:'Природа',parts:'Детали',maps:'Текстуры'};
export const models=[];
const blade=['field','idle','ready','walk','run','roll','left','right','front','guard','bow'];
const guard=['field','idle','ready','walk','run','left','right','front','guard'];
const march=['field','walk','run'],combat=['field','walk','run','feed'];
const add=(id,name,group,detail,load,clips=['turn'],options={})=>models.push({id,name,group,detail,load,clips,...options});
const actor=(rig,equipped=false)=>({rig,root:rig.root,equipped});
export const traveler={name:'Рен',skin:0,hair:1,body:0,style:0,cloth:0,features:0,face:0,race:0};
for(const [id,title,desc,h,action] of [
  ['ren','Рен','Старый тракт · дорожная рубаха',{},'idle'],
  ['rook','Странница','Старый тракт · красный платок',{body:1,face:1,style:2,hair:0},'field'],
  ['oak','Следопыт','Кожа и лён · охотничий лук',{features:2,hair:0,style:2,face:1,armor:true},'bow'],
  ['leather','Дружинница','Защита из кожаных пластин',{body:1,features:3,face:0,style:1,hair:4,armor:true,sword:true},'guard'],
  ['sentry','Страж перевала','Усиленная бригантина · клинок дозора',{features:4,armor:true,sword:true,style:2,face:2,cloth:4,hair:5},'ready']
])add(id,title,'hero',desc,()=>actor(person(null,{...traveler,armed:true,...h}),action==='bow'),blade,{action});
for(const [id,p] of Object.entries(people)){
  const armed=['gateEast','gateWest','guard','dan','ruan','sever','ork'].includes(id);
  add('npc-'+id,p.name,'folk',p.role,()=>actor(resident(null,id,p)),armed?guard:march);
}
for(const [id,name,e] of [
  ['road','Налётчик',{kind:'raider',raid:true}],['scout','Мёртвый лазутчик',{kind:'dead',scout:true}],
  ['drowned','Утопленник',{kind:'dead',ambush:true}],['war','Мёртвый латник',{kind:'dead'}],
  ['reaver','Орк-варвар',{kind:'orc'}],['spinner','Луговой тенётник',{kind:'beast',species:'spider'}],
  ['harbinger','Вестник',{kind:'boss',boss:true}]
])add('enemy-'+id,name,'foe',e.kind==='dead'?'Нежить':e.kind==='orc'?'Три Весла':e.boss?'Исток тумана':'Пограничье',()=>actor(adversary(null,e)),e.kind==='beast'||e.boss?combat:guard);
for(const [key,name] of Object.entries({wolf:'Серый волк',boar:'Кабан',deer:'Олень',hare:'Заяц'}))
  add(key,name,'fauna','Дикие звери долины',()=>actor(adversary(null,{kind:'beast',species:key})),['hare','deer'].includes(key)?march:combat);
const partNames={Angular:'Лицо странника',Softer:'Лицо странницы',Ears:'Уши человека','Elven ears':'Уши эльфа',Notch:'Шрам',
  Windswept:'Стрижка «Ветер»',River:'Длинные волосы',Topknot:'Волосы в узел','Salt beard':'Короткая борода',Braids:'Борода гнома',Rest:'Свободная ладонь',Grasp:'Хват оружия',
  Wayfarer:'Дорожный меч',Ward:'Клинок дозора',Sheath:'Короткие ножны','Long sheath':'Ножны дозора',Yew:'Тисовый лук',Quiver:'Колчан',Reed:'Охотничья стрела',Waycoat:'Рубаха путника',
  Harness:'Перевязь',Sleeve:'Рукав и наруч',Boots:'Сапоги',Brigandine:'Бригантина',Border:'Вышитый подол',Madder:'Шерстяной платок',Ends:'Бахрома',Cuff:'Манжета',Legwrap:'Обмотки'};
const weapons=['Wayfarer','Ward','Yew','Quiver','Reed','Sheath','Long sheath','Brigandine','Waycoat','Harness','Madder'];
for(const name of [...weapons,...Object.keys(meshes).filter(k=>!weapons.includes(k))]){
  const isArm=weapons.includes(name);
  add('part-'+name,partNames[name]||name,isArm?'arms':'parts','Blender  /  '+name,()=>{
    const root=node(null);
    const m=part(root,name,paint(skins[0],hairs[1],cloths[0],'human'));
    if(['Ward','Wayfarer','Sheath','Long sheath'].includes(name)){m.rotation.y=1.36;m.rotation.z=.27;m.rotation.order='ZXY'}
    if(name==='Reed')m.rotation.x=-1.24;
    if(name==='Yew'){
      const g=new T.BufferGeometry().setFromPoints([new T.Vector3(0,-.702,-.174),new T.Vector3(0,.702,-.174)]);
      const line=new T.Line(g,new T.LineBasicMaterial({color:0xe6cf9e}));
      m.add(line);line.userData.single=true;m.rotation.y=1.39;
    }
    return {root};
  });
}
const building=(fn)=>()=>{
  newTownLights();resetBarriers();
  const root=node(null),model=fn(root),grade=model?.position?.y;join(root);return {root,grade};
};
for(const [i,plan] of buildings.entries())add('house-'+i,homes[i][1],'village','Тихая Заводь  /  '+homes[i][0],building(q=>cottage(q,plan,i)),['turn'],{tilt:.137});
add('tower','Звонница','village','Северный берег',building(q=>tower(q,0,-39,true)));
add('watch','Сторожевая башня','village','Стена Заводи',building(q=>tower(q,-13,-21,false)));
add('sign','Вывеска «Две щуки»','props','Трактир Рады',building(q=>{pikeSign(q,0,0,0)}));
add('fixture','Уличный фонарь','props','Огни вечерней улицы',building(q=>lantern(q,0,0)));
add('goods','Бочки и тюки','props','Запасы',building(q=>goods(q,0,0)));
for(const id of ['home','fire','lamp','note','mill','dummy','south','chest','ledger','bell','rune1','den','tracks','fleece','sheep','m0','h0','cave0','tree0','stone0']){
  const o=object(id);
  add(id,o.name,id==='cave0'||['stone','ore','wood','herb'].includes(o.type)?'grove':'props',o.type==='post'?'Путевой столб':'Долина  /  '+o.name,()=>{
    newTownLights();const root=node(null),p=node(root);const hook=buildRelic(root,p,{...o,x:0,z:0},true);
    return {root,animate:typeof hook==='function'?view=>hook(view.time):null};
  });
}
for(const [kind,name] of [[0,'Ель'],[130,'Золотая берёза'],[67,'Осенняя осина']])
  add('forest-'+kind,name,'grove','Деревья северного леса',()=>{const root=node(null);birch(root,kind);return {root}});
add('rock','Гранит','grove','Скальные выходы',()=>{const root=node(null);outcrop(root,0,0,0,1.3,1,.95);return {root}});
export const sheets={
  wild:['Земля','Луговая трава','Земля на тракте','Серый гранит','Листопад'],
  hewn:['Дерево и камень','Кора сосны','Сосновый брус','Лемех','Каменная кладка'],
  homestead:['Материалы','Солома','Известняк','Тканый пояс','Шерсть'],
  foliage:['Ветви','Хвоя','Листья берёзы','Разнотравье','Грозди рябины'],
  carver:['Резьба и роспись','Две щуки','Солнцеворот','Витая лоза','Расписной ставень'],
  ren:['Рен'],saga:['Странница'],silk:['Пряди волос'],
  cloth:['Одежда','Тиснёная кожа','Лён','Железо','Мех'],
  hide:['Кожа','Лицо','Руки','Щетина','Сыромять'],
  elders:['Старшие','Север','Рада','Брен','Альва'],
  crossing:['Переправа','Лина','Мореход','Саяна','Яр'],
  courtyard:['Двор','Рута','Лука','Амар','Вера'],
  watch:['Дозор','Влас','Ася','Тая','Сава'],
  clans:['Народы','Элен','Вея','Горн','Орк-варвар'],
  barrow:['Курганы','Урса','Драугр','Утопленник','Сен'],
  solstice:['Заставка']
};
for(const [key,list] of Object.entries(sheets)){
  for(const [index,name] of list.entries()){
    add('map-'+key+'-'+index,name,'maps',index?list[0]+'  /  Фрагмент '+index:list.length>1?'Атлас целиком':'Иллюстрация к игре',null,[],{map:'paint/'+key+'.png',tile:index,cut:key==='carver'?.4673:.5,alpha:key==='foliage'||key==='silk'});
  }
}
if(typeof document!=='undefined')add('map-writing','Дорожные надписи','maps','Путевые столбы',null,[],{map:writingProof()});
export const lookup=id=>models.find(q=>q.id===id);
