"""Two different apparitions on the same broad-shouldered skeleton.
The wood elder's mask is cut from a split stump. The ferryman's water
spirit has a catfish skull, pectoral fans and bead chains made of shells.
"""
import math
import numpy as np


def claws(c,wood):
    for i,side in [(1,'.L'),(-1,'.R')]:
        for bone,x,z in [('Index3',2.175,.058),('Middle3',2.29,-.15),('Pinky3',2.16,-.324),('Thumb2',1.81,.259)]:
            k=1 if bone!='Thumb2' else .5
            z*=1 if wood else .93
            c.loft('#3b291a/0.28' if wood else '#b3b396/0.47',[
                (i*(x-.06),1.85,z,.072),(i*x,1.882,z,.062),
                (i*(x+.129*k),1.83,z+.072*(1-k),.031),
                (i*(x+.198*k),1.703,z+.136*(1-k),.003)],8,2,bone+side,normal=(0,0,1))
        if not wood:continue
        for j in range(7):
            a=math.tau*j/7
            y,z=math.cos(a),math.sin(a)
            c.loft('#715a41',[(i*1.231,1.81+y*.12,-.151+z*.13,.066),
                 (i*1.42,1.81+y*.208,-.151+z*.208,.081),
                 (i*1.654,1.801+y*.22,-.151+z*.18,.067),
                 (i*1.764,1.84+y*.154,-.151+z*.148,.016)],7,2,'LowerArm'+side,normal=(0,1,0),rib=.087)
        for j in range(4):
            c.loft('#5a4a36',[(i*(1.34+.084*j),1.802,-.249,.063),
                  (i*(1.27+.1*j),1.889,-.401,.06),
                  (i*(1.21+.1*j),1.93,-.556-j*.061,.004)],7,2,'LowerArm'+side,normal=(0,1,0))


def fork(c,i,start,length,rng,depth=0,anchor='Head'):
    """Tapering irregular forks, not a rotationally symmetric crown."""
    r=(.128,.068,.036)[depth]*rng.uniform(.86,1.13)
    p=np.asarray(start)
    points=[(*p,r*1.21)]
    for j in range(4):
        # The right tine was snapped, the left one still carries berries.
        p=p+length*np.array([i*rng.uniform(.048,.281),rng.uniform(.118,.357),rng.uniform(-.292,.12)])
        points.append((*p,r*(.83,.684,.353,.016)[j]))
        if j in (0,1) and depth<2 and (j!=1 or depth==0):
            fork(c,i*(1 if depth or j==0 else -1),p,length*rng.uniform(.38,.66),rng,depth+1,anchor)
        if depth==2 and j==2 and rng.uniform()<.32:
            for k in range(5):
                c.oval('#8d2a19/0.22',p+rng.uniform(-.038,.038,3)+(0,-.071,0),(.026,.036,.026),anchor,n=6,lat=4)
            c.loft('#493a24',[[*p,.011],[p[0],p[1]-.08,p[2],.004]],5,1,anchor)
    c.loft('#57432b' if depth else '#67523b',points,n=9,steps=2,bone=anchor,rib=.106)


