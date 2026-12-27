import {traderProp} from './caravans.js';
// Authoring catalogue. Both this module and the playable valley call the
// same constructors, including variations worn by named residents.
import {writingProof} from './waymarks.js';
import {node,T,skins,hairs,cloths} from './art.js';
import {meshes} from './atelier-data.js';
import {part,paint} from './atelier.js';
import {person} from './figures.js';
import {occupation} from './routines.js';
import {resident,adversary} from './casting.js';
import {cottage,pikeSign} from './lodge.js';
import {homes} from './homes.js';
import {buildRelic,tower,lantern,goods} from './valley.js';
import {buildings,people,object,resetBarriers} from './world.js';
import {join,newTownLights} from './joinery.js';
import {birch,outcrop} from './woods.js';

export const groups={hero:'Герои',folk:'Жители',foe:'Враги',fauna:'Звери',arms:'Снаряжение',village:'Дома',props:'Предметы',grove:'Природа',parts:'Детали',maps:'Текстуры'};
export const models=[];
const blade=['field','idle','ready','guard','left','right','front','bow','spark','frost','chain','walk','run','rush','retreat','strafe','dash','roll','jump','swim'];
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
]){
  const hero={...traveler,armed:true,...h};
  add(id,title,'hero',desc,()=>({...actor(person(null,hero),action==='bow'),hero}),blade,{action});
}
for(const [id,p] of Object.entries(people)){
  const armed=['gateEast','gateWest','guard','dan','ruan','sever','ork'].includes(id);
  const clips=[...(armed?guard:march),'chat'];
  if(occupation(id))clips.splice(1,0,'work');
  if(id==='lina')clips.push('dart');
  if(id==='elen')clips.push('spark');
  if(id==='veya'||id==='bren')clips.push('left','right');
  add('npc-'+id,p.name,'folk',p.role,()=>actor(resident(null,id,p)),clips);
}
for(const [id,name,e] of [
  ['road','Налётчик',{kind:'raider',raid:true}],['scout','Мёртвый лазутчик',{kind:'dead',scout:true}],
  ['drowned','Утопленник',{kind:'dead',ambush:true}],['war','Мёртвый латник',{kind:'dead'}],
  ['reaver','Орк-варвар',{kind:'orc'}],['spinner','Луговой тенётник',{kind:'beast',species:'spider'}],
  ['harbinger','Вестник',{kind:'boss',boss:true}]
])add('enemy-'+id,name,'foe',e.kind==='dead'?'Нежить':e.kind==='orc'?'Три Весла':e.boss?'Исток тумана':'Пограничье',()=>actor(adversary(null,e)),e.kind==='beast'||e.boss?[...combat,'fall']:[...guard,'fall',...(e.kind==='dead'?['rise']:[])]);
for(const [key,name] of Object.entries({wolf:'Серый волк',boar:'Кабан',stag:'Благородный олень',deer:'Лань',fox:'Лиса',hare:'Заяц',cow:'Корова',horse:'Лошадь',ewe:'Снежка',leshy:'Леший',vodyanoy:'Водяной'}))
  add(key,name,'fauna',['cow','horse','ewe'].includes(key)?'Подворья и загоны':'Дикие звери долины',()=>actor(adversary(null,{kind:'beast',species:key})),
    [...march,...(['deer','hare','fox','cow','horse','ewe'].includes(key)?[]:['feed']),
    'look','fall',...(['boar','deer','stag','cow','horse','ewe','hare'].includes(key)?['eat']:[])]);
const partNames={
  Reedcut:'Короткая стрижка',Parted:'Крупные волны',Plaits:'Парные косы','Braid rings':'Наконечники кос',
  Spangenhelm:'Шлем дозора',Kerchief:'Косынка','Felt hat':'Войлочная шапка',Tusks:'Клыки',
  Arden:'Накидка Ардена',Greave:'Поножи',Bindings:'Лыковые обмотки',
  Workbelt:'Рабочий пояс',Sash:'Тканый кушак',Kirtle:'Сарафан','Linen apron':'Льняной передник',Coattails:'Полы кафтана',
  Caftan:'Косой ворот','Fire apron':'Кожаный передник',Gambeson:'Стёганка',Lames:'Стальной наплечник','Hide cap':'Кожаный наплечник',
  Hauberk:'Кольчуга',Lamellar:'Панцирь дозора','Duty belt':'Пояс с ключами',Willow:'Оплечье ивы','Skirt mantle':'Одеяние хранителя',
  Undersleeve:'Исподний рукав',Sheepskin:'Овчинный ворот','Wolf cape':'Волчья шкура',Scraps:'Латаный жилет',
  'Reed net':'Остатки сети','Burial coat':'Погребальный доспех',
  Undercoat:'Подшёрсток',Earrings:'Серьги','Beard clasps':'Заколки бороды','River dart':'Речной гарпун','Reef axe':'Секира Трёх Вёсел',Ferryman:'Сакс налётчика','Rivet hammer':'Кузнечный молот',
  Apples:'Лукошко с яблоками',Medicinals:'Полевой сбор','Ore basket':'Корзина с рудой','Firewood':'Вязанка хвороста',
  Towline:'Бухта каната','Account book':'Раскрытая летопись','Pine boards':'Мерная доска','Grass sickle':'Коса','Frame saw':'Ножовка',
  Angular:'Лицо странника',Softer:'Лицо странницы',Ears:'Уши человека','Elven ears':'Уши эльфа',Notch:'Шрам',
  Windswept:'Стрижка «Ветер»',River:'Длинные волосы',Topknot:'Волосы в узел','Salt beard':'Короткая борода',Braids:'Борода гнома',Rest:'Свободная ладонь',Grasp:'Хват оружия',
  Wayfarer:'Дорожный меч',Ward:'Клинок дозора',Sheath:'Короткие ножны','Long sheath':'Ножны дозора',Yew:'Тисовый лук',Quiver:'Колчан',Reed:'Охотничья стрела',Waycoat:'Рубаха путника',
  Harness:'Перевязь',Sleeve:'Рукав и наруч',Boots:'Сапоги',Brigandine:'Бригантина',Border:'Вышитый подол',Madder:'Шерстяной платок',Ends:'Бахрома',Cuff:'Манжета',Legwrap:'Обмотки'};
