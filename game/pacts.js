// Two independent trails. Both witnesses remember what the traveller did
// and stock their stall only once the road has been opened.
import {keepers} from './ranges.js';
import {gainExperience,relate} from './life.js';
import {log,train} from './world.js';

export const requests={amar:'vodyanoy',keel:'vodyanoy',sayana:'leshy',bridle:'leshy'};
const accounts={
  amar:[
    "Я Амар, из Медных Гаваней. У меня к тебе просьба. Без свидетелей.",
    "Соляную ладью вынесло на мель у восточной излучины. На носу вырезано имя моего сына. Я сам вчера выстругал тот нос. Доска была чистая.",
    "Сын сейчас за тысячу вёрст отсюда. Спит, поди. Сбегай к излучине, сотри имя. Пока река не поняла, кого звать.",
    "Соль возьми. Если услышишь стук изнутри, посоли доску. У нас так просят воду вернуть долг.",
    "На дне ведут счёт живым? Я-то думал, им хватает мёртвых. Что тебе за это дать?",
    "Я узнал почерк сына. Он всегда пишет последнюю букву задом наперёд.",
    "С утра открыл лавку. Первую соль отдал Раде. Теперь у неё хоть есть чем солить похлёбку.",
    "Погоди. Тот, кто вырезал имя, оставил под ним девять точек. Как думаешь, что он считал?"
],
  sayana:[
    "Осторожнее с кобылой. Она второй день не даёт к себе подойти.",
    "Меня зовут Саяна. Я привела сюда зимний обоз. За проход через лес отдала хозяину рощи узду старого коня.",
    "Сегодня конь вернулся. Стоял возле костра. Белый от инея. А ведь я его схоронила три зимы назад.",
    "Ищи рябину на западной развилке. Я повесила узду на сук. Никто не смеет вбивать железо в живое дерево.",
    "Так это гвозди ему спать мешали? Погляди на кобылу. Подошла. Значит, старик наконец ушёл.",
    "Уздечку оставь себе. Я заказывала дорогу для живых. Воевать с лесом не просила.",
    "Девять зарубок под уздой. Кто-то уже шёл по нашим следам. И знал, что мы сделаем завтра.",
    "Обоз тронется на рассвете. Если пойдёшь к заставе, тебе там дадут сменную пару сапог."
]
};
const complete=p=>p==='slain'||p==='spared';
export const settled=(f,id)=>f[id]==='done';
export function opportunity(s,id){
  const k=requests[id],p=keepers[k],v=s.flags[k];
  if(!p||v==='done')return '';
  return p.owner===id?!v?'!':complete(v)?'?':'':v==='omen'||v==='seek'?'!':'';
}
export const pactTitle=k=>k==='leshy'?'Бубенцы под инеем':'Имя на борту';
export function pactGoal(s,k){
  if(!Object.hasOwn(keepers,k))return null;
  const p=keepers[k],forest=k==='leshy',v=s.flags[k];
  if(v==='done')return null;
  if(!v)return [pactTitle(k),forest?'Поговорите с Саяной у южной изгороди':'Найдите Амара на восточном торгу',p.owner];
  if(complete(v))return [pactTitle(k),forest?'Вернитесь к Саяне':'Расскажите Амару о ладье',p.owner];
  if(v==='wrath')return [pactTitle(k),forest?'Остановите хозяина развилки':'Одолейте водяного у излучины',k];
  if(v==='omen')return [pactTitle(k),forest?'Снимите узду. Для мира уберите оружие [H]':'Осмотрите борт. Для мира уберите оружие [H]',p.id];
  return [pactTitle(k),forest?'Ищите рябину на западной развилке':'Спуститесь к ладье на восточной излучине',p.id];
}
export function conclusion(s,k){
  const f=s.flags;
  if(k==='leshy')return f.grovePact?'Леший отпустил коня. '+(f.caravanBoots?'Сапоги забраны.':'У Оста на заставе ждут сапоги.'):'Обоз прошёл. Посланница помнит гибель лешего.';
  return f.fordPact?'Водяной вернул имя. У Амара можно обменять траву на зелье.':'Долг оплачен. На берег вынесло доску с девятью зарубками.';
}
export function gift(s,add,say){
  if(s.flags.leshy!=='done'||!s.flags.grovePact||s.flags.caravanBoots)return;
  add(s.flags.boots?'Забрать у обоза запас кожи  ·  +2':'Забрать дорожные сапоги Саяны  ·  +12 сил',()=>{
    if(s.flags.caravanBoots)return;
    s.flags.caravanBoots=true;
    if(s.flags.boots){s.leather+=2;say('Кожа для починки · +2')}
    else{s.flags.boots=true;s.energy+=12;say('Дорожные сапоги · +12 к запасу сил')}
    log(s,'На заставе меня ждал подарок Саяны. В бумагу вложена прядь белого конского волоса.');
  });
}
function investigate(s,k,add,say){
  const f=s.flags,forest=k==='leshy',v=f[k];
  if(!v)return forest?'На голом суку висит старая узда. К седельному ремню привязана печать Степного союза. У южной изгороди Заводи стоит кобыла с такой же печатью.':
    'Из подмоченных тюков сыплется белая соль. На ткани знак Медных Гаваней. Такой же знак у купца на восточном торгу в Заводи.';
  if(v==='wrath')return forest?'Птицы разом смолкли. Слышно, как скрипят суставы у деревьев.':'Под водой стучат во все борта сразу.';
  if(complete(v)||v==='done')return forest?'Вокруг рябины только одна дорожка следов. Ведёт сюда.':'По доске ползут капли. Стоит отвернуться, и они собираются в буквы.';
  const words=forest?'Кто-то прибил уздечку прямо к живому стволу. Под каждым из девяти гвоздей выступила смола. Дерево дышит. В траве звенят бубенцы.':
    'На носу вырезано «Самир». Последняя буква смотрит в другую сторону. Кто-то снизу отстукивает по доске девять раз. Под ней застрял кошель с медью.';
  add(s.sheathed?(forest?'Вынуть гвозди и обвязать раны ремнём':'Смыть имя солью Амара и вернуть кошель реке'):'Для мирного решения уберите оружие [H]',()=>{
    if(!s.sheathed||!['omen','seek'].includes(f[k]))return;
    f[k]='spared';f[forest?'grovePact':'fordPact']=true;
    s.mind=Math.max(0,s.mind-5);
    train(s,'voice',3,say);gainExperience(s,42);
    log(s,forest?'Последний гвоздь упал в траву. Конь ударил копытом у моего плеча. Когда я обернулся, от него остался иней на рукаве.':'Соль потемнела. Кошель провалился сквозь дно, и вода слизала имя с доски. Девять раз ударило снизу.');
    say((forest?'Лес снова дышит':'Река вернула имя')+' · +42 опыта');
    return 'quiet';
  },!s.sheathed);
  add(forest?'Разрубить ремень и забрать узду  ·  бой':'Забрать медь из-под доски  ·  бой',()=>{
    if(!['omen','seek'].includes(f[k]))return;
    f[k]='wrath';
    const foe=s.foes.find(e=>e.species===k);
    if(foe){foe.risen??=s.seconds;foe.cooldown=1.28;foe.face=Math.atan2(s.x-foe.x,s.z-foe.z)}
    if(forest)s.leather+=2;else s.coins+=9;
    log(s,forest?'Остатки ремня дёрнулись, словно жилы. Из-за рябины вышел хозяин развилки.':'Пока пересчитывал медь, на доске появилась ещё одна буква. Водяной вышел за долгом.');
    say(forest?'Хозяин развилки идёт за вами':'Водяной требует уплаты');
  });
  return words;
}
export function guest(s,id,page,add,say){
  const k=requests[id],p=keepers[k],f=s.flags,forest=k==='leshy',v=f[k];
  if(p.id===id){
    if(page==='quiet')return forest?'За спиной вздохнул конь. На рукаве проступил иней. Бубенцы один за другим стихли. На месте ссадин остались девять светлых зарубок.':
       'Кошель провалился сквозь дно. С ним ушло и имя. Река вынесла в ладонь девять крошечных щепок, тёплых, как угли.';
    return investigate(s,k,add,say);
  }
  const lines=accounts[id];
  if(!v){
    if(!page){
      add(forest?'Что случилось с лошадью?':'Слушаю. Откуда вы приехали?',()=>'story');
      return lines[0];
    }
    if(page==='story'){
      add(forest?'Ты хочешь вернуть узду?':'Что за имя на доске?',()=>'name');
      return lines[1];
    }
    add(forest?'Проверить рябину на развилке':'Стереть имя с борта ладьи',()=>{
      if(f[k])return;
      f[k]='seek';
      log(s,forest?'Конь Саяны вернулся из мёртвых. На развилке к западу от Заводи надо осмотреть узду на рябине.':'На ладье Амара чьей-то рукой вырезано имя его сына. Купец дал мне щепоть соли. Ладью прибило на восточной излучине.');
      return 'road';
    });
    return lines[2];
  }
  if(v==='done'){
    if(forest)return f.grovePact?lines[7]:lines[5];
    if(f.fordPact)add('Обменять синецвет на зелье  ·  1 за 1',()=>{
      if(s.herb>0){s.herb--;s.potion++;say('Зелье · +1')}
    },!s.herb);
    return f.fordPact?lines[6]:lines[7];
  }
  if(complete(v)){
    const peace=v==='spared';
    if(page==='nicks'){
      add(peace?'Скрепить договор  ·  +24 монеты':'Забрать плату  ·  +16 монет',()=>{
        if(!complete(f[k]))return;
        f[k]='done';
        s.coins+=peace?24:16;
        relate(s,id,peace?3:1,peace?'Сохранил договор с хозяином места':'Открыл дорогу силой');
        gainExperience(s,25);
        log(s,conclusion(s,k));
        if(f.leshy==='done'&&f.vodyanoy==='done'){
          log(s,'Девять зарубок на коре и на чужой ладье. Я приложил их к карте Заводи. Над рёбрами домов проступили улицы Ардена.');
          f.traceCity=true;
        }
        say((peace?'+24':'+16')+' монет · +25 опыта');
        return 'paid';
      });
      return lines[forest?6:7];
    }
    add('Рассказать о девяти зарубках',()=>'nicks');
    return lines[peace?4:5];
  }
  return lines[3];
}
