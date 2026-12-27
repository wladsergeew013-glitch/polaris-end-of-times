"""Pack DigitalN8m4r3's CC0 Godot XR hands for the offline actor rig.
Use Blender 5.3 in background, --factory-startup --disable-autoexec -P assets/hands.py
The matching colour, normal and ORM are in game/paint/gloveless*.png.
No animation curves or joints are guessed from rendered pictures.
"""
import base64, json, math, sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Quaternion, Vector

root=Path(__file__).resolve().parent
src=root/'rigs'/'xr'
bpy.ops.wm.open_mainfile(filepath=str(src/'hand_r.blend'),load_ui=False,use_scripts=False)
arm=bpy.data.objects['Armature']
shape=bpy.data.objects['mesh_Hand_Nails_R']
assert shape.modifiers[0].object==arm
with bpy.data.libraries.load(str(src/'animations_hand_r.blend'),link=False) as (source,read):
    read.actions=source.actions

joints=list(arm.data.bones)
assert len(joints)==26
index={b.name:i for i,b in enumerate(joints)}
def local(b):
    return b.parent.matrix_local.inverted() @ b.matrix_local if b.parent else b.matrix_local
def rnd(row):
    return [round(x,7) for x in row]
bones=[dict(id=b.name[:-2],parent=index[b.parent.name] if b.parent else -1,
        offset=rnd(local(b).translation),q=rnd(local(b).to_quaternion())) for b in joints]
assert all(b['parent']<i for i,b in enumerate(bones))

