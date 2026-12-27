"""Directional hair guides. The roots are sampled from the actual skull.
A mesh strip with 5 points per station is both the card at medium range
and the interpolation cage for finer hairs in a close shot.
"""
from mathutils import Vector
def lathe(angle,lift):
    return Vector((sin(angle)*cos(lift),sin(lift),cos(angle)*cos(lift)))
O=Vector((0,.011,-.008))
def scalp(direction,offset=0):
    direction=direction.normalized()
    d=Vector((.077*direction.x,.101*direction.y,.099*direction.z))
    p,n,face,t=scalp_guide.ray_cast(O,d.normalized(),.155)
    if p is None or t<.054:p=O+d
    p=p.lerp(O+d,.12)
    return p+direction*offset
def line(a):
    # Slightly recessed at the temples, low centre forelock, angled above
    # the ears, descending into a soft V at the nape.
    return interpol([(0,.476),(.405,.556),(.66,.468),(.796,.393),(.863,.254),
        (1.026,.196),(1.124,.117),(1.236,.042),(1.306,-.146),(1.39,-.039),
        (1.531,.038),(1.756,.047),(1.943,-.052),(2.096,-.275),
        (2.37,-.662),(2.758,-.756),(pi,-.792)],abs(a))[1]+.016*sin(a*12)+.027*sin(a*4)
def at(a,e,offset=.0):
    return scalp(lathe(a,e),offset)
def normal(t,p):
    return (p-O).normalized()
def side(t,p):
    return Vector((p[0],.024,p[2]+.025)).normalized()
def feather(points,width,layer=0.85,atlas=0,steps=10,twist=.099,norm=normal,bow=.073):
    locks(m,points,norm,width,atlas,layer,steps,twist,bow)

def lining():
    cap=Form('Undercoat'+suffix)
    rows=[]
    for j in range(24):
        row=[]
        for i in range(80):
            a=tau*i/80-pi
            t=j/23
            h=line(a)+.082
            p=at(a,h+(pi*.5-h)*t,-.0029+.0042*smooth(.0,.244,t))
            row.append((p,.66+.134*cos(12*a)+.139*t))
        rows.append(row)
    cap.rows('hairDark',rows)
    cap.finish()

