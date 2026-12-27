import {studio,lighting,clips} from './stage.js';
import {models,groups,lookup} from './catalog.js';
import {clamp} from './world.js';
import {season} from './land.js';
import {T} from './art.js';
const $=id=>document.getElementById(id);
const web=window.chrome?.webview;
const storage={
  read(key,fallback){try{return JSON.parse(localStorage.getItem('atelier.'+key))??fallback}catch{return fallback}},
  save(key,value){try{localStorage.setItem('atelier.'+key,JSON.stringify(value))}catch{}}
};
const send=msg=>web?.postMessage(msg);
let timeout;
function notify(msg){
  $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timeout);
  timeout=setTimeout(()=>$('toast').hidden=true,3300);
}
function report(err){$('error').hidden=false;$('error').textContent=err.message||'Ошибка просмотра';console.error(err)}
function element(tag,text='',cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
}
function makeButton(group,title,value,fn,selected){
  const button=element('button',title);button.dataset.key=value;
  button.addEventListener('click',()=>fn(value));group.append(button);
  if(selected===value)button.classList.add('active');
  return button;
}
function mark(group,key){
  for(const b of $(group).querySelectorAll('button')){
    b.classList.toggle('active',b.dataset.key===key);
    b.setAttribute('aria-pressed',String(b.dataset.key===key));
  }
}
function toggle(button,on){button.setAttribute('aria-pressed',String(!!on))}
const pins=new Set(storage.read('pins',[]));
const canvas=$('subject'),tile=$('paper'),display=$('display');
const stage=studio(canvas);
const views={frame:'Рост',bust:'По пояс',face:'Лицо',hand:'Хват',eyes:'Первое лицо',string:'Тетива',measure:'Пропорции',side:'Профиль'};
const lightTints={studio:['#475f75','#ffdfb4'],forge:['#6d2d26','#ffb464'],day:['#8daeb9','#f4e3ba'],night:['#293f7b','#8adde0']};
const baseline={spin:-.4,tilt:.055,zoom:1,pan:0,heightOffset:0,mode:'frame',part:.36,action:'idle',time:0};
let selected,view={...baseline},group='hero',list=[],pinned=false,play=true,spin=false,scale=1,light='studio',design='grid';
let image=null,dimensions=null,snapshot=null,framePath='',saved=[],mounted=false;
const paperImages=new Map(),previews=new Map(),tasks=new Set();
let preview=null,queue=false,catalogVersion=0,dirty=true;
const available=()=>!document.querySelector('dialog[open]');
const indices=id=>list.findIndex(x=>x.id===id);
const setText=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
function picture(url){
  if(!paperImages.has(url)){
    const img=new Image();
    img.src=url;paperImages.set(url,img.decode().then(()=>img));
  }
  return paperImages.get(url);
}
function bounds(item,img){
  if(!item.tile)return [0,0,img.width,img.height];
  const index=item.tile-1,x=index%2,y=index>>1;
  const cut=Math.round(img.height*(item.cut||.5)),w=Math.floor(img.width*.5);
  return [x*w,y*cut,w,y?img.height-cut:cut];
}
function sample(c,img,item,fill=false,state=null){
  const ctx=c.getContext('2d',{alpha:false}),w=c.width,h=c.height;
  const [a,b,u,v]=bounds(item,img);
  const ratio=(fill?Math.max:Math.min)(w/u,h/v)*(state?.zoom||1)*(state?.zoom? .88 : 1);
  ctx.fillStyle=design==='sand'?'#d4c7a6':design==='grid'?'#243039':'#0a1116';ctx.fillRect(0,0,w,h);
  if(design==='grid'&&item.alpha){
    ctx.fillStyle='#334149';
    for(let i=0;i<w;i+=16)for(let j=0;j<h;j+=16)if((i+j)%32)ctx.fillRect(i,j,16,16);
  }
  const dx=(w-u*ratio)*.5+(state?.pan||0)*h,dy=(h-v*ratio)*.5-(state?.heightOffset||0)*h;
  ctx.imageSmoothingEnabled=ratio<2;ctx.drawImage(img,a,b,u,v,dx,dy,u*ratio,v*ratio);
  return ratio;
}
function drawMap(){
  if(!image)return;
  const pr=Math.min(1.6,devicePixelRatio),w=Math.ceil(display.clientWidth*pr),h=Math.ceil(display.clientHeight*pr);
  if(tile.width!==w||tile.height!==h){tile.width=w;tile.height=h}
  const ratio=sample(tile,image,selected,false,view);
  setText('scale',Math.round(ratio*100)+' %');
  setText('angle','');
}
function thumbFor(button){
  const item=lookup(button.dataset.key);if(!item)return;
  const thumb=button.querySelector('canvas'),ctx=thumb.getContext('2d');
  if(item.map){
    picture(item.map).then(img=>{if(thumb.isConnected)sample(thumb,img,item,true)}).catch(report);
    return;
  }
  if(previews.has(item.id)){
    ctx.drawImage(previews.get(item.id),0,0);return;
  }
  // Draw only visible miniatures, one at a time, into a shared context.
  const currentT=season.time.value,n=season.night.value;
  if(!preview){preview=studio(document.createElement('canvas'));preview.resize(thumb.width,thumb.height)}
  preview.set(item.load());preview.light('studio');
  const angle=item.group==='arms'?.036:-.33;
  preview.draw({thumb:true,time:0,part:.18,mode:'frame',action:'field',spin:angle,tilt:item.group==='village'?.15:.04});
  ctx.drawImage(preview.renderer.domElement,0,0,thumb.width,thumb.height);
  const copy=document.createElement('canvas');copy.width=thumb.width;copy.height=thumb.height;
  copy.getContext('2d').drawImage(thumb,0,0);
  previews.set(item.id,copy);
  season.night.value=n;season.time.value=currentT;
}
function renderThumbs(){
  if(queue||tasks.size===0)return;
  const version=catalogVersion;
  queue=true;
  requestAnimationFrame(()=>{
    queue=false;
    if(version!==catalogVersion)return renderThumbs();
    if(document.hidden)return;
    const job=tasks.values().next().value;
    if(!job)return;
    tasks.delete(job);
    if(job.isConnected)try{thumbFor(job)}catch(err){console.error(err)}
    renderThumbs();
  });
}
const visible=new Set();
T.DefaultLoadingManager.onLoad=()=>{
  // The first pass may have compiled the shader while the corresponding
  // atlas was still decoding. Only repeat thumbnails inside the viewport.
  previews.clear();dirty=true;
  for(const button of visible)if(button.isConnected)tasks.add(button);
  renderThumbs();
};
const lazy=new IntersectionObserver(records=>{
  for(const r of records){
    if(r.isIntersecting){tasks.add(r.target);visible.add(r.target)}
    else{tasks.delete(r.target);visible.delete(r.target)}
  }
  renderThumbs();
},{root:$('rows'),rootMargin:'0px 0px 96px'});
function refreshList(){
  visible.clear();
  catalogVersion++;lazy.disconnect();tasks.clear();
  const search=$('filter').value.toLocaleLowerCase().trim().replaceAll('ё','е');
  list=models.filter(o=>(!pinned||pins.has(o.id))&&(search?(o.name+' '+o.detail+' '+groups[o.group]).toLocaleLowerCase().replaceAll('ё','е').includes(search):pinned||o.group===group));
  const rows=$('rows');rows.replaceChildren();
  mark('groups',pinned||search?'':group);toggle($('pins'),pinned);
  $('amount').textContent=search||pinned?'Найдено · '+list.length:'Библиотека  /  '+models.length;
  for(const item of list){
    const button=makeButton(rows,'',item.id,id=>choose(lookup(id)),selected?.id);
    const thumb=element('canvas','','thumb');thumb.width=150;thumb.height=156;
    const label=element('div');
    const title=element('strong',item.name);
    if(pins.has(item.id))title.append(element('b','  ✦'));
    label.append(title,element('small',item.detail));button.append(thumb,label);
    button.title=item.name+' · '+item.detail;lazy.observe(button);
  }
  if(!list.length)rows.append(element('p',pinned?'Здесь будут модели, отмеченные звездой.':'Ничего не найдено. Попробуйте другое название.'));
  if(!selected||!list.includes(selected)){
    if(list.length)choose(list[0]);
  }
  updateList();
}
function updateList(){
  const index=indices(selected?.id);
  mark('rows',selected?.id);
  const el=$('rows').querySelector('.active');
  el?.scrollIntoView({block:'nearest'});
  $('page').textContent=index<0?'—':(index+1)+'  /  '+list.length;
  $('prior').disabled=$('after').disabled=list.length<2;
  toggle($('star'),pins.has(selected?.id));
}
function category(key){
  group=key;pinned=false;$('filter').value='';$('rows').scrollTop=0;refreshList();
}
function step(n){
  if(list.length>1)choose(list[(Math.max(0,indices(selected.id))+n+list.length)%list.length]);
}
function cameraHome(mode='frame'){
  Object.assign(view,{spin:selected.group==='arms'?-.11:-.42,tilt:selected.tilt??.041,pan:0,heightOffset:0,zoom:1,mode});
  spin=false;toggle($('auto'),false);dirty=true;mark('modes',mode);
  toggle($('eye'),mode==='eyes');
  $('auto').disabled=mode==='eyes';
  if(mode==='eyes'){
    view.spin=view.tilt=0;
    if(view.action==='field')action('idle');
  }
  if(mode==='string'){
    view.spin=1.46;view.tilt=.31;
    if(view.action!=='bow')action('bow');
  }
  if(mode==='measure'||mode==='side'){
    view.spin=mode==='side'?Math.PI/2:0;view.tilt=0;
    playback(false);
  }
  if(mode==='hand'){
    view.spin=view.action==='bow'?-.89:-.75;
    if(view.action==='field'||view.action==='walk'||view.action==='run')action('idle');
  }
}
function action(k){
  if(view.mode==='measure'||view.mode==='side')cameraHome();
  if(view.mode==='string'&&k!=='bow'||view.mode==='eyes'&&k==='field')cameraHome();
  view.action=k;view.part=k==='bow'?.52:k==='front'?.286:k==='left'||k==='right'?.389:k==='guard'?.41:.25;
  mark('clips',k);
  $('playback').hidden=selected.map||k==='turn'&&!selected.motion;
  if(view.mode==='hand'&&k==='bow')view.spin=-.89;
  dirty=true;
}
function playback(on){
  if(on&&(view.mode==='measure'||view.mode==='side'))cameraHome();
  play=on;
  $('play').querySelector('use').setAttribute('href',on?'#icon-pause':'#icon-play');
  dirty=true;
}
function switchLight(id){light=id;stage.light(id);mark('lights',id);dirty=true}
function choose(item){
  if(!item)return;
  selected=item;image=null;dimensions=null;
  $('eye').hidden=item.group!=='hero';
  $('error').hidden=true;
  view={...baseline};cameraHome();
  updateList();
  $('name').textContent=item.name;
  $('details').textContent=item.detail;
  $('type').textContent=groups[item.group]+'  /  '+String(models.filter(x=>x.group===item.group).indexOf(item)+1).padStart(2,'0');
  for(const id of ['poses','lighting','playback','auto','framing'])$(id).hidden=!!item.map;
  $('images').hidden=tile.hidden=!item.map;
  canvas.hidden=!!item.map;
  $('rotateHint').textContent=item.map?'ЛКМ · сдвиг':'ЛКМ · вращать';
  $('measure').textContent='';$('capture').disabled=true;
  $('modes').replaceChildren();$('clips').replaceChildren();
  if(item.map){
    picture(item.map).then(img=>{
      if(selected!==item)return;
      image=img;dimensions=bounds(item,img);
      setText('measure',dimensions[2]+' × '+dimensions[3]+'  ·  PNG'+(item.alpha?'  ·  α':''));
      dirty=true;
    }).catch(report);
  }else{
    try{
      const data=stage.set(item.load());
      let tris=0;
      data.root.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});
      $('measure').textContent=Math.round(tris).toLocaleString('ru-RU')+' треуг. в модели';
      $('framing').hidden=!data.rig?.hands&&!data.rig?.wild;
      if(data.rig?.hands||data.rig?.wild)for(const [id,title] of Object.entries(views)){
        if(data.rig.wild&&!['frame','face'].includes(id))continue;
        if(!data.hero&&['eyes','string'].includes(id))continue;
        makeButton($('modes'),title,id,cameraHome,view.mode);
      }
      $('poses').hidden=item.clips.length<=1;
      for(const key of item.clips)makeButton($('clips'),clips[key][0],key,k=>{action(k);playback(true)});
      action(item.action||item.clips[0]);
      playback(true);
      switchLight(light);
    }catch(error){report(error);return}
  }
  storage.save('last',item.id);dirty=true;
}

