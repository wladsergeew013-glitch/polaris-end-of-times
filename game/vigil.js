import {addressed} from './address.js';
import {secured} from './letter.js';
import {dream,log,disturb,atFlame} from './cycle.js';
import {gainExperience,relate} from './life.js';

export const post={x:1.04,z:5.78},glass={x:0,z:-6.69};
export const passes={left:'Западная седловина',right:'Восточная седловина'};
const near=(a,b,r=2.2)=>Math.hypot(a.x-b.x,a.z-b.z)<r;
const opposite=k=>k==='left'?'right':'left';
export const witness=s=>s.flags.signal==='patrol'?'dan':'mira';
const name=s=>witness(s)==='dan'?'Дан':'Мира';
export function oathGoal(s){
  const f=s.flags;
  if(!f.knight||f.vigil)return;
  if(!f.promise)return ['Слово для спящего',witness(s)==='dan'?'Дан знает, что Руан крикнул на стене. Поговорите с ним у переправы.':'Мира помнит последнюю смену. Найдите её у огня за трактиром.',witness(s)];
  if(!f.archive)return ['Слово для спящего','В Белом архиве найдите способ донести голос до спящего.','archive'];
  return ['Слово для спящего',name(s)+' сможет один раз разбудить вас на стене.','bell'];
}
export function promise(s,add,mark,say){
  const f=s.flags,dan=witness(s)==='dan';
  if(!f.knight||f.promise||f.vigil)return;
  add(dan?'Если я усну на посту, окликни меня как брат.':'Мира, ты помнишь, как будила меня на стене?',()=>{
    mark('promise',dan?'Дан отдал мне половину своего свистка. Второй Руан вырезал для меня в детстве.':'Мира сунула мне в ладонь яблоневую ветку. В Ардене яблони вымерзли раньше, чем мы родились.');
    completeOath(s,say);
    return 'promise';
  });
}
export function completeOath(s,say){
  const f=s.flags;
  if(!f.promise||!f.archive||f.vigil||f.oath)return;
  f.oath=true;gainExperience(s,25);
  log(s,'В книге отразился наш разговор. '+name(s)+' услышит, если я усну под Полярисом. На стене появится ещё один шанс.');
  say('Слово для спящего · вторая попытка на стене · +25 опыта');
}
export function promiseLine(s){
  const f=s.flags;
  return (witness(s)==='dan'?
    'Два коротких свиста. Руан придумал, когда вы ещё с крыш воровали сушёные груши. Держи половинку. Я свистну у твоего уха, даже если на стене будет реветь весь север.':
    'Я растёрла у тебя под носом яблоневый лист. Ты заговорил во сне. Просил Раду дать тебе работу. А Рада — это же та женщина, которая только что дала мне хлеб.')+
    (f.oath?' Смотри, у тебя на руке уже проступают буквы.':' В Белом архиве есть лист для тех, кому надо докричаться до спящего. Возьми его с собой.');
}
export function startVigil(s){
  if(s.dream||s.flags.vigil||!s.flags.guard)return false;
  dream(s,'vigil');
  const duration=s.flags.mail==='ash'?50:38;
  Object.assign(s.dream,{duration,phase:'meet',oath:!!s.flags.oath,enemy:s.flags.signal==='patrol'?'right':'left',scoped:false,read:false,remaining:duration});
  return true;
}
export function watchPrompt(d){
  if(d.phase==='meet')return near(d,post,2.52)?'Выслушать Руана':'';
  if(d.phase!=='look')return '';
  if(d.scoped)return 'Отойти от трубы';
  if(near(d,glass,1.9))return 'Взглянуть в подзорную трубу';
  const flame=atFlame(d);
  return flame&&d.read?'Подать сигнал · '+passes[flame.key]:'';
}
export const command='Дружище, я веду людей через перевал. У каждого живого будет факел. Мёртвые идут без света. Глянь в трубу и зажги огонь на их стороне. Если уснёшь, они войдут в город за нашими спинами.';
export function beginDuty(d){
  if(d.id!=='vigil'||d.phase!=='meet'||!near(d,post,2.52))return false;
  d.phase='look';d.started=d.time;return true;
}
function settle(d,result){
  d.scoped=false;d.result=result;d.phase='echo';d.sounded=d.time;
}
function slip(s,reason,fx){
  const d=s.dream;
  if(d.oath&&!d.recalled){
    d.recalled=true;d.remaining=22;d.recoveredAt=d.time;d.scoped=false;
    const voice=witness(s);
    fx('recall',voice,voice==='dan'?'Слышишь свист? Мы вдвоём на часах. Смотри, где нет огня!':'Пахнет яблоней. Проснись. Подай сигнал туда, где идут без света!');
    return;
  }
  settle(d,reason);fx('lull');
}
export function watchAction(s,fx){
  const d=s.dream;
  if(d?.id!=='vigil'||d.phase!=='look')return;
  if(d.scoped){d.scoped=false;return}
  if(near(d,glass,1.9)){
    d.scoped=true;d.read=true;d.looked??=d.time;fx('glass');return;
  }
  const fire=atFlame(d);
  if(!d.read||!fire)return;
  if(fire.key!==d.enemy){slip(s,'mistaken',fx);return}
  settle(d,'warned');fx('toll');
}
export function watchLine(d){
  if(d.phase==='meet')return 'Руан без шрама. На поясе тот самый ключ. Он смеётся и хлопает ладонью по камню рядом с собой.';
  if(d.phase==='echo')return d.result==='warned'?'С башен отвечают огни. Внизу один за другим захлопываются ставни.':d.result==='mistaken'?'В огне видны лица людей Руана. За спиной скрипят ворота.':'Под щекой тёплое дерево. Сквозь дощатую стену слышно, как падает снег.';
  if(d.recalled&&d.time-d.recoveredAt<4)return 'Слышен знакомый голос. Огонь надо зажечь на стороне мёртвых!';
  if(d.scoped)return 'Наши несут факелы. На какой стороне идут без огня?';
  if(!d.read)return 'Идите к трубе между сигнальными огнями. Посмотрите на перевал.';
  if(d.remaining<14)return '«Ты уже в Заводи. Здесь тихо. Закрой глаза».';
  return 'Предупредите город. Зажгите огонь со стороны мёртвых.';
}
export function stepVigil(s,dt,fx){
  const d=s.dream;
  if(d?.id!=='vigil'||d.phase==='meet')return;
  if(d.phase==='echo'){
    if(d.time-d.sounded<2.6)return;
    const f=s.flags,won=d.result==='warned';
    f.vigil=d.result;f.returned=!!d.recalled;
    const memory=won?'Руан ответил двумя свистками. Гончарный двор успел закрыть ворота. Если попросить, Руан пойдёт со мной.':
      d.result==='mistaken'?'По моему сигналу стража бросилась туда, где шли свои. Мёртвые прошли второй дорогой. В Гончарном дворе погасли все окна.':
        'Я уснул. Пока снилась Заводь, мёртвые прошли за заставу. В Гончарном дворе не осталось ни одной целой двери.';
    if(won){
      f.comrade=true;s.trust++;s.mind=Math.max(0,s.mind-20);
      gainExperience(s,75);relate(s,'ruan',3,'Сдержал обещание на стене');
    }else{
      disturb(s,20);relate(s,'ruan',-1,'Сигнал не дошёл до Гончарного двора');
    }
    s.dream=null;s.nextWhisper=s.seconds+40;
    const note=memory+(won?' Получено 75 опыта.':secured(f)?' Влас сменил замок. Лазутчики до Заводи не дошли.':' У северной дороги в Заводи замечены двое лазутчиков.')+' Я сжимаю шершавый канат колокола. Под ногтями всё ещё снег.';
    log(s,note);return addressed(s,note);
  }
  d.remaining=Math.max(0,d.remaining-dt);
  if(!d.whispered&&d.remaining<=14){d.whispered=true;fx('lull')}
  if(d.remaining<=0)slip(s,'asleep',fx);
}
export function afterword(f){
  return f.vigil==='warned'?
    'Поздно вечером вы слышите с крыши два свистка. Руан сидит на коньке, свесив ноги. «Странный сон мне снится, дружище. Лето, и мы с тобой ещё живы». Из-за реки отвечает дозорный рог Ардена.':
    'За стеной трактира Руан зовёт на помощь. Вы распахиваете ставни. Перед вами снег, перевал и следы тысяч ног. Вы оборачиваетесь за огнём. За спиной нет комнаты. Сколько лет вы спите на этой башне?';
}