def short_hair():
    # The nape and temples have a separate, shorter wave. Sweep every
    # root over the ear, rather than draping a sheet across its rim.
    for sign in [-1,1]:
        for i in range(91):
            u=(i+rng.random())/91
            a=sign*(.828+u*2.294)
            t0=line(a)+rng.uniform(-.041,.081)
            tilt=.72-.6*u
            length=rng.uniform(.36,.86)
            volume=rng.uniform(.005,.014)
            if u<.27:
                points=[at(a,t0,-.0017),
                        at(a+.084*sign,t0+.069,.0024),at(a+.225*sign,t0+.139,volume*.58),
                        at(a+.37*sign,t0+.18,volume),at(a+sign*(.47+length*.19),t0+.14,.006),
                        at(a+sign*(.57+length*.28),t0-.012,.0017)]
            else:
                start=t0+length+(.49 if u>.69 else .245)
                points=[]
                for j in range(7):
                    t=j/6
                    w=t0+(start-t0)*(1-t)
                    off=-.001+.99*volume*sin(t*2.74)+t*t*.0018
                    angle=a-sign*tilt*(1-t)+.041*sin(i*.5+4*t)
                    points.append(at(angle,w,off))
            feather(points,rng.uniform(.008,.015),rng.uniform(.61,1.15),i%4,9,rng.uniform(-.22,.19))
        for i in range(56):
            a=sign*rng.uniform(.78,1.62)
            t0=line(a)+rng.uniform(-.041,.26)
            rise=rng.uniform(.179,.384)
            volume=rng.uniform(.006,.015)
            points=[]
            for j in range(7):
                t=j/6
                deg=a+sign*(.57*t+.577*t*t)
                offset=-.002+volume*(sin(t*2.88)**.7)+.0023*t
                points.append(at(deg,t0+rise*sin(3.21*t)-t*.106,offset))
            feather(points,rng.uniform(.01,.023),rng.uniform(.82,1.25),i%4,8,-.028)
        for i in range(24):
            a=sign*rng.uniform(1.05,1.32)
            t0=line(a)+rng.uniform(-.102,.031)
            feather([at(a-.28*sign,.41,.002),at(a-.085*sign,.298,.006),
                     at(a,.123,.007),at(a+.034*sign,.016,.004),
                     at(a+.061*sign,min(t0,-.187+rng.uniform(-.113,.092)),.0003)],rng.uniform(.003,.008),1.01,3,7,-.24)
    # Large continuous sweep from the temple over the crown. Each lock
    # starts inside the scalp, turns at a subtly different height and
    # ends at a different station on the back of the head.
    for i in range(168):
        a=(i+rng.random())/168*2.366-1.183
        x=sin(a)
        y=line(a)+rng.uniform(-.051,.111)
        end=1.79+rng.uniform(.33,1.28)
        start=lathe(a,y)
        sweep=rng.uniform(.131,.266)-.07*x
        height=rng.uniform(.011,.026)
        if i%7==0:height+=.006
        path=[]
        for j in range(10):
            t=j/9
            e=y+(end-y)*t
            dx=start.x+.188*pow(sin(pi*t),1.8)*(-x)+sweep*sin(3.71*t)
            dx=max(-.949,min(.949,dx))
            q=sqrt(max(.0,1.-dx*dx))
            v=Vector((dx,q*sin(e),q*cos(e)))
            if t<.35:v=v.lerp(start,(1-t/.35)**2)
            v.x+=.028*sin(6.7*t+a*5.2)*sin(pi*t)
            off=-.0024+height*(sin(2.84*t)**.77)*(.51+.56*gauss(t,.38,.26))
            off+=.004*sin(3.5*t+.61)*sin(t*pi)
            path.append(scalp(v,off))
        feather(path,rng.uniform(.008,.021),rng.uniform(.84,1.23),i%4,14,rng.uniform(-.16,.22),bow=.088)
    for i in range(72):
        a=rng.uniform(-1.26,1.26)
        y=line(a)+rng.uniform(-.069,.061)
        # Thin, undulating wisps at the hairline, following the sweep.
        path=[at(a,y,-.002),at(a+.041,y+.075,.001),at(a+.082,y+.15,.005),
              at(a+.18,y+.231,.011),at(a+.216,y+.352,.012),at(a+.353,y+.473,.013)]
        feather(path,rng.uniform(.0024,.0061),rng.uniform(.84,1.4),3,9,-.08)
    # A short curl across one temple.
    for i in range(19):
        x=rng.uniform(-.006,.006)
        w=rng.uniform(-.004,.003)*.51
        path=[(-.008+x,.105,.017),(-.035+x,.107,.041),
              (-.062+x,.086,.057+w),(-.072+x,.059,.059+w),
              (-.064+x,.042,.063+w),(-.054+x,.026,.072+w),
              (-.055+x,rng.uniform(.004,.024),.073+w)]
        feather(path,rng.uniform(.003,.0078),rng.uniform(.91,1.19),2+i%2,12,-.16)

