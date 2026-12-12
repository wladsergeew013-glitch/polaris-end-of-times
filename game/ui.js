import {mailGoal,secured,trespass,threats} from './letter.js';
import {oathGoal,passes,post,glass,watchLine,watchPrompt} from './vigil.js';
import {onWatch,lampTarget,ferryNote,ferryGoal} from './ferry.js';
import {equipment,owned,tutorial} from './loadout.js';
import {xpLevel,mood} from './life.js';
import {speciesName,stamina} from './world.js';
import {paper} from './paper.js';
import {act,condition,hour,deadlines,millNames,remaining,goods,date,night,beacons,atFlame,dreamInfo} from './cycle.js';
import {skins,hairs,cloths} from './art.js';
import {modes} from './world.js';
import {objects,people,companions,visibleNPC,visibleObject,npcAt,sites,object,region,regions,goal,target,skillNames,level,dist,clamp,active} from './world.js';
export const $=id=>document.getElementById(id);
export const escapeText=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const icon=name=>'<svg class="'+(name==='bell'?'crest':'icon')+'"><use href="#'+name+'"/></svg>';
export const gem='<i class="gem"></i>';
export const rule='<div class="rule"></div>';
export const button=(key,label,cls='',off=false)=>'<button data-do="'+key+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
export const headings=(small,big)=>'<div class="row split"><div><div class="eyebrow">'+small+'</div><h2>'+big+'</h2></div>'+button('close','×','close')+'</div>';
export const time=hour;
export const bar=(n,cls='')=>'<div class="bar '+cls+'"><i style="width:'+n+'%"></i></div>';
export const defaults={name:'Рен',skin:0,hair:1,body:0,style:0,cloth:0,face:2,race:0};
const options={race:['Народ','Человек','Эльф','Гном'],body:['Сложение','Крепкое','Изящное'],face:['Лицо','Мягкие черты','Шрамы','Борода'],style:['Причёска','Ветер','Длинные','Узел']};
const palette={skin:['Тон кожи',skins],hair:['Волосы',hairs],cloth:['Цвет плаща',cloths]};
export function editorHTML(h,latest,preview=true){
  const field=(title,value)=>'<div class="field"><span>'+title+'</span><div class="value">'+value+'</div></div>';
  const fields=Object.entries(options).map(([k,[title,...list]])=>field(title,button('prev-'+k,'‹')+list[h[k]]+button('next-'+k,'›'))).join('');
  const colors=Object.entries(palette).map(([k,[title,arr]])=>field(title,arr.map((c,i)=>'<button aria-label="'+title+' '+(i+1)+'" style="background-color:#'+c.toString(16).padStart(6,'0')+'" data-do="'+k+'-'+i+'" class="sw '+(h[k]===i?'chosen':'')+'"></button>').join(''))).join('');
  $('editor').innerHTML=`<div class="brand"><h1>Полярис</h1><div class="eyebrow subtitle">Конец времён</div><div class="episode">Акт I  ·  ${act}</div></div>
    <div class="turn"><div class="row">${button('left','‹')} Повернуть героя ${button('right','›')}</div></div>
    <div class="frame"><div class="heading">${icon('bell')}<div><div class="eyebrow">Новая история</div><h2>Создание героя</h2></div></div>${rule}
    <label class="eyebrow" for="name">Имя героя</label>
    <div class="row editorName"><input id="name" maxlength="24" autocomplete="off" spellcheck="false" value="${escapeText(h.name)}">${button('random',icon('dice'))}</div>
    ${fields}${colors}${rule}<footer>
    <small>Класс не нужен. Вы учитесь тому, что делаете.</small>
    <button class="primary" data-do="start" id="start">Начать путешествие　›</button>
    ${latest?button('continue','Продолжить  ·  '+escapeText(latest.state.hero.name)) : ''}
    <div class="row split">${preview?'<small>Пробная игра без сохранений</small>':button('load','Сохранения','plain')}${button('quit','Выход','plain')}</div></footer></div>`;
}
export function changeHero(h,key){
  const [k,v]=key.split('-');
  if(k==='random'){
    for(let id in options)h[id]=Math.floor(Math.random()*(options[id].length-1));
    for(let id in palette)h[id]=Math.floor(Math.random()*6);
  }else if(options[v]){let n=options[v].length-1;h[v]=(h[v]+(k==='prev'?-1:1)+n)%n}
  else if(palette[k])h[k]=+v;
}
export function guide(s,track){
  if(track==='mail'){
    const letter=mailGoal(s);
    if(letter&&!letter[2])return ['Письмо накануне',letter[0],letter[1]];
  }
  if(track==='breach'&&trespass(s.flags)&&threats(s).length)return ['Следы у калитки','Лазутчики на северной дороге · осталось '+threats(s).length,'breach'];
  if(track==='oath'&&oathGoal(s))return oathGoal(s);
  if(track==='ferry'){
    if(ferryGoal(s))return ferryGoal(s);
    if(s.ferry.phase==='lost'&&!s.flags.tagRead)return ['У самой воды','Осмотрите отмель к востоку от фонаря','tag'];
    if(['clinic','watch'].includes(s.ferry.phase)&&!s.party.ruta)return ['Рута',s.ferry.phase==='clinic'?'Перевязочная у «Двух щук»':'Поговорите с лекаркой','ruta'];
  }
  if(!track&&tutorial(s)&&!onWatch(s))return tutorial(s);
  if(track?.startsWith('seen:')&&s.contacts[track.slice(5)])return ['Последняя встреча',people[track.slice(5)].name+' · '+date(s.contacts[track.slice(5)].at),track];
  let [title,line,id]=goal(s);
  if(track==='sawmill'){
    const status=s.town.mill;
    return [millNames[status],status==='siege'?'Победите налётчиков  ·  '+remaining(s,s.town.deadline):status==='work'?'Заказы и доски на западной дороге':'Поговорите с Дорой у мельницы',status==='siege'||status==='work'?'mill':'dora'];
  }
  if(track==='sleeper'&&!s.flags.rescued)return ['Три удара',s.flags.clue?'Спасите плотника у колодца':'Поспите у костра',s.flags.clue?'mirror':'fire'];
  if(track==='hunt'&&!s.flags.bowFromMart&&!s.flags.huntLost){
    const clue=!s.flags.hunt||s.flags.den?'folk1':s.flags.tracks?'den':'tracks';
    return ['Сухой утопленник',clue==='folk1'?'Поговорите с Мартом':object(clue).name,clue];
  }
  if(track&&target(s,track)){
    title='Выбранная метка';line=people[track]?.name||target(s,track).name;id=track;
  }
  return [title,line,id];
}

