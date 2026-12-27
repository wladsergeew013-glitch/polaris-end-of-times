"""Layered clothing for the valley, in the bind pose used by actors.py.

Y in metres, +Z forward. Keep an unrolled coordinate for each decorated
piece so stitches and individual scales follow the folds and tailoring.
"""
outfits=[]
armPieces=[]
legPieces=[]

class Garment(Form):
    def __init__(self,name,arm=False,leg=False):
        super().__init__(name)
        (legPieces if leg else armPieces if arm else outfits).append(name)
        self.map={}
    def panel(self,ink,point,across=48,along=12,uv=None):
        rows=[]
        for i in range(along+1):
            t=i/along
            row=[]
            for j in range(across+1):
                u=j/across
                coord=point(u,t)
                row.append((coord[:3],coord[3] if len(coord)>3 else 1))
                if uv:
                    index=len(self.v)+i*(across+1)+j
                    self.map[index]=(*uv(u,t),0)
            rows.append(row)
        self.rows(ink,rows,False)
    def hem(self,fn,t,ink='stitch',width=.0023,n=48):
        self.trace(ink,[(*fn(i/n,t)[:3],width) for i in range(n+1)],n=5,smooth=1)
    def pipe(self,fn,u,ink='trim',width=.003,n=29):
        self.trace(ink,[(*fn(u,i/n)[:3],width) for i in range(n+1)],n=6,smooth=1)
    def braid(self,fn,row,n=64,repeat=5):
        self.panel('plait',fn,n,4,lambda u,v:(repeat*u,.25*(3-row+.045+.903*v)))
        self.hem(fn,0,'hemp',.00165,n)
        self.hem(fn,1,'hemp',.00165,n)
    def finish(self):
        obj=super().finish()
        if self.map:
            uv=obj.data.attributes.new("Weave",'FLOAT_VECTOR','POINT')
            for index,value in self.map.items():uv.data[index].vector=value
        return obj

def circ(profile,y,a,extra=0):
    _,w,d=interpol(profile,y)
    return (w+extra)*sin(a),y,(d+extra)*cos(a)

def flare(pos,k=0):
    x,y,z=pos[:3]
    return (x*(1+k),y,z*(1+k),*pos[3:])

def disc(m,x,y,z,r,metal='brass',fill='enamel',rays=6):
    # Cast bezel, raised petal knot and a small sun-stone in the centre.
    m.oval('pitch',x,y,z-.003,r*1.08,r*1.08,r*.24,n=17)
    m.oval(metal,x,y,z,r,r,.21*r,n=14)
    m.oval(fill,x,y,z+.003,r*.837,r*.837,.155*r,n=16)
    for k in range(rays):
        a=k*tau/rays
        b=a+pi/rays
        m.trace(metal,[(x+.19*r*sin(a),y+.19*r*cos(a),z+r*.275,.0018),
                (x+.78*r*sin(b),y+.78*r*cos(b),z+r*.242,.0011),
                (x+.29*r*sin(2*b-a),y+.29*r*cos(2*b-a),z+r*.26,.0013)],smooth=1,n=5)
    m.oval('silver',x,y,z+.31*r,r*.18,r*.18,r*.14,n=7)

def toggle(m,x,y,z,w,ink='brass',slant=.02):
    m.trace('wax',[(x-w,y,z,.008),(x,y+.002,z+.008,.006),(x+w,y,z,.007)],n=8,flat=.38)
    m.oval(ink,x-.47*w,y,z+.009,.006,.014,.005,slant+.15,n=9)
    m.oval(ink,x+.8*w,y,z+.004,.004,.004,.003,n=7)

# Plain workbelt and an alternate woven sash. The apron ties run behind
# the belt, and through two stitched slits rather than into a hip pouch.
m=Garment('Workbelt')
m.band('hide',1.019,.213,.166,.064,n=42)
for y in [1.001,1.038]:m.band('rim',y,.215,.167,.003,n=42)
buckle(-.036,1.021,.165,.032,.02,-.058)
for i in range(3):m.oval('old',-.091-i*.023,1.02,.141-i*.012,.004,.004,.003,n=7)
m.trace('suede',[(.06,1.041,.146),(.066,1.019,.156),(.077,.989,.15)],.009,flat=.38)
m.finish()

