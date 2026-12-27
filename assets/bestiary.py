"""Build the offline wildlife library from the CC0 armature sources.

The compiler never needs the network. The glTF files can be supplied once via
--import-from. It keeps reproducible compressed source geometry under rigs/.
Positions (Y up, +Z forward) and joint transforms remain in authoring units.
Only the runtime sets metre scale. Requires Python 3 and NumPy.
"""
import argparse, base64, gzip, json, math, struct
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'assets'/'rigs'
ANIMALS=['Wolf','Stag','Deer','Fox','Cow','Horse','Yeti','Frog']
TYPES={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
WIDTH={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}

def normalized(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-10)

def rot(r):
    x,y,z,w=normalized(r).T
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                     [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                     [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]).transpose(2,0,1)

def mult(a,b):
    v,w=a[:,:3],a[:,3:4]
    p,q=b[:,:3],b[:,3:4]
    return np.column_stack((q*v+w*p+np.cross(v,p),w*q-np.sum(v*p,axis=1,keepdims=True)))

def local(g,channel,path,times,n):
    if (n,path) not in channel:
        default={'rotation':[0,0,0,1],'translation':[0,0,0],'scale':[1,1,1]}[path]
        return np.tile(g['nodes'][n].get(path,default),(len(times),1)).astype('f8')
    at,k=channel[n,path]
    ix=np.clip(np.searchsorted(at,times,side='right')-1,0,len(at)-2)
    a=k[ix];b=k[ix+1]
    if path=='rotation':b=np.where((a*b).sum(1,keepdims=True)<0,-b,b)
    u=np.clip((times-at[ix])/np.maximum(.00001,at[ix+1]-at[ix]),0,1)[:,None]
    return a+(b-a)*u

def bones(g,channel,times):
    parents={c:j for j,n in enumerate(g['nodes']) for c in n.get('children',[])}
    poses={}
    def compute(j):
        if j in poses:return poses[j]
        p,q,s=[local(g,channel,k,times,j) for k in ('translation','rotation','scale')]
        if j in parents:
            x,r,t=compute(parents[j])
            p=x+(rot(r)@(p*t)[:,:,None])[:,:,0];q=mult(r,q);s=s*t
        poses[j]=(p,normalized(q),s)
        return poses[j]
    return compute

def split_edges(f):
    a,b,c=f.T
    edge,slots=np.unique(np.sort(np.vstack((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]])),axis=1),axis=0,return_inverse=True)
    i,j,k=np.split(slots.ravel()+f.max()+1,3)
    return edge,np.vstack((np.c_[a,i,k],np.c_[i,b,j],np.c_[k,j,c],np.c_[i,j,k]))

def soften(points,faces,strength):
    # Weld split corner normals for the fairing step, including colour seams.
    _,src,index=np.unique(points.round(5),axis=0,return_index=True,return_inverse=True)
    index=index.ravel()
    pos=points[src];idx=index[faces]
    edge,_=split_edges(idx)
    avg=np.zeros_like(pos);count=np.zeros((len(pos),1))
    for a,b in (edge.T,edge[:,::-1].T):
        np.add.at(avg,a,pos[b]);np.add.at(count,a,1)
    return points+((avg/np.maximum(count,1)-pos)*strength)[index]

