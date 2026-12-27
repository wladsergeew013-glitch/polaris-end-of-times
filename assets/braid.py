"""Directional cards for three further haircuts. Invoked by groom.py.
All roots and partings come from the corresponding Blender skull.
"""

def cropped():
    # Short velvet at the sides, five rows of small waves on top.
    for i in range(296):
        ash=i/296*tau-pi
        start=line(ash)+rng.uniform(-.031,.066)
        width=rng.uniform(.005,.012)
        layer=i%3
        base=start+(.47+layer*.35)*rng.uniform(.86,1.12)
        scale=rng.uniform(.004,.01)
        path=[]
        for j in range(6):
            t=j/5
            v=base+((start+.32*layer)-base)*t
            a=ash+.19*sin(ash)*t-.088*sin(pi*t)
            offset=-.0024+scale*sin(pi*t)**.54+.0046*t
            path.append(at(a,v,offset))
        feather(path,width,rng.uniform(.76,1.15),i%4,7,.116)
    for i in range(191):
        u=(i+rng.random())/191
        x=1.79*u-.924
        phi=rng.uniform(.44,1.82)
        vol=rng.uniform(.005,.014)
        path=[]
        for j in range(6):
            t=j/5
            arc=phi+t*.877
            w=x+.21*sin(t*2.9)*(1-.487*abs(x))
            path.append(scalp((Vector((w,sin(arc),cos(arc)))),vol*sin(pi*t)**.55+.002))
        feather(path,rng.uniform(.008,.015),rng.uniform(.83,1.34),i%4,8,-.25)
    for i in range(65):
        a=rng.uniform(-1.1,1.1)
        h=line(a)+rng.uniform(-.04,.054)
        path=[at(a,h,-.003),at(a+.037,h+.044,.0004),at(a+.059,h+.091,.0061),
              at(a+.145,h+.206,.0079),at(a+.199,h+.296,.0083)]
        feather(path,.004,rng.uniform(.85,1.12),3,6,.059)

def billows():
    # A windswept curtain parted over the left brow. Separate clumps wind
    # towards the collar. Flyaways follow their own paths over the temple.
    for s in [-1,1]:
        for i in range(147):
            v=(i+rng.random())/147
            part=.426+2.42*v
            tilt=rng.uniform(-.05,.05)
            thickness=rng.uniform(.006,.021)
            sheen=rng.uniform(.73,1.24)
            angle=1.013+2.213*v+tilt
            length=rng.uniform(.069,.136)+v*.032
            sweep=rng.random()*tau
            path=[]
            for j in range(9):
                t=j/8
                origin=Vector((-.38+.051*sin(14*part),sin(part),cos(part)))
                aim=lathe(angle*s,.048+.12*abs(v-.521))
                stream=origin.lerp(aim,t)
                stream.y+=.264*sin(t*3.13)
                stream.z+=.221*sin(t*3.89+.31)*cos(part)
                stream.x+=.004*sin(t*9+sweep)
                root=thickness*sin(pi*t)**.61+.008*t+.007*sin(pi*t)*sin(t*pi*3+sweep)
                path.append(scalp(stream,root))
            p=path[-1]
            for j in range(1,7):
                t=j/6
                x=p.x+s*(.017*sin(t*3.8+sweep*.31)+.009*t)
                y=p.y-t*length
                z=p.z-.03*t-.011*sin(3.82*t+sweep)*t
                if v<.19:x=s*max(.087,abs(x));z+=t*.039
                else:z-=.031*t*t
                path.append((x,y,z))
            feather(path,rng.uniform(.012,.024),sheen,i%4,15,.337*sin(i*1.387),normal,.118)
        for i in range(45):
            a=s*(.462+rng.random()*.861)
            rise=rng.uniform(.1,.45)
            wig=rng.uniform(-.052,.051)
            h=line(a)+wig
            path=[at(a,h,-.002),at(a+.06*s,h+.054,.004),at(a+.18*s,h+rise,.019),
                  at(a+.33*s,h+rise*.78,.023),at(a+s*.49,h-.031,.025),
                  at(a+s*.601,h-.381,.017)]
            feather(path,rng.uniform(.004,.009),rng.uniform(.72,1.23),2+i%2,9,.151)
    # A falling lock sweeps over the forehead without obscuring either eye.
    for i in range(56):
        t=i/55
        d=.0021*sin(i*2)+rng.uniform(-.002,.002)
        p=[(-.033,.084,.039),(-.029,.095,.064),(.011,.096-.021*t,.083+d),
           (.048,.081-.038*t,.076+d),(.074,.042-.039*t,.063+d),
           (.073,.021-.032*t,.044+d),(.069+d,.0-.032*t,.053+d)]
        feather(p,rng.uniform(.0035,.011),rng.uniform(.78,1.22),i%4,12,.16,normal,.1)

