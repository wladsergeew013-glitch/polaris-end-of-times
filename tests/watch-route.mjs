import assert from 'node:assert/strict';
import {stepDream,atFlame} from '../game/cycle.js';
import {beginDuty,stepVigil,watchAction,watchPrompt,glass,post} from '../game/vigil.js';
export function watch(s,fixture=()=>{},action='warned'){
  assert.equal(s.dream?.id,'vigil');const d=s.dream;
  const frame=(x=0,z=0)=>{stepDream(d,{x,z},.025);return stepVigil(s,.025,()=>{})};
  const go=(x,z)=>{
    for(let i=0;i<380;i++){
      const gap=Math.hypot(x-d.x,z-d.z);if(gap<.15)return;
      frame((x-d.x)/gap,(z-d.z)/gap);
    }
    throw Error('stuck on wall '+x+' '+z);
  };
  go(0,post.z+1.15);fixture('post',s);
  assert.match(watchPrompt(d),/Руана/);assert.ok(beginDuty(d));
  if(action==='asleep'){for(let i=0;i<3000&&d.phase!=='echo';i++)frame()}
  else{
    go(0,glass.z+1.33);assert.match(watchPrompt(d),/трубу/);
    watchAction(s,()=>{});assert.equal(d.scoped,true);fixture('passage',s);
    for(let i=0;i<64;i++)frame();
    watchAction(s,()=>{});assert.equal(d.scoped,false);
    const side=(d.enemy==='left'?-1:1)*(action==='mistaken'?-1:1);
    go(side*2.15,-5.03);
    assert.ok(atFlame(d));fixture('warning',s);
    watchAction(s,()=>{});
  }
  assert.equal(d.phase,'echo');assert.equal(d.result,action);
  let note;
  for(let i=0;i<120&&s.dream;i++)note=frame();
  assert.ok(note);assert.equal(s.flags.vigil,action);assert.equal(s.dream,null);
}
