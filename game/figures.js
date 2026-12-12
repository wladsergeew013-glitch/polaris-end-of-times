import {hinge,animation} from './movement.js';
import {paint,part,portrait,handsFor,gear} from './atelier.js';
import {T,node,tau,skins,hairs,cloths,tint} from './art.js';

const armor=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.13});
armor.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 brushed;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbrushed=position;');
  shader.fragmentShader='varying vec3 brushed;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 u=brushed*31.;
    float grain=sin(u.y*4.+sin(u.z*6.)+sin(u.x*4.))*.052+cos(u.x*7.+cos(u.y*6.+sin(u.z*9.)))*.045;
    diffuseColor.rgb*=1.+grain*(1.-smoothstep(3.,9.,length(vViewPosition)));
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float trim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=vec3(.17,.26,.38)*trim*(.4+.6*max(normal.y,0.));
    #include <opaque_fragment>`);
};
const gold=0xc18431,glint=0xffdf83,deep=0x192139,blue=0x344c70,steel=0x859fbc,teal=0x26ffef;
const hide=0x452329,strip=0x8e4828,bone=0xf5dfb6;

// Indexed continuous surfaces. Rows describe profiles from the foot to the crown.
// Shade values are painted across the profile and follow the part as it moves.
class Sculpt{
  constructor(fine){this.positions=[];this.colors=[];this.faces=[];this.fine=fine}
  patch(c,n,m,fn,wrap=true){
    const base=this.positions.length/3,ink=new T.Color(c);
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const [x,y,z,shade=1,color]=fn(i/(wrap?n:n-1),j/(m-1),j,i);
      this.positions.push(x,y,z);
      const co=color===undefined?ink:new T.Color(color);
      this.colors.push(co.r*shade,co.g*shade,co.b*shade);
      if(j&&(i||wrap)){
        const d=base+j*n+i,e=i?d-1:d+n-1;
        this.faces.push(e-n,d-n,d,e-n,d,e);
      }
    }
  }
  rings(c,rows,fn=null,n=this.fine?24:12){
    this.patch(c,n,rows.length,(u,v,j)=>{
      const [y,rx,rz,z=0,x=0,k=1]=rows[j],a=tau*u,X=Math.sin(a),Z=Math.cos(a);
      let p=[x+X*rx,y,z+Z*rz,k*(.87+.13*Z+.055*Math.sin(a*7))];
      return fn?fn(p,X,Z,v,j):p;
    });
  }
  oval(c,x,y,z,w,h,d,tilt=0,n=this.fine?14:9){
    this.patch(c,n,Math.ceil(n*.6),(u,v)=>{
      const a=u*tau,b=(v-.5)*Math.PI,X=Math.sin(a)*Math.cos(b)*w,Y=Math.sin(b)*h;
      return [x+X*Math.cos(tilt)-Y*Math.sin(tilt),y+X*Math.sin(tilt)+Y*Math.cos(tilt),z+d*Math.cos(a)*Math.cos(b),.65+.54*v+.11*Math.cos(a)];
    });
  }
  // Sweep bent, tapering strands, raised trim and cords.
  curve(c,points,width=.012,ratio=1,n=7){
    const pts=points.map(a=>new T.Vector3(a[0],a[1],a[2])),dirs=[],cross=[];
    let axis=new T.Vector3(0,0,1);
    for(let j=0;j<pts.length;j++){
      const t=pts[Math.min(j+1,pts.length-1)].clone().sub(pts[Math.max(0,j-1)]).normalize();
      if(Math.abs(t.dot(axis))>.96)axis.set(0,1,0);
      const b=new T.Vector3().crossVectors(t,axis).normalize();axis=new T.Vector3().crossVectors(b,t).normalize();
      dirs.push(axis);cross.push(b);
    }
    this.patch(c,n,points.length,(u,v,j)=>{
      const a=u*tau,r=points[j][3]??width,b=pts[j].clone().addScaledVector(cross[j],Math.sin(a)*r).addScaledVector(dirs[j],Math.cos(a)*ratio*r);
      return [b.x,b.y,b.z,(.72+.35*Math.cos(a)+.11*Math.sin(3*a))*(points[j][4]||1)];
    });
  }
  cuff(c,y,w,d,h,z=0,x=0){
    this.rings(c,[[y-h/2,w*.91,d*.91,z,x,.48],[y-h*.29,w,d,z,x,.93],[y+h*.27,w,d,z,x,1.26],[y+h/2,w*.926,d*.926,z,x,1.51]]);
  }
  jewel(x,y,z,size,c=teal){
    for(let [r,col,off] of [[1,deep,0],[.87,gold,.013],[.62,c,.024]]){
      const w=size*r;
      this.rings(col,[[y-w,0,0,z+off,x,.41],[y,w*.68,w*.35,z+off,x,.94],[y+w,0,0,z+off,x,1.88]],null,4);
    }
  }
  finish(parent){
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.faces);g.computeVertexNormals();
    const m=new T.Mesh(g,armor);m.castShadow=true;m.receiveShadow=true;m.userData.single=true;parent.add(m);return m;
  }
}
function makeHead(parent,h,race,fine){
  const m=new Sculpt(fine),elf=race==='elf',orc=race==='orc',dwarf=race==='dwarf',dead=race==='dead',g=!!h.body;
  const skin=orc?tint(0x779449,.64+h.skin*.145):dead?0x8d9996:skins[h.skin],hair=dead?0x44464a:hairs[h.hair],shadow=tint(skin,.41);
  const jaw=g?.08:.105;
  m.rings(skin,[[-.155,.044,.061,.045,0,.54],[-.148,jaw*.78,.081,.039,0,.79],[-.124,jaw,.103,.029,0,1],[-.084,jaw*1.12,.119,.013,0,.92],
    [-.055,.128,.132,.003,0,.9],[-.026,.137,.134,.003,0,1.03],[-.002,.135,.123,.002,0,.67],[.022,.134,.128,.002,0,.73],
    [.041,.132,.144,.001,0,1.08],[.094,.139,.129,0,0,.86],[.136,.119,.107,0,0,.71],[.168,.069,.076],[.177,0,0]],
    (p,X,Z,v,j)=>{
      if(Z>0){
        p[2]+=Math.pow(Math.abs(X),1.4)*Z*.031;
        if(j===5)p[2]+=.009*Math.abs(X);
        if(j===8)p[1]+=.024*Math.abs(X);
        if(j===7||j===6)p[3]*=.79;
      }
      return p;
    },fine?32:20);
  // Nose bridge, nostrils, lips, eye sockets and lids.
  m.rings(skin,[[-.065,.016,.009,.136,0,.46],[-.052,.032,.024,.15,0,.61],[-.04,.023,.027,.161,0,1.17],[.007,.014,.021,.135],[.05,.021,.012,.129]],null,10);
  if(dead){
    m.oval(0x261e28,0,-.089,.133,.066,.023,.013,.126);
    for(let j=-4;j<=4;j++){
      if(j===1||j===-2)continue;
      m.oval(0xb9a892,j*.013,-.081+.001*j,.145-Math.abs(j)*.002,.0056,.011,.003,.026*j);
    }
    for(const side of [-1,1])m.curve(0x3e4144,[[side*.037,-.047,.139,.002],[side*.088,-.056,.111,.008],[side*.106,-.091,.084,.002]]);
  }else{
    m.curve(0x653039,[[-.049,-.087,.127,.002],[0,-.082,.141,.007],[.049,-.087,.127,.002]]);
    m.oval(tint(skin,.75),0,-.091,.134,.036,.006,.008);
  }
  for(const s of [-1,1]){
    m.oval(shadow,.018*s,-.056,.164,.009,.004,.009);
    const eye=elf?0x97fffe:orc?0xffb028:dead?0x8ffff8:0xe4cf9f;
    m.oval(tint(skin,.23),s*.059,.004,.124,.044,.018,.011,s*.16);
    m.oval(eye,s*.057,.002,.131,.031,.012,.008,s*.15);
    m.curve(tint(skin,.62),[[s*.024,.004,.137,.002],[s*.049,.015,.138,.005],[s*.075,.016,.133,.005],[s*.099,.009,.118,.003]]);
    if(!dead)m.curve(tint(skin,1.14),[[s*.037,-.036,.14,.001],[s*.081,-.026,.127,.006],[s*.115,-.04,.101,.002]]);
    if(!elf&&!dead){
      m.oval(0x193744,s*.055,.003,.138,.011,.012,.005);
      m.oval(0xffedca,s*.052,.007,.142,.003,.003,.002);
    }
    m.curve(tint(skin,.85),[[s*.024,-.004,.139,.002],[s*.055,-.013,.138,.005],[s*.098,.001,.109,.002]]);
    m.curve(tint(hair,.58),[[s*.012,.025,.146,.008],[s*.047,.028,.141,.014],[s*.085,.039,.127,.014],[s*.123,.045,.089,.009],[s*(elf?.204:.141),elf?.083:.036,.044,.0004]],.01,.71);
    if(h.face===1&&s===1)m.curve(0x87392b,[[.089,.085,.118,.004],[.072,.022,.139,.003],[.065,-.047,.139,.005],[.045,-.076,.13,.001]]);
    m.curve(skin,[[s*.112,-.04,0,.027],[s*.149,-.005,0,.031],[s*(elf?.25:.163),elf?.065:.038,-.012,elf?.029:.016],[s*(elf?.337:.173),elf?.132:.047,elf?-.099:-.027,.001]],.017,.54);
    m.curve(shadow,[[s*.138,-.017,.018,.005],[s*.153,.009,.02,.012],[s*(elf?.29:.164),elf?.094:.037,-.016,.002]]);
    if(elf||g)m.oval(gold,s*.153,-.044,.003,.009,.02,.012);
    if(orc)m.curve(bone,[[s*.072,-.112,.105,.023],[s*.086,-.073,.143,.017],[s*.094,-.017,.151,.001]]);
  }
  if(!dead){
    m.oval(hair,0,.085,-.028,.153,.127,.158);
    const n=fine?21:13;
    for(let j=0;j<n;j++){
      let a=j/n*tau,x=Math.sin(a),z=Math.cos(a),r=.068+.008*Math.cos(a*7);
      let lock=h.style===1&&z<.45;
      const shape=[[x*.049,.182,z*.067-.023,r*.78,.44],[x*.115,.157,z*.126-.022,r,1.34],[x*.133,.104,z*.148-.011,r*.71,.81],
        [x*.149,z>.4?.09+.025*Math.sin(a*4):.028,z*.146-.036,r*.67,.74],
        [x*.147,z>.4?.078+.032*x:lock?-.147:-.029,z*.147-.057,r*.46,.65],
        [x*(lock?.235:.159)-.022,z>.4?.06+.039*x:lock?-.437:-.074-.033*(j%3),z*.159-(lock?.081:.092),.0008,.51]];
      m.curve(tint(hair,.69+.13*(j%5)),shape,r,.72,8);
      if(fine&&z>.12)m.curve(tint(hair,1.65),shape.slice(1).map(([u,v,w,r])=>[u+.009,v,w+r*.63,.0024]),.002,.86,5);
    }
    for(let j=-3;j<=3;j++){
      const u=j*.034;
      const n=.037*Math.cos(j*.66),b=j*.013;
      m.curve(tint(hair,1.1+.13*(j%3)),[[u*.76+.053,.119,.073,.046],[u+.042,.163,.097,.046],[u,.189+n,.11,.043],[u-.059,.187+n,.136,.037],[u-.104,.159+n+b,.138,.022],[u-.145,.083+n+b,.094,.001]],.03,.77);
    }
    if(h.style===2){
      m.oval(hair,0,.194,-.092,.1,.105,.096);
      m.cuff(gold,.182,.094,.086,.029,-.094);
      m.curve(hair,[[0,.212,-.102,.058],[0,.148,-.224,.073],[.017,-.089,-.251,.051],[.065,-.29,-.21,.002]]);
    }
  }
  if(!dead&&(h.face===2||dwarf&&!g)){
    for(let i=-6;i<=6;i++){
      const u=i/6,r=Math.abs(u),y=-.099+.081*r*r,z=.134-.093*r*r;
      m.curve(tint(hair,.64+.14*((i+6)%4)),[[u*.122,y,z,.022,.48],[u*.118,-.113,z+.012,.033,1.23],
        [u*.103,-.169+.028*r,z+.015,.025],[u*.079,-(dwarf?.388:.235)+.075*r+.016*Math.sin(i*3),z+.033,.001]]);
    }
    for(let i of [-1,1])m.curve(tint(hair,1.08),[[0,-.069,.151,.012],[.051*i,-.079,.15,.021],[.079*i,-.103,.142,.018],[.099*i,-.13,.124,.002]]);
    if(dwarf)m.cuff(gold,-.263,.059,.046,.039,.157);
  }
  const face=m.finish(parent);face.position.set(0,1.785,.028);
  face.scale.setScalar(dwarf?1.27:orc?1.11:1);
  return face;
}
function makeCape(parent,dye,fine){
  const m=new Sculpt(fine);
  const profile=(u,t)=>{
    let x=(u-.5)*2;
    return [x*(.279+.087*t),-t*(.996-.14*x*x-.018*Math.sin(x*11)),-.021-t*.23+.042*Math.cos(x*11)*(.21+t)+.127*x*x];
  };
  m.patch(dye,41,21,(u,t)=>{
    const x=Math.abs(u-.5)*2;
    const c=x>.95||t>.94||t>.83&&t<.9?gold:x>.88||t>.91?deep:tint(dye,.96-.38*t);
    return [...profile(u,t),.93+.26*Math.cos(u*22)+.081*Math.sin(t*21+u*5),c];
  },false);
  for(let i of [-1,1]){
    const trim=(pts,col=glint,w=.01)=>m.curve(col,pts.map(([x,y,r])=>{let p=profile(.5+i*x,y);p[2]-=.016;return [...p,r||w]}));
    trim([[0,.18],[.16,.33],[.105,.439],[0,.57]],gold,.021);
    for(let j=0;j<3;j++)trim([[.126,.31+j*.057,.013],[.253-j*.027,.309+j*.052,.023],[.361-j*.036,.215+j*.089,.001]],j%2?gold:glint);
    trim([[.375,.1],[.417,.57],[.357,.71],[.251,.644],[.304,.568],[.351,.61]],gold,.01);
    trim([[0,.729],[.192,.787],[.394,.765]],glint,.008);
  }
  m.oval(teal,0,-.371,-.143,.035,.071,.021);
  const cape=m.finish(parent);cape.position.set(0,1.508,-.149);return cape;
}
function roadClothes(torso,body,h,dye,skin,legs,arms){
  const fine=!h.peasant||h.healer,m=new Sculpt(fine),linen=h.healer?0xe0d5b5:h.peasant?[0x857867,0x939363,0xb79573,0x917455,0x82624b,0xbab08c][h.cloth]:h.body?0x998365:0xa89273,worn=tint(dye,.42),mud=0x493733;
  m.rings(skin,[[1.46,.133,.093],[1.588,.098,.097],[1.714,.086,.096,.018]]);
  m.rings(linen,[[.731,.259,.18,0,0,.49],[.782,.251,.175,0,0,.77],[.905,.215,.156],[1.008,.191,.132,0,0,.42],
    [1.052,.216,.138,0,0,.83],[1.123,.192,.15],[1.272,.224,.16],[1.38,.278,.18],[1.492,.287,.144],[1.549,.138,.119]],
    (p,X,Z,v,j)=>{p[3]*=.87+.17*Math.sin(16*X+v*5);if(!j)p[1]+=.061*Math.cos(X*17);return p});
  m.cuff(mud,1.005,.217,.16,.098);
  m.cuff(strip,1.033,.222,.162,.026);
  m.oval(0x877254,0,1.009,.155,.052,.043,.018);m.oval(hide,0,1.009,.167,.034,.027,.014);
  m.curve(mud,[[-.215,1.512,.109,.035],[-.146,1.419,.172,.037],[-.048,1.283,.166,.035],[.108,1.141,.135,.034],[.186,1.02,.089,.033]],.03,.32);
  if(h.body){
    m.rings(linen,[[1.214,.172,.132],[1.271,.192,.148,.01],[1.317,.222,.175,.023],[1.37,.234,.182,.026],[1.416,.227,.162,.019],[1.469,.219,.138,.009]],(p,x,z)=>{p[2]+=Math.max(0,z)*.015*Math.sin(Math.abs(x)*4);return p},24);
  }
  m.oval(strip,.207,.957,.054,.072,.118,.085);m.oval(mud,.208,1,.106,.08,.063,.045);
  m.rings(worn,[[1.435,.195,.18,0,0,.45],[1.48,.309,.19],[1.55,.252,.166,0,0,1.47],[1.606,.161,.131,0,0,.75]],
    (p,X,Z,v)=>{p[1]-=.073*Z*(1-v)+.048*X;return p});
  for(let i of [-1,1]){
    const leg=new Sculpt(fine);
    leg.rings(mud,[[-.791,.077,.081],[-.569,.092,.081],[-.411,.096,.103],[-.35,.106,.112],[-.213,.114,.122],[-.021,.116,.127]]);
    leg.rings(0x50342b,[[-.916,.103,.18,.061],[-.847,.111,.169,.054],[-.773,.081,.099],[-.669,.088,.082],[-.535,.112,.103]]);
    leg.cuff(0x271f24,-.921,.114,.192,.049,.051);
    leg.cuff(mud,-.557,.121,.11,.053);
    leg.cuff(strip,-.763,.093,.109,.041);
    leg.oval(0x382e2b,0,-.418,.087,.072,.086,.021);
    for(let j=0;j<3;j++)leg.curve(linen,[[-.039,-.39-j*.021,.108],[-.019,-.398-j*.021,.113]],.003);
    const foot=node(body);hinge(foot,leg.finish(foot),-.434);foot.position.set(i*.132,.945,i*.043);foot.rotation.z=i*.082;foot.rotation.y=i*.139;legs.push(foot);
    const arm=new Sculpt(fine);
    arm.rings(skin,[[-.605,.053,.054,.083],[-.495,.063,.065,.056],[-.387,.079,.081,.018],[-.249,.083,.086]]);
    arm.rings(linen,[[-.321,.11,.11,0,0,.47],[-.303,.12,.119,0,0,1.1],[-.267,.101,.103],[-.213,.106,.099],[-.115,.115,.118],[.009,.124,.135],[.079,.093,.092],[.102,.021,.027]],(p,X,Z,v)=>{p[3]*=.86+.19*Math.sin(X*14+v*6);return p});
    for(let j=0;j<3;j++)arm.cuff(j%2?hide:mud,-.556+j*.035,.068+.004*j,.073+.004*j,.037,.074-j*.009);
    const hand=node(body,i*.261,1.432,0);hinge(hand,arm.finish(hand),-.311);arms.push(hand);
  }
  if(h.peasant){
    const hem=h.body?.32:.684;
    m.rings(worn,[[hem,.32,.217],[hem+.038,.32,.216,0,0,1.42],[.83,.26,.18],[.96,.21,.168]],(p,X,Z)=>{p[3]*=.87+.2*Math.sin(X*20);return p});
    m.patch(h.body?0xc0ad88:0x684639,13,9,(u,t)=>[(u-.5)*(.414-t*.1),hem+.04+t*(.92-hem),.233-.052*t-.059*(2*u-1)**2,.74+.16*Math.cos(17*u)],false);
    if(h.healer){
      // A red travel coat, a star embroidered on the apron and two flasks.
      const star=0x9d302a;
      m.cuff(star,1.048,.221,.172,.042);
      m.jewel(0,1.427,.194,.053,0x71ddc9);
      for(let j=0;j<8;j++){
        const a=tau*j/8,x=Math.cos(a),y=Math.sin(a);
        m.curve(star,[[0,.682,.237,.021],[.055*x,.682+.056*y,.236,.016],[.1*x,.682+.117*y,.231,.001]]);
      }
      m.curve(star,[[-.18,.387,.18],[0,.387,.242],[.18,.387,.18]],.019);
      for(const i of [-1,1]){
        const x=i*.221;
        m.oval(0x573127,x,.917,.125,.065,.114,.072);
        m.oval(i<0?0x31a091:0xbf761e,x,.937,.176,.052,.066,.044);
        m.cuff(gold,.997,.038,.035,.038,.179,x);
        m.oval(0xc89359,x,1.029,.18,.022,.035,.021);
      }
    }
    m.finish(torso);return node(torso);
  }
  m.finish(torso);
  const c=new Sculpt(true);
  c.patch(worn,29,14,(u,t)=>{
    const x=u*2-1;
    return [x*(.244+t*.03)-t*.044,-t*(.68-.119*x+.061*Math.cos(x*7)+.031*Math.sin(x*25)),-.045-t*.099+.05*Math.cos(x*9)*t+.081*x*x,.8+.26*Math.cos(x*9)-.28*t];
  },false);
  const cape=c.finish(torso);cape.position.set(0,1.505,-.135);return cape;
}
export function person(parent,h,kind){
  const race=kind||['human','elf','dwarf','orc'][h.race||0];
  const elf=race==='elf',orc=race==='orc',dwarf=race==='dwarf',dead=race==='dead',g=!!h.body,fine=!!h.armed;
  const root=node(parent),body=node(root),torso=node(body),legs=[],arms=[],shoulders=[];
  const dye=cloths[h.cloth],skin=orc?tint(0x779449,.64+h.skin*.145):dead?0x928f86:skins[h.skin],dark=tint(dye,.38);
  const plain=!fine&&!orc&&!dead;
  const metal=orc?0x693936:dwarf?0x75392b:elf?0x285e60:dead?0x494958:plain?dye:blue;
  body.scale.set(orc?1.25:dwarf?1.18:g?.87:1,dwarf?.665:orc?1.109:elf?1.049:1,orc?1.19:1);
  const colors=paint(skin,hairs[h.hair]??hairs[0],dye,race);
  const tailored=fine||(h.fighter&&!orc&&!dead);
  const fitted=h.armor||(h.fighter&&!h.raider);
  if(h.raider)body.scale.x*=.93;
  let cape;
  if(tailored){
    part(torso,fitted?['Waycoat','Harness','Brigandine']:['Waycoat','Harness'],colors);
    cape=node(torso);
    for(const side of [-1,1]){
      const arm=node(body,side*.224,1.429,0),leg=node(body,side*.114,.945,0);
      hinge(arm,part(arm,'Sleeve',colors,side>0),-.311);
      hinge(leg,part(leg,'Boots',colors,side>0),-.434);
      legs.push(leg);arms.push(arm);
    }
  }else if(h.peasant)cape=roadClothes(torso,body,h,dye,skin,legs,arms);
  else {
  const chest=new Sculpt(fine),slim=g?.84:1;
  chest.rings(skin,[[1.46,.158,.104],[1.588,.098,.097],[1.715,.086,.096,.018]]);
  chest.rings(deep,[[.809,.19,.144],[.988,.211,.144],[1.17,.179*slim,.129],[1.378,.295,.176],[1.534,.26,.127],[1.591,.13,.114]]);
  // Overlapping plackart, breastplate and a high padded collar.
  for(let j=0;j<4;j++){
    const y=1.043+j*.073,w=(.197+j*.012)*slim;
    chest.rings(j%2?metal:blue,[[y,w,.15,0,0,.41],[y+.021,w+.018,.161,0,0,1.52],[y+.083,w+.029,.168,0,0,.58]],
      (p,X,Z)=>{p[1]+=.056*Math.abs(X);return p});
  }
  chest.rings(metal,[[1.205,.196*slim,.153,0,0,.44],[1.283,.258*slim,.189,0,0,.71],[1.391,.303,.207,0,0,1.29],[1.486,.321,.18,0,0,1.12],[1.57,.14,.132,0,0,.47]]);
  chest.rings(dye,[[1.451,.23,.197,0,0,.49],[1.486,.297,.209],[1.541,.253,.181,0,0,1.35],[1.592,.197,.16,0,0,.61],[1.616,.186,.139,0,0,1.37]],
    (p,X,Z,v)=>{p[1]-=.035*Z+.028*X*(1-v);return p});
  chest.cuff(hide,1.033,.237,.17,.126);
  chest.cuff(gold,1.086,.231,.173,.018);
  chest.cuff(gold,.979,.241,.179,.018);
  chest.jewel(0,1.033,.193,plain?.06:.095,dwarf?0xff731a:teal);
  chest.jewel(0,1.414,.222,plain?.049:.108,orc?0xff6914:teal);
  for(const i of [-1,1]){
    if(!plain)for(let j=0;j<3;j++)chest.curve(j===0?glint:gold,[[i*.041,1.435-j*.046,.225,.011],[i*.145,1.461-j*.044,.187-j*.003,.019],[i*.258,1.532-j*.046,.113,.002]]);
    else chest.curve(hide,[[i*.212,1.495,.151,.02],[i*.113,1.361,.214,.031],[0,1.259,.182,.029],[-i*.133,1.116,.152,.025]],.03,.51);
    chest.curve(gold,[[0,1.244,.196],[i*.166,1.309,.157],[i*.265,1.401,.092]],.013);
    for(let j=0;j<4;j++)chest.oval(glint,i*(.097+j*.031),1.031,.163-j*.017,.011,.011,.012);
    chest.oval(strip,i*.227,.967,.075,.075,.107,.081);
    chest.oval(hide,i*.227,1.009,.111,.077,.055,.059);chest.oval(gold,i*.227,.99,.168,.013,.018,.01);
    for(let j=0;j<3;j++){
      let y=.774+j*.068;
      chest.curve(j%2?blue:metal,[[i*.084,y+.051,.134,.055],[i*.24,y+.029,.075,.077],[i*.259,y,-.041,.071],[i*.155,y,-.143,.038]],.05,.91);
    }
    const leg=new Sculpt(fine);
    leg.rings(deep,[[-.51,.068,.077,0],[-.413,.094,.102,0],[-.338,.112,.116,.008,0,.76],[-.162,.128,.137,.008,0,1.36],[-.03,.133,.123]]);
    leg.rings(hide,[[-.854,.089,.113],[-.711,.077,.084],[-.628,.094,.107,-.01],[-.488,.123,.117],[-.421,.078,.099]]);
    leg.rings(metal,[[-.79,.084,.093,0,0,.46],[-.691,.089,.11],[ -.533,.131,.136,0,0,1.23],[-.473,.121,.122,0,0,.67]]);
    leg.cuff(gold,-.506,.139,.139,.034);
    leg.cuff(gold,-.749,.103,.119,.03);
    leg.oval(blue,0,-.43,.098,.132,.13,.072);
    leg.jewel(0,-.423,.165,.099,steel);
    leg.curve(gold,[[0,-.507,.136,.021],[0,-.59,.138,.015],[0,-.736,.116,.004]]);
    leg.rings(hide,[[-.927,.126,.194,.058],[-.857,.128,.199,.058],[-.792,.108,.13,.017],[-.738,.089,.105]]);
    leg.cuff(deep,-.918,.128,.206,.051,.056);
    leg.oval(metal,0,-.873,.164,.13,.064,.123);
    leg.cuff(gold,-.894,.13,.117,.017,.167);
    leg.cuff(strip,-.791,.103,.134,.043,.039);
    for(let v of [-1,1])leg.curve(gold,[[v*.101,-.762,.071,.009],[v*.119,-.837,.156,.014],[v*.056,-.879,.263,.004]]);
    const foot=node(body);hinge(foot,leg.finish(foot),-.434);foot.position.set(i*.141,.945,i*.048);foot.rotation.z=i*.081;foot.rotation.y=i*.157;legs.push(foot);
    const arm=new Sculpt(fine);
    arm.rings(dead?skin:dark,[[-.381,.089,.089],[-.303,.092,.101],[-.212,.127,.122,0,0,1.27],[-.097,.113,.104],[.052,.114,.117]]);
    arm.rings(metal,[[-.57,.079,.081,.073,0,.51],[-.465,.106,.114,.041],[-.322,.14,.133,0,0,1.17],[-.295,.113,.114,0,0,.61]]);
    for(let j=0;j<3;j++)arm.cuff(j===1?strip:gold,-.542+j*.106,.095+.025*j,.102+.017*j,.042,.063-.03*j);
    if(!plain)arm.jewel(0,-.371,.14,.081);
    const hand=node(body,i*.333,1.447,0);hinge(hand,arm.finish(hand),-.311);arms.push(hand);
    const plate=new Sculpt(fine);
    for(let j=plain?2:0;j<3;j++){
      let y=-.131+j*.078,w=.176+j*.026,d=.184+j*.025;
      plate.rings(j===2?metal:deep,[[y,w*.86,d*.87,0,0,.48],[y+.029,w,d,0,0,.84],[y+.089,w*.94,d*.97,0,0,1.32],[y+.147,w*.67,d*.741],[y+.188,0,0]],
        (p,X,Z)=>{p[1]-=.044*Math.abs(Z)-i*X*.012;return p});
      plate.rings(gold,[[y+.014,w*.951,d*.943,0,0,.44],[y+.031,w*1.016,d*1.013],[y+.049,w*1.012,d*1.029,0,0,1.89],[y+.06,w*.97,d*.971]],
        (p,X,Z)=>{p[1]-=.044*Math.abs(Z)-i*X*.012;return p});
    }
    if(!plain)for(const dir of [-1,1]){
      plate.jewel(0,.039,dir*.241,.103,orc?0xff6818:teal);
      for(let j=0;j<3;j++)plate.curve(j%2?gold:glint,[[i*.052,.018+j*.032,dir*.231,.016],[i*.133,.047+j*.032,dir*.194,.018],[i*.207,.151+j*.022,dir*.125,.004]]);
      for(let j=0;j<6;j++){
        let a=j*.43-.73;
        plate.oval(glint,Math.sin(a)*.207,-.093,dir*Math.cos(a)*.21,.009,.009,.011);
      }
    }
    if(!plain)for(let j=-1;j<=1;j++){
      const t=Math.abs(j);
      plate.curve(gold,[[i*.028,.128,j*.126,.047],[i*.125,.169-t*.021,j*.146,.043],[i*.225,.244-t*.046,j*.179,.001]]);
      plate.curve(metal,[[i*.029,.139,j*.119,.038],[i*.121,.186-t*.023,j*.14,.028],[i*.194,.23-t*.044,j*.177,.001]]);
    }
    const shoulder=plate.finish(torso);shoulder.position.set(i*.351,1.438,0);shoulder.rotation.z=-i*.15;
    shoulder.scale.setScalar(fine||orc?1:elf?.77:dead?.56:.68);shoulders.push(shoulder);
  }
  chest.patch(dye,13,9,(u,t)=>[(u-.5)*(.21+.106*t),.55+t*.454+Math.abs(u-.5)*.136,.235-t*.056+.015*Math.cos(u*13),.55+.45*t,u<.12||u>.88||t<.13?gold:dye],false);
  if(plain&&(elf||g||dwarf)) {
    const bottom=elf?.18:dwarf?.54:.34;
    chest.rings(elf?dye:dwarf?strip:dark,[[bottom,.35,.254,0,0,.61],[bottom+.061,.344,.25],[.726,.305,.217],[.973,.247,.172,0,0,.68]],
      (p,X,Z,v)=>{p[3]*=.87+.21*Math.sin(X*21);return p});
    chest.cuff(gold,bottom,.358,.258,.045);
  }
  chest.finish(torso);
  cape=makeCape(torso,dye,fine);
  }
  const hands=handsFor(arms,h.armor||h.fighter||dead?paint(skin,0,dye,race,true):colors);
  const kit=fine||orc||dead||h.fighter?gear(torso,h,colors,hands,race):{};
  const head=orc||dead?makeHead(torso,h,race,fine):portrait(torso,h,race,colors);
  if(h.raider){
    const mask=new Sculpt(false);
    mask.rings(0x482623,[[-.144,.079,.095,.029],[-.103,.091,.109,.029],[-.056,.099,.113,.024],[-.031,.094,.109,.021]],(p,x,z)=>{p[1]+=.019*x+.008*Math.cos(21*x);return p});
    mask.cuff(0x53221e,.07,.111,.135,.043,-.021);
    mask.finish(head);
  }
  if(h.healer){
    const c=new Sculpt(true);
    c.rings(0xe4d7b6,[[.045,.171,.171,-.02],[.092,.193,.196,-.016],[.161,.182,.194,-.041],[.238,.146,.15,-.065],[.283,.017,.031,-.112]],
      (p,X,Z,v)=>{p[1]+=.024*(1-v)*Z;return p});
    c.cuff(0xb33429,.132,.193,.212,.042,-.031);
    c.jewel(0,.134,.171,.027,0xffcb62);
    for(const i of [-1,1])c.curve(0xe8cda9,[[i*.162,.123,-.058,.064],[i*.168,-.068,-.087,.053],[i*.14,-.207,-.093,.025]],.05);
    c.finish(head);
  }else if(h.peasant&&h.hat){
    const cap=new Sculpt(false);
    if(h.body)cap.rings(tint(dye,.45),[[.08,.168,.161,-.016],[.14,.176,.17,-.014],[.21,.118,.12,-.042],[.243,.005,.01,-.05]]);
    else cap.rings(0xb99859,[[.071,.291,.276],[.087,.299,.278],[.108,.163,.16],[.197,.145,.143],[.225,.001,.001]]);
    cap.finish(head);
  }
  if(dead&&h.riverLost){
    const strands=new Sculpt(false);
    strands.oval(0x1d3435,0,.098,-.047,.149,.111,.145);
    for(let i=0;i<13;i++){
      const a=.91+i*.365,x=Math.sin(a),z=Math.cos(a),end=-.146-.035*(i%4);
      strands.curve(i%3?0x254648:0x687952,[[x*.04,.173,z*.069-.02,.029],[x*.117,.109,z*.132-.024,.04],
        [x*.143,.016,z*.149-.031,.025],[x*.155,end*.65,z*.167,.021],[x*.173,end,z*.187+.021,.002]],.028,.45);
    }
    strands.finish(head);
    body.scale.x*=.88;
    for(const plate of shoulders)plate.visible=false;
  }else if(dead&&h.scout){
    const cowl=new Sculpt(false);
    cowl.rings(0x474846,[[.053,.168,.143,-.016],[.076,.177,.156,-.006],[.129,.161,.147,-.008],[.204,.091,.107,-.045],[.235,.002,.003,-.057]]);
    cowl.cuff(0x302d28,.069,.174,.159,.04,-.015);
    cowl.finish(head);
    body.scale.x*=.84;
    for(const plate of shoulders)plate.scale.setScalar(.43);
  }
  if(dead){
    body.traverse(m=>{
      if(!m.isMesh||m===head)return;
      const c=m.geometry.getAttribute('color'),p=m.geometry.getAttribute('position');
      for(let i=0;i<c.count;i++){
        const edge=c.getX(i)>c.getZ(i)*1.5,stain=.5+.24*Math.cos(p.getY(i)*37+p.getX(i)*8);
        const y=(c.getX(i)*.27+c.getY(i)*.54+c.getZ(i)*.19)*stain;
        c.setXYZ(i,y*(edge?1.13:.77),y*(edge?.76:.94),y*(edge?.52:.99));
      }
    });
  }
  const rig={root,head,arms,legs,body,torso,hands,cape,...kit};
  rig.animate=animation({...rig,dead,player:fine,tailored});
  return rig;
}
