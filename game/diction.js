// The seam in the two Blender forms is not at exactly the same height.
// Use the original expression coordinates for weights. Fit the resulting
// motion to the actual cheek and jaw of the individual face.
const ease=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function transfer(head,fine){
  const {position:p,neutral:rest,grain,normal}=head.geometry.attributes;
  const rows=[];
  for(let i=0;i<rest.count;i++){
    if(grain.getX(i)!==3)continue;
    const dx=rest.getX(i),x=Math.abs(dx),y=rest.getY(i),z=rest.getZ(i);
    if(y>-.033||y<-.158||z<-.005)continue;
    const face=ease(.009,.077,z);
    const seam=fine?-.06738-.00293*(x/.026)**2:-.07146+.00054*bell(x,.014,.006)-.00246*(x/.026)**3;
    const depth=seam-y;
    const center=1-ease(.005,.031,x);
    const jaw=.82*ease(.001,.028,depth)*ease(-.155,-.11,y);
    const lip=bell(depth,.0006,.0091)*face;
    const border=ease(-.0014,.0014,depth+.00096*normal.getY(i));
    const local=lip*center;
    const chin=jaw*ease(-.022,.086,z)*(1-.13*ease(.028,.062,x));
    const draw=Math.max(local*border,chin);
    const lift=.168*local*(1-border);
    const purse=lip*(1-ease(.02,.041,x));
    const corner=bell(x,.026,.008)*bell(depth,-.001,.009)*face;
    const cheek=face*bell(x,.044,.014)*bell(y,-.045,.019);
    if(draw+lift+purse+corner+cheek<.002)continue;
    rows.push([i,p.getX(i),p.getY(i),p.getZ(i),
      .0114*(lift-draw),-.0038*chin+.00033*draw,
      purse,corner,cheek,Math.sign(dx)]);
  }
  return rows;
}
export function articulation(head,fine,kind){
  const p=head.geometry.attributes.position;
  let rows,last=0,rounded=0,smile=0;
  let jaw;
  // Allocate the per-vertex pose only when this resident actually speaks.
  return (open=0,round=0,wide=0)=>{
    if(!open&&!last&&!rounded&&!smile)return;
    if(last===open&&round===rounded&&wide===smile)return;
    rows??=transfer(head,fine);
    last=open;rounded=round;smile=wide;
    const amount=(kind==='orc'?.922:1)*open;
    for(const [i,x,y,z,drop,back,purse,corner,cheek,sign] of rows){
      const X=x*(1-.171*purse*round)+sign*corner*(.0028*wide-.0024*round);
      const Y=y+amount*drop+corner*(.0023*wide-.0028*amount)+cheek*.0016*wide;
      const Z=z+back*amount+purse*.0042*round+.00121*wide*cheek;
      p.setXYZ(i,X,Y,Z);
    }
    p.needsUpdate=true;
    jaw??=head.children.filter(c=>/Braids|Salt beard|Beard clasps|Tusks/.test(c.name));
    for(const item of jaw){
      item.position.y=-.0052*amount;item.rotation.x=.021*amount;
    }
  };
}

// A quiet sample sentence in the workshop also works with sound disabled.
export function previewSpeech(t){
  const beat=Math.abs(Math.sin(t*12.23+.46*Math.sin(t*6.65)));
  const phrase=ease(.09,.23,t)*(1-ease(2.16,2.52,t))*(1-bell(t,1.08,.136));
  const mouth=phrase*beat;
  return [mouth*.772,Math.max(0,Math.cos(6.31*t))*mouth,Math.max(0,Math.sin(7.46*t))*mouth];
}
