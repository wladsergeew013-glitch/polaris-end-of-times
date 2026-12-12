import {date,log,remaining} from './cycle.js';
import {relate,gainExperience} from './life.js';

import {windlass,bellPost,crankSpot} from './pier.js';
export const freshFerry=()=>({phase:'idle',deadline:0,rope:0,alarm:false,purified:false,hauling:false});
export const onWatch=s=>s.ferry.deadline>0;
export const rescued=s=>['ashore','clinic','watch'].includes(s.ferry.phase);
export const underway=s=>onWatch(s)||s.ferry.phase==='ashore';
const range=(p,o)=>Math.hypot(p.x-o.x,p.z-o.z);
const unit=k=>Math.min(1,Math.max(0,k));
const ease=t=>t*t*(3-2*t);
export function ferryPose(s){
  const f=s.ferry;
  const t=unit((s.seconds-(f.started||0))/7);
  const leaving=f.phase==='lost'?ease(unit((s.seconds-f.escaped)/7)):0;
  const x=31.63+(1-f.rope)*3.42+(1-t)**2*16-leaving*24;
  return {x,z:-10.55-(1-f.rope)*1.12-.32*Math.sin(Math.PI*t),t,leaving,visible:f.phase!=='idle'&&leaving<1};
}
export function approachFerry(s){
  const f=s.ferry;
  if(f.phase!=='idle')return;
  f.phase='coming';f.started=s.seconds;f.deadline=s.clock+2;
  log(s,'На пароме нет рулевого. На палубе женщина. Пока туман не унёс её, нужно подать сигнал дозору или самому крутить лебёдку на пристани.');
}
export function ringWatch(s,fx){
  const f=s.ferry;
  if(!onWatch(s)||f.alarm||s.swim||range(s,bellPost)>2.55)return false;
  f.alarm=true;f.rang=s.seconds;
  log(s,'Колокол у воды позвал Власа на помощь. Даже если я уйду, он попробует спасти пассажирку.');
  fx('toll');fx('say','Дозор услышал колокол · Влас спешит на пристань');
  return true;
}
export function ferryGoal(s){
  const f=s.ferry;
  if(f.phase==='coming')return ['Паром без рулевого','Идите к лебёдке на причале. Слева от неё колокол дозора.','winch'];
  if(f.crewHaul)return ['Паром без рулевого','Влас тянет трос. Следите за водой по обе стороны от настила.','winch'];
  if(f.phase==='adrift')return ['Паром без рулевого',f.rope>0?'Продолжайте тянуть трос · удерживайте E':f.alarm?'Влас спешит на помощь. Тяните трос у лебёдки.':'Удерживайте E у лебёдки или позвоните в колокол дозора.','winch'];
  if(f.phase==='defence')return ['Из-под воды','Защитите причал вместе с Линой. Осталось противников — '+s.foes.filter(e=>e.drowned&&e.hp>0).length,'drowned'];
  if(f.phase==='ashore')return ['Чужой огонь','Поговорите со спасённой пассажиркой','ruta'];
  return null;
}
export function ferryNote(s){
  const f=s.ferry;
  if(onWatch(s))return 'До прихода густого тумана '+remaining(s,f.deadline)+'. '+(f.alarm?'Дозор предупреждён. ':'Колокол слева от настила зовёт дозор. ')+
    (f.purified?'Искра развеяла морок.':s.flags.spark?'Выберите в инвентаре Искру. Смотрите на огонь лодки и нажмите ЛКМ без захвата цели.':'За кормой тянутся мёртвые. Лина прикроет вас.');
  if(f.phase==='ashore')return 'Рута ждёт на пристани. Помогите ей решить, где нужны её знания.';
  if(f.phase==='clinic')return 'Рута открыла у трактира перевязочную. Раз в день можно получить настой от тревоги.';
  if(f.phase==='watch')return s.flags.book?'Рута осталась у пристани в порту.':s.sortie?.quest==='port'?'Влас и Рута помогут найти судовой журнал в порту.':'Рута в дозоре на восточном берегу. После встречи с рыцарем она поведёт вас к затопленному порту.';
  if(f.phase==='lost')return s.flags.tagRead?'На берег вынесло больничный жетон с вашим именем.':'Туман унёс паром. Что-то блестит на отмели к востоку от фонаря.';
  return '';
}
export function expireFerry(s,say){
  const f=s.ferry;
  if(!onWatch(s))return;
  f.deadline=0;f.hauling=f.crewHaul=f.callCrew=false;f.escaped=s.seconds;
  const aid=f.alarm||f.purified;
  f.phase=aid?'watch':'lost';
  if(aid){f.rope=1;f.started=s.seconds-8;f.byWatch=true}
  else{s.trust--;relate(s,'lina',-1,'Ушёл с вахты в туман')}
  if(s.foes[s.lock]?.drowned)s.lock=-1;
  for(const e of s.foes)if(e.drowned&&e.hp>0){e.wind=0;e.hp=0}
  const text=aid?'Влас увёл спасённую пассажирку в дозор. Спросите о ней у восточного причала.':'Трос лопнул. Течение унесло паром. На отмели осталось что-то медное.';
  log(s,date(s.clock)+' · '+text);say(text);
}
export function lampTarget(s){
  if(!onWatch(s)||s.ferry.purified||!s.flags.spark||s.swim||s.lock>=0)return;
  const boat=ferryPose(s),target={x:boat.x-1.94,z:boat.z,y:1.55};
  const d=range(target,s);
  if(d>15||d<.1||((target.x-s.x)*Math.sin(s.yaw)-(target.z-s.z)*Math.cos(s.yaw))<d*.83)return;
  return target;
}
export function castAtProw(s,fx){
  const target=lampTarget(s);
  if(!target||s.energy<15||s.guardTime>0||s.motion||s.strike)return false;
  s.energy-=15;s.ferry.purified=true;s.skills.echo+=2;
  s.ferry.litAt=s.seconds;
  log(s,'Искра вернула пламени цвет. Руки под лодкой разжали пальцы.');
  fx('spark',target);fx('toll');
  fx('say','Морок рассеян · '+(s.ferry.rope<1?'теперь тяните трос':'путь свободен'));
  for(const e of s.foes)if(e.drowned&&e.hp>0){e.hp=0;e.wind=0}
  return true;
}
function landFerry(s,fx){
  const f=s.ferry;
  f.deadline=0;f.phase='ashore';f.hauling=false;f.landed=s.seconds;
  gainExperience(s,f.purified?55:30);s.trust++;
  relate(s,'lina',2,'Вытащили пассажирку из тумана');
  log(s,'Лина помогла женщине сойти на берег. Её зовут Рута. На фартуке вышита та же звезда, что снилась мне на стене.');
  fx('say','Паром у причала · +'+(f.purified?55:30)+' опыта');
}
export function stepFerry(s,dt,input,fx){
  const f=s.ferry;
  if(f.phase==='ashore'&&!f.greeted&&s.seconds-(f.landed||0)>2.1&&range(s,windlass)<12){
    f.greeted=true;fx('speech','ruta','Погоди. Я узнаю тебя. Дай посмотреть на ладонь.');
  }
  if(!onWatch(s))return;
  const age=s.seconds-f.started;
  if(!f.warned&&age>.3){
    f.warned=true;fx('toll');fx('speech','lina','Лодка на излучине! На носу женщина, а у руля никого.');
  }
  if(f.phase==='coming'&&age>=7){
    f.phase='adrift';
    if(range(s,windlass)<17)fx('speech','lina',f.purified?'Трос у тебя под рукой. Тяни!':'Смотри под корму. Мёртвые! Тяни трос, я прикрою.');
  }
  const was=f.hauling||f.crewHaul;
  f.hauling=f.phase==='adrift'&&!!input.haul&&!s.swim&&!input.block&&!s.motion&&!s.strike&&range(s,windlass)<2.55;
  const guard=s.residents.guard;
  if(f.hauling){f.byHand=true;f.lastTurn=s.seconds}
  f.callCrew=!!(f.alarm&&f.phase==='adrift'&&!s.party.guard&&age>=10&&s.seconds-(f.lastTurn??f.rang)>3&&range(s,crankSpot)>1.23);
  f.crewHaul=!!(f.callCrew&&guard&&range(guard,crankSpot)<.39);
  if(f.crewHaul&&!f.shouted){
    f.shouted=true;
    if(range(s,windlass)<16)fx('speech','guard','Трос беру на себя! Смотри за водой по бокам!');
  }
  if(f.hauling||f.crewHaul){
    const wasStep=Math.floor(f.rope*7);
    f.rope=unit(f.rope+dt/(f.crewHaul?4.8:2.75));
    if((!was||Math.floor(f.rope*7)!==wasStep)&&range(s,windlass)<16)fx('ratchet');
    if(f.rope>=1){
      if(f.byHand)s.skills.craft+=2;
      f.phase='defence';f.hauling=f.crewHaul=f.callCrew=false;f.moored=s.seconds;
      if(!f.purified&&range(s,windlass)<18)fx('surge');
    }
  }
  if(f.phase==='defence'&&!s.foes.some(e=>e.drowned&&e.hp>0)){
    if(f.alarm&&!f.byHand&&range(s,windlass)>20)expireFerry(s,note=>fx('say',note));
    else landFerry(s,fx);
  }
}
export function speakingToRuta(s,add,join,say){
  const f=s.ferry;
  if(f.phase==='ashore'){
    const settle=place=>{
      if(f.phase!=='ashore')return;
      f.phase=place;
      if(place==='clinic'){
        relate(s,'ruta',2,'Нашёл место для перевязочной');
        relate(s,'rada',1,'Привёл лекарку к трактиру');
      }else{
        relate(s,'ruta',1,'Доверил дорогу к порту');
        relate(s,'guard',2,'Нашёл проводника для дозора');
      }
      log(s,ferryNote(s));say(place==='clinic'?'У трактира открыта перевязочная':'Рута заступит в дозор у переправы');
    };
    add('Отправляйся к Раде. Откроем перевязочную  ·  лечебные настои',()=>settle('clinic'));
    if(!s.flags.book)add('Покажешь Власу дорогу в порт  ·  совместный поход',()=>settle('watch'));
    return 'Я Рута, лекарка. Яр вытолкнул меня в лодку, а сам остался на льду. У тебя на ладони след от ключа. Я перевязывала эту руку в Ардене… Подожди. Почему здесь лето? Мне нужен стол и чистая вода. Или могу провести дозор мимо затопленных домов. Решай, где нужнее.';
  }
  if(f.phase==='clinic'){
    const day=Math.floor(s.clock/24);
    if(f.treated!==day)add('Принять настой  ·  −20 тревоги и +35 здоровья',()=>{
      if(f.treated===day)return;
      s.mind=Math.max(0,s.mind-20);s.hp=Math.min(100,s.hp+35);f.treated=day;
      say('Горький настой · следующий приготовлю завтра');
    },s.mind===0&&s.hp>=100);
    return f.treated===day?'Дважды за день настой не дам. Вчера после второй кружки дворник сам с собой разговаривал.':'Сначала пили из одной миски. Теперь Рада всем по кружке принесла. Садись. Если звёзды начнут шептать, сделай глоток.';
  }
  if(s.flags.book)return 'У пристани ещё остались люди. Если услышишь с воды два удара, отвечай только одним.';
  if(s.sortie?.quest==='port')return 'Держись восточного тракта. Я покажу, где Яр прятал книгу рейсов.';
  if(s.flags.knight&&!s.sortie)add('В порт вместе с Рутой и Власом',join);
  return s.flags.knight?'Влас поверил Руану. Проведём тебя к лодке Яра. Я возьму перевязи.':(f.byWatch?'Влас успел вытащить меня из ледяной воды. ':'')+'На востоке лежит раненый в латах. Узнай, кто он. Если путь лежит в порт, возвращайся. Влас обещал идти с нами.';
}
