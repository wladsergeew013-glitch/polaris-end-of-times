// Objects left at the old crossings. Carved details remain visible from
// either camera. Separate small batches let the state survive a saved game.
import {T,node,bar,cyl,ball,box,face,mesh,tau,brass,iron,hide} from './art.js';
import {join,finish} from './joinery.js';
import {birch} from './woods.js';
import {randomSeed} from './land.js';
const oak=0x5c3626,resin=0xb36a37,gold=0xd49d51,teal=0x285e5a,bone=0xe6cc9a;
function chain(p,color,path,r=.021,kind='raw'){
  for(let i=1;i<path.length;i++)finish(bar(p,color,path[i-1],path[i],r,r,7),kind);
}
function hoop(p,x,y,z,r,w,color,kind='metal'){
  const g=new T.TorusGeometry(r,w,6,24),m=mesh(p,g,color,x,y,z);
  m.userData.single=true;return finish(m,kind);
}
function tacks(p,r=1){
  for(let i=0;i<9;i++){
    const a=tau*i/9;
    const o=finish(box(p,0xfab84d,.139*r*Math.sin(a),.139*r*Math.cos(a),.011,.016*r,.073*r,.041*r),'ember');
    o.rotation.z=-a;
  }
}
function bridle(p,barrier,x,z){
  const tree=birch(p,130),rng=randomSeed(90961);
  tree.scale.set(.868,.815,.909);tree.position.set(.13,-.234,-.254);
  const bole=node(p);
  const trunk=[[.163,-.69,-.23],[.063,.63,-.044],[-.081,1.36,-.112],[.098,2.127,-.12],[.1,3.407,-.19]];
  for(let i=1;i<trunk.length;i++)finish(bar(bole,0x765040,trunk[i-1],trunk[i],.475-i*.049,.413-i*.045,13),'bark');
  for(let j=0;j<9;j++){
    const a=j*tau/9,u=Math.sin(a),v=Math.cos(a),l=1.2+rng();
    finish(bar(bole,0x654534,[.18*u,.49,v*.18],[u*.64,.09,v*.64],.221,.184),'bark');
    finish(bar(bole,0x74503a,[.629*u,.103,v*.629],[l*u,-.26,l*v],.182,.018),'bark');
  }
  for(const i of [-1,1]){
    for(let j=0;j<3;j++){
      const branch=node(bole,0,1.776+.572*j,0);
      branch.rotation.y=(-.458+rng()*.921)*i+j*.641;
      finish(bar(branch,0x73432a,[0,0,-.175],[.932*i,.734,.12],.196,.091),'bark');
      finish(bar(branch,0x69402c,[.932*i,.734,.12],[1.488*i,.853,.182],.097,.031),'bark');
      for(let k=0;k<4;k++){
        const tip=node(branch,(.863+.176*k)*i,.811+.064*k,.169);
        const end=-.117-rng()*.182;
        chain(tip,0x54462c,[[0,0,0],[.033,.036,.027],[.045,end,.051]],.01);
        for(let l=0;l<12;l++){
          const a=tau*l/12;
          ball(tip,l%2?0xa03219:0xc34c1b,.046+.071*Math.sin(a),end-.076*rng(),.051+.047*Math.cos(a),.027+rng()*.016);
        }
        for(const k of [-1,1]){
          const leaf=ball(tip,0xada03c,k*.041,end+.069,.083,.061,.126,.016,1);
          leaf.rotation.z=k*.49;
        }
      }
    }
  }
  for(const i of [-1,1]){
    const scarf=node(bole,.96*i,2.554,.367);
    scarf.rotation.z=i*.176;
    finish(box(scarf,0x922822,0,-.119,0,.098,.616,.031),'wool');
    finish(box(scarf,0xf2ab52,0,-.379,.019,.1,.049,.008),'braid');
    hoop(scarf,0,.152,0,.061,.014,gold);
  }
  join(bole);
  const tack=node(p,0,1.242,.319);
  const crown=node(tack,0,.552,0);
  hoop(crown,0,0,0,.173,.027,0x754421,'raw');tacks(crown);
  for(let i=-1;i<=1;i+=2){
    chain(tack,0x4a2217,[[.114*i,.456,0],[i*.33,.263,.083],[i*.294,-.126,.21],[i*.205,-.29,.274]],.041);
    chain(tack,0xab5e32,[[.183*i,.473,.016],[.484*i,.286,-.084],[i*.612,-.394,.082],[i*.416,-.776,.389],[0,-.846,.552]],.022);
    hoop(tack,i*.199,-.292,.294,.092,.017,brass);
    const buckle=finish(box(tack,brass,.318*i,.066,.148,.094,.084,.064),'metal');
    buckle.rotation.z=.151*i;
    finish(box(tack,hide,.318*i,.07,.184,.046,.048,.031),'raw');
  }
  finish(bar(tack,iron,[-.193,-.29,.296],[.193,-.29,.296],.024),'metal');
  join(tack);
  barrier(x,z,.49);return s=>{tack.visible=!['slain','spared','done','wrath'].includes(s.flags.leshy)};
}
function plank(g,a,b,c,d,thickness,color,kind='pine'){
  const outer=[a,b,c,a,c,d],inner=outer.map(([x,y,z])=>[x*Math.max(.1,1-thickness),y-.027,z]);
  finish(face(g,color,outer),kind);finish(face(g,color,inner),kind);
}
function keel(p,barrier,x,z){
  const g=node(p);g.rotation.set(-.159,.163,-.177,'YXZ');
  const section=(i,side,layer)=>{
    const u=i/12,v=layer/6;
    const wide=.143+1.328*Math.sin(Math.PI*(.034+u*.927))**.717;
    return [side*(.21+.789*v)*wide,-.554+.998*v+.386*(1-2*u)**2,-u*6.574];
  };
  for(const side of [-1,1]){
    for(let j=0;j<6;j++)for(let i=0;i<12;i++){
      if(side<0&&i>4&&i<9&&j>1+(i%3)||i>9&&j>5-i%3)continue;
      const a=section(i,side,j),b=section(i+1,side,j),c=section(i+1,side,j+1),d=section(i,side,j+1);
      const color=j===5?teal:j===4?0xbb793f:i%2?0x63442f:0x705038;
      plank(g,a,b,c,d,.066,color);
      finish(bar(g,j===5?gold:0x483524,d,c,j===5?.041:.022),'pine');
      if(j===5||j===3)finish(ball(g,iron,d[0],d[1]-.061,d[2],.039),'metal');
    }
    for(let i=1;i<12;i+=2){
      const a=section(i,side,0),b=section(i,side,6);
      finish(bar(g,oak,a,b,.076,.064,8),'pine');
    }
  }
  for(let i=1;i<11;i+=2){
    const l=section(i,-1,4),r=section(i,1,4);
    finish(box(g,0x946335,0,l[1],l[2],r[0]*2,.108,.352),'pine');
  }
  finish(bar(g,oak,[.01,-.543,-.19],[.012,1.455,.132],.187,.101,10),'pine');
  finish(bar(g,gold,[.01,1.027,.058],[.012,1.142,.092],.144,.146,10),'metal');
  // Seabird prow. The loose loop still holds the rope from the towpath.
  finish(bar(g,teal,[.011,1.235,.133],[.011,1.647,.189],.136,.09,9),'pine');
  finish(ball(g,teal,0,1.672,.247,.149,.124,.216,1),'pine');
  finish(bar(g,gold,[0,1.662,.327],[0,1.545,.67],.105,.014),'metal');
  for(const i of [-1,1])finish(ball(g,gold,i*.137,1.693,.288,.041),'metal');
  hoop(g,0,1.202,.202,.094,.022,gold);
  chain(g,0xc3a77a,[[0,1.199,.186],[.711,.434,.316],[1.177,.172,.812],[1.341,.147,1.34]],.037,'braid');
  finish(bar(g,0x6f4628,[0,-.332,-3.246],[1.93,2.981,-3.58],.137,.061,9),'pine');
  for(let i=0;i<6;i++)chain(g,0x665234,[[1.857,2.83,-3.54],[(i-2.5)*.436,.209,-i*.89-.4]],.013);
  for(let i=0;i<7;i++){
    const sack=node(g,Math.cos(i*2.52)*.464,.394+.265*(i===6),-.721-i*.48);
    sack.rotation.z=i*.59-.801;
    finish(ball(sack,0xc3b188,0,0,0,.316,.502,.338,2),'wool');
    finish(cyl(sack,0x997d54,0,.425,0,.113,.095,.086,9),'braid');
    finish(cyl(sack,0xdec89e,0,.506,0,.17,.074,.147,9),'wool');
  }
  join(g);
  const name=node(p,.042,.784,.231);
  name.rotation.z=-.128;
  finish(box(name,0x453123,0,0,0,.876,.287,.058),'pine');
  finish(box(name,teal,0,0,.033,.808,.251,.015),'tiles');
  for(let i=0;i<9;i++)finish(box(name,0xeba94c,(i-4)*.078,-.087,.047,.021,.057,.024),'ember');
  // The boy writes the last letter backwards.
  const strokes=[
    [[1,1],[0,1],[0,0],[1,0]],
    [[0,0],[.5,1],[1,0]],[[.235,.412],[.765,.412]],
    [[0,0],[0,1],[.5,.4],[1,1],[1,0]],
    [[0,1],[0,0],[1,1],[1,0]],
    [[1,0],[1,1],[0,1],[0,.49],[1,.49]]
  ];
  for(const [j,l] of strokes.entries())chain(name,bone,l.map(([x,y])=>[(j-(j>1?1:0)-2)*.139-.049+x*.098,-.035+y*.134,.056]),.009,'horn');
  join(name);
  for(let i=0;i<4;i++)barrier(x-.16*i,z-.846*i,.389+i*.202);
  return s=>{name.visible=!['spared','done','slain'].includes(s.flags.vodyanoy)};
}
export function crossingObject(p,o,barrier){
  return (o.id==='bridle'?bridle:keel)(p,barrier,o.x,o.z);
}
