"""Tools from Tikhaya Zavod. All origins are palm contacts, in metres.
The chord across the fingers is +Y on weapons, +Z on hanging loads.
"""
def smithy():
    square=[(-1,-.68),(-.98,.67),(-.72,.96),(.69,1),(.98,.65),(1,-.65),(.7,-.99),(-.7,-.99)]
    def forging(m,slot,rows):
        # z, height of the eye, half width, half height, scale of bevel
        m.rows(slot,[[((x*w,y+d*h,z),shade*(.875+.16*d)) for x,d in square[::-1]]
          for z,y,w,h,shade in rows])
    def oval(m,k,x,y,z,w,h,d):
        m.oval(k,x,y,z,w,h,d,n=10)
    def shaft(m,bottom,top):
        m.loft('oak',[(bottom-.002,.001,.001),(bottom,.023,.027),(bottom+.019,.025,.026),
            (bottom+.047,.02,.023),(-.103,.018,.02),(.11,.017,.021),
            (top-.09,.021,.024),(top,.02,.024),(top+.002,.001,.001)],n=12)
        for i in range(13):
            y=(i-6)*.0151
            m.band('suede' if i%4!=3 else 'hide',y,.0218,.024,.0156,n=12)
        for y in [-.103,.102,top-.107]:
            m.band('iron',y,.023,.026,.008,n=12)
        m.trace('rim',[(.02*sin(i*.569),-.093+.00235*i,.024*cos(i*.569)) for i in range(81)],.0014,n=4,smooth=1)
    # A two-faced peen hammer. The near face contacts the hot iron at
    # (0, .298, .130) in both the work cycle and the collision test.
    m=Form('Rivet hammer')
    shaft(m,-.151,.364)
    forging(m,'iron',[(-.123,.298,.0001,.0001,.73),(-.119,.298,.046,.017,1.3),
        (-.108,.298,.045,.02,1.08),(-.046,.298,.034,.048,.8),(-.036,.298,.042,.054,.78),
        (.038,.298,.042,.054,.86),(.05,.298,.036,.046,1),(.088,.298,.04,.05,.79),(.116,.298,.047,.052,1.3)])
    forging(m,'steel',[(.115,.298,.048,.052,.87),(.126,.298,.049,.053,1.21),
        (.13,.298,.044,.048,1.4),(.13,.298,.0001,.0001,.97)])
    m.band('brass',.21,.026,.028,.021,n=12)
    for x in [-1,1]:
        oval(m,'silver',x*.043,.298,0,.005,.013,.012)
    m.finish()
    # Broad bearded axe. The lip is swept forward and hooks back over
    # a reinforced socket. The opposite side ends in a square poll.
    m=Form('Reef axe')
    shaft(m,-.259,.715)
    for j in range(6):
        m.band('hide',.422+.033*j,.023,.027,.035,n=12)
        m.band('old',.434+.033*j,.026,.028,.0056,n=12)
    m.loft('iron',[(.56,.027,.04),(.564,.031,.042),(.6,.036,.051),(.611,.055,.064),
                   (.656,.056,.072),(.684,.049,.061),(.702,.036,.047)],n=12)
    forging(m,'old',[(-.137,.646,.006,.003,1.4),(-.116,.646,.032,.031,1.13),(-.068,.644,.036,.038,.86),
                    (-.058,.645,.042,.046,.82),(0,.64,.06,.058,1.11)])
    for s in [-1,1]:
        # Each station runs from eye to cutting edge, retaining the file bevel.
        rows=[(.681,.742,.018,.182),(.668,.729,.022,.201),(.632,.65,.028,.228),(.609,.596,.039,.239),
              (.603,.521,.063,.242),(.59,.456,.12,.233),(.531,.417,.14,.208),(.458,.389,.132,.179),
              (.448,.383,.128,.156)]
        for label,columns in [('old',[(0,.029),(.05,.034),(.33,.025),(.838,.011)]),
                              ('steel',[(.838,.011),(.86,.011),(.97,.002)]),
                              ('edge',[(.97,.002),(1,.0004)])]:
            surface=[]
            for j,(inner,outer,z,w) in enumerate(rows):
                section=[]
                for u,gauge in columns:
                    yy=inner+(outer-inner)*u
                    zz=z+(w-z)*u
                    taper=max(.031,1-.94*(j/8)**1.68)
                    section.append(((s*gauge*taper,yy,zz),.77+.34*u+.12*sin(2.4*j+u)))
                surface.append(section if s<0 else section[::-1])
            m.rows(label,surface,False)
        for j in [-1,1]:
            m.trace('brass',[(s*.028,.637+j*.021,.091,.0025),(s*.024,.616+j*.016,.126,.002),
                              (s*.018,.596,.159,.0005)],n=5)
        for y in [.592,.649]:oval(m,'brass',s*(.057 if y>.61 else .034),y,0,.007,.013,.013)
    m.band('old',-.205,.029,.03,.046,n=10)
    m.finish()
    # Broken-back seax. Regional raiders carry a practical, much shorter
    # blade with a bone pommel, a black iron bolster and chipped edge.
    m=Form('Ferryman')
    shaft(m,-.117,.138)
    oval(m,'bone',0,-.116,0,.031,.029,.038)
    m.band('brass',-.115,.032,.039,.006,n=12)
    m.loft('iron',[(.093,.022,.024),(.106,.025,.039),(.111,.032,.077,.014),(.127,.03,.065,.016),
                    (.135,.024,.053,.016)],n=10)
    for s in [-1,1]:
        profile=[(.121,-.029,.046),(.139,-.031,.055),(.16,-.03,.049),(.33,-.029,.048),(.351,-.028,.047),
                 (.356,-.028,.043),(.358,-.028,.046),(.469,-.027,.049),(.53,-.026,.046),(.56,-.01,.04),(.678,.029,.03)]
        for col,points in [('old',[(0,.001),(.018,.008),(.057,.009),(.12,.007),(.154,.009),(.735,.006)]),
                           ('steel',[(.735,.006),(.756,.0057),(.94,.002)]),('edge',[(.94,.002),(1,.00013)])]:
            surface=[]
            for i,(y,z,w) in enumerate(profile):
                section=[((s*x*(.04 if i==len(profile)-1 else 1),y,z+u*(w-z)),.7+.44*u+.125*cos(i*3)) for u,x in points]
                surface.append(section if s<0 else section[::-1])
            m.rows(col,surface,False)
        for y in [-.068,0,.068]:oval(m,'brass',s*.021,y,0,.0036,.0033,.0036)
    m.finish()

