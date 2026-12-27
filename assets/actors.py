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
 "plateCap":"6c777c","plates":"808183","worn":"795b48","quilt":"7a7263","lamb":"b19773","pelt":"554737",
 "plait":"dec49d","fray":"71604b","indigo":"314451","linen":"cfbc93","trim":"9d7042","gore":"6c2d22",
 "leaf":"687e39","stalk":"718546","lilac":"b0a7d0",
 "flesh":"b77951","lash":"291815","waterline":"864433","madder":"691d1b","north":"892922","pattern":"ead6ab","bone":"cdb583","pitch":"2d2323",
 "skin":"b77951","cheek":"ad654b","lip":"834839","tooth":"d0b596","crease":"4c2822","brow":"301d17",
 "eyes":"c8bba4","iris":"4e7567","irisDark":"142325","spark":"fff8df","mouth":"3a231f",
 "hair":"593220","hairEdge":"8c5534","hairDark":"321d17","pupil":"100f11","stubble":"49291e",
 "cloth":"385367","seam":"778997","shirt":"827564","stitch":"bba078","hemp":"977854",
 "wool":"493f37","suede":"67412b","hide":"492a1c","wax":"38241b","dark":"241b18","rim":"965f36",
 "old":"63564c","brass":"a7793e","verdigris":"538579","silver":"aeac9e","steel":"7a8588",
 "edge":"c4cbd0","blue":"516370","iron":"44484b","oak":"78462a","cord":"dac098","fawn":"9d663b",
 "fur":"5b483c","white":"e2d5be","red":"723431","enamel":"30737c","dead":"8a8778","nail":"ad7865","mail":"908e84",
}
names=list(palette)
def color(hex):
    return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])
def world(p):return (p[0],-p[2],p[1])
mats={}
for k,v in palette.items():
    mat=bpy.data.materials.new(k)
    mat.diffuse_color=(*color(v),1)
    mat.metallic=.63 if k in ['steel','edge','brass','iron','silver','blue','plates','worn'] else 0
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
def module(name):
    file=ROOT/'assets'/name
    exec(compile(file.read_text(encoding="utf-8"),str(file),'exec'),globals())

module("heads.py")

module('equipment.py')
for fine in [False,True]:
    m=Form('Long sheath' if fine else 'Sheath')
    h=1.029 if fine else .913
    m.loft('hide',[(.154,.025,.057),(.175,.027,.059),(.36,.024,.052),(h*.86,.022,.042),(h,.019,.019),(h+.025,.003,.003)],n=18)
    for y in [.174,.236,h-.04]:
        m.band('brass' if fine else 'suede',y,.031,.062 if y<.7 else .036,.021,n=16)
    m.trace('rim',[(.026,.19,0),(.026,.38,0),(.019,h-.04,0)],.003,n=6)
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
m.trace('oak',[(0,0,.001),(0,0,.816)],.00465,n=16)
m.trace('bone',[(0,0,0,.0056),(0,0,.013,.005),(0,0,.019,.0046)],n=12)
for sign in [-1,1]:
    m.trace('bone',[(0,.0036*sign,-.005),(0,.003*sign,.005)],.002,n=6)
for i in range(3):
    a=tau*i/3+.26
    u=sin(a);v=cos(a)
    for j in range(12):
        z=.036+j*.0082
        w=.01+.004*cos((j-4)*.24)
        points=[(.0037,z,.45),(.0037,z+.009,.87),(w,z-.008,1.24),(w,z-.016,.82)]
        m.rows('white' if i else 'red',[[((u*d+v*x,v*d-u*x,b),h) for d,b,h in points] for x in [-.00075,.00075]])
for start in [.02,.129,.791]:
    for j in range(7):
        z=start+j*.0014
        m.trace('cord' if j in (0,5) else 'hide',[(0,0,z),(0,0,z+.00137)],.0052,n=10)
m.trace('iron',[(0,0,.801,.005),(0,0,.82,.0076),(0,0,.823,.019),(0,0,.883,.00018)],n=8,flat=.315)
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
# The collar surrounds the continuous neck in masks.py.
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
m.finish()
m=Form("Boots")
def pants(p,u,v,a,j):
    y=p[1];f=sin(a*5-y*23)*.51+sin(y*68+u*5-2*v)
    p[0]+=.004*u*f;p[2]+=.007*f*v;p[3]*=.95+.128*f
