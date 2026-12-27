import {addressed} from './address.js';
import {log} from './cycle.js';
import {gainExperience,relate} from './life.js';

export const secured=f=>f.mail==='guard';
export const trespass=f=>!!f.vigil&&!f.comrade&&!secured(f);
export const threats=s=>s.foes.filter(e=>e.breach&&e.hp>0);
export function mailGoal(s){
  const f=s.flags;
  if(!f.den&&!f.huntLost&&!f.south)return;
  if(f.mail==='ash')return [addressed(s,'Я сжёг приказ. Голос Поляриса станет слабее. На вахту даётся ещё 12 секунд.'),'fire',true];
  if(secured(f))return ['Влас опечатал калитку. Даже если я усну, мёртвые не доберутся до северной дороги.','guard',true];
  if(f.vigil)return ['Утро настало. Буквы выцвели, на бумаге остался след от ключа.','ost',true];
  if(!f.south)return ['В сургуче застряли крупинки муки. Ищите письма в тайнике на южной заставе.','south'];
  if(!f.ost)return ['Покажите письма Осту у южной заставы.','ost'];
  return ['Предупредите Власа или сожгите приказ у костра во дворе трактира. Решите до вахты в Ардене.','guard'];
}
export function readLetter(s,add,mark,say){
  const f=s.flags;
  if(f.vigil&&!f.mail)return 'Теперь там просто лист бумаги. Дай-ка сюда. Если поднести к свече, виден ключ. Кто-то прижал его с той стороны, пока чернила ещё не высохли.';
  if(f.mail)return secured(f)?'Мне принесли от Власа целую связку ключей. Все от одной калитки. Утром я выловил их из мешка, а сейчас там опять один.':'Вся почта за завтра обгорела по краям. Я хоть высплюсь эту ночь.';
  if(f.ost)return 'На приказе твоя подпись. Передай его Власу, он сменит замок на северной калитке. Или брось лист в огонь у «Двух щук». Пока бумага цела, Полярис знает твоё имя.';
  if(!f.south)return 'В ящике у южной заставы письма за завтра. Позавчера я нашёл своё. Оно было пустое. Вчера в нём было одно слово. Боюсь читать дальше.';
  add('Сверить печати и вскрыть приказ',()=>{
    if(f.ost)return;
    mark('ost','Я якобы распорядился открыть северную калитку во время смены. Покажу Власу или сожгу приказ у трактира.');
    say('Письмо накануне · Влас или костёр у трактира');
    return 'letter';
  });
  return (f.den?'Та же мука, что на твоей бечёвке. Март вёз мешки сюда вместо почтовой телеги. ':'')+
    'Письмо адресовано начальнику караула. Погляди на дату. Завтра, за час до рассвета. Что там стоит вместо печати? Отпечаток ключа. Такой же, как у тебя на руке.';
}
export function deliverLetter(s,to,add,say){
  const f=s.flags;
  if(f.vigil||!f.ost||f.mail)return;
  const guard=to==='guard';
  add(guard?'Передать подложный приказ  ·  защитить северную дорогу':'Сжечь приказ  ·  ещё 12 секунд на стене Ардена',()=>{
    if(f.vigil||f.mail)return;
    f.mail=guard?'guard':'ash';
    gainExperience(s,25);
    if(guard){
      s.trust++;relate(s,'guard',2,'Предупредил о подложном приказе');
    }else s.mind=Math.max(0,s.mind-15);
    log(s,mailGoal(s)[0]);say((guard?'Влас выслал дозор':'Полярис потерял ваш след')+' · +25 опыта');
    return 'delivered';
  });
}
