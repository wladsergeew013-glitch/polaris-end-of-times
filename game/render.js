import {portraitRoom} from './cameo.js';
import {animalPose,peaceable,acrossGround} from './ranges.js';
import {rangeFor} from './detail.js';
import {harbinger} from './harbinger.js';
import {wildActor} from './wildlife.js';
import {assistPose} from './assist.js';
import {fallTime} from './collapse.js';
import {bolts} from './runes.js';
import {impact} from './impact.js';
import {applySteel} from './steel.js';
import {armsRig,eyeHeight} from './first-person.js';
import {rollHeading} from './acrobatics.js';
import {resident,adversary} from './casting.js';
import {heavens,setDay} from './sky.js';
import {lens} from './film.js';
import {inside} from './interior.js';
import {traces} from './traces.js';
import {T,node,cyl,ball,bake,dispose,rand,tau,cloths} from './art.js';
import {residentMotion} from './crafts.js';
import {person} from './figures.js';
import {height,water,blocked,clamp,people,npcAt,visibleNPC,active,visibleObject,objects,dist,goal,target} from './world.js';
import {arden} from './arden.js';
import {contactShadows} from './shade.js';
import {ferryPose} from './ferry.js';
import {buildScene} from './valley.js';

export function view(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  let framing=0;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.07,841);
  const sun=new T.DirectionalLight(0xffe7b6,2.52),skyLight=new T.HemisphereLight(0xfff6eb,0xb6b1db,1.73);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{top:25,left:-25,right:25,bottom:-25,near:.5,far:106});
  sun.shadow.bias=-.00035;sun.shadow.normalBias=.027;
  scene.add(sun,sun.target,skyLight);
  const sky=heavens(scene),film=lens(renderer);
  sun.shadow.camera.updateProjectionMatrix();
  const shade=contactShadows(scene);
  const valley=buildScene(scene),characters={},enemies=[],herd=[],effects=[];
  const motes=new T.BufferGeometry(),coords=[];
  for(let i=0;i<620;i++)coords.push(rand()*70-35,rand()*8,rand()*77-43);
  motes.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const pollen=new T.Points(motes,new T.PointsMaterial({color:0xffe689,size:.056,transparent:true,opacity:.81}));scene.add(pollen);
  for(const [id,p] of Object.entries(people)){
    characters[id]=resident(scene,id,p);
    characters[id].act=residentMotion(id,characters[id]);
  }
  const stand=node(scene);
  cyl(stand,0x535567,0,-.209,0,1.156,1.292,.401,12);
  cyl(stand,0xc3894b,0,-.041,0,1.178,1.197,.043,12);
  cyl(stand,0x787585,0,-.018,0,1.113,1.137,.034,12);
  for(let j=0;j<16;j++)cyl(stand,0xe6b960,Math.sin(j*.393)*.989,.008,Math.cos(j*.393)*.989,.052,.054,.018,4);
  bake(stand);
  const halo=new T.Mesh(new T.SphereGeometry(1.38,20,14),new T.MeshBasicMaterial({color:0x68f7fa,opacity:.29,transparent:true,wireframe:true}));scene.add(halo);
  const focus=new T.PointLight(0xffe6ce,4,5);scene.add(focus);
  const rooms=inside();
  let dreamScene;
  let player,arms,signature='',clock=0,quality=true,duel=0;
  const prints=traces(scene);
  const specter=harbinger(scene);
  const aura=new T.Mesh(new T.RingGeometry(.79,.87,40),new T.MeshBasicMaterial({color:0xffe39e,side:T.DoubleSide}));
  scene.add(aura);aura.rotation.x=-Math.PI*.5;
  const sigil=new T.PointLight(0x56b6ff,0,3.8);scene.add(sigil);
  const color=(x,y,n)=>new T.Color(x).lerp(new T.Color(y),n);
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(quality?Math.min(devicePixelRatio,1.5):.75);
    renderer.setSize(innerWidth,innerHeight,false);film.resize(quality);
  }
  resize();addEventListener('resize',resize);
  function changeDetail(){quality=!quality;renderer.shadowMap.enabled=quality;resize();return quality}
  function makeHero(h,flags={}){
    let sig=JSON.stringify([h,!!flags.armor,!!flags.sword]);
    if(sig===signature)return;
    if(player)dispose(player.root);
    arms?.dispose();arms=null;
    player=person(scene,{...h,armed:true,armor:flags.armor,sword:flags.sword});signature=sig;
  }
  function ensureEnemies(s){
    if(enemies.length&&enemies.length===s.foes.length&&herd.length===(s.herd?.length||0))return;
    for(const enemy of enemies){
      dispose(enemy.root);enemy.ring.removeFromParent();enemy.ring.geometry.dispose();enemy.ring.material.dispose();
    }
    for(const m of herd)dispose(m.root);
    enemies.length=herd.length=0;
    for(const e of s.herd||[])herd.push(wildActor(scene,e.species));
    for(const e of s.foes){
      const creature=adversary(scene,e);
      const ring=new T.Mesh(new T.RingGeometry(e.boss?1.26:.614,e.boss?1.34:.671,48),new T.MeshBasicMaterial({color:0xff492d,side:T.DoubleSide,transparent:true,opacity:.73}));
      scene.add(ring);ring.rotation.x=-Math.PI*.5;enemies.push({...creature,ring});
    }
  }
  const wounds=impact(scene),flights=bolts(scene);
  function toWorld(o,out){
    o.getWorldPosition(out).applyMatrix4(arms.camera.matrixWorldInverse);
    // Arm geometry uses its own perspective, including in precision aim.
    // Preserve the pixel at which the projectile leaves the hand.
    const r=arms.camera.projectionMatrix.elements[5]/camera.projectionMatrix.elements[5];
    out.x*=r;out.y*=r;
    return out.applyMatrix4(camera.matrixWorld);
  }
  function palmPoint(out){
    if(!player?.root.visible&&arms?.spell){
      toWorld(arms.spell,out);
    }else if(player?.magic.root)player.magic.root.getWorldPosition(out);
  }
  let campaign;
  function effect(kind,from,to,value){
    if(kind==='blood')return wounds.scatter(from,to,value);
    if(kind==='slash'||kind==='hit')return;
    if(kind==='arrow'&&player?.arrow){
      // Transfer the same fletched shaft out of the hand. Its endpoint is
      // the original sight ray intersection, never a later lock-on.
      const m=player.arrow.clone();
      m.visible=false;scene.add(m);
      const a=player.arrow.getWorldPosition(new T.Vector3()),b=new T.Vector3(to.x,to.y,to.z);
      if(!player.root.visible&&arms?.arrow){
        toWorld(arms.arrow,a);
      }
      const axis=b.clone().sub(a).normalize();
      b.addScaledVector(axis,-.785);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
      effects.push({m,a,b,life:value,elapsed:0,kind,rate:1/Math.max(.055,value),shaft:true,axis});
      return;
    }
    const point=p=>new T.Vector3(p.x,p.y??height(p.x,p.z)+(p.kind==='beast'?.62:1.08),p.z);
    const a=point(from);
    if(kind==='dart'){
      const lina=characters.lina,m=lina.weapon.clone();
      if(lina.root.visible&&lina.weapon.visible)lina.weapon.getWorldPosition(a);
      else a.y+=.51;
      const b=point(to),axis=b.clone().sub(a).normalize();
      m.position.copy(a);m.scale.setScalar(lina.body.scale.y);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
      scene.add(m);
      effects.push({m,a,b:b.addScaledVector(axis,-.52),life:value,elapsed:0,shaft:true,axis,dart:true});
      return;
    }
    if(['spark','frost','chain','ally','link'].includes(kind)){
      flights.send(kind,a,point(to),kind==='ally'||kind==='link'?null:palmPoint);
      return;
    }
    if(!['heal','block'].includes(kind))return;
    const c=kind==='heal'?0x67ffa8:0x54faff;
    const m=new T.Mesh(new T.IcosahedronGeometry(.22,1),new T.MeshBasicMaterial({color:c,transparent:true}));
    m.position.copy(a);scene.add(m);effects.push({m,a,life:1,kind,rate:5.7});
  }
  function project(p,h=2.2){
    let v=new T.Vector3(p.x,p.y!=null?p.y+h-1.55:height(p.x,p.z)+h,p.z).project(camera);
    return v.z<1&&v.z>0&&Math.abs(v.x)<1.07&&Math.abs(v.y)<1.07?[(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]:null;
  }
  function draw(s,dt,editor,rotation,run,swing,blood=true,preview=null,voice=null){
    clock+=dt;const t=clock;
    ensureEnemies(s);
    makeHero(s.hero,s.flags);
    player.root.visible=true;
    if(s.room&&!editor){rooms(renderer,s,player,run);scene.add(player.root);return}
    if(s.dream&&!editor){
      dreamScene??=arden();dreamScene.draw(renderer,s.dream,player,run);scene.add(player.root);return;
    }
    const threat=s.flags.end?(s.flags.end==='break'?1:0):s.flags.guard?.28:s.flags.clan?.94:s.flags.oak?.79:s.flags.forge?.58:s.flags.book?.41:s.flags.start?.24:0;
    const tide=s.ferry.deadline?clamp(1-Math.hypot(s.x-34,s.z+10)/36,0,1)*clamp((s.seconds-s.ferry.started)*.39,0,1):0;
    const x=editor?0:s.x,z=editor?24:s.z,y=height(x,z);
    const atmos=setDay(s,t,new T.Vector3(x,y,z),sun,skyLight,focus,editor,threat,tide),n=atmos.n;
    if(campaign!==s){
      campaign=s;wounds.clear();flights.clear();
      for(const e of effects){
        e.m.removeFromParent();
        if(!e.shaft){e.m.geometry.dispose();e.m.material.dispose()}
      }
      effects.length=0;
    }
    valley.update(s,t,n);prints(s);wounds.update(dt,!editor&&blood,n);
    stand.visible=editor;stand.position.set(x,y+.22,z);
    player.root.position.set(x,y+(editor?.23:0),z);
    player.root.rotation.set(0,editor?rotation:s.ferry.hauling?Math.PI-.09:Math.PI-s.yaw+rollHeading(s.motion),0);
    if(s.swim&&!editor)player.root.position.y=-1.52;
    player.animate(t,editor?0:run,editor?0:swing,preview||s);
    player.speak(...(voice?.mouth(s.hero.body?'saga':'ren')||[]));
    if(!editor&&!s.swim&&!s.motion&&!s.ferry.hauling)player.conform(height);
    const focusTarget=s.foes[s.lock];
    aura.visible=!!focusTarget&&!editor;
    if(aura.visible)aura.position.set(focusTarget.x,height(focusTarget.x,focusTarget.z)+.139,focusTarget.z);
    sigil.intensity=editor||s.sheathed||s.mode==='blade'||s.mode==='bow'||s.swim?0:1.51+swing*3.1;
    sigil.color.set(s.mode==='spark'?0xff8c32:s.mode==='chain'?0xa24aff:0x57cdff);
    if(sigil.intensity&&player.magic.root)player.magic.root.getWorldPosition(sigil.position);
    specter.root.visible=!!(!editor&&s.vision&&s.vision.until>s.seconds);
    if(specter.root.visible){
      const {x:gx,z:gz,until}=s.vision;
      specter.root.position.set(gx,height(gx,gz)+Math.min(0,until-s.seconds-1)*3.2,gz);
      specter.root.rotation.y=Math.atan2(x-gx,z-gz);specter.animate(t,0,0);
    }
    halo.visible=!editor&&s.shield>0;halo.position.set(x,y+1,z);halo.rotation.y=t;
    for(let [id,m] of Object.entries(characters)){
      const p=npcAt(s,id);
      if(id==='ruta'&&!editor){
        const boat=ferryPose(s),landing=clamp((s.seconds-(s.ferry.landed??-10))/.83,0,1);
        if(boat.visible&&(s.ferry.deadline||s.ferry.phase==='lost'||landing<1)){
          const u=s.ferry.deadline||s.ferry.phase==='lost'?0:landing;
          m.root.visible=Math.hypot(boat.x-x,boat.z-z)<46;
          m.root.position.set(boat.x-.56+(p.x-boat.x+.56)*u,.091+.046*u+.051*Math.sin(t*1.76)+.13*Math.sin(u*Math.PI),boat.z+.23+(p.z-boat.z-.23)*u);
          m.root.rotation.set(0,-.25*(1-u),0);
          m.act(s.seconds,dt,{moving:u>0?1.91:0},false,{odometer:u*2.37});
          if(!u){
            // A short call for help, then brace against the boat.
            const v=(s.seconds+1.24)%6.1;
            const wave=clamp(Math.min(v/.63,(2.5-v)/.79),0,1);
            m.arms[1].rotation.x-=2.68*wave;
            m.arms[1].rotation.z+=wave*(.31+.18*Math.cos(t*5));
          }
          continue;
        }
      }
      m.root.visible=visibleNPC(s,id)&&(!editor||dist(p,{x,z})>9)&&dist(p,{x,z})<42;
      if(!m.root.visible)continue;
      const swim=water(p.x,p.z);
      m.root.position.set(p.x,swim?-1.52:height(p.x,p.z),p.z);
      m.root.rotation.set(id==='ruan'&&!s.flags.knight?.39:0,p.face??0,0);
      if(id==='ursa'&&s.flags.beacon==='crown')m.root.position.y+=.21+Math.sin(t*2)*.08;
      m.act(s.seconds,dt,p,s.party[id],{swim,speaking:voice?.speaking(id),...assistPose(p,s.seconds),odometer:p.odometer,pace:p.moving,ferry:id==='guard'&&s.ferry.crewHaul?{hauling:true,rope:s.ferry.rope}:null});
      m.speak(...(voice?.mouth(id)||[]));
      if(!swim&&!m.root.rotation.x&&!m.root.rotation.z&&!(id==='ursa'&&s.flags.beacon==='crown')&&!(id==='guard'&&s.ferry.crewHaul)&&dist(p,s)<26)m.conform(height);
    }
    for(let j=0;j<herd.length;j++){
      const e=s.herd[j],m=herd[j];
      m.root.visible=!editor&&dist(e,s)<39;
      if(!m.root.visible)continue;
      acrossGround(m,e.x,e.z,e.face||0,height);
      m.animate(s.seconds,0,0,animalPose(e,s.seconds,j*1.52));
    }
    for(let i=0;i<s.foes.length;i++){
      const e=s.foes[i],m=enemies[i],dead=e.hp<=0&&!!(e.loot||e.departed);
      m.root.visible=!!(active(s,e)||dead||peaceable(s,e))&&!editor&&dist(e,s)<39;
      m.ring.visible=m.root.visible&&!dead&&e.wind>0;
      if(!m.root.visible)continue;
      const f=dead?clamp((s.seconds-e.died)/fallTime,0,1):0,fall=f*f*(3-2*f);
      const foeTurn=Math.atan2(x-e.x,z-e.z),animal=e.kind==='beast';
      const face=dead?(e.fall??foeTurn):e.wind>0||dist(e,s)<2&&!e.timid?foeTurn:e.face??foeTurn;
      const base=height(e.x,e.z),back=Math.sin(face),side=Math.cos(face);
      const emerging=e.ambush&&e.kind==='dead'?s.seconds-s.ambushAt:e.drowned?s.seconds-s.ferry.moored:3;
      const emerge=!dead&&emerging<1.38?clamp(1-emerging/1.38,0,1):0;
      if(m.wild){
        const wake=e.keeper?clamp(1-(s.seconds-(e.risen??-10))/1.142,0,1):0;
        acrossGround(m,e.x,e.z,face,height,-wake*wake*(e.species==='leshy'?3.74:2.38));
      }else{
        const slope=dead?Math.atan2(height(e.x-back*1.41,e.z-side*1.41)-base,1.41):0;
        m.root.rotation.set(slope*fall,face,0,'YXZ');
        m.root.position.set(e.x,base-.366*emerge*emerge,e.z);
      }
      const since=s.seconds-(e.swingAt??-1),attack=e.wind>0||since<.36;
      const strike=!dead&&attack?{side:'right',duration:.71,t:e.wind>0?.31*(1-e.wind/(e.boss?.97:.72)):.32+since}:null;
      const pose=m.wild?animalPose(e,s.seconds,i*.721):{odometer:e.odometer,pace:e.moving};
      m.animate(dead?e.died:m.wild?s.seconds:t,dead?0:Math.min(1,(e.moving||0)/(animal?2.45:1.74)),strike?.92:0,{
        ...pose,strike,falling:f,emerge,recoil:Math.max(0,1-(s.seconds-(e.hitAt??-1))*4)
      });
      if(m.hands&&!dead&&!emerge&&dist(e,s)<26)m.conform(height);
      m.ring.position.copy(m.root.position);m.ring.position.y+=.072;
    }
    for(let o of objects){
      let m=valley.items[o.id];m.visible=visibleObject(s,o);
      if(o.type==='rune')m.scale.y=s.flags[o.id]?.48:1;
      if(o.type==='ore')m.visible=true;
    }
    valley.blades.rotation.z=t*.39;
    pollen.position.y=Math.sin(t*.74)*.581;pollen.position.x=Math.sin(t*.37)*1.45;
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];
      if(e.shaft){
        e.elapsed+=dt;
        if(e.elapsed>=e.life){e.m.removeFromParent();effects.splice(i,1);continue}
        e.m.visible=e.dart||e.elapsed>.037;
        const f=Math.max(0,(e.elapsed-.032)/Math.max(.01,e.life-.032));
        e.m.position.lerpVectors(e.a,e.b,f);
        e.m.position.y+=Math.sin(Math.PI*f)*(e.dart?.18:.095);
        continue;
      }
      e.life-=dt*e.rate;
      if(e.life<=0){e.m.removeFromParent();e.m.geometry.dispose();e.m.material.dispose();effects.splice(i,1);continue}
      e.m.scale.setScalar(e.life*1.45);
      e.m.material.opacity=Math.min(1,e.life*2);
    }
    camera.clearViewOffset();
    if(editor){
      valley.viewDepth.value=0;
      camera.fov=36;
      const zoom=preview?.zoom||0,small=s.hero.race===2;
      if(canvas.parentElement)document.getElementById('editor')?.classList.toggle('magnified',zoom>.18||preview?.mode==='bow');
      const back=Math.max(4.97,6.4/camera.aspect)*(small?.865:1)*(preview?.strike?1.243+(preview.strike.side==='front'?.232*Math.sin(rotation)**4:0):1)*(1-.627*zoom);
      camera.position.set(x+.24,y+(small?1.25:1.58)+.24*zoom,z+back);camera.lookAt(x,y+(small?.911:1.247)+(small?.28:.615)*zoom,z);
      camera.setViewOffset(innerWidth,innerHeight,innerWidth*.214,0,innerWidth,innerHeight);
    }else{
      camera.fov=53.5;
      // A shoulder offset opens a sightline past the hero at melee range.
      const close=s.foes.some(e=>!e.timid&&dist(s,e)<4.8&&(active(s,e)||s.seconds-e.died<1.6));
      duel+=((close?1:0)-duel)*(1-Math.exp(-dt*5));
      const lock=new T.Vector3(x,s.swim?.23:y+1.36-duel*.035,z);
      const dir=new T.Vector3(-Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),Math.cos(s.yaw)*Math.cos(s.pitch));
      const shoulder=new T.Vector3(Math.cos(s.yaw),0,Math.sin(s.yaw));
      const watching=s.ferry.deadline||s.ferry.phase==='ashore';
      const dockView=watching?clamp((10-Math.hypot(s.x-32,s.z+7))/4,0,1):0;
      framing+=(dockView-framing)*(1-Math.exp(-dt*3.4));
      dir.y+=framing*.087;
      const flank=duel*(1-framing);
      dir.addScaledVector(shoulder,flank*.458);dir.y+=duel*.127+framing*duel*.18;dir.normalize();
      let back=s.zoom;
      for(let d=.55;d<s.zoom;d+=.22){
        let px=x+d*dir.x,pz=z+d*dir.z;
        if(Math.abs(px)<205&&pz> -225&&pz<150&&blocked(px,pz,.18,true)){back=Math.max(.06,d-.27);break}
      }
      // When the wall forces a very short boom, look from just above
      // the hero's shoulder so their own head never covers the scene.
      if(back<1.6){
        player.root.visible=false;
        camera.fov=65.5;
        lock.y=(s.swim?0:y)+eyeHeight(s);
        dir.set(-Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),Math.cos(s.yaw)*Math.cos(s.pitch));
        back=.045;
      }
      valley.viewDepth.value=back;
      camera.position.copy(lock).addScaledVector(dir,back);
      if(!s.swim)camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+.49);
      if(back>1.6){const drift=.68+flank*.11+framing*.14;lock.addScaledVector(shoulder,drift);camera.position.addScaledVector(shoulder,.86*drift)};
      if(s.aiming||s.aimPhase>0){
        const v=s.aimPhase??1,t=v*v*(3-2*v);
        const prev=lock.clone(),eye=camera.position.clone();
        camera.fov+=(39-camera.fov)*t;
        lock.set(x,y+(back<1.6?eyeHeight(s):1.53),z);
        dir.set(-Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),Math.cos(s.yaw)*Math.cos(s.pitch));
        const first=back<1.6;
        if(!first)lock.addScaledVector(shoulder,.62);
        back=first?.08:Math.min(back,2.1);
        camera.position.lerpVectors(eye,lock.clone().addScaledVector(dir,back),t);
        lock.lerp(prev,1-t);
        back=camera.position.distanceTo(lock);
        for(let d=.42;d<back;d+=.17){
          const u=d/back;
          if(blocked(lock.x+(camera.position.x-lock.x)*u,lock.z+(camera.position.z-lock.z)*u,.145,true)){
            const cut=Math.max(.08,d-.195);
            camera.position.lerp(lock,1-cut/back);back=cut;break;
          }
        }
        if(back<1.6&&!first){
          lock.set(x,y+eyeHeight(s),z);player.root.visible=false;back=.06;
          camera.position.copy(lock).addScaledVector(dir,back);
        }
        valley.viewDepth.value=back;
      }
      camera.lookAt(lock);
      // Keep the hero readable when a follower is directly between them and the camera.
      for(const id in characters){
        const m=characters[id].root;
        if(!m.visible)continue;
        const dx=m.position.x-x,dz=m.position.z-z;
        const behind=-dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw);
        const across=Math.abs(dx*Math.cos(s.yaw)+dz*Math.sin(s.yaw));
        if((behind>1||back<1.6&&behind>0)&&behind<back+.45&&across<.56)m.visible=false;
      }
    }
    camera.updateProjectionMatrix();sky(s,t,camera,atmos);
    shade(s,editor,player,characters,enemies,herd);
    const first=!editor&&!player.root.visible&&!s.ferry.hauling&&(
      s.swim||!s.sheathed||s.gait?.weight>.08||s.seconds-s.equip?.at<.42);
    if(first)arms??=armsRig({...s.hero,armed:true,armor:s.flags.armor,sword:s.flags.sword});
    camera.updateMatrixWorld(true);
    for(const id in characters)rangeFor(characters[id],camera.position,camera.fov);
    for(const m of enemies)rangeFor(m,camera.position,camera.fov);
    flights.draw(t,dt);
    applySteel(player.weapon,s,blood&&!editor);
    if(first)applySteel(arms.weapon,s,blood);
    film.draw(scene,camera,atmos,quality,editor,false,s.recoil||0,
      first?()=>arms.draw(renderer,s,t,run,swing,camera,sun,skyLight):null);
  }
  let portraits;
  requestIdleCallback(()=>{
    if(portraits)return;
    portraits=portraitRoom(renderer);portraits.warm();
  },{timeout:4200});
  function illustrate(s){
    if(!document.querySelector('canvas[data-actor]'))return portraits?.drop();
    portraits??=portraitRoom(renderer);
    portraits.describe(s);
  }
  const updatePortrait=(t,voice)=>portraits?.update(t,voice);
  return {draw,makeHero,illustrate,updatePortrait,project,effect,changeDetail,sight:()=>({origin:camera.position,dir:camera.getWorldDirection(new T.Vector3())}),dreamProject:p=>dreamScene?.project(p)};
}