def build(name):
    g=json.loads(gzip.decompress((ASSETS/(name+'.gltf.gz')).read_bytes()))
    buffers=[base64.b64decode(b['uri'].split(',',1)[1]) for b in g['buffers']]
    def acc(i):
        a=g['accessors'][i];b=g['bufferViews'][a['bufferView']]
        n,w,dt=a['count'],WIDTH[a['type']],np.dtype(TYPES[a['componentType']])
        offset=b.get('byteOffset',0)+a.get('byteOffset',0)
        return np.ndarray((n,w),buffer=buffers[b['buffer']],dtype=dt,offset=offset,
            strides=(b.get('byteStride',w*dt.itemsize),dt.itemsize)).copy()
    skin=g['skins'][0];joints=skin['joints'];n=len(joints)
    names=[g['nodes'][j]['name'] for j in joints]
    bind=acc(skin['inverseBindMatrices']).reshape(n,4,4).transpose(0,2,1)
    rest=bones(g,{},np.array([0]))
    slots=[m["name"] for m in g["materials"]]
    values=[]
    for n0,node in enumerate(g['nodes']):
        if 'mesh' not in node:continue
        for primitive in g['meshes'][node['mesh']]['primitives']:
            a=primitive['attributes'];mat=primitive['material']
            p=acc(a['POSITION']).astype('f8')
            indices=acc(primitive['indices']).reshape(-1,3).astype('i4')
            if 'skin' in node:
                ids=acc(a['JOINTS_0']);ws=acc(a['WEIGHTS_0'])
            else:
                x,q,s=rest(n0)
                p=x+(p*s)@rot(q)[0].T
                ids=np.full((len(p),1),names.index('Head'))
                ws=np.ones_like(ids)
            influence=np.zeros((len(p),n))
            np.add.at(influence,(np.arange(len(p))[:,None],ids),ws)
            if name in ('Yeti','Frog'):
                # The source material uses a tiny per-face lookup palette.
                # Preserve the regions, replacing the painted atlas entirely.
                lookup=np.floor(acc(a['TEXCOORD_0'])[:,0]*32).astype('i4')
                assert np.all(lookup[indices] == lookup[indices[:,:1]])
                slots=['Region.'+str(i) for i in range(1+max(lookup))]
                for idx in np.unique(lookup):
                    keep=indices[lookup[indices[:,0]]==idx]
                    use,order=np.unique(keep,return_inverse=True)
                    values.append((p[use],influence[use],order.reshape(-1,3),int(idx)))
            else:values.append((p,influence,indices,mat))
    xyz=[];weights=[];colors=[];tris=[];size=0
    for p,w,f,m in values:
        # Flat glTF exports duplicate nearly every triangle corner.
        _,unique,inv=np.unique(p.round(6),axis=0,return_index=True,return_inverse=True)
        p,w,f=p[unique],w[unique],inv.ravel()[f]
        e,f=split_edges(f)
        p=np.vstack((p,p[e].mean(axis=1)))
        w=np.vstack((w,w[e].mean(axis=1)))
        xyz.append(p);weights.append(w);colors.extend([m]*len(p));tris.append(f+size)
        size+=len(p)
    pos,weight,material,faces=np.vstack(xyz),np.vstack(weights),np.asarray(colors),np.vstack(tris)
    assert len(pos)<65535
    for scale in (.43,.28,.21):
        pos=soften(pos,faces,scale)
    # Adjust shoulders, ruff, barrel, eyes and muzzle in bind space to give
    # the northern breeds their own profiles. Keep every painted seam closed.
    X,Y,Z=pos.T
    if name in ['Wolf','Fox']:
        wolf=name=='Wolf'
        withers=np.exp(-((Z-.824)/.68)**2)*np.clip((Y-1.11)*1.6,0,1)
        ruff=np.exp(-((Z-1.37)/.54)**2-((Y-1.85)/.57)**2)
        X*=1+(.224 if wolf else .091)*withers+.15*ruff
        Y+=.131*withers+.039*ruff
        Z+=np.clip(Z-2,0,.68)*(.11 if wolf else .07)
        if not wolf:
            X*=1+.183*np.clip(-Z-1.47,0,1)
            Y+=np.clip(Y-2.37,0,.33)*.46
    if name in ['Stag','Deer','Horse','Cow']:
        X*=1+.112*np.exp(-((Z-.51)/1.21)**2-((Y-2.36)/1.24)**2)
        if name=='Stag':
            X*=1+.184*np.clip(Y-4.1,0,1)
            Y+=.068*np.exp(-((Z-1.05)/.72)**2)*np.clip(Y-2.,0,1)
    if name=='Yeti':
        X*=.874+.136*np.exp(-((Y-1.93)/.49)**2)
        Z*=1+.091*np.clip(Y-1.,0,1)
    from wildforms import sculpt
    pos,weight,material,faces,mouth=sculpt(name,names,slots,pos,weight,material,faces)
    motions=[]
    for anim in g['animations']:
        clip={'Idle':'rest','Walk':'walk','Gallop':'run','Run':'run','Idle_2':'look','Duck':'look',
              'Jump':'jump','Gallop_Jump':'jump','Attack':'attack','Punch':'attack',
              'Attack_Headbutt':'attack','Attack_Kick':'kick','Eating':'eat','Death':'death',
              'Idle_HitReact1':'flinch','HitReact':'flinch','Idle_Headlow':'low','Idle_2_HeadLow':'low'}.get(anim['name'])
        if clip is None:continue
        channel={}
        for track in anim['channels']:
            target=track['target'];seq=anim['samplers'][track['sampler']]
            assert seq.get('interpolation','LINEAR')=='LINEAR'
            channel[target['node'],target['path']]=(acc(seq['input']).ravel(),acc(seq['output']))
        duration=max(v[0][-1] for v in channel.values())
        count=round(duration*(30 if clip in ('attack','run','death','jump') else 21))+1
        compute=bones(g,channel,np.linspace(0,duration,count))
        buf=np.zeros((count,n,8))
        for i,j in enumerate(joints):
            p,r,t=compute(j)
            buf[:,i,:3]=p*1024;buf[:,i,3:7]=r*32760
            buf[:,i,7]=t.mean(1)*4096
        motions.append((clip,duration,buf))
    return pack(name,names,slots,bind,pos,weight,material,faces,mouth,motions)


