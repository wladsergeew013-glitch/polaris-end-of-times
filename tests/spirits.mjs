import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,upgrade,active,object,tick,near,attack,target,dist,stamina} from '../game/world.js';
import {defaults,requestMark,guide} from '../game/ui.js';
import {conversation} from '../game/story.js';
import {keepers,peaceable,wander} from '../game/ranges.js';
import {loot} from '../game/life.js';

const fresh=()=>createGame({...defaults},'1234567890abcdef');
const reload=s=>upgrade(JSON.parse(JSON.stringify(s)));
const noop=()=>{};
function choose(s,id,match,page){
  const c=conversation(s,id,page).choices.find(a=>a.label.includes(match));
  assert.ok(c&&!c.locked,id+' / '+match);return c.action();
}
function accept(s,k){
  const p=keepers[k],id=p.owner;
  assert.equal(requestMark(s,id),'!');
  let page=conversation(s,id).choices[0].action();
  assert.equal(page,'story');
  page=conversation(s,id,page).choices[0].action();
  assert.equal(page,'name');
  page=conversation(s,id,page).choices[0].action();
  assert.equal(page,'road');assert.equal(guide(s,k)[2],p.id);
}
function visit(s,k){
  const p=keepers[k];
  s.x=p.x;s.z=p.z+1;s.sheathed=false;
  tick(s,.02,{x:0,z:0},noop);
  assert.equal(s.flags[k],'omen');
  assert.ok(near(s).some(e=>e.id===p.id));
  const guard=target(s,k);
  assert.ok(peaceable(s,guard)&&!active(s,guard)&&guard.hp>0);
  assert.ok(conversation(s,p.id).choices[0].locked);
}
for(const [k,p] of Object.entries(keepers)){
  test(k+' · уговор, мирная развязка, сохранение, награда один раз',()=>{
    let s=fresh();
    accept(s,k);s=reload(s);visit(s,k);
    assert.ok(!target(s,k).loot);
    s.sheathed=true;
    const a=conversation(s,p.id).choices[0];
    assert.ok(!a.locked);
    assert.equal(a.action(),'quiet');assert.equal(s.flags[k],'spared');
    const xp=s.xp;a.action();assert.equal(s.xp,xp);
    assert.equal(requestMark(s,p.owner),'?');
    assert.equal(guide(s,k)[2],p.owner);
    s=reload(s);
    assert.ok(peaceable(s,target(s,k)));
    const offer=choose(s,p.owner,'зарубках');
    const paid=choose(s,p.owner,'монет',offer);
    assert.equal(paid,'paid');
    s=reload(s);assert.equal(s.flags[k],'done');assert.equal(s.coins,26);
    assert.ok(!active(s,target(s,k)));assert.equal(requestMark(s,p.owner),'');
    assert.ok(!conversation(s,p.owner,'nicks').choices.some(x=>x.label.includes('монет')));
    if(k==='leshy'){
      const st=stamina(s);
      assert.equal(requestMark(s,'ost'),'?');choose(s,'ost','сапоги Саяны');
      assert.equal(stamina(s),st+12);assert.ok(s.flags.caravanBoots);
      assert.ok(!conversation(s,'ost').choices.some(x=>x.label.includes('обоза')));
    }else{
      s.herb=1;
      const n=s.potion;
      choose(s,'amar','на зелье');assert.equal(s.herb,0);assert.equal(s.potion,n+1);
      assert.ok(conversation(s,'amar').choices[0].locked);
    }
  });
  test(k+' · срыв договора, бой, добыча, возвращение на опустевшее место',()=>{
    let s=fresh();accept(s,k);visit(s,k);
    choose(s,p.id,'бой');s=reload(s);
    const e=target(s,k);
    assert.equal(s.flags[k],'wrath');assert.equal(guide(s,k)[2],k);assert.ok(active(s,e));
    s.x=e.x;s.z=e.z+1;s.yaw=0;
    for(let i=0;i<8&&e.hp;i++){s.energy=100;attack(s,'blade',noop)}
    assert.ok(!e.hp&&e.loot);assert.equal(s.flags[k],'slain');loot(s,e,noop);
    assert.ok(e.looted);
    const next=choose(s,p.owner,'зарубках');choose(s,p.owner,'плату',next);
    s=reload(s);
    assert.ok(!active(s,target(s,k))&&!peaceable(s,target(s,k)));
    assert.ok(s.flags[k]==='done');
    assert.ok(!s.flags[k==='leshy'?'grovePact':'fordPact']);
  });
}
test('Две истории указывают на Арден независимо от порядка их завершения',()=>{
  let s=fresh();
  for(const k of ['vodyanoy','leshy']){
    const p=keepers[k];accept(s,k);visit(s,k);s.sheathed=true;
    conversation(s,p.id).choices[0].action();choose(s,p.owner,'зарубках');choose(s,p.owner,'монет','nicks');
    s=reload(s);
    assert.equal(!!s.flags.traceCity,k==='leshy');
  }
});
test('В сохранении 0.6 остаются результаты охоты, захват, цель стрелы и бой спутника',()=>{
  const s=fresh();delete s.herd;
  s.foes=s.foes.filter(x=>!x.keeper&&!['fox','stag'].includes(x.species));
  s.foes.find(x=>x.species==='wolf').hp=0;
  const index=s.foes.length-1;
  s.lock=index;s.arrows=[{index}];s.party.lina={action:{foe:index},threat:index};
  const r=reload(s),t=reload(r);
  assert.equal(r.foes.length,t.foes.length);
  assert.equal(r.foes.filter(e=>e.keeper).length,2);
  assert.ok(t.herd.every(x=>x.calm)&&t.herd.length===7);
  for(const key of [t.lock,t.arrows[0].index,t.party.lina.action.foe,t.party.lina.threat])assert.ok(t.foes[key].boss);
  assert.equal(t.foes.find(x=>x.species==='wolf').hp,0);
  assert.ok(t.foes.at(-1).boss);
});
test('Дикие звери держатся берега, не входят в ограду и предупреждают сородичей',()=>{
  const s=fresh(),a=s.foes.find(e=>e.species==='deer'),b=s.foes.find(e=>e.species==='stag');
  Object.assign(a,{x:-82,z:83,face:0});Object.assign(b,{x:-80,z:83});
  s.x=-82;s.z=80;const ford=(x,z)=>z>84.2;
  for(let i=0;i<94;i++){
    s.seconds+=1/60;
    wander(s,a,1/60,()=>false,ford,noop);
    assert.ok(!ford(a.x,a.z));if(i<60)assert.ok(b.alert>s.seconds);
  }
  assert.ok(b.alert<s.seconds);
  assert.ok(dist(a,s)>3);assert.ok(a.odometer>0&&a.cycle>=0&&a.cycle<1);
  assert.ok(!s.foes.some(e=>['horse','cow','ewe'].includes(e.species)));
});
