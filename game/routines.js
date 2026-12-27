// Resting, walking and quest actions never inherit a villager's job pose.
const jobs={
  rada:['Готовит ужин','basket'], folk1:['Развозит припасы','basket'],
  folk3:['Подаёт сигналы','lookout'], lina:['Разбирает снасти','rope'],
  bren:['Куёт скобы','smith'], torr:['Работает у горна','smith'],
  alva:['Перебирает травы','herbs'], elen:['Обучает путников','teacher'],
  veya:['Сортирует медь','ore'], dora:['Проверяет доски','board'],
  worker:['Пилит брёвна','saw'], sava:['Правит балки','board'],
  mira:['Готовит настой','herbs'], ruta:['Готовит настой','herbs'],
  sever:['Проверяет колокол','lookout'], sen:['Пишет летопись','book'],
  amar:['Сверяет опись товара','book'],sayana:['Готовит упряжь','rope'],
  guard:['Патрулирует',null], farmer:['Косит траву','cut'], herder:['Собирает хворост','bundle']
};
export const trade=Object.fromEntries(Object.entries(jobs).map(([id,[label]])=>[id,label]));
export const smiths={bren:[12,14],torr:[-147,48]};
export const stations={...smiths,worker:[-76,30]};
export const sawTable={slot:-.246,line:.655,top:.669};
export const stroke=(seconds)=>.5-.5*Math.cos(seconds*2*Math.PI*.957);
export const atStation=(id,p)=>stations[id]&&Math.hypot(p.x-stations[id][0],p.z-stations[id][1])<.045;
export const occupation=id=>jobs[id]?.[1]??null;
export function isWorking(id,p){
  return !!occupation(id)&&p.activity===trade[id]&&!(p.moving>.05)&&!p.alarm&&(!stations[id]||atStation(id,p));
}
// Two strikes separated by a shorter recovery, then time to inspect the work.
// The pose and sound use the same clock, including across pauses.
export const smithTime=(id,seconds)=>(seconds+(id==='torr'?2.31:0))%5.8;
export function beat(id,seconds){
  const t=smithTime(id,seconds);
  return t<1?0:t<2.58?1:2;
}
export function lift(id,seconds){
  const t=smithTime(id,seconds);
  const a=t>1.3?t-1.58:t;
  const x=Math.max(0,Math.min(1,(a-.13)/.65,(1-a)/.22));
  return x*x*(3-2*x);
}
