"""Face, eyelid and hair surfaces for the Blender workbench.
Called by actors.py after palette, interpolation and Form have been defined.
Units are metres. Local origin is halfway between the pupils.
"""
from functools import lru_cache

class Skin(Form):
    def __init__(self,name,source):
        super().__init__(name)
        self.tex=source
        self.uv=[]
        self.blink=[]
    def point(self,p,k,c):
        super().point(p[:3],k,c)
        self.uv.append(p[3:5] if len(p)>=5 else (.5,.5))
        self.blink.append((p[5],p[6],0) if len(p)>6 else (0,0,0))
    def finish(self):
        obj=super().finish()
        mesh=obj.data
        uv=mesh.uv_layers.new(name='Surface')
        uv.data.foreach_set('uv',[c for loop in mesh.loops for c in self.uv[loop.vertex_index]])
        xy=mesh.attributes.new('Atlas','FLOAT_VECTOR','POINT')
        xy.data.foreach_set('vector',[c for u,v in self.uv for c in (u,v,0)])
        lift=mesh.attributes.new('Lids','FLOAT_VECTOR','POINT')
        lift.data.foreach_set('vector',[c for xyz in self.blink for c in xyz])
        obj['Source']=self.tex
        # The source maps are packed into the modeller's copy as well.
        path=str(ROOT/'game'/'paint'/(self.tex+'.png'))
        image=bpy.data.images.load(path,check_existing=True)
        if not image.packed_file:image.pack()
        mat=bpy.data.materials.get("Diffuse / "+self.tex)
        if not mat:
            mat=bpy.data.materials.new("Diffuse / "+self.tex)
            if not mat.node_tree:mat.use_nodes=True
            nodes=mat.node_tree.nodes
            sampler=nodes.new('ShaderNodeTexImage');sampler.image=image;sampler.location=(-520,140)
            base=next(q for q in nodes if q.type=='BSDF_PRINCIPLED')
            mat.node_tree.links.new(sampler.outputs['Color'],base.inputs['Base Color'])
            mat.node_tree.links.new(sampler.outputs['Alpha'],base.inputs['Alpha'])
            base.inputs['Roughness'].default_value=.59
        for i,k in enumerate(obj.material_slots):k.material=mat
        return obj

module('masks.py')

m=Form('Earrings')
for s in [-1,1]:
    m.oval('brass',s*.074,-.046,.009,.003,.004,.002)
    m.trace('brass',[(s*(.074+.004*cos(a*pi/8)),-.05+.008*sin(a*pi/8),.007,.0008) for a in range(17)],smooth=1)
    m.oval('verdigris',s*.074,-.065,.01,.003,.008,.002,n=9)
m.finish()
m=Form('Notch')
for c,z,x in [('cheek',.00024,0),('skin',.00045,.0011)]:
    path=[(.053,.039,.00014),(.046,.025,.0013),(.041,.011,.00086)]
    down=[(.034,-.012,.00024),(.023,-.026,.00092),(.019,-.039,.00011)]
    for row in [path,down]:
        m.trace(c,[(u+x,y,plane(u+x,y)+z,r) for u,y,r in row],smooth=3,flat=.52)
m.finish()

def smoothpath(path,count):
    src=[Vector(p) for p in path]
    for j in range(count+1):
        v=j/count*(len(src)-1);i=min(len(src)-2,int(v));t=v-i
        a,b,c,d=src[max(0,i-1)],src[i],src[i+1],src[min(i+2,len(src)-1)]
        yield b+((c-a)+((a*2-b*5+c*4-d)+(b*3-a-c*3+d)*t)*t)*(.5*t)

# Curved, layered strips follow the direction of growth. Each surface curves
# both across and along the fibres. The outer strips are fine flyaways.
def locks(m,path,normal,width,pattern,shade=.88,n=9,twist=0,sweep=.18):
    n=2*n-1 if n>=10 else n
    points=list(smoothpath(path,n));rows=[];last=None
    for j,p in enumerate(points):
        tangent=(points[min(n,j+1)]-points[max(0,j-1)]).normalized()
        t=j/n
        N=(normal(t,p) if callable(normal) else Vector(normal)).normalized()
        side=N.cross(tangent)
        if side.length<.05:side=Vector((1,0,0))
        side.normalize()
        if last and side.dot(last)<0:side=-side
        if last:side=(last*.53+side*.47).normalized()
        last=side.copy();N=tangent.cross(side)
        mult=(1-.91*t**3)*(.696+.366*sin(t*pi))
        row=[]
        for i in range(5):
            f=i*.5-1
            arc=width*mult*(sweep*(1-f*f)+f*twist*(t-.5))
            v=p+side*(width*mult*.5*f)+N*arc
            u0,u1=[(.011,.269),(.287,.551),(.57,.772),(.81,.985)][pattern]
            u=u0+(u1-u0)*i/4
            row.append(((*v,u,.996-.992*t),shade*(.71+.36*sin(pi*t*.84)+.029*f)))
        rows.append(row)
    m.rows('hair',rows,False)
