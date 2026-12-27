// Read ONLY skeleton tracks from standard CC0 glTF distributions.
// Run node assets/motion-source.mjs <folder with the source files>. No npm.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join,dirname,basename,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from '../game/vendor/three.module.min.js';

const root=dirname(fileURLToPath(import.meta.url));
export function readActionSource(file){
  const b=readFileSync(file);
  const glb=b.readUInt32LE(0)===0x46546c67;
  const offset=glb?20+b.readUInt32LE(12):0;
  const meta=JSON.parse(glb?b.subarray(20,offset):b);
  const binary=glb?b.subarray(offset+8):readFileSync(join(dirname(file),basename(meta.buffers[0].uri)));
  function unpack(index){
    const a=meta.accessors[index],v=meta.bufferViews[a.bufferView];
    if(a.componentType!==5126||v.byteStride||v.buffer)throw Error('Expect packed float32');
    const start=binary.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);
    return new Float32Array(binary.buffer,start,a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]));
  }
  return {nodes:meta.nodes.map(({name,rotation,translation,scale,children})=>({name,rotation,translation,scale,children})),
    clips:meta.animations.map(({name,channels,samplers})=>({name,tracks:channels.map(({target,sampler})=>{
      const s=samplers[sampler];
      if(!['LINEAR','STEP'].includes(s.interpolation||'LINEAR'))throw Error('Unexpected interpolation');
      return {id:target.node,property:target.path,step:s.interpolation==='STEP',times:Array.from(unpack(s.input)),data:Array.from(unpack(s.output))};
    })}))};
}

export function clipReader(src,clip){
  const entry=src.clips.find(a=>a.name===clip);
  if(!entry)throw Error('Missing clip '+clip);
  const root=new T.Object3D();
  const objects=src.nodes.map(n=>{
    const o=new T.Object3D();
    o.name=n.name;
    if(n.translation)o.position.fromArray(n.translation);
    if(n.rotation)o.quaternion.fromArray(n.rotation);
    if(n.scale)o.scale.fromArray(n.scale);
    return o;
  });
  src.nodes.forEach((n,i)=>n.children?.forEach(j=>objects[i].add(objects[j])));
  objects.forEach(n=>{if(!n.parent)root.add(n)});
  const named=Object.fromEntries(objects.map(o=>[o.name,o]));
  const duration=Math.max(...entry.tracks.map(a=>a.times.at(-1)));
  const channels=entry.tracks.map(({id,property,times,data,step})=>{
    const slot=objects[id][({rotation:'quaternion',translation:'position',scale:'scale'})[property]];
    const stride=data.length/times.length,other=slot.clone();
    return t=>{
      let j=0;
      while(j+1<times.length&&t>=times[j+1])j++;
      slot.fromArray(data,j*stride);
      if(step||j+1===times.length||t<times[j])return;
      const x=(t-times[j])/(times[j+1]-times[j]);
      other.fromArray(data,(j+1)*stride);
      if(stride===4)slot.slerp(other,x);else slot.lerp(other,x);
    };
  });
  return {duration,at(fraction){
    channels.forEach(f=>f(duration*fraction));root.updateMatrixWorld(true);
    return named;
  }};
}

export const archive=join(root,'rigs','actions.json.gz');
export function sourceTracks(){return JSON.parse(gunzipSync(readFileSync(archive)))}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const dir=process.argv[2];
  const selection={
    'Rig_Medium_CombatMelee.glb':/Melee_1H_Attack_(Stab|Slice_Horizontal|Slice_Diagonal|Chop)$|Melee_Block$/,
    'Rig_Medium_CombatRanged.glb':/^Ranged_Bow_(Draw|Idle|Aiming_Idle|Release)$|^Ranged_Magic_(Raise|Shoot)$/,
    'Rig_Medium_Tools.glb':/^(Sawing|Pickaxing|Working_A|Hammering|Chopping|Fishing_Cast)$/,
    'Rig_Medium_MovementAdvanced.glb':/^(Running_HoldingBow|Running_Strafe_Left|Running_Strafe_Right|Walking_Backwards|Dodge_(Left|Right|Backward|Forward))$/,
    'Rig_Medium_General.glb':/^(Hit_A|Hit_B|Death_A|Death_B|PickUp|Use_Item|Throw)$/,
    'Rig_Medium_Special.glb':/^Skeletons_(Walking|Awaken_Floor|Death|Spawn_Ground)$/,
    'UAL2_Standard.glb':/^(Sword_Regular_[AB]|Sword_Block|Sword_Regular_[AB]_Rec|Zombie_Walk_Fwd_Loop|Zombie_Idle_Loop|Zombie_Scratch|Idle_FoldArms_Loop|Idle_No_Loop|Yes|Farm_Harvest|TreeChopping_Loop|Walk_Carry_Loop|Idle_Rail_Call|OverhandThrow)$/,
    'AnimationLibrary_Godot_Standard.gltf':/^(Walk_Loop|Jog_Fwd_Loop|Sprint_Loop|Sword_Attack|Sword_Idle|Roll|Idle_Talking_Loop|Idle_Loop|Jump_Start|Jump_Land|Jump_Loop|Swim_Fwd_Loop|Swim_Idle_Loop|PickUp_Table|Hit_Chest|Death01|Sitting_Enter|Sitting_Exit|Sitting_Idle_Loop|Sitting_Talking_Loop|Punch_Jab|Fixing_Kneeling|Spell_Simple_Shoot)$/
  };
  const registry={};
  for(const [name,keep] of Object.entries(selection)){
    const data=readActionSource(join(dir,name));
    data.clips=data.clips.filter(c=>keep.test(c.name));
    registry[name.split('.')[0]]=data;
    console.log(name,data.clips.length);
  }
  writeFileSync(archive,gzipSync(JSON.stringify(registry),{level:9}));
}
