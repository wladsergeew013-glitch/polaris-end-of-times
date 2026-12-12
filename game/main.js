import {title,act as episode,atFlame,dreamInfo,wake,stepDream} from './cycle.js';
import {mailGoal,threats} from './letter.js';
import {afterword,beginDuty,command,stepVigil,watchAction,watchPrompt} from './vigil.js';
import {ringWatch,onWatch} from './ferry.js';
import {soundscape} from './ambience.js';
import {markerAt} from './paper.js';
import {assign,use} from './loadout.js';
import {loot} from './life.js';
import {beginSwing,evade,release,object,sites,region,createGame,upgrade,near,tick,attack,potion,brew,ward,endings,clamp,people,travel,lockOn,facing} from './world.js';
import {conversation,gather} from './story.js';
import {view} from './render.js';
import {$,escapeText,icon,button,headings,rule,defaults,editorHTML,changeHero,hud,book,drawMap} from './ui.js';

const native=window.chrome?.webview,keys=new Set();
let game=createGame({...defaults},''),render,appearance={...defaults},angle=-.35;
let editor=true,panel='',entries=[],folder='',track='',talk,partner,held=false,drag=false,mouseX,mouseY;
let last=performance.now(),nextAuto=0,cool=0,swing=0,saveTimer,toastTimer,delay=0,timeOfMusic=0;
let focusId="",hauling=false,ambient;
let muted=false,audio,world=true,right=false,charging=false,pending=null,embedded=false;
let preview=true,chosen='blade',sideTab='quests',voices=true,blood=true;
function voice(id,line){
  if(!muted&&voices&&native)send({cmd:'voice',line:line.replace(/<[^>]+>/g,' '),low:!['lina','rada','alva','dora','veya','mira','vera','ursa','herder','ruta'].includes(id),rate:['bren','sever','ork'].includes(id)?-2:id==='folk1'?1:0});
}
function noise(from,to,life,volume,rough=false){
  if(!audio||muted)return;
  const t=audio.currentTime,src=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=audio.createGain();
  const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*life),audio.sampleRate),data=buf.getChannelData(0);
  let p=0;for(let i=0;i<data.length;i++){
    p+=Math.PI*2*(from*.32+(to-from)*.26*i/data.length)/audio.sampleRate;
    data[i]=(Math.random()*2-1)*(rough?.48:1)+(rough?Math.sin(p+Math.sin(2.4*p)*.6)*.52:0);
  }
  src.buffer=buf;filter.type='bandpass';filter.Q.value=rough?.84:.62;
  filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+life);
  amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(volume,t+life*.18);amp.gain.exponentialRampToValueAtTime(.0001,t+life);
  src.connect(filter);filter.connect(amp);amp.connect(audio.destination);src.start();
}
function say(msg,ms=2700){
  $('toast').textContent=msg;$('toast').style.opacity=1;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,ms);
}
function ping(freq=440,length=.24,type='sine',amp=.045){
  if(!audio||muted)return;
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  osc.frequency.value=freq;osc.type=type;gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(amp,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(t+length+.02);
}
function soundOn(){
  if(!audio){audio=new AudioContext();ambient=soundscape(audio,noise,ping)}
  if(audio.state==='suspended')audio.resume();
}
function music(t){
  if(t<timeOfMusic||!audio||muted)return;
  timeOfMusic=t+3600;
  let notes=[146.83,220,293.66,349.23,329.63,261.63,196,220];
  let f=notes[Math.floor(t/3600)%notes.length];ping(f*.5,4.7,'sine',.027);ping(f*1.5,2.4,'sine',.013);ping(f*2,1.8,'sine',.016);
}
function receive(a){
  if(a.cmd==='list'){
    embedded=!!a.embedded;preview=!!a.preview;
    entries=a.entries.sort((a,b)=>b.date-a.date);folder=a.folder;
    if(editor)paint();
    if(panel==='saves')savesMenu();
  }
  if(a.cmd==='saved'){
    $('saveMark').textContent=a.slot?'✓  Ячейка '+a.slot+' записана':'✓  Автосохранение';
    $('saveMark').style.opacity=1;clearTimeout(saveTimer);saveTimer=setTimeout(()=>$('saveMark').style.opacity=0,1700);
    send({cmd:'list'});
  }
  if(a.cmd==='silent'&&voices){voices=false;say('Голос Windows недоступен. Остались субтитры.')}
  if(a.cmd==='error')say('Ошибка сохранения • '+a.error);
  if(a.cmd==='model')say('Игра открыта в модели • BELLSTOP вернёт чертёж');
}
function send(a){
  if(native)native.postMessage(a);
  else if(a.cmd==='save'||a.cmd==='folder')say('Сохранения на диске доступны в LastBell.exe');
  else if(a.cmd==='fullscreen')document.fullscreenElement?document.exitFullscreen():document.body.requestFullscreen();
}
function save(slot=0){
  if(!preview&&!editor&&game.id){send({cmd:'save',state:game,slot});nextAuto=game.seconds+40}
}
window.flushProgress=()=>save();
function newest(){return entries.find(e=>e.state)}
function paint(){game.hero=appearance;editorHTML(appearance,newest(),preview);render.makeHero(appearance)}
function stop(){
  keys.clear();focusId='';hauling=false;held=drag=right=charging=false;pending=null;game.charge=game.guardTime=0;
  if(document.pointerLockElement)document.exitPointerLock();
}
function display(key,html,size=''){
  stop();send({cmd:'hush'});panel=key;$('modal').className=key==='talk'?'dialog':'';
  $('modal').hidden=!key;$('hud').hidden=editor||!!key;
  $('modal').innerHTML=key?'<section class="frame '+size+'">'+html+'</section>':'';
}
function resume(){display('','');last=performance.now()}
function enter(s){
  upgrade(s);
  s.skills.guard??=0;s.skills.archery??=0;s.arrows??=[];s.mode??='blade';s.lock=-1;s.riposte??=0;s.lastHit??=-5;s.combo??=0;
  editor=false;game=s;track='';chosen=s.mode;sideTab='quests';world=true;cool=swing=0;nextAuto=s.seconds+40;
  render.makeHero(game.hero,s.flags);$('editor').hidden=true;resume();ping(329,1.8);
}
function start(){
  const name=appearance.name.trim();
  if(!name){$('name').focus();return say('Укажите имя героя')}
  const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('');
  enter(createGame({...appearance,name},id));save();
  const line='Я знаю, какая ступень на северной башне скрипит под сапогом. Знаю, как свистит с крыши мой друг Руан. Сегодня на стене я задремал. Открыл глаза — кругом трава по пояс. Незнакомая женщина уверяет, что я вырос в этой деревне.';
  display('intro','<div class="eyebrow">Тихая Заводь　 ·　 Акт I</div><h2>'+episode+'</h2>'+rule+
    '<p class="prose">'+line+'</p><p class="prose">Вы очнулись на обочине. Две монеты, ржавая сталь и чужая рубаха. За плетнём эльф бьёт по соломенному чучелу. Он замечает вас и машет рукой.</p>'+
    '<div class="stack">'+button('begin','Попросить у Элена урок　 ·　 Enter','primary')+button('skip','Сразу к трактиру')+'</div>','intro');
  voice(appearance.body?'lina':'elen',line);
}
function toEditor(){
  $('vignette').classList.remove('fear');
  save();editor=true;appearance={...game.hero};game=createGame(appearance,'');
  angle=-.35;$('editor').hidden=false;resume();paint();
}
function load(e){
  if(!e?.state)return;
  if(!editor&&game.id!==e.id)save();
  enter(structuredClone(e.state));
  if(e.backup)say('Восстановлена резервная копия');
  else $('toast').style.opacity=0;
}
function savesMenu(){
  if(preview)return say('Пробная версия · сохранения отключены');
  const slots=['Автоматически','Ячейка 1','Ячейка 2','Ячейка 3'];
  const list=entries.map((e,i)=>{
    const g=e.state;
    if(!g)return '<div class="entry">Повреждённая ячейка '+e.slot+' · '+e.id+'</div>';
    return '<div class="row split entry"><div><h3>'+escapeText(g.hero.name)+'　<small>'+slots[e.slot]+(e.backup?' · резервная копия':'')+'</small></h3><small>'+new Date(e.date).toLocaleString('ru-RU')+'　·　'+Math.floor(g.seconds/60)+' мин　·　'+(g.flags.end?'Финал':'Акт I')+'</small></div>'+button('load-'+i,'Загрузить')+'</div>';
  }).join('');
  display('saves',headings(title,'Сохранения')+rule+(!editor?'<div class="row split">Записать в '+[1,2,3].map(i=>button('save-'+i,'Ячейку '+i)).join('')+'</div>'+rule:'')+(list||'<p class="entry">Сохранений пока нет. Первая запись появится при начале путешествия.</p>')+
  '<div class="entry"><small>'+escapeText(folder)+'</small></div><div class="row split">'+button('folder','Открыть папку')+button('back','Назад')+'</div>');
}
function pause(){
  display('pause',headings('Акт I  ·  '+episode,title)+rule+'<div class="stack">'+
    button('close','Продолжить','primary')+(preview?'':button('load','Сохранить или загрузить'))+(game.dream?'':button('journal','Журнал и карта'))+
    button('help','Управление')+button('sound','Звук  ·  '+(muted?'выключен':'включён'))+
    button('voices','Диалоги  ·  '+(voices?'с голосом':'только текст'))+button('blood','Кровь  ·  '+(blood?'включена':'выключена'))+
    (game.lock>=0?button('unlock','Снять захват  ·  X'):'')+button('new','Создать другого героя')+button('quit',preview?'Выйти без сохранения':'Сохранить и выйти')+'</div>','narrow');
}
function help(){
  display('help',headings('Справка','Управление')+rule+
    [['W A S D','Идти или плыть, Shift для бега. Пробел — перекат или шаг в доспехах, Shift + пробел — прыжок.'],
    ['Мышь','Щелчок по миру захватывает мышь. Обзор также стрелками, колесо меняет расстояние.'],
    ['E / T','E — действие. У лебёдки удерживайте E. Если рядом несколько целей, T меняет действие.'],['ЛКМ / F','Взмах. С A или D задайте сторону, чередуйте удары для серии. Средняя кнопка — укол.'],
    ['ПКМ','Держать блок с клинком. Точное парирование даёт 1,35 с на ответ.'],
    ['Лук','Зажмите ЛКМ или F, отпустите для выстрела. Лук за заказ Марта или на лесопилке.'],
    ['1 – 8','Назначайте предметы и заклинания в инвентаре. Магии обучают Элен и Альва.'],
    ['Tab / X','Tab захватывает цель, повторно отпускает. X снимает захват, Shift + Tab переключает противников.'],
    ['Q / R','Щит Альвы и зелье здоровья'],['Сон','Костёр у «Двух щук» возвращает силы и снижает тревогу. На стене Ардена подойдите к одному из огней и нажмите E.'],
    ['M / J','Карта и журнал. Выберите открытый путевой камень для перехода. Время в меню стоит.'],['I / P','Инвентарь и спутники'],['F2 / F11','Детализация, полный экран'],['Esc','Освободить мышь, пауза или назад']].map(([key,v])=>'<div class="row entry"><kbd style="min-width:9em">'+key+'</kbd>'+v+'</div>').join('')+button('close','В игру'));
}
function notebook(tab,side='quests'){
  const atlas=tab==='map'||tab==='journal';sideTab=side;
  display(tab,book(game,tab,track,world,chosen,side),atlas?'atlas':'wide');
  if(atlas)drawMap(game,track,world);
}
function dialogue(id,page){
  partner=id;talk=conversation(game,id,page,say);
  const html='<div class="eyebrow">'+talk.role+'</div><h2>'+talk.title+'</h2><p>'+talk.text+'</p><div class="stack">'+
    talk.choices.map(({label,locked},i)=>button('answer-'+i,'<span>'+(i+1)+'</span>'+label,'',locked)).join('')+'</div>';
  display('talk',html);if(people[id])voice(id,talk.text);
}
function answer(i){
  let c=talk?.choices[i];
  if(!c||c.locked)return;
  const result=c.action();
  if(partner==='lamp'&&game.flags.lit||partner==='lina'&&game.flags.told||partner==='ruta'&&game.sortie?.quest==='port'){track='';game.training=false}
  if(partner==='folk1'&&game.flags.hunt)track=game.flags.bowFromMart||game.flags.huntLost?'':'hunt';
  if(track==='oath'&&game.flags.oath||track==='mail'&&mailGoal(game)?.[2])track='';
  if(partner==='ost'&&result==='letter')track='mail';
  if(game.dream){
    ping(98,3);ping(147,3);$('toast').style.opacity=0;
    track='';resume();save();return;
  }
  if(result==='ending'){
    const [title,desc]=endings[game.flags.end];
    display('ending','<div class="eyebrow">Завершён акт I　·　Тайна колокола</div><h2>'+title+'</h2><p class="prose">'+desc+'</p>'+rule+
      '<p class="prose">'+afterword(game.flags)+'</p>'+button('close','Остаться в долине','primary'));
    ping(146,4);ping(220,4);
  }else if(result)dialogue(partner,result);
  else resume();
  save();
}
function signal(){
  const d=game.dream,flame=atFlame(d);
  if(d.id==='vigil'){
    if(!watchPrompt(d))return;
    if(d.phase==='meet'){
      display('command',headings('Северная стена · за час до парома','Руан')+rule+
        '<p class="prose">'+command+'</p><p>После ответа у вас '+d.duration+' с. '+(d.oath?'Знакомый голос даст ещё один шанс.':'В открытом меню время стоит.')+'</p>'+
        '<div class="stack">'+button('stand','Я на посту  ·  E','primary')+button('close','Подожди')+'</div>','narrow');
      voice('ruan',command);return;
    }
    watchAction(game,fx);return;
  }
  if(!flame)return say('Подойдите к одному из двух огней');
  const left=flame.key==='left',v=dreamInfo[d.id];
  const desc=d.id==='ferry'?(left?'Последний паром заберёт Миру и раненых. Дозор останется на заставе.':'Дан и его люди успеют на паром. За ранеными вернуться уже некому.'):
    d.id==='siege'?(left?'Расколоть корону и лишить Вестника части сил. Урса останется за стеной.':'Осветить проход для Урсы. Она зажжёт восточную вязь, но корона Вестника уцелеет.'):left?'Под камнем царапают ногтями. Всмотритесь в ледяное отражение.':'Далёкий звон зовёт вас на сторожевую башню.';
  display('signal',headings(v.name,v[flame.key])+'<p class="prose">'+desc+'</p><div class="stack">'+button('signal-'+flame.key,d.id==='well'?'Прислушаться':'Дать сигнал','primary')+button('close','Отойти')+'</div>','narrow');
}
function focusNear(cycle=false){
  const list=near(game),at=list.findIndex(v=>v.id===focusId);
  if(at<0)focusId='';
  if(!list.length)return;
  const pos=(Math.max(0,at)+Number(cycle))%list.length;
  if(cycle&&list.length>1)focusId=list[pos].id;
  return {...list[pos],options:list.length};
}
function interact(){
  let o=focusNear();focusId='';
  if(!o)return say('Подойдите ближе');
  if(o.id==='watchbell'&&ringWatch(game,fx))return;
  if(o.id==='winch'&&onWatch(game)&&game.ferry.phase!=='defence'){
    if(game.swim)return say('Поднимитесь на настил');
    hauling=true;pending=null;game.lock=-1;return;
  }
  if(o.type==='loot'){loot(game,game.foes[o.index],say);noise(360,120,.32,.13);save()}
  else if(['herb','ore'].includes(o.type)){gather(game,o,say);ping(678);save()}
  else dialogue(o.id);
  if(track===o.id)track='';
}
function fx(kind,p,value){
  if(kind==='glass'){noise(1200,260,.38,.16);return ping(590,.62)}
  if(kind==='lull'){
    voice('mira','Ты в Заводи. Ничего не случилось. Закрой глаза. Я подежурю.');
    ping(110,4,'sine',.085);ping(111.6,4,'sine',.084);return;
  }
  if(kind==='recall'){
    ping(1098,.35);ping(1649,.58);voice(p,value);return;
  }
  if(kind==='speech'){say(people[p].name+'  ·  '+value,4100);return voice(p,value)}
  if(kind==='growl')return p.kind==='dead'?noise(302,103,1.8,.29,true):p.species==='boar'?noise(226,168,.64,.31,true):noise(430,115,1.06,.31,true);
  if(kind==='toll'){
    for(const [hz,vol,len] of [[169,.051,3.8],[343,.061,3.1],[406,.018,2],[742,.026,1.81],[1022,.022,1.3],[1431,.012,.65]])ping(hz,len,'sine',vol);
    noise(1930,230,.16,.17);return;
  }
  if(kind==='ratchet'){noise(1350,370,.145,.32,true);ping(180,.18,'triangle',.06);return}
  if(kind==='surge'){noise(210,1390,1.3,.28);noise(1200,155,.74,.23);return}
  if(kind==='practice')return noise(480,110,.26,.45);
  if(kind==='omen'){
    say(p);ping(73.42,3.8,'sine',.121);ping(148.8,3.4,'sine',.052);
    if(value>1)ping(220,2.4,'triangle',.023);
    return;
  }
  if(kind==='say')return say(p);
  if(kind==='hit'||kind==='hurt'){
    noise(515,80,.23,.49,true);if(blood)render.effect('blood',kind==='hurt'?game:p);
  }
  if(kind==='block'){noise(5200,1100,.29,.26);ping(1567,.51,'triangle',.046)}
  if(kind==='slash')noise(1510,248,.26,.22);
  if(kind==='hurt'){
    $('damage').style.opacity=.94;setTimeout(()=>$('damage').style.opacity=0,210);ping(76,.26,'triangle',.13);
  }else if(kind==='fall'){say('Рада вытащила вас к огню • Потеряно до 3 монет');save()}
  else if(kind==='kill'){
    if(value)say((p.boss?'Вестник повержен':p.raid&&game.town.mill==='work'?'Лесопилка свободна':'Победа')+'  ·  +'+value+' опыта  ·  E обыскать');
    if(p.kind==='dead')noise(286,75,1.1,.35,true);
    save();
  }
  else if(['slash','arrow','spark','frost','chain'].includes(kind)){render.effect(kind,game,p,value);ping(kind==='slash'?174:kind==='arrow'?231:614,.19,'triangle')}
  else if(kind==='ally'||kind==='link')render.effect(kind,value,p);
  else {render.effect(kind,p);if(kind==='hit')ping(107,.15,'triangle');if(kind==='heal'||kind==='block')ping(784,.43)}
}
function act(key){
  ping(382,.088,'sine',.019);
  if(key==='close')return resume();
  if(key==='begin'||key==='skip'){
    game.training=key==='begin';resume();
    if(game.training){voice('elen','Сначала покажи, как ты держишь клинок. Ударь по чучелу.');say('WASD · к соломенному чучелу слева')}
    else say('Узнайте у Рады, найдётся ли работа');
    return;
  }
  if(key==='stand'&&game.dream&&beginDuty(game.dream)){resume();ping(146,2.4);return}
  if(key==='voices'){voices=!voices;return pause()}
  if(key==='blood'){blood=!blood;return pause()}
  if(key==='unlock'){unlock();return resume()}
  if(key.startsWith('signal-')&&game.dream){
    const note=wake(game,key.slice(7));
    ping(392,2);save();
    if(note)display('wake',headings('Пробуждение','Долина Отзвука')+'<p class="prose">'+note+'</p>'+button('close','Продолжить','primary'),'narrow');
    else resume();
    return;
  }
  if(key==='back')return editor?resume():pause();
  if(key==='quit'){save();send({cmd:'quit'});return}
  if(key==='start')return start();
  if(key==='load'){savesMenu();send({cmd:'list'});return}
  if(key==='continue'&&!preview)return load(newest());
  if(key==='folder')return send({cmd:'folder'});
  if(key.startsWith('load-'))return load(entries[+key.slice(5)]);
  if(key.startsWith('save-')){
    const i=+key.slice(5);
    if(entries.some(e=>e.id===game.id&&e.slot===i))return display('replace',headings('Сохранения','Заменить ячейку '+i+'?')+rule+'<div class="row">'+button('write-'+i,'Записать','primary')+button('load','Отмена')+'</div>','narrow');
    save(i);return;
  }
  if(key.startsWith('write-')){save(+key.slice(6));return savesMenu()}
  if(editor){
    if(key==='left'||key==='right'){angle+=key==='left'?-.42:.42;return}
    changeHero(appearance,key);paint();return;
  }
  if(key==='new')return toEditor();
  if(key==='help')return help();
  if(key.startsWith('chat-'))return dialogue(key.slice(5));
  if(key==='followPin')return resume();
  if(key==='scale'){world=!world;return notebook(panel,sideTab)}
  if(key==='contacts')return notebook('map','contacts');
  if(key.startsWith('pin-')){
    const id=key.slice(4),n=game.contacts[id];
    if(!n)return say('Вы ещё не встречались');
    track='seen:'+id;world=Math.abs(n.x)>48||Math.abs(n.z+4)>40;return notebook('map','contacts');
  }
  if(key.startsWith('item-')){chosen=key.slice(5);return notebook('bag')}
  if(key.startsWith('use-')){use(game,key.slice(4),say);return resume()}
  if(key.startsWith('bind-')){
    const i=+key.slice(5);
    if(game.quick[i]===chosen)game.quick[i]=null;else assign(game,chosen,i);
    return notebook('bag');
  }
  if(key.startsWith('site-')){
    const id=key.slice(5);
    if(!sites.includes(id))return;
    if(id!=='home'&&!game.flags['visit'+id]){track=id;resume();return say('Сначала доберитесь до камня · путь отмечен')}
    return display('trip',headings('Путевой камень',region(object(id)))+'<p class="prose">Переход с отрядом займёт час. Сроки поручений продолжают идти.</p><div class="stack">'+button('jump-'+id,'Переместиться','primary')+button('map','Вернуться к карте')+'</div>','narrow');
  }
  if(key.startsWith('jump-')){if(travel(game,key.slice(5),say)){track='';save();resume()}return}
  if(key==='sound'){muted=!muted;return pause()}
  if(['journal','map','bag','stats','party'].includes(key))return notebook(key);
  if(key.startsWith('answer-'))return answer(+key.slice(7));
  if(key.startsWith('track-')){track=key.slice(6);if(!track)game.training=false;return resume()}
  if(key==='potion'||key==='brew'){(key==='potion'?potion:brew)(game,say);save();return notebook('bag')}
  if(key.startsWith('ally-')){release(game);save();return notebook('party')}
}
function strike(side='front',power=0){
  if(cool>0||game.motion||game.strike||game.ferry.hauling)return;
  if(game.mode==='blade')return beginSwing(game,side);
  if(attack(game,game.mode,fx,side,power)){
    cool={blade:side==='front'?.45:.38,bow:.51,spark:.57,frost:1.55,chain:2.1}[game.mode];
    swing=.34;
  }
}
function unlock(){game.lock=-1;say('Захват снят')}
function chooseLock(cycle=false){
  if(!cycle&&game.lock>=0)return unlock();
  const e=lockOn(game,true);
  if(e)game.yaw=facing(game,e);
  else say('Нет видимой цели в пределах 29 м');
}
function pressAttack(){
  if(game.mode==='bow'){if(cool<=0){charging=true;game.charge=0}return}
  if(game.mode!=='blade')strike();
}
function releaseBow(){
  if(charging){charging=false;strike('front',game.charge);game.charge=0}
}
function requestStrike(side){
  if(!side)side=down('KeyA')?'left':down('KeyD')?'right':game.strike?.side==='left'||(!game.strike&&game.lastSide==='left')?'right':'left';
  pending={side,until:game.seconds+.27};
}
const tabs={KeyJ:'journal',KeyI:'bag',KeyM:'map',KeyP:'party'};
document.addEventListener('keydown',e=>{
  if(e.code==='F11'){e.preventDefault();if(!e.repeat)send({cmd:'fullscreen'});return}
  if(e.target.tagName==='INPUT'){
    if(e.code==='Enter'){e.preventDefault();start()}
    if(e.code==='Escape')e.target.blur();
    return;
  }
  const k=e.code;
  if(['Space','F1','F2','F5','F9','Tab','ArrowUp','ArrowDown'].includes(k))e.preventDefault();
  if(e.repeat)return;
  soundOn();
  if(k==='Escape'&&!panel&&game.dream?.scoped){game.dream.scoped=false;return}
  if(k==='Escape'){panel?resume():!editor&&pause();return}
  if(panel==='command'&&(k==='Enter'||k==='KeyE'))return act('stand');
  if(panel==='intro'&&k==='Enter')return act('begin');
  if(panel==='bag'&&/^Digit[1-8]$/.test(k))return act('bind-'+(+k.slice(5)-1));
  if(panel==='signal'&&(k==='Enter'||k==='KeyE'))return act('signal-'+atFlame(game.dream).key);
  if(panel==='wake'&&(k==='Enter'||k==='KeyE'))return resume();
  if(panel==='talk'&&/^Digit[1-9]$/.test(k))return answer(+k.slice(5)-1);
  if(k==='F2'){say(render.changeDetail()?'Высокая детализация':'Экономный режим');return}
  if(editor)return;
  if(!game.dream&&tabs[k]&&(!panel||['journal','map','bag','stats','party'].includes(panel)))return panel===tabs[k]?resume():notebook(tabs[k]);
  if(panel)return;
  if(preview&&(k==='F5'||k==='F9'))return say('Пробная игра без сохранений');
  keys.add(k);
  if(game.dream){
    if(k==='KeyE')signal();
    if(k==='F1')help();
    if(k==='F5')save(1);
    if(k==='F9')act('load');
    return;
  }
  if(k==='Tab')chooseLock(e.shiftKey);
  if(k==='KeyX')unlock();
  if(/^Digit[1-8]$/.test(k)){
    if(game.strike||game.motion)return;
    use(game,game.quick[+k.slice(5)-1],say);held=charging=false;pending=null;
  }
  if(k==='KeyT')focusNear(true);
  if(k==='KeyE')interact();
  if(k==='KeyF')game.mode==='blade'?requestStrike():pressAttack();
  if(k==='KeyQ')ward(game,say);
  if(k==='KeyR')potion(game,say);
  if(k==='F1')help();
  if(k==='F5')save(1);
  if(k==='F9')act('load');
  if(k==='Space'&&evade(game,direction(),e.shiftKey)){pending=null;charging=false;game.charge=0}
});
document.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyE')hauling=false;if(e.code==='KeyF'&&!panel&&!editor)releaseBow()});
document.addEventListener('input',e=>{if(e.target.id==='name')appearance.name=e.target.value});
document.addEventListener('mousemove',e=>{
  if(e.target.id!=='map')return;
  const p=markerAt(e.target,e.clientX,e.clientY);
  e.target.style.cursor=p?'pointer':'default';e.target.title=p?p.title+(p.id?' · Последняя встреча':p.open?' · Перейти':' · Отметить'):'';
});
document.addEventListener('click',e=>{
  if(e.target.id==='map'){
    const p=markerAt(e.target,e.clientX,e.clientY);
    if(p)act(p.id?'pin-'+p.id:'site-'+p.k);
    return;
  }
  let b=e.target.closest('button[data-do]');if(b&&!b.disabled){soundOn();act(b.dataset.do)}});
document.addEventListener('contextmenu',e=>e.preventDefault());
$('view').addEventListener('mousedown',e=>{
  soundOn();
  if(panel)return;
  drag=true;mouseX=e.clientX;mouseY=e.clientY;
  if(editor)return;
  if(!document.pointerLockElement&&e.isTrusted){
    try{$('view').requestPointerLock()?.catch(()=>say('Удерживайте мышь или используйте стрелки'))}catch{}
  }
  if(game.dream)return;
  if(e.button===0){held=true;game.mode==='blade'?requestStrike():pressAttack()}
  if(e.button===2){if(game.mode==='blade')right=true;else chooseLock()}
  if(e.button===1){e.preventDefault();if(game.mode==='blade')requestStrike('front');else chooseLock()}
});
document.addEventListener('mouseup',e=>{drag=false;if(e.button===0){held=false;if(!panel&&!editor)releaseBow()}if(e.button===2)right=false});
document.addEventListener('mousemove',e=>{
  if(panel||game.dream?.scoped||!drag&&!document.pointerLockElement)return;
  const u=document.pointerLockElement?e.movementX:e.clientX-mouseX;
  const v=document.pointerLockElement?e.movementY:e.clientY-mouseY;
  mouseX=e.clientX;mouseY=e.clientY;
  if(editor){angle+=u*.011;return}
  const actor=game.dream||game;
  if(game.lock<0)actor.yaw+=u*.0035;actor.pitch=clamp(actor.pitch+v*.003,-.19,.92);
});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!panel&&!editor)pause()});
$('view').addEventListener('wheel',e=>{if(!editor&&!panel)game.zoom=clamp(game.zoom+e.deltaY*.004,2.25,8.35)});
window.addEventListener('blur',()=>{stop();if(!editor&&!panel){save();pause()}});
function down(k){return Number(keys.has(k))}
function direction(actor=game){
  const u=down('KeyD')-down('KeyA'),v=down('KeyW')-down('KeyS'),len=Math.max(1,Math.hypot(u,v));
  const sin=Math.sin(actor.yaw),cos=Math.cos(actor.yaw);
  return {x:(sin*v+cos*u)/len,z:(sin*u-cos*v)/len};
}
function loop(t){
  const dt=clamp((t-last)/1000,.001,.083);last=t;
  music(t);
  let speed=0;
  if(!editor&&!panel&&game.dream){
    const d=game.dream;
    if(!d.scoped)d.yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*2.39;
    if(!d.scoped)d.pitch=clamp(d.pitch+(down('ArrowDown')-down('ArrowUp'))*dt,-.19,.78);
    const input={...direction(d),run:down('ShiftLeft')||down('ShiftRight')};
    stepDream(d,input,dt);
    if(!d.scoped&&d.phase!=='echo')speed=Math.hypot(input.x,input.z)*dt*4;
    if(d.id==='vigil'){
      const note=stepVigil(game,dt,fx);
      if(note){
        $('hud').classList.remove('watch','scope');
        display('wake',headings('Первый колокол',game.flags.comrade?'Два свистка':'Лето в Заводи')+
          '<p class="prose">'+note+'</p>'+button('close','Вернуться к колоколу  ·  E','primary'),'narrow');
        save();
      }
    }
  }else if(!editor&&!panel){
    game.yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*2.39;
    game.pitch=clamp(game.pitch+(down('ArrowDown')-down('ArrowUp'))*dt,-.06,.92);
    cool-=dt;swing=Math.max(0,swing-dt);
    if(game.foes[game.lock])game.yaw=facing(game,game.foes[game.lock]);
    const block=game.mode==='blade'&&right&&!game.strike&&!game.motion;
    if(!block)game.guardTime=0;
    if(charging)game.charge=Math.min(1,game.charge+dt/1.05);
    if(pending&&game.seconds>pending.until)pending=null;
    if(pending&&!block&&!game.strike&&!game.motion&&cool<=0){strike(pending.side);pending=null}
    if((held||down('KeyF'))&&!['blade','bow'].includes(game.mode)&&cool<=0)strike();
    const input={...direction(),block,haul:hauling&&!!down('KeyE'),run:down('ShiftLeft')||down('ShiftRight'),busy:cool>0||charging};
    for(let i=0;i<Math.ceil(dt/.025);i++)speed+=tick(game,dt/Math.ceil(dt/.025),input,fx);
    if(track==='breach'&&!threats(game).length)track='';
    if(track==='ferry'&&(game.flags.tagRead||game.sortie?.quest==='port'||game.flags.book))track='';
    if(!preview&&game.seconds>=nextAuto)save();
    if(track&&(game.party[track]||track==='hunt'&&(game.flags.huntLost||game.flags.bowFromMart)||track==='sleeper'&&game.flags.rescued))track='';
  }
  ambient?.(game,speed,editor||panel||muted||document.hidden);
  if(!panel||editor||delay<=0){
    render.draw(game,panel?0:dt,editor,angle,Math.min(1,speed/dt/4),Math.sin(swing/.34*Math.PI),blood);
    if(!editor&&!panel)hud(game,render,focusNear(),track);
    delay=.25;
  }else delay-=dt;
  requestAnimationFrame(loop);
}
function fail(err){$('loading').hidden=false;$('loading').textContent='Ошибка запуска • '+(err.message||err);console.error(err)}
addEventListener('error',e=>fail(e.error||e.message));
try{
  render=view($('view'));paint();
  $('loading').hidden=true;$('editor').hidden=false;
  native?.addEventListener('message',e=>receive(e.data));send({cmd:'list'});
  requestAnimationFrame(loop);
}catch(err){fail(err)}
