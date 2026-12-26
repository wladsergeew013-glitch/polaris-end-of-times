// Joiners work in local metres. +Z is the front of a dwelling, the
// centre of the sill remains the arrival point for the playable interior.
import {T,node,tint,mesh,bar,box,ball,cyl,face,tau} from './art.js';
import {finish,heat,fixture} from './joinery.js';
import {height,buildings,clamp} from './world.js';
import {randomSeed} from './land.js';
import {waypoints} from './waymarks.js';

const dark=0x392722,tar=0x302320,walnut=0x643e2a,oak=0x996543,ash=0xb68857,seam=0x211c1c,peat=0x57524b;
const nail=0x393435,bronze=0xb3804a,cream=0xe5c88c,soot=0x39333b,stone=0x887f73,red=0x903127,moss=0x525834;
const sides=[-1,1],pi=Math.PI;
const wood=(q,c,x,y,z,w,h,d)=>finish(box(q,c,x,y,z,w,h,d),'pine');
const metal=(q,c,x,y,z,w,h,d)=>finish(box(q,c,x,y,z,w,h,d),'metal');
const rock=(q,c,x,y,z,w,h,d)=>finish(box(q,c,x,y,z,w,h,d),'slab');
const spike=(q,c,x,y,z,r=.035)=>finish(ball(q,c,x,y,z,r,r,r*.75),'metal');
export function beam(q,c,a,b,w,d=w,kind='pine'){
  const av=new T.Vector3(...a),dir=new T.Vector3(...b).sub(av),length=dir.length();
  const part=finish(box(q,c,0,0,0,w,length,d),kind);
  part.position.copy(av).addScaledVector(dir,.5);
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return part;
}
export function ring(q,c,x,y,z,r,t,n=14){
  const g=new T.TorusGeometry(r,t,5,n).toNonIndexed(),m=finish(mesh(q,g,c,x,y,z),'metal');
  m.userData.single=true;return m;
}
export function patch(q,c,tag,n,m,point){
  const p=[],uv=[];
  const data=Array.from({length:(n+1)*(m+1)},(_,i)=>point((i%(n+1))/n,Math.floor(i/(n+1))/m));
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=j*(n+1)+i,b=a+1,d=a+n+1,e=d+1;
    for(let k of [a,b,d,d,b,e]){
      const [x,y,z,s,t]=data[k];p.push(x,y,z);uv.push(s,t);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const part=finish(mesh(q,g,c),tag);part.userData.single=true;return part;
}
// Slavic horse finial cut from a single silhouette with a raised mane.
export function horse(parent,x,y,z,size=1,dir=1,c=oak){
  const p=node(parent,x,y,z);p.scale.set(dir*size,size,size);
  const pts=[[-.42,-.15],[.06,.27],[.18,.53],[.35,.76],[.32,.93],[.51,.79],[.68,.74],[.99,.53],[.89,.365],[.55,.47],[.42,.34],[.39,.11],[.02,-.16]];
  const shape=new T.Shape(pts.map(u=>new T.Vector2(...u)));
  const g=new T.ExtrudeGeometry(shape,{depth:.157,bevelSegments:1,bevelThickness:.018,bevelSize:.014,curveSegments:2});
  const m=finish(mesh(p,g,c,0,0,-.077),'pine');m.userData.single=true;
  for(let i=0;i<4;i++)beam(p,ash,[.28-i*.069,.72-i*.124,-.01],[.16-i*.085,.61-i*.124,0],.051,.193);
  for(const s of sides)spike(p,bronze,.54,.641,s*.104,.047);
  return p;
}
export function roof(p,u,v,h,rise,opt={}){
  const {hip=0,cap=0,shingle=false,redwood=false,color=shingle?0x556061:0xad8048,
    trim=walnut,swoop=.23,over=.55,front=.64,ornament=0,lean=0}=opt;
  const w=u+over,d=v+front,y0=h-.21,length=Math.hypot(w,rise),tag=shingle?'tiles':'thatch';
  const base=h+rise,depth=shingle?.13:.245;
  // Hip is measured along the ridge. On a half-hip the gable wall
  // stops at the triangular end of the roof, so there is no exposed gap.
  const at=(s,t,k,layer=0)=>{
    const a=s*w*t+lean*(1-t);
    const y=base-(rise+.21)*t-4*t*(1-t)*swoop+swoop*(1-t*.58)*(2.2*k*k-.86)+.05*Math.cos(k*5.7+s*t-.7)+layer;
    return [a,y,k*(d-hip*(1-t)),(k+1)*d,(1-t)*length];
  };
  const path=(s,a,b,k,r,c,dy=0)=>{
    let q;
    for(let i=0;i<=6;i++){
      const v=at(s,a+(b-a)*i/6,k,dy).slice(0,3);
      if(q)beam(p,c,q,v,r,r*1.1);q=v;
    }
  };
  for(const s of sides){
    patch(p,tar,'pine',5,4,(a,b)=>at(s,a,b*2-1,-depth));
    patch(p,color,tag,10,9,(a,b)=>at(s,a,b*2-1));
    for(let i=1;i<(shingle?7:4);i++){
      const t=i/(shingle?7:4);
      patch(p,tint(color,1-.08*(i%2)),tag,2,9,(a,b)=>at(s,t+a*.052,b*2-1,.014+a*a*.055));
      patch(p,tar,'pine',1,9,(a,b)=>at(s,t+.052,b*2-1,.07*a));
    }
    const edge=i=>at(s,1,i*2-1);
    patch(p,tint(color,.73),tag,1,15,(a,b)=>{
      let [x,y,z,u]=edge(b);return [x,y-depth*(1-a),z,u,1+a*depth];
    });
    for(let i=0;i<8;i++){
      const a=edge(i/8),b=edge((i+1)/8);
      beam(p,dark,[a[0]-s*.084,a[1]-depth,a[2]],[b[0]-s*.084,b[1]-depth,b[2]],.14,.167);
    }
    if(!shingle){
      const count=Math.ceil(2*d/.092);
      for(let j=0;j<count;j++){
        const k=(j+.45)/count*2-1;
        const [x,y,z]=at(s,1,k);
        const r=.038+.019*Math.cos(234.5*k);
        const l=.087+.067*Math.sin(k*241.3);
        finish(bar(p,tint(color,.89+.17*Math.sin(j*39)),[x-s*.31,y+.21,z],[x+s*l,y-l-.021,z],r*.6,r*1.5,4),tag);
      }
    }
    for(let j=-1;j<=1;j++){
      const [x,y,z]=at(s,1,.75*j,-depth);
      beam(p,walnut,[s*(u-.15),y-.42,z],[x,y,z],.17);
    }
    for(const k of sides){
      const ridge=at(s,0,k).slice(0,3),eave=at(s,1,k).slice(0,3);
      patch(p,trim,'pine',7,1,(a,b)=>at(s,a,k,-depth*b));
      path(s,0,1,k,.157,trim,.005);path(s,0,1,k,.086,redwood?red:ash,.091);
      for(let i=1;i<13;i++){
        const [x,y,z]=at(s,i/13,k);
        wood(p,i%4===0?cream:trim,x,y-.123,z,.104,i%3?.142:.263,.094).rotation.z=.785;
      }
      if(hip>.01&&s>0){
        patch(p,tint(color,.84),tag,7,9,(a,b)=>{
          const left=at(-1,b,k),right=at(1,b,k);
          return [left[0]+(right[0]-left[0])*a,left[1]*(1-a)+right[1]*a+.13*b*(1-b),left[2],(2*a-1)*w*b,(1-b)*Math.hypot(rise,hip)];
        });
        beam(p,trim,at(-1,1,k,-.09).slice(0,3),eave,.205);
        for(let l of sides)beam(p,trim,[l*u*.86,y0-.53,k*v],[l*u*.69,y0-.084,k*d],.158);
      }
      if(ornament&&k===1){
        if(ornament===1)horse(p,ridge[0],ridge[1],ridge[2],.79,s,trim);
        else if(ornament===2){
          const q=node(p,...ridge);
          beam(q,trim,[-s*.16,-.17,0],[s*.55,.66,0],.139);
          wood(q,ash,s*.59,.7,0,.131,.126,.184).rotation.z=.785;
        }
      }
    }
  }
  for(let i=0;i<10;i++){
    const a=at(1,0,i*.2-1,cap+.117),b=at(1,0,(i+1)*.2-1,cap+.117);
    const m=bar(p,redwood?red:trim,a.slice(0,3),b.slice(0,3),.167,.167,8);finish(m,'pine');
  }
  if(!hip){
    for(let k of sides)for(let s of sides){
      patch(p,walnut,'pine',7,1,(a,b)=>{
        const [x,y,z]=at(s,a*u/w,k*v/d);
        return [x,h-.82+(y-h+.725)*b,z,a*u,b*rise];
      });
    }
  }
}

export function guide(p,key='home'){
  const dest=waypoints(key),top=2.19+.394*(dest.length-1)+.47;
  rock(p,stone,0,.117,0,.64,.349,.64);
  finish(cyl(p,peat,0,.335,0,.282,.412,.153,8),'slab');
  finish(cyl(p,oak,0,top*.48,0,.161,.234,top,10),'pine');
  for(const s of sides)for(const d of sides)
    beam(p,walnut,[s*.25,.23,d*.25],[s*.128,.84,d*.128],.111);
  for(const y of [.435,.83,1.97,top-.24,top-.21])finish(cyl(p,y>1?bronze:nail,0,y,0,.227,.232,.059,10),'metal');
  for(let i=0;i<5;i++)cyl(p,i%2?red:ash,0,1.064+i*.113,0,.207,.212,.057,10);
  finish(box(p,0xffffff,0,1.287,.208,.332,.332,.042),'rosette').rotation.z=pi/4;
  for(let j=0;j<dest.length;j++){
    const {heading,label}=dest[j];
    const q=node(p,0,top-.53-j*.394,0);q.rotation.y=heading;
    const g=node(q,0,0,.125);g.rotation.z=.034*Math.sin(.82+j*3.1);
    const long=1.94+(j%3)*.125;
    wood(g,walnut,long/2-.217,0,0,long+.486,.342,.116);
    const end=long+.028;
    const tip=[end+.287,0,0];
    for(const dir of sides){
      const zz=dir*.063;
      const front=face(g,oak,[[end,-.171,zz],[end,.171,zz],[tip[0],0,zz]]);
      finish(front,'pine');
      beam(g,ash,[end,dir*.15,0],tip,.051,.157);
      const n=node(g,long/2+.102,0,zz);n.rotation.y=dir===1?0:pi;
      finish(box(n,j%2?0x543421:0x374345,0,0,.002,long-.218,.272,.017),20+label);
      for(const s of sides)spike(n,nail,(long/2-.128)*s,0,.017,.024);
      spike(g,bronze,-.066,0,dir*.121,.064);
    }
    for(const s of sides)wood(g,ash,long/2-.22,s*.155,0,long+.48,.027,.154);
  }
  for(const s of sides){
    const mount=node(p,0,top+.137,s*.094);if(s<0)mount.rotation.y=pi;
    wood(mount,oak,0,0,0,.627,.591,.11);
    finish(box(mount,0xffffff,0,0,.063,.563,.562,.035),'rosette');
    for(const d of sides)beam(mount,walnut,[0,.702,0],[d*.546,.107,0],.111,.29);
  }
  for(const s of sides)wood(p,dark,s*.258,top+.467,0,.903,.08,.776).rotation.z=-s*.845;
  ring(p,bronze,0,top+.994,0,.184,.023);
  bar(p,bronze,[0,top+.59,0],[0,top+1.247,0],.026,.018);
  bar(p,bronze,[-.241,top+.984,0],[.241,top+.984,0],.02,.02);
  // A torn cloth knot is a common landmark above the fog.
  for(let i=0;i<2;i++){
    const side=i?-1:1;
    patch(p,red,'wool',6,1,(t,k)=>[-.182-.478*t+.064*k,1.724-t*(i?.54:.768)-.041*k,.114*side+.071*Math.sin(t*7)+k*.071,t,k]);
  }
  cyl(p,red,0,1.701,0,.21,.217,.132,10);
  const hanger=node(p,0,1.825,-.014);hanger.rotation.y=dest[0].heading+pi;
  beam(hanger,walnut,[-.184,0,0],[.57,.087,0],.087);
  metal(hanger,nail,.483,-.02,0,.025,.171,.025);
  fixture(hanger,.483,-.358,0,.625);
}
export function lamppost(p,x,z,a=0){
  const q=node(p,x,height(x,z),z);q.rotation.y=a;
  finish(cyl(q,stone,0,.101,0,.229,.308,.593,7),'slab');
  finish(cyl(q,walnut,0,1.796,0,.123,.166,3.151,8),'pine');
  for(let i of [.426,.714,2.536,2.967,3.171])finish(cyl(q,i>2?bronze:nail,0,i,0,.177,.177,.072,8),'metal');
  for(let i of sides){
    beam(q,oak,[.017,2.28,i*.085],[.757,3.109,i*.085],.089,.073);
    wood(q,ash,0,3.068,i*.121,2.15,.053,.043).position.x=.58;
  }
  wood(q,walnut,.542,3.153,0,2.317,.138,.26);
  beam(q,oak,[0,2.7,0],[-.493,3.148,0],.123,.131);
  horse(q,1.31,3.197,0,.54,1);
  beam(q,bronze,[1.187,3.119,0],[1.187,2.899,0],.033,.033,'metal');
  ring(q,nail,1.187,2.87,0,.082,.022);fixture(q,1.187,2.302,0,1.175);
  finish(box(q,0xffffff,0,3.089,.159,.326,.326,.073),'rosette').rotation.z=.785;
}

// The fifteen plots use different massing, roof pitches, shutters and trades.
// h = top log course, lift = roof pitch, pitch = trim on the large gables.
const designs=[
  {h:5.06,lift:3.13,logs:0x75442d,trim:0x823326,shingle:true,color:0x416169,ornament:1,swoop:.32,front:1.04,gallery:true},
  {h:3.54,lift:2.39,logs:0x805436,trim:0x6a4833,shingle:true,color:0x774938,ornament:2,studio:true},
  {h:3.13,lift:1.85,trim:0x30675f,lime:0xceae83,hip:1.67,color:0xb18a54,petals:true,swoop:.025},
  {h:3.46,lift:2.29,trim:0x544139,shell:true,hip:1.45,shingle:true,color:0x3e4548,swoop:.026,foundry:true},
  {h:3.77,lift:1.93,trim:0x754326,logs:0x78523e,shingle:true,color:0x575258,studio:true,shell:true,ornament:2},
  {h:3.07,lift:2.61,logs:0x805639,color:0xc19654,trim:0x6f4a31,ornament:2,lean:.17},
  {h:3.65,lift:3.92,lime:0xd9c899,trim:0x3c6059,shingle:true,color:0x467268,ornament:1,petals:true,over:.83,swoop:.52},
  {h:3.32,lift:2.47,logs:0x7d5036,trim:0x60432f,color:0xad8042,hip:1.94,swoop:.06},
  {h:3.29,lift:2.05,lime:0xb7b393,trim:0x456965,color:0x926633,shingle:true,ornament:1},
  {h:3.37,lift:3.52,logs:0x6c4633,trim:0x7d4430,shingle:true,color:0x435762,lean:-.29,over:.9,petals:true,swoop:.54},
  {h:4.03,lift:2.73,lime:0xc3b794,trim:0x804533,shingle:true,color:0x694645,ornament:2},
  {h:3.83,lift:2.48,logs:0x503a2a,trim:0x595250,shingle:true,color:0x414f51,hip:1.46},
  {h:3.19,lift:2.43,logs:0x8e643f,trim:0x62563a,color:0xbc8845,lean:-.3,ornament:2},
  {h:3.24,lift:2.63,logs:0x76513a,trim:0x486873,shingle:true,color:0x49515c,front:.87,ornament:1},
  {h:3.38,lift:2.57,logs:0x885738,trim:0x844230,color:0x9b713d,ornament:1,studio:true}
];
function masonry(p,u,v,h,d){
  const high=d.shell?h-.16:.43;
  rock(p,tint(stone,d.foundry?.74:.93),0,(high-2.8)*.5,0,u*2+.09,high+2.8,v*2+.105);
  for(const s of sides)for(const k of sides){
    const y0=d.shell?.08:-.56;
    for(let i=0;i<Math.floor((high-y0)/.29);i++){
      const c=i%2?stone:0x756960;
      rock(p,c,s*(u-.108),y0+i*.29+.143,k*(v-.102),i%2?.403:.57,.276,i%2?.574:.405);
    }
  }
  wood(p,dark,0,high,0,2*u+.28,.166,2*v+.29);
  if(d.shell)return;
  if(d.logs){
    wood(p,seam,0,(h+.43)*.5,0,2*u-.05,h-.42,v*2-.05);
    const count=Math.ceil((h-.38)/.231),r=(h-.39)/count;
    for(const k of sides)for(let i=0;i<count;i++){
      const y=.43+(i+.5)*r,l=i%2?.26:.18;
      const c=tint(d.logs,.77+.23*Math.sin(i*12.3+v*3.1)+.09*i/count);
      const q=bar(p,c,[-u-l,y,k*v],[u+l,y,k*v],r*.562,r*.562,9);finish(q,'pine');
      const q2=bar(p,c,[k*u,y-r*.49,-v-l],[k*u,y-r*.49,v+l],r*.568,r*.562,9);finish(q2,'pine');
    }
  }else{
    finish(box(p,d.lime,0,(h+.39)*.5,0,u*2-.042,h-.39,v*2-.047),'plaster');
    for(let k of sides)for(let j of sides){
      wood(p,walnut,k*u,h*.5,j*v,.217,h,.217);
      beam(p,oak,[k*u,h*.49,j*v],[k*(u-.86),h-.15,j*v],.136);
      beam(p,oak,[k*u,h*.49,j*v],[k*u,h-.15,j*(v-.88)],.136);
    }
    for(let k of sides)for(let i of [-.54,.54])wood(p,dark,k*u,h*.5,v*i,.132,h,.197);
  }
  wood(p,walnut,0,h-.105,0,u*2+.39,.253,v*2+.38);
}
function planter(p,x,y,z,w,seed){
  const rng=randomSeed(seed+407);
  wood(p,oak,x,y,z,w,.16,.28);
  wood(p,ash,x,y+.08,z,w+.06,.047,.341);
  for(let i=0;i<16;i++){
    const a=x+(rng()-.5)*w,b=z+.157*(rng()-.5),size=.092+rng()*.16;
    const c=i%4?moss:0x7c873f;
    const twig=bar(p,c,[a,y+.083,b],[a+(rng()-.5)*.23,y+size,b+.08],.027,.073,4);
    finish(twig,'horn');
    if(i%3===0)finish(ball(p,i%2?0xa13326:0xebbf62,a,y+size,b+.132,.059),'horn');
  }
}
function windowFrame(parent,x,y,z,turn,d,size=1,blind=false){
  const p=node(parent,x,y,z);p.rotation.y=turn;p.scale.setScalar(size);
  const c=d.trim,fine=d.petals||d.gallery;
  wood(p,dark,0,0,.115,1.094,1.327,.161);
  if(!blind){
    finish(box(p,0x966350,0,0,.207,.851,.979,.081),'glass');
    heat(p,0,0,.427,false,.47*size);
    for(let i of [-.17,.17])wood(p,dark,i,0,.266,.041,1,.047);
    for(let i of (fine?[.233,-.212]:[.11]))wood(p,dark,0,i,.271,.91,.05,.058);
    for(let i of sides){
      const m=node(p,i*.51,0,.204);m.rotation.y=-i*(.25+.22*Math.sin(y+z));
      finish(box(m,fine?0xffffff:c,.241*i,0,0,.47,1.152,.085),fine?'shutter':'pine');
      if(!fine)for(let j of sides)metal(m,nail,i*.19,.314*j,.066,.401,.081,.039);
    }
  }else for(let i of sides)finish(box(p,0xadc2bb,i*.223,0,.24,.438,1.118,.11),'shutter');
  for(const k of sides){
    wood(p,c,k*.49,0,.278,.123,1.177,.155);
    wood(p,c,0,k*.587,.287,1.266,.153,.213);
    wood(p,ash,k*.527,0,.361,.031,1.066,.037);
    spike(p,bronze,k*.494,.417,.368);
    if(fine){
      wood(p,ash,k*.491,-.745,.278,.119,.242,.109);
      wood(p,c,k*.491,-.856,.278,.131,.131,.145).rotation.z=.785;
    }
  }
  wood(p,ash,0,.739,.276,1.438,.066,.259);
  if(!d.shell)finish(box(p,0xbda577,0,.637,.397,1.198,.221,.038),'knot');
  if(fine){
    for(let s of sides)beam(p,c,[0,.991,.31],[s*.686,.779,.31],.076,.125);
    finish(box(p,0xffffff,0,.837,.357,.236,.236,.076),'rosette').rotation.z=.785;
    if(d.petals&&!blind)planter(p,0,-.624,.425,1.234,Math.floor(x*410+83));
  }
  return p;
}
function door(parent,v,d,index){
  const p=node(parent,0,.019,v);
  const w=d.gallery||d.shell?1.616:1.274,h=2.203,c=d.trim;
  // Sill and lock are on the centre line of the walkable plot.
  wood(p,tar,0,1.308,.094,w+.32,2.483,.185);
  for(let i=0;i<8;i++){
    const x=(i-3.5)*w/8;
    wood(p,tint(oak,.64+.16*Math.cos(i*1.77)),x,1.323,.225,w/8-.007,h,.083);
  }
  if(d.petals||index===13)finish(box(p,0xffffff,0,1.307,.275,w-.06,h-.015,.067),'shutter');
  for(let k of sides){
    wood(p,walnut,k*(w*.5+.073),1.277,.228,.221,2.58,.247);
    wood(p,c,k*(w*.5+.061),1.31,.354,.152,2.39,.058);
    for(let i of [.31,2.376])metal(p,nail,k*(w*.5+.064),i,.229,.24,.123,.331);
    if(d.gallery||d.shell)for(let i of [.621,2.052]){
      metal(p,nail,k*w*.298,i,.327,w*.464,.076,.044);
      for(let j of [.129,.402])spike(p,bronze,w*k*j,i,.353,.028);
    }
  }
  if(d.gallery||d.shell)metal(p,nail,0,1.292,.322,.03,h,.032);
  else for(let y of [.615,2.048]){
    metal(p,nail,-.333,y,.326,.707,.084,.037);
    for(let x of [-.531,-.223,.022])spike(p,bronze,x,y,.356,.024);
  }
  wood(p,dark,0,2.548,.26,w+.71,.24,.367);
  finish(box(p,0xb4986b,0,2.571,.444,w+.536,.19,.038),'knot');
  metal(p,soot,d.gallery||d.shell?-.193:.363,1.275,.329,.123,.269,.032);
  ring(p,bronze,d.gallery||d.shell?-.193:.363,1.283,.38,.085,.018);
  spike(p,bronze,d.gallery||d.shell?-.193:.363,1.361,.374,.043);
  for(let j=0;j<3;j++){
    const h=.231-.143*j;
    if(d.shell)rock(p,stone,0,h-.199,.452+j*.293,w+.63,.39,.33);
    else wood(p,tint(oak,1-j*.12),0,h-.088,.433+j*.288,w+.534,.186,.317);
  }
  for(const s of sides){
    wood(p,walnut,s*(w*.5+.091),-.57,.763,.114,1.147,.97);
  }
  if(!d.gallery&&!d.foundry&&index!==7&&index!==9){
    for(let s of sides)beam(p,walnut,[s*.833,2.094,.25],[s*.833,2.641,.978],.127);
    const roof=wood(p,c,0,2.753,.662,w+.842,.135,1.27);roof.rotation.x=.159;
    finish(roof,d.shingle?'tiles':'pine');
    wood(p,ash,0,2.645,1.289,w+.917,.083,.061);
  }
}
function flue(p,x,y,z,d,force=1){
  const w=d.foundry?.98:.635,base=d.foundry?1.1:y*.48;
  rock(p,d.foundry?0x635749:0x807566,x,(y+base)*.5,z,w,y-base,w*.96);
  for(const i of [0,.357]){
    rock(p,d.foundry?0x423e42:0x514b47,x,y-i,z,w+.18,.121,w+.158);
  }
  rock(p,0x19191c,x,y+.061,z,w*.69,.046,w*.679);
  if(d.shingle){
    for(const i of sides)for(let j of sides)metal(p,nail,x+i*w*.397,y+.229,z+j*w*.413,.045,.367,.043);
    finish(cyl(p,soot,x,y+.542,z,.083,w*.935,.373,4),'metal').rotation.y=.785;
  }
  heat(p,x,y+.233,z,true,force);
}

export function pikeSign(p,x,y,z,angle=0,size=1){
  const q=node(p,x,y,z);q.rotation.y=angle;q.scale.setScalar(size);
  wood(q,walnut,0,.775,0,1.411,.128,.148);
  for(const s of sides){
    metal(q,nail,s*.355,.596,0,.036,.342,.032);
    ring(q,bronze,s*.355,.466,0,.067,.017);
  }
  wood(q,dark,0,0,0,1.098,1.074,.133);
  for(const s of sides){
    finish(box(q,0xffffff,0,0,s*.081,1.032,1.02,.043),'pike');
    spike(q,bronze,s*.46,.46,.112);spike(q,bronze,s*.46,-.46,.112);
  }
  return q;
}
function upperFloor(p,u,v,d){
  const b=node(p,0,2.966,v),w=u-.19;
  wood(b,tar,0,0,.573,2*w,.174,1.432);
  for(let i=0;i<5;i++){
    const x=(i-2)*w*.484;
    wood(b,walnut,x,-.117,.642,.243,.269,1.589);
    if(!i||i===4||i===1||i===3){
      const o=node(b,x,0,1.093);
      wood(o,walnut,0,-.441,0,.203,5.336,.229);
      for(let j of [-2.7,-.371,.277,1.297,1.635])wood(o,d.trim,0,j,0,.31,.173,.319);
      for(let j of sides)if(Math.abs(x+j*.636)<w+.08)beam(o,oak,[0,1.025,0],[.607*j,1.749,0],.118);
    }
  }
  for(const y of [.178,.908,1.797])wood(b,d.trim,0,y,1.131,2*w+.15,.163,.173);
  finish(box(b,0xe3bb8c,0,1.795,1.214,2*w,.149,.046),'knot');
  for(let i=-16;i<=16;i++)wood(b,i%4?walnut:ash,i*w/16,.493,1.113,.081,.797,.083).rotation.z=i%4?0:.19;
  for(let i=-1;i<=1;i++)windowFrame(b,i*w*.657,1.06,0,0,d,.84);
  for(let s of sides){
    windowFrame(p,s*u,4.087,v*.53,s*pi/2,d,.84);
    windowFrame(p,s*u,4.087,-v*.53,s*pi/2,d,.84);
    beam(p,walnut,[s*u*.53,3.051,-v],[s*(u-.036),d.h,-v],.198);
    wood(b,walnut,0,1.819,.798,2*w+.79,.136,1.28);
    fixture(b,s*1.516,-.714,1.421,.861);
    metal(b,nail,s*1.516,-.241,1.421,.056,.441,.047);
  }
  pikeSign(b,-2.337,-.898,1.504,-.102,.915);
}
function porch(p,u,v,d){
  const q=node(p,0,0,v+.125);
  for(const s of sides){
    wood(q,dark,s*1.137,1.222,.917,.19,3.042,.193);
    beam(q,walnut,[s*.624,2.644,.917],[s*1.185,2.104,.917],.117);
    for(let i of [.281,2.473])wood(q,ash,s*1.137,i,.917,.26,.117,.259);
  }
  const cover=node(q,0,2.713,.423);
  for(let i of sides){
    const sh=finish(box(cover,d.color,i*.711,.348,0,1.816,.195,1.864),d.shingle?'tiles':'thatch');
    sh.rotation.z=-i*.591;sh.userData.flipped=i>0;
    beam(cover,walnut,[0,.88,.939],[i*1.514,-.121,.939],.163);
  }
  finish(box(cover,0xffffff,0,.476,.948,.466,.466,.136),'rosette').rotation.z=.785;
}
function oven(parent,x,y,z,size=1){
  const p=node(parent,x,y,z);p.scale.setScalar(size);
  rock(p,0x645b55,0,.28,-.102,1.641,1.289,1.043);
  rock(p,peat,0,.86,0,1.846,.19,1.44);
  rock(p,0x241e1b,0,1.37,-.293,1.134,.837,.457);
  for(let s of sides)rock(p,0x744c38,s*.732,1.338,-.02,.319,.927,1.063);
  for(let j=0;j<10;j++){
    const a=pi*(j+.5)/10;
    rock(p,j%2?0x685044:0x735640,.724*Math.cos(a),1.69+.611*Math.sin(a),0,.365,.216,1.062).rotation.z=a;
  }
  for(let j=0;j<13;j++){
    const x=Math.cos(j*2.7)*.371;
    const c=ball(p,j%2?0xcf4616:0xff9b26,x,.967+Math.sin(j)*.04,Math.sin(j*1.73)*.21+.171,.123,.119,.132);
    finish(c,'ember');
  }
  heat(p,0,1.273,.426,false,1.3);
}
function shed(p,u,v,d,right=false){
  const side=right?1:-1,q=node(p,u*side,0,0);q.rotation.y=pi/2*side;
  const w=v*.79;
  const lid=wood(q,tint(d.color,.884),0,2.437,.632,2*w+.374,.175,2.096);lid.rotation.x=.242;
  for(let j=0;j<8;j++){
    const x=w*(j/3.5-1);
    beam(q,walnut,[x,2.657,-.201],[x,2.158,1.657],.109);
  }
  for(let s of sides){
    wood(q,walnut,s*(w-.094),.891,1.293,.169,2.603,.173);
    beam(q,walnut,[s*(w-.094),1.675,1.293],[s*(w-.723),2.174,1.293],.104);
  }
  if(d.foundry||d.shell){
    for(let i=0;i<5;i++){
      const n=node(q,(i%3-1)*.84,.216+(i>2?.433:0),.778);
      n.rotation.y=i*.32;rock(n,i%2?stone:0x756963,0,0,0,.639,.421,.664);
    }
  }else for(let j=0;j<5;j++)for(let i=0;i<3;i++){
    const x=w*.83,y=.14+j*.24,z=.324+.248*i+.088*(j%2);
    finish(bar(q,j%2?oak:ash,[-x,y,z],[x,y,z+.03],.129,.125,8),'bark');
  }
}
function gable(q,u,v,h,d){
  const {lift,lean=0}=d;
  for(const side of sides){
    const p=node(q,0,h,v*side);if(side===-1)p.rotation.y=pi;
    const leanX=side*lean;
    const w=u;
    for(let s of sides){
      beam(p,d.trim,[s*(w-.084),-.181,.165],[leanX,lift-.295,.165],.177);
      beam(p,oak,[s*w*.84,-.237,.22],[leanX,.417,.22],.102);
    }
    const half=Math.floor(w/.244);
    for(let i=-half;i<=half;i++){
      const x=i*.237;
      const span=clamp(1-Math.abs(x-leanX)/(w+.32-Math.sign(x-leanX)*leanX),0,1);
      const H=lift*span-.31-(d.swoop||.21)*4*span*(1-span);
      if(H>.1)wood(p,tint(d.logs||oak,.82+.16*Math.cos(i*2.673)),x,H*.5-.03,.078,.223,H+.049,.091);
    }
    wood(p,d.trim,0,.023,.174,w*2+.18,.176,.173);
    if(d.petals||d.gallery||d.shell||d.ornament===1)
      finish(box(p,d.gallery?0xeac189:0xbda381,0,.023,.268,w*2-.08,.149,.047),'knot');
    if(d.gallery||d.petals){
      windowFrame(p,leanX,.898,.067,0,d,.751,side===-1);
      finish(box(p,0xebe2cb,leanX,1.968,.207,.392,.392,.079),'rosette').rotation.z=.785;
    }else{
      const k=node(p,leanX,.726,.147);
      wood(k,tar,0,0,0,.876,.879,.179).rotation.z=.785;
      finish(box(k,0xffffff,0,0,.097,.781,.781,.092),d.ornament===1?'rosette':'glass').rotation.z=.785;
      if(d.ornament!==1){
        wood(k,dark,0,0,.186,.095,1.132,.109);
        wood(k,dark,0,0,.186,1.132,.095,.109);
      }
    }
  }
}

function trades(p,u,v,i,d){
  if(i===2||i===12||i===9){
    const q=node(p,-u+.27,.064,v+.426);
    for(let i=0;i<3;i++){
      const n=node(q,i*.211,.286,.07*Math.cos(i*3));n.rotation.z=.271*(i-1);
      finish(ball(n,i===2?0xa38564:0xbe9d76,0,0,0,.207,.327,.258,1),'wool');
      cyl(n,walnut,0,.272,0,.07,.07,.046);
      finish(cyl(n,ash,0,.327,0,.121,.046,.09),'wool');
    }
  }
  if(i===8||i===13){
    const q=node(p,-u+.164,.09,v+.348);
    for(const s of sides){
      const o=node(q,.285,.13,.06*s);o.rotation.z=s*.277;
      finish(bar(o,ash,[0,0,0],[0,2.788,0],.042,.029),'pine');
      wood(o,s===1?walnut:0x9b4834,0,.375,0,.204,.847,.069);
      wood(o,cream,0,.197,.038,.209,.072,.077);
    }
    const n=node(p,u+.08,1.29,.43);n.rotation.y=pi/2;
    const knot=(t,j)=>[t*2.7-1.42,.9-j*1.72-.366*4*t*(1-t),.197+.368*j+.081*Math.cos(8*t)];
    for(let k=0;k<8;k++)for(let j=0;j<10;j++){
      const a=k/8,b=j/10;
      bar(n,0xbb976a,knot(a,b),knot(a+.125,b+.1),.012,.011,4);
      bar(n,0xbb976a,knot(a+.125,b),knot(a,b+.1),.012,.011,4);
      if(!k)ball(n,ash,...knot(a,b),.046);
    }
  }
  if(i===9||i===6){
    const rng=randomSeed(344);
    // Edible plants are dried upside down next to the window.
    for(let side of sides){
      const q=node(p,side*(u-.48),2.57,v+.517);
      wood(q,oak,0,0,-.17,.094,.084,.625);
      for(let j=0;j<12;j++){
        const a=tau*rng(),h=.31+rng()*.16;
        finish(bar(q,j%3?moss:0x637b42,[0,.02,0],[.175*Math.sin(a),-h,.157*Math.cos(a)],.008,.063,5),'horn');
        finish(ball(q,j%2?0xa04130:0xa380b9,.175*Math.sin(a),-h,.157*Math.cos(a),.045,.075,.047),'wool');
      }
      cyl(q,red,0,-.093,0,.039,.053,.058);
    }
  }
  if(i===5||i===10){
    const q=node(p,u-.301,2.731,v+.49);
    wood(q,walnut,0,0,-.131,.103,.119,.783);
    wood(q,walnut,0,0,.246,.902,.086,.084);
    for(let k=-1;k<=1;k++){
      const a=node(q,k*.317,-.119-(k+1)*.144,.246);
      bar(a,nail,[0,.112+(k+1)*.144,0],[0,-.156,0],.018);
      finish(cyl(a,bronze,0,-.19,0,.05,.144,.214,9),'metal');
      spike(a,0xc99552,0,-.328,0,.049);
    }
  }
  if(i===1||i===11){
    const side=node(p,-u+.193,1.094,v+.362);
    for(let i=0;i<3;i++){
      const pole=node(side,i*.161,0,i*.076);pole.rotation.z=.122*i;
      cyl(pole,ash,0,.213,0,.028,.041,2.65);
      finish(cyl(pole,0x758586,0,1.736,0,.002,.087,.431,6),'metal');
    }
    const disk=node(side,.282,-.182,.341);disk.rotation.x=-.275;
    for(const [color,z,r] of [[nail,0,.534],[d.trim,.065,.492],[bronze,.09,.19]]){
      const g=cyl(disk,color,0,0,z,r,r,.074,16);g.rotation.x=pi*.5;
    }
    finish(ball(disk,nail,0,0,.152,.152,.152,.091,1),'metal');
  }
  if(i===7){
    const q=node(p,u-.77,.51,v+.639);
    for(let j=0;j<3;j++){
      const bundle=node(q,-.57+j*.532,.11,-.084*(j%2));bundle.rotation.z=.135*(j-1);
      finish(cyl(bundle,0xc29d53,0,-.134,0,.137,.321,1.02,9),'thatch');
      finish(cyl(bundle,0xb38b42,0,.602,0,.258,.123,.593,9),'thatch');
      cyl(bundle,ash,0,.341,0,.158,.166,.143);
    }
  }
}
export function cottage(group,plan,index=buildings.indexOf(plan)){
  const [x,z,width,depth,angle,style]=plan;
  if(index<0)index=[7,1,4,13][style]??7;
  const d=designs[index],u=width*.5,v=depth*.5,h=d.h;
  const y=height(x+Math.sin(angle)*v,z+Math.cos(angle)*v)-.016;
  const p=node(group,x,y,z);p.rotation.y=angle;
  masonry(p,u,v,h,d);
  if(!d.hip)gable(p,u,v,h,d);
  roof(p,u,v,h,d.lift,{...d,redwood:index===10||index===0});
  door(p,v,d,index);
  const winScale=clamp((u-.92)/1.44,.68,1.04);
  for(const s of sides){
    if(!(s===1&&d.foundry)){
      windowFrame(p,s*(u*.47+.438),1.536,v,0,d,winScale,s===-1&&[11,2,4].includes(index));
    }
    if(!d.studio&&!d.foundry||s===1){
      for(const k of (depth>4.5?[-1,1]:[0]))windowFrame(p,s*u,1.584,v*.471*k,s*pi/2,d,.929,k===1&&index%3===0);
    }
    if(u>2.42||s>0)windowFrame(p,u*.52*s,1.524,-v,pi,d,.832,index%2===1&&s>0);
  }
  if(!d.gallery&&index!==7&&index!==3&&index!==9){
    const x=(index===1?1:-1)*.924;
    wood(p,walnut,x,2.528,v+.416,.084,.1,.757);
    fixture(p,x,2.127,v+.752,.756);
  }
  if(d.gallery)upperFloor(p,u,v,d);
  if(d.studio||d.foundry)shed(p,u,v,d);
  if(index===7||index===3||index===9)porch(p,u,v,d);
  if(d.foundry){
    oven(p,u*.644,.026,v+.38,1.094);
    rock(p,0x635749,u*.643,3.54,v+.244,1.421,2.411,.958);
    flue(p,u*.643,h+d.lift+1.482,v+.125,d,2.06);
    for(let k of [-.61,.12])flue(p,-u*.736,h+d.lift+.38*k,v*k,d,.54);
  }else{
    const x=u*(index%2?-.585:.527);
    flue(p,x,h+d.lift*(index%3===0?1.07:.96),-v*.513,d,d.gallery?1.6:.84);
  }
  trades(p,u,v,index,d);
  if(index===10){
    const cap=node(p,.06,h+d.lift-.173,-.61);
    for(const x of sides)for(const z of sides)wood(cap,walnut,x*.437,.588,z*.443,.143,1.919,.139);
    finish(cyl(cap,bronze,0,.667,0,.136,.389,.681,12),'metal');
    finish(cyl(cap,0x545754,0,2.136,0,.066,.949,1.673,8),'tiles');
    bar(cap,bronze,[0,2.758,0],[0,3.48,0],.041);
    ring(cap,bronze,0,3.216,0,.158,.034);
  }
  return p;
}
