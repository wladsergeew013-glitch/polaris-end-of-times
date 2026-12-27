import {addressed} from './address.js';
import {expireFerry,onWatch} from './ferry.js';
// Time is measured in hours from day 1. Walking, travel and sleep all pass
// through the same boundaries, including when a single action skips several.
export const title='Полярис. Конец времён',act='Тайна колокола';
export const hour=t=>String(Math.floor(t)%24).padStart(2,'0')+':'+String(Math.floor((t%1)*60)).padStart(2,'0');
export const date=t=>'День '+(1+Math.floor(t/24))+' · '+hour(t);
export const nextHour=(clock,h)=>24*(Math.floor(clock/24)+(clock%24>=h?1:0))+h;
export const sleepUntil=(s,h)=>nextHour(s.clock,h)+(s.flags.end==='share'&&h===0?1:0);
export const night=t=>t%24<6||t%24>=20;
export const firstEntry='До темноты надо найти работу и крышу над головой. У южной дороги советуют спросить Раду в «Двух щуках».';
export function log(s,str){s.journal.unshift(addressed(s,str));if(s.journal.length>60)s.journal.pop()}
export const newTown=()=>({mill:'idle',deadline:0,finish:0,boards:0,stock:0,tower:0,order:'',delivery:0,huntBy:0});
export const millNames={cleared:'Пустой двор',staffing:'Сбор артели',idle:'Вести с запада',siege:'Налёт на лесопилку',burnt:'Сгоревшая лесопилка',repairs:'Ремонт лесопилки',work:'Лесопилка работает'};
export const goods={bow:['Ясеневый лук',2,8],charm:['Оберег из рябины',2,6]};
export function remaining(s,t){
  const n=Math.max(0,Math.ceil((t-s.clock)*60)),d=Math.floor(n/1440);
  return (d?d+' д. ':'')+(n>=60?Math.floor(n/60)%24+' ч. ':'')+(n%60)+' мин.';
}
export function deadlines(s){
  const t=s.town;
  return [[s.ferry.deadline,'Паром без рулевого',s.ferry.alarm||s.ferry.purified?'Руту заберёт дозор':'Паром унесёт в туман'],[t.deadline,'Налёт на лесопилку','Налётчики сожгут лесопилку'],[t.huntBy,'Сухой утопленник','Март сбежит с мукой']].filter(v=>v[0]).sort((a,b)=>a[0]-b[0]);
}
function report(s,text,say){log(s,date(s.clock)+' · '+text);say(text)}
export function startRaid(s,say){
  if(s.town.mill!=='idle')return;
  s.town.mill='siege';s.town.deadline=s.clock+72;
  report(s,'Три дня на спасение лесопилки. К западу от Заводи засели трое налётчиков.',say);
}
export function startHunt(s){
  if(s.flags.hunt||s.flags.huntLost||s.flags.bowFromMart)return;
  s.flags.hunt=true;s.town.huntBy=s.clock+48;
  log(s,'За два дня найду муку и вернусь к Марту. Начну со следов на переправе.');
}
export function settleRaid(s,say){
  if(s.town.mill!=='siege'||s.foes.some(e=>e.raid&&e.hp>0))return;
  Object.assign(s.town,{mill:'cleared',deadline:0,boards:0});
  s.flags.savedMill=true;
  report(s,'Лесопилка свободна. Сообщите Северу или Доре в Заводи.',say);
}
export function order(s,key,say){
  if(!Object.hasOwn(goods,key))return;
  const t=s.town,[name,boards,price]=goods[key];
  if(t.mill!=='work'||t.order||s.flags['made_'+key]||t.boards<boards||s.coins<price)return;
  t.boards-=boards;s.coins-=price;t.order=key;t.delivery=nextHour(s.clock,6);
  report(s,name+' · Дора доставит заказ на рассвете.',say);
}
function dawn(s,say){
  const t=s.town,f=s.flags;
  if(t.mill!=='work')return;
  t.stock=Math.min(8,(t.stock||0)+(f.rescued?3:2));
  t.boards=Math.min(8,t.boards+(f.rescued?3:2));
  if(t.tower<2){
    t.tower++;
    report(s,t.tower===1?'У моста подняли леса. Завтра дозор сможет заступить на вышку.':'Готова дозорная вышка. Стража защищает переправу от нежити.',say);
  }
  if(t.order&&t.delivery<=s.clock){
    const key=t.order;
    f['made_'+key]=true;
    if(key==='bow')f.bow=true;
    report(s,'Доставлен заказ · '+goods[key][0]+(key==='bow'?' (+7 к урону)':' (тревога растёт вдвое медленнее)'),say);
    t.order='';t.delivery=0;
  }
}
export function advance(s,hours,say=()=>{},fixed=false){
  if(!(hours>0)||!Number.isFinite(hours))return;
  const t=s.town;
  let until=s.clock+hours;
  // The volunteers give up the first hour of each new day. Rest uses an
  // absolute wake-up time, while travel and walking take elapsed hours.
  if(!fixed&&s.flags.end==='share'){
    const midnight=nextHour(s.clock,0);
    if(until>=midnight)until+=1+Math.floor((until-midnight)/23);
  }
  if(!onWatch(s)&&!t.deadline&&!t.huntBy&&!t.finish&&hours<1&&until<nextHour(s.clock,6)){s.clock=until;return}
  while(s.clock<until){
    const morning=nextHour(s.clock,6);
    s.clock=Math.min(until,morning,s.ferry.deadline||Infinity,t.deadline||Infinity,t.huntBy||Infinity,t.finish||Infinity);
    if(onWatch(s)&&s.clock>=s.ferry.deadline)expireFerry(s,say);
    if(t.deadline&&s.clock>=t.deadline){
      t.mill='burnt';t.deadline=0;s.trust--;s.flags.millLost=true;
      for(const e of s.foes)if(e.raid){e.hp=0;e.wind=0}
      if(s.foes[s.lock]?.raid)s.lock=-1;
      report(s,'Лесопилка сгорела. Налётчики ушли. Поговорите с Дорой у мельницы о восстановлении.',say);
    }
    if(t.huntBy&&s.clock>=t.huntBy){
      t.huntBy=0;s.flags.huntLost=true;s.trust--;
      report(s,'Март ушёл на южную заставу с мукой. Еда подорожала. Лук можно заказать на лесопилке.',say);
    }
    if(s.clock===morning)dawn(s,say);
    if(t.finish&&s.clock>=t.finish){
      const starting=t.mill==='staffing';
      t.mill='work';t.finish=0;t.boards=starting?2:1;
      if(starting&&hours>=1)delete s.residents.worker;
      report(s,'Дора открыла новую лесопилку. Стройка в Заводи начнётся на рассвете.',say);
    }
  }
}

