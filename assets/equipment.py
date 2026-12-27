"""Weapon plates for the articulated XR hands. See assets/hands.py.
Local +Y follows the grip from the little finger towards the index.
"""
def oval_cap(m,y,x,r,colour,tint):
    # A stamped eight-point sun on each face of the guard.
    s=1 if x>0 else -1
    m.oval('pitch',x,y,0,.0029,r*1.01,r*1.01,n=16,shade=.88)
    ring=[(x+s*.002,y+r*cos(a*pi/12),r*sin(a*pi/12)) for a in range(25)]
    m.trace(colour,ring,.00172,guide=(1,0,0),n=6,smooth=1)
    rows=[]
    for rad,dx,brightness in [(0,.006,.78),(.27,.0056,1.23),(.93,.003,1),(.968,.0025,.54)]:
        row=[]
        for i in range(16):
            a=pi*i/8;d=rad*r*(.42 if i%2 else .81 if i%4 else 1)
            row.append(((x+s*dx,y+d*cos(a),d*sin(a)),brightness*(1.17 if i%2==0 else .77)))
        rows.append(row if x>0 else row[::-1])
    m.rows(colour,rows)
    m.oval(tint,x+s*.006,y,0,.0029,.006,.006,n=9)

def forged(fine):
    m=Form('Ward' if fine else 'Wayfarer')
    h=1.029 if fine else .913
    metal='steel' if fine else 'old'
    rim='brass' if fine else 'silver'
    m.band('wax',-.01,.021,.022,.251,n=16)
    for i in range(12):
        def seam(p,u,v,a,j):
            p[1]+=.0042*v+.0024*u+.00063*sin(6*a+i)
            p[3]*=.893+.14*cos(a*3+i*1.382)
        y=-.111+.0187*i
        m.loft('hide' if fine else 'suede',[(y-.01,.022,.023,0,0,.43),(y-.008,.023,.024),
          (y+.006,.023,.024),(y+.009,.022,.023,0,0,.71)],seam,n=16)
    for y in [-.132,.094]:
        m.band('iron',y,.027,.028,.024,n=14)
        for i in [-1,1]:m.band(rim,y+i*.008,.028,.029,.0038,n=18)
    m.loft(metal,[(-.207,.002,.003),(-.198,.022,.03),(-.181,.026,.04),(-.151,.024,.036),
                  (-.135,.018,.026)],n=10)
    m.band(rim,-.188,.026,.039,.006,n=10)
    # Quillons with flat planes, bevelled edges and swept-down tips.
    for s in [-1,1]:
        path=[(0,.132,.029,.029),(.035,.133,.024,.026),(.061,.131,.017,.018),
              (.104,.122,.012,.0117),(.141,.112,.011,.011),
              (.157,.103 if not fine else .127,.013,.017),(.165,.102 if not fine else .133,.004,.008)]
        if fine:path=[(z*1.148,y+.017*(z/.157)**2,w,d) for z,y,w,d in path]
        corners=[(-1,-.48),(-.81,-.86),(-.71,-1),(.71,-1),(.83,-.86),(1,-.48),
                 (1,.48),(.82,.85),(.69,1),(-.69,1),(-.82,.85),(-1,.48)]
        rows=[]
        for j,(z,y,w,d) in enumerate(path):
            row=[((x*w,y+v*d,s*z),(.98+.23*v)*(.74 if j in (0,2,6) else 1.16)) for x,v in corners]
            rows.append(row if s>0 else row[::-1])
        m.rows(metal,rows)
        for sx in [-1,1]:
            m.trace(rim,[(sx*w*1.01,y,s*z,.0011 if j!=len(path)-1 else .0003) for j,(z,y,w,d) in enumerate(path)],guide=(1,0,0),n=5,smooth=2)
            for k in (2,4,5):
                z,y,w,d=path[k]
                m.trace(rim,[(sx*w*.802,y-d*.879,s*z,.0016),(sx*w*1.026,y,s*z,.00185),
                             (sx*w*.802,y+d*.879,s*z,.0016)],n=5,smooth=2)
        oval_cap(m,.132,s*.029,.024,rim,'enamel' if fine else 'iron')
        oval_cap(m,-.165,s*.024,.0155,rim,'steel')
    m.loft('iron',[(.089,.018,.026),(.111,.029,.04),(.13,.031,.047),(.151,.028,.038),(.178,.019,.027)],n=8)
    # Cold-forged edge, stepped ricasso, narrow channel bordered by two ridges.
    profile=[(.149,1.01),(.172,1.08),(.226,1.04),(.235,.94),(.348,.923),(.565,.88),
             (.695,.805),(.819,.723),(.912,.466),(1,.007)]
    for s in [-1,1]:
        for edge in [-1,1]:
            for col,points in [
              ('iron' if not fine else 'blue',[(0,.0054),(.205,.0057),(.246,.0092)]),
              (metal,[(.246,.0092),(.29,.012),(.356,.0121),(.751,.0082)]),
              ('edge',[(.751,.0082),(.772,.0071),(.98,.00087),(1,.00023)])]:
                rows=[]
                for i,(y,w) in enumerate(profile):
                    off=(.00083 if not fine else 0)*sin(2*i+edge)
                    ring=[]
                    for width,x in points:
                        ny=.149+(y-.149)*(h-.149)/.851
                        fade=(.71+.27*w) if i<9 else .17
                        steel=(.822 if fine else .71)+.106*edge+.08*sin(i*3)+.21*x/.013
                        ring.append(((s*x*fade,ny,edge*width*((.039 if fine else .0345)*w+off)),steel))
                    rows.append(ring if s*edge<0 else ring[::-1])
                m.rows(col,rows,False)
        if fine:
            for j in range(6):
                a=.198+.038*j
                for d in (-1,1):
                    m.trace('brass',[(s*.0057,a,0,.0004),(s*.00593,a+.014,d*.005,.00114),
                            (s*.00568,a+.027,0,.0004)],guide=(1,0,0),n=5,smooth=1)
    # Oval handle 32 x 36 mm. Short pommel clears the heel of the hand.
    # Preserve the cutting length and position of both blade tips.
    def fitted(x,z,y):
        s=clamp((abs(y)-.066)/.05)
        if abs(z)>.035 and y>0:s=1
        g=clamp((y-.155)/.28)
        return x*(.697+s*.104),z*(.75+s*.076),y+(.004-y*.276)*(1-g)
    m.v=[fitted(*v) for v in m.v]
    m.finish()