m=Garment('Sash')
def sash(u,t,r=0):
    a=tau*(u-.5)
    w=.21+.005*sin(2*a+t*6)+r
    return (w*sin(a),.988+.064*t+.006*sin(a*3+1.95)+.012*sin(a),(.167+r+.005*sin(2*a+9*t))*cos(a),.89+.083*cos(a*7-t))
m.panel('indigo',sash,48,9)
m.braid(lambda u,t:sash(u,.181+.679*t,.007),2,64,6)
for s in [-1,1]:
    def hanging(u,t):
        w=.019*(1-.273*t)
        return (.115+s*(.021-.012*t)+(u-.5)*w*2+.024*sin(t*4+s),.776+.042*s+t*(.24-.042*s)-.019*u,.205-.042*t+.012*cos(t*6.8)+.004*sin(8*u))
    m.panel('gore',hanging,7,10)
    m.hem(hanging,.115,'stitch',.002,8)
    for j in range(6):
        x,y,z=hanging(j/5,0)
        m.trace('hemp',[(x,y,z,.0019),(x+.002*sin(j),y-.032+.007*cos(6*j),z+.003,.00058)],smooth=1,n=4)
m.finish()

# Gathered skirts and long caftans. The waist has an extra cloth fold
# because the shaping of the work shirt falls away below the belt.
gather=[(.21,.341,.253),(.36,.323,.236),(.52,.305,.232),(.676,.298,.226),
        (.752,.302,.219),(.831,.29,.206),(.92,.258,.185),(.98,.214,.159),(1.05,.176,.126)]
def gathered(u,t,y0=.24,pleat=.011,side=0,r=0):
    a=(u-.5)*tau
    f=sin(14*a+.4+1.7*t)+.64*sin(21*a-.6*t)+.6*cos(9*a+2*t)
    y=y0+(1.038-y0)*t
    x,y,z=circ(gather,y,a,r+f*pleat*(1-.67*t**5))
    y+=(1-t)*(.004*cos(6*a)+.01*sin(2*a)+.002*sin(23*a)+side*(.4*sin(3*a)+.52*cos(a)*sin(a)))
    return (x,y,z,(.918+.107*f)*(.81+.14*t))
m=Garment('Kirtle')
m.panel('indigo',lambda u,t:gathered(u,t,.186,.014),96,25)
m.panel('cloth',lambda u,t:gathered(u,t,.234,.014,0,.009),96,25)
m.braid(lambda u,t:flare(gathered(u,.023+t*.061,.234,.014,0,.009),.023),1,96,7)
m.hem(lambda u,t:flare(gathered(u,t,.234,.014,0,.009),.019),.116,'hemp',.0021,96)
m.finish()
m=Garment('Linen apron')
def flour(u,t):
    x,y,z,k=gathered(.5+.309*(u-.5),t,.349,.011,.036,.027)
    return (x,y,z,k*(.843+.091*sin(u*37+3*t)+.06*cos(22.*u)))
m.panel('linen',flour,38,19)
m.braid(lambda u,t:flare(flour(u,.071+t*.063),.013),0,44,2)
for t in [.032,.052,.149]:m.hem(flour,t,'gore',.0028,38)
for u in [0,1]:m.pipe(flour,u,'hemp',.0036)
for side in [-1,1]:
    m.trace('linen',[(0,1.023,-.159,.032),(.079*side,1.02,-.186,.042),
      (.051*side,.999,-.196,.037),(.008*side,1.015,-.163,.023)],flat=.53)
    m.trace('linen',[(.03*side,1.013,-.156,.027),(.032*side,.9,-.215,.039),
      (.079*side,.784+side*.056,-.247,.026)],flat=.23,n=8,smooth=5)
m.finish()

# A split and overlapped coat for riders and those who work at the river.
m=Garment('Coattails')
def tail(u,t,r=0):
    x,y,z,k=gathered(.5+(u-.5)*.985,t,.453,.011,.069,r)
    y+=.147*max(0,cos((u-.5)*tau))**5*(1-t)**3
    return x,y,z,k
m.panel('cloth',tail,82,17)
m.braid(lambda u,t:tail(u,.025+.072*t,.004),3,86,8)
m.finish()

# The caftan lace runs from one shoulder to the opposite hip.
m=Garment('Caftan')
def lapel(u,t,r=0):
    a=-.42+.859*t-.17*sin(t*3.4)+(u-.5)*.337
    y=1.006+.518*t
    x,y,z=circ(shape,y,a,.022+r)
    return x,y,z,.94+.083*cos(t*27.+u)
