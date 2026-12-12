import {inside} from './interior.js';
import {traces,spinner} from './traces.js';
import {T,node,cyl,ball,bake,dispose,beast,rand,tau,cloths} from './art.js';
import {residentMotion} from './crafts.js';
import {animal} from './fauna.js';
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
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.056,169);
  const sun=new T.DirectionalLight(0xffe7b6,2.52),skyLight=new T.HemisphereLight(0xfff6eb,0xb6b1db,1.73);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{top:25,left:-25,right:25,bottom:-25,near:.5,far:106});
  sun.shadow.bias=-.00035;sun.shadow.normalBias=.027;
  scene.add(sun,sun.target,skyLight);
  const sky=new T.Mesh(new T.SphereGeometry(137,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},north:{value:0},top:{value:new T.Color()},horizon:{value:new T.Color()}},
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform vec3 top,horizon;uniform float night,north;
      void main(){vec3 dir=normalize(v);float h=max(0.,dir.y);
      vec3 color=mix(horizon,top,pow(min(h*1.65,1.),.66));
      float a=max(0.,dot(dir,normalize(vec3(-.6,.47,-.9))));
      color+=vec3(1.,.76,.39)*(.45*pow(a,9.)+pow(a,2000.))*(1.-night);
      vec2 w=dir.xz/max(.055,h)*3.;
      float clouds=sin(w.x+.51*sin(w.y*1.6))+cos(w.y*1.17+.77*cos(w.x))+.53*sin(w.x*2.7+w.y)+.24*cos(w.y*5.5);
      color=mix(color,vec3(1.,.92,.8),smoothstep(.76,2.1,clouds)*.34*smoothstep(.04,.31,h)*(1.-night));
      vec2 uv=vec2(atan(dir.x,-dir.z),dir.y);
      vec2 cell=floor(uv*114.);
      float stars=step(.992,fract(sin(dot(cell,vec2(34.56,13.71)))*34567.));
      color+=vec3(.75,.85,1.)*stars*night*smoothstep(.03,.24,h)*(1.-smoothstep(.0,.158,length(fract(uv*114.)-.5)));
      vec2 p=uv-vec2(-.24,.23);
      color+=vec3(.44,.8,1.)*max(north,night)*(.005/(.002+length(p))+1.94*exp(-min(abs(p.x),abs(p.y))*1450.-length(p)*55.));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  }));scene.add(sky);
  scene.fog=new T.FogExp2(0x9ecaee,.019);
  const shade=contactShadows(scene);
  const valley=buildScene(scene),characters={},enemies=[],effects=[];
  const motes=new T.BufferGeometry(),coords=[];
  for(let i=0;i<620;i++)coords.push(rand()*70-35,rand()*8,rand()*77-43);
  motes.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const pollen=new T.Points(motes,new T.PointsMaterial({color:0xffe689,size:.056,transparent:true,opacity:.81}));scene.add(pollen);
  for(const [id,p] of Object.entries(people)){
    const kind=p.race||(['elen','alva'].includes(id)?'elf':['bren','veya'].includes(id)?'dwarf':id==='ork'?'orc':'human');
    const female=['gateEast','rada','lina','veya','alva','vera','ursa','mira','dora','herder','ruta'].includes(id);
    const peasant=!['gateEast','gateWest','guard','dan','ruan','sever','ork','ursa','alva','elen','loth','sen'].includes(id);
    characters[id]=person(scene,{peasant,healer:id==='ruta',hat:['herder','farmer','rada','folk1','worker','dora'].includes(id),fighter:['guard','ruan','dan','gateWest','gateEast'].includes(id),armor:!peasant,sword:true,cloth:id==='ruta'?2:p.color,hair:id==='ruta'?0:id==='ruan'?2:kind==='elf'?3:id==='sever'?5:id==='rada'?1:p.color,body:female?1:0,face:['bren','sever','torr','ost','ruan'].includes(id)?2:id==='lina'?1:0,skin:id==='ruta'||id==='ruan'?0:p.color%3,style:['alva','lina','elen','torr'].includes(id)?2:female?1:0},kind);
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
  let player,signature='',clock=0,quality=true,duel=0;
  const prints=traces(scene);
  const specter=beast(scene,true);
  const aura=new T.Mesh(new T.RingGeometry(.79,.87,40),new T.MeshBasicMaterial({color:0xffe39e,side:T.DoubleSide}));
  scene.add(aura);aura.rotation.x=-Math.PI*.5;
  const sigil=new T.PointLight(0x56b6ff,0,3.8);scene.add(sigil);
  const color=(x,y,n)=>new T.Color(x).lerp(new T.Color(y),n);
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(quality?Math.min(devicePixelRatio,1.5):.75);
    renderer.setSize(innerWidth,innerHeight,false);
  }
  resize();addEventListener('resize',resize);
  function changeDetail(){quality=!quality;renderer.shadowMap.enabled=quality;resize();return quality}
  function makeHero(h,flags={}){
    let sig=JSON.stringify([h,!!flags.armor,!!flags.sword]);
    if(sig===signature)return;
    if(player)dispose(player.root);
    player=person(scene,{...h,armed:true,armor:flags.armor,sword:flags.sword});signature=sig;
  }
  function ensureEnemies(s){
    if(enemies.length)return;
    for(const e of s.foes){
      const creature=e.species==='spider'?spinner(scene):e.kind==='beast'?animal(scene,e.species):e.boss?beast(scene,true):person(scene,{hair:4,skin:e.kind==='orc'?1:2,face:1,body:0,scout:e.scout,riverLost:e.ambush,raider:e.kind==='raider',cloth:e.kind==='orc'?2:e.kind==='raider'?5:4,fighter:true},e.kind==='raider'?'human':e.kind);
      const ring=new T.Mesh(new T.RingGeometry(e.boss?1.26:.614,e.boss?1.34:.671,48),new T.MeshBasicMaterial({color:0xff492d,side:T.DoubleSide,transparent:true,opacity:.73}));
      scene.add(ring);ring.rotation.x=-Math.PI*.5;enemies.push({...creature,ring});
    }
  }
  // A fixed particle pool avoids allocating a new geometry on every hit.
  const drops=[],pool=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x6d0510,roughness:.4}),192);
  const marker=new T.Object3D(),up=new T.Vector3(0,1,0);pool.frustumCulled=false;pool.count=0;scene.add(pool);
  function scatter(p){
    for(let i=0;i<18;i++){
      const a=rand()*tau,v=.6+rand()*2.2;
      if(drops.length>=192)drops.shift();
      drops.push({x:p.x,y:height(p.x,p.z)+(p.kind==='beast'?.76:1.28),z:p.z,u:Math.cos(a)*v,w:Math.sin(a)*v,v:rand()*3.4-.28,r:(p.hero?.49:1)*(.009+rand()**2*.035),age:0});
    }
  }
  function drips(dt,visible){
    pool.count=0;
    for(let j=drops.length-1;j>=0;j--){
      const d=drops[j];d.age+=dt;
      if(!visible||d.age>19){drops.splice(j,1);continue}
      const r=d.r*Math.min(1,19-d.age);
      if(!d.rest){
        d.x+=d.u*dt;d.z+=d.w*dt;d.v-=11.6*dt;d.y+=d.v*dt;
        const floor=height(d.x,d.z)+.013;
        if(d.y<=floor){
          d.y=floor;d.rest=true;
          d.ground=new T.Vector3(height(d.x-.03,d.z)-height(d.x+.03,d.z),.06,height(d.x,d.z-.03)-height(d.x,d.z+.03)).normalize();
        }
      }
      marker.position.set(d.x,d.y,d.z);
      if(d.rest){
        marker.quaternion.setFromUnitVectors(up,d.ground);
        marker.scale.set(r*2.35,.007,r*1.89);
      }else{
        marker.rotation.set(d.w*.15,0,-d.u*.13);
        marker.scale.set(r*.71,r*1.91,r*.71);
      }
      marker.updateMatrix();pool.setMatrixAt(pool.count++,marker.matrix);
    }
    pool.instanceMatrix.needsUpdate=true;
  }
  function effect(kind,from,to,value){
    if(kind==='blood')return scatter(from);
    if(kind==='slash'||kind==='hit')return;
    const bolt=['arrow','spark','frost','chain','ally','link'].includes(kind),hit=kind==='hit',cut=kind==='slash';
    if(!bolt&&!hit&&!cut&&!['heal','block'].includes(kind))return;
    const c=cut?0xffe5a1:hit?0xff6a37:kind==='heal'?0x67ffa8:({spark:0xff9f37,frost:0x58dcff,chain:0xb881ff,link:0xdaa7ff,arrow:0xffdea1}[kind]||0x54faff);
    const m=new T.Mesh(cut?new T.TorusGeometry(1.26,.046,5,21,3.54):new T.IcosahedronGeometry(bolt?.147:.22,1),new T.MeshBasicMaterial({color:c,transparent:true}));
    scene.add(m);
    let point=p=>new T.Vector3(p.x,p.y??height(p.x,p.z)+1.08,p.z);
    const a=point(from),b=point(to||from);
    if(kind==='arrow'){a.y+=.36;a.x+=Math.cos(from.yaw)*.19;a.z+=Math.sin(from.yaw)*.19}
    if(cut){m.rotation.order='YXZ';m.rotation.set(value==='front'?.37:1.41,-from.yaw,value==='right'?2.9:0);a.y-=.036}
    if(bolt){m.position.copy(a);m.lookAt(b);if(kind==='arrow')m.scale.set(.12,.12,3.4);else m.scale.z=kind==='spark'?1.93:3.74}
    m.position.copy(a);effects.push({m,a,b,life:1,bolt,cut,kind,rate:kind==='arrow'?1/value:bolt?4.7:5.7});
  }
  function project(p,h=2.2){
    let v=new T.Vector3(p.x,p.y!=null?p.y+h-1.55:height(p.x,p.z)+h,p.z).project(camera);
    return v.z<1&&v.z>0&&Math.abs(v.x)<1.07&&Math.abs(v.y)<1.07?[(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]:null;
  }
  function draw(s,dt,editor,rotation,run,swing,blood=true,preview=null){
    clock+=dt;const t=clock;
    ensureEnemies(s);
    makeHero(s.hero,s.flags);
    player.root.visible=true;
    if(s.room&&!editor){rooms(renderer,s,player,run);scene.add(player.root);return}
    if(s.dream&&!editor){
      dreamScene??=arden();dreamScene.draw(renderer,s.dream,player,run);scene.add(player.root);return;
    }
    const phase=s.clock%24;
    const n=editor?0:clamp((Math.cos(phase/24*tau)+.12)*2+.14,0,1);
    sky.material.uniforms.night.value=n;
    sky.material.uniforms.north.value=!editor&&s.flags.book?1:0;
    valley.update(s,t,n);prints(s);
    drips(dt,!editor&&blood);
    const threat=s.flags.end?(s.flags.end==='break'?1:0):s.flags.guard?.28:s.flags.clan?.94:s.flags.oak?.79:s.flags.forge?.58:s.flags.book?.41:s.flags.start?.24:0;
    sky.material.uniforms.top.value=color(0x59748b,0x101425,n);
    sky.material.uniforms.horizon.value=color(0xffd697,0x465274,n);
    scene.fog.color=color(0x96a6a8,0x263344,n).lerp(new T.Color(0x536673),threat*.52);
    const tide=s.ferry.deadline?clamp(1-Math.hypot(s.x-34,s.z+10)/36,0,1)*clamp((s.seconds-s.ferry.started)*.39,0,1):0;
    scene.fog.color.lerp(new T.Color(0x44647a),tide*.64);
    scene.fog.density=editor?.057:.021+threat*.024+tide*.024;
    skyLight.intensity=1.44-n*.68-threat*.21;skyLight.color=color(0xc0ddf3,0x889bd5,n);
    sun.intensity=2.07-1.3*n-threat*.56;sun.color=color(0xffd394,0x91bbff,n);
    const x=editor?0:s.x,z=editor?24:s.z,y=height(x,z);
    const light=editor?.7:(phase-6)*Math.PI/12;
    sun.position.set(x-27*Math.cos(light),y+18+Math.max(0,Math.sin(light))*21,z+17);sun.target.position.set(x,y,z);
    sun.shadow.camera.updateProjectionMatrix();
    focus.position.set(x+1.1,y+2.1,z+1.7);focus.intensity=editor?3:1.55+n*2.35;
    stand.visible=editor;stand.position.set(x,y+.22,z);
    player.root.position.set(x,y+(editor?.23:0),z);
    player.root.rotation.set(0,editor?rotation:s.ferry.hauling?Math.PI-.09:s.motion&&s.motion.kind!=='step'?Math.atan2(s.motion.x,s.motion.z):Math.PI-s.yaw,0);
    if(s.swim&&!editor)player.root.position.y=-1.52;
    player.animate(t,editor?0:run,editor?0:swing,preview||s);
    const focusTarget=s.foes[s.lock];
    aura.visible=!!focusTarget&&!editor;
    if(aura.visible)aura.position.set(focusTarget.x,height(focusTarget.x,focusTarget.z)+.139,focusTarget.z);
    sigil.intensity=editor||s.mode==='blade'||s.mode==='bow'?0:2.4+swing*5;
    sigil.color.set(s.mode==='spark'?0xff8c32:s.mode==='chain'?0xa24aff:0x57cdff);
    sigil.position.set(x+Math.sin(s.yaw),y+1.11,z-Math.cos(s.yaw));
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
      const age=s.seconds-(p.swingAt??(p.hitAt||0)-2.35);
      const strike=age>=0&&age<.52?{side:'left',duration:.64,t:age+.12}:null;
      m.act(s.seconds,dt,p,s.party[id],{swim,strike,odometer:p.odometer,ferry:id==='guard'&&s.ferry.crewHaul?{hauling:true,rope:s.ferry.rope}:null});
    }
    for(let i=0;i<s.foes.length;i++){
      const e=s.foes[i],m=enemies[i],dead=e.hp<=0&&!!e.loot;
      m.root.visible=!!(active(s,e)||dead)&&!editor&&dist(e,s)<39;
      m.ring.visible=m.root.visible&&!dead&&e.wind>0;
      if(!m.root.visible)continue;
      const f=dead?clamp((s.seconds-e.died)/.56,0,1):0,fall=f*f*(3-2*f);
      const foeTurn=Math.atan2(x-e.x,z-e.z),animal=e.kind==='beast';
      const face=dead?e.fall:e.wind>0||dist(e,s)<2&&!e.timid?foeTurn:e.face??foeTurn;
      const slope=dead?Math.atan2(height(e.x-Math.cos(face)*1.62,e.z+Math.sin(face)*1.62)-height(e.x,e.z),1.62):0;
      m.root.rotation.set(0,face,(Math.PI*.5-slope)*fall,'YXZ');
      m.root.position.set(e.x,height(e.x,e.z)-(e.ambush&&e.kind==='dead'&&!dead?1.57*clamp(.89-(s.seconds-s.ambushAt),0,1):e.drowned&&!dead?.97*clamp(1-(s.seconds-s.ferry.moored)/1.07,0,1):0)+fall*(e.boss?.53:animal?e.species==='hare'?.14:.312:.233),e.z);
      const since=s.seconds-(e.swingAt??-1),attack=e.wind>0||since<.36;
      const strike=!dead&&attack?{side:'right',duration:.71,t:e.wind>0?.31*(1-e.wind/(e.boss?.97:.72)):.32+since}:null;
      m.animate(dead?e.died:t,dead?0:Math.min(1,(e.moving||0)/(animal?2.45:1.74)),strike?.92:0,{strike,odometer:e.odometer,recoil:Math.max(0,1-(s.seconds-(e.hitAt??-1))*4)});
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
      const e=effects[i];e.life-=dt*e.rate;
      if(e.life<=0){e.m.removeFromParent();e.m.geometry.dispose();e.m.material.dispose();effects.splice(i,1);continue}
      if(e.bolt){e.m.position.lerpVectors(e.a,e.b,1-e.life);if(e.kind==='arrow')e.m.position.y+=Math.sin(Math.PI*e.life)*.075}
      else if(e.cut)e.m.rotation.z+=dt*14;
      else e.m.scale.setScalar(e.life*1.45);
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
      camera.fov=58;
      // A shoulder offset opens a sightline past the hero at melee range.
      const close=s.foes.some(e=>!e.timid&&dist(s,e)<4.8&&(active(s,e)||s.seconds-e.died<1.6));
      duel+=((close?1:0)-duel)*(1-Math.exp(-dt*5));
      const lock=new T.Vector3(x,s.swim?.23:y+1.47-duel*.09,z);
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
        lock.y=y+(s.swim?.32:s.hero.race===2?1.14:s.hero.race===1?1.815:1.732);
        back=Math.min(back,.18);
      }
      valley.viewDepth.value=back;
      camera.position.copy(lock).addScaledVector(dir,back);
      camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+.49);
      if(back>1.6)lock.addScaledVector(shoulder,flank*.498+framing*(.786-.51*duel));
      if(s.aiming){
        camera.fov=39;
        lock.set(x,y+1.53,z);
        dir.set(-Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),Math.cos(s.yaw)*Math.cos(s.pitch));
        const first=back<1.6;
        if(!first)lock.addScaledVector(shoulder,.62);
        back=first?.08:Math.min(back,2.1);
        for(let d=0;d<back;d+=.16)if(blocked(lock.x+dir.x*d,lock.z+dir.z*d,.12,true)){
          back=.08;lock.set(x,y+1.56,z);player.root.visible=false;break;
        }
        camera.position.copy(lock).addScaledVector(dir,back);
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
    camera.updateProjectionMatrix();sky.position.copy(camera.position);
    shade(s,editor,player,characters,enemies);
    renderer.render(scene,camera);
  }
  let portraits;
  // A single small offscreen context serves the inventory and the entire address book.
  function illustrate(s){
    const canvases=document.querySelectorAll('canvas[data-actor]');
    if(!canvases.length)return;
    if(!portraits){
      const stage=new T.Scene(),lens=new T.PerspectiveCamera(26,1,.01,20);
      const screen=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      const sun=new T.DirectionalLight(0xffedcd,2.1),rim=new T.DirectionalLight(0x9fe5ff,3);
      sun.position.set(-2,3,3);rim.position.set(1,1,-1);
      stage.add(sun,rim,new T.HemisphereLight(0xfff5e8,0xcca586,1.66));
      portraits={stage,lens,screen,cache:new Map()};
    }
    const {stage,lens,screen,cache}=portraits;
    for(const canvas of canvases){
      const id=canvas.dataset.actor,hero=id==='player';
      const ctx=canvas.getContext('2d');
      if(!hero&&cache.has(id)){ctx.drawImage(cache.get(id),0,0);continue}
      const actor=hero?player:characters[id];
      if(!actor)continue;
      if(hero)actor.animate(0,0,0,{...s,sheathed:true,strike:null,motion:null,guardBlend:0,swim:false,lock:-1,ready:0});
      // Cloning a skinned mesh alone leaves its bones bound to the world rig.
      const model=hero?actor.root:actor.head.clone();
      const saved=hero?{parent:model.parent,rotation:model.rotation.clone(),position:model.position.clone(),visible:model.visible}:null;
      model.visible=true;model.rotation.set(0,hero?-.27:.24,0);model.position.set(0,0,0);
      if(!hero)model.scale.setScalar(1);
      stage.add(model);
      const y=hero?.99:.056;
      lens.position.set(0,y+.045,hero?4.7:1.04);lens.lookAt(0,y,0);
      lens.aspect=canvas.width/canvas.height;lens.updateProjectionMatrix();
      screen.setSize(canvas.width,canvas.height,false);screen.render(stage,lens);
      ctx.drawImage(screen.domElement,0,0);stage.remove(model);
      if(hero){
        model.position.copy(saved.position);model.rotation.copy(saved.rotation);model.visible=saved.visible;
        saved.parent.add(model);model.updateMatrixWorld(true);
      }else cache.set(id,canvas);
    }
  }
  return {draw,makeHero,illustrate,project,effect,changeDetail,sight:()=>({origin:camera.position,dir:camera.getWorldDirection(new T.Vector3())}),dreamProject:p=>dreamScene?.project(p)};
}
