import {test} from 'node:test';
import assert from 'node:assert/strict';
import {footwork,displacement,jumpHeight,distanceAt} from '../game/footwork.js';
import {createGame,evade,tick,blocked,barrier} from '../game/world.js';

const fresh=()=>createGame({name:'Лис',body:0,cloth:1,hair:0,style:1,skin:0,face:2,race:0},'1234567890abc123');
const point=()=>Object.assign(fresh(),{x:154,z:114,yaw:0,energy:100});
const walk={x:1,z:0},stop={x:0,z:0},none=()=>false;
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' != '+b);

test('Space always dashes, running Space rolls and C always jumps, also in armour',()=>{
  for(const armor of [false,true])for(const run of [false,true])for(const jump of [false,true]){
    const s=point();s.flags.armor=armor;
    const cost=100;
    assert.ok(evade(s,walk,jump,run));
    assert.equal(s.motion.kind,jump?'jump':run?'roll':'step');
    assert.equal(s.energy,cost-s.motion.cost);
    assert.ok(!evade(s,stop,!jump,!run));
    assert.ok((s.motion.span>3)===run);
    for(let i=0;i<60;i++)tick(s,1/60,stop,none);
    assert.ok(!s.motion&&!s.swim);
  }
});
test('with no direction a fighter disengages backwards, a stationary jump stays put',()=>{
  const s=point();s.guardTime=.1;s.guardBlend=1;
  assert.ok(evade(s,stop,false,true));assert.equal(s.motion.kind,'step');
  near(s.motion.z,1);near(s.motion.forward,-1);near(s.guardTime,0);
  const a=point();a.aiming=true;a.charge=.8;
  assert.ok(evade(a,stop,true,true));assert.ok(!a.aiming);near(a.charge,0);
  near(a.motion.span,0);
  const b=point();b.energy=9;assert.ok(!evade(b,walk));assert.equal(b.energy,9);
});
test('at 24, 60 and 144 fps the same displacement, no invulnerability for jumping',()=>{
  for(const fps of [24,60,144])for(const jump of [true,false])for(const run of [true,false]){
    const m=footwork(point(),{x:-3,z:4},jump,run,false,none);
    let x=0,z=0,frames=0;
    while(m.t<m.duration){
      const p=displacement(m,1/fps);
      x+=p.x/fps;z+=p.z/fps;
      if(p.dodge)frames++;
      assert.ok(jumpHeight(m)>=0);
    }
    near(x,-.6*m.span);near(z,.8*m.span);near(jumpHeight(m),0);
    assert.equal(frames>0,!jump);near(distanceAt(m,m.t),m.span);
  }
});
test('test entire leap, including a blocked landing and second air obstacle',()=>{
  for(const [low,wall] of [[true,7],[false,7],[true,2.38],[true,3.8]]){
    const isBlocked=(x,z,r,above)=>x>=wall||Math.abs(x-2.15)<.6&&(!above||!low);
    const m=footwork({...point(),x:0},walk,true,true,false,isBlocked);
    if(!low||wall<2.6)assert.ok(m.span<1.55);
    else assert.ok(m.span>2.75);
    for(let i=0;i<160;i++){
      m.t=i*m.duration/159;
      assert.ok(!isBlocked(distanceAt(m,m.t),0,.32,jumpHeight(m)>=.575));
    }
  }
});
test('actual simulation clears a low obstacle, blocks a roll and never lands in the rock',()=>{
  const s=point();
  barrier(s.x+2.12,s.z,.33,true);
  for(const fps of [24,60,144])for(const jump of [true,false]){
    const p=point();
    assert.ok(evade(p,walk,jump,true));
    for(let i=0;i<fps;i++)tick(p,1/fps,stop,none);
    assert.ok(!blocked(p.x,p.z));
    if(jump)near(p.x,s.x+4.31);else assert.ok(p.x<s.x+1.48);
  }
});
