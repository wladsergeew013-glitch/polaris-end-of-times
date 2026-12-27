// Combat state independent of the renderer. The same film is visible on the
// blade in both cameras and survives a manual save, until washed or dried.
export function markBlade(s,enemy){
  const key=s.flags.sword?'ward':'wayfarer';
  const w=s.patina??={};
  const old=w[key],wet=old&&s.seconds-old.at<95;
  const contact=s.lastSide==='front'?1:s.lastSide==='right'?-1:0;
  w[key]={at:s.seconds,amount:Math.min(1,(wet?old.amount*.81:0)+(contact===1?.59:.51)),
    edge:contact,seed:((old?.seed||0)+.73+Math.abs(enemy.x*.113+enemy.z*.043))%23};
}
export function washSteel(s,dt){
  if(!s.patina)return;
  for(const key of ['ward','wayfarer']){
    const film=s.patina[key];if(!film)continue;
    if(s.swim)film.amount-=dt*.47;
    if(film.amount<=0||s.seconds-film.at>=320)delete s.patina[key];
  }
}
export function readSteel(s,enabled=true){
  return enabled?s.patina?.[s.flags.sword?'ward':'wayfarer']:null;
}
export function applySteel(mesh,s,enabled=true){
  const uniform=mesh?.userData.stains;
  if(!uniform)return;
  const film=readSteel(s,enabled);
  if(!film){uniform.set(0,0,0,0);return}
  const age=Math.max(0,s.seconds-film.at);
  uniform.set(film.amount*Math.min(1,Math.max(0,(320-age)/96)),Math.max(0,1-age/49),film.edge,film.seed);
}
export const stainShader=`
  if(steel>.5&&p.y>.146&&deposits.x>.0){
    // Grain in blade space keeps the trace still during a strike or a
    // change of camera. An impaling hit reaches across both bevels.
    float sat=deposits.x,warmth=deposits.y,edge=deposits.z,stamp=deposits.w;
    float centre=.5+.5*sign(p.x);
    vec2 iron=vec2(p.z*16.,p.y*2.9)+vec2(stamp+centre,stamp*2.41);
    float smear=grain(iron*vec2(4.,1.68));
    float speck=grain(iron*vec2(32.,43.));
    float marks=grain(iron*vec2(17.,8.));
    float zone=grain(iron*vec2(8.,3.));
    float across=step(.5,edge);
    float start=mix(.529,.417,sat)+.132*across;
    float longMark=.23*smear+.245*zone+.163*marks+.082*speck;
    float band=p.y-start+longMark-.345;
    float lip=(across>.5?abs(p.z):p.z*(edge<-.5?-1.:1.))*13.;
    float paint=band+.493*lip+.393*smear-.332+.17*sat+.099*speck;
    paint-=.175*smoothstep(.72,.93,grain(iron*vec2(23.,5.73)));
    float liquid=smoothstep(-.046,.043,paint);
    float dust=smoothstep(.753,.839,grain(iron*vec2(24.,38.)))*smoothstep(-.27,.065,band+.47*lip);
    float trail=smoothstep(.174,.43,p.y)*smoothstep(.781,.869,marks*.61+smear*.36+speck*.22);
    stain=max(liquid,max(dust,trail))*(.62+sat*.514)*smoothstep(.001,.117,sat);
    stain=clamp(stain,0.,.988)*smoothstep(.18,.31,p.y);
    vec3 blood=mix(vec3(.054,.008,.003),vec3(.39,.004,.008),warmth);
    blood*=.29+.74*speck+.28*marks+.22*(1.-liquid);
    diffuseColor.rgb=mix(diffuseColor.rgb,blood,stain);
    relief+=.00029*stain;
    wet+=stain*(.22+.53*warmth);
  }
`;
