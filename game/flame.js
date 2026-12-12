import {T} from './art.js';

// A layer of five flickering tongues with a bright core. Size is in world
// metres so a distant lamp and a foreground hearth keep their proportions.
export function flame(parent,x,y,z,width,height,blue=false){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},cold:{value:Number(blue)},power:{value:1}},vertexShader:`
    varying vec2 v;uniform float power;
    void main(){
      v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
      p.x+=position.x;p.y+=position.y*power;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`varying vec2 v;uniform float time,cold;
    void main(){
      float y=v.y,t=time*4.,x=(v.x-.5)*2.;
      float shape=0.;
      for(int i=0;i<5;i++){
        float k=float(i),a=x-(k-2.)*.206*(1.-y)+.091*sin(t+k*4.-y*10.)*y+.089*sin(t*1.67-y*13.+k)*y;
        float len=.75-.136*abs(k-2.)+.105*sin(k*3.+t)+.083*cos(t*2.4-k);
        float b=y/len;
        shape=max(shape,(1.-b)*.94-abs(a)*(2.46+1.4*b));
      }
      float core=smoothstep(.22,.62,shape);
      vec3 col=mix(vec3(1.,.092,.006),vec3(1.,.76,.097),smoothstep(.0,.48,shape));
      col=mix(col,vec3(1.,.96,.68),core);
      col=mix(col,col.bgr*vec3(.8,1.31,1.),cold);
      float halo=.35*exp(-3.3*length(vec2(x,y*1.65)));
      gl_FragColor=vec4(col,max(halo,smoothstep(.0,.17,shape))*smoothstep(.0,.078,y));}`});
  const g=new T.PlaneGeometry(width,height);g.translate(0,height*.5,0);
  const plume=new T.Mesh(g,mat);plume.position.set(x,y,z);parent.add(plume);
  return (time,power=1,cold=blue)=>{
    mat.uniforms.time.value=time;mat.uniforms.power.value=power;mat.uniforms.cold.value=Number(cold);
  };
}