def plaits():
    # Gather two sides cleanly behind the ears. A three strand braid
    # alternates over and under. It curves forward over the collarbone.
    for s in [-1,1]:
        for i in range(117):
            t=(i+rng.random())/117
            a=s*(pi*t+.034*sin(19*t))
            h=line(a)+rng.uniform(-.051,.137)
            main=lathe(a,h)
            target=Vector((.764*s,-.281,-.607))
            lift=rng.uniform(.009,.021)
            path=[]
            for j in range(10):
                u=j/9
                ang=u*pi
                v=main.lerp(target,u)
                v.y+=sin(ang)*(.773+.571*cos(a)+.11*sin(i))
                v.x+=s*.114*sin(ang)
                offset=-.002+lift*sin(pi*u)**.7+.004*u
                p=scalp(v,offset)
                if u>.74:p=p.lerp(Vector((s*(.084+.017*sin(a*2)),-.04,-.075+.018*cos(a*2))),((u-.74)/.26)**1.39)
                path.append(p)
            feather(path,rng.uniform(.013,.029),rng.uniform(.77,1.21),i%4,12,.128)
        for i in range(52):
            zeta=rng.uniform(.524,2.38)
            a=lathe(0,zeta)
            path=[]
            lift=rng.uniform(.008,.017)
            for k in range(8):
                t=k/7
                d=a.lerp(Vector((s,.141,-.275)),t)
                d.y+=.263*sin(3.19*t)
                path.append(scalp(d,-.002+lift*sin(t*2.947)**.6))
            feather(path,.015,1.06,i%4,9,-.152)
        for i in range(52):
            v=(i+.5)/52
            a=pi*(1.+s*(.021-.012*v))
            origin=lathe(a,-.716+2.118*v)
            dest=lathe(s*2.235,-.343)
            path=[]
            for j in range(7):
                t=j/6
                d=origin.lerp(dest,t)
                d.y+=.091*sin(pi*t)
                path.append(scalp(d,-.003+.013*sin(2.946*t)+.004*t))
            feather(path,.016,.855+rng.random()*.332,i%3,8,.117)
        def core(t):
            x=.076+.018*smooth(.052,.411,t)+.005*smooth(.43,.583,t)
            z=-.063+.187*smooth(.03,.682,t)
            return Vector((s*x,-.031-.315*t,z))
        def coil(t,g,delta):
            wave=t*20.94+g*tau/3.
            radius=.0137*(1.-.41*t)+delta
            q=core(t)
            q.x+=radius*sin(wave)
            q.y-=.53*sin(pi*t)*radius*sin(2*wave+.8)
            q.z+=radius*.866*sin(2*wave+.8)
            return q
        for g in range(3):
            for i in range(12):
                delta=rng.uniform(-.004,.003)
                t0=-.032+rng.random()*.041
                path=[]
                for j in range(31):
                    u=j/30
                    t=t0+(1-t0)*u
                    q=coil(t,g,delta)
                    q.z+=.006*cos(i*1.76)
                    q.x+=.005*sin(i*1.76)
                    path.append(q)
                feather(path,rng.uniform(.011,.017),rng.uniform(.72,1.3),i%4,29,.37,side,.109)
        for i in range(22):
            p=core(.927)
            dx=rng.uniform(-.009,.009)
            dz=rng.uniform(-.009,.009)
            feather([p,(p.x+dx,p.y-.022,p.z+dz),(p.x+dx*1.2,p.y-.049,p.z+dz+.004),
              (p.x+dx*1.4,p.y-rng.uniform(.056,.097),p.z+dz-.011)],.012,1.1,i%4,7,.24,side)
        for i in range(11):
            a=.978+s*.026+.072*sin(i)
            feather([at(s*a,.41,-.003),at(s*a,.21,.012),(s*.074,-.005,.046),
              (s*.071+.003*sin(i),-.041,.049),(s*.067,-.072+.019*cos(i),.057)],.004,1.134,3,7,-.02,side)
