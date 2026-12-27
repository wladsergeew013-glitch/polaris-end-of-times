import {stride} from './footwork.js';
// The order matches the fifteen house plots in the village plan.
export const homes=[
 ['Рада','Трактир «Две щуки»','В долговой книге Яр каждый вечер заказывает ужин на двоих. Последняя запись сделана завтрашним числом.','За кадкой выцарапаны два коротких штриха. Ниже детская рука нарисовала лодку, полную звёзд.'],
 ['Дора','Дом артели','Посреди чертежей план дозорной вышки. На обороте Дора записала имена мастеров, которых хочет вернуть в Заводь.'],
 ['Март','Дом разносчика','В письме сестра просит хоть немного муки. У мальчишек протёрлись сапоги.','На полке ряд пустых мешков с печатью «Двух щук». На полу белая пыль. Кто-то уже пытался её смыть.'],
 ['Брен','Литейный двор','В записной книге один и тот же колокол взвешен дважды. За ночь он стал легче на вес ладони.'],
 ['Вея','Камнерезная мастерская','У западной дороги нарисованы две скалы. Под первой подпись «Старый штрек», под второй «Не будить».'],
 ['Ася','Пастушья изба','У каждого колокольчика своя зарубка. На одном аккуратно выведено имя «Снежка».'],
 ['Элен','Дом учителя','На манжете рукава зашит крохотный лист. Сквозь стежки пробивается зелёный побег.'],
 ['Лука','Двор землепашца','В этом году рожь на дальнем поле взошла кругом. В центре круга лежала речная галька.'],
 ['Лина','Дом паромщицы','Карманные часы со дна реки ходят только в темноте. Под крышкой выгравировано «Арден».'],
 ['Альва','Изба травницы','Альва сушит синецвет вверх корнями. Цветки всё равно поворачиваются к северу.'],
 ['Север','Дом звонаря','Вынута страница из книги смен. На следующей указано имя смотрителя. Почерк кажется знакомым.','В ящике обломок каменной плиты. Под слоем глины видны ваши инициалы и слово «Дозор».'],
 ['Влас','Караульная изба','На доске отмечена слабая северная калитка. Север ищет мастера, чтобы укрепить ворота.'],
 ['Иль','Хижина ученика','Глиняная свистулька обмотана тряпкой. Сквозь ткань слышны два коротких свистка.'],
 ['Яр','Рыбацкий дом','На верстаке высохший шнур, к нему привязано перо. Воск на узле ещё тёплый.'],
 ['Стай','Изба плотников','Среди стружек лежит крохотный макет лесопилки. Все зубцы пилы вырезаны вручную.']
];
export function entrances(buildings){
  return buildings.map(([x,z,w,d,a],i)=>['house'+i,'Войти · '+homes[i][1]+' · '+homes[i][0],x+Math.sin(a)*(d/2+.92),z+Math.cos(a)*(d/2+.92),'door']);
}
export function enterRoom(s,o){
  const cave=o.type==='cave',index=cave?+o.id.slice(4):+o.id.slice(5);
  s.room={x:0,z:cave?3.7:2.18,outYaw:s.yaw,index,cave,cellar:false,title:cave?o.name:homes[index][1]+' · '+homes[index][0]};
  s.lock=-1;s.yaw=0;s.guardTime=0;s.aiming=false;s.motion=null;s.strike=null;
}
export function features(r){
  const list=[{x:0,z:r.cave?4.8:3.13,name:r.cellar?'Подняться в дом':'Выйти наружу',id:'out'}];
  if(r.cave){
    for(let i=0;i<6;i++)list.push({x:i<4?(i%2?3.9:-3.9):(i===4?1.8:-1.8),z:i<4?2.16-Math.floor(i/2)*4.4:-4.19,
      type:i%3===0?'stone':'ore',name:i%3===0?'Камень':'Медная жила',id:'lode'+r.index+'-'+i});
  }else{
    if(!r.cellar&&homes[r.index][3])list.push({x:2.52,z:.78,name:'Спуститься в подвал',id:'cellar'});
    list.push({x:-.59,z:-2.09,name:'Прочитать запись',id:'record'});
  }
  return list;
}
export const roomNear=s=>features(s.room).filter(o=>!(o.id in s.taken)&&Math.hypot(s.room.x-o.x,s.room.z-o.z)<1.76)[0];
export function explore(s,o,harvest,say,log){
  const r=s.room;
  if(!o)return say('Подойдите ближе');
  if(o.id==='out'&&!r.cellar){s.yaw=r.outYaw+Math.PI;s.room=null;return}
  if(o.id==='out'||o.id==='cellar'){
    r.cellar=!r.cellar;r.x=r.cellar?0:1.75;r.z=r.cellar?2.18:.82;s.yaw=0;return;
  }
  if(o.id==='record'){
    const note=homes[r.index][r.cellar?3:2],key='secret'+r.index+(r.cellar?'b':'a');
    if(!s.flags[key]){s.flags[key]=true;log(s,r.title+' · '+note)}
    return note;
  }
  harvest(s,o,say);
}
export function moveInside(s,p,dt){
  const r=s.room,x=r.x,z=r.z,scale=dt*(p.run?4.2:2.71);
  const free=(u,v)=>r.cave?Math.abs(u)<4.03&&Math.abs(v)<4.34:Math.abs(u)<3.05&&Math.abs(v)<2.78&&
    !(Math.abs(u+.59)<1.46&&Math.abs(v+2.09)<.84)&&!(u>1.82&&v<-.8)&&!(u< -2.04&&Math.abs(v)<1.73);
  if(free(x+p.x*scale,z))r.x+=p.x*scale;
  if(free(r.x,z+p.z*scale))r.z+=p.z*scale;
  stride(s,r.x-x,r.z-z,dt);
  const d=Math.hypot(r.x-x,r.z-z);s.odometer=(s.odometer||0)+d;return d;
}