m.loft("wool",[(-.594,.068,.067),(-.527,.084,.085),(-.481,.088,.087),(-.461,.091,.087),(-.442,.081,.099,.011),(-.415,.088,.096,.011),(-.392,.083,.094),(-.373,.093,.099),(-.347,.081,.095),(-.316,.088,.095),(-.283,.09,.107),(-.229,.094,.101),(-.174,.102,.112),(-.108,.116,.122),(-.034,.096,.108),(.026,.081,.09)],pants,29)
m.loft('hide',[(-.916,.089,.147,.052),(-.89,.089,.156,.06),(-.86,.091,.149,.059),(-.836,.08,.116,.032),(-.804,.073,.089,.008),(-.763,.071,.084),(-.734,.079,.081),
    (-.7,.075,.075),(-.61,.086,.091),(-.538,.099,.098),(-.498,.101,.099)],n=25)
m.band('dark',-.926,.093,.166,.052,.06,n=24)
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
        q=.087+.007*j
        pts.append((q*sin(a),start+.076*i/22,(q+.012)*cos(a),.011))
    m.trace('suede',pts,n=6,smooth=1,flat=.48)
m.oval('brass',-.086,-.787,.007,.008,.014,.017,n=9)
m.finish()
# Homespun shoulder wrap. A double draw across the breast, a riveted brooch
# at the pin and ragged ends stiffened by a narrow woven selvage.
m=Form('Madder')
def neckband(p,u,v,a,j):
    t=j/18
    lift=clamp(1.0-t)
    front=max(0,v);back=max(0,-v)
    r=sin(a*8+t*4)+.44*sin(a*13+t*7)
    folds=sin(21*t+2.3*u+v)+.43*sin(35*t+u*5-3*v)
    p[0]+=u*(.004*r+.005*folds)
    p[1]+=lift*(-.071*front-.044*back+.038*u)+.009*sin(a*3+2*t)+.0065*folds-.027*t**3
    p[2]+=v*(.011*folds+.006*r+.015*front)
    p[0]*=1.018
    p[2]*=1.026
    p[1]=1.458+(p[1]-1.458)*.949-.009*front*t*t
    p[3]*=.88+.094*r+.183*folds+.09*v
profile=[(1.432,.232,.156),(1.444,.248,.16),(1.464,.219,.156),(1.481,.216,.147),
    (1.496,.196,.146),(1.512,.211,.144),(1.531,.167,.135),(1.553,.142,.133),
    (1.579,.144,.123),(1.593,.124,.119),(1.605,.123,.114),(1.622,.108,.103),
    (1.633,.094,.1),(1.639,.067,.077)]
m.loft('madder',[interpol(profile,1.432+.207*j/18) for j in range(19)],neckband,74)
for j in range(2):
    def drawn(p,u,v,a,k):
        p[1]-=max(0,v)*(.071+.007*j)+.054*max(0,-v)-u*(.023-.021*j)
        p[1]+=.011*cos(3*a+j)+.005*sin(a*7)
        p[2]+=v*.019*max(0,v)
        p[3]*=.73+.22*v+.084*cos(13*a)
    y=1.497+j*.043;w=.225-j*.04;d=.177-j*.029
    m.loft('north' if j==0 else 'madder',[(y-.039,w*.58,d*.57,0,0,.48),(y-.035,w*.977,d*.976,0,0,.66),(y-.016,w,d,0,0,1.1),(y+.006,w,d,0,0,1.02),(y+.031,w*.91,d*.95,0,0,.92),(y+.036,w*.74,d*.77,0,0,.62),(y+.033,w*.48,d*.56,0,0,.44)],drawn,65)
    m.loft('pattern' if not j else 'north',[(y-.031,w*.99,d*.999),(y-.015,w*1.017,d*1.028)],drawn,65)
# A plain blackened ring holds a pin in the shape of the north star.
cx,cy,cz=-.144,1.419,.144
for i in [1,-1]:
    m.trace('wax',[(cx+i*.045,cy+.033,.091),(cx+i*.035,cy+.031,.154),(cx+i*.007,cy-.024,.157)],.013,flat=.38)
