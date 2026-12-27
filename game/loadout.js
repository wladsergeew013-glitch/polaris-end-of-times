import {modes,selectMode,potion,ward} from './world.js';
export const equipment=[
 ['blade','blade','Клинок',null],['bow','bow','Лук','bow'],['spark','spark','Искра','spark'],
 ['frost','frost','Иней','frost'],['chain','bolt','Грозовая цепь','chain'],['ward','shield','Круг света','candle'],['potion','drop','Зелье',null]
];
export function owned(s,id){
  const item=equipment.find(v=>v[0]===id);return !!item&&(!item[3]||s.flags[item[3]]);
}
export function assign(s,id,i){
  if(!owned(s,id)||!Number.isInteger(i)||i<0||i>7)return false;
  s.quick=s.quick.map(v=>v===id?null:v);s.quick[i]=id;return true;
}
export function use(s,id,say){
  if(!owned(s,id))return say('Пустая ячейка · назначьте предмет в инвентаре (I)');
  if(id==='potion')potion(s,say);
  else if(id==='ward')ward(s,say);
  else if(modes[id])selectMode(s,id,say);
}
export function tutorial(s){
  if(!s.training||s.lessons>=4)return null;
  return ['Урок у чучела',['Подойдите к чучелу и ударьте ЛКМ','Уколите чучело средней кнопкой мыши','Поднимите блок правой кнопкой мыши','Уклонитесь от удара · Пробел'][s.lessons],'dummy'];
}