def village_tools():
    # Buckets, hampers and brushwood all hang from a horizontal leather bail.
    def grip(m):
        m.trace('hide',[(0,0,-.092,.014),(0,0,-.071,.019),(0,0,.071,.019),(0,0,.092,.014)],n=10)
        for j in [-1,1]:
            m.trace('hemp',[(0,0,j*.091,.012),(0,-.025,j*.136,.008),
                            (0,-.116,j*.169,.008),(0,-.152,j*.158,.012)],n=8)
    for slot in ['Apples','Medicinals','Ore basket']:
        m=Form(slot)
        grip(m)
        # Interleaved bands over bent willow ribs, darker on the inside.
        for j in range(12):
            y=-.354+j*.018
            def pattern(p,u,v,a,k):
                p[3]*=.87+.165*sin(12*a+pi*j)
            r=.127+j*.0031
            m.loft('fawn' if j%2==0 else 'hemp',
                   [(y-.012,r-.004,r-.004,0,0,.62),(y-.007,r,r),(y+.008,r+.003,r+.003),(y+.012,r,r,0,0,.67)],pattern,n=36)
        for j in range(18):
            a=j*tau/18
            path=[(sin(a)*r,y,cos(a)*r,.0048) for r,y in [(.13,-.36),(.146,-.29),(.166,-.163),(.16,-.133),(.146,-.139)]]
            m.trace('hemp',path,n=4,smooth=1)
        for y,w in [(-.358,.132),(-.155,.162)]:m.band('suede',y,w+.006,w+.006,.021,n=24)
        m.oval('oak',0,-.357,0,.139,.014,.139,n=18)
        m.oval('pitch',0,-.184,0,.166,.064,.166,n=20)
        for j in range(11):
            a=j*2.39;r=.039*sqrt(j)
            x=r*sin(a);y=-.099-.039*j/12;z=r*cos(a)
            if slot=='Medicinals':
                m.trace('stalk',[(x,y-.061,z,.004),(x*1.12,y+.028,z*1.2,.002),
                                   (x*1.53,y+.081+.053*cos(a),z*1.1,.001)],n=4)
                for i in [-1,1]:
                    m.oval('leaf',x*1.28+i*.009,y+.023,z*1.1,.034,.013,.018,i*.9*cos(a),n=7)
                if j%3==0:m.oval('lilac',x*1.53,y+.077+.05*cos(a),z*1.1,.014,.017,.018,n=7)
            elif slot=='Apples':
                m.oval('red' if j%4 else 'leaf',x,y,z,.04,.038,.042,n=9)
                m.trace('dark',[(x,y+.03,z,.0027),(x+.005,y+.049,z,.002)],n=4,smooth=1)
            else:
                m.oval('brass' if j%2 else 'verdigris',x,y,z,.047,.044,.041,n=6)
        m.finish()

    m=Form('Firewood')
    for j in range(13):
        a=j*2.4;r=.03*sqrt(j)
        x=r*cos(a);y=r*sin(a)-.162
        m.trace('oak' if j%3 else 'dark',[(x,y,-.398+.059*sin(j),.028),(x+.012,y,.033,.031),
               (x,y,.29,.027),(x+.01,y,.346+.066*cos(j),.021),(x+.01,y,.349+.066*cos(j),.001)],n=8)
    for z in [-.185,.18]:
        for i in range(3):
            m.trace('hemp',[(.127*cos(a*pi/12),-.155+.129*sin(a*pi/12),z+i*.009,.005) for a in range(25)],guide=(0,0,1),smooth=1,n=6,flutes=3)
    grip(m)
    m.finish()

    m=Form('Towline')
    for j in range(6):
        m.trace('hemp' if j%2 else 'cord',[(.014*cos(2*a)+.014*(j-2.5),-.18+.18*cos(a),.101*sin(a)+.002*j,.013)
          for a in [q*pi/17 for q in range(35)]],n=8,guide=(1,0,0),flutes=3,smooth=1)
    for j in range(5):m.band('hide',-.147+j*.011,.062,.123,.012,n=20)
    m.trace('cord',[(.021,-.2,.105,.012),(.075,-.33,.111,.011),(.05,-.42,.09,.009)],n=6)
    m.finish()

    # Flat objects have their right edge at the origin. Both hands
    # contact the short edges. The page block is deliberately uneven.
    for slot in ['Account book','Pine boards']:
        m=Form(slot);book=slot=='Account book';d=.125 if book else .088
        def slab(k,x,y,z,w,h,r):
            m.loft(k,[(y-h,.001,.001,z,x),(y-h,w*.97,r*.98,z,x),(y-h*.73,w,r,z,x),(y+h*.69,w,r,z,x),(y+h,w*.97,r*.98,z,x),(y+h,.001,.001,z,x)],
              lambda p,u,v,a,j:p.__setitem__(slice(0,3),[x+w*abs(u)**.29*(1 if u>0 else -1)*(1 if j not in (0,5) else .01),p[1],z+r*abs(v)**.29*(1 if v>0 else -1)*(1 if j not in (0,5) else .01)]),n=20)
        slab('hide' if book else 'oak',.162,-.009,0,.175,.012,d)
        if book:
            for x in [.081,.243]:
                for j in range(3):slab('cord' if j!=2 else 'white',x,.004+.009*j,0,.078,.0048,d-.006)
                for j in range(11):
                    z=-.083+j*.0152
                    m.trace('crease',[(x-.051,.027,z,.0012),(x-.014,.0273,z+.0015,.0011),
                                      (x+.051-.037*(j%5==1),.027,z,.0007)],n=4,smooth=1)
            m.trace('north',[(.184,.028,.116,.005),(.165,.033,-.074,.004),(.171,.016,-.131,.006),(.176,-.04,-.149,.004)],n=6)
        else:
            slab('fawn',.162,.011,.015,.19,.012,.057)
            m.trace('brass',[(.052,.027,-.015,.002),(.062,.027,.039,.002),(.193,.028,.032,.001)],n=5)
        m.finish()

    m=Form('Grass sickle')
    m.loft('oak',[(-.792,.002,.003),(-.781,.017,.022),(-.19,.018,.021,.054),(.088,.017,.02),(.196,.014,.016,-.025),(.204,.001,.002,-.027)],n=12)
    for j in range(11):m.band('hide',-.075+.015*j,.021,.022,.017,x=0,z=.012-.001*j,n=10)
    m.band('iron',-.748,.024,.027,.046,n=10)
    m.trace('steel',[(0,-.766,0,.037),(0,-.789,.162,.061),(0,-.786,.46,.046),
                      (0,-.758,.648,.019),(0,-.746,.707,.001)],flat=.13,n=9,guide=(1,0,0))
    m.trace('edge',[(0,-.792,.061,.003),(0,-.839,.184,.004),(0,-.828,.432,.003),
                     (0,-.784,.594,.002),(0,-.747,.7,.001)],n=5)
    m.finish()
    m=Form('Frame saw')
    # Local +Y is the actual palm grip, independent of the forward
    # axis of the saw. The underside of each tooth meets the kerf.
    m.trace('oak',[(0,-.106,.054,.008),(0,-.091,.02,.027),(0,-.064,0,.022),
        (0,.067,0,.022),(0,.094,.018,.024),(0,.092,.063,.021),(0,.062,.123,.02)],n=13,smooth=3)
    m.trace('oak',[(0,-.086,.034,.027),(0,-.069,.106,.022),(0,-.061,.124,.03),(0,.077,.113,.025)],n=11)
    for i in range(12):
        m.band('suede' if i%2 else 'hide',-.056+.01*i,.0225,.0237,.011,.0007,n=12)
    def edge(z):return -.103+(z-.134)*.031
    for side in (-1,1):
        m.oval('brass',side*.019,-.041,.116,.009,.009,.008,n=9)
        m.oval('old',side*.019,.041,.116,.009,.009,.008,n=9)
        m.rows('steel' if side>0 else 'iron',[[((side*.003,y,z),k) for z,y in [
            (.117,edge(.117)+w*.149),(.298,edge(.298)+w*.127),
            (.531,edge(.531)+w*.081),(.651,edge(.651)+w*.053)]] for w,k in
            [(0,.736),(.113,1.63),(.153,.73),(.929,.746),(1,1.133)]],False)
        for i in range(39):
            a=.136+i*.013
            m.rows('silver',[[((side*x,edge(z)-v,z+t),q) for z in [a,a+.0122-2*t]]
                for t,x,v,q in [(0,.003,0,.69),(.0059,.0019,.011,1.45)]],False)
    m.finish()

