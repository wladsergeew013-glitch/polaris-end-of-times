"""Blender source for the Polaris character kit. Run with blender -b -t 4 --factory-startup --python-exit-code 1 -P assets/actors.py.
The workbench uses Y-up asset coordinates and exports Blender's evaluated meshes.
Materials tagged with a wardrobe slot accept character-editor colours in WebGL.
"""
import bpy, math, random, struct, json, base64, itertools
from pathlib import Path
from math import sin,cos,pi,tau,exp,sqrt
from mathutils import Vector, Euler
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
library=bpy.data.collections.new("Workshop · parts in bind space")
sc.collection.children.link(library)
hero=bpy.data.collections.new("01 · The ferryman")
sc.collection.children.link(hero)
palette={
 "skin":"b77951","cheek":"ad654b","lip":"834839","crease":"4c2822","brow":"301d17",
 "eyes":"c8bba4","iris":"4e7567","irisDark":"142325","spark":"fff8df","mouth":"3a231f",
 "hair":"593220","hairEdge":"8c5534","hairDark":"321d17","pupil":"100f11","stubble":"49291e",
 "cloth":"385367","seam":"778997","shirt":"827564","stitch":"bba078","hemp":"977854",
 "wool":"493f37","suede":"67412b","hide":"492a1c","wax":"38241b","dark":"241b18","rim":"965f36",
 "old":"63564c","brass":"a7793e","verdigris":"538579","silver":"aeac9e","steel":"7a8588",
 "edge":"c4cbd0","blue":"516370","iron":"44484b","oak":"78462a","cord":"dac098","fawn":"9d663b",
 "fur":"5b483c","white":"e2d5be","red":"723431","enamel":"30737c","dead":"8a8778",
}
names=list(palette)
def color(hex):
    return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])
def world(p):return (p[0],-p[2],p[1])
mats={}
for k,v in palette.items():
    mat=bpy.data.materials.new(k)
    mat.diffuse_color=(*color(v),1)
    mat.metallic=.63 if k in ['steel','edge','brass','iron','silver','blue'] else 0
    mat.roughness=.38 if mat.metallic else .74
    mats[k]=mat