export function hud(s,render,nearby,track){
  $('vignette').classList.toggle('fear',s.mind>=55&&!s.dream);
  if(s.dream)return dreamHud(s,render);
  $('hud').classList.remove('dream','watch','scope');
  const [title,line,id]=guide(s,track),dest=target(s,id),d=dist(s,dest),bearing=Math.atan2(dest.x-s.x,s.z-dest.z);
  const delta=a=>Math.atan2(Math.sin(a-s.yaw),Math.cos(a-s.yaw));
  const diff=delta(bearing);
  const all=Object.keys(s.party);
  $('status').innerHTML=`<div class="row split name">${escapeText(s.hero.name)} <small>${Math.ceil(s.hp)} / 100</small></div>
    ${bar(s.hp)}${bar(s.energy*100/stamina(s),'energy')}<div class="crew">${all.length?all.map(p=>people[p].name).join(' · '):region(s)}</div>
    <div class="clock">${night(s.clock)?'☾':'☀'}　${date(s.clock)} · Ур. ${xpLevel(s)}</div>
    ${s.mind?'<div class="sanity">'+condition(s)+' · '+s.mind+'%'+bar(s.mind,'mind')+'</div>':''}`;
  const urgent=deadlines(s)[0];
  $('quest').innerHTML=`<h3>${title}　${gem}</h3><p>${line}</p>`+(urgent&&urgent[0]-s.clock<=12?'<small class="urgent">⌛ '+urgent[1]+' · '+remaining(s,urgent[0])+'</small>':'');
  let ticks=['С','В','Ю','З'].map((letter,i)=>{
    const x=50+delta(i*Math.PI/2)*38;return x<0||x>100?'':'<span style="left:'+x+'%">'+letter+'</span>'
  }).join('');
  $('compassBar').innerHTML=`<div class="track">${ticks}<i style="left:${clamp(50+diff*38,1,99)}%"></i></div>${diff<-.57?'‹　':''}${Math.ceil(d)} м${diff>.57?'　›':''}`;
  let labels=[];
  function label(p,h,html,css=''){
    const a=render.project(p,h);
    if(a)labels.push('<div class="'+css+'" style="left:'+a[0].toFixed(1)+'px;top:'+a[1].toFixed(1)+'px">'+html+'</div>');
  }
  for(const [k,p] of Object.entries(people)){
    if(!visibleNPC(s,k))continue;
    const pos=npcAt(s,k),range=dist(pos,s);
    if(range<10.5&&!s.party[k])label(pos,['bren','veya'].includes(k)?1.74:2.27,(k===id?'<div class="marker">◆</div>':'')+p.name+(range<3.6&&pos.activity&&pos.activity!=='Прислушивается'?'<br><small>'+pos.activity+'</small>':''),k==='ork'&&!s.flags.alliance?'':'friend');
  }
  const raise=onWatch(s)&&s.ferry.phase!=='defence';
  if(raise){
    if(!s.ferry.alarm&&dist(s,object('watchbell'))<17)label(object('watchbell'),2.96,'Позвать дозор','signal');
    if(dist(s,object('winch'))<17&&dist(s,object('winch'))>2.55)label(object('winch'),1.64,'Лебёдка','signal');
  }
  const fire=lampTarget(s);
  if(fire&&!s.ferry.hauling)label(fire,2.1,s.mode==='spark'?'ЛКМ · Зажечь Искрой':'I · Выберите Искру','prow');
  if(id!=='drowned'&&id!=='breach'&&(d>10.5||!people[id])&&!(id==='winch'&&d<17&&onWatch(s)))label(dest,id==='boss'?4.4:3.1,'◆','marker');
  for(let e of s.foes)if(active(s,e)&&(!e.drowned||s.seconds-s.ferry.moored>.73)&&(dist(e,s)<12||e===s.foes[s.lock]))label(e,e.boss?3.5:e.kind==='beast'?1.66:2.43,(e===s.foes[s.lock]?'◆　':'')+(e.wind>0?'!　':'')+speciesName(e)+(e.slow>0?' ❄':'')+bar(e.hp/e.max*100),'enemy');
  for(let o of objects)if(visibleObject(s,o)&&dist(o,s)<4.4&&!['bell','fire','watchbell','winch','lamp'].includes(o.type))label(o,1.34,'✦');
  $('labels').innerHTML=labels.join('');
  const crank=nearby?.id==='winch'&&raise;
  const call=nearby?.id==='watchbell'&&onWatch(s)&&!s.ferry.alarm;
  const text=crank?(s.swim?'Поднимитесь на настил':s.ferry.phase==='coming'?'Принять трос · '+Math.ceil(7-s.seconds+s.ferry.started)+' с':'Тянуть трос'):call?'Позвать дозор':nearby?.name;
  const actionText=s.ferry.phase==='defence'&&nearby?.id==='winch'?'<kbd>Tab</kbd> Выбрать противника':nearby?'<kbd>'+(crank?'Удерживать E':'E')+'</kbd>'+text+(nearby.options>1&&!s.ferry.hauling?'<small><kbd>T</kbd> сменить</small>':''):'';
  const prompt=s.riposte>0?'Ответный удар!':s.guardTime>0?'Блок':s.charge>0?'Натяжение  '+Math.round(s.charge*100)+' %':nearby?actionText:s.lock>=0?modes[s.mode][0]+'　·　'+Math.round(dist(s,s.foes[s.lock]))+' м':'';
  $('interact').innerHTML=prompt?'<span class="prompt">'+prompt+'</span>'+(crank&&s.ferry.rope>0?bar(s.ferry.rope*100,'energy rope'):''):'';
  const action=(iconId,k,css='',count='')=>'<div class="action '+css+'">'+icon(iconId)+'<b>'+k+'</b><small>'+count+'</small></div>';
  $('actions').innerHTML=s.quick.map((v,i)=>{
    const item=equipment.find(t=>t[0]===v);
    return item?action(item[1],i+1,v===s.mode?'equipped':'',v==='potion'?s.potion:v==='ward'?Math.ceil(s.wardTime)||'':''):'<div class="action empty"><b>'+(i+1)+'</b></div>';
  }).join('')+'<div class="inhand">'+(s.swim?'Вплавь':modes[s.mode][0])+' · I</div>';
  $('tip').innerHTML=s.lock>=0?'<kbd>Tab</kbd> / <kbd>X</kbd> Снять захват<br><kbd>Shift + Tab</kbd> Сменить цель':s.seconds<14?'<kbd>WASD</kbd> Движение　<kbd>Мышь</kbd> Обзор<br><kbd>E</kbd> Действие　<kbd>F1</kbd> Управление':'<kbd>M</kbd> Карта　<kbd>J</kbd> Журнал<br><kbd>I</kbd> Инвентарь　<kbd>Esc</kbd> Меню';
}
const perks={blade:'Урон ударов',guard:'Экономия сил при блоке',archery:'Урон стрел',echo:'Сила заклинаний и время щита',step:'Экономия сил на бегу',gather:'Двойной сбор с III уровня',craft:'Лечение и выход зелий',voice:'Скидки и доступ к переговорам'};
export function inventory(s){
  const skills=Object.keys(skillNames).map(k=>{
    const v=level(s,k),xp=s.skills[k];
    return '<div class="entry"><div class="row split">'+skillNames[k]+'<span class="gold">'+v+' / 6</span></div>'+bar(v===6?100:(xp-4*(v-1)**2)/(4*(2*v-1))*100,'energy')+'<small>'+perks[k]+'</small></div>';
  }).join('');
  return `<div class="two"><div>${skills}</div><div class="stack" style="align-content:start"><h3>${escapeText(s.hero.name)}</h3>
  <div class="entry">Здоровье　${Math.ceil(s.hp)}　·　Силы　${Math.floor(s.energy)}<br>Уровень ${xpLevel(s)} · Опыт ${s.xp%100} / 100${bar(s.xp%100,'energy')}Доверие жителей　${s.trust}</div>
  <div class="entry">Монеты　${s.coins}　·　Зелья　${s.potion}<br>Медь　${s.ore}　·　Синецвет　${s.herb}</div>
  <div class="entry">Тревога · ${condition(s)}　${s.mind} / 100${bar(s.mind,'mind')}<small>С 25 слышны голоса, с 40 доступен сон плотника, с 55 появляются видения. Сон снимает до 55 тревоги и восстанавливает здоровье и силы.</small></div></div></div>`;
}
export function drawMap(s,track,world){paper($('map'),s,guide(s,track)[2],world)}
function vigilHud(d,render){
  const meet=d.phase==='meet',echo=d.phase==='echo',text=watchPrompt(d);
  $('hud').classList.add('dream','watch');
  $('hud').classList.toggle('scope',!!d.scoped);
  $('hud').style.setProperty('--sleep',echo&&d.result!=='warned'?(d.time-d.sounded)/2.6:String(Math.max(0,1-d.remaining/16)));
  const seconds=Math.ceil(d.remaining);
  const title=meet?'Вахта под Полярисом':echo?(d.result==='warned'?'Ответ с башен':'До смены одна минута'):d.scoped?'Перевал над Арденом':d.read?'Подайте сигнал':'Найдите подзорную трубу';
  const place=meet?'Арден · до первого сна':echo?'Северная стена':'Вахта  ·  '+seconds+' с'+(d.oath&&!d.recalled?'  ·  голос с берега':'');
  $('quest').innerHTML='<div class="eyebrow">'+place+'</div><h3>'+title+'</h3>'+(!meet&&!echo?bar(100*d.remaining/d.duration,seconds<13?'':'energy'):'');
  $('tip').innerHTML='<p>'+watchLine(d)+'</p>'+(echo?'':'<small><kbd>WASD</kbd> Идти　 <kbd>E</kbd> Действие　 <kbd>Esc</kbd> Пауза</small>');
  $('interact').innerHTML=text?'<span class="prompt"><kbd>E</kbd>'+text+'</span>':'';
  const label=(p,str)=>{
    const a=render.dreamProject(p);
    return a?'<div class="signal" style="left:'+a[0]+'px;top:'+a[1]+'px">'+str+'<br>◆</div>':'';
  };
  if(d.scoped){
    const column=k=>'<div class="sector '+k+'">'+passes[k]+'<small>'+(d.enemy===k?'Тёмные силуэты':'Цепочка факелов')+'</small></div>';
    $('labels').innerHTML=column('left')+column('right');
  }else $('labels').innerHTML=echo?'':meet?label(post,'Руан'):!d.read?label(glass,'Подзорная труба'):beacons.map(p=>label(p,passes[p.key])).join('')+label(glass,'Труба');
}
function dreamHud(s,render){
  if(s.dream.id==='vigil')return vigilHud(s.dream,render);
  $('hud').classList.remove('watch','scope');
  const d=s.dream,v=dreamInfo[d.id],flame=atFlame(d);
  $('hud').classList.add('dream');
  $('quest').innerHTML='<div class="eyebrow">'+v.place+'</div><h3>'+v.name+'</h3>';
  $('tip').innerHTML='<p>'+(d.line||v.line)+'</p><small><kbd>WASD</kbd> Подойти к огню　 <kbd>E</kbd> Выбрать　 <kbd>Esc</kbd> Меню</small>';
  $('interact').innerHTML=flame?'<span class="prompt"><kbd>E</kbd>'+v[flame.key]+'</span>':'';
  $('labels').innerHTML=beacons.map(p=>{
    const a=render.dreamProject(p);
    if(!a)return '';
    return '<div class="signal" style="left:'+a[0]+'px;top:'+a[1]+'px">'+v[p.key]+'<br>◆</div>';
  }).join('');
}
function errands(s,track){
  const t=s.town,f=s.flags;
  function task(key,name,desc,done=false){
    return '<div class="errand"><div class="fill"><h3>'+name+'</h3><div>'+desc+'</div></div>'+(done?'':button('track-'+(key===track?'':key),key===track?'Снять метку':'Отслеживать',key===track?'selected':''))+'</div>';
  }
  let html='<div class="row split section"><div class="eyebrow">Акт I · '+act+'</div>'+button('track-','К сюжету',track?'':'selected')+'</div>';
  const raiders=s.foes.filter(e=>e.raid&&e.hp>0).length;
  const desc={
    idle:'Поговорите с Дорой у мельницы. На западе видели налётчиков.',
    siege:'До поджога '+remaining(s,t.deadline)+' · Осталось врагов — '+raiders+'. Опоздаете — придётся восстанавливать лесопилку.',
    burnt:'Рабочие ушли с пепелища. Обсудите восстановление с Дорой.',
    repairs:'Бригада приступила к работе. До открытия '+remaining(s,t.finish)+'.',
    work:(f.millLost?'Отстроена заново. ':'Спасена. ')+'Доски '+t.boards+'/8. '+['Завтра начнут строить вышку.','Подняли леса у моста.','Дозор на вышке охраняет переправу.'][t.tower]+(t.order?' Заказ «'+goods[t.order][0]+'» · '+date(t.delivery):' На лесопилке доступны заказы.')
  };
  const letter=mailGoal(s);
  if(letter)html+=task('mail','Письмо накануне',letter[0],letter[2]);
  if(trespass(f))html+=task('breach','Следы у калитки',threats(s).length?'К северу от моста прошли мёртвые. Осталось лазутчиков — '+threats(s).length+'.':'Северная дорога снова свободна.',!threats(s).length);
  const oath=oathGoal(s);
  if(oath)html+=task('oath',oath[0],oath[1],f.oath);
  if(f.vigil)html+=task('','Вахта под Полярисом',f.comrade?'Гончарный двор выстоял. Можете взять Руана постоянным спутником.':secured(f)?'За стеной погасли окна. В Заводи новый замок выдержал.':'Дозор пропустил мёртвых. В Гончарном дворе темно.',true);
  if(s.ferry.phase!=='idle')html+=task('ferry','Паром без рулевого',ferryNote(s),f.tagRead||s.party.ruta);
  html+=task('sawmill',millNames[t.mill],desc[t.mill]);
  if(f.huntLost)html+=task('','Март уехал','Срок истёк. Еда подорожала. Лук можно заказать у Доры.',true);
  else if(!f.bowFromMart)html+=task('hunt','Сухой утопленник',t.huntBy?'До отъезда Марта '+remaining(s,t.huntBy)+'. Успейте вернуть ему печать.':'Март обещает лук. После принятия заказа у вас двое суток.');
  else html+=task('','Сухой утопленник',f.exposed?'Март лишился работы. Мука возвращена.':'Вы сохранили тайну Марта. Половина муки у его семьи.',true);
  if(f.whispers)html+=task('sleeper','Три удара',f.rescued?'Сава спасён. Работающая лесопилка даёт больше досок.':f.clue?'Спустите верёвку в Зеркальный колодец.':'Ложитесь спать у костра. Во сне ищите источник стука.',f.rescued);
  return html;
}
function bag(s,chosen){
  const items=equipment.filter(v=>owned(s,v[0]));
  const picked=items.find(v=>v[0]===chosen)||items[0];
  const label=i=>i[0]==='blade'?(s.flags.sword?'Кованый клинок':'Ржавый клинок'):i[0]==='bow'&&s.flags.made_bow?'Ясеневый лук':i[2];
  return '<div class="two"><div class="stack">'+items.map(i=>button('item-'+i[0],icon(i[1])+'　'+label(i)+(i[0]==='potion'?' × '+s.potion:'')+(i[0]===s.mode?'　· в руках':''),i===picked?'selected left':'left')).join('')+
    '</div><div><h3>'+label(picked)+'</h3><div class="entry">'+button('use-'+picked[0],picked[0]==='potion'?'Выпить':picked[0]==='ward'?'Применить':'Взять в руки','primary')+'</div><p class="entry">'+(s.flags.armor?'Доспех Заводи · короткий уход':'Поношенная рубаха · кувырок')+'</p>'+
    '<div class="entry">Монеты '+s.coins+'　Медь '+s.ore+'　Шкуры '+s.pelts+'　Синецвет '+s.herb+'</div>'+button('brew','Сварить зелье · 2 цветка','',s.herb<2)+
    '<div class="entry">'+[s.flags.mold?'Литейная форма':'',s.flags.book?'Журнал Лины':'',s.flags.made_charm?'Оберег из рябины':'',s.flags.ost&&!s.flags.mail&&!s.flags.vigil?'Приказ открыть калитку':'',s.flags.tagRead?'Медный жетон':'',s.flags.oath?'Слово для спящего':''].filter(Boolean).join(' · ')+'</div></div></div>'+rule+
    '<div class="eyebrow">Назначить «'+label(picked)+'» на клавишу</div><div class="shortcut">'+s.quick.map((v,i)=>button('bind-'+i,(i+1)+' '+(v?icon(equipment.find(o=>o[0]===v)[1]):'—'),picked[0]===v?'selected':'')).join('')+'</div><small>Выберите предмет, затем ячейку или цифру 1–8. Повторное назначение освобождает ячейку.</small>';
}
function contacts(s){
  const list=Object.entries(s.contacts).sort((a,b)=>b[1].at-a[1].at);
  if(!list.length)return '<p class="entry">Когда вы увидите жителя, здесь останутся его имя и последнее место встречи.</p>';
  return list.map(([k,n])=>'<div class="entry"><h3>'+people[k].name+'　<small>'+(n.met?mood(n.value):'Видели издали')+'</small></h3><small>'+people[k].role+'</small><p>'+n.where+' · '+date(n.at)+'</p><p class="small">'+escapeText(n.events[0]||'')+'</p>'+button('pin-'+k,'На карте','plain')+'</div>').join('');
}
export function book(s,tab,track,world,chosen='blade',side='quests'){
  const atlas=tab==='map'||tab==='journal';
  const tabs=Object.entries(atlas?{map:'Карта  M',journal:'Журнал  J',contacts:'Знакомые'}:{bag:'Инвентарь  I',stats:'Герой',party:'Спутники  P'}).map(([k,v])=>button(k,v,k===(side==='contacts'&&atlas?'contacts':tab)?'selected':'')).join('');
  let contents='';
  if(tab==='bag')contents=bag(s,chosen);
  if(tab==='stats')contents=inventory(s);
  if(atlas){
    const f=s.flags;
    const q=goal(s);
    const filters=world?sites:['fire','ore','herb','dummy','lamp','note'].filter(k=>target(s,k)&&!(k==='note'&&f.note));
    const places='<div class="tabs">'+filters.map(id=>button('track-'+id,world?region(object(id)):target(s,id).name,track===id?'selected':'')).join('')+'</div>';
    const travel='<div class="eyebrow">Открытые камни · переход за час</div><div class="tabs">'+sites.filter(id=>id==='home'||s.flags['visit'+id]).map(id=>button('site-'+id,region(object(id)))).join('')+'</div>';
    const selected=track.startsWith('seen:')?s.contacts[track.slice(5)]:null;
    const pin=selected?'<div class="entry gold">'+people[track.slice(5)].name+' · '+date(selected.at)+'<br>'+selected.where+'　'+button('followPin','К месту встречи')+'</div>':'';
    const quests='<div class="entry"><h3>'+q[0]+'</h3>'+q[1]+'</div>'+errands(s,track);
    contents='<div class="mapwrap"><div><canvas id="map"></canvas><div class="row split">'+button('scale',world?'План Заводи':'Весь регион')+'<small>◆ Нажмите на камень для перехода</small></div></div><div class="maplist">'+pin+
      (side==='contacts'?contacts(s):tab==='journal'?quests+s.journal.map(note=>'<div class="entry">'+escapeText(note)+'</div>').join(''):travel+quests+places)+'</div></div>';
  }
  if(tab==='party'){
    contents='<div class="entry">Один постоянный спутник. '+(s.sortie?'Идёт поход · '+({mill:'Лесопилка',port:'Затопленный порт',north:'Три Весла'}[s.sortie.quest])+'. Добровольцы вернутся домой после задания.':'За общим походом обратитесь к Доре, Руте или Северу.')+'</div>'+
    [...Object.keys(companions),...Object.keys(s.party).filter(k=>!companions[k])].map(id=>{
      const [name,help,flag]=companions[id]||[people[id].name,id==='ruta'?'Перевязывает раны в пути':people[id].role,''];
      return '<div class="entry row split"><div class="fill"><h3>'+name+'</h3><small>'+help+'</small></div>'+(s.party[id]?button('chat-'+id,'Говорить'):'')+
        (s.permanent===id?button('ally-'+id,'Отпустить'):s.party[id]?'<small>Поход</small>':s.flags[flag]?button('pin-'+id,'Найти'):'<small>Нет союза</small>')+'</div>';
    }).join('');
  }
  return headings(region(s)+' · '+date(s.clock),atlas?'Долина Отзвука':tab==='party'?'Спутники':tab==='stats'?'Герой':'Инвентарь')+'<div class="tabs">'+tabs+'</div>'+contents;
}
