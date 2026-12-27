// The studio owns only a camera and an illuminated floor. Its subjects come
// from the game factories. No second set of "showcase" models or keyframes.
import {T,node,dispose} from './art.js';
import {measures,poseForMeasure} from './ruler.js';
import {season,noiseCode} from './land.js';
import {cycles} from './duel.js';
import {assistPose} from './assist.js';
import {residentMotion} from './crafts.js';
import {sawBench} from './village.js';
import {join} from './joinery.js';
import {trade,stations} from './routines.js';
import {armsRig} from './first-person.js';
import {previewSpeech} from './diction.js';
import {clamp} from './world.js';
export const lighting={
  forge:['У очага',0xffb16f,0x8097c4,0xffd294,0x6e3e32,0x10111b,0x35252a,0xffa151,1.18,.7],
  studio:['Мастерская',0xffe6c6,0x8dbad1,0xffda96,0x886547,0x090f16,0x263e48,0xb0c3c4,1.02,0],
  day:['Свет дня',0xffecc9,0xc0e0fc,0xdbf8ff,0xd3c2b9,0x273b4b,0x7b9294,0x9abdc6,.92,.05],
  night:['Полярная ночь',0xbbd8ff,0x8197ec,0x4abcea,0x385475,0x050914,0x192844,0x769aca,1.22,1]
};
export const clips={
  field:['В дороге',4.2],idle:['С клинком',4.1],ready:['Стойка',3.3],walk:['Шаг',2.4],run:['Бег',1.82],dash:['Рывок',.89],roll:['Перекат',1.22],jump:['Прыжок',1.22],
  rush:['Спринт',1.89],retreat:['Шаг назад',2.2],strafe:['Вбок',1.8],swim:['Вплавь',3.06],
  left:['Удар справа',1.24],right:['Удар слева',1.24],front:['Выпад',1.16],guard:['Защита',1.85],bow:['Лук',2.61],
  spark:['Искра',1.37],frost:['Иней',1.37],chain:['Грозовая цепь',1.37],
  dart:['Гарпун',1.04],work:['За делом',5.8],chat:['Разговор',3.11],fall:['Падение',1.97],rise:['Пробуждение',1.94],look:['Насторожился',3.33],eat:['Пасётся',6],feed:['Бросок',2.15],turn:['Обзор',15]
};
export function samplePose(subject,action,part){
  const rig=subject.rig;if(!rig?.animate)return;
  const seconds=clips[action][1]*part,strike=cycles[action];
  if(rig.speak){if(action==='chat')rig.speak(...previewSpeech(seconds));else rig.speak()}
  const wave=Math.max(0,Math.sin(part*Math.PI));
  const idle=['field','walk','run','rush','retreat','strafe','swim'].includes(action);
  const s={mode:'blade',hero:subject.hero,ready:strike||action==='ready'?1:0,sheathed:idle,lock:-1,pitch:0,seconds,flags:{bow:subject.equipped},id:'study'};
  let gait=0,swing=0;
  if(rig.id==='worker'&&action==='work'&&!subject.bench){
    subject.bench=sawBench(rig.root);join(subject.bench);
  }
  if(subject.bench)subject.bench.visible=action==='work';
  if(subject.act?.prop)subject.act.prop.visible=false;
  if((action==='work'||action==='chat'||action==='dart')&&rig.id){
    subject.act??=residentMotion(rig.id,rig);
    const [x,z]=stations[rig.id]||[0,0];
    const work=action==='work';
    subject.act(seconds,1,{x,z,moving:0,activity:work?trade[rig.id]:'Прислушивается'},false,action==='dart'?
      assistPose({action:{mode:'throw',at:0,done:true}},seconds):{speaking:work?0:1});
    return {s,gait,swing};
  }
  if(strike){
    s.strike={...strike,side:action,t:clamp(seconds-.21,0,strike.duration),from:1};
    swing=Math.sin(Math.PI*s.strike.t/strike.duration);
  }
  if(idle&&action!=='field'){
    const speed={run:3.85,walk:1.55,rush:6.6,retreat:2.86,strafe:3.41,swim:2.55}[action];
    gait=action==='rush'||action==='run'?1:.45;
    s.odometer=seconds*speed;
    s.sprinting=action==='rush';s.swim=action==='swim';
    const phase={rush:4,run:3,walk:2,strafe:3,retreat:3,swim:2}[action]*part;
    s.gait={phase,pace:speed,weight:1,forward:action==='retreat'?-1:action==='strafe'?0:1,side:action==='strafe'?1:0};
  }
  if(action==='guard')s.guardBlend=Math.min(1,part*5,(1-part)*5);
  if(action==='bow'){
    s.flags.bow=true;s.mode='bow';
    const draw=seconds-.16,release=seconds-1.64;
    s.aiming=draw>=0&&release<.31;
    s.aimPhase=clamp(Math.min(draw*4.7,1-(release-.31)*4.3),0,1);
    s.charge=release>=0?0:clamp(draw/.82,0,1);
    if(release>=0&&release<.51)s.bowShot={at:1.64,power:1};
  }
  if(['spark','frost','chain'].includes(action)){
    s.mode=action;s.cast={mode:action,at:.39};
    swing=Math.sin(Math.PI*clamp((seconds-.39)/.34,0,1));
  }
  if(['roll','dash','jump'].includes(action)){
    const dash=action==='dash',duration=dash?.346:action==='jump'?.742:.714;
    s.ready=1;
    s.motion={kind:dash?'step':action,duration,t:clamp(seconds-(clips[action][1]-duration)/2,0,duration),
      x:dash?-1:0,z:dash?0:1,forward:dash?0:1,side:dash?1:0,span:dash?1.71:4.03,apex:.864};
  }
  if(action==='fall')s.falling=clamp((seconds-.21)/1.27,0,1);
  if(action==='rise')s.emerge=clamp(1-(seconds-.13)/1.38,0,1);
  if(action==='feed'){s.wind=.32*wave;s.bite=swing=wave**5}
  if(rig.wild){
    s.action=action;s.part=part;
    if(action==='feed')s.attack=clamp((seconds-.43)/1.31,0,1);
    if(gait)s.phase=part*2%1;
  }
  rig.animate(seconds,gait,swing,s);
  return {s,gait,swing};
}
function atmosphere(stage){
  const uniforms={top:{value:new T.Color()},edge:{value:new T.Color()},halo:{value:new T.Color()},phase:season.time};
  const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`varying vec2 coord;uniform vec3 top,edge,halo;uniform float phase;
      ${noiseCode}
      void main(){
        vec2 uv=coord;vec2 p=(uv-.5)*vec2(1.23,.86);
        float dust=cloud(uv*vec2(4.,2.)+vec2(.02*phase,2.1));
        float n=cloud(uv*vec2(7.,4.7)+vec2(.009*phase,1.)+dust);
        vec3 c=mix(edge,top,1.-smoothstep(.0,.75,length(p+vec2(0.,-.03))));
        c*=.43+.58*dust+.27*n;
        float window=1.-smoothstep(.12,.76,length((p+vec2(.12,-.289))*vec2(1.5,.87)));
        float shaft=smoothstep(.33,.86,grain(vec2((uv.x-.37*uv.y)*11.,.64)));
        c+=halo*(.042+.098*shaft)*window*(.45+dust*.71);
        c=mix(c,edge,smoothstep(.18,.0+1.,clamp(1.-uv.y*5.,0.,1.))*.61);
        c+=.16*halo*max(.0,n-.59)*(1.-smoothstep(.035,.57,abs(p.y+.345)));
        for(int i=1;i<=2;i++){
          float fi=float(i);vec2 b=(uv+phase*.005*vec2(.17,-1.)*fi)*vec2(24.,17.)*fi;
          float d=distance(fract(b),vec2(.5));float h=hash12(floor(b));
          c+=vec3(.513,.341,.13)*exp(-d*46.)*smoothstep(.928,.996,h)*(.69+.31*sin(phase+h*97.));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(hash12(gl_FragCoord.xy)-.5)*.021;
      }`
  });
  const wall=new T.Mesh(new T.PlaneGeometry(2,2),mat);wall.frustumCulled=false;wall.renderOrder=-9999;stage.add(wall);
  const ground=new T.Mesh(new T.PlaneGeometry(32,32),new T.ShadowMaterial({opacity:.49,transparent:true}));
  ground.receiveShadow=true;ground.rotation.x=-Math.PI*.5;stage.add(ground);
  const patch=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){float a=length(p-.5);gl_FragColor=vec4(.008,.003,.001,.79*exp(-a*a*19.));}`}));
  patch.rotation.x=-Math.PI*.5;stage.add(patch);
  return {uniforms,patch,ground};
}
export function studio(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.009,850);
  const measure=measures(scene);
  const main=new T.DirectionalLight(),rim=new T.DirectionalLight(),fill=new T.HemisphereLight(),bounce=new T.DirectionalLight(0xffcc9b,.31);
  main.castShadow=true;main.shadow.mapSize.set(2048,2048);
  main.shadow.bias=-.00015;main.shadow.normalBias=.0023;
  scene.add(main,main.target,rim,fill,bounce);
  const {uniforms,patch,ground}=atmosphere(scene);
  let subject=null,profile='studio',width,height,size=2,center,extent,arms;
  const pivot=node(scene),aim=new T.Vector3(),temp=new T.Vector3();
  function light(key){
    profile=key;
    const [,sun,sky,rimColor,floor,bg,top,shine,exposure,n]=lighting[key];
    uniforms.edge.value.set(bg);uniforms.top.value.set(top);uniforms.halo.value.set(shine);
    main.color.set(sun);rim.color.set(rimColor);fill.color.set(sky);fill.groundColor.set(floor);
    main.intensity=2.15-.49*n;rim.intensity=3.7+.61*n;fill.intensity=1.38-.63*n;
    main.position.set(-2.87,3.8,3.47).multiplyScalar(size);
    main.target.position.set(0,0,0);
    rim.position.set(1.65,2.07,-2.61);bounce.position.set(1.1,.29,1.54);
    bounce.intensity=key==='forge'?.53:key==='night'?.19:.44;
    Object.assign(main.shadow.camera,{top:size,left:-size,right:size,bottom:-size,near:.03,far:size*12});main.shadow.camera.updateProjectionMatrix();
    renderer.toneMappingExposure=exposure;season.night.value=n;
  }
  function resize(w,h){
    const W=Math.round(w||canvas.clientWidth),H=Math.round(h||canvas.clientHeight);
    if(!W||!H||(width===W&&height===H))return;
    width=W;height=H;camera.aspect=W/H;
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(W,H,false);
  }
  function set(item){
    arms?.dispose();arms=null;
    if(subject){dispose(subject.root);subject.cleanup?.()}
    subject=item;const root=subject.root;
    pivot.rotation.set(0,0,0);pivot.position.set(0,0,0);pivot.add(root);
    samplePose(subject,'field',0);root.updateWorldMatrix(true,true);
    const box=new T.Box3();
    root.traverseVisible(o=>{
      if(!o.geometry?.attributes.position)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    if(subject.grade!=null)box.min.y=subject.grade;
    extent=box.getSize(new T.Vector3());center=box.getCenter(new T.Vector3());
    if(subject.rig?.hands){
      center.set(0,.99*subject.rig.body.scale.y,0);
      extent.set(1.26,2.07*subject.rig.body.scale.y,1.06);
    }
    root.position.sub(center);
    size=Math.max(extent.y,extent.x,extent.z,.125);
    renderer.clippingPlanes=subject.grade==null?[]:[new T.Plane(new T.Vector3(0,1,0),extent.y*.5)];
    ground.position.y=subject.rig?.hands?-.991*subject.rig.body.scale.y:-extent.y*.5;ground.scale.setScalar(size);
    patch.position.y=ground.position.y+.0004;patch.scale.set(Math.max(.36*size,extent.x*1.32),Math.max(.5*size,extent.z*1.77),1);
    light(profile);
    return subject;
  }
  function draw(view){
    if(!subject)return;
    const {zoom=1,spin=-.42,tilt=.037,pan=0,heightOffset=0,mode='frame',action='field',part=.3,time=0}=view;
    resize();
    season.time.value=time;season.wind.value=.24;
    const checking=!!subject.rig?.hands&&(mode==='measure'||mode==='side');
    const first=mode==='eyes'&&subject.hero;
    let pose;
    if(checking){
      samplePose(subject,'field',0);poseForMeasure(subject.rig);
    }else if(subject.animate)subject.animate(view);else pose=samplePose(subject,action,part);
    pivot.visible=patch.visible=ground.visible=!first;
    pivot.rotation.y=spin;pivot.position.set(0,0,0);pivot.updateMatrixWorld(true);
    const ortho=measure(subject.rig,checking,camera.aspect,zoom,pan*size,heightOffset*size);
    if(ortho){renderer.render(scene,ortho);return}
    if(first){
      arms??=armsRig(subject.hero);
      camera.position.set(0,0,0);camera.rotation.set(0,0,0);
      camera.updateProjectionMatrix();renderer.render(scene,camera);
      arms.draw(renderer,pose.s,pose.s.seconds,pose.gait,pose.swing,camera,main,fill,
        {spin,tilt,zoom,pan,heightOffset});
      return;
    }
    let framing=1.19*Math.max(extent.y,(extent.x+.33*extent.z)/camera.aspect);
    if(subject.rig?.wild){
      const cross=Math.hypot(extent.x*Math.cos(spin),extent.z*Math.sin(spin));
      framing=Math.max((1.21*cross+.27*extent.x)/camera.aspect,1.36*extent.y,
        1.13*extent.y+.48*extent.z*Math.abs(Math.cos(spin)));
      if(action==='feed'||action==='run')framing*=1.11;
    }
    if(subject.rig?.hands){
      framing=Math.max(2.31*subject.rig.body.scale.y,(action==='field'?1.37:2.22)/camera.aspect);
      if(action==='jump')framing=Math.max(framing,3.21);
      if(action==='front'||action==='bow'||action==='left'||action==='right')framing*=1.11;
    }
    if(view.thumb&&subject.rig?.hands){
      subject.rig.head.getWorldPosition(aim);framing=.571*subject.rig.body.scale.y;aim.y-=.088;
    }else if(mode==='face'&&subject.rig?.wild&&subject.rig?.head){
      subject.rig.head.getWorldPosition(aim);
      const spirit=['leshy','vodyanoy'].includes(subject.rig.species);
      const {scale,species}=subject.rig;
      const [offset,up,span]=({boar:[.22,0,1.09],hare:[.066,.107,.63],ewe:[.197,.044,.812],
        spider:[.186,.042,1.087],harbinger:[.133,0,1.397],horse:[.342,-.17,1.98],cow:[.408,-.14,2.573]})[species]||[spirit?.29:.238,0,spirit?1.66:1.55];
      aim.addScaledVector(temp.set(0,up,offset).applyQuaternion(pivot.quaternion),scale);
      framing=scale*span*Math.max(1,.933/camera.aspect);
    }else if(mode==='face'&&subject.rig?.head){
      subject.rig.head.getWorldPosition(aim);aim.y-=.042;framing=.645*Math.max(1,.58/camera.aspect);
    }else if((mode==='hand'||mode==='string')&&subject.rig?.hands){
      const palm=subject.rig.hands[mode==='hand'&&action==='bow'?1:0];palm.socket.getWorldPosition(aim);framing=.449;
    }else if(mode==='bust'&&subject.rig?.head){
      subject.rig.head.getWorldPosition(aim);aim.y-=.207;framing=1.096;
    }else aim.set(0,0,0);
    if(mode==='frame'&&(action==='work'||action==='dart')){
      if(subject.bench?.visible){
        aim.add(temp.set(.119,-.011,.393).applyQuaternion(pivot.quaternion));
        framing=Math.max(framing,2.087);
      }
      framing=Math.max(framing,3.126/camera.aspect);
    }
    if(action==='jump'&&mode==='frame'&&!view.thumb)aim.y+=.422;
    if(subject.rig?.wild&&action==='fall'){
      aim.y-=.204*extent.y*(pose?.s?.falling||0);
      framing=Math.max(framing,extent.y*1.72/camera.aspect);
    }
    if(subject.rig?.hands&&(action==='fall'||action==='rise')&&mode==='frame'&&!view.thumb){
      const down=pose?.s?.falling||pose?.s?.emerge||0;
      const weight=clamp((down-.28)/.43,0,1)*subject.rig.body.scale.y;
      aim.addScaledVector(temp.set(0,-.496,-.562).applyQuaternion(pivot.quaternion),weight);
      framing=Math.max(framing,(2.43+weight*.39)/camera.aspect);
    }
    if(action==='swim'&&mode==='frame'&&!view.thumb){
      aim.y+=.284;framing=Math.max(framing,2.95/camera.aspect);
    }
    aim.x+=pan*size;aim.y+=heightOffset*size;
    const d=framing/(zoom*2*Math.tan(camera.fov*Math.PI/360));
    camera.position.copy(aim).add(temp.set(0,Math.sin(tilt)*d,Math.cos(tilt)*d));
    camera.lookAt(aim);camera.near=Math.max(.001,d*.017);camera.far=Math.max(d+size*9,8);
    camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  return {set,draw,resize,light,scene,camera,renderer,get subject(){return subject}};
}
