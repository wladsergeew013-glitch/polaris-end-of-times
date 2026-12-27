// An empty suit of mourning clothes from Arden. The nine teeth of the dial
// fit the notches on the rowan tree and on the longboat. The brass remains
// in the snow when the person wearing it vanishes.
import {node,tau,T} from './art.js';
import {chase,enamel,brass,plume,brocade,iris,horn,voidSilk,star,unweave} from './chasing.js';
import {randomSeed} from './land.js';
const mist=0x638384,gold=0xe6b868,burnished=0xc68749,claret=0x803648,
  jet=0x110e1b,blue=0x202838,lamp=0x79dcef,dark=0x0c0a16,grey=0x466677;
const smooth=k=>(k=Math.max(0,Math.min(1,k)),k*k*(3-2*k));
function rosette(p,r,x,y,z,n=9){
  p.ring(gold,brass,x,y,z,r,.067*r,48);
  p.ring(burnished,brass,x,y,z,r*.762,.052*r,40);
  for(let i=0;i<n;i++){
    const a=tau*i/n,at=(d,w)=>[x+r*d*Math.sin(a),y+r*d*Math.cos(a),z+.009,r*w];
    p.loft(gold,brass,[at(.31,.016),at(.647,.112),at(.93,.018)],5);
  }
  p.orb(0x519194,enamel,x,y,z,.344*r,.344*r,.092*r,14);
  p.orb(lamp,iris,x,y,z+.092*r,.185*r,.185*r,.041*r);
}
function dial(){
  const p=chase();
  for(const [r,w] of [[.571,.012],[.591,.018],[.688,.021],[.717,.007]])p.ring(gold,brass,0,0,0,r,w,88,w*1.6);
  for(let i=0;i<81;i++){
    const a=tau*i/81,v=Math.sin(a),h=Math.cos(a);
    const at=(d,w,z=0)=>[v*d,h*d,z,w,w*.53];
    if(i%9){
      const large=i%3===0;
      p.loft(large?gold:mist,large?brass:enamel,[at(.591,.006),at(.635,.009),at(large?.73:.697,.007)],5);
    }else{
      p.loft(burnished,brass,[at(.389,.001),at(.52,.037),at(.655,.061),at(.693,.068),
        at(.799,.041),at(.928,.024),at(i?1:1.101,.001)],8,{axis:[0,0,1]});
      p.loft(gold,brass,[at(.518,.006,.02),at(.68,.021,.063),at(.962,.001,.019)],5);
      p.orb(lamp,iris,.727*v,.727*h,.053,.025,.025,.018);
      p.orb(gold,brass,.506*v,.506*h,.009,.025);
      for(const s of [-1,1]){
        const b=a+s*.113;
        p.loft(gold,brass,[at(.734,.024),[.771*Math.sin(a+s*.067),.771*Math.cos(a+s*.067),0,.017],
          [.772*Math.sin(b),.772*Math.cos(b),0,.008],[.742*Math.sin(b+s*.043),.742*Math.cos(b+s*.043),0,.001]],7);
      }
    }
  }
  return p;
}
function hood(){
  const p=chase();
  p.loft(0x3c3039,brocade,[[0,-.478,-.076,.465,.246],[0,-.352,-.039,.448,.312],
    [0,-.214,0,.378,.299],[0,.075,.016,.341,.369],[0,.281,.022,.289,.292],
    [0,.376,.051,.157,.198],[0,.445,.11,.079,.084],[0,.499,.196,.002]],36,{folds:.063,ribs:7});
  p.loft(dark,voidSilk,[[0,-.372,.288,.053,.031],[0,-.286,.29,.115,.085],
    [0,.047,.29,.244,.139],[0,.16,.29,.223,.122],[0,.265,.29,.121,.088],
    [0,.323,.29,.012,.026]],28,{uv:2.48});
  // The face is a split funeral mask. Leave a strip of sky between halves.
  for(const s of [-1,1]){
    p.loft(gold,brass,[[.031*s,-.389,.336,.007],[s*.121,-.226,.347,.026],[s*.199,-.073,.339,.035],
      [s*.266,.067,.312,.031],[s*.194,.186,.344,.024],[s*.113,.247,.344,.043],
      [s*.04,.297,.368,.053],[0,.364,.352,.003]],9,{axis:[0,0,1]});
    p.loft(0x9b7758,brass,[[s*.064,-.306,.373,.007],[s*.126,-.13,.377,.059,.022],
      [s*.169,-.027,.371,.087,.041],[s*.173,.033,.377,.046,.017]],12);
    p.loft(gold,brass,[[.038*s,.084,.461,.012],[s*.087,.123,.446,.048,.022],[s*.189,.132,.404,.051,.023],
      [s*.281,.17,.317,.029],[s*.394,.237,.189,.001]],10,{axis:[0,1,0]});
    p.loft(mist,brass,[[s*.088,.142,.394,.033],[s*.164,.203,.379,.044],
      [s*.184,.322,.283,.034],[s*.168,.399,.254,.0007]],8);
    p.loft(0x87a5a9,brass,[[s*.08,-.234,.359,.011],[s*.076,-.084,.396,.023],
      [s*.116,.006,.412,.018],[s*.201,.043,.388,.002]],7);
    p.loft(lamp,iris,[[s*.051,.023,.432,.002],[s*.104,.052,.428,.016,.009],[s*.18,.067,.387,.001]],9);
    for(let i=0;i<6;i++)p.orb(gold,brass,s*(.085+.023*i),-.154+.029*i,.403,.009);
    for(let i=0;i<3;i++){
      const n=.309+i*.034;
      p.loft(i===1?claret:blue,brocade,[[s*.187,.178,.169,.059],[s*n,.051,.247-i*.039,.071],
        [s*(n-.021),-.167,.225,.061],[s*(n+.052),-.392,.202,.045],[s*(n+.162),-.57+i*.051,.153,.006]],9);
    }
  }
  p.loft(gold,brass,[[0,.106,.424,.013],[0,.205,.438,.073,.041],[0,.277,.409,.037],
    [0,.334,.376,.003]],8,{flute:.67});
  rosette(p,.055,0,.205,.472);
  p.loft(lamp,star,[[0,-.225,.434,.0001],[0,-.049,.447,.01],[0,.073,.446,.0002]],5);
  p.orb(0xb8fcff,star,0,-.031,.446,.024);
  return p;
}
function raiment(){
  const p=chase(),rng=randomSeed(3141);
  p.loft(blue,plume,[[0,.135,-.081,.541,.415],[0,.349,-.063,.495,.391],
    [0,.834,-.043,.39,.334],[0,1.31,-.047,.339,.273],[0,1.55,0,.395,.287],
    [0,1.816,.019,.517,.324],[0,1.934,0,.569,.289],[0,2.074,0,.179,.172]],52,{folds:.067,ribs:13,uv:1.24});
  p.loft(claret,brocade,[[0,.228,.334,.253,.083],[0,.579,.321,.238,.066],
    [0,1.241,.229,.206,.061],[0,1.81,.295,.324,.082],[0,1.994,.199,.38,.111]],28,{uv:1.117,folds:.117,ribs:6});
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=.21-j*.046;
      p.loft(gold,brass,[[s*x,.229,.371,.008],[s*x,.536,.363,.01],[s*(x-.05),1.241,.289,.008],
        [s*(x+.032),1.802,.364,.014],[s*(x+.093),1.97,.329,.017]],6);
    }
    for(let i=0;i<18;i++){
      const u=i/18,c=Math.cos(u*Math.PI),v=Math.sin(u*Math.PI);
      const h=1.478+rng()*.18,d=.098+rng()*.17;
      p.loft(i%4?grey:blue,plume,[[s*.3*v,2.152,.221*c,.088],[s*.51*v,2.01,.359*c,.138],
        [s*.62*v,1.849,.434*c,.119],[s*.681*v,h+.142,.426*c,.079],
        [s*(.712+d)*v,h-.067,.437*c-.034,.002]],8,{axis:[c,0,-s*v]});
    }
    for(let i=0;i<29;i++){
      const u=i/29,c=Math.cos(u*Math.PI),v=Math.sin(u*Math.PI);
      const h=1.809+rng()*.129,d=.036+rng()*.192;
      p.loft(i%4===0?0x536a7c:0x293d53,plume,[[s*.206*v,2.147,.257*c,.043],
        [s*.447*v,2.064,.38*c,.089],[s*.572*v,h+.09,.446*c,.047],
        [s*(.651+d)*v,h-.046,.537*c,.002]],8,{axis:[c,0,-s*v]});
    }
  }
  p.loft(burnished,brass,[[0,1.216,0,.445,.388],[0,1.238,0,.456,.396],
    [0,1.274,0,.439,.39],[0,1.295,0,.446,.387],[0,1.312,0,.434,.371]],48);
  p.loft(0x463238,brocade,[[0,1.136,-.036,.441,.362],[0,1.214,-.036,.431,.353],[0,1.325,-.036,.402,.342]],38);
  for(let i=0;i<16;i++){
    const v=i*tau/16;p.orb(gold,brass,.443*Math.sin(v),1.266,.374*Math.cos(v)-.036,.018);
  }
  rosette(p,.106,0,1.259,.427);
  rosette(p,.141,0,1.734,.502);
  for(let i=0;i<4;i++){
    const x=(i%2?.13:-.13)*(i>1?1.71:1),v=1-(i>1?.24:0);
    for(let j=0;j<7;j++){
      const n=j/7;
      p.ring(gold,brass,x*(1+.311*n),1.567-v*.39*n,.393-.12*n,.029,.006,12);
    }
  }
  return p;
}