for k in range(2):
    path=[]
    for i in range(28):
        a=tau*i/27
        r=.034-k*.007
        path.append((cx+r*cos(a),cy+r*sin(a),cz+.024+.004*sin(a*2),.0046-k*.0021))
    m.trace('old' if not k else 'brass',path,n=6,smooth=1)
m.trace('brass',[(cx+.026,cy+.043,cz+.03),(cx-.026,cy-.049,cz+.027)],.0037,smooth=1)
m.oval('silver',cx+.02,cy+.037,cz+.03,.008,.01,.006,n=12)
m.finish()
m=Form('Ends')
rng=random.Random(222)
for layer in [0,1]:
    def thread(u,t):
        x=-.115-.048*sin(1.56*t)+layer*(.081+.033*t)
        y=1.531-(.586+layer*.18)*t
        z=-.074-.125*sin(min(1,t*4.4)*1.57)-.095*t*t-.033*layer
        width=.076+.039*sin(t*4.15)+.018*sin(t*13.)
        x+=u*width*.72+.017*sin(6*t+u)
        y+=.029*u-.023*sin(5*u+layer*.45)-t**10*(.016*sin(u*15.)+.03*cos(7*u))
        z+=.018*cos(4*u+2*t)+.017*cos(t*9.-layer)+.02*u
        return x,y,z
    rows=[]
    for i in range(29):
        t=i/28;row=[]
        for j in range(14):
            u=(j/13)*2-1
            row.append((thread(u,t),.79+.18*cos(4*u+2*t)+.13*sin(6*t)+.051*cos(13.*u)))
        rows.append(row)
    m.rows('madder' if layer else 'north',rows,False)
    for u in [-.93,.89]:
        path=[(*thread(u,t/24),.0025) for t in range(25)]
        m.trace('north' if layer else 'rim',path,n=4,smooth=1)
    for i in range(21):
        u=(i/20)*2-1
        x,y,z=thread(u,.98);x2,y2,z2=thread(u,1)
        m.trace('madder' if i%4 else 'north',[(x,y,z,.003),(x2,y2,z2,.003),
          (x2+.008*sin(i),y2-rng.uniform(.012,.065),z2-.008,.00047)],n=4,smooth=1)
    for t in [.783,.832]:
        path=[]
        for i in range(12):
            u=(i/11)*1.8-.9;x,y,z=thread(u,t)
            path.append((x,y,z-.003,.0022))
        m.trace('stitch',path,n=5,smooth=2)
m.finish()

# A second layer of patched linen, edging and toggles. The folds hang loose
# below the frame belt. The back slit is high enough for a running stride.
m=Form('Border')
def edging(p,u,v,a,j):
    p[1]+=.01*sin(4*a)-.035*max(0,-v)+.011*sin(8*a+.52)
    p[3]*=.89+.117*sin(16*a)+.048*sin(35*a)
    p[0]+=u*.0053*sin(13*a+j*.36);p[2]+=v*.007*sin(15*a+j*.44)
m.loft('shirt',[(.688,.275,.197),(.695,.28,.21),(.733,.273,.197),(.797,.258,.174)],edging,72)
m.loft('cloth',[(.735,.283,.211),(.747,.283,.209),(.782,.272,.206),(.822,.263,.193),(.838,.259,.175)],edging,72)
m.loft('pattern',[(.739,.287,.215),(.769,.284,.214)],edging,72)
for s in [-1,1]:
    m.trace('hemp',[(s*.026,1.36,.15,.0028),(s*.036,1.251,.144,.0045),(s*.049,1.174,.134,.003),(s*.052,1.083,.13,.002)],n=5,smooth=4)
    for j in range(5):
        y=1.098+j*.046;r=.15-.022*cos((y-1.11)*4.7)
        m.trace('stitch',[(s*.022,y,r,.002),(-s*.018,y+.028,r+.006,.002)],n=4,smooth=1)
    for j in range(9):
        x=s*(.088+j*.012)
        z=-.147*sqrt(max(.02,1-(x/.225)**2))
        m.trace('bone',[(x,1.26-.26*abs(x),z,.0016),(x+.008*s,1.257-.26*abs(x),z+.003,.0019)],n=4,smooth=1)
    path=[(.143*s,.975,-.104,.01),(.134*s,.95,-.127,.011),(.126*s,.924,-.157,.01),(.133*s,.878,-.171,.003)]
    m.trace('suede',path,n=8,smooth=3,flat=.46)