m.panel('indigo',lapel,8,33)
for u in [.12,.87]:
    m.pipe(lambda x,t:lapel(x,t,.002),u,'hemp',.0029)
for i in range(5):
    x,y,z,_=lapel(.85,.21+i*.13,.004)
    toggle(m,x,y,z,.021)
m.finish()

# The smith's apron follows the chest sections, not a flat board.
# The forge is on the left, so the right side is shorter for the hammer.
m=Garment('Fire apron')
leather=[(.537,.984,.303,.238),(.724,.973,.303,.234),(.921,1.295,.257,.197),
      (1.042,1.58,.198,.151),(1.136,1.45,.206,.151),(1.265,.742,.216,.159),
      (1.361,.558,.233,.164),(1.419,.489,.244,.16)]
def smith(u,t,r=0):
    y=.537+.88*t
    _,a,w,d=interpol(leather,y)
    ang=(u*2-1)*a
    folds=.004*sin(3*ang+4*t)+.0028*sin(9*ang+2*t)
    return ((w+r+folds)*sin(ang),y-.048*(1-t)**3*(1.9*u-1)+.005*sin(4*ang+t),(d+r+folds)*cos(ang),
      .67+.17*t+.105*cos(12*ang+3*t)+.056*sin(37*ang-t*2))
m.panel('suede',smith,33,27)
m.hem(smith,1,'wax',.0053,33)
for u in [0,1]:
    m.pipe(smith,u,'trim',.0044)
    s=-1 if u==0 else 1
    x,y,z,_=smith(.95 if u else .05,.98)
    m.trace('hide',[(x,y-.021,z,.024),(s*.127,1.464,.129,.026),(s*.129,1.537,.083,.026),
         (s*.137,1.554,0,.026),(s*.12,1.511,-.109,.026),(s*.068,1.271,-.154,.025),
         (-s*.123,1.019,-.108,.019)],flat=.239,n=13,smooth=3)
    for i in [0,1]:m.oval('brass',x,y-.003-i*.017,z+.009,.0054,.0054,.004,n=9)
    for j in range(10):
        a,b,c,_=smith(.964 if u else .036,.023+.029*j,.003)
        m.trace('hemp',[(a,b,c,.0014),(a,b+.014,c,.0014)],n=4,smooth=1)
m.band('wax',1.045,.202,.164,.066,n=38)
for t in [.396,.409,.433]:m.hem(lambda u,v:smith(u,v,.002),t,'pitch',.0036,34)
for j in range(3):
    x,y,z,_=smith(.19+j*.08,.38,.008)
    a=.149+.3*j
    m.trace('oak',[(x+.031,y-.1,z,.005),(x,y,z,.011),(x-.029,y+.066,z-.003,.009)],n=8)
    m.trace('old',[(x+.03,y-.11,z,.003),(x+.023,y-.089,z,.007)],smooth=1)
    m.trace('wax',[(x-.016,y+.016,z-.021),(x,y+.021,z+.016),(x+.012,y+.024,z+.021)],.014,.32,n=7,smooth=3)
m.finish()

# Quilted riding vest and the two types of defence worn over it.
jack=[(.918,.25,.18),(.966,.218,.164),(1.028,.187,.144),(1.107,.203,.151),
      (1.183,.2,.149),(1.258,.211,.152),(1.34,.235,.162),(1.433,.244,.161),
      (1.469,.238,.15),(1.508,.197,.133),(1.541,.149,.124),(1.555,.105,.111)]
def vest(u,t,offset=0):
    a=tau*(u-.5)
    y=.922+.631*t
    x,y,z=circ(jack,y,a,offset)
    y-=max(cos(a),0)*(.024*t**4+.04*(1-t)**5)
    return x,y,z,.94+.061*cos(6*a+3*t)-.19*gauss(y,1.028,.04)
m=Garment('Gambeson')
m.panel('quilt',vest,52,29,lambda u,t:(4*u,t*2.7))
m.hem(vest,0,'hide',.0074)
m.hem(vest,1,'suede',.0062)
for u in [.487,.513]:
    m.pipe(vest,u,'hide',.005)
for i in range(4):
    x,y,z,_=vest(.5,.283+.112*i)
    toggle(m,x,y,z,.024)
m.finish()