function scarf(j,len){
  const p=chase(),red=j===0||j===1||j===17,ribbon=j%3===0;
  p.loft(red?claret:ribbon?0x465269:blue,red?brocade:plume,[[0,0,.074,.054,.014],
    [.031,.121*len,.043,.151,.021],[.079,.246*len,.028,.137,.025],
    [.053,.476*len,.006,.173,.041],[-.027,.763*len,-.098,.172,.051],
    [0,.996*len,-.113,.122,.041]],12,{folds:.147,ribs:3,uv:1.291});
  for(let i=0;i<5;i++){
    const x=(i-2)*.048;
    p.loft(red?0x823d4c:0x263244,red?brocade:plume,[[x,-.045-.118*(1+Math.sin(j*23+i*13)),.141,.001],
      [x+.008,.077*len,.072,.036,.012],[x+.032,.163*len,.045,.042,.013],
      [x+.052,.273*len,.012,.018,.008]],7);
  }
  if(ribbon)for(const s of [-1,1])p.loft(burnished,brass,[[s*.063,.016*len,.074,.002],
    [s*.117+.033,.121*len,.066,.007],[s*.109+.074,.246*len,.051,.007],[s*.151+.053,.476*len,.031,.009],
    [s*.139-.027,.763*len,-.061,.009],[s*.091,.996*len,-.022,.01]],6);
  return p;
}
function arms(parent,s){
  const b=chase(),c=chase(),g=chase();
  b.loft(blue,plume,[[0,-.091,0,.061],[0,.044,0,.204],[0,.339,0,.19],[0,.651,0,.121],
    [0,.838,0,.128],[0,1.04,0,.148]],20,{ribs:7,folds:.147});
  b.loft(claret,brocade,[[0,.446,0,.181],[0,.503,0,.179],[0,.696,0,.154],[0,.776,0,.157]],22);
  for(const a of [.454,.724])b.loft(gold,brass,[[0,a,0,.182-.07*(a-.454)],[0,a+.024,0,.184-.07*(a-.454)]],22);
  b.orb(0x48576c,enamel,0,.981,0,.145,.16,.141);
  c.loft(grey,brass,[[0,-.063,0,.091],[0,.058,0,.148],[0,.239,0,.155],
    [0,.59,0,.132],[0,.847,0,.082],[0,1.036,0,.072]],18,{flute:.618});
  for(let j=0;j<4;j++){
    const r=[.153,.168,.132,.093][j],a=[.079,.239,.653,.898][j];
    c.loft(gold,brass,[[0,a-.013,0,r*.95],[0,a,0,r],[0,a+.033,0,r*1.03],[0,a+.057,0,r*.93]],20);
  }
  for(let j=0;j<7;j++){
    const a=j*tau/7,at=(y,r,w)=>[r*Math.sin(a),y,r*Math.cos(a),w];
    c.loft(burnished,brass,[at(.103,.134,.027),at(.256,.14,.037),at(.448,.143,.017),
      at(.679,.12,.021),at(.874,.091,.004)],9);
  }
  g.loft(0x463d47,enamel,[[0,-.039,0,.064],[0,.037,0,.087,.047],[0,.134,0,.119,.047],
    [0,.211,.004,.098,.039],[0,.222,0,.059,.02]],14);
  for(let j=0;j<4;j++){
    const x=s*(j-1.5)*.056,l=[.411,.454,.43,.359][j],d=s*(j-1.5)*.097;
    g.loft(gold,brass,[[x*.67,.061,0,.022],[x,.183,-.016,.03],[x,.205,0,.026],
      [d,.294,.016,.027],[d*1.12,l,.067,.017],[d,l+.038,.179,.002]],9);
    g.orb(0x608986,enamel,x,.203,-.023,.024);
  }
  g.loft(gold,brass,[[-s*.06,.047,.003,.022],[-s*.124,.093,.027,.039],
    [-s*.169,.144,.082,.026],[-s*.179,.203,.121,.023],[-s*.119,.248,.199,.002]],10);
  return {s,upper:b.finish(parent),fore:c.finish(parent),hand:g.finish(parent)};
}
const dir=new T.Vector3(),arm=new T.Vector3(),fore=new T.Vector3(),hand=new T.Vector3(),y=new T.Vector3(0,1,0);
function reach(o,a,b){
  o.position.copy(a);dir.copy(b).sub(a);o.scale.y=dir.length();
  o.quaternion.setFromUnitVectors(y,dir.normalize());
}
export function harbinger(scene){
  const root=node(scene),frame=node(root),gown=raiment().finish(frame),head=hood().finish(frame,0,2.351,.061),
    crown=dial().finish(root,0,2.354,-.268),armsPair=[arms(frame,-1),arms(frame,1)];
  const strips=Array.from({length:18},(_,j)=>{
    const l=1.114+.105*Math.sin(j*5.439);
    const m=scarf(j,l).finish(frame);
    return {m,l,angle:tau*j/18};
  });
  const scatter=unweave(frame);
  const actor={root,head,wild:true,scale:1,species:'harbinger',crown,arms:armsPair,animate(t,run,bite,p={}){
    const age=p.strike?.t,k=p.attack??(age===undefined?0:age>=.32?.5+(age-.32)/.72:age/.62);
    const fall=p.falling||0,collapse=smooth((fall-.17)/.64),still=smooth((fall-.091)/.319),end=smooth((fall-.318)/.658);
    const shift=Math.sin((p.recoil||0)*Math.PI)*(1-collapse);
    const coil=smooth(k/.278)*(1-smooth((k-.286)/.173));
    const leap=smooth((k-.291)/.214)*(1-smooth((k-.567)/.427));
    const fan=smooth((k-.037)/.16)*(1-smooth((k-.627)/.37));
    const clock=t,breath=Math.sin(clock*1.79),sway=Math.sin(clock*1.021+.197);
    const level=.141+.083*breath+.043*run+.17*coil-.186*leap-.047*shift;
    frame.position.set(.079*sway-.17*coil,level*(1-collapse)-.016*collapse,.827*leap-.192*coil-.18*shift);
    frame.rotation.set(.053*run+.127*leap-.153*shift-.044*coil,.077*sway+.261*leap-.383*coil,.029*sway+.083*coil-.066*leap);
    scatter(collapse);
    head.rotation.set(.074+.092*breath-.106*run-.131*coil+.129*leap-.508*still,
      .214*Math.sin(clock*.718)-frame.rotation.y,.115*sway-.117*coil-.178*still);
    head.position.y=2.337+.027*breath+.128*still;
    head.visible=true;
    // The brass dial falls independently of the vanishing figure.
    crown.position.set((.081*sway-.12*coil)*(1-end),
      (2.34+level+.024*Math.cos(clock*2.176)+.122*still)*(1-end)+.089*end+.164*Math.sin(end*Math.PI*3)**2*end,
      (-.367+.661*leap-.067*coil-.183*shift)*(1-end)-.166*end);
    crown.rotation.set(-.08-end*1.489,-.273*coil,(.092*sway+coil*.173+fan*.421)*(1-end)+.628*end);
    for(const {m,l,angle} of strips){
      const ripple=Math.sin(2.417*clock+angle*5.295),back=.091+.18*run+.098*leap;
      m.position.set(Math.sin(angle)*(.521+.02*ripple),1.25-l+.02*ripple,
        Math.cos(angle)*(.458+.018*ripple)-back);
      m.rotation.set(-Math.cos(angle)*.151+back,angle,Math.sin(angle)*.14+.082*ripple,'XZY');
    }
    for(const {s,upper,fore:wrist,hand:palm} of armsPair){
      const lead=s<0,angle=Math.sin(clock*2.282+s*1.54);
      arm.set(s*.513,1.886,.012);
      fore.set(s*(.732+.028*angle),1.345+.044*angle+.032*run,.097+.112*run+.044*breath);
      hand.set(s*(.86+.028*sway),1.071+.108*angle,.641+.096*breath);
      if(lead){
        fore.lerp(dir.set(-1.051,2.018,.107),coil);
        fore.lerp(dir.set(-.654,1.687,.545),leap);
        hand.lerp(dir.set(-1.251,2.616,.324),coil);
        hand.lerp(dir.set(-.459,1.341,1.105),leap);
      }else{
        fore.lerp(dir.set(.844,1.459,.323),coil);
        fore.lerp(dir.set(1.09,1.539,-.174),leap);
        hand.lerp(dir.set(.453,1.414,.889),coil);
        hand.lerp(dir.set(1.447,1.143,-.487),leap);
      }
      fore.y+=still*.49;hand.y+=still*.77;
      reach(upper,arm,fore);reach(wrist,fore,hand);
      palm.position.copy(hand);palm.quaternion.copy(wrist.quaternion);
      palm.rotateY(s*(1.027-.627*fan));palm.rotateX(.328-.229*fan);
    }
    gown.visible=collapse<1;
  }};
  actor.animate(0,0,0);
  return actor;
}