m.finish()

# Stitched antler toggles and hide wrappings at the wrist and calf.
m=Form('Cuff')
m.band('shirt',-.268,.082,.084,.062,.007,0,26)
m.band('pattern',-.238,.101,.1,.036,.007,0,26)
# A single fitted piece of saddle leather. All piping, eyelets and the
# broken herringbone stitches reference the same curved surface.
gauntlet=[(-.562,.035,.038,.061),(-.555,.041,.045,.06),(-.525,.043,.049,.05),
          (-.50,.048,.052,.04),(-.471,.054,.056,.031),(-.431,.064,.069,.023),
          (-.403,.069,.074,.014),(-.383,.071,.074,.009),(-.376,.067,.072,.008)]
def cuffpt(a,y,r=0):
    _,w,d,z=interpol(gauntlet,y)
    y+=.005*sin(a*2.0+.41)*(.65+.11*cos(y*31))+.003*sin(a+.7)
    return ((w+r)*sin(a),y,z+(d+r)*cos(a))
def layer(k,spec,n=36):
    rows=[]
    for y,r,tone in spec:
        rows.append([(cuffpt(i*tau/n,y,r),tone*(.96+.05*cos(i*tau/n))) for i in range(n)])
    m.rows(k,rows)
layer('hide',[(-.558,-.018,.21),(-.562,-.003,.41),(-.562,.001,.76),(-.558,.002,1.12),
       (-.554,.002,.81),(-.54,.001,.78),(-.521,0,1.00),(-.511,0,.7),(-.497,0,.91),
       (-.451,0,1.04),(-.418,0,.96),(-.39,.001,.89),(-.381,.002,1.07),
       (-.376,.001,.66),(-.376,-.008,.55),(-.382,-.018,.33)])
for y0,w in [(-.546,.014),(-.401,.011)]:
    layer('wax',[(y0-w,-.002,.36),(y0-w,.002,.62),(y0-w+.002,.0045,1.12),(y0,.005,.85),
       (y0+w-.002,.004,.92),(y0+w,.003,1.33),(y0+w,-.002,.49)])
    for s in [-1,1]:
        y=y0+s*(w-.0041)
        m.trace('rim',[(*cuffpt(i*tau/32,y,.0048),.00121) for i in range(33)],n=6,smooth=1)
    for j in range(26):
        a=j*tau/26
        m.trace('hemp',[(*cuffpt(a,y0-.001,.0052),.00079),(*cuffpt(a+.096,y0+.001,.0054),.00077)],n=4)
# Cross laces on the outside and a blind-tooled spine on the inside.
for s in [-1,1]:
    def eye(z,side,r=0):return cuffpt(-1.38+side*.213,z,r)
    m.trace('dark',[(*eye(-.53+j*.012,s,.0009),.00163) for j in range(11)],n=6,smooth=1)
    for j in range(5):
        y=-.52+.023*j
        x,b,z=eye(y,s,.0014)
        m.oval('old',x,b,z,.0027,.0049,.0049,n=8)
        m.oval('pitch',x-.0016,b,z,.0018,.0031,.0031,n=7)
        if j<4:
            m.trace('suede',[(*eye(y,s,.0036),.00139),(*eye(y+.011,0,.0049+.0015*s),.00211),
                              (*eye(y+.023,-s,.0036),.00139)],n=6,smooth=2)
    m.trace('rim',[(*cuffpt(1.26+s*.47,-.533+i*.013,.0001),.00108) for i in range(11)],n=5,smooth=2)
    for j in range(3):
        y=-.497+j*.033
        path=[(*cuffpt(1.26+s*a,y+b,.00025),.00108) for a,b in [(-.24,-.016),(.24,0),(-.24,.016)]]
        m.trace('suede',path,n=5,smooth=2)
