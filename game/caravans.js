// The visitors arrived with real goods and a carriage. Once their routes
// reopen, the empty trays fill and a lamp appears at the counting board.
import {T,node,bar,cyl,ball,box,face,mesh,tau,brass,iron,hide} from './art.js';
import {join,finish,heat} from './joinery.js';
import {height,barrier} from './world.js';
const oak=0x5c3626,resin=0xad733c,blue=0x1d4b52,bone=0xe6cc9a;
function panel(p,x,y,z,w,h,d,c=oak,kind='pine'){
  return finish(box(p,c,x,y,z,w,h,d),kind);
}
function hoop(p,x,y,z,r,w,color,kind='metal'){
  const g=new T.TorusGeometry(r,w,7,28),m=mesh(p,g,color,x,y,z);
  m.userData.single=true;return finish(m,kind);
}
function awning(p,x,y,z,sections,d,base,accent){
  const n=sections,w=.372;
  for(let i=0;i<n;i++){
    const a=x+(i-.5*n)*w,b=a+w+.006,c=i%4<2?base:accent;
    for(let j=0;j<4;j++){
      const left=j/4,right=(j+1)/4;
      const at=(u,v)=>[u,y-.361*v-.137*Math.sin(v*Math.PI),z+v*d];
      finish(face(p,c,[at(a,left),at(a,right),at(b,right),at(a,left),at(b,right),at(b,left)]),'wool');
    }
    const flap=node(p,a+w*.5,y-.359,z+d);
    flap.rotation.x=.114;
    panel(flap,0,-.076,0,w,.161,.021,c,'wool');
    finish(face(flap,c,[[w*.5,-.153,0],[-w*.5,-.153,0],[0,-.271,0]]),'wool');
    panel(flap,0,-.136,.013,w,.036,.009,brass,'braid');
  }
}
function sack(p,x,y,z,open=false){
  const bag=node(p,x,y,z);
  finish(cyl(bag,0xc2a675,0,.207,0,.224,.175,.42,13),'wool');
  finish(cyl(bag,0xc6ab79,0,.494,0,open?.204:.089,.224,.158,13),'wool');
  finish(cyl(bag,0x765034,0,.548,0,open?.212:.113,open?.207:.124,.04,13),'braid');
  if(open)finish(ball(bag,bone,0,.546,0,.205,.117,.205,2),'slab');
  else finish(cyl(bag,0xad8752,0,.621,0,.144,.078,.121,11),'wool');
}
function salt(scene,screen=false){
  const post=node(scene,screen?0:19.44,screen?0:height(19.44,6.45),screen?0:6.45);
  post.rotation.y=1.145;
  const p=node(post),stock=node(post);
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      const x=1.508*i,z=1.01*j;
      const pole=node(p,x,0,z);
      finish(cyl(pole,oak,0,1.09,0,.061,.092,3.231-.38*(j>0),9),'pine');
      if(!screen)finish(cyl(pole,oak,0,-.17,0,.102,.127,1.26,9),'pine');
      for(const h of [.31,1.932,2.218]){
        finish(cyl(pole,resin,0,h,0,.098,.101,.109,9),'braid');
      }
      if(!screen){
        pole.getWorldPosition(temp);barrier(temp.x,temp.z,.113);
      }
    }
    panel(p,i*1.508,2.348,0,.109,.114,2.29).rotation.x=.142;
    panel(p,0,2.396-i*.187,1.012*i,3.37,.11,.099);
    finish(bar(p,oak,[1.507*i,1.61,1.01],[.773*i,2.191,1.01],.053),'pine');
  }
  awning(p,0,2.615,-1.188,9,2.424,blue,0x287375);
  for(let j=0;j<5;j++)panel(p,0,.227+j*.133,.963,2.961,.129,.117,j%2?oak:resin);
  for(const x of [-.941,.83]){
    panel(p,x,.413,1.036,.089,.821,.05,iron,'metal');
    if(!screen)panel(p,x,-.255,.934,.151,1.102,.157);
  }
  for(const x of [-1.4,-.513,.531,1.364])panel(p,x,.131,.924,.188,.297,.175);
  panel(p,0,.827,.942,3.162,.109,.686,resin);
  panel(p,0,.58,1.044,1.415,.35,.048,blue,'wool');
  panel(p,0,.588,1.074,1.284,.284,.031,0xeed4a5,'knot');
  for(const x of [-1.25,1.25]){
    sack(p,x,.862,.962,true);
    const crate=node(p,x*.941,.061,-.269);
    for(let i=0;i<4;i++)panel(crate,0,.121+i*.143,0,.614,.132,.852,i%2?resin:oak);
    for(let i=0;i<3;i++)panel(crate,0,.594,-.284+i*.284,.613,.061,.266,resin);
    sack(p,x*.96,.681,-.223);
  }
  for(let i=0;i<6;i++)sack(p,-1.16+i*.458,.018,-.791);
  for(const x of [-.433,.443]){
    finish(cyl(p,0x57524c,x,.861,.881,.218,.153,.086,13),'metal');
    finish(cyl(stock,0xb68751,x,.938,.881,.218,.161,.113,14),'horn');
    finish(ball(stock,x<0?bone:0xcb6631,x,1.006,.881,.205,.109,.205,2),'slab');
  }
  finish(cyl(stock,0x688483,0,.953,1.046,.071,.117,.217,11),'glass');
  finish(cyl(stock,brass,0,1.116,1.046,.057,.032,.089,9),'metal');
  for(const x of [-.969,.993]){
    const lantern=node(p,x,1.865,1.053);
    finish(cyl(lantern,brass,0,.226,0,.016,.018,.346,6),'metal');
    finish(cyl(lantern,brass,0,.047,0,.068,.14,.071,7),'metal');
    finish(cyl(lantern,0xf2bc62,0,-.081,0,.094,.104,.201,7),'glass');
    finish(cyl(lantern,brass,0,-.193,0,.133,.067,.067,7),'metal');
    if(!screen)heat(lantern,0,-.044,.081,false,.67);
  }
  if(!screen)for(let i=-1;i<=1;i+=.306){
    temp.set(i*1.34,.1,.964);post.localToWorld(temp);
    barrier(temp.x,temp.z,.245);
  }
  join(p);join(stock);return s=>stock.visible=s.flags.vodyanoy==='done';
}
function caravan(scene,screen=false){
  const x=-13.688,z=27.714,y=height(x,z);
  const post=node(scene,screen?0:x,screen?0:y,screen?0:z);
  post.rotation.y=.391;
  const p=node(post),luggage=node(post);
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      const wheel=node(p,i*.952,.637,1.021*j);wheel.rotation.y=Math.PI/2;
      hoop(wheel,0,0,0,.621,.067,oak,'pine');
      hoop(wheel,0,0,0,.678,.025,iron);
      for(let k=0;k<6;k++)panel(wheel,0,0,0,.055,1.25,.061,resin).rotation.z=tau*k/12;
      finish(cyl(wheel,oak,0,0,0,.143,.14,.433,10),'pine').rotation.x=1.571;
      finish(cyl(wheel,brass,0,0,.216*i,.059,.062,.064,10),'metal').rotation.x=1.571;
      panel(p,.746*i,1.222,1.381*j,.103,.921,.107);
    }
    panel(p,0,.634,i*1.021,1.94,.152,.159);
    panel(p,i*.671,.76,0,.116,.14,3.226);
    panel(p,i*.529,.696,2.369,.097,.097,2.21).rotation.x=.201;
    for(let j=0;j<4;j++)panel(p,i*.721,1.013+j*.147,0,.089,.136,3.093,j===2?0xa7432f:resin,j===2?'braid':'pine');
    for(let j=0;j<3;j++)panel(p,0,1.012+j*.146,i*1.487,1.428,.139,.088,oak);
  }
  for(let j=0;j<13;j++)panel(p,0,.861,j*.234-1.397,1.504,.114,.231,resin);
  for(let k=0;k<6;k++){
    const z=k*.566-1.421;
    for(let i=0;i<10;i++){
      const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
      const left=(t,d)=>[.795*Math.cos(t),1.429+.834*Math.sin(t),d];
      const A=left(a,z),B=left(b,z);
      finish(bar(p,oak,A,B,.031,.029,6),'pine');
      if(k<5){
        const C=left(b,z+.569),D=left(a,z+.569);
        finish(face(p,k%2?0x823c2f:0x9f4f33,[A,B,C,A,C,D]),'wool');
      }
    }
  }
  for(let i=0;i<6;i++)sack(luggage,-.369+i%3*.378,1.103,.601+.459*Math.floor(i/3));
  for(let i=0;i<2;i++)panel(p,0,1.353+i*.337,-.644,1.343,.329,1.132,0x977347,'wool');
  if(!screen){
    for(let j=0;j<5;j++){
      temp.set(0,.413,-1.266+j*.607);post.localToWorld(temp);barrier(temp.x,temp.z,.972);
    }
    for(const i of [-1,1])for(let j=0;j<4;j++){
      temp.set(i*.53,.431,1.588+j*.546);post.localToWorld(temp);barrier(temp.x,temp.z,.177,true);
    }
  }
  join(p);join(luggage);return s=>luggage.visible=s.flags.leshy==='done';
}
const temp=new T.Vector3();
export function hostTraders(scene){
  const cart=caravan(scene),stall=salt(scene);
  return s=>{cart(s);stall(s)};
}
export function traderProp(id){
  const root=node(null);
  (id==='wagon'?caravan:salt)(root,true)({flags:{leshy:'done',vodyanoy:'done'}});
  return {root};
}
