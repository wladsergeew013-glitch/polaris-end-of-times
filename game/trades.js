import {train,withFolk,level,log} from './world.js';
import {gainExperience,relate} from './life.js';

export const goodsList={
  coins:['Монеты','coin'],wood:['Древесина','wood'],stone:['Камень','rock'],ore:['Медь','rock'],pelts:['Шкура','pelt'],leather:['Кожа','pelt'],scrap:['Поношенный пояс','belt'],herb:['Синецвет','leaf'],silk:['Паучий шёлк','web']
};
export const recipes={
  leather:['Выделать кожу',{pelts:1},'tanner','Ася обучает кожевничеству'],
  boots:['Дорожные сапоги · +12 сил',{leather:2,ore:1},'tanner','Изучите кожевничество'],
  pack:['Походный набор · +1 при сборе трав',{leather:1,wood:2},'tanner','Изучите кожевничество'],
  kit:['Набор для укреплений',{wood:3,stone:2},'axe','Дора обучает заготовке леса'],
  pouch:['Шёлковый кисет · для продажи',{silk:1,leather:1},'tanner','Изучите кожевничество']
};
export const resultName={boots:'Дорожные сапоги',pack:'Походный набор',kit:'Набор для укреплений',pouch:'Шёлковый кисет'};
export function missing(s,key){
  const [,cost,needs,how]=recipes[key];
  if(!s.flags[needs])return how;
  if(s.flags[key])return 'Готово';
  for(const k in cost)if((s[k]||0)<cost[k])return 'Не хватает материалов';
  return '';
}
export function make(s,key,say){
  if(!Object.hasOwn(recipes,key)||missing(s,key))return;
  const [,cost]=recipes[key];
  for(const k in cost)s[k]-=cost[k];
  if(key==='leather')s.leather++;else s.flags[key]=true;
  train(s,'craft',3,say);say('Готово · '+(resultName[key]||'Выделанная кожа'));
}
export function harvest(s,o,say){
  if(!o||o.id in s.taken||!['wood','stone','ore','herb'].includes(o.type))return false;
  const f=s.flags,rock=o.type==='ore'||o.type==='stone';
  if(rock&&(!f.mine||!f.pick)){say('Нужны кирка и урок Веи у западной дороги');return false}
  if(o.type==='wood'&&!f.axe){say('Попросите Дору у мельницы научить рубке и дать топор');return false}
  s.taken[o.id]=s.seconds;
  const amount=1+(level(s,'gather')>=3?1:0)+(o.type==='wood'||rock||f.pack?1:0)+(rock&&withFolk(s,'dwarf')?1:0);
  s[o.type]+=amount;say(o.name+' · +'+amount);train(s,'gather',2,say);return true;
}
export function localWork(s,id,add,say){
  const f=s.flags;
  const lesson=(key,button,line)=>{if(!f[key])add(button,()=>{
    f[key]=true;log(s,line);relate(s,id,1,line);train(s,'craft',2,say);say(line);
  })};
  if(id==='dora')lesson('axe','Научиться рубке и получить топор','Дора выдала топор. Сосны с зарубкой растут за плетнём.');
  if(id==='herder'){
    if(!f.flock)add('Взять поручение «Тихий бубенец»',()=>{
      f.flock=true;log(s,'Ася потеряла овцу. У сломанной изгороди на юге висит клок шерсти.');say('Ищите шерсть за южными воротами');
    });
    if(f.rescuedSheep&&!f.flockDone)add('Рассказать Асе, что овца спасена',()=>{
      f.flockDone=true;relate(s,id,3,'Вернул овцу из паутины');s.coins+=14;gainExperience(s,30);
      log(s,'За изгородью снова звенит бубенец. Ася заплатила мне за спасение Снежки.');say('+14 монет · +30 опыта');
    });
    if(!f.knife)lesson('knife','Изучить свежевание и получить нож','Ася научила свежеванию и дала охотничий нож.');
    else lesson('tanner','Научиться выделке шкур','Ася показала, как выделывать кожу. Рецепты доступны в инвентаре.');
  }
  if(id==='bren'&&(!f.stolen||f.paid)){
    if(s.scrap)add('Продать пояса · '+s.scrap*4+' мон.',()=>{s.coins+=s.scrap*4;s.scrap=0;say('Брен забрал пояса')});
    if(f.pouch)add('Продать шёлковый кисет · 24 мон.',()=>{s.coins+=24;f.pouch=false;say('+24 монеты')});
  }
  if(id==='sever'&&!f.stockade&&s.town.mill==='work')add('Укрепить Заводь · набор и 2 доски со склада',()=>{
    f.kit=false;s.town.boards-=2;f.stockade=true;s.trust+=2;relate(s,'guard',2,'Помог укрепить ворота');
    log(s,'У северных ворот заступили двое дозорных.');say('Заводь укреплена · +2 доверия');
  },!f.kit||s.town.boards<2);
}