def build(subdivide):
    arm.data.pose_position='REST'
    if subdivide:
        mod=shape.modifiers.new('Preserve nail beds','SUBSURF')
        mod.levels=1
        mod.uv_smooth='PRESERVE_BOUNDARIES'
        with bpy.context.temp_override(object=shape):
            bpy.ops.object.modifier_move_up(modifier=mod.name)
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    mesh=shape.evaluated_get(deps).data
    mesh.calc_loop_triangles()
    xyz,normal,uv,ids,weights,faces=[],[],[],[],[],[]
    bone_id=[index.get(g.name,-1) for g in shape.vertex_groups]
    table={}
    for tri in mesh.loop_triangles:
        for i in tri.loops:
            source=mesh.loops[i].vertex_index
            p=mesh.vertices[source]
            u=tuple(mesh.uv_layers.active.data[i].uv)
            key=(source,*u)
            if key not in table:
                table[key]=len(xyz)
                xyz.append(list(p.co))
                normal.append(list(p.normal))
                uv.append(u)
                skin=sorted(((g.weight,bone_id[g.group]) for g in p.groups if bone_id[g.group]>=0),reverse=True)[:4]
                assert skin and sum(x[0] for x in skin)>.5
                skin+=[(0,0)]*(4-len(skin))
                ids.append([j for w,j in skin])
                tot=sum(w for w,_ in skin)
                w=[round(w*255/tot) for w,j in skin]
                w[0]+=255-sum(w)
                weights.append(w)
            faces.append(table[key])
    assert len(xyz)<65536
    packed=bytearray()
    for data,scale,fmt in [(xyz,100000,'<i2'),(normal,127,'i1'),(uv,65535,'<u2'),
                            (ids,1,'u1'),(weights,1,'u1'),(faces,1,'<u2')]:
        v=np.rint(np.array(data)*scale)
        assert v.min()>=np.iinfo(fmt).min and v.max()<=np.iinfo(fmt).max,(fmt,v.min(),v.max())
        packed.extend(v.astype(fmt).tobytes())
    if subdivide:shape.modifiers.remove(mod)
    print('XR',subdivide,len(xyz),'verts',len(faces)//3,'tris')
    return dict(n=len(xyz),bytes=base64.b64encode(packed).decode())
geo=[build(detail) for detail in (False,True)]

arm.data.pose_position='POSE'
arm.animation_data_create()
poses={}
states={}
for action in read.actions:
    arm.animation_data.action=action
    arm.animation_data.action_slot=action.slots[0]
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    q=[]
    for b in arm.pose.bones:
        m=b.parent.matrix.inverted() @ b.matrix if b.parent else b.matrix
        assert (local(b.bone).translation-m.translation).length<.0002,(b.name,action.name)
        xyz=m.to_quaternion()
        xyz.make_compatible(local(b.bone).to_quaternion())
        q.append(xyz)
    poses[action.name]=q

def mix(from_,to_,t):
    return [a.slerp(b,t) for a,b in zip(poses[from_],poses[to_])]
def fit(tag,source,target,portion,thumb=None,changes=None):
    qs=mix(source,target,portion)
    if thumb:
        qs[1:5]=mix(*thumb)[1:5]
    for key,value in (changes or {}).items():
        i=index[key+'_R']
        qs[i]=mix(*value)[i]
    states[tag]=qs
# Power grip. The fingers and the opposed thumb have separate travel.
fit('sword','Grip 1','Grip',.19,('Grip 1','Grip',.53))
fit('bow','Grip 1','Grip',.16,('Grip 1','Grip 2',.21))
fit('loose','Rounded','Default pose',.36)
fit('fist','Grip','Grip 1',.21)
fit('guard','Grip 1','Grip 3',.21,('Grip','Grip 1',.43))
fit('reach','Cup','Rounded',.37)
fit('spell','Cup','Straight',.32)
fit('paddle','Straight','Default pose',.17,('Straight','Cup',.31))
fit('pinch','Pinch Large','Pinch Tight',.46)
# Mediterranean release. Keep the index above the nock and two fingers below.
curl={d+'_'+j:('Grip 1','Grip',.5 if j=='Intermediate' else .74)
    for d in ['Index','Middle','Ring'] for j in ['Intermediate','Distal']}
for j in ['Proximal','Intermediate','Distal']:curl['Little_'+j]=('Grip','Grip 1',.38)
curl['Ring_Proximal']=('Grip 5','Rounded',.23)
fit('string','Grip 5','Grip 3',.31,('Grip 3','Grip 5',.44),curl)
fit('release','Default pose','Straight',.29)

def seat(key,corrections,axis):
    # Joint rotations fitted to the oval leather wraps. Angles are cumulative
    # twists about the handle in armature space, one row per finger.
    old=states[key]
    amended=old[:]
    rot=[]
    for b,q in zip(bones,old):rot.append(rot[b['parent']] @ q if b['parent']>=0 else q)
    for digit,angles in enumerate(corrections):
        base=6+5*digit
        parent=rot[base-1]
        for j,amount in enumerate(angles):
            nxt=Quaternion(Vector(axis).normalized(),amount) @ rot[base+j]
            amended[base+j]=parent.inverted() @ nxt
            parent=nxt
    states[key]=amended
seat('sword',[[-.055,.026,-.098],[.155,.395,.057],[.312,.313,.104],[.289,.075,-.285]],(.098,.306,1))
seat('bow',[[-.082,.024,-.137],[.133,.398,0],[.302,.294,.067],[.266,.035,-.318]],(.109,.311,1))
def close_spacing(key,shaft):
    # The XR controller grip leaves room between the fingers. Adduct the
    # phalanges around a real handle without shortening any of the bones.
    old=states[key]
    new=old[:]
    rot=[];pt=[]
    axis=Vector(shaft).normalized()
    for b,q in zip(bones,old):
        par=b['parent']
        rot.append(rot[par] @ q if par>=0 else q)
        pt.append(pt[par]+rot[par] @ Vector(b['offset']) if par>=0 else Vector(b['offset']))
    aim=[(32,31,26),(10,9,7),(-10,-10,-11),(-30,-30,-28)]
    center=Vector((-.028,.062,0))
    for k,target in enumerate(aim):
        start=6+k*5
        p=pt[start]
        parent=rot[start-1]
        for j,mm in enumerate(target):
            i=start+j
            d=pt[i+1]-pt[i]
            z=mm*.001-(p-center).dot(axis)
            planar=(d-axis*d.dot(axis)).normalized()
            delta=planar*math.sqrt(max(1e-8,d.length_squared-z*z))+z*axis
            orient=d.rotation_difference(delta) @ rot[i]
            new[i]=parent.inverted() @ orient
            parent=orient
            p=p+delta
    states[key]=new
close_spacing('sword',(.098,.306,1))
close_spacing('bow',(.109,.311,1))

# The arrow passes between index and middle. Place each curled fingertip
# over the serving instead of squeezing a controller. The little finger and
# the thumb fold back. Targets in mm only set directions, keeping all joint
# lengths, twist and skin weights from the hand rig.
def draw_fingers():
    motion=states['string']
    rot=[];pt=[]
    for b,q in zip(bones,motion):
        i=b['parent']
        rot.append(rot[i] @ q if i>=0 else q)
        pt.append(pt[i]+rot[i] @ Vector(b['offset']) if i>=0 else Vector(b['offset']))
    for start,targets in [
        (1,[(-18,37,47),(-41,72,43),(-46,90,19)]),
        (6,[(2,117,25),(-29,121,25),(-30,94,25)]),
        (11,[(4,124,1),(-29,120,1),(-31,95,2)]),
        (16,[(-1,112,-20),(-28,122,-20),(-30,95,-19)]),
        (21,[(-10,96,-39),(-28,96,-39),(-30,78,-39)])]:
        p=pt[start]
        parent=rot[start-1]
        for j,target in enumerate(targets):
            i=start+j
            d=pt[i+1]-pt[i]
            aim=(Vector(target)*.001-p).normalized()
            orient=d.rotation_difference(aim) @ rot[i]
            motion[i]=parent.inverted() @ orient
            parent=orient
            p=p+aim*d.length
draw_fingers()
if '--inspect' in sys.argv:
    dump=Path(sys.argv[sys.argv.index('--inspect')+1]).resolve()
    arm.animation_data_clear()
    mod=shape.modifiers.new('Fit','SUBSURF')
    mod.levels=1
    with bpy.context.temp_override(object=shape):
        bpy.ops.object.modifier_move_up(modifier=mod.name)
    for key,qs in {**states,**{k:v for k,v in poses.items() if k.startswith('Grip')}}.items():
        for b,q,bone in zip(arm.pose.bones,qs,joints):
            b.rotation_mode='QUATERNION'
            b.rotation_quaternion=local(bone).to_quaternion().inverted() @ q
        bpy.context.view_layer.update()
        mesh=shape.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        points=np.array([list(v.co) for v in mesh.vertices])*1000
        np.save(dump/(key+'.npy'),points)
        (dump/(key+'.json')).write_text(json.dumps({b.name[:-2]:rnd(b.head*1000) for b in arm.pose.bones}))
out=root.parent/'game'/'hands-data.js'
with out.open('w',encoding='utf-8',newline='\n') as f:
    f.write('// Generated by assets/hands.py. Miodrag Sejic, CC0. See THIRD-PARTY.txt.\n')
    for key,value in [('joints',bones),('holds',{k:[rnd(q) for q in qs] for k,qs in states.items()}),('shell',geo)]:
        f.write('export const '+key+'='+json.dumps(value,separators=(',',':'))+';\n')