parts={}
class Form:
    def __init__(self,name):
        self.name=name;self.v=[];self.f=[];self.ink=[];self.light=[];self.groups=[]
    def point(self,p,k,c):
        self.v.append(world(p));self.ink.append(names.index(k));self.light.append(float(c))
    def rows(self,k,rows,wrap=True):
        base=len(self.v);n=len(rows[0])
        for j,row in enumerate(rows):
            assert len(row)==n
            for i,(p,c) in enumerate(row):
                self.point(p,k,c)
                if j and (i or wrap):
                    b=base+j*n+i;a=b-1 if i else b+n-1
                    self.f.append((a-n,b-n,b,a));self.groups.append(k)
    def loft(self,k,rings,fn=None,n=24):
        rows=[]
        for j,row in enumerate(rings):
            y,w,d,z,x,sh=(*row, *[0,0,1][len(row)-3:])
            line=[]
            for i in range(n):
                a=tau*i/n;u=sin(a);v=cos(a)
                p=[x+w*u,y,z+d*v,sh*(.956+.044*v)]
                if fn:fn(p,u,v,a,j)
                line.append((p[:3],p[3]))
            rows.append(line)
        self.rows(k,rows)
    def oval(self,k,x,y,z,w,h,d,angle=0,n=12,shade=1,fn=None):
        def shape(p,u,v,a,j):
            xx=p[0]-x;yy=p[1]-y
            p[0]=x+xx*cos(angle)-yy*sin(angle);p[1]=y+yy*cos(angle)+xx*sin(angle)
            if fn:fn(p,u,v,a,j)
        rings=[]
        div=max(5,n//2)
        for i in range(div+1):
            a=pi*(i/div-.5)*.995
            rings.append([y+sin(a)*h,cos(a)*w,cos(a)*d,z,x,shade*(.94+.16*sin(a))])
        self.loft(k,rings,shape,n)
    def trace(self,k,path,r=.005,flat=1,n=7,smooth=2,guide=(0,0,1),flutes=0):
        points=[]
        src=[Vector((*p[:3],p[3] if len(p)>3 else r,p[4] if len(p)>4 else 1)) for p in path]
        for j in range(len(src)-1):
            a,b,c,d=src[max(0,j-1)],src[j],src[j+1],src[min(j+2,len(src)-1)]
            for i in range(smooth):
                f=i/smooth
                points.append(b+((c-a)+((a*2-b*5+c*4-d)+(b*3-a-c*3+d)*f)*f)*(.5*f))
        points.append(src[-1]);rows=[];v=Vector(guide)
        for j,p in enumerate(points):
            t=(points[min(j+1,len(points)-1)]-points[max(0,j-1)]).xyz.normalized()
            if abs(t.dot(v))>.976:v=Vector((0,1,0) if abs(t.y)<.9 else (1,0,0))
            u=t.cross(v).normalized();v=u.cross(t)
            q=max(.00025,p[3])
            row=[]
            for i in range(n):
                a=tau*i/n
                stream=cos(a*flutes+.06*j) if flutes else 0
                pt=p.xyz+(u*sin(a)+v*(flat*cos(a)))*(q*(1+.042*stream))
                row.append((pt,p[4]*(.88+.14*cos(a)+.21*stream)))
            rows.append(row)
        self.rows(k,rows)
    def band(self,k,y,w,d,h,z=0,x=0,n=24):
        self.loft(k,[(y+h*t,w*f,d*f,z,x,s) for t,f,s in [(-.5,.944,.52),(-.39,1,.97),(.31,1,1.05),(.5,.953,1.5)]],n=n)
    def finish(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f);mesh.update()
        obj=bpy.data.objects.new(self.name,mesh);library.objects.link(obj)
        local=list(dict.fromkeys(self.groups))
        for k in local:mesh.materials.append(mats[k])
        for poly,k in zip(mesh.polygons,self.groups):
            poly.material_index=local.index(k);poly.use_smooth=True
        ao=mesh.attributes.new("Pigment",'FLOAT','POINT')
        ao.data.foreach_set("value",self.light)
        ink=mesh.attributes.new("Palette",'INT','POINT')
        ink.data.foreach_set("value",self.ink)
        parts[self.name]=obj
        return obj

def clamp(x):return max(0,min(1,x))
def gauss(x,c,w):return exp(-((x-c)/w)**2)
def interpol(rows,y):
    i=1
    while i<len(rows)-1 and y>rows[i][0]:i+=1
    a,b,c,d=rows[max(i-2,0)],rows[i-1],rows[i],rows[min(i+1,len(rows)-1)]
    f=clamp((y-b[0])/(c[0]-b[0]))
    def curve(j):
        v=(c[j]-a[j])/(c[0]-a[0])*(c[0]-b[0]);w=(d[j]-b[j])/(d[0]-b[0])*(c[0]-b[0])
        return b[j]+v*f+(3*(c[j]-b[j])-2*v-w)*f*f+(2*(b[j]-c[j])+w+v)*f*f*f
    return [y]+[curve(j) for j in range(1,len(b))]
# Continuous cheek, eyelid socket, nose, jaw and chin surface.
for soft in (False,True):
    m=Form('Softer' if soft else 'Angular')
    shape=[(-.128,.009,.014,.080),(-.122,.036,.042,.054),(-.104,.064,.071,.024),(-.083,.084,.093,.003),
           (-.05,.094,.108,-.009),(-.023,.098,.116,-.014),(.009,.096,.112,-.017),(.03,.097,.119,-.017),
           (.071,.098,.118,-.017),(.114,.083,.101,-.017),(.142,.044,.058,-.017),(.151,.003,.006,-.017)]
    def portrait(p,u,v,a,j):
        x=abs(p[0]);y=p[1];t=clamp(v*4)
        p[0]*=1-(.126 if soft else .018)*gauss(y,-.095,.048)
        if t==0:return
        # plane of the face, orbit, nasolabial and cheek creases
        z=.011*gauss(x,.048,.042)*gauss(y,-.029,.041)
        z+=.011*gauss(x,.039,.037)*gauss(y,.021+.055*x,.013)
        z-=.0105*gauss(x,.041,.024)*gauss(y,.001,.012)
        z+=.004*gauss(x,.032,.031)*gauss(y,.005,.033)
        z-=.004*gauss(x,.068,.017)*gauss(y,-.063,.022)
        z+=.0095*gauss(x,0,.033)*gauss(y,-.107,.018)
        z+=.009*gauss(x,0,.04)*gauss(y,-.072,.022)
        z-=.0038*gauss(x,.026+(.045+y)*-.42,.005)*gauss(y,-.061,.014)
        z+=.021*gauss(x,0,.012)*gauss(y,-.015,.043)
        z+=.024*gauss(x,0,.016)*gauss(y,-.035,.013)
        z+=.015*gauss(x,.015,.008)*gauss(y,-.042,.009)
        p[2]+=z*t*(.915 if soft else 1)
        p[3]*=1-t*(.30*gauss(x,.04,.027)*gauss(y,.008,.015)+.25*gauss(x,.011,.021)*gauss(y,-.049,.005)+.16*gauss(x,.06,.02)*gauss(y,-.063,.022))
        if not soft:p[3]*=1-.078*t*gauss(y,-.093,.037)
    m.loft('skin',[interpol(shape,-.128+.279*j/63) for j in range(64)],portrait,80)
    for s in [-1,1]:
        m.oval('crease',s*.011,-.045,.121 if not soft else .119,.0052,.0027,.003,.28*s,n=10)
        # narrow eyes with shaped upper and lower lids, fine dark waterline
        m.oval('brow',s*.04,.001,.095,.0238,.0091,.0055,s*.06,14)
        m.oval('eyes',s*.04,.0007,.0965,.0217,.0082,.0053,s*.072,16)
        m.oval('irisDark',s*.039,.001,.101,.0083,.0082,.002,0,12)
        m.oval('iris',s*.039,.0008,.102,.0068,.0068,.0018,0,12)
        m.oval('pupil',s*.039,.0013,.1034,.0039,.0046,.0012,0,12)
        m.oval('spark',s*.039-.0024,.004,.1043,.00163,.00159,.0007,0,8)
        m.trace('skin',[(s*.017,0,.098,.002),(s*.028,.0079,.100,.0037),(s*.044,.0105,.100,.004),(s*.059,.0061,.093,.0048),(s*.068,.003,.084,.001)],smooth=3)
        m.trace('brow',[(s*.018,.001,.101,.0005),(s*.032,.007,.103,.0011),(s*.047,.008,.101,.0014),(s*.062,.004,.097,.0004)],smooth=3,n=5)
        m.trace('skin',[(s*.018,-.003,.1,.001),(s*.033,-.008,.101,.0035,.84),(s*.053,-.007,.098,.0037,.89),(s*.067,.002,.088,.001)],smooth=3)
        m.trace('hairDark',[(s*.012,.019,.113,.002),(s*.024,.022,.111,.0058),(s*.046,.026,.106,.0052),(s*.062,.027,.093,.004),(s*.079,.021,.075,.0005)],flat=.59,smooth=3)
        m.trace('hair',[(s*.017,.023,.114,.0006),(s*.039,.029,.109,.002),(s*.058,.029,.098,.0013),(s*.074,.026,.083,.0003)],flat=.6,smooth=3)
        m.trace('lip',[(0,-.067,.111,.0026),(s*.009,-.066,.111,.0039),(s*.025,-.069,.104,.002),(s*.035,-.071,.096,.001)],flat=.8,smooth=3)
    m.oval('lip',0,-.074,.108,.028,.0056,.0048,n=18,shade=1.28)
    m.trace('mouth',[(-.035,-.071,.097,.0008),(-.018,-.07,.111,.0015),(0,-.0705,.114,.0013),(.019,-.07,.11,.0015),(.035,-.071,.097,.0008)],smooth=3,n=5)
    m.finish()
for elf in [False,True]:
    m=Form('Elven ears' if elf else 'Ears')
    for s in [-1,1]:
        m.oval('skin',s*.1,-.013,-.009,.017,.041,.022,-s*.2,n=14)
        m.oval('cheek',s*.112,-.009,.001,.008,.026,.014,-s*.21,n=12,shade=.65)
        tip=(s*.222,.096,-.071,.001) if elf else (s*.112,.026,-.008,.004)
        m.trace('skin',[(s*.102,-.043,.005,.006),(s*.12,-.009,.002,.005),(s*(.146 if elf else .119),.023,-.01,.016 if elf else .006),tip,(s*.102,.019,.001,.007)],smooth=4,flat=.78)
        m.trace('skin',[(s*.108,-.024,.012,.002),(s*.115,.001,.011,.003),(s*.112,.009,.009,.001)],smooth=3)
        if elf:m.oval('brass',s*.106,-.047,.008,.005,.011,.006)
    m.finish()
m=Form('Notch')
for c,z,x in [('crease',0,0),('skin',.001,.002)]:
    m.trace(c,[(.067+x,.07,.073+z,.0005),(.051+x,.034,.1+z,.0021),(.044+x,.017,.108+z,.0014)],smooth=3)
    m.trace(c,[(.04+x,-.013,.105+z,.0017),(.033+x,-.034,.112+z,.0014),(.032+x,-.044,.109+z,.0006)],smooth=3)
m.finish()
# Swept cap. Each crest follows a lock from the part to the nape.
for style in range(3):
    m=Form(['Windswept','River','Topknot'][style])
    def hair(p,u,v,a,j):
        k=j/17
        line=.063 if style!=2 else .072
        fall=(1-clamp((v-.09)/.65))*(.063+max(0,-v)*(.087 if style!=1 else .199))
        p[1]-=fall*(1-k)**1.44
        p[0]+=(-.012 if style==0 else .002)*k
        p[2]-=max(0,-v)*fall*(1-k)*.42
        p[3]*=.91+.105*cos(29*a+5*k)+.1*sin(17*a+2*k)
    m.loft('hairDark',[(.065+.105*sin(i/17*1.56),.104*cos(i/17*1.56),.128*cos(i/17*1.56),-.017) for i in range(18)],hair,72)
    rng=random.Random(243)
    for j in range(28):
        a=j*tau/28;u=sin(a);v=cos(a)
        points=[];front=max(0,v);back=max(0,-v)
        line=.063-(1-clamp((v-.09)/.65))*(.062+back*.078)
        for k in range(7):
            t=k/6
            b=a-.26*(1-t)*front+.04*cos(4*t+j)
            r=sin(t*1.68)
            x=sin(b)*r*.105-(1-t)*.021
            y=line+(.159-line)*cos(t*1.51)
            z=cos(b)*r*.122-.019
            if v<.4:
                y+=.043*(1-t)*t;z-=.044*t*t
            if v>.35:y+=.015*sin(t*pi)+.013*u*t*t
            if style==1 and v<.47:
                y-=t**5*(.13+.16*back+.031*sin(j*3));z-=t**2*.045
            if style==2 and v<.25:
                z-=.049*sin(t*pi);y+=.038*sin(t*pi)
            if style==0:
                x+=.023*sin(pi*t)-.021*t*t*front
                y+=.019*sin(t*pi)*front-.014*t*t*cos(j*2.7)
            w=(.012+.006*rng.random())*(.44+sin(pi*t)**.48)
            points.append((x,y,z,w if k<6 else .0012,.7+.36*sin(pi*t)))
        m.trace('hair' if j%4 else 'hairDark',points,flat=.69,n=10,smooth=2,guide=(u,.15,v),flutes=4)
        if j%2==0:
            streak=[(x+u*r*.59,y+r*.48,z+v*r*.57,.0017 if i not in (0,5) else .0003,.74) for i,(x,y,z,r,_) in enumerate(points[1:])]
            m.trace('hairEdge',streak,n=4,smooth=2)
    if style==0:
        for i in range(12):
            u=i/11
            m.trace('hair' if i%3 else 'hairDark',[(.063,.104,-.041+u*.104,.009),(.049-u*.04,.158-u*.018,.033+u*.045,.019),(-.012,.179-u*.05,.039+u*.064,.019),(-.062,.147-u*.06,.043+u*.067,.015),(-.101+.035*u,.076-.037*u,.033+.053*u,.001)],flat=.66,n=10,smooth=3,guide=(0,.7,.7),flutes=4)
    if style==2:
        m.oval('hair',0,.118,-.142,.07,.066,.071,n=20)
        m.band('hide',.104,.064,.066,.018,-.146,n=18)
        for i in range(12):
            a=tau*i/12
            m.trace('hair' if i%2 else 'hairDark',[(.024*sin(a),.138,-.17,.017),(.03*sin(a),.056,-.193+.036*cos(a),.02),(.022*sin(a)-.011,-.079,-.219+.037*cos(a),.017),(.016*sin(a)+.008,-.199+.02*cos(3*a),-.235+.021*cos(a),.012),(.011*sin(a)+.021,-.245+.037*sin(i*7),-.218+.016*cos(a),.001)],flat=.72,n=8,smooth=3)
    m.finish()
for dwarf in (False,True):
    m=Form('Braids' if dwarf else 'Salt beard')
    for j in range(-19,20):
        u=j/19;a=abs(u);x=.093*sin(1.43*u);z=.111-.091*a**2
        y=-.083+.103*a**3;length=(.156 if dwarf else .05)+.031*a**3+.007*sin(j*6.92)+.002*cos(j*3.1)
        shade=.72+.23*cos(2.4*j)
        m.trace('hairDark' if j%4==0 else 'hair',[(x,y,z,.009,shade),(x*1.015,y-.018,z+.004,.010,shade+.38),
          (x*.95,y-length*.66,z+.004,.008,shade+.16),(x*(.58 if dwarf else .78),y-length-.005*cos(7*j),z+(.046 if dwarf else .005),.0004)],n=7,flat=1.03,smooth=2,flutes=3)
    for s in (-1,1):
        m.trace('hairDark',[(0,-.061,.115,.007),(.014*s,-.058,.114,.008),(.032*s,-.064,.108,.009),(.047*s,-.083,.1,.009),(.054*s,-.095,.094,.001)],n=11,smooth=3,flutes=4)
        if dwarf:
            for j in range(10):
                m.oval('hair',s*(.041+.01*sin(j*3)),-.105-j*.016,.132+.002*j,.019,.019,.02,s*.35,n=9)
            m.band('brass',-.237,.027,.028,.022,.15,s*.042,12)
    m.finish()

# The wrist is the local origin. The prop axis runs through the curled fingers.
for closed in (False,True):
    m=Form('Grasp' if closed else 'Rest')
    m.loft('skin',[
        (-.099,.009,.023,.017,-.008,.77),(-.088,.023,.047,.016,-.009,.99),
        (-.073,.028,.053,.013,-.009,1.04),(-.052,.029,.056,.011,-.006,.97),
        (-.023,.031,.047,.009,0,.92),(.004,.035,.042,.003,0,.9),(.026,.037,.04,-.003,0,.63)],n=18)
    for i in range(4):
        z=.053-i*.024
        l=[.96,1,.95,.79][i];r=.0136*l**.5
        if closed:
            path=[(-.014,-.068,z,r*1.22),(-.011,-.09,z,r*1.1),(.001,-.105,z,r),(.026,-.108,z-.002,r),
                  (.046,-.094,z-.004,r*.94),(.047,-.075,z-.004,r*.88),(.037,-.063,z-.002,r*.78),(.03,-.06,z,.001)]
            m.oval('cheek',.056,-.074,z-.004,.0015,.008,.006,n=8,shade=1.19)
        else:
            path=[(-.014,-.068,z,r*1.2),(-.009,-.092,z,r*1.07),(-.005,-.098-l*.028,z+r*.11,r),
                  (.008,-.103-l*.044,z-.002,r*.89),(.021+.005*i,-.102-l*.059+i*.004,z-.005,r*.83),
                  (.033+.005*i,-.107-l*.057+i*.004,z-.005,r*.6),(.037+.005*i,-.104-l*.058+i*.004,z-.005,.001)]
        m.trace('skin',path,n=9,smooth=2)
        m.oval('skin',-.022,-.076,z,.012,.014,.013,n=8,shade=.95)
        m.trace('skin',[(-.03,-.075,z,.003),(-.033,-.051,z*.72,.003),(-.031,-.018,z*.48,.001)],n=5,smooth=1)
    if closed:
        thumb=[(.006,-.021,.031,.023),(.022,-.027,.058,.022),(.047,-.042,.061,.018),(.064,-.064,.049,.016),(.064,-.083,.033,.014),(.06,-.088,.025,.002)]
    else:
        thumb=[(.006,-.021,.031,.023),(.023,-.026,.053,.021),(.037,-.04,.069,.018),(.043,-.063,.074,.014),(.05,-.081,.068,.011),(.051,-.085,.065,.001)]
    m.trace('skin',thumb,n=11,smooth=3)
    m.finish()

# Tapering guard, fuller, darker tang and blade bevels on a separate material.
for fine in [False,True]:
    m=Form('Ward' if fine else 'Wayfarer')
    h=1.078 if fine else .91;metal='steel' if fine else 'old'
    m.band('wax',-.01,.024,.024,.245,n=14)
    for i in range(11):
        m.band('hide' if fine else 'suede',-.112+.019*i,.025,.026,.018,n=12)
    for y in [-.129,.097]:
        m.band('brass' if fine else 'iron',y,.031,.031,.024,n=12)
    m.oval(metal,0,-.16,0,.03,.044,.043,n=12)
    m.band('brass' if fine else 'iron',-.169,.032,.043,.012,n=12)
    for s in [-1,1]:
        m.trace(metal,[(0,.13,0,.037),(0,.128,.061*s,.024),(0,.111,.135*s,.014),(0,.095,.171*s,.017),(0,.091,.181*s,.002)],n=9,flat=.88,smooth=2,guide=(1,0,0))
        m.oval('brass' if fine else 'silver',0,.106,.157*s,.017,.017,.021,n=10)
        m.oval('brass' if fine else 'iron',s*.026,.126,0,.016,.034,.035,n=10)
        if fine:m.oval('enamel',s*.039,.126,0,.007,.022,.021,n=10)
    blade=[(.139,1),(.186,1.09),(.245,.95),(.41,.90),(.62,.85),(.805,.73),(.899,.52),(1,.007)]
    for s in [-1,1]:
        for edge in [-1,1]:
            for col,points in [(metal,[(0,.008),(.19,.012),(.32,.016),(.72,.012)]),('edge' if fine else 'silver',[(.72,.012),(.96,.002),(1,.0003)])]:
                rows=[]
                for i,(y,w) in enumerate(blade):
                    off=(.0023 if not fine else 0)*sin(2*i+edge)
                    ring=[((s*x*w,.139+(y-.139)*(h-.139)/.861,edge*width*(.044*w+off)),(.77 if fine else .68)+.17*edge+.08*sin(i*3)+.19*x/.016) for width,x in points]
                    rows.append(ring if s*edge<0 else ring[::-1])
                m.rows(col,rows,False)
    m.finish()
for fine in [False,True]:
    m=Form('Long sheath' if fine else 'Sheath')
    h=1.078 if fine else .91
    m.loft('hide',[(.154,.025,.057),(.175,.027,.059),(.36,.024,.052),(h*.86,.022,.042),(h,.019,.019),(h+.025,.003,.003)],n=18)
    for y in [.174,.236,h-.04]:
        m.band('brass' if fine else 'suede',y,.031,.062 if y<.7 else .036,.021,n=16)
    m.trace('rim',[(.026,.19,0),(.026,.38,0),(.019,h-.04,0)],.003,n=6)
    m.finish()
m=Form("Yew")
m.band('hide',0,.023,.026,.192,n=12)
for side in [-1,1]:
    m.trace('oak',[(0,0,0,.021),(0,.179*side,.019,.033),(0,.38*side,-.011,.023),(0,.592*side,-.145,.014),(0,.704*side,-.174,.011),(0,.753*side,-.14,.005)],n=10,smooth=4,flat=1.18,flutes=3)
    m.trace('rim',[(0,.119*side,.041,.005),(0,.36*side,.017,.006),(0,.594*side,-.129,.004),(0,.712*side,-.163,.001)],smooth=4)
    for y,z in [(.102,.01),(.134,.016),(.68,-.17),(.714,-.17)]:m.band('cord',side*y,.016 if y>.4 else .032,.017 if y>.4 else .035,.014,z,n=12)
m.finish()
m=Form("Quiver")
m.loft('hide',[(0,.054,.047),(.031,.075,.061),(.39,.085,.064),(.55,.104,.083)],n=18)
for y in [.035,.13,.42,.531]:
    w=.075+.048*y
    m.band('suede',y,w+.005,w*.819,.033)
    m.band('brass',y+.014,w+.006,w*.825,.004)
for i in range(9):
    a=2.4*i;u=sin(a)*.066;v=cos(a)*.05
    h=.717+.063*sin(i*7.31)
    m.trace('oak',[(0,.19,0,.006),(u,.58,v,.006),(u*1.28,h,v*1.22,.005)],n=6)
    for s in [-1,1]:m.oval('white' if i%3 else 'red',u*1.25+s*.008,h-.051,v*1.215,.008,.047,.004,-.14*s,n=8)
m.finish()
m=Form("Reed")
m.trace('hemp',[(0,0,0),(0,0,.83)],.0055,n=8)
for s in [-1,1]:m.oval('white',s*.009,0,.061,.011,.003,.055,n=9)
m.trace('iron',[(0,0,.817,.009),(0,0,.838,.019),(0,0,.89,.0005)],n=6,flat=.4)
m.finish()

# Travelling clothes. Soft folded linen under a cross belt and a patched hem.
def fold(p,u,v,a,j):
    y=p[1]
    amp=.003+.005*gauss(y,.97,.16)+.003*gauss(y,1.31,.17)
    rib=sin(a*14+sin(y*14+a*3))+.42*sin(a*22-3*y)
    drape=sin(y*63+4*u+cos(6*a))*gauss(y,1.114,.105)
    p[0]+=u*(amp*rib+.004*drape)
    p[2]+=v*(amp*rib+.006*drape)
    p[1]+=.012*sin(3*a)*gauss(y,.73,.11)+.004*sin(12*a+y*4)
    p[3]*=.945+.09*rib+.092*drape-.14*gauss(abs(u),.94,.13)
m=Form("Waycoat")
m.loft('skin',[(1.417,.141,.112),(1.541,.093,.092,-.005),(1.618,.068,.075,-.006),(1.713,.074,.071,.006)],n=28)
shape=[(.747,.268,.195),(.756,.269,.191),(.83,.263,.182),(.93,.235,.164),(.992,.183,.141),
       (1.043,.164,.124),(1.08,.177,.127),(1.114,.184,.128),(1.174,.177,.122),(1.265,.193,.131),
       (1.35,.221,.142),(1.418,.236,.137),(1.467,.239,.123),(1.496,.208,.114),(1.533,.139,.103),(1.553,.086,.092)]
m.loft('cloth',[interpol(shape,.747+.806*j/53) for j in range(54)],fold,58)
for i in [-1,1]:
    m.trace('seam',[(i*.017,1.344,.144,.004),(i*.019,1.412,.144,.006),(i*.052,1.497,.118,.008),(i*.101,1.535,.039,.006)],flat=.57,n=7,smooth=3)
    for j in range(4):
        y=1.36+j*.026
        m.trace('hemp',[(i*.018,y,.147,.0022),(-i*.021,y+.022,.15,.0022)],smooth=1,n=5)
    # Back yoke and seam on the shoulder
    m.trace('seam',[(0,1.31,-.137,.005),(i*.114,1.345,-.133,.005),(i*.185,1.39,-.097,.005),(i*.209,1.472,-.048,.005)],n=6)
    for j in range(14):
        x=j*.011
        m.trace('stitch',[(i*x,1.31+.35*x,-.143+.17*x,.0014),(i*(x+.006),1.312+.35*x,-.142+.17*x,.0014)],n=4,smooth=1)
    for j in range(8):
        x=i*(.033+j*.019)
        z=-.162*sqrt(1-(x/.232)**2)
        m.trace('stitch',[(x,.784,z-.008,.0017),(x+.009,.784,z-.007,.0016)],n=4,smooth=1)
for k in range(3):
    def collar(p,x,z,a,j):
        p[1]-=.033*max(z,0)+.006*sin(4*a);p[2]+=.004*sin(3*a)
    m.loft('shirt' if k!=1 else 'seam',[(1.506+.022*k,.13-k*.009,.116-k*.009),(1.52+.022*k,.131-k*.01,.122-k*.011),(1.547+.022*k,.119-k*.01,.116-k*.009)],collar,38)
m.finish()
m=Form('Harness')
m.band('hide',1.015,.198,.151,.097,n=36)
for y in [.976,1.055]:m.band('rim',y,.202,.155,.007,n=36)
for z in [1,-1]:
    path=[(-.168,1.526,.054*z),(-.151,1.453,.118*z),(-.094,1.35,.151*z),(-.009,1.244,.151*z),(.078,1.139,.137*z),(.167,1.018,.081*z)]
    m.trace('hide',path,.033,.23,n=14,smooth=4,guide=(0,0,z))
    for sign in [-1,1]:
        pts=[(x+.023*sign,y+.011*sign,v+.006*z,.0027) for x,y,v in path]
        m.trace('suede',pts,n=6,smooth=3)
m.trace('hide',[(-.151,1.453,.118),(-.167,1.524,.064),(-.168,1.538,0),(-.167,1.523,-.064),(-.151,1.453,-.118)],.032,.32,n=12,smooth=4,guide=(0,1,1))
def buckle(x,y,z,w,h,ang=0):
    def pt(i,j):return (x+w*i*cos(ang)-h*j*sin(ang),y+w*i*sin(ang)+h*j*cos(ang),z,.0053)
    m.trace('brass',[pt(i,j) for i,j in [(-1,-1),(-1,.98),(.98,1),(1,-1),(-1,-1)]],n=8,smooth=1)
    m.trace('brass',[pt(-1,0),pt(.22,0)],n=6,smooth=1)
buckle(-.009,1.018,.158,.046,.032)
buckle(-.085,1.343,.161,.032,.019,.653)
for i in [-1,1]:
    m.band('suede',1.015,.018,.018,.109,.131,.094*i,n=9)
    for j in range(3):m.oval('brass',i*(.061+j*.026),1.017,-.15+.009*j,.005,.006,.003,n=7)
m.oval('hide',.181,.946,.08,.094,.093,.068,-.21,n=19)
m.oval('suede',.183,.986,.103,.096,.053,.064,-.09,n=16)
m.trace('wax',[(.183,1.02,.16),(.176,.947,.173),(.172,.911,.144)],.017,.23,n=8)
m.oval('brass',.177,.949,.176,.01,.01,.006,n=9)
m.oval('suede',-.181,.982,-.096,.074,.077,.061,n=16)
m.trace('dark',[(-.264,.991,-.116),(-.211,.97,-.167),(-.151,.97,-.164),(-.116,.991,-.124)],.006,n=7)
m.finish()
m=Form("Sleeve")
def crease(p,u,v,a,j):
    y=p[1];t=sin(a*11+y*7)+.5*sin(a*19-y*9)+.77*sin(y*55+a*2)
    p[0]+=u*.0035*t;p[2]+=v*.003*t;p[3]*=.951+.117*t
m.loft('cloth',[(-.246,.077,.084),(-.227,.092,.093),(-.199,.091,.103),(-.178,.083,.086),(-.15,.095,.104),(-.133,.092,.089),(-.105,.096,.105),(-.063,.089,.092),(-.03,.099,.098),(.013,.094,.1),(.054,.082,.084),(.084,.046,.052),(.095,.004,.006)],crease,32)
for j in range(3):
    m.band('seam' if j==1 else 'cloth',-.25+.015*j,.093+.004*sin(j),.095+.005*sin(j),.022,n=23)
m.loft('skin',[(-.56,.035,.038,.06),(-.521,.036,.041,.046),(-.477,.044,.046,.031),(-.437,.055,.06,.02),
           (-.397,.062,.066,.013),(-.353,.065,.067,.002),(-.329,.061,.061,-.008),(-.311,.062,.061,-.006),(-.28,.061,.072,.005),(-.212,.071,.078,.007)],n=25)
m.loft('hide',[(-.565,.041,.043,.063),(-.511,.046,.049,.043),(-.429,.063,.065,.022),(-.405,.065,.069,.018)],n=19)
for y,r,z in [(-.55,.049,.059),(-.51,.053,.046),(-.435,.069,.022),(-.408,.071,.018)]:
    m.band('suede',y,r,r+.003,.021,z,n=20)
    m.band('rim',y+.009,r+.002,r+.004,.004,z,n=20)
for i in range(4):
    y=-.532+i*.029
    m.oval('brass',-.053-i*.005,y,.04,.004,.005,.005,n=7)
m.finish()
m=Form("Boots")
def pants(p,u,v,a,j):
    y=p[1];f=sin(a*5-y*23)*.51+sin(y*68+u*5-2*v)
    p[0]+=.004*u*f;p[2]+=.007*f*v;p[3]*=.95+.128*f
m.loft("wool",[(-.594,.068,.067),(-.527,.084,.085),(-.481,.088,.087),(-.461,.091,.087),(-.442,.081,.099,.011),(-.415,.088,.096,.011),(-.392,.083,.094),(-.373,.093,.099),(-.347,.081,.095),(-.316,.088,.095),(-.283,.09,.107),(-.229,.094,.101),(-.174,.102,.112),(-.108,.116,.122),(-.034,.096,.108),(.026,.081,.09)],pants,29)
m.loft('hide',[(-.916,.089,.147,.052),(-.89,.089,.156,.06),(-.86,.091,.149,.059),(-.836,.08,.116,.032),(-.804,.073,.089,.008),(-.763,.071,.084),(-.734,.079,.081),
    (-.7,.075,.075),(-.61,.086,.091),(-.538,.099,.098),(-.498,.101,.099)],n=25)
m.band('dark',-.918,.093,.166,.043,.06,n=24)
m.band('rim',-.903,.093,.165,.009,.06,n=24)
m.oval('wax',0,-.872,.128,.088,.043,.096,n=18)
m.band('suede',-.512,.108,.107,.049,n=24)
m.band('rim',-.496,.108,.107,.009,n=24)
m.band('dark',-.787,.079,.094,.029,.007,n=22)
for j in range(3):
    start=-.768+j*.075
    pts=[]
    for i in range(23):
        a=i/22*tau
        q=.08+.007*j
        pts.append((q*sin(a),start+.076*i/22,(q+.012)*cos(a),.011))
    m.trace('suede',pts,n=6,smooth=1,flat=.48)
m.oval('brass',-.086,-.787,.007,.008,.014,.017,n=9)
m.finish()
# Reinforced leather equipment earned in the village.
m=Form('Brigandine')
m.loft('wax',[(1.065,.19,.146),(1.188,.192,.144),(1.304,.22,.151),(1.381,.238,.162),(1.46,.242,.159),(1.53,.174,.119),(1.561,.12,.099)],n=34)
for s in [-1,1]:
    for j in range(4):
        y=1.059+.074*j;w=.214+.01*j
        m.trace('hide' if j%2 else 'suede',[(s*w*.84,y+.043,-.092,.061),(s*w,y,.005,.062),(s*w*.78,y,.113,.057),(s*.039,y+.018,.158,.043)],flat=.329,n=11,smooth=3)
        for i in [.06,.12]:m.oval('brass',s*i,y+.014,.167 if i==.06 else .157,.005,.005,.005,n=7)
    for j in range(2):
        m.trace('iron' if j else 'blue',[(s*.129,1.472+j*.04,-.079,.066),(s*.207,1.448+j*.041,-.015,.112),(s*.231,1.462+j*.038,.067,.094),(s*.144,1.44+j*.033,.126,.055)],n=12,flat=.58,smooth=3)
    m.trace('brass',[(s*.11,1.508,.138,.006),(s*.154,1.475,.164,.008),(s*.26,1.446,.129,.007)],n=7)
m.finish()

# Blender computes the final split topology, smooth normals and indexed triangles.
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
def packed(obj):
    evaluated=obj.evaluated_get(dg)
    mesh=evaluated.to_mesh(preserve_all_data_layers=True,depsgraph=dg)
    mesh.calc_loop_triangles()
    ao=mesh.attributes['Pigment'].data
    ink=mesh.attributes['Palette'].data
    assert len(mesh.vertices)<65536
    buffer=bytearray(struct.pack("<I",len(mesh.vertices)))
    for i,vert in enumerate(mesh.vertices):
        x,y,z=vert.co;nx,ny,nz=vert.normal
        buffer+=struct.pack("<hhhbbbBB",round(10000*x),round(10000*z),-round(10000*y),
          round(nx*127),round(nz*127),-round(ny*127),ink[i].value, min(255,max(0,round(ao[i].value*145))))
    for tri in mesh.loop_triangles:buffer+=struct.pack("<HHH",*tri.vertices)
    evaluated.to_mesh_clear()
    return base64.b64encode(buffer).decode('ascii')
data={k:packed(obj) for k,obj in parts.items()}
output=ROOT/'game'/'atelier-data.js'
with output.open('w',encoding='utf-8',newline='\n') as f:
    f.write("// Generated by Blender from assets/actors.py. Do not edit by hand.\n")
    f.write("export const swatches="+json.dumps(palette)+";\nexport const meshes={\n")
    for k,v in data.items():
        f.write(json.dumps(k)+":\n")
        for j in range(0,len(v),1536):
            f.write(" '"+v[j:j+1536]+("' +\n" if j+1536<len(v) else "',\n"))
    f.write("};\n")
print("Packed",len(data),"parts",sum(len(me.data.vertices) for me in parts.values()),"vertices",output.stat().st_size,"bytes")
library.hide_render=True
library.hide_viewport=True

# A linked, editable outfit on the workbench, separate from the mesh library.
def place(name,at=(0,0,0),parent=None,angle=(0,0,0),scale=(1,1,1)):
    ob=parts[name].copy() if name in parts else bpy.data.objects.new(name,None)
    hero.objects.link(ob)
    ob.parent=parent;ob.location=world(at)
    ob.rotation_euler=world(angle);ob.scale=(scale[0],scale[2],scale[1])
    if ob.type=='EMPTY':
        ob.empty_display_size=.052
    return ob
body=place('Root')
torso=place('Spine',parent=body)
head=place('Angular',(0,1.743,.021),torso)
for n in ('Ears','Windswept','Salt beard'):place(n,parent=head)
for n in ('Waycoat','Harness'):
    if n in parts:place(n,parent=torso)
for side in [-1,1]:
    flip=(1,1,1) if side==-1 else (-1,1,1)
    if 'Sleeve' in parts:place('Sleeve',(.224*side,1.429,0),torso,(-.071,0,.112*side),flip)
    if 'Boots' in parts:place('Boots',(.114*side,.945,0),body,(-.01,side*.09,side*.077),flip)
    palm=place('Grasp' if side<0 else 'Rest',(.304*side,.88,.097),torso,(.265 if side<0 else -.14,0,.12*side),flip)
    if side<0:place('Wayfarer',(.019,-.082,.017),palm,(pi/2,0,0))
for i,k in enumerate(['Ward','Yew','Quiver','Reed']):
    place(k,(1.19+i*.353,.79 if k!='Quiver' else .39,0),body,(0,.42,0) if k!='Reed' else (-pi*.5,0,0))
sc.world=bpy.data.worlds.new("Charcoal")
sc.world.color=(.033,.046,.069)
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':
        sp=area.spaces.active;sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL';sp.shading.show_cavity=True
        sp.region_3d.view_distance=3.12;sp.region_3d.view_location=(.37,0,1)
        sp.region_3d.view_rotation=Euler((1.474,0,-.36),'XYZ').to_quaternion()
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets'/'Polaris.blend'),compress=True)