let last=0;
function render(t){
  const dt=last?Math.min(.066,(t-last)*.001):0;last=t;
  if(!document.hidden&&available()&&selected&&(dirty||!selected.map&&(spin||play))){
    try{
      dirty=false;
      if(selected.map)drawMap();
      else{
        if(play){
          const seconds=clips[view.action][1];
          view.part=(view.part+dt*scale/seconds)%1;
          view.time+=dt*scale;
        }
        if(spin)view.spin+=dt*.62;
        stage.draw(view);
        setText('angle',view.mode==='eyes'?clips[view.action][0]:Math.round((view.spin*180/Math.PI%360+360)%360)+'°');
        setText('scale',Math.round(view.zoom*100)+' %');
        $('time').value=String(Math.round(view.part*1000));
        setText('seconds',(view.part*clips[view.action][1]).toFixed(2).replace('.',',')+' с');
      }
      $('capture').disabled=!!selected.map&&!image;
      if(!mounted&&!$('capture').disabled){mounted=true;send({cmd:'studio-ready'})}
    }catch(error){play=false;spin=false;dirty=false;report(error)}
  }
  requestAnimationFrame(render);
}
function seek(delta){
  if(selected.map||$('playback').hidden)return;
  playback(false);
  view.part=clamp(view.part+delta/clips[view.action][1],0,1);
  dirty=true;
}
function zoom(f){view.zoom=clamp(view.zoom*f,.32,selected.map?28:6);dirty=true}
function focus(){document.body.classList.toggle('focus');dirty=true}
function saveShot(){
  if(!selected||$('capture').disabled)return;
  const desc=[selected.name,selected.map?selected.detail:views[view.mode],!selected.map&&!['measure','side'].includes(view.mode)?clips[view.action][0]:null,!selected.map?lighting[light][0]:null].filter(Boolean).join(' · ');
  const info={id:selected.id,label:desc,light,design,view:{...view},stamp:new Date().toISOString()};
  if(!selected.map)stage.draw(view);
  const png=(selected.map?tile:canvas).toDataURL('image/png');
  snapshot={png,info};
  $('photo').src=png;
  $('record').textContent=desc;
  $('memo').value=storage.read('draft.'+selected.id,'');
  $('where').textContent=web?framePath:'Кадр попадёт в загрузки, заметка останется в этой библиотеке.';
  $('save').showModal();$('memo').focus();
}
function done(record){
  $('saveFrame').disabled=false;
  storage.save('draft.'+selected.id,'');$('save').close();snapshot=null;
  saved.unshift(record);storage.save('notes',saved.slice(0,250));noteCount();
  notify(web?'Кадр и заметка сохранены':'Кадр выгружен, заметка сохранена');
}
function noteCount(){
  $('noteCount').textContent=saved.length;$('noteCount').hidden=saved.length===0;
}
function restore(rec){
  const data=rec.info,item=lookup(data.id);if(!item)return notify('Этой работы больше нет в каталоге');
  $('notes').close();category(item.group);choose(item);
  Object.assign(view,data.view);
  toggle($('eye'),view.mode==='eyes');$('auto').disabled=view.mode==='eyes';
  switchLight(data.light);design=data.design;mark('background',design);
  mark('clips',view.action);mark('modes',view.mode);spin=false;playback(false);dirty=true;
}
function history(){
  const rows=$('entries');rows.replaceChildren();
  if(!saved.length)rows.append(element('p','Снимите кадр, чтобы сохранить замечание и вернуться к выбранной позе.'));
  for(const record of saved){
    const row=element('button');
    row.append(element('strong',record.info.label),element('time',new Date(record.info.stamp).toLocaleString('ru-RU')+'   ·   '+(record.file||'Открыть позу')));
    if(record.memo)row.append(element('small',record.memo));
    row.addEventListener('click',()=>restore(record));rows.append(row);
  }
  $('notes').showModal();
}
$('memo').oninput=()=>storage.save('draft.'+selected.id,$('memo').value);
$('save').querySelector('form').onsubmit=e=>{
  e.preventDefault();if(!snapshot)return;
  const record={info:snapshot.info,memo:$('memo').value.trim()};
  if(web){
    $('saveFrame').disabled=true;send({cmd:'studio-save',...record,png:snapshot.png});
  }else{
    const a=element('a');a.href=snapshot.png;a.download=selected.id+'-'+Date.now()+'.png';a.click();done(record);
  }
};
for(const b of document.querySelectorAll('dialog .close'))b.onclick=()=>b.closest('dialog').close();
$('save').onclose=()=>{$('photo').removeAttribute('src');dirty=true};
$('browse').hidden=!web;$('browse').onclick=()=>send({cmd:'studio-folder'});
$('journal').onclick=history;
$('capture').onclick=saveShot;
$('prior').onclick=()=>step(-1);$('after').onclick=()=>step(1);
$('filter').oninput=refreshList;
$('star').onclick=()=>{
  const id=selected.id;
  if(pins.has(id))pins.delete(id);else pins.add(id);
  storage.save('pins',[...pins]);refreshList();
};
$('pins').onclick=()=>{pinned=!pinned;$('filter').value='';refreshList()};
$('play').onclick=()=>playback(!play);
$('eye').onclick=()=>{if(selected.group==='hero')cameraHome(view.mode==='eyes'?'frame':'eyes')};
$('auto').onclick=()=>{spin=!spin;toggle($('auto'),spin)};
$('more').onclick=()=>zoom(1.25);
$('less').onclick=()=>zoom(.8);
$('reset').onclick=()=>cameraHome();
$('fit').onclick=()=>cameraHome();
$('pixel').onclick=()=>{if(dimensions){cameraHome();view.zoom=1/(.88*Math.min(tile.width/dimensions[2],tile.height/dimensions[3]));dirty=true}};
$('collapse').onclick=$('uncollapse').onclick=focus;
$('backward').onclick=()=>seek(-1/60);
$('forward').onclick=()=>seek(1/60);
$('time').oninput=e=>{playback(false);view.part=+e.target.value/1000;dirty=true};
$('rate').onchange=e=>{scale=+e.target.value};
for(const [id,title] of Object.entries(groups))makeButton($('groups'),title,id,category);
for(const [key,[title]] of Object.entries(lighting).sort(([a],[b])=>['studio','day','forge','night'].indexOf(a)-['studio','day','forge','night'].indexOf(b))){
  const b=makeButton($('lights'),title,key,switchLight),strip=element('i');
  strip.style.background='linear-gradient(90deg,'+lightTints[key].join(',')+')';b.prepend(strip);
}
for(const [key,title] of Object.entries({grid:'Сетка',dark:'Тёмный',sand:'Светлый'})){
  makeButton($('background'),title,key,x=>{design=x;mark('background',x);dirty=true},design);
}
let drag=null;
display.oncontextmenu=e=>e.preventDefault();
display.onpointerdown=e=>{
  if(e.target.tagName!=='CANVAS')return;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,pan:e.button===2||e.shiftKey||!!selected.map};
  display.setPointerCapture(e.pointerId);spin=false;toggle($('auto'),false);
};
display.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  if(drag.pan){
    const factor=(selected.map?1:-1/view.zoom*(view.mode==='frame'?1:.4))/display.clientHeight;
    view.pan=clamp(view.pan+dx*factor,-16,16);
    view.heightOffset=clamp(view.heightOffset-dy*factor,-16,16);
  }else{
    if(view.mode==='eyes'){
      view.spin=clamp(view.spin-dx*.0028/view.zoom,-1.14,1.14);
      view.tilt=clamp(view.tilt+dy*.0028/view.zoom,-1.19,1.19);
    }else{
      view.spin+=dx*.0091;view.tilt=clamp(view.tilt+dy*.0071,-1.47,1.47);
    }
  }
  dirty=true;
};
display.onlostpointercapture=display.onpointercancel=display.onpointerup=()=>drag=null;
display.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-240,240)*.00154))};
display.ondblclick=e=>{if(e.target.tagName==='CANVAS')cameraHome()};
addEventListener('resize',()=>dirty=true);
document.addEventListener('visibilitychange',()=>{last=0;dirty=true;renderThumbs()});
addEventListener('keydown',e=>{
  if(!available())return;
  if(e.code==='Escape'&&document.body.classList.contains('focus')){focus();return}
  if(e.target.matches('input:not([type=range]),textarea,select'))return;
  const menu={
    Space:()=>{if(!selected.map)playback(!play)},ArrowLeft:()=>seek(-1/60),ArrowRight:()=>seek(1/60),
    KeyF:focus,KeyV:()=>$('eye').click(),ArrowUp:()=>step(-1),ArrowDown:()=>step(1),Home:()=>cameraHome(),KeyP:saveShot,
    Slash:()=>$('filter').focus(),F11:()=>{if(web)send({cmd:'fullscreen'});else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}
  };
  if(!menu[e.code]||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();menu[e.code]();
});
saved=storage.read('notes',[]);noteCount();
web?.addEventListener('message',({data:m})=>{
  if(m.cmd==='studio-path'){framePath=m.path;if(m.frames){saved=m.frames;noteCount()}}
  else if(m.cmd==='studio-saved')done(m.record);
  else if(m.cmd==='error'){$('saveFrame').disabled=false;$('where').textContent=m.error;notify(m.error)}
});
const first=lookup(storage.read('last','ren'))||models[0];
group=first.group;selected=first;refreshList();choose(first);
requestAnimationFrame(render);
