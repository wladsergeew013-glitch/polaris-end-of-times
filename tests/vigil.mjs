import {resolveTrail} from './track-route.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stepDream,wake} from '../game/cycle.js';
import {createGame,active,goal,enlist} from '../game/world.js';
import {conversation} from '../game/story.js';
import {guide,book,defaults} from '../game/ui.js';
import {arden} from '../game/arden.js';
import {person} from '../game/figures.js';
import {watch} from './watch-route.mjs';
import {beginDuty,stepVigil,watchAction,post,glass,startVigil,witness,watchPrompt} from '../game/vigil.js';

function prepared(side='infirmary'){
  const s=createGame({...defaults},'abcd000100000002');
  Object.assign(s.flags,{start:true,told:true,lit:true,signal:side,knight:true,book:true,truth:true,forge:true,oak:true,clan:true,guard:true});
  s.foes.at(-1).hp=0;
  return s;
}
function choose(s,id,match){
  const c=conversation(s,id).choices.find(a=>a.label.includes(match));
  assert.ok(c&&!c.locked,id+' / '+match);return c.action();
}
const noop=()=>{};
test('the wall and both lines of march render with finite poses and no lit brazier before the choice',()=>{
  const wall=arden(),hero=person(null,{...defaults,armed:true});
  const s=prepared();startVigil(s);const d=s.dream;
  globalThis.innerWidth=1440;globalThis.innerHeight=900;
  const renderer={render(scene){
    scene.updateMatrixWorld(true);
    let arms=0;
    scene.traverseVisible(obj=>{
      if(obj.isSkinnedMesh)arms++;
      if(obj.isMesh)assert.ok(obj.matrixWorld.elements.every(Number.isFinite));
    });
    if(!d.scoped){
      const lights=scene.children.filter(p=>p.isPointLight&&p.intensity>10);
      assert.equal(lights.length,d.result==='warned'?1:0);
    }else assert.ok(arms>36);
  }};
  wall.draw(renderer,d,hero,0);
  Object.assign(d,post);beginDuty(d);Object.assign(d,glass);watchAction(s,noop);
  for(const time of [1,10,26,37]){d.time=time;wall.draw(renderer,d,hero,0)}
  watchAction(s,noop);Object.assign(d,{x:-3.44,z:-4.4});watchAction(s,noop);wall.draw(renderer,d,hero,0);
  delete globalThis.innerWidth;delete globalThis.innerHeight;
});
test('the first crossing determines who knows the password and which pass is threatened',()=>{
  for(const [side,npc,enemy] of [['patrol','dan','right'],['infirmary','mira','left']]){
    const s=prepared(side);
    assert.equal(witness(s),npc);assert.equal(guide(s,'oath')[2],npc);
    assert.match(book(s,'journal','',false),/Слово для спящего/);
    const line=choose(s,npc,npc==='dan'?'окликни':'будила');
    assert.equal(line,'promise');assert.equal(guide(s,'oath')[2],'archive');
    choose(s,'archive','Выучить');assert.ok(s.flags.oath);assert.equal(s.xp,25);
    assert.ok(!conversation(s,'bell').choices.some(a=>a.label.includes('Запечатать')));
    choose(s,'bell','Принять вахту');
    assert.equal(s.dream.enemy,enemy);
    watch(s);assert.ok(s.flags.comrade);assert.equal(s.xp,100);
    assert.ok(enlist(s,'ruan'));assert.equal(s.permanent,'ruan');
    assert.ok(!s.foes.some(e=>e.breach&&active(s,e)));assert.equal(goal(s)[2],'bell');
    assert.ok(!startVigil(s));
  }
});
test('a witness allows one recovery, including after the archive was explored first',()=>{
  for(const cause of ['sleep','wrong']){
    const s=prepared();choose(s,'archive','Выучить');choose(s,'mira','будила');
    assert.ok(s.flags.oath);
    assert.ok(startVigil(s));const d=s.dream;
    assert.ok(!beginDuty(d));assert.equal(watchPrompt(d),'');
    const before=s.clock;
    for(let i=0;i<60;i++){stepDream(d,{x:0,z:0},1);stepVigil(s,1,noop)}
    assert.equal(d.phase,'meet');assert.equal(d.remaining,38);
    Object.assign(d,post);assert.ok(beginDuty(d));assert.ok(!beginDuty(d));
    Object.assign(d,{x:3.48,z:-4.3});watchAction(s,noop);assert.equal(d.phase,'look');
    assert.ok(!wake(s,'right'));assert.ok(!s.flags.vigil);
    Object.assign(d,glass);watchAction(s,noop);assert.ok(d.scoped&&d.read);
    stepDream(d,{x:1,z:0},.2);assert.equal(d.x,glass.x);watchAction(s,noop);
    const logs=[];const fx=(...msg)=>logs.push(msg);
    Object.assign(d,{x:3.44,z:-4.4});
    if(cause==='sleep')stepVigil(s,39,fx);else watchAction(s,fx);
    assert.ok(d.recalled);assert.equal(d.remaining,22);assert.equal(d.phase,'look');
    assert.ok(logs.some(([k,id])=>k==='recall'&&id==='mira'));
    const copy=JSON.parse(JSON.stringify(s));
    copy.dream.x=-3.41;watchAction(copy,noop);copy.dream.time+=3;
    assert.ok(stepVigil(copy,.1,noop));assert.ok(copy.flags.returned&&copy.flags.comrade);
    watchAction(s,fx);assert.equal(d.phase,'echo');d.time+=3;
    assert.ok(stepVigil(s,.1,fx));assert.equal(s.flags.vigil,'mistaken');
    assert.equal(s.clock,before);assert.ok(!enlist(s,'ruan'));
    const scouts=s.foes.filter(e=>e.breach&&active(s,e));
    assert.equal(scouts.length,2);
    scouts[0].hp=0;choose(s,'bell','Запечатать');
    assert.ok(!active(s,scouts[0])&&active(s,scouts[1]));
  }
});
test('the order from the south can protect the village or buy a longer vigil, never both',()=>{
  for(const burn of [false,true]){
    const s=prepared();
    choose(s,'tracks','по следам');resolveTrail(s);choose(s,'den','бечёвку');
    assert.equal(guide(s,'mail')[2],'south');
    choose(s,'south','Вскрыть');assert.equal(guide(s,'mail')[2],'ost');
    choose(s,'ost','Сверить печати');assert.equal(guide(s,'mail')[2],'guard');
    const before=s.xp;
    const fire=conversation(s,'fire').choices.find(a=>a.label.includes('Сжечь'));
    const guard=conversation(s,'guard').choices.find(a=>a.label.includes('Передать подложный'));
    (burn?fire:guard).action();(burn?guard:fire).action();
    assert.equal(s.flags.mail,burn?'ash':'guard');assert.equal(s.xp,before+25);
    choose(s,'bell','Принять вахту');
    assert.equal(s.dream.duration,burn?50:38);
    watch(s,()=>{},'asleep');
    assert.equal(s.foes.filter(e=>e.breach&&active(s,e)).length,burn?2:0);
    if(burn)assert.equal(guide(s,'breach')[2],'breach');
  }
});
test('failure leaves all three political decisions reachable if their conditions are satisfied',()=>{
  for(const choice of ['Запечатать','Разделить','Разбить']){
    const s=prepared();Object.assign(s.flags,{candle:true,mother:true,mold:true});
    choose(s,'bell','Принять вахту');watch(s,()=>{},'asleep');
    assert.equal(choose(s,'bell',choice),'ending');
    assert.ok(!s.dream&&s.flags.end);assert.equal(s.flags.vigil,'asleep');
  }
});
