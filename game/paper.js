import {road,buildings,bridges,riverZ,sites,regions,object,region,target,people} from './world.js';
const bases=[];
export function markerAt(canvas,x,y){
  const rect=canvas.getBoundingClientRect();
  const dx=(x-rect.left)*canvas.width/rect.width,dy=(y-rect.top)*canvas.height/rect.height;
  return canvas.stones?.find(p=>Math.hypot(dx-p.x,dy-p.y)<Math.max(24,12*canvas.width/rect.width))||canvas.residents?.find(p=>Math.hypot(dx-p.x,dy-p.y)<16);
}
export function paper(canvas,s,id,world){
  const c=canvas.getContext('2d'),W=canvas.width=1410,H=canvas.height=1220;
  const scale=world?2.88:13;
  const pt=(x,z)=>[W/2+x*scale,H/2+(z+(world?36:4))*scale];
  let seed=217;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function stroke(col,w,points){
    c.beginPath();for(const p of points)c.lineTo(...p);
    c.lineJoin=c.lineCap='round';c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  function dot(x,y,r,fill,border='#593b2b'){
    c.fillStyle=fill;c.strokeStyle=border;c.lineWidth=2.8;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();
  }
  function caption(t,x,y,size=26){
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Georgia';
    c.lineWidth=6;c.strokeStyle='#eddbb2';c.strokeText(t,x,y);c.fillStyle='#37241d';c.fillText(t,x,y);
  }
  if(!bases[+world]){
    const g=c.createRadialGradient(690,500,110,695,560,913);
    g.addColorStop(0,'#f3e3b9');g.addColorStop(.79,'#dcc58c');g.addColorStop(1,'#a27850');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    for(let i=0;i<52000;i++){c.fillStyle='rgba(78,39,12,'+rnd()*.124+')';c.fillRect(rnd()*W,rnd()*H,rnd()*5+1,1.3)}
    for(let i=0;i<560;i++){
      const x=rnd()*W,y=rnd()*H,z=(y-H/2)/scale-(world?36:4),u=(x-W/2)/scale;
      if(Math.abs(z-riverZ(u))<8||Math.hypot(u,z)<(world?28:32))continue;
      if(z< -132||u< -104&&z>13){
        const h=14+rnd()*24;
        stroke('#a47d4c',2.4,[[x-h,y+h],[x,y],[x+h,y+h]]);
        for(let j=2;j<h;j+=5)stroke('#98784c',1.7,[[x+j,y+j],[x+j*.7,y+j+8]]);
      }else if(Math.sin(x*.019)+Math.sin(y*.022+u*.026)>-.5){
        for(let j=0;j<4;j++){
          const a=x+rnd()*46,b=y+rnd()*28;
          stroke('#65774a',2,[[a-8,b+14],[a,b],[a+8,b+14],[a-8,b+14]]);
          stroke('#65774a',2,[[a,b+4],[a,b+19]]);
        }
      }
    }
    const river=Array.from({length:521},(_,i)=>pt(i-260,riverZ(i-260)));
    stroke('#526f69',scale*6.8+6,river);stroke('#8ab4b1',scale*6.8,river);
    for(const route of road){
      const pts=route.map(p=>pt(...p));stroke('#e6c691',world?8:19,pts);
      c.setLineDash([6,7]);stroke('#925e37',world?2.8:4,pts);c.setLineDash([]);
    }
    for(const x of bridges)stroke('#744b30',world?10:29,[pt(x,-16),pt(x,-6)]);
    if(!world){
      for(const [x,z,w,d,a] of buildings){
        const uv=pt(x,z);c.save();c.translate(...uv);c.rotate(-a);c.fillStyle='#ab704a';c.strokeStyle='#5c402d';c.lineWidth=3;
        c.fillRect(-w*6.5,-d*6.5,w*13,d*13);c.strokeRect(-w*6.5,-d*6.5,w*13,d*13);
        stroke('#73472c',3,[[-w*6,0],[w*6,0]]);c.restore();
      }
      for(const [name,x,z] of [['Звонница',0,-43],['Переправа',31,-13],['Две щуки',-7,4],['Мельница',-23,24],['Кузница',18,12],['Тракт',2,33],['Двор',-6,14]])caption(name,...pt(x,z));
    }else{
      for(const k of sites){
        const p=object(k),[x,y]=pt(p.x,p.z);
        const below=['home','south','mirror','forge'].includes(k);
        caption(region(p),x+(k==='home'?87:0),y+(below?35:-32),k==='home'?31:25);
      }
    }
    for(const d of [14,22]){c.strokeStyle='#5c402d';c.strokeRect(d,d,W-2*d,H-2*d)}
    caption(world?'Долина Отзвука':'Тихая Заводь',236,70,42);caption('С',W-78,55,28);
    stroke('#40291b',5,[[W-96,112],[W-78,78],[W-60,112],[W-78,102],[W-96,112]]);
    const copy=document.createElement('canvas');copy.width=W;copy.height=H;copy.getContext('2d').drawImage(canvas,0,0);bases[+world]=copy;
  }else c.drawImage(bases[+world],0,0);
  canvas.stones=sites.map(k=>{
    const p=object(k),[x,y]=pt(p.x,p.z),open=k==='home'||s.flags['visit'+k];
    return {k,x,y,open,title:region(p)};
  });
  canvas.residents=[];
  for(const [k,n] of Object.entries(s.contacts)){
    const [x,y]=pt(n.x,n.z);canvas.residents.push({x,y,id:k,title:people[k].name});dot(x,y,world?6:9,n.value<0?'#b74934':'#238882');
    if(!world&&id!=='seen:'+k)caption(people[k].name,x,y-18,19);
  }
  const dest=target(s,id),[x,y]=pt(dest.x,dest.z);
  dot(x,y,world?21:24,'#edc34530','#b32b1b');
  if(id.startsWith('seen:'))caption(people[id.slice(5)].name,x,y-52,28);
  c.save();c.translate(...pt(s.x,s.z));c.rotate(s.yaw);
  c.beginPath();for(let [x,z] of [[0,-24],[-15,18],[0,9],[15,18]])c.lineTo(x,z);c.closePath();c.fillStyle='#fcfcf6';c.fill();c.strokeStyle='#182e39';c.lineWidth=4;c.stroke();c.restore();
  for(const {x,y,open} of canvas.stones){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=open?'#166567':'#9b7955';c.strokeStyle='#ffedb9';c.lineWidth=4;
    c.fillRect(-14,-14,28,28);c.strokeRect(-14,-14,28,28);
    if(open){c.fillStyle='#beffff';c.fillRect(-6,-6,12,12)}
    c.restore();
  }
  caption('▲ Вы      ◯ Цель      ● Знакомые      ◆ Путевые камни',W/2,H-51,24);
}
