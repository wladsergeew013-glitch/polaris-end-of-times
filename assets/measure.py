"""One-off import of Blender Studio Human Base Meshes 1.4.1 (CC0).
Dan Ulrich, Body Male - Realistic and Body Female - Realistic.
Run with: blender -b --factory-startup --disable-autoexec -P assets/measure.py -- path/to/human_base_meshes_bundle.blend
Only the continuous head and neck and dimensional measurements enter the
source tree. No Blender installation or network needed at game runtime.
"""
import bpy
import sys, math, zlib, struct, json
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
root=Path(__file__).parent
src=Path(sys.argv[sys.argv.index('--')+1])
src=src.resolve()
if not src.is_file():raise ValueError(src)
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(str(src),link=False) as (source,read):
    read.collections=['Body Male - Realistic','Body Female - Realistic']
for c in read.collections:
    bpy.context.scene.collection.children.link(c)
bpy.context.view_layer.update()
for c in read.collections:
    assert c.asset_data.author=='Dan Ulrich'

def ao(points,faces,normals):
    # Precompute short-range diffuse occlusion, especially important for
    # the concha, nasal wings, mouth, lids and underside of the jaw.
    tree=BVHTree.FromPolygons(points,faces)
    rays=[]
    for i in range(72):
        t=(i+.5)/72
        r=math.sqrt(t)
        angle=i*2.399963229728653
        rays.append(Vector((r*math.cos(angle),r*math.sin(angle),math.sqrt(1-t))))
    result=[]
    for xyz,n in zip(points,normals):
        v=Vector(xyz);w=Vector(n)
        if w.length<.51:
            result.append(255)
            continue
        spin=w.to_track_quat('Z','Y')
        v+=w*.00017
        light=0
        for ray in rays:
            p,_,_,d=tree.ray_cast(v,spin @ ray,.073)
            if p is not None:light+=1/(1+(d/.016)**1.37)
        result.append(round(255*max(0.,1-light/len(rays))))
    return result

def sample(obj):
    m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    p=np.empty(3*len(m.vertices),dtype=np.float32)
    n=p.copy()
    m.vertices.foreach_get('co',p);m.vertices.foreach_get('normal',n)
    def axes(q):return q.reshape((-1,3))[:,(0,2,1)]*np.array([1.,1.,-1.])
    return axes(p),axes(n),m

def eye_position(o,s):
    e=bpy.data.objects[o.name+'.eye.'+s]
    pose=o.matrix_world.inverted() @ e.matrix_world
    xyz=np.array([pose@v.co for v in e.data.vertices])
    return (.5*(xyz.min(axis=0)+xyz.max(axis=0)))[[0,2,1]]*np.array([1.,1.,-1.])

def shape(sex):
    obj=bpy.data.objects['GEO-body_'+sex+'_realistic']
    # Preserve the sculpt, including its displacement, just one level
    # above the common animation cage.
    obj.modifiers[0].levels=1
    bpy.context.view_layer.update()
    p,n,m=sample(obj)
    eyes=[eye_position(obj,k) for k in ['L','R']]
    x,y,z=p.T
    h0,h1=float(min(y)),float(max(y))
    height=h1-h0
    e=np.mean(eyes,axis=0)
    # Shoulder level where the A-pose transitions to the outer deltoid.
    la=(y-h0)/height
    sleeve=(la>.69)&(la<.823)
    pelvic=(la>.455)&(la<.54)&(abs(x)<.126*height)
    landmark=p[(la>.7)&(abs(abs(x)-.096*height)<.009*height)]
    neck=(abs(y-e[1]+.117)<.006)&(z<e[2]-.028)
    wrist=p[(la>.424)&(la<.701)&(x>.137*height)]
    measures=dict(height=height,eyes=e[1]-h0,ipd=eyes[0][0]-eyes[1][0],shoulderTop=landmark[:,1].max()-h0,
                  neckWidth=2*np.max(abs(x[neck])),hipSpan=2*np.max(abs(x[pelvic])),
                  armSpanAtRest=2*np.max(abs(x[sleeve])),crown=h1-e[1],fingerLevel=wrist[:,1].min()-h0)
    measure_bones(sex,p.copy(),h0,height,e,m)
    p-=e-np.array([0,0,.0715])
    x,y,z=p.T
    # Cut the bib inside the collar. Leave the underside of the mandible,
    # neck tendons, nape, all ears and internal cavities connected.
    selection=(y>-.211)&(abs(x)<.129)&(z>-.136)
    faces=[tuple(f.vertices) for f in m.polygons if all(selection[i] for i in f.vertices)]
    keep=sorted(set(i for f in faces for i in f))
    indices={i:j for j,i in enumerate(keep)}
    faces=[[indices[i] for i in f] for f in faces]
    assert all(len(f)==4 for f in faces)
    p=p[keep];n=n[keep]
    x,y,z=p.T
    measures['chin']=float(-min(y[z>.060]))
    measures['heads']=height/(measures['crown']+measures['chin'])
    measures={k:round(float(v),5) for k,v in measures.items()}
    print(sex,len(p),len(faces),measures,flush=True)
    exposure=ao(p.tolist(),faces,n.tolist())
    return p,exposure,faces,measures

