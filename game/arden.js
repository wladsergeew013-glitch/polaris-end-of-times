import {T,node,box,bar,cyl,bake,ball,tau} from './art.js';
import {flame} from './flame.js';
import {mountainPass} from './pass.js';
import {post,glass} from './vigil.js';
import {person} from './figures.js';
import {beacons} from './cycle.js';

// The wall has its own origin and camera. The sleeping party and the state
// of the valley stay exactly where the player left them.
export function arden(){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(59,1,.06,238);
  const city=node(scene),wall=node(scene),windows=node(scene),lamps=[],skyMoods={ferry:0,siege:1,well:2,vigil:3};
  let seed=140;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sky=new T.Mesh(new T.SphereGeometry(207,48,30),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{t:{value:0},mood:{value:0}},
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform float t,mood;
      void main(){
        vec3 n=normalize(v);
        float a=atan(n.x,-n.z),h=n.y,ash=float(mood==1.),deep=float(mood==2.);
        vec3 rim=mix(vec3(.84,.16,.085),vec3(.11,.47,.47),deep);
        vec3 col=mix(vec3(.008,.025,.089),rim,exp(-abs(h+.018)*7.));
        float w=h-.15-.055*sin(a*7.+.34*t)-.032*cos(a*14.3+t*.21);
        vec3 aurora=mix(vec3(.018,.58,.67),vec3(.88,.02,.22),ash);
        float band=exp(-abs(w)*10.)*smoothstep(.0,.034,w+.014);
        col+=aurora*band*(.43+.13*sin(a*109.+t+w*7.)+.08*cos(a*199.-t)*sin(a*313.));
        vec2 uv=vec2(a+.295,h-.284);
        float d=length(uv);
        col+=mix(vec3(.53,.87,1.),vec3(1.,.24,.05),ash)*(.013/(d+.006)+.09*exp(-abs(d-.078)*440.));
        col+=1.36*exp(-min(abs(uv.x),abs(uv.y))*890.-d*23.);
        col+=.71*exp(-abs(abs(uv.x)-abs(uv.y))*960.-d*54.);
        if(ash>.5&&d<.059)col=vec3(.019,.004,.046)+.11*pow(d/.06,9.);
        if(mood>2.5)col+=vec3(.29,.56,.99)*exp(-d*9.)*(.674+.224*sin(t*1.5));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));scene.add(sky);
  const stars=[],snow=[];
  for(let i=0;i<2300;i++){
    const a=tau*rng(),h=rng()*1.34;
    stars.push(140*Math.cos(a)*Math.cos(h),140*Math.sin(h),140*Math.sin(a)*Math.cos(h));
    if(i<720)snow.push(38*rng()-19,29*rng()-11,56*rng()-35);
  }
  function dots(pos,c,sz,attenuate){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    const m=new T.Points(g,new T.PointsMaterial({color:c,size:sz,fog:false,sizeAttenuation:attenuate,transparent:true,opacity:.73,depthWrite:false}));
    scene.add(m);return m;
  }
  dots(stars,0xffebcf,1.6,false);
  const sparks=dots(snow,0xffe6ca,.045,true);
  const stone=0x5c7092,slate=0x263552,ice=0xabc8df,gold=0xd19351;
  function tower(x,z,r,h,spire=true){
    const p=node(city,x,0,z);
    cyl(p,stone,0,h-14,0,r,r*1.22,28,10);
    for(const y of [h-4,h-.58,h])cyl(p,slate,0,y,0,r*1.14,r*1.07,.42,10);
    for(let i=0;i<10;i++){
      const a=i*tau/10,u=Math.sin(a),v=Math.cos(a);
      box(p,ice,u*r,h+.5,v*r,r*.37,1,.58).rotation.y=a;
      bar(p,0x59688b,[u*r,-18,v*r],[u*r,h-.52,v*r],.39,.18);
      for(let j=0;j<4;j++)if(rng()>.35)box(windows,0xffbb60,x+u*r*1.06,h-2.2-j*3.4,z+v*r*1.06,.34,1.34,.26).rotation.y=a;
    }
    if(!spire)return;
    const k=3*r;
    cyl(p,slate,0,h+k*.45,0,r*.18,r*1.09,k,10);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      bar(p,gold,[1.09*r*Math.sin(a),h,1.09*r*Math.cos(a)],[0,h+k+.4,0],.075,.031);
    }
    cyl(p,gold,0,h+k,0,0,r*.31,r*1.36,8);
    ball(p,ice,0,h+k+.2,0,.24);
  }
  for(let i=0;i<60;i++){
    const a=tau*i/60,r=97+rng()*38,h=18+rng()*43,x=r*Math.sin(a),z=r*Math.cos(a);
    cyl(city,0x3e4565,x,h*.38-18,z,0,18,h*1.28,7);
    cyl(city,ice,x,h*.91-18,z,0,4.2,h*.257,7);
  }
  for(let i=0;i<100;i++){
    const a=i*2.39,d=24+rng()*49;
    const p=node(city,Math.sin(a)*d,-12,Math.cos(a)*d),y=rng()*9;
    box(p,stone,0,y-6,0,4.6,12,5);cyl(p,slate,0,y+1.6,0,.1,4,3.8,4).rotation.y=.785;
    for(let j=0;j<3;j++)box(windows,0xffae5b,p.position.x+j-1,y-14,p.position.z+2.55,.29,.92,.16);
  }
  for(let i=0;i<23;i++){
    const a=i*tau/23,d=52+rng()*36;
    tower(d*Math.sin(a),d*Math.cos(a),1.85+rng()*2,rng()*14-4);
  }
  tower(0,-53,5,12);tower(-7,-47,2.7,7);tower(7,-47,2.7,7);
  for(const k of [-1,1]){
    tower(k*13,-22,2.4,1,false);tower(k*20,-8,2.25,4);
    box(city,stone,17*k,-11,-16,3,21,17).rotation.y=k*.45;
    box(city,slate,6.53*k,-9,-22,14,15,3);
  }
  box(city,slate,0,-18,0,176,3,176);
  bake(city,false);bake(windows,false);
  windows.children[0].material=new T.MeshBasicMaterial({vertexColors:true});
  // Snow-dusted merlons, brass inlays and two beacons on a walkable parapet.
  box(wall,slate,0,-2,2.5,12.4,3.67,21.5);
  for(let j=0;j<22;j++)for(let i=0;i<8;i++){
    const x=(i-3.5)*1.5,z=j-8;
    box(wall,[0x72809b,0x626e87,0x667891][Math.floor(rng()*3)],x,-.095,z,1.471,.19,.975);
  }
  for(const k of [-1,1]){
    box(wall,gold,k*1.44,.012,2.4,.066,.029,21);
    for(let j=0;j<12;j++){
      const z=13-j*1.88;
      box(wall,stone,k*5.99,.23,z,.59,1.08,2);
      box(wall,stone,k*5.99,1,z,.67,.67,1);
      box(wall,ice,k*5.99,1.382,z,.71,.12,1.11);
      if(j%3===0)box(wall,gold,k*5.63,1,z,.08,.28,.28).rotation.x=.785;
    }
    for(let i=0;i<4;i++)box(wall,stone,(i+.5)*1.5*k,.44,-8,.9,1.52,.62);
    for(let z of [1,9]){
      const x=5.94*k;
      cyl(wall,gold,x,2.8,z,.055,.086,5.5);
      ball(wall,gold,x,5.58,z,.145);
      box(wall,0x90263c,x-.64*k,4.02,z,1.19,2.32,.11);
      box(wall,gold,x-.64*k,4.02,z,.51,.51,.13).rotation.z=.785;
      box(wall,0x462844,x-.64*k,4.02,z,.25,.25,.15).rotation.z=.785;
    }
  }
  box(wall,stone,0,.17,-8,12,.94,.52);
  for(const {x,z,key} of beacons){
    const blue=key==='left',c=blue?0x42dbff:0xff7c23;
    cyl(wall,slate,x,.46,z,.44,.69,.97);
    cyl(wall,gold,x,1.05,z,.79,.43,.42);
    for(let j=0;j<6;j++){
      const a=tau*j/6;
      bar(wall,gold,[x+.63*Math.cos(a),1,z+.63*Math.sin(a)],[x+.82*Math.cos(a),1.74,z+.82*Math.sin(a)],.073,.012);
    }
    const fire=node(scene,x,1.26,z),light=new T.PointLight(c,24,11);
    light.position.set(x,2.09,z);scene.add(light);
    const flicker=flame(fire,0,-.064,0,1.72,1.86,blue);
    lamps.push({fire,light,flicker});
  }
  bake(wall);
  const rim=new T.DirectionalLight(0x9fe5ff,2.6);rim.position.set(-5,9,-12);
  const fill=new T.HemisphereLight(0xc8dfff,0x6a424d,1.42);
  const ember=new T.DirectionalLight(0xff9951,1.3);ember.position.set(6,2,7);
  scene.add(rim,fill,ember);
  const shade=new T.Mesh(new T.CircleGeometry(.526,24),new T.MeshBasicMaterial({color:0x101833,transparent:true,opacity:.43}));
  shade.rotation.x=-Math.PI*.5;scene.add(shade);
  const shadow=new T.Mesh(new T.CircleGeometry(.65,30),new T.MeshBasicMaterial({color:0x101833,transparent:true,opacity:.55}));
  shadow.rotation.x=-Math.PI*.5;scene.add(shadow);
  scene.fog=new T.FogExp2(0x60344c,.014);
  let scope;
  const telescope=node(scene,glass.x,0,glass.z);
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    bar(telescope,0x754836,[.565*Math.sin(a),0,.565*Math.cos(a)],[0,1.31,0],.061,.079);
  }
  cyl(telescope,gold,0,1.27,0,.261,.261,.095);
  bar(telescope,slate,[0,1.76,-.88],[0,1.426,.65],.254,.099,14);
  for(let j=0;j<5;j++){
    const z=-.85+j*.346,y=1.752-j*.075;
    bar(telescope,gold,[0,y,z],[0,y-.021,z+.091],.282-.038*j,.268-.038*j,14);
  }
  bar(telescope,0x70cbd4,[0,1.76,-.907],[0,1.75,-.887],.212,.212,18);
  bake(telescope,false);
  const friend=person(scene,{fighter:true,armor:true,cloth:2,hair:2,skin:0,body:0,face:2,style:0},'human');
  function draw(renderer,d,player,run){
    const t=d.time;
    const vigil=d.id==='vigil',mood=skyMoods[d.id];
    telescope.visible=vigil;
    friend.root.visible=vigil&&(d.phase==='meet'||d.time-d.started<3.65);
    shade.visible=friend.root.visible;
    if(friend.root.visible){
      const elapsed=d.phase==='meet'?0:d.time-d.started,walk=Math.min(1,elapsed*3.46);
      const near=Math.atan2(d.x-post.x,d.z-post.z);
      friend.root.position.set(post.x+elapsed*.815,.018,post.z+elapsed*2.157);
      shade.position.copy(friend.root.position);shade.position.y=.035;
      friend.root.rotation.y=near*(1-walk)+.36*walk;
      friend.animate(t,walk,0,{odometer:elapsed*2.35});
      if(!elapsed){friend.arms[1].rotation.set(-1.27,0,.261);friend.arms[1].joint.rotation.x=-1.24}
    }
    sky.material.uniforms.t.value=t;sky.material.uniforms.mood.value=mood;
    if(vigil&&d.scoped){scope??=mountainPass(sky);scope(renderer,d);return}
    const warned=vigil&&d.result==='warned';
    scene.fog.color.set([0x643650,0x922435,0x145064,0x38466a][mood]);
    windows.children[0].material.color.setScalar(vigil&&!warned?.34:1);
    fill.color.set([0xc3deff,0xd398b8,0x98ecd9,0xc0cffa][mood]);sparks.material.color.set(mood===1?0xff8a37:0xb4e9ff);
    for(const {fire,light,flicker} of lamps){
      const selected=vigil&&d.result&&d.result!=='asleep'&&((d.enemy==='left')===(fire.position.x<0))===warned;
      fire.visible=!vigil||!!selected;
      flicker(t+fire.position.x,selected?1.95:1);
      light.intensity=fire.visible?(selected?62:25)+3*Math.sin(t*14):4;
    }
    const arr=sparks.geometry.attributes.position;
    for(let i=0;i<arr.count;i++)arr.setY(i,(snow[i*3+1]+60+t*(.4+i%7*.16)*(mood===1?1:-1)+3200)%32-12);
    arr.needsUpdate=true;
    const {x,z,yaw,pitch}=d;
    player.root.position.set(x,.025,z);player.root.rotation.set(0,Math.PI-yaw,0);
    player.animate(t,run,0,{mode:'blade'});if(player.weapon)player.weapon.visible=false;scene.add(player.root);
    shadow.position.set(x,.034,z);
    cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
    cam.position.set(x-4.6*Math.sin(yaw)*Math.cos(pitch),Math.max(1.05,1.51+4.6*Math.sin(pitch)),z+4.6*Math.cos(yaw)*Math.cos(pitch));
    cam.lookAt(x,1.5,z);sky.position.copy(cam.position);
    renderer.render(scene,cam);
  }
  function project(p){
    const a=new T.Vector3(p.x,2.92,p.z).project(cam);
    return a.z<1&&a.z>0&&Math.abs(a.x)<1?[(a.x+1)*innerWidth/2,(1-a.y)*innerHeight/2]:null;
  }
  return {draw,project};
}
