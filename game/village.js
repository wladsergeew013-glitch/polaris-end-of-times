import {finish,heat} from './joinery.js';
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

export {cottage} from './lodge.js';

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