def caplet(u,t,r=0):
    a=(u-.5)*tau
    y=.006+.036*cos(a)+.01*sin(a*2)
    s=sin((t-.05)*1.71)
    w=.111-s**6*.095
    return ((w+r)*sin(a)-.010*(1-t),-.166+.278*t+(1-t)**4*y,(w+r+.009)*cos(a))
def shoulder(plate):
    m=Garment('Lames' if plate else 'Hide cap',True)
    for j in range(3 if plate else 2):
        def fn(u,t):
            f=(j*.28+t*(.432 if j<2 and plate else .589)) if plate else (j*.411+t*.585)
            return (*caplet(u,min(1,f),.005*j),.65+.45*sin(pi*t*.8+.39))
        m.panel('plateCap' if plate else ('suede' if j else 'wax'),fn,32,8)
        m.hem(fn,.066,'brass' if plate else 'rim',.004,32)
        m.hem(fn,.117,'old' if plate else 'pitch',.002,32)
        for i in [.043,.177,.307,.437,.57,.707,.838,.97]:
            x,y,z=caplet(i,.135+j*(.28 if plate else .411),.005*j+.001)
            m.oval('brass' if plate else 'old',x,y,z,.0046,.0048,.0046,n=7)
    if plate:m.oval('plateCap',0,.109,0,.031,.004,.031,n=13)
    else:m.oval('wax',0,.109,0,.029,.004,.029,n=13)
    m.finish()
shoulder(True)
shoulder(False)

# Riveted leather for the player. Keep the strap clear of the sling.
m=Garment('Brigandine')
def brig(u,t,r=0):
    a=1.1*(u*2-1)
    y=1.079+.415*t+.031*(1-cos(a))*t-.041*cos(a*3)*t**5
    return (*circ(jack,y,a,.011+r),.9+.068*sin(a*3+t))
for front in [0,1]:
    def corset(u,t,r=0):
        x,y,z,k=brig(u,t,r)
        return x,y,z if front else -z,k
    m.panel('hide',corset,33,15)
    for u in [0,1]:m.pipe(corset,u,'suede',.0061)
    for t in [.025,.971]:m.hem(corset,t,'rim',.0043,35)
    for j in range(6):
        for i in range(9):
            u=.06+i*.108+.02*(j%2)
            x,y,z,k=corset(u,.115+.147*j,.001)
            m.oval('brass' if j==5 or not j else 'old',x,y,z,.0045,.0047,.0049,n=7)
for side in [-1,1]:
    for j in range(3):
        def strap(u,t):
            y=1.131+j*.102+.028*t
            x,y,z=circ(jack,y,side*(.83+1.56*u),.022)
            return x,y,z,.8+.11*sin(t*4)
        m.panel('suede',strap,19,3)
        m.hem(strap,0,'wax',.0021,21)
m.finish()

# A coat of interlinked rings and a separate lamellar corselet.
m=Garment('Hauberk')
def rings(u,t):
    y=.697+.833*t
    a=(u-.5)*tau
    if y<.932:x,_,z=circ(gather,y,a,.0025*cos(24*a)+.005)
    else:x,_,z=circ(jack,y,a,.003)
    return x,y+.013*cos(a*7)*(1-t)**4,z,.94+.059*cos(a*11+t*4)-.13*gauss(y,1.064,.044)
m.panel('mail',rings,59,27)
for y in [0,.028,.059]:m.hem(rings,y,'wax' if y==0 else 'old',.0051,58)
m.finish()
m=Garment('Lamellar')
def shell(u,t):
    a=(u-.5)*tau
    y=1.05+t*.428
    x,y,z=circ(jack,y,a,.012)
    return (x,y-.029*cos(2*a)*t**5-.023*cos(a),z,.91+.11*cos(a*2))
m.panel('hide',lambda u,t:flare(shell(u,1),-.13*t),76,3)
m.panel('plates',shell,76,23,lambda u,t:(3*u,t*.999))
for sign in [-1,1]:
    m.trace('suede',[(.153*sign,1.381,.134),(.15*sign,1.458,.129),(.15*sign,1.491,.095),(.147*sign,1.512,.047),(.145*sign,1.529,0),(.142*sign,1.517,-.067),(.149*sign,1.429,-.134)],.035,.328,n=13,smooth=3)
for i in [0,1]:
    m.hem(shell,i,'hide',.008,76)
    m.hem(shell,.019+.961*i,'brass',.0025,76)
