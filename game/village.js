import {flame} from './flame.js';
import {stations} from './routines.js';
import {T,tau,tint,node,ball,box,cyl,bar,face,bake} from './art.js';
import {height,barrier} from './world.js';
const dark=0x49332b,cut=0xb17e4f;

export function anvils(group){
  for(const [x,z] of Object.values(stations)){
    const ax=x-.31,az=z+.86;
    const stand=node(group,ax,height(x,z),az);stand.scale.y=.665/.748;
    cyl(stand,0x6a4432,0,.148,0,.242,.28,.66,10);
    for(const y of [.13,.38])cyl(stand,0x393844,0,y,0,.271,.272,.048,10);
    box(stand,0x474456,0,.497,0,.488,.087,.33);
    box(stand,0x353544,0,.564,0,.256,.127,.24);
    box(stand,0x575662,0,.646,0,.529,.116,.271);
    bar(stand,0x777680,[.24,.649,0],[.524,.67,0],.088,.014);
    box(stand,0xd46635,0,.719,0,.27,.03,.067);
    barrier(ax,az,.32,true);
  }
}

export function cottage(group,[x,z,w,d,a,palette]){
  const p=node(group,x,height(x,z),z);p.rotation.y=a;p.scale.y=1.18;
  const u=w*.5,v=d*.5,wood=[0x865235,0x714830,0x98603d,0x664332][palette];
  const trim=[0xbc9167,0x81624e,0x53756b,0x874634][palette],straw=palette%2===0;
  const h=2.69+.12*palette+(w>6?.84:0),rise=u*[.94,.654,1.08,.82][palette];
  const beam=(ax,ay,az,bx,by,bz,r,c)=>bar(p,c,[ax,ay,az],[bx,by,bz],r,r,8);
  box(p,0x605449,0,-.52,0,w+.12,1.56,d+.13);
  box(p,dark,0,h*.5,0,w-.09,h,d-.08);
  const rows=Math.ceil((h-.24)/.28);
  for(let i=0;i<rows;i++){
    const y=.32+i*(h-.26)/rows,c=tint(wood,.79+.21*Math.cos(x+i*7.7)),off=i%2?.27:.16;
    for(const s of [-1,1]){
      beam(-u-off,y,s*v,u+off,y,s*v,.159,c);
      beam(s*u,y,-v-off,s*u,y,v+off,.159,tint(c,.87));
      cyl(p,cut,s*u,y,v+off+.006,.119,.122,.019,8).rotation.x=Math.PI/2;
    }
  }
  for(const s of [-1,1]){
    face(p,wood,[[-u,h-.11,s*v],[u,h-.11,s*v],[0,h+rise,s*v]]);
    for(let i=-Math.floor(u/.27);i<=Math.floor(u/.27);i++){
      const hh=rise*(1-Math.abs(i*.27)/u);
      box(p,tint(wood,.8+.14*Math.sin(i*x)),i*.27,h+hh*.5,s*(v+.028),.259,hh+.14,.12);
    }
    beam(0,h+rise+.03,s*(v+.69),s*(u+.62),h-.54,s*(v+.69),.118,trim);
    beam(0,h+rise+.03,s*(v+.69),-s*(u+.62),h-.54,s*(v+.69),.118,trim);
    const roof=node(p,0,h+rise,0);roof.rotation.z=-s*Math.atan2(rise,u);
    const slant=Math.hypot(u,rise)+.78,col=straw?palette===0?0xb2874e:0xa98c5a:palette===1?0x635043:0x564f4b;
    box(roof,dark,s*slant*.5,-.13,0,slant,.28,d+1.23);
    const steps=Math.ceil(slant/.49);
    for(let i=0;i<steps;i++){
      const len=slant/steps;
      box(roof,tint(col,.83+.14*Math.sin(i*7.2)),s*len*(i+.48),.078,0,len+.128,.23,d+1.23).rotation.z=-s*.131;
    }
    if(straw)for(let k=-v-.55;k<v+.56;k+=.153){
      bar(roof,tint(col,1.05+.28*Math.sin(k*14)),[s*.22,.193,k],[s*(slant+.045*Math.sin(k*23)),.174,k],.065,.104,5);
    }
    const window=(x,y,z,turn)=>{
      const q=node(p,x,y,z);q.rotation.y=turn;
      box(q,dark,0,0,.142,1.05,1.21,.17);
      box(q,0xe8a657,0,0,.239,.79,.911,.05);
      for(const i of [-1,1]){
        box(q,trim,.516*i,0,.26,.119,1.18,.13);
        box(q,trim,0,.58*i,.266,1.39,.146,.16);
        box(q,dark,.172*i,0,.284,.037,1,.04);
        if(palette!==3)box(q,trim,i*.77,0,.176,.35,1.027,.1).rotation.y=-i*.29;
      }
      box(q,dark,0,.09,.289,.86,.06,.06);
      box(q,cut,0,.723,.267,1.16,.071,.133);
      for(let i=-3;i<=3;i++)box(q,cut,i*.169,.622,.356,.083,.086,.036).rotation.z=.785;
    };
    window(s*u,1.55,0,s*Math.PI/2);
    window(s*u*.58,1.57,v,0);
  }
  beam(0,h+rise+.21,-v-.84,0,h+rise+.21,v+.84,.181,dark);
  box(p,dark,0,1.19,v+.194,1.47,2.29,.148);
  for(let i=-2;i<=2;i++)box(p,tint(wood,.84+.1*Math.cos(i*7)),.246*i,1.193,v+.28,.239,2.06,.09);
  for(const y of [.57,1.83])box(p,0x392c28,0,y,v+.35,1.235,.076,.084);
  ball(p,0xbaa377,.331,1.13,v+.371,.074);
  for(let k=0;k<2;k++)box(p,wood,0,.19-.154*k,v+.474+k*.33,1.53,.172,.34);
  if(w>5.5){
    for(let s of [-1,1])beam(s*.91,-.65,v+1,s*.91,2.37,v+1,.091,dark);
    box(p,dark,0,2.49,v+.64,2.35,.157,1.55).rotation.x=.24;
  }
  // Individual silhouettes for an inn, workshop, herb house and a watch lodge.
  if(palette===0){
    for(const side of [-1,1]){
      const x=side*u*.77;
      box(p,dark,x,h+.19,v+.67,.121,1.67,.127);
      beam(x,h+.5,v+.67,x-side*.77,h+1.01,v+.67,.073,trim);
    }
    const ledge=w*.614;
    box(p,wood,0,h-.19,v+.52,ledge,.156,1.19);
    for(let i=-5;i<=5;i++)box(p,dark,i*ledge/10,h+.107,v+.996,.062,.64,.063);
    box(p,trim,0,h+.467,v+.99,ledge+.14,.12,.128);
    if(w>6)for(let i of [-1,1]){
      const s=node(p,-u*.72,2.38,v+.87);s.rotation.z=.17*i;
      box(s,dark,0,i*.102,0,1.32,.37,.09);
      ball(s,0xf2c578,0,i*.119,.07,.39,.078,.054);
    }
  }else if(palette===1){
    const shed=node(p,-u-.18,h*.62,0);
    box(shed,dark,-.371,.17,0,1.356,.22,d*.712).rotation.z=.34;
    for(const i of [-1,1])box(shed,wood,-.818,-.867,i*d*.294,.165,2.07,.164);
    for(let i=0;i<5;i++)beam(-u-.51,.32+i*.243,-v*.48,-u-.51,.32+i*.243,v*.48,.139,cut);
  }else if(palette===2){
    for(const side of [-1,1]){
      box(p,dark,side*u*.65,1.023,v+.424,.984,.257,.41);
      for(let j=0;j<7;j++)ball(p,j%3===0?0xab6559:0x578358,side*u*.65+(j-3)*.131,1.169+.086*Math.sin(j),v+.423,.124,.143,.193,1);
    }
    for(let j=0;j<5;j++)beam((j-2)*.34,2.59,v+.283,(j-2)*.34,2.28+Math.sin(j)*.051,v+.366,.074,0x697342);
  }else{
    for(let j=0;j<11;j++)box(p,j%2?0x655852:0x746862,u+.165,j*.336,-.37,.844,.321,1.09);
    box(p,0x504947,u+.181,3.737,-.37,1.03,.22,1.24);
    for(const s of [-1,1])beam(s*.75,h+.05,v+.67,-s*.75,h+rise*.74,v+.67,.081,trim);
  }
  const flue=u*.51;
  box(p,0x807064,flue,h+rise-.48,-.38,.651,2.19,.641);
  box(p,0x594842,flue,h+rise+.61,-.38,.773,.18,.77);
  box(p,0x2d2626,flue,h+rise+.701,-.38,.39,.032,.42);
  if(palette===0||palette===3){
    box(p,dark,0,h+.66,v+.13,.697,.714,.153);
    box(p,0xf2bc6f,0,h+.66,v+.218,.487,.484,.06);
    box(p,wood,0,h+.66,v+.26,.075,.53,.06);
  }
}