module("groom.py")
module("headwear.py")
for dwarf in (False,True):
    m=Skin('Braids' if dwarf else 'Salt beard','silk')
    rng=random.Random(503)
    if not dwarf:
        for i in range(244):
            a=rng.uniform(-1.43,1.43)
            t=rng.random()
            root=-.088+.036*sin(a)**2-.013*cos(a*3.1)
            y=root+t*(-.118-root)
            y=min(y,-.083+.029*abs(sin(a)))
            x=skull_at(y,False)[0]*sin(a)
            sign=1 if a>=0 else -1
            L=rng.uniform(.016,.033)
            def lower(v):
                Y=y-v*L
                X=min(abs(x)*(1+.036*v)+.002*v,skull_at(Y,False)[0]*.92)
                Z=plane(sign*X,Y)
                return (x*(1+.064*v-.25*v*v)+sign*.002*v,Y,
                    max(plane(x,y)-.013*v,Z)+.009*v-.001)
            locks(m,[lower(v) for v in (0,.21,.51,.81,1)],lambda t,p:Vector((sin(a),0,cos(a))),
                  rng.uniform(.006,.013),i%4,rng.uniform(.74,1.58),6,.399,.104)
        for side in (-1,1):
            for i in range(39):
                t=i/38
                x=.002+(.026*t)+rng.uniform(-.002,.002)
                y=-.052-.011*t+rng.uniform(-.003,0)
                mouth=-.075-.005*t
                path=[]
                for f in [0,.182,.49,.79,1]:
                    X=side*(x*(1+f*.23)+f*.005)
                    Y=y*(1-f)+(mouth-.012*t**3)*f
                    Z=plane(X,Y)+.007*sin(f*1.75)-.001
                    path.append((X,Y,Z))
                locks(m,path,(side*.21,0,1),rng.uniform(.004,.009),3,.91+rng.random()*.58,6,.22,.11)
            for i in range(22):
                x=side*rng.uniform(.061,.069);z=rng.uniform(.012,.036)
                path=[(x*.96,.016,z),(x*1.104,-.015,z+.003),
                      (x*1.075,-.061,z+.011),(x*.927,-.103,z+.029)]
                locks(m,path,(side,0,.33),.018,2+i%2,1.16,7)
        m.finish()
        continue
    for i in range(68):
        angle=(i/67*2-1)*1.562
        s=sin(angle);d=cos(angle)
        y=-.086+.059*(s*s)+.007*cos(angle*8)
        x=skull_at(y,False)[0]*s
        z=plane(x,y)
        length=(.171+.127*d if dwarf else .034+.051*d)+rng.uniform(-.015,.009)
        if dwarf:length*=1-.14*abs(s)
        if abs(s)<.48:y-=.004
        path=[(x,y+.006,z-.003),(x*1.077,y-.011,z+.006),
              (s*.069,y-length*.33,.079*d+.025),(s*.058,y-length*.66,.081*d+.025),
              (s*.046,y-length,.061*d+.02)]
        if dwarf:
            for k in range(2,5):
                path[k]=(s*.058+.007*cos(angle*4+k*3),y-length*k*.246,.048*d+.07+.019*k)
        locks(m,path,lambda t,p:Vector((s,0,d)),rng.uniform(.016,.038),i%4,rng.uniform(.63,1.23),8,rng.uniform(-.4,.4))
    for side in (-1,1):
        for i in range(23):
            x=side*(.003+i*.00122)
            y=-.052-.014*abs(x)/.031
            z=plane(x,y)
            path=[(x,y,z-.002),(x*1.17,y-.011,z+.012),(x*1.38+side*.008,y-.022,z+.016),
                  (x*1.47+side*.014,-.129 if dwarf else -.085-i*.00081,z+.005)]
            locks(m,path,(0,0,1),.014,i%3,.9+rng.random()*.38,7)
        for i in range(12):
            x=side*.067;z=i*.003+.012
            path=[(x*.91,.019,z-.012),(x*1.104,-.015,z),(x*1.075,-.061,z+.02),(x*.926,-.108,z+.046)]
            locks(m,path,(side,0,.33),.021,i%4,.89,8)
    m.finish()
m=Form('Beard clasps')
for side in [-1,1]:
    m.band('brass',-.237,.016,.026,.023,.163,side*.037,16)
    m.band('old',-.237,.0165,.0267,.012,.163,side*.037,16)
m.finish()