disc(m,0,1.404,.179,.038)
for sign in [-1,1]:
    m.trace('brass',[(0,1.406,.178),(.078*sign,1.422,.168),(.14*sign,1.455,.14)],.003)
m.finish()

# A broad leather duty belt, hung with the keys to the gates.
m=Garment('Duty belt')
m.band('hide',1.032,.22,.173,.089,n=48)
for y in [1.0,1.063]:m.band('rim',y,.224,.175,.006,n=48)
buckle(-.009,1.032,.18,.043,.027)
for j in range(4):
    a=.165*j+.498
    m.oval('brass',-.226*sin(a),1.032,.176*cos(a),.007,.007,.006,n=8)
for y in [1.024,.98]:
    m.trace('brass' if y<1 else 'wax',[(.143+.032*sin(tau*j/17),y+.033*cos(tau*j/17),.141,.0035 if y<1 else .011) for j in range(18)],smooth=1,n=7)
for i in range(3):
    x=.127+.019*i
    m.trace('old',[(x,.959,.143),(x+.009,.938,.15),(x+.021*i,.859+.019*i,.159)],.0046,n=7)
    m.trace('old',[(x+.014*i,.881+.019*i,.159),(x+.021*i-.014,.873+.019*i,.167)],.0078,flat=.38)
m.finish()

# The keeper's mantle. A line of willow leaves protects the throat and
# echoes the leaf clasp between the two panels of the long robe.
m=Garment('Willow')
def stole(u,t,side,r=0):
    y=.386+1.156*t
    a=side*(.56+.301*cos(t*4.3)-.22*sin(t*10)+(u-.5)*.49)
    if y<=.932:x,_,z=circ(gather,y,a,.032+r)
    else:x,_,z=circ(jack,y,a,.013+r)
    return (x,y+.069*abs(u-.5)*(1-t)**3,z,.87+.087*cos(13*u+5*t))
for side in [-1,1]:
    def panel(u,t):return stole(u,t,side)
    m.panel('indigo',panel,9,36)
    for u in [.038,.926]:m.pipe(panel,u,'hemp',.0029,42)
    # Bind the long brocade to the edges of the actual stole.
    m.braid(lambda u,t:stole(.18+t*.617,u,side,.0028),1,49,6)
    for i in range(6):
        x,y,z,_=stole(.5,.953-i*.028,side,.009)
        m.oval('brass',x,y,z,.009,.021,.005,side*.77,n=8)
        m.oval('enamel',x-.001*side,y+.002,z+.002,.005,.017,.004,side*.77,n=8)
    m.trace('brass',[(0,1.332,.184),(.059*side,1.376,.172),(.134*side,1.475,.146),(.108*side,1.528,.116)],.0035,n=6,smooth=6)
    m.trace('brass',[(0,1.438,.183),(.069*side,1.441,.166),(.133*side,1.469,.139)],.0024,n=6,smooth=7)
disc(m,0,1.331,.181,.036,'brass','enamel',7)
for i in [-1,0,1]:
    m.oval('brass',.021*i,1.284+.013*abs(i),.171,.005,.023-.005*abs(i),.004,i*-.22,n=8)
m.finish()

# Knee-length split riding tunic for the elves.
m=Garment('Skirt mantle')
m.panel('cloth',lambda u,t:gathered(u,t,.365,.012,.123),78,21)
m.braid(lambda u,t:flare(gathered(u,.032+t*.056,.365,.012,.123),.016),2,84,7)
m.finish()

# Separate cuffs with loose folds at the elbow.
m=Garment('Undersleeve',True)
m.loft('linen',[(-.508,.046,.054,.041),(-.477,.065,.067,.041),(-.44,.062,.071,.028),
    (-.418,.073,.079,.023),(-.363,.073,.079,.003),(-.312,.078,.081,-.002),(-.295,.073,.084),
    (-.244,.079,.085),(-.222,.08,.08)],crease,22)
m.band('indigo',-.493,.069,.072,.036,.042,n=24)
def cuffBand(u,t):
    a=tau*u
    return (.07*sin(a),-.509+.032*t,.042+.074*cos(a))
m.braid(cuffBand,3,28,2)
m.finish()