// Trace the seams along the chipped rock surface rather than placing
// free-standing crystals. Only the exposed mineral disappears after mining.
export function copper(p,seed){
  const seams=node(p),stone=node(p);
  function nodule(x,y,z,w,h,d,j){
    const phi=seed*4.97+j*2.35;
    const surface=(a,b,lift=0)=>{
      const k=.95+.074*Math.sin(4*a+phi)*Math.cos(3*b)+.036*Math.sin(9*b+3*a+phi)+lift;
      return [x+w*k*Math.cos(b)*Math.sin(a),y+h*k*Math.sin(b),z+d*k*Math.cos(b)*Math.cos(a)];
    };
    const N=32,M=13;
    for(let k=0;k<N;k++)for(let i=0;i<M;i++){
      const a=k*tau/N,b=-.82+i*2.391/M,u=a+tau/N,v=b+2.391/M;
      const A=surface(a,b),B=surface(u,b),C=surface(u,v),D=surface(a,v);
      const c=tint((k+i*3)%9?0x575258:0x53615c,.66+.35*(i/M)+.128*Math.sin(k*7+i*19));
      face(stone,c,[A,B,C,A,C,D]);
    }
    // Each seam is an irregular band of facets, with pockets of oxidised
    // green copper and occasional glints on the lip facing the sky.
    for(let k=0;k<5;k++){
      const origin=phi+k*1.256;
      let left,mid,right;
      for(let i=0;i<16;i++){
        const a=origin+.18*Math.sin(i*.68+k)+.064*Math.sin(i*2.7+j)+.046*i;
        const b=-.056+.099*i+.029*Math.cos(i*3+phi);
        const width=(.043+.119*Math.pow(Math.sin(i*1.2+phi+k),2))*(i===0||i===15?.22:1);
        const A=surface(a-width,b,.008),B=surface(a+width*.21,b,.044),C=surface(a+width,b+.031,.014);
        if(i>0){
          const c=tint((k+i+j)%6?0xb65a28:0x468f74,.87+.31*Math.sin(i*3+k));
          face(seams,c,[left,mid,A,A,mid,B]);
          face(seams,(i+j+k)%4?0xdb7a37:0xf2bb6d,[mid,right,C,mid,C,B]);
        }
        if(i%4===2||i%5===1){
          const end=surface(a+.29,b+.106,.023);
          face(seams,0xa35937,[B,C,end,B,end,surface(a+.22,b+.118,.029)]);
          ball(seams,0x679378,...end,w*.058,h*.026,w*.044);
        }
        left=A;mid=B;right=C;
      }
    }
    for(let k=0;k<18;k++){
      const a=phi+k*2.399,b=.11+.93*Math.abs(Math.sin(k*58.56+phi));
      const size=w*(.046+.05*Math.sin(k*7)**2);
      ball(seams,k%4===1?0x4a826e:k%3?0xc8753b:0xecaa61,...surface(a,b,-.021),size,size*.68,size*.92);
    }
  }
  nodule(0,.08,0,.94,.88+.13*Math.cos(seed*13),.79,0);
  nodule(-.58,.08,.51,.51,.44,.49,1);
  nodule(.72,.04,-.23,.52,.57,.45,2);
  for(let i=0;i<11;i++)ball(stone,i%4?0x5d5654:0x766354,1.14*Math.sin(i*5),.041,.89*Math.cos(i*5),.12,.096,.159);
  bake(stone);bake(seams);return seams;
}

