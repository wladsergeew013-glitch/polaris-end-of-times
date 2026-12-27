"""Fittings in head-local space. The cap's rim clears the brow with the
nose guard in place. The braid bands use the endpoint of the tied plaits.
"""
m=Form("Braid rings")
for s in [-1,1]:
    for j in [0,1]:
        x=s*.099
        m.band('brass' if j==0 else 'hide',-.318+j*.008,.016,.018,.012,.124,x,n=19)
        m.band('rim',-.322+j*.014,.0167,.0186,.0029,.124,x,n=19)
m.finish()

for female in (False,True):
    m=Form('Tusks.F' if female else 'Tusks')
    for s in [-1,1]:
        h=.027 if female else .039
        start=-.078 if female else -.083
        for i,k in enumerate(['lip','bone']):
            zz=.103 if female else .099
            path=[(s*.022,start-.004,zz,.0084),(s*.024,start+.002,zz+.009,.0068),
                (s*.026,start+.013,zz+.011,.0056),(s*.027,start+.021,zz+.012,.0046),
                (s*.029,start+h,zz+.006,.00032)]
            if i==0:
                path=[(x,y,z,r+.0013) for x,y,z,r in path[:2]]
            m.trace(k,path,n=13,flat=.87,smooth=3)
    m.finish()

# A four-panel helmet joined by bronze seams and a brow band.
m=Form('Spangenhelm')
helm=[(.01,.097,.117),(.041,.096,.116),(.068,.091,.109),(.101,.078,.096),
      (.128,.043,.063),(.142,.017,.027),(.147,.008,.012),(.148,.001,.001)]
def dome(a,y,r=0):
    _,w,d=interpol(helm,y)
    x,z=(w+r)*sin(a),(d+r)*cos(a)
    return (x,y+.018*cos(a)*(1.-smooth(.041,.141,y)),z-.008)
def course(k,rows):
    grid=[]
    for y,r,tone in rows:
        grid.append([(dome(tau*i/48,y,r),tone*(.931+.096*cos(i*tau/6))) for i in range(48)])
    m.rows(k,grid)
course('plateCap',[(.011+i*.137/25,0,.91+.108*sin(i*.157)) for i in range(26)])
course('dark',[(.013,-.009,.35),(.008,-.004,.531),(.008,.002,.96),(.016,.004,1.1)])
course('plateCap',[(.015,.002,.31),(.018,.004,.88),(.037,.004,1.),(.041,.003,1.03)])
for j in range(2):
    y=.015+j*.022
    course('old',[(y,.003,.79),(y+.002,.005,1.01),(y+.004,.004,.963)])
for i in range(4):
    a=tau*i/4
    m.trace('plateCap',[dome(a,.028+.116*j/11,.0015) for j in range(12)],
        .009,.433,n=9,smooth=2,guide=(sin(a),.31,cos(a)))
    m.trace('brass',[dome(a,.042+.101*j/11,.0053) for j in range(12)],.00151,n=6,smooth=2)
for i in range(24):
    a=(i+.5)*tau/24
    x,y,z=dome(a,.027,.004)
    m.oval('brass',x,y,z,.0037,.0038,.0037,n=7)
m.oval('old',0,.146,-.008,.011,.006,.014,n=14)
m.trace('plateCap',[(0,.068,.107,.009),(0,.045,.112,.012),(0,.014,.113,.0069),
                 (0,-.013,.115,.0088),(0,-.026,.117,.012)],flat=.388,n=12,smooth=4)
m.trace('brass',[(0,.051,.117),(0,.023,.117),(0,-.025,.122)],.00157,n=6,smooth=3)
for sign in [-1,1]:
    def strap(y):return (.077-.026*smooth(.068,.111,abs(y))+.021*smooth(-.04,.02,y))*sign
    m.trace('hide',[(sign*.093,.034,.038,.013),(sign*.081,-.041,.039,.011),
        (sign*.064,-.096,.051,.012),(sign*.032,-.119,.061,.009),(0,-.124,.069,.009)],
        n=8,smooth=4,guide=(sign,.25,0),flat=.34)
    def flank(t,v):
        y=.031-.097*t+.014*v*v*t
        z=.036+v*(.026-.01*t*t)
        x=strap(y)-.017*sign*v
        return x,y,z
    m.rows('plateCap',[[(flank(i/9,j/6-1),.922-.28*(i/9)**3) for j in range(13)] for i in range(10)],False)
    for line in [-1,1]:m.trace('old',[flank(i/9,line) for i in range(10)],.002,n=5,smooth=1)
    m.trace('old',[flank(1,j/6-1) for j in range(13)],.002,n=5,smooth=1)
    for i in [1,8]:
        x,y,z=flank(i/9,0)
        m.oval('brass',x,y,z,.0041,.004,.004,n=7)
m.finish()

# A folded linen covering for the herb gatherers and an angler's cap.
m=Form('Kerchief')
def cover(p,x,z,a,j):
    p[1]+=(.028*z+.003*sin(4*a))*(1-smooth(.036,.122,p[1]))
    p[3]*=.84+.121*sin(8*a+.61*j)+.097*sin(13*a+.51*j)
    p[0]=(p[0]+x*.002*sin(9*a+j*.24))*.934
    p[2]=(p[2]+z*.002*sin(7*a+j*.39))*.916
m.loft('linen',[(.004,.096,.119,-.011),(.017,.102,.13,-.014),(.056,.104,.129,-.012),
    (.097,.094,.116,-.014),(.137,.055,.067,-.022),(.143,.002,.001,-.014)],cover,n=52)
for h in [.009,.022]:
    m.loft('cloth',[(h,.101,.132,-.015),(h+.007,.102,.133,-.015),(h+.009,.101,.132,-.015)],cover,n=48)
for s in [-1,1]:
    m.trace('linen',[(s*.048,.028,-.08,.059),(s*.054,-.008,-.085,.06),
        (s*.054,-.07,-.091,.056),(s*.078,-.143,-.149,.021),
        (s*.092,-.198,-.165,.002)],flat=.301,n=11,smooth=4)
m.finish()
m=Form('Felt hat')
m.loft('indigo',[(.016,.103,.126,-.012),(.073,.104,.132,-.01),(.102,.102,.127,-.017),
        (.125,.089,.115,-.024,.009),(.14,.062,.083,-.034,.022),(.155,.003,.003,-.041,.037)],cover,n=42)
for j in range(3):
    y=.007+.012*j
    m.loft('pelt',[(y,.109,.134,-.011),(y+.008,.112,.14,-.011),(y+.021,.107,.136,-.011)],cover,n=47)
m.oval('brass',-.061,.062,.089,.012,.018,.008,-.36,n=11)
m.oval('enamel',-.062,.061,.093,.009,.014,.007,-.36,n=11)
m.finish()
