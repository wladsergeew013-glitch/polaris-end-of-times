import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {conversation} from '../game/story.js';
import {people,createGame} from '../game/world.js';
import {readings} from '../game/readings.js';
import {addressed} from '../game/address.js';
import {command} from '../game/vigil.js';
import {dialogueParts,heroCue,lineSeconds,narrator,syllables,articulationAt} from '../game/voices.js';
import {audioBank,positionOf} from '../game/local-audio.js';

test('installed performances and dialogue cues agree for both heroes',()=>{
  assert.equal(Object.keys(readings).length,29);
  assert.equal(Object.values(readings).flat().length,208);
  for(const [actor,rows] of Object.entries(readings)){
    assert.ok(statSync(new URL('../game/audio/ru/'+actor+'.mp3',import.meta.url)).size>50000);
    let at=0;
    for(const [start,len,line] of rows){
      assert.ok(start>=at&&len>0);
      at=start+len;
      assert.deepEqual(dialogueParts(actor,line).map(p=>p.words),[line]);
    }
  }
  for(const body of [0,1]){
    const s=createGame({name:'Рен',body},'0123456789abdef0');
    for(const id of Object.keys(people)){
      const page=conversation(s,id);
      const full=lineSeconds(id,page.text);
      if(['bren','sava','ruta','ork'].includes(id))assert.equal(full,0);
      else assert.ok(full>0,id+' missing greeting');
    }
    const spoken=addressed(s,command);
    assert.ok(lineSeconds('ruan',spoken)>8);
    assert.equal(spoken.startsWith('Подруга'),!!body);
    for(const line of Object.values(heroCue))assert.ok(lineSeconds(body?'saga':'ren',line)>1);
  }
});
test('spatial voice follows the listener, only the voice track opens the jaw',()=>{
  const s={x:0,z:0,yaw:0};
  assert.ok(positionOf(s,{x:6,z:0})[1]>.8);
  assert.equal(positionOf(s,{x:26,z:0})[0],0);
  s.yaw=Math.PI;
  assert.ok(positionOf(s,{x:6,z:0})[1]<-.8);
  const x=new Float32Array(48000);
  for(let i=11000;i<18000;i++)x[i]=.32*Math.sin(i*.14);
  const curve=syllables(x,48000,0,1);
  assert.deepEqual(articulationAt(curve,.06),[0,0,0]);
  assert.ok(articulationAt(curve,.33)[0]>.46);
  assert.ok(articulationAt(curve,.96).every(v=>Math.abs(v)<1e-8));
  assert.deepEqual(articulationAt(curve,1.02),[0,0,0]);
});
test('parallel requests share one decode, discarded recordings leave the cache',async()=>{
  let times=0;
  const bank=audioBank(async()=>({index:times++,length:5,numberOfChannels:1}),40);
  const [a,b]=await Promise.all([bank.load('a'),bank.load('a')]);
  assert.equal(a,b);assert.equal(times,1);
  await bank.load('b');await bank.load('a');await bank.load('c');
  assert.deepEqual(bank.items,['a','c']);assert.equal(bank.total,40);
});
test('interrupting a pending decode cannot play a line belonging to the previous page',async()=>{
  const tasks={},played=[],stopped=[];
  const ctx={currentTime:0,createGain:()=>({gain:{cancelScheduledValues(){},setTargetAtTime(){}},connect:x=>x}),
    createStereoPanner:()=>({pan:{},connect(){}}),
    createBufferSource:()=>({start(){played.push(this.buffer.name)},stop(){stopped.push(this.buffer.name)},connect(){}})};
  const queue=key=>new Promise(resolve=>{tasks[key]=()=>resolve({name:key,sampleRate:8000,getChannelData:()=>new Float32Array(8000)})});
  const voices=narrator(ctx,{},queue,()=>[1,0],()=>{},assert.fail);
  voices.speak('rada',readings.rada[0][2]);
  voices.speak('lina',readings.lina[0][2]);
  tasks['ru/lina']();await Promise.resolve();
  tasks['ru/rada']();await Promise.resolve();
  assert.deepEqual(played,['ru/lina']);
  assert.ok(!voices.speak('guard',readings.guard[0][2],null,0));
  voices.speak('bren','Одна строка');
  assert.deepEqual(stopped,['ru/lina']);
  assert.equal(voices.current,'');
});