export function hearth(p){
  const logs=node(p);
  for(let i=0;i<13;i++){
    const a=tau*i/13;
    ball(logs,tint(0x736e67,.83+.2*Math.cos(i*5)),Math.cos(a)*.67,.074,Math.sin(a)*.67,.178,.124+.05*Math.sin(i),.168,1);
  }
  ball(logs,0x331e18,0,.042,0,.588,.063,.583,1);
  for(let i=0;i<6;i++){
    const a=i*2.399;
    bar(logs,i%2?0x532c1d:0x39211b,[Math.cos(a)*.55,.14,Math.sin(a)*.55],[-Math.cos(a)*.32,.19+i*.039,-Math.sin(a)*.33],.099,.074,7);
    for(let j=0;j<4;j++)ball(logs,j%2?0xe96418:0xffbc47,.398*Math.cos(a+j),.18,.339*Math.sin(a+j),.09,.046,.09);
  }
  bake(logs);
  const fire=flame(p,0,.19,0,1.46,1.21);
  const sparks=[];
  for(let i=0;i<16;i++){
    const spark=ball(p,0xffac38,0,0,0,.015);spark.material=new T.MeshBasicMaterial({color:0xffad48});sparks.push(spark);
  }
  return t=>{
    fire(t);
    sparks.forEach((s,i)=>{
      const k=(i*.382+t*.67)%1;
      s.position.set(.212*Math.sin(i*4.9+t*2+k)+.14*k,.23+k*1.49,.22*Math.sin(i*3+t));
      s.scale.setScalar(.021*(1-k));
    });
  };
}
