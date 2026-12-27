import {finish,heat} from './joinery.js';
import {flame} from './flame.js';
import {stations,smiths,sawTable} from './routines.js';
import {T,tau,tint,node,ball,box,cyl,bar,face,bake} from './art.js';
import {height,barrier} from './world.js';
const dark=0x49332b,cut=0xb17e4f;

// A pair of trestles, pegged stretcher and iron bench dog. The kerf and
// the worker's two wrists share measured coordinates in the station frame.
export function sawBench(parent){
  const {slot,line,top}=sawTable,stand=node(parent);
  const wood=(x,y,z,w,h,d,c=0x9a7251)=>finish(box(stand,c,x,y,z,w,h,d),'pine');
  const iron=(x,y,z,w,h,d)=>finish(box(stand,0x535360,x,y,z,w,h,d),'metal');
  for(const x of [.046,1.017]){
    for(const s of [-1,1]){
      const leg=wood(x,.213,line+s*.167,.114,.639,.097,0x704d33);
      leg.rotation.x=-s*.337;
      for(const y of [.26,.478])
        finish(bar(stand,0x71442d,[x-.064,y,line+s*(.24-y*.33)],[x+.062,y,line+s*(.24-y*.33)],.015),'cut');
    }
    wood(x,.525,line,.148,.118,.518);
    wood(x,.193,line,.072,.077,.405,0x795133);
    for(const s of [-1,1])iron(x,.526,line+s*.199,.154,.121,.023);
  }
  wood(.532,.238,line,1.186,.099,.063,0x8e5f42);
  wood(.527,.552,line,1.253,.064,.209);
  wood(.127,.563,.493,.327,.044,.16);
  // Two lengths of the same pale timber, with a web left below the cut.
  wood(.121,.606,line,2.273,.043,.168,0xb67a4e);
  for(const [a,b] of [[-1.0155,slot-.004],[slot+.004,1.2575]]){
    wood((a+b)*.5,top-.021,line,b-a,.042,.168,0xd39864);
    const s=a<slot?-1:1;
    finish(box(stand,0xd5975e,s<0?a:b,top-.042,line,.003,.084,.168),'cut');
    for(let i=0;i<5;i++){
      const len=(b-a)*(.052+.04*(i%3));
      wood((s<0?a:b)-s*len*.5,top+.0003,line-.063+i*.027,len,.001,.002,0x75452e);
    }
  }
  iron(.198,.636,.485,.044,.245,.044);
  iron(.198,.684,.558,.046,.026,.172);
  finish(cyl(stand,0x93603c,.198,.743,.485,.024,.021,.129,12),'pine');
  for(const y of [.691,.793])finish(cyl(stand,0x454451,.198,y,.485,.026,.026,.012,12),'metal');
  for(let i=0;i<19;i++){
    const u=i*5.113,r=.047+.159*Math.abs(Math.sin(u)),x=slot+Math.cos(u)*r;
    if(Math.abs(x-slot)<.012)continue;
    wood(x,top+.002,line+.073*Math.sin(u),.015+.009*Math.sin(2*u),.003,.005,0xe4c28a).rotation.y=u;
  }
  return stand;
}
export function anvils(group){
  const [mx,mz]=stations.worker;
  sawBench(node(group,mx,height(mx,mz),mz));
  for(let dx=-.925;dx<=1.26;dx+=.262)barrier(mx+dx,mz+sawTable.line,.169,true);
  for(const [x,z] of Object.values(smiths)){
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