def collarStart(u,t,lean=1,warm=False):
    a=(u-.5)*tau
    f=sin(9*a+t*3.1)+.48*cos(15*a+t)+.61*sin(23*a+5*t)
    width=.277+.007*sin(2*t)-.164*t**2
    depth=.195-.076*t*t+.004*cos(9*t)
    offset=.0068*f
    return ((width+offset)*sin(a),
       1.449+.121*t-.088*(1-t)*cos(a)**2-.036*(1-t)*sin(a)*lean+.007*f,
       (depth+offset)*cos(a)+.002*warm,
       .751+.132*f+.16*sin(1.91*t))
for title,warm,lean in [('Sheepskin',True,.55),('Wolf cape',False,-1.03)]:
    m=Garment(title)
    def fur(u,t):return collarStart(u,t,lean,warm)
    m.panel('lamb' if warm else 'pelt',fur,67,13)
    for j in [0,1]:
        m.panel('pelt' if warm else 'pitch',lambda u,t:flare(fur(u,j),-.15*t),62,3)
    rng=random.Random(301+int(warm))
    for i in range(139):
        t=rng.random()**1.7*.893
        u=i/139
        x,y,z,w=fur(u,t)
        k=rng.uniform(.012,.053) if warm else rng.uniform(.033,.127)
        ink='lamb' if warm else 'pelt'
        m.trace(ink,[(x,y+.023,z,.009,w),(1.014*x,y-.004,1.026*z,.011,w+.122),
          (1.045*x+.009*sin(i),y-k*.71,1.058*z,.0004,w-.09)],flat=.53,n=5,smooth=2)
    if warm:disc(m,-.143,1.452,.164,.034,'old','enamel')
    else:
        for i in range(7):
            x=.039*(i-3)
            y=1.35+.021*abs(i-3)-.016*(i-3)
            z=.216-.009*abs(i-3)
            m.trace('bone',[(x,y,z,.012),(x-.008,y-.049,z+.008,.009),(x+.009,y-.084+.014*abs(i-3),z+.003,.0004)],smooth=3)
            m.band('brass',y-.009,.014,.013,.012,z+.003,x-.002,n=9)
    m.finish()

# A scavenger's mismatched panels and a drowned, frayed coat. Deliberate
# tears are cut in the boundary topology; they don't need opacity sorting.
m=Garment('Scraps')
def shreds(u,t):
    a=(u-.5)*tau
    x,y,z,_=vest(u,t,.007)
    return x,y-(1-t)**4*(.129+.069*sin(12*a)+.074*sin(21*a+.4)+.04*cos(42*a)),z,.45+.175*sin(8*a)+.219*t
m.panel('fray',shreds,118,20)
for side in [1,-1]:
    for j in range(2):
        def patch(u,t):
            k=.023+.046*u+.011*j
            return flare(shreds(.5+k*side,.317+.139*j+.143*t+.052*u),.031)
        m.panel('hide' if j==0 else 'suede',patch,11,7)
        for t in [.1,.9]:m.hem(patch,t,'wax',.003,9)
    m.pipe(lambda u,t:flare(shreds(u,t),.022),.5+.013*side,'dark',.0043)
for i in range(5):
    m.trace('hemp',[flare(shreds(.482+.034*j,.328+.113*i+.021*j),.057)[:3] for j in range(2)],.0037,smooth=1,n=6)
m.finish()
m=Garment('Reed net')
for k in range(2):
    for i in range(6):
        path=[]
        for j in range(8):
            u=.247+.036*i+.061*j
            t=.221+.106*(5-i if k else i)+.035*sin(j*2.7)+.031*j
            path.append(flare(shreds(u,t),.049+.032*sin(3*j))[:3])
        m.trace('cord' if i%4==0 else 'fray',path,.0038,n=5)
for i in range(36):
    a=i*1.77
    x,y,z=flare(shreds(i/36,.155+(.55+.4*sin(a))*.63),.055)[:3]
    m.trace('indigo' if i%4==0 else 'pitch',[(x*.977,y+.034,z,.009),(x*1.08,y*.97,z*1.1,.017),(x*1.13+.018*sin(a),y-.109-.079*cos(a),z*1.16,.001)],n=5,flat=.38)
m.finish()
m=Garment('Burial coat')
def funeral(u,t):
    x,y,z,k=shell(u,t)
    return x,y-(1-t)**4*(.058+.034*cos(u*tau*17)+.029*sin(u*tau*36)),z,k*.761