export const condition=s=>s.mind>=80?'На грани':s.mind>=55?'Видения':s.mind>=25?'Шёпот':'Спокойствие';
export function disturb(s,n,say=()=>{}){
  const f=s.flags,old=condition(s);
  s.mind=Math.min(100,s.mind+Math.ceil(n*(f.made_charm?.5:1)));
  if(s.mind>=40&&!f.whispers){
    f.whispers=true;report(s,'Стучат из-под земли. Во сне у костра можно узнать, кто зовёт на помощь.',say);
  }else if(old!==condition(s))say(condition(s)+' · Тревога '+s.mind+'/100');
}
export function haunting(s,fx){
  if(s.mind<25||s.seconds<(s.nextWhisper||0))return;
  const n=s.whisperCount=(s.whisperCount||0)+1;
  s.nextWhisper=s.seconds+(s.mind>=80?27:50);
  const a=s.yaw+Math.sin(n*12)*.41,d=s.mind>=80?6:11;
  if(s.mind>=55)s.vision={x:s.x+Math.sin(a)*d,z:s.z-Math.cos(a)*d,until:s.seconds+3.1};
  fx('omen',s.flags.whispers&&!s.flags.clue&&n%3===1?'Три удара снизу. «Скажи Доре, я здесь…»':
    ['«Ты опять уснул на посту».','Слышно, как кто-то идёт вровень с вами.','«Не оборачивайся. За тобой твой след».','«Через триста лет здесь будет снег».'][n%4],s.mind>=55?3:1);
}
export const sleepDream=s=>s.flags.lit&&!s.flags.signal?'ferry':s.flags.whispers&&!s.flags.clue?'well':'';
export const dreamInfo={
  ferry:{name:'Последний паром',place:'Арден  ·  Северная стена',line:'«Два свистка с крыши. Руан кричит сквозь снег. «Яр у руля! Только один рейс. За кем послать паром?»»',left:'Лазарет',right:'Застава'},
  siege:{name:'Небо без утра',place:'Арден  ·  Три дня спустя',line:'«Это Урса! Вестник тащит нас в ночь. Бей светом по его короне или освети мне спуск!»',left:'Корона Вестника',right:'Тропа Урсы'},
  well:{name:'Три удара',place:'Сон плотника',line:'«Дора! Слышишь? Третий раз стучу. Верёвка на дне… Найди, откуда идёт звук».',left:'Стук под камнем',right:'Звон вдалеке'}
};
export function dream(s,id){
  s.dream={id,x:0,z:10,yaw:0,pitch:.055,time:0};
  s.lock=-1;s.arrows=[];s.vision=null;s.ominousAt=0;
}
export function rest(s,h,say=()=>{}){
  if(s.dream)return;
  const id=sleepDream(s);
  if(onWatch(s)&&sleepUntil(s,h)<s.ferry.deadline)expireFerry(s,say);
  advance(s,sleepUntil(s,h)-s.clock,say,true);
  s.hp=100;s.energy=100+3*Math.floor(s.xp/100)+(s.flags.boots?12:0);s.motion=s.strike=null;s.shield=s.wardTime=s.guardTime=s.charge=s.riposte=0;
  s.mind=Math.max(0,s.mind-55);s.vision=null;s.ominousAt=0;s.nextWhisper=s.seconds+40;
  for(const p of Object.values(s.party))p.cool=0;
  if(id)dream(s,id);
  say(date(s.clock)+' · Вы отдохнули');
}
export const beacons=[{x:-3.5,z:-5.5,key:'left'},{x:3.5,z:-5.5,key:'right'}];
export const atFlame=d=>beacons.find(p=>Math.hypot(p.x-d.x,p.z-d.z)<2.35);
export function stepDream(d,input,dt){
  d.time+=dt;
  if(d.scoped||d.phase==='echo')return;
  const speed=input.run?6.6:4.15;
  const x=Math.min(5.35,Math.max(-5.35,d.x+input.x*speed*dt)),z=Math.min(12.4,Math.max(-7.3,d.z+input.z*speed*dt));
  if(!beacons.some(p=>Math.hypot(p.x-x,p.z-z)<.98)){d.x=x;d.z=z}
}
export function wake(s,side,say=()=>{}){
  if(!s.dream||s.dream.id==='vigil'||atFlame(s.dream)?.key!==side)return;
  const id=s.dream.id,f=s.flags,left=side==='left';
  let note;
  if(id==='ferry'){
    f.signal=left?'infirmary':'patrol';
    note=left?'Паром ушёл за ранеными. У костра сидит Мира из моего сна. За восточной переправой на дороге стоит раненый рыцарь.':
      'Паром ушёл к заставе. Дозорный Дан из моего сна встречает путников у переправы. Восточнее на дороге лежит рыцарь.';
    if(!left)for(const e of s.foes)if(e.kind==='dead'&&e.homeX>100&&e.homeZ>0)e.hp=Math.min(e.hp,24);
    disturb(s,16);
  }else if(id==='siege'){
    f.oak=true;f.beacon=left?'crown':'path';
    if(left){const boss=s.foes.at(-1);boss.hp=Math.min(boss.hp,105);boss.max=105}
    else f.rune3=true;
    note=left?'Корона раскололась. Вестник ослаб. Урса осталась в Ардене, но её тень ждёт у Трёх Вёсел.':
      'Урса перешла в наше время. Восточная вязь горит. Ищите Урсу в стане Трёх Вёсел.';
    disturb(s,28);
  }else{
    if(!left){s.dream.line='«Не звон! Камень. Слева от тебя. Помоги мне…»';return}
    f.clue=true;
    note='На стенке колодца знак плотника. Спасти Саву можно у Зеркального колодца, к юго-востоку от Заводи.';
  }
  s.dream=null;s.nextWhisper=s.seconds+38;
  log(s,note);say(note);return note;
}