for y in [-.516,-.448,-.427]:
    x,b,z=cuffpt(1.26,y,.0012)
    m.oval('brass',x,b,z,.0024,.0036,.0036,n=7)
m.finish()
m=Form('Legwrap')
for j in range(4):
    y=-.725+j*.061
    q=.088+j*.006
    def wrap(p,u,v,a,k):
        p[1]+=.024*sin(a+.5)+.011*cos(a*3.-j*.43)
        p[3]*=.91+.115*sin(a*6)
    m.loft('shirt' if j%2==0 else 'suede',[(y-.046,q*.94,q*.98),(y-.038,q,q*1.034),(y+.009,q*.99,q*1.05),(y+.023,q*.97,q*1.04)],wrap,25)
for side in [-1,1]:
    pts=[(.088*sin(a*.33),-.78+.019*a,.073*cos(a*.33),.009) for a in range(12)]
    m.trace('hide',[(x*side,y,z,.0082) for x,y,z,r in pts],n=7,smooth=2)
m.band('hide',-.538,.115,.115,.037,n=26)
m.band('hemp',-.56,.112,.112,.009,n=26)
for i in range(6):
    m.trace('wax',[(.052,-.883+i*.015,.172-i*.016),(-.052,-.883+i*.015,.172-i*.016)],.0046,smooth=1,n=6)
m.finish()

module('wardrobe.py')
module('tailoring.py')
module('fieldwork.py')
# Blender computes the final split topology, smooth normals and indexed triangles.
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
def packed(obj):
    evaluated=obj.evaluated_get(dg)
    mesh=evaluated.to_mesh(preserve_all_data_layers=True,depsgraph=dg)
    mesh.calc_loop_triangles()
    ao=mesh.attributes['Pigment'].data
    ink=mesh.attributes['Palette'].data
    atlas=mesh.attributes.get('Atlas')
    lids=mesh.attributes.get('Lids')
    weave=mesh.attributes.get('Weave')
    assert len(mesh.vertices)<65536
    buffer=bytearray(struct.pack("<I",len(mesh.vertices)|(0x80000000 if atlas else 0)|(0x40000000 if weave else 0)))
    for i,vert in enumerate(mesh.vertices):
        x,y,z=vert.co;nx,ny,nz=vert.normal
        buffer+=struct.pack("<hhhbbbBB",round(10000*x),round(10000*z),-round(10000*y),
          round(nx*127),round(nz*127),-round(ny*127),ink[i].value, min(255,max(0,round(ao[i].value*145))))
        if atlas:
            u,v,_=atlas.data[i].vector
            dy,dz,_=lids.data[i].vector
            buffer+=struct.pack("<HHbb",round(65535*clamp(u)),round(65535*clamp(v)),round(10000*dy),round(10000*dz))
        if weave:
            u,v,_=weave.data[i].vector
            buffer+=struct.pack("<HH",round(4096*u),round(4096*v))
    for tri in mesh.loop_triangles:buffer+=struct.pack("<HHH",*tri.vertices)
    evaluated.to_mesh_clear()
    return base64.b64encode(buffer).decode('ascii')
data={k:packed(obj) for k,obj in parts.items()}
import sys
preview='--stage' in sys.argv
stage=ROOT/'artifacts'/'dawn'/'weave'
if preview:stage.mkdir(exist_ok=True,parents=True)
output=(stage if preview else ROOT/'game')/'atelier-data.js'
with output.open('w',encoding='utf-8',newline='\n') as f:
    f.write("// Generated by Blender from assets/actors.py. Do not edit by hand.\n")
    f.write("export const plates="+json.dumps({k:obj['Source'] for k,obj in parts.items() if 'Source' in obj})+";\n")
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
head=place('Angular',(0,1.708,.042),torso,scale=(1.065,)*3)
for n in ('Undercoat','Windswept'):place(n,parent=head)
for n in ('Waycoat','Harness','Border','Madder','Ends'):
    if n in parts:place(n,parent=torso)
