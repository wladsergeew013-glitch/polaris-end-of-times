// The same inventory is used for portrait, workshop, fight and road scenes.
// Accessories are not tied to skin or face selection.
const costumes={
  rada:['Kirtle','Linen apron','Sash'],
  yar:['Border','Workbelt'],
  sever:['Gambeson','Coattails','Duty belt'],
  lina:['Gambeson','Coattails','Harness'],
  alva:['Skirt mantle','Willow','Sash'],
  elen:['Skirt mantle','Willow','Workbelt'],
  bren:['Fire apron'],
  ork:['Hauberk','Burial coat','Wolf cape','Duty belt'],
  folk1:['Harness'],veya:['Gambeson','Harness','Border'],
  folk3:['Skirt mantle','Workbelt'],
  gateWest:['Gambeson','Lamellar','Border','Workbelt'],
  gateEast:['Gambeson','Lamellar','Coattails','Workbelt'],
  guard:['Hauberk','Lamellar','Duty belt'],
  ruta:['Kirtle','Caftan','Sash'],
  farmer:['Workbelt'],
  herder:['Kirtle','Sheepskin','Workbelt'],
  ruan:['Hauberk','Arden'],
  mira:['Kirtle','Linen apron','Workbelt'],
  dan:['Gambeson','Brigandine','Duty belt','Border'],
  dora:['Gambeson','Kirtle','Workbelt'],
  sava:['Fire apron'],worker:['Gambeson','Workbelt'],
  vera:['Gambeson','Harness','Coattails'],
  torr:['Fire apron','Workbelt'],
  loth:['Coattails','Willow','Harness'],
  ursa:['Gambeson','Scraps','Duty belt'],
  ost:['Coattails','Sheepskin','Harness'],
  sen:['Kirtle','Willow','Sash'],
  sayana:['Coattails','Sheepskin','Caftan','Sash'],
  amar:['Skirt mantle','Caftan','Sash']
};
const sets={
  dead:['Hauberk','Burial coat','Duty belt'],
  scout:['Scraps','Harness'],
  river:['Scraps','Reed net','Workbelt'],
  orc:['Scraps','Wolf cape','Duty belt'],
  raider:['Scraps','Workbelt'],
  leather:['Border','Gambeson','Brigandine','Harness'],
  traveler:['Border','Harness']
};
const longSleeves=new Set(['rada','mira','herder','amar','folk3','sayana','ruta','alva','elen','sen','ost','loth','dora','sever']);
const shoulder=new Set(['dan','lina','veya','vera']);
export function clothing(h,race){
  const id=h.id,guard=['guard','gateWest','gateEast','ruan'].includes(id);
  const old=race==='dead',orc=race==='orc';
  const armored=!!(h.armor&&!id&&!orc&&!old);
  const cut=h.riverLost?'river':h.scout?'scout':old?'dead':orc?'orc':h.raider?'raider':armored?'leather':'traveler';
  const coat=['Waycoat',...(costumes[id]||sets[cut])];
  // The hero's red kerchief stays distinctive even among the gate watch.
  const scarf=h.armed||h.scarf&&!coat.includes('Sheepskin')&&id!=='ruan';
  if(scarf)coat.push('Madder');
  const arms=[['Sleeve'],['Sleeve']];
  for(let i=0;i<2;i++){
    const parts=arms[i];
    if(longSleeves.has(id))parts.push('Undersleeve');
    else if(!h.peasant||shoulder.has(id))parts.push('Cuff');
    if(guard||cut==='dead'||id==='ork'&&!i)parts.push('Lames');
    else if(armored||(orc||shoulder.has(id)||h.raider)&&i===1)parts.push('Hide cap');
  }
  const shoes=guard||cut==='dead'?'Greave':h.peasant||h.raider||orc?'Bindings':!old?'Legwrap':null;
  const legs=shoes?['Boots',shoes]:['Boots'];
  const ease=coat.includes('Linen apron')?.159:coat.includes('Kirtle')||coat.includes('Coattails')||coat.includes('Skirt mantle')?.114:coat.includes('Fire apron')?.092:0;
  return {coat,arms,legs,scarf,ease};
}