def pack(name,names,slots,bind,pos,weight,material,faces,mouth,sequence):
    assert len(pos)<65535
    # Join normals across pigment boundaries. Keep the four largest weights.
    _,key=np.unique(pos.round(5),axis=0,return_inverse=True);key=key.ravel()
    norm=np.zeros_like(pos)
    a,b,c=pos[faces].transpose(1,0,2)
    areas=np.cross(b-a,c-a)
    for vertex in faces.T:np.add.at(norm,key[vertex],areas)
    norm=normalized(norm[key]);order=np.argsort(-weight,axis=1)[:,:4]
    top=np.take_along_axis(weight,order,axis=1);top/=np.maximum(.00001,top.sum(axis=1,keepdims=True))
    chunks=[];cursor=0
    def add(a):
        nonlocal cursor
        raw=a.tobytes();offset=cursor;chunks.append(raw);cursor+=len(raw);return offset
    layout={'point':add(np.rint(pos*4096).astype('<i2')),'normal':add(np.rint(norm*127).astype('i1')),
            'pigment':add(material.astype('u1')),'bone':add(order.astype('u1')),'weight':add(np.rint(top*255).astype('u1')),
            'triangle':add(faces.astype('<u2')),'inverse':add(bind.transpose(0,2,1).astype('<f4'))}
    import hoofprints
    motions={};stride={}
    for clip,duration,buf in sequence:
        count=len(buf)
        dist=hoofprints.contact(buf,names,clip,name)
        if dist:stride[clip]=dist
        hoofprints.ground(buf,clip,name,pos,order,top,bind,rot)
        if np.max(np.abs(buf))>32767:raise ValueError((name,clip,'pose range',np.abs(buf).max()))
        motions[clip]=[round(float(duration),5),count,add(np.rint(buf).astype('<i2'))]
    print(name,len(pos),len(faces),'triangles',cursor//1024,'KB')
    return dict(name=name,bones=names,slots=slots,count=len(pos),index=faces.size,
                layout=layout,motions=motions,stride=stride,mouth=mouth,bytes=base64.b64encode(b''.join(chunks)).decode('ascii'))

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('--import-from',type=Path)
    opt=arg.parse_args()
    if opt.import_from:
        ASSETS.mkdir(exist_ok=True)
        for name in ANIMALS:
            raw=(opt.import_from/(name+'.gltf')).read_bytes()
            (ASSETS/(name+'.gltf.gz')).write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    library={k:build(k) for k in ANIMALS}
    from wildhoof import native
    for k in ("Boar","Hare","Ewe"):library[k]=pack(k,*native(k))
    with (ROOT/'game'/'wildlife-data.js').open('w',encoding='utf-8',newline='\n') as f:
        f.write('// Animal animation data compiled by assets/bestiary.py. See THIRD-PARTY.txt.\nexport const wildlife={\n')
        for k,entry in library.items():
            raw=entry.pop('bytes')
            f.write(k+':'+json.dumps(entry,ensure_ascii=False)[:-1]+',bytes:\n')
            for j in range(0,len(raw),1536):
                f.write(" '"+raw[j:j+1536]+("' +\n" if j+1536<len(raw) else "'},\n"))
        f.write('};\n')