# The two editable hands on the workbench use the same XR armature and
# joint poses as the player. Keep them out of the flat clothing export.
from mathutils import Quaternion
with (ROOT/'game'/'hands-data.js').open(encoding='utf-8') as fp:
    fp.readline();fp.readline()
    pose_lib=json.loads(fp.readline().split('=',1)[1].strip().rstrip(';'))
with bpy.data.libraries.load(str(ROOT/'assets'/'rigs'/'xr'/'hand_r.blend'),link=False) as (src,read):
    read.objects=['Armature','mesh_Hand_Nails_R']
def xr_workbench(palm,side):
    rig,mesh=[o.copy() for o in read.objects]
    for o in (rig,mesh):hero.objects.link(o)
    rig.parent=palm
    rig.data=rig.data.copy()
    mesh.parent=rig
    mesh.modifiers[0].object=rig
    mesh.data=mesh.data.copy()
    mesh.data.materials.clear();mesh.data.materials.append(mats['skin'])
    rig.scale=(1 if side>0 else -1,1,1)
    rig.rotation_mode='QUATERNION'
    rig.rotation_quaternion=Quaternion((1,0,0),-pi/2)
    if side<0:
        q=Vector((.098,.306,1)).normalized().rotation_difference(Vector((0,0,1)))
        rig.rotation_quaternion=rig.rotation_quaternion @ q
    for b,a in zip(rig.pose.bones,pose_lib['sword' if side<0 else 'loose']):
        b.rotation_mode='QUATERNION'
        basis=b.bone.matrix_local if not b.parent else b.parent.bone.matrix_local.inverted() @ b.bone.matrix_local
        b.rotation_quaternion=basis.to_quaternion().inverted() @ Quaternion(a)
    rig.show_in_front=False
    rig.hide_set(True)
for side in [-1,1]:
    flip=(1,1,1) if side==-1 else (-1,1,1)
    if 'Sleeve' in parts:place('Sleeve',(.19*side,1.437,0),torso,(-.071,0,.112*side),flip)
    place('Cuff',(.19*side,1.437,0),torso,(-.071,0,.112*side),flip)
    place('Legwrap',(.104*side,.945,0),body,(-.01,side*.09,side*.077),flip)
    if 'Boots' in parts:place('Boots',(.104*side,.945,0),body,(-.01,side*.09,side*.077),flip)
    palm=place('Right grip' if side<0 else 'Left grip',(.255*side,.887,.097),torso,(.265 if side<0 else -.14,0,.12*side))
    xr_workbench(palm,side)
    if side<0:place('Wayfarer',(.028,-.060,-.016),palm,(pi/2,0,0))
for i,k in enumerate(['Ward','Yew','Quiver','Reed']):
    place(k,(1.19+i*.353,.79 if k!='Quiver' else .39,0),body,(0,.42,0) if k!='Reed' else (-pi*.5,0,0))
sc.world=bpy.data.worlds.new("Charcoal")
sc.world.color=(.033,.046,.069)
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':
        sp=area.spaces.active;sp.overlay.show_overlays=False;sp.shading.color_type='TEXTURE';sp.shading.show_cavity=True
        sp.region_3d.view_distance=3.12;sp.region_3d.view_location=(.37,0,1)
        sp.region_3d.view_rotation=Euler((1.474,0,-.36),'XYZ').to_quaternion()
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
# Store only project-relative texture names in the distributed workbench.
# Clear Blender's fixed-size path buffers before replacing a longer path.
for image in bpy.data.images:
    if image.name not in {'ren.png','saga.png','silk.png'}:continue
    short='//../game/paint/'+image.name
    image.filepath_raw=' '*max(260,len(image.filepath.encode('utf-8')))
    image.filepath_raw=short
    for packed_file in image.packed_files:
        packed_file.filepath=' '*max(260,len(packed_file.filepath.encode('utf-8')))
        packed_file.filepath=short
for screen in bpy.data.screens:
    for area in screen.areas:
        for panel in area.spaces:
            if panel.type=='FILE_BROWSER' and panel.params:
                panel.params.directory=b' '*max(260,len(panel.params.directory))
                panel.params.directory=b'//'
bpy.ops.wm.save_as_mainfile(filepath=str((stage if preview else ROOT/'assets')/'Polaris.blend'),compress=True,relative_remap=False)