def long_hair():
    for s in [-1,1]:
        for i in range(102):
            v=(i+rng.random())/102
            zeta=.511+v*2.01
            spread=rng.uniform(-.041,.039)
            lift=rng.uniform(.006,.021)
            # Part shifted a few mm off centre and wavy.
            shift=-.062+.019*cos(4*zeta)-s*rng.uniform(.0,.077)
            path=[]
            for j in range(7):
                t=j/6
                e=t*(1.343-.7*max(0.,v-.68))
                z=zeta+.037*sin(i*.157)+.23*t*(1-v)
                x=shift*(1-t)+s*sin(e)*(1.12-.63*v)
                P=Vector((x,cos(e)*sin(z),cos(e)*cos(z)+cos(zeta)*t*.63-.16*t))
                p=scalp(P,(-.003 if not j else lift*(.22+.78*sin(2.98*t))+.009*t))
                path.append(p)
            front=v<.236
            a=1.033+v*(1.567 if front else 2.097)+spread
            if not front:a+=.133
            x=sin(a)*s*(.092+lift*.48);z=cos(a)*(.115+lift)-.016
            path.append((x+.005*s,-.006,z+.008))
            w=rng.uniform(-.008,.009)
            wave=.009*sin(i*.27)
            end=rng.uniform(-.342,-.221)
            if front:
                path.extend([(x*.964+s*w,-.069,z+.016),
                            (x+s*(.015+.37*w),-.113,z+.051),
                            (x*1.173+s*.017,-.163,z+.078),
                            (x*1.218+s*.018,-.203,z+.101+wave),
                            (x*1.236+s*.005+w,end*.864,z+.119+wave),
                            (x*1.123+s*.012+w,end,z+.117)])
            else:
                z=cos(a)*.114-.018
                d=-.19+.037*sin(a)+wave
                path.extend([(x+s*w,-.061,z-.008),
                            (x*1.102+s*w,-.112,min(z-.061,d+.058)),
                            (x*1.222+s*w,-.159,d-.009),
                            (x*1.201+s*w,-.179,d-.031),
                            (x*1.067+s*w*1.109,end*.82,d-.046+wave),
                            (x*1.181+s*w,end,d-.052+.014*cos(21*a))])
            feather(path,rng.uniform(.011,.026),rng.uniform(.72,1.19),i%4,20,.197*cos(i*8),normal,.069)
        for i in range(64):
            v=rng.random()
            a=s*(-.061+v*1.345)
            lift=rng.uniform(.004,.012)
            x=rng.uniform(.055,.078)*s
            z=rng.uniform(.062,.084)
            h=line(a)-rng.uniform(.0,.052)
            path=[at(a,h,-.0017),at(a+s*.066,h+.096,lift*.38),at(a+s*.248,h+.19,lift),
                  at(a+s*.477,h+.244,.014),at(a+s*.782,h+.19,.011),at(a+s*1.011,h+.041,.007)]
            feather(path,rng.uniform(.007,.017),1.1,i%4,9)
        for i in range(22):
            off=rng.uniform(-.004,.003)
            z=rng.uniform(.059,.069)
            d=s*(.069+off)
            path=[(-.008,.076,.065),(s*.014,.094,.072),(s*.052,.079,z+.013),
                  (s*.079,.023,z+.003),(d,-.033,z+.003),(d,-.077,z+.011),
                  (d+s*.018,-.133,z+.026),(d+s*.058,-.159,z+.044),
                  (d+s*.061,rng.uniform(-.263,-.166),z+.098)]
            feather(path,rng.uniform(.0028,.0095),rng.uniform(.89,1.33),3,14,.322,side)

def topknot():
    for i in range(184):
        a=(i+rng.random())/184*tau-pi
        h=line(a)+rng.uniform(-.061,.12)
        w=rng.uniform(.005,.017)
        path=[at(a,h,-.0015)]
        u=lathe(a,h)
        # Interpolate on the cranium to the tie, following the skull.
        dest=Vector((.124*sin(a),.62,-.91))
        for j in range(1,9):
            t=j/8
            v=u.lerp(dest,t)
            v.x+=.057*sin(t*5+a)*sin(t*pi)
            P=scalp(v,w*(sin(2.76*t)**.66)+.005*t)
            if t>.79:P=P.lerp(Vector((.017*sin(a),.072+.019*cos(a),-.111)),((t-.79)/.21)**2)
            path.append(P)
        path.append((.023*sin(a),.078+.029*cos(a),-.131))
        feather(path,rng.uniform(.011,.022),rng.uniform(.76,1.23),i%4,14,.133)
    for i in range(81):
        a=i/81*tau
        radius=rng.uniform(.033,.05)
        end=rng.uniform(-.245,-.179)
        points=[]
        for j in range(12):
            t=j/11
            e=a+.45*sin(t*5)
            r=radius*(.54+sin(t*3.14)*.45+.35*gauss(t,.31,.16))
            x=r*sin(e)-.021*sin(4*t)+.024*t
            y=.074+.019*cos(a)-.052*t*t+(.065+end)*t+.046*sin(4.21*t)
            z=-.121+t*(-.117)+.041*t*t-r*cos(e)-.036*sin(t*pi)
            points.append((x,y,z))
        feather(points,.017,rng.uniform(.79,1.14),i%4,15,.246)
    for s in [-1,1]:
        for j in range(17):
            x=s*rng.uniform(.064,.074)
            z=rng.uniform(.057,.064)
            path=[at(s*.73,.51,-.001),at(s*.94,.42,.004),
                  (x,.047,z),(x+s*.003,.014,z+.0017),(x,-.025,z-.003),
                  (x+s*.003,rng.uniform(-.08,-.027),z)]
            feather(path,.0048,rng.uniform(.81,1.2),3,10,.11,side)
module('braid.py')
for soft in (False,True):
    suffix='.F' if soft else ''
    scalp_guide=head_bvh[soft]
    lining()
    for style,cut in [('Windswept',short_hair),('River',long_hair),('Topknot',topknot),
        ('Reedcut',cropped),('Parted',billows),('Plaits',plaits)]:
        rng=random.Random(3106)
        m=Skin(style+suffix,'silk')
        cut()
        m.finish()