smithy()
village_tools()

def river_spear():
    # A short barbed dart lashed to a birch shaft, balanced just below
    # centre. Its origin is the centre of Lina's palm through the release.
    m=Form('River dart')
    m.loft('hemp',[(-.637,.002,.001),(-.634,.014,.013),(-.561,.014,.015),(-.13,.018,.018),
                   (.115,.017,.017),(.425,.014,.014),(.503,.016,.015)],n=12)
    for i in range(-6,7):m.band('suede' if i%2 else 'hide',i*.018,.021,.022,.018,n=12)
    for y in [-.127,.124,-.58,.351,.38,.421]:
        m.band('verdigris' if y>.12 else 'brass',y,.0218,.0224,.013,n=12)
    for s in [-1,1]:
        m.trace('north',[(s*.011,-.57,.013,.008),(s*.039,-.621,.027,.014),
                         (s*.034,-.674,.01,.014),(s*.083,-.712,-.006,.001)],flat=.131,n=6,smooth=3)
    m.loft('steel',[(.414,.021,.022),(.458,.016,.016),(.485,.021,.021),(.542,.013,.028),(.653,.001,.001)],n=10)
    for s in [-1,1]:
        m.trace('edge',[(0,.443,s*.051,.001),(0,.514,s*.021,.012),(0,.626,s*.004,.007),
                        (0,.656,0,.001)],guide=(1,0,0),flat=.59,n=7)
        m.trace('iron',[(s*.016,.481,0,.004),(s*.01,.596,0,.003),(s*.001,.651,0,.0007)],n=5)
    m.finish()
river_spear()