def measure_bones(sex,points,h0,height,eye,m):
    # All clothes and the armature use a single reference unit 1.80 m.
    # Body height and player species scales are applied once at runtime.
    male=sex=='male'
    points[:,1]-=h0
    points*=1800/height
    x,y,z=points.T
    tree=BVHTree.FromPolygons(points.tolist(),[tuple(face.vertices) for face in m.polygons])
    def cast(y,angle,cx=0,cz=0,limit=400):
        v=Vector([math.sin(angle),0,math.cos(angle)])
        p,n,id,dist=tree.ray_cast((cx,y,cz),v,limit)
        return dist if p is not None else None
    def ro(v):return round(float(v),1)
    def ellipse(y,cx,cz=0):
        radii=[cast(y,k*math.pi/2,cx,cz) for k in range(4)]
        if y>1220 and (radii[3] is None or radii[3]>106):radii[3]=radii[1]
        if None in radii:raise ValueError((y,cx,cz,radii))
        front,right,back,left=radii
        return [ro(q) for q in (y,(right+left)/2,(front+back)/2,cx+(right-left)/2,cz+(front-back)/2)]
    def hand(x):
        return np.interp(x,[950,1000,1130,1220,1300,1420],
            [389,375,323,281,247,189] if male else [372,344,277,233,206,173])
    forearm=[]
    for level in range(950,1391,10):
        center=np.interp(level,[950,1060,1160,1290,1390],[61,22,0,-13,-6] if male else [28,-12,-29,-23,-10])
        forearm.append(ellipse(level,hand(level),center))
    legs=[]
    for level in range(110,831,15):
        cx=np.interp(level,[110,250,450,560,780,840],[181,171,153,129,105,106] if male else [136,131,125,109,111,113])
        cz=np.interp(level,[110,250,450,560,780,840],[-57,-62,-24,0,20,20] if male else [-41,-38,-14,0,22,21])
        legs.append(ellipse(level,cx,cz))
    # Circumferences, front half first. Above the armhole the side ray can
    # continue through the upper arm. Constrain it to the shoulder seam.
    trunk=[]
    for level in range(825,1551,12):
        pts=[cast(level,k*math.pi/20,0.,20) for k in range(21)]
        trunk.append([level]+[ro(v) if v is not None else 0 for v in pts])
    # Foot length and width use a line parallel to the shoe, not world Z.
    feet=points[(x>5)&(y<94)]
    xy=feet[:,(0,2)]
    axis=np.linalg.svd(xy-xy.mean(axis=0),full_matrices=False)[-1].T
    shoe=xy@axis
    profiles[sex]=dict(sleeve=forearm,leg=legs,trunk=trunk,foot=[ro(np.ptp(shoe[:,i])) for i in [0,1]],
                       shoulder=[189 if male else 173,1411 if male else 1420,-6 if male else -8],
                       eye=[ro(v) for v in (eye-np.array([0,h0,0]))*1800/height])
profiles={'units':'mm at 1800 mm stature, measured from heel, before outsole'}
z=bytearray(b'POLHEAD1')
meta={'source':'Blender Studio, Human Base Meshes 1.4.1, Body Male/Female - Realistic, Dan Ulrich (CC0)','units':'m'}
for sex in ['male','female']:
    p,exposure,faces,meta[sex]=shape(sex)
    z+=struct.pack('<II',len(p),len(faces))
    for (x,y,w),a in zip(p,exposure):
        z+=struct.pack('<hhhB',round(x*100000),round(y*100000),round(w*100000),a)
    for f in faces:z+=struct.pack('<4H',*f)
(root/'portrait-base.bin').write_bytes(zlib.compress(z,9))
(root/'proportions.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf-8')
(root/'tailor.json').write_text(json.dumps(profiles,separators=(',',':'))+'\n',encoding='utf-8')