def timber(c):
    rng=c.rng
    # Deep socket. Several overlapping strips, chipped at the ends, form the face.
    c.loft('#33251c',[(0,1.73,.26,.192,.191),(0,1.88,.275,.267,.288),
        (0,2.139,.217,.371,.41),(0,2.383,.19,.383,.339),(0,2.539,.196,.239,.252),
        (0,2.592,.208,.056,.075)],n=19,rib=.09)
    c.loft('#80674a',[(0,1.929,.658,.016,.018),(0,2.006,.723,.062,.05),
        (0,2.131,.684,.058,.081),(0,2.25,.618,.061,.071),
        (0,2.407,.534,.052,.067),(0,2.703,.461,.005,.006)],8,rib=.12)
    for i in [-1,1]:
        a=i*.386
        c.oval('#161411/0.32',(i*.14,2.152,.572),(.162,.099,.056),angle=a)
        c.oval('#ee982f/2.95',(i*.14,2.152,.611),(.097,.024,.022),angle=a)
        c.oval('#ffee9a/3.3',(i*.123,2.159,.619),(.014,.046,.017),angle=a,n=8)
        c.loft('#997753',[(i*.024,2.183,.663,.041),(i*.11,2.217,.651,.044),
            (i*.266,2.284,.556,.071),(i*.389,2.346,.39,.046),(i*.49,2.589,.204,.004)],10,normal=(0,1,0),rib=.166)
        c.loft('#654731',[(i*.025,2.066,.612,.059),(i*.112,2.078,.626,.047),
            (i*.214,2.116,.581,.04),(i*.298,2.18,.498,.071),(i*.431,2.453,.32,.017)],10,normal=(0,1,0))
        c.loft('#8a704a',[(i*.064,1.754,.536,.012),(i*.183,1.991,.624,.058),
            (i*.202,2.058,.575,.071),(i*.316,2.186,.45,.059),(i*.463,2.248,.251,.005)],7,rib=.12)
        for j in range(6):
            w=(j+1)*.056
            c.loft(['#715236','#896746','#907655'][j%3],[(i*w,2.217+w*.41,.659-w*w*2,.031),
               (i*w*1.12,2.394,.556-w*w*1.43,.063),(i*w*1.16,2.513,.456-w*w,.04),
               (i*(w+.027),2.57+rng.uniform(0,.294),.32-w*w*.53,.003)],n=6,rib=.08)
        for j in range(9):
            c.loft('#645033' if j%2 else '#4e4b25',[(i*.294,2.233,.321-j*.048,.084),
                (i*(.333+.011*j),1.986,.299-.027*j,.08),
                (i*(.438+.025*j),1.832,.213-.036*j,.059),
                (i*(.434+.031*j),1.596+rng.uniform(-.23,.22),.293-.052*j,.003)],7,rib=.13)
        fork(c,i,(i*.241,2.366,.091),.981 if i>0 else .75,rng)
        # A mantle of knotted wood over the mobile shoulders.
        side='.L' if i>0 else '.R'
        for j in range(8):
            f=j/8
            x=.38+f*.466
            c.loft('#63503a',[(i*x,1.854,-.066,.126),
                 (i*(x+.124),2.051,-.169,.096),
                 (i*(x+.197),2.184+rng.uniform(-.09,.104),-.263,.041),
                 (i*(x+.307),2.336+rng.uniform(-.1,.19),-.436,.005)],7,2,'UpperArm'+side,rib=.11)
        for j in range(5):
            c.loft('#75603d',[(i*.027,1.28+j*.091,.117,.037),
                (i*.285,1.354+j*.083,.119,.046),(i*.477,1.355+j*.083,-.003,.039),
                (i*.458,1.309+j*.079,-.311,.018)],7,2,'Torso',normal=(0,1,0))
    for j in range(39):
        x=rng.uniform(-.293,.293)
        z=.483-x*x*1.45+rng.uniform(-.058,.059)
        length=rng.uniform(.326,.755)-abs(x)*.47
        c.loft(['#575629','#685939','#393e21','#6c693c'][j%4],[
             (x,2.065,z,.066),(x*1.04,1.929,z+.079,.058),
             (x*.919,1.91-length*.53,z+.056,.035),(x*1.106,1.891-length,z+.041,.004)],n=6)
    c.coat(1760,lambda x,y,z,m,n:(y>.792)&(m==2)&(np.abs(x)<.915),.221,[0,-1,.136],color='#4a5227')
    # One old, rusting iron trap on the left horn.
    for j in range(4):
        c.oval('#af4822/0.36',(.315+j*.049,2.498+j*.076,.051-j*.02),(.132,.029,.134),n=11,lat=4)