m.panel('worn',funeral,97,27,lambda u,t:(u*3,t))
m.hem(funeral,1,'old',.0053)
for k in range(3):
    m.trace('iron',[(.174,1.482,.143),(.081,1.36-k*.054,.18),(-.069,1.335-k*.042,.173),(-.211,1.375,.122)],.0046,n=6,smooth=6)
disc(m,.151,1.441,.157,.046,'old','pitch')
for i in range(6):
    x=.071*i-.181
    m.trace('fray',[(x,1.022,.127,.013),(x*1.1,.842,.18,.021),(x*1.11+.018*sin(i),.673+.133*sin(i*2),.212,.007)],.015,.4,n=6,smooth=3)
m.finish()

# The old pass wears two horns of the moon and the fixed star.
m=Garment('Arden')
for face in (1,-1):
    def tabard(u,t):
        x=u*2.-1
        y=.545+t*.957-.064*(1-x*x)*(1-t)**5+.016*cos(x*8)*(1-t)**2
        a=x*(.597-.142*sin(t*pi))
        if y<.938:s,y,d=circ(gather,y,a,.035)
        else:s,y,d=circ(jack,y,a,.031)
        z=d+.004*cos(13*x+.2*t)+.004*sin(2*t+6*x)
        return s,y,face*z,.81+.124*sin(12*x+.58*t)
    m.panel('gore',tabard,23,43)
    for u in [.036,.964]:
        m.pipe(tabard,u,'hemp',.0041,38)
    m.braid(lambda u,t:flare(tabard(u,.036+t*.04),.014),2,22,1)
    for side in (-1,1):
        m.trace('hemp',[(side*.061,1.377,face*.194,.004),
            (side*.081,1.313,face*.187,.006),
            (side*.055,1.254,face*.184,.01),
            (.0,1.231,face*.181,.009),
            (side*.038,1.272,face*.183,.007),
            (side*.052,1.32,face*.191,.004)],flat=.364,n=8,smooth=4)
    for i in range(8):
        a=i*pi/4
        d=.084 if i%2==0 else .03
        x=sin(a)*d*.823
        y=1.338+cos(a)*d
        z=.196+.131*(y-1.339)-.58*x*x
        m.trace('hemp',[(0,1.338,face*.196,.012),(x,y,face*z,.0005)],flat=.37,n=6,smooth=1)
m.band('hide',1.032,.22,.186,.08,n=42)
buckle(-.036,1.04,.189,.031,.023)
m.finish()

# Greaves and wool bindings use the same upper and lower leg pivots as the
# boots. Separate pieces keep the watch from wearing the farmer's gaiters.
m=Garment('Greave',leg=True)
def greave(u,t):
    y=-.804+.285*t
    a=(u-.5)*2.814
    w=.096+.017*t
    d=.11+.013*sin(2.61*t)
    z=.006*abs(cos(2*a))+.018*gauss(a,0,.19)
    return w*sin(a),y+.029*cos(a)*(2*t-1),d*cos(a)+z,.74+.21*cos(a*3.1)
m.panel('plateCap',greave,31,11)
for u in [.023,.977]:m.pipe(greave,u,'old',.0053,16)
for t in [.026,.971]:m.hem(greave,t,'brass',.0045,31)
for t in [.237,.744]:
    for u in [.068,.931]:
        x,y,z,_=greave(u,t)
        m.oval('brass',x,y,z,.005,.006,.005,n=7)
m.oval('plateCap',0,-.441,.099,.085,.076,.044,n=15)
m.oval('old',-.072,-.449,.122,.009,.009,.007,n=8)
m.oval('plateCap',0,-.873,.164,.093,.047,.067,n=16)
m.finish()
m=Garment('Bindings',leg=True)
for j in range(5):
    y=-.787+j*.064
    def woolFoot(p,u,v,a,k):
        p[1]+=.011*sin(3*a+j*.345)+.014*cos(a+.264)
        p[3]*=.79+.141*k
    width=.097+.0047*j
    m.loft('fray' if j in (0,4) else 'shirt',[(y-.022,width-.009,width),(y,width,width+.004),
        (y+.023,width+.001,width+.009),(y+.056,width+.002,width+.006)],woolFoot,n=24)
for s in [-1,1]:
    def lace(a):return (-.121*sin(a)*s,-.741+.015*a,.124*cos(a))
    m.trace('wax',[lace(i*.314) for i in range(51)],.0059,n=5,smooth=1)
m.finish()