const weapons=['Wayfarer','Ward','Reef axe','Ferryman','Rivet hammer','River dart','Yew','Quiver','Reed','Sheath','Long sheath','Brigandine','Waycoat','Harness','Madder'];
for(const name of [...weapons,...Object.keys(meshes).filter(k=>!weapons.includes(k))]){
  const isArm=weapons.includes(name);
  const base=name.replace(/\.F$/,'');
  const label=(partNames[base]||base)+(name.endsWith('.F')?' · жен.':'');
  add('part-'+name,label,isArm?'arms':'parts','Blender  /  '+name,()=>{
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
add('wagon','Повозка Саяны','props','Степной союз',()=>traderProp('wagon'));
add('stall','Лавка Амара','props','Медные Гавани',()=>traderProp('stall'));
add('goods','Бочки и тюки','props','Запасы',building(q=>goods(q,0,0)));
for(const id of ['bridle','keel','home','fire','lamp','note','mill','dummy','south','chest','ledger','bell','rune1','den','tracks','fleece','sheep','m0','h0','cave0','tree0','stone0']){
  const o=object(id);
  add(id,o.name,id==='cave0'||['stone','ore','wood','herb'].includes(o.type)?'grove':'props',o.type==='post'?'Путевой столб':'Долина  /  '+o.name,()=>{
    newTownLights();const root=node(null),p=node(root);const hook=buildRelic(root,p,{...o,x:0,z:0},true);
    if(o.type==='hull'||o.type==='grove')return {root,grade:o.type==='hull'?-.56:0};
    return {root,animate:typeof hook==='function'?view=>hook(view.time):null};
  });
}
for(const [kind,name] of [[0,'Ель'],[130,'Золотая берёза'],[67,'Осенняя осина']])
  add('forest-'+kind,name,'grove','Деревья северного леса',()=>{const root=node(null);birch(root,kind);return {root}});
add('rock','Гранит','grove','Скальные выходы',()=>{const root=node(null);outcrop(root,0,0,0,1.3,1,.95);return {root}});
export const sheets={
  stead:['Подворья','Март','Иль','Мира','Дора'],
  arden:['Люди тракта','Мирон','Руан','Дан','Налётчик'],
  dales:['Дальние земли','Стай','Торр','Ост','Лот'],
  guilds:['Ремёсла и дозор','Пластины','Стёганый лён','Тесьма четырёх земель','Овчина'],
  veils:['Хитин и венец','Панцирь тенётника','Чеканная латунь','Перо ворона','Ткань Вестника'],
  pelt:['Обитатели долины','Рыжая шерсть','Щетина кабана','Кожа водяного','Кора лешего'],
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
  forge:['Снаряжение','Кованая сталь','Кожа','Кольчуга','Зимний мех'],
  gloveless:['Кисти рук'],'gloveless-normal':['Кисти · нормали'],'gloveless-orm':['Кисти · материал'],
  solstice:['Заставка']
};
for(const [key,list] of Object.entries(sheets)){
  for(const [index,name] of list.entries()){
    add('map-'+key+'-'+index,name,'maps',index?list[0]+'  /  Фрагмент '+index:list.length>1?'Атлас целиком':'Иллюстрация к игре',null,[],{map:'paint/'+key+'.png',tile:index,cut:key==='carver'?.4673:.5,alpha:key==='foliage'||key==='silk'});
  }
}
if(typeof document!=='undefined')add('map-writing','Дорожные надписи','maps','Путевые столбы',null,[],{map:writingProof()});
export const lookup=id=>models.find(q=>q.id===id);