def bowyer():
    m=Form('Yew')
    # Build up bent limbs from yew heartwood and sapwood, with bone nocks.
    m.band('wax',0,.0159,.0171,.207,n=22)
    for j in range(13):
        y=-.092+.0154*j
        f=1-.088*cos(y*39)
        def slant(p,u,v,a,k):
            p[1]+=.004*u+.0017*v+.00064*cos(3*a+j)
            p[3]*=.87+.1*sin(a*7+j*.79)
        m.loft('suede' if j not in (0,12) else 'hide',
          [(y-.0088,.0174*f,.018*f),(y-.0078,.0187*f,.02*f),(y+.0069,.019*f,.02*f),
           (y+.0091,.0182*f,.019*f,0,0,.68)],slant,n=28)
    # Horn arrow shelf and bindings above the upper edge of the thumb.
    m.oval('bone',-.018,.070,0,.017,.0053,.017,n=15,shade=.74)
    for j in range(4):m.band('hemp',.056+.0031*j,.019,.021,.0029,n=25)
    for d in (-1,1):
        m.trace('rim',[(d*.013,-.106,-.011),(d*.019,-.084,-.009),(d*.016,-.075,-.008)],.002,n=5)
    for side in (-1,1):
        limb=[(0,.0,0,.014),(0,.111,.008,.019),(0,.165,.019,.025),
              (0,.258,.022,.022),(0,.389,-.012,.017),(0,.592,-.144,.012),
              (0,.704,-.174,.008),(0,.759,-.141,.0035)]
        m.trace('oak',[(x,y*side,z,w) for x,y,z,w in limb],n=14,smooth=4,flat=1.16,flutes=3)
        for u in (-1,1):
            m.trace('rim',[(x+w*u*.875,y*side,z,w*.17) for x,y,z,w in limb[1:]],n=6,smooth=3)
        m.trace('bone',[(0,.113*side,.028,.003),(0,.211*side,.051,.005),(0,.37*side,.016,.0034),
            (0,.592*side,-.129,.0023),(0,.713*side,-.163,.001)],smooth=4)
        for y,z,r in [(.106,.009,.022),(.134,.014,.026),(.211,.023,.026),(.671,-.17,.012),(.711,-.17,.011)]:
            m.band('hide',side*y,r*1.07,r*1.16,.024,z,n=14)
            for i in [-1,1]:m.band('cord',side*y+i*.009,r*1.109,r*1.192,.0027,z,n=14)
        for a in range(12):
            r=.0268
            y=(.134+a*.0058)*side
            m.trace('hemp' if a%3==0 else 'hide',[(r*.93*sin(k*.3927),y+k*.00038*side,.017+.00033*a+r*cos(k*.3927)) for k in range(17)],r=.0029,smooth=1,n=5)
    def recurve(x,z,y):
        # Taper the antler overlays into the limbs. Widen them towards the belly.
        k=clamp((abs(y)-.105)/.07)
        return x*(1-.23*k),z,y
    m.v=[recurve(*v) for v in m.v]
    m.finish()

for fine in [False,True]:forged(fine)
bowyer()
