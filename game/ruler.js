// A world-space ruler for the same, clothed rigs used by the game. The
// fixed scale and parallel projection make different statures comparable.
import {T} from './art.js';

export function poseForMeasure(rig){
  const {body,torso,head,arms,legs,hands}=rig;
  for(const p of [rig.weapon,rig.sheathed,rig.bow,rig.backBow,rig.quiver,rig.arrow])if(p)p.visible=false;
  torso.rotation.set(0,0,0);torso.position.set(0,0,0);
  if(rig.waist)rig.waist.rotation.set(0,0,0);
  head.rotation.set(0,0,0);
  body.rotation.set(0,0,0);body.position.set(0,.007*body.scale.y,0);
  for(let i=0;i<2;i++){
    const s=i?1:-1;
    arms[i].rotation.set(.026,0,s*.14);arms[i].joint.rotation.set(-.087,0,0);
    legs[i].rotation.set(0,s*.088,s*.041);legs[i].joint.rotation.set(0,0,0);
    legs[i].ankle?.quaternion.identity();
    hands[i].hand.rotation.set(0,s*.114,0);
    hands[i].setGrip(false);
  }
  rig.blink?.(.36,0);
}
export function measures(scene){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,26);
  const surface=document.createElement('canvas');
  surface.width=1536;surface.height=2048;
  const g=surface.getContext('2d');
  const texture=new T.CanvasTexture(surface);texture.colorSpace=T.SRGBColorSpace;
  const field=new T.Mesh(new T.PlaneGeometry(1.71,2.28),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,toneMapped:false,map:texture
  }));
  scene.add(field);field.visible=false;
  field.position.z=-2;
  field.renderOrder=-5;
  let previous=null;
  function make(rig){
    const base=rig.body.scale.y;
    const px=surface.height/2.28,X=x=>768+x*px,Y=y=>surface.height-(y+.12)*px;
    const P=(x,y)=>[X(x),Y(y)];
    const faded='rgba(167,189,193,.47)',muted='#a3babf',bright='#f1d49a';
    function line(x1,x2,v,tint,l=1,dash=[]){
      g.beginPath();g.strokeStyle=tint;g.lineWidth=l;g.setLineDash(dash);g.moveTo(...P(x1,v));g.lineTo(...P(x2,v));g.stroke();
    }
    function label(value,x,y,color,font=32,align='right'){
      g.textBaseline='middle';g.fillStyle=color;g.textAlign=align;
      g.font='500 '+font+'px "Segoe UI", sans-serif';g.fillText(value,...P(x,y));
    }
    g.clearRect(0,0,surface.width,surface.height);
    for(let i=0;i<=100;i++){
      const y=i*.02,long=i%5===0,major=i%10===0;
      line(long?-.615:-.591,-.567,y,major?muted:faded,major?3:2);
      if(long)line(-.56,.551,y,major?'rgba(181,215,219,.21)':'rgba(181,215,219,.113)',major?2:1,major?[]:[7,10]);
      if(major)label(10*i/5,-.63,y,muted,34);
    }
    label('СМ',-.625,2.058,muted,27);
    line(-.562,.55,0,muted,2);
    const head=rig.head,geom=head.geometry;
    if(!geom.boundingBox)geom.computeBoundingBox();
    const crown=head.position.y+geom.boundingBox.max.y*head.scale.y;
    const places=[['Рост',crown],['Глаза',head.position.y],['Плечо',rig.arms[0].position.y],
      ['Локоть',rig.arms[0].position.y-.308],['Таз',rig.legs[0].position.y],
      ['Колено',rig.legs[0].position.y-.433]];
    for(const [caption,v] of places){
      const h=(v+.007)*base,accent=caption==='Рост',color=accent?bright:'#c7d2ce';
      line(-.53,.572,h,accent?'#e4be7d95':'#d7c6a674',2,[9,8]);
      line(.47,.601,h,color,3);
      label(caption,.624,h+.019,color,29,'left');
      label(Math.round(100*h)+' см',.624,h-.019,color,32,'left');
    }
    texture.needsUpdate=true;
  }
  return (rig,active,aspect,zoom,pan,offset)=>{
    field.visible=active;
    if(!active)return;
    if(previous!==rig){previous=rig;make(rig)}
    const y=-.99*rig.body.scale.y+1.02;
    field.position.y=y;
    const h=Math.max(2.205,1.633/aspect)/zoom;
    Object.assign(camera,{top:h/2,bottom:-h/2,left:-aspect*h/2,right:aspect*h/2});
    camera.position.set(pan,y+offset,4);camera.updateProjectionMatrix();
    return camera;
  };
}