def river(c):
    rng=c.rng
    base='#3c6053/0.19'
    # Seek the silhouette of a wels catfish, with pale flesh below a wide jaw.
    c.loft(base,[(0,1.808,.181,.252,.24),(0,1.968,.257,.458,.403),
        (0,2.183,.284,.479,.48),(0,2.34,.234,.381,.423),
        (0,2.459,.189,.286,.28),(0,2.534,.123,.143,.163)],n=24)
    c.oval('#141515/0.44',(0,2.022,.679),(.416,.108,.174),n=24,lat=12)
    c.oval('#b4a57e/0.12',(0,1.939,.554),(.402,.107,.323),n=22,lat=10)
    c.oval(base,(0,2.133,.562),(.433,.124,.367),n=24,lat=10)
    for i in [-1,1]:
        c.oval('#182420/0.8',(i*.293,2.259,.598),(.155,.103,.071),angle=.68*i)
        c.oval('#75cca4/1.94',(i*.299,2.253,.642),(.082,.059,.046),angle=.68*i)
        c.oval('#0f1b1b/0.95',(i*.314,2.254,.672),(.019,.059,.017),angle=.68*i)
        c.oval('#f6ffee/2.11',(i*.287,2.266,.687),(.013,.012,.008),n=7,lat=6)
        c.loft('#425848/0.096',[(i*.117,2.213,.707,.015),
            (i*.204,2.295,.718,.048),(i*.306,2.36,.636,.066),
            (i*.419,2.416,.421,.064),(i*.48,2.507,.146,.006)],10,normal=(0,1,0))
        c.loft('#9c9764/0.16',[(0,1.986,.866,.023),(i*.131,1.99,.856,.027),
             (i*.314,2.004,.755,.033),(i*.427,2.04,.594,.024)],10,normal=(0,1,0))
        c.loft('#364236/0.115',[(0,2.077,.909,.016),(i*.189,2.081,.87,.027),
             (i*.326,2.078,.791,.021),(i*.426,2.057,.608,.023)],9,normal=(0,1,0))
        c.loft('#949564/0.16',[(i*.236,2.162,.794,.043),(i*.42,2.134,.801,.032),
            (i*.581,2.054,.76,.023),(i*.731,1.834,.544,.015),
            (i*.816,1.741,.249,.004)],9,3,normal=(0,1,0))
        for j in range(7):
            a=j*.187
            k=rng.uniform(.031,.094)
            z=.75+.137*math.cos(a)
            x=.338*math.sin(a)*i
            c.loft('#cbc8a6/0.41',[(x,2.082,z-.027,.021),
                 (x,2.062,z-.015,.015),(x,2.071-k,z+.008,.001)],7)
        for j in range(4):
            c.loft('#807d54/0.18',[(i*(.092+.048*j),1.946,.794-.031*j,.031),
             (i*(.119+.051*j),1.832,.856-.026*j,.023),
             (i*(.095+.069*j),1.622,.841-.051*j,.017),
             (i*(.077+.081*j),1.416+rng.uniform(-.21,.19),.776-.069*j,.003)],7)
        for j in range(7):
            a=j/6
            # Pectoral fin attached at the gill, folded towards the neck.
            c.loft('#3e6353/0.086',[(i*.32,2.35-.31*a,.238,.082),
                (i*.543,2.451-.429*a,.177,.079),
                (i*(.804-a*a*.143),2.619-.635*a,-.128,.014),
                (i*(.868-a*a*.128),2.681-.755*a,-.225,.001)],7,normal=(0,1,0))
        for j in range(4):
            c.loft('#8f8759/0.11',[(i*.342,2.325-.058*j,.42,.032),
                (i*(.435+j*.023),2.229-j*.063,.349,.049),
                (i*.483,2.073-j*.046,.226,.016)],7)
        for j in range(18):
            r=rng.uniform(.018,.049)
            c.oval('#506743/0.21',(i*rng.uniform(.351,.438),rng.uniform(2.081,2.36),rng.uniform(.157,.418)),(r,r,r),n=7,lat=4)
        side='.L' if i>0 else '.R'
        for j in range(6):
            c.loft('#406250/0.14',[(i*(1.254+j*.072),1.799,-.206,.051),
               (i*(1.226+j*.072),1.907,-.341,.064),
               (i*(1.176+j*.09),1.989,-.593+.014*j,.006)],8,2,'LowerArm'+side,normal=(0,1,0))
        # Trophies collected from the old ford.
        for j in range(9):
            y=1.723-j*.064
            c.oval('#344237/0.33',(i*(.449-j*.052),y,.038+j*.017),(.036,.054,.039),'Torso',n=7,lat=5)
            if j%2==1:c.oval('#c7a770/0.33',(i*(.46-j*.052),y-.046,.064+j*.017),(.054,.038,.023),'Torso',n=9,lat=4)
    for j in range(8):
        c.loft('#576a45/0.158',[(0,2.24,.311-.076*j,.091),(0,2.501,.229-.071*j,.066,.083),
            (0,2.731-.012*j,.063-.101*j,.011,.036)],8)
    for i in range(25):
        x=rng.uniform(-.531,.511)
        c.loft('#374932/0.11',[(x*.67,1.95,.101,.049),
             (x,1.702,.103,.034),(x*.893,1.573,.126,.026),(x*1.01,1.501-rng.random()*.286,.181,.003)],6,2,'Torso')


def inhabit(c,wood):
    pos=c.pts[0];bone=c.weights[0];head=c.bones.index('Head')
    # Replace the entire head of the source silhouette including the eyes.
    # Compact vertices so even the workshop bounds only reflect visible skin.
    faces=c.tri[0]
    keep=(bone[:,head]<.476)&((pos[:,1]<1.927)|(pos[:,2]<.127)|(np.abs(pos[:,0])>.477))
    f=faces[keep[faces].all(axis=1)]
    ix,remap=np.unique(f,return_inverse=True)
    c.pts[0]=pos[ix]
    c.tri[0]=remap.reshape(-1,3)
    c.weights[0]=bone[ix]
    c.mat[0]=c.mat[0][ix]
    c.count=len(ix)
    c.loft('#3b4123' if wood else '#446052/0.117',
         [(0,1.641,-.204,.285,.32),(0,1.864,-.174,.398,.424),
          (0,2.101,-.024,.32,.312),(0,2.276,.106,.23,.197)],n=17,bone='Neck',rib=.16 if wood else 0)
    if wood:timber(c)
    else:river(c)
    claws(c,wood)
