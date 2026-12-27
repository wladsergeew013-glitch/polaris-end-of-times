"""Original boar, snowshoe hare and ewe. The skeleton is in metres.
A stride has a stance interval at constant ground speed and one curved
recovery. The short and long bounds of the hare share its ear motion.
"""
import math
import numpy as np
from wildforms import Sculpt,smooth

sin,cos,pi,tau=math.sin,math.cos,math.pi,math.tau


def eye(c,p,i,r,angle=.91):
    x,y,z=p
    n=np.array([i*sin(angle),0,cos(angle)])
    for material,color,offset in [(.94,'#171111/0.93',0),(.604,'#aa621c/0.73',.429),
                                  (.384,'#16100e/0.96',.581),(.149,'#fbedbd/1.53',.82)]:
        k=r*material
        c.oval(color,(x*i,y+(k if material<.17 else 0),z)+n*r*offset,
               (k,k*.931,k*.608),angle=i*angle,n=10,lat=6)


def body(c,path,mat):
    c.loft(mat,path,26,4,'Body',rib=.016,axis=(0,0,1))
    pos=c.pts[-1]
    weight=smooth((pos[:,2]-path[-5][2])/(path[-2][2]-path[-5][2]))
    c.weights[-1][:,0]=1-weight;c.weights[-1][:,1]=weight


def tusker(c):
    body(c,[(0,.581,-.884,.036,.049),(0,.618,-.816,.209,.242),
       (0,.621,-.599,.287,.308),(0,.635,-.345,.314,.341),
       (0,.653,-.046,.34,.394),(0,.686,.181,.35,.421),
       (0,.702,.317,.348,.433),(0,.705,.468,.321,.391),
       (0,.656,.643,.256,.32),(0,.597,.799,.228,.234),
       (0,.555,.868,.188,.18),(0,.499,.993,.144,.123),
       (0,.462,1.116,.114,.101),(0,.457,1.182,.087,.078)],0)
    # Black and pink snout, crease, whiskers and two pairs of tusks.
    c.loft('#593837/0.37',[(0,.465,1.092,.107,.081),(0,.468,1.176,.119,.084),
        (0,.476,1.21,.133,.089),(0,.473,1.244,.122,.079),(0,.472,1.251,.039,.037)],18)
    c.loft('#6b5746',[(0,.403,.748,.179,.067),(0,.383,.881,.14,.069),
        (0,.354,1.028,.116,.048),(0,.347,1.137,.091,.031),
        (0,.362,1.167,.036,.021)],n=16)
    for i,side in [(-1,'R'),(1,'L')]:
        c.oval('#170f0f/0.31',(.052*i,.484,1.245),(.021,.031,.011),angle=i*.11)
        c.loft('#221819/0.37',[(i*.176,.419,.826,.009),(i*.136,.391,.967,.019),
                 (i*.101,.377,1.076,.016),(i*.061,.379,1.159,.006)],n=7)
        c.loft('#deb982/0.31',[(.113*i,.382,.919,.037),(.162*i,.388,.996,.044),
            (.212*i,.428,1.053,.04),(.249*i,.533,1.058,.026),
            (.26*i,.627,1.033,.013),(.244*i,.658,.987,.002)],11,3)
        c.loft('#b6996e/0.35',[(.115*i,.491,1.059,.028),(.147*i,.457,1.087,.022),
                 (.183*i,.449,1.092,.012),(.206*i,.464,1.09,.001)],9)
        eye(c,(.187,.69,.832),i,.029,1.08)
        c.loft('#30221e',[(.152*i,.697,.894,.004),(.19*i,.718,.839,.018),
                (.22*i,.742,.779,.022),(.239*i,.764,.724,.006)],9)
        c.loft(0,[(.174*i,.743,.64,.078,.073),(.219*i,.836,.617,.11,.074),
              (.267*i,.956,.564,.066,.049),(.309*i,1.073,.544,.009,.011)],n=13,bone='Ear.'+side)
        c.loft('#6c4638',[(.195*i,.818,.702,.031,.013),(.226*i,.873,.677,.067,.017),
                (.266*i,.969,.614,.041,.013),(.302*i,1.039,.573,.005,.008)],9,bone='Ear.'+side)
    c.loft(1,[(0,.698,-.791,.034),(0,.749,-.918,.031),
        (0,.633,-1.013,.018),(0,.474,-1.03,.026),(0,.367,-.996,.006)],n=8,bone='Tail')
    # A short raised comb that follows the upper silhouette.
    c.loft(1,[(0,.922,-.512,.021,.014),(0,1.022,-.189,.081,.033),
           (0,1.123,.266,.096,.073),(0,1.092,.427,.084,.093),
           (0,1.017,.568,.072,.062),(0,.907,.689,.022,.021)],n=13,bone='Body')


def leveret(c):
    body(c,[(0,.162,-.322,.033,.047),(0,.178,-.279,.104,.118),
       (0,.187,-.171,.119,.143),(0,.188,-.092,.117,.148),
       (0,.179,.032,.105,.116),(0,.193,.127,.097,.117),
       (0,.253,.179,.07,.092),(0,.312,.219,.079,.084),
       (0,.325,.269,.079,.09),(0,.314,.321,.067,.063),
       (0,.293,.365,.053,.041),(0,.299,.394,.021,.019)],0)
    c.oval('#ccbfac',(0,.203,-.322),(.064,.061,.071),'Tail')
    c.oval('#58433a/0.31',(0,.306,.394),(.021,.012,.009))
    c.oval('#dad1bc',(0,.268,.355),(.036,.015,.022))
    for i,side in [(-1,'R'),(1,'L')]:
        c.oval('#c9b297',(.034*i,.29,.367),(.027,.025,.02))
        eye(c,(.063,.334,.319),i,.0178,1.052)
        c.loft('#534539',[(.066*i,.35,.34,.003),(.071*i,.355,.322,.004),
            (.074*i,.344,.283,.002)],n=7)
        c.loft(0,[(i*.029,.354,.258,.019,.016),
            (i*.037,.422,.243,.027,.02),(i*.049,.503,.202,.036,.022),
            (i*.066,.592,.176,.027,.015),(i*.073,.652,.16,.003,.007)],n=13,bone='Ear.'+side)
        c.loft('#b68573',[(i*.031,.391,.265,.008,.003),(i*.038,.44,.255,.014,.006),
            (i*.05,.508,.223,.026,.008),(i*.065,.59,.19,.018,.005),
            (i*.069,.617,.174,.003,.005)],n=10,bone='Ear.'+side)
        c.loft('#39312e',[(i*.061,.572,.183,.017,.014),
            (i*.07,.613,.168,.023,.014),(i*.073,.65,.16,.012,.009),
            (i*.073,.66,.157,.002,.003)],n=9,bone='Ear.'+side)
        for k in range(5):
            c.loft('#c0ae9c',[(i*.046,.278+k*.005,.37,.0008),(i*.078,.281+k*.008,.375,.0007),
                (i*.122,.27+k*.016,.378-k*.006,.0003)],n=4)


def snowdrop(c):
    body(c,[(0,.496,-.624,.068,.096),(0,.539,-.573,.198,.257),
        (0,.554,-.402,.284,.319),(0,.549,-.112,.294,.311),
        (0,.556,.145,.297,.326),(0,.566,.328,.281,.33),
        (0,.62,.432,.232,.304),(0,.691,.534,.187,.246),
        (0,.774,.629,.17,.176),(0,.759,.726,.15,.166),
        (0,.692,.809,.116,.134),(0,.633,.898,.098,.081),
        (0,.639,.926,.051,.041)],0)
    p=c.pts[0]
    c.mat[0][p[:,2]>.595]=1
    c.oval(0,(0,.559,-.62),(.089,.16,.081),'Tail')
    c.oval('#2c1f1c/0.55',(0,.644,.914),(.056,.026,.026))
    c.oval('#433028',(0,.587,.87),(.063,.021,.046))
    c.loft('#992f20',[(0,.674,.5,.195,.214),(0,.7,.526,.195,.223),
         (0,.713,.545,.192,.215)],n=26)
    c.loft('#b79553/0.39',[(0,.369,.697,.059,.046),(0,.381,.697,.054,.043),
          (0,.443,.697,.036,.03),(0,.455,.697,.012,.018)],n=13,axis=(0,1,0))
    c.loft('#5d3321',[(0,.436,.69,.018),(0,.516,.653,.019),(0,.538,.581,.013)],n=8)
    for i,side in [(-1,'R'),(1,'L')]:
        eye(c,(.143,.776,.766),i,.028,1.012)
        c.loft(1,[(.129*i,.848,.647,.063,.041),
            (.194*i,.852,.647,.061,.042),(.302*i,.817,.611,.063,.031),
            (.388*i,.786,.603,.004,.005)],bone='Ear.'+side,normal=(0,1,0))
        c.loft('#935d46',[(.162*i,.838,.68,.012,.023),
            (.249*i,.822,.669,.03,.021),(.351*i,.788,.632,.005,.005)],
            bone='Ear.'+side,normal=(0,1,0))
    c.loft(0,[(0,.929,.592,.108,.082),(0,.926,.691,.136,.084),
              (0,.879,.766,.106,.051),(0,.852,.787,.018,.017)],n=15)
    for j in range(91):
        z=c.rng.uniform(-.524,.424)
        a=c.rng.uniform(-1.951,1.951)
        r=c.rng.uniform(.076,.124)
        c.oval(0,(.224*sin(a),.561+.239*cos(a),z),(r,r,r),'Body',n=8,lat=6)


def leg(c,name,origin,side,k):
    hare=name=='Hare';boar=name=='Boar';front=k>0
    prefix=('Fore' if front else 'Back')+('.L' if side>0 else '.R')
    if hare:
        u,v,w=(.206,.102,.018) if front else (.202,.096,.019)
        a,b,d=(.132,.096,.172) if front else (-.184,-.255,-.133)
        wid=.067 if front else .092
        r,s,t=(.054,.031,.019) if front else (.094,.061,.027)
    elif boar:
        u,v,w=(.653,.337,.078) if front else (.614,.331,.074)
        a,b,d=(.397,.302,.451) if front else (-.553,-.696,-.589)
        wid=.201 if front else .189
        r,s,t=(.163,.086,.057) if front else (.159,.09,.054)
    else:
        u,v,w=.56,.268,.062
        a,b,d=(.336,.29,.353) if front else (-.399,-.493,-.446)
        wid=.153
        r,s,t=.102,.052,.04
    x=side*wid
    for part,y,z in zip(['Hip','Knee','Foot'],[u,v,w],[a,b,d]):
        origin[prefix+part]=(x,y,z)
    hip=prefix+'Hip'
    if hare and not front:
        c.loft(0,[(x*.83,u+.081,a,.043,.095),(x,u,a+.021,r*.72,r*1.193),
                (x,v+.031,b+.08,s*1.16,s*1.719),(x,v,b+.01,s*.71,s*.929),
                (x,v-.018,b-.032,.003,.008)],n=12,bone=hip)
        c.loft(0,[(x,v+.037,b,.044,.051),(x,v,b,.04,.043),
             (x,w+.034,b+.065,.027,.027),(x,w,d,.025,.021)],n=12,bone=prefix+'Knee')
        c.oval('#b59b78',(x,w,d+.025),(.033,.02,.102),prefix+'Foot',n=11)
    else:
        c.loft(0,[(x*.76,u+r*.88,a,r*.63,r*.571),(x,u,a,r,r*1.277),
            (x,(u+v)*.5,(a+b)*.5+(0 if front else r*.397),r*.884,r*1.207),
            (x,v+.011,b,s,s*1.173),(x,v-.05*s/.088,b,s*.971,s),
            (x,(v+w)*.5,(b+d)*.5,t*.927,t*1.125),(x,w,d,t,t),
            (x,w*.689,d+.003,t*.854,t*.941)],n=13,steps=3,bone=hip,axis=(0,-1,0))
        a0=c.pts[-1]
        l=c.weights[-1];l[:]=0
        high=smooth((a0[:,1]-v+s*.765)/(s*2.091))
        low=smooth((v-s*.584-a0[:,1])/(v-w))
        l[:,c.bones.index(hip)]=high
        l[:,c.bones.index(prefix+'Knee')]=(1-high)*(1-low)
        l[:,c.bones.index(prefix+'Foot')]=(1-high)*low
        if not hare:c.mat[-1][a0[:,1]<v*1.13]=1
        if hare:
            c.oval('#c7af92',(x,w,d+.018),(.021,.017,.041),prefix+'Foot',n=10)
        else:
            for j in [-1,1]:
                h=x+j*t*.451
                c.loft('#34261e/0.53',[(h,w,d,t*.611,t),
                     (h,w*.39,d+t*.549,t*.641,t*1.498),
                     (h,.006,d+t*.633,t*.62,t*1.484),
                     (h,.002,d+t*.711,t*.56,t*1.287)],n=10,steps=1,bone=prefix+'Foot',axis=(0,-1,0))


def qmul(p,q):
    x,y,z,w=p;a,b,c,d=q
    return np.array([w*a+d*x+y*c-b*z,w*b+d*y+z*a-c*x,w*c+d*z+x*b-a*y,w*d-x*a-y*b-z*c])


def rotation(x=0,y=0,z=0):
    return qmul([0,0,sin(z*.5),cos(z*.5)],qmul([0,sin(y*.5),0,cos(y*.5)],[sin(x*.5),0,0,cos(x*.5)]))


def turn(q,v):
    x,y,z,w=q
    a,b,c=v
    s=2*(y*c-z*b);t=2*(z*a-x*c);u=2*(x*b-y*a)
    return np.array([a+w*s+y*u-z*t,b+w*t+z*s-x*u,c+w*u+x*t-y*s])


def pitch(v):
    return math.atan2(-v[2],-v[1])


def step(p,stance,stride,lift):
    p%=1
    if p<stance:return -stride*(p-.5*stance),0
    f=(p-stance)/(1-stance)
    return stride*((.5*stance-f*(1-stance))-.999*stance+smooth(f)),lift*sin(pi*f)**1.39


def frame(name,origin,clip,u):
    hare=name=='Hare';boar=name=='Boar'
    run=clip=='run';walk=clip in ('run','walk')
    dead=smooth((u-.028)/.728) if clip=='death' else 0
    lunge=sin(pi*smooth((u-.122)/.716))**2 if clip=='attack' else 0
    arch=sin(u*tau);recoil=sin(pi*u)**2 if clip=='flinch' else 0
    blink=sin(pi*u)**8
    peck=smooth(min(u/.176,(1-u)/.182)) if clip=='eat' else 0
    alert=sin(pi*u)**2 if clip=='look' else 0
    hip=origin['Body'];out={}
    jump=math.sin((u-.242)*tau) if walk else 0
    rate=.33 if hare else 1
    down=.13 if hare else .31 if boar else .24
    h=(.01*arch+(.057 if run else .022)*jump**2 if walk else .008*arch)*rate
    rx=(.142 if run else .034)*jump-.158*lunge+.09*recoil+(.122 if boar else .256)*peck
    if hare and walk:
        h+=max(jump,0)*(.093 if run else .056)
        rx+=.186*sin(u*tau+1.452)
    q=rotation(rx,.021*arch,.034*arch+dead*1.563)
    h-=peck*(.028 if boar else .047 if hare else .061)
    pos=hip+np.array([-.077*dead*rate,h+(.041*lunge-.056*recoil)*rate+(down-hip[1])*dead,-.07*rate*recoil])
    def attach(label,parent,d):
        p,q=out[parent]
        out[label]=(p+turn(q,origin[label]-origin[parent]),qmul(q,d))
    out['Body']=(pos,q)
    nod=.039*arch+.071*jump+.14*dead-.15*alert+.162*recoil
    if clip=='attack':nod+=.45*sin(pi*min(1,u/.541))-.354*sin(pi*smooth((u-.33)/.413))
    nod+=peck*(.351 if boar else 1.019)+peck*.052*sin(u*tau*6)
    if hare and alert:nod-=.198*alert
    attach('Head','Body',rotation(nod,(.556*alert+.067)*sin(tau*u),.062*arch+dead*.148))
    attach('Tail','Body',rotation(.097*arch,.473*sin(3*tau*u),0))
    for side in ['.L','.R']:
        i=1 if side=='.L' else -1
        e=-.74*dead-.096*arch+(.42*sin(4*tau*u+i*.771)*blink if not walk else .133*jump)
        if hare:e-=.394*int(walk)
        attach('Ear'+side,'Head',rotation(e,.071*jump,i*(.022*arch+.241*blink)))
        for front in (True,False):
            prefix=('Fore' if front else 'Back')+side
            leg,knee,paw=[prefix+s for s in ('Hip','Knee','Foot')]
            attach(leg,'Body',rotation())
            a,b,c=[origin[k] for k in (leg,knee,paw)]
            A=out[leg][0]
            dz,dy=0,0
            if walk:
                if hare:
                    phase=(.395 if front else 0)+(.041 if i>0 else 0)
                    dz,dy=step(u+phase,.212 if run else .326,.836 if run else .418,.104 if run else .054)
                    dy+=.53*h
                elif run:
                    phase=(0 if front else .465)+(.124 if i>0 else 0)
                    dz,dy=step(u+phase,.29,1.744 if boar else 1.483,.219 if boar else .193)
                    dy+=.051*max(0,sin((u-.41)*tau))
                else:
                    phase=(.5 if i>0 else 0)+(.19 if front else 0)
                    dz,dy=step(u+phase,.584,.816 if boar else .735,.106)
            target=c+np.array([0,dy,dz])
            target[2]+=lunge*(.134 if front else -.061)
            target[1]+=.083*lunge*int(front)
            target=target*(1-dead)+dead*(pos+turn(q,c-hip+np.array([0,.045*rate,(.096 if front else -.087)*rate])))
            v=target-A
            d=max(1e-6,np.hypot(v[1],v[2]))
            l,r=np.linalg.norm(a-b),np.linalg.norm(b-c)
            f=(l*l+d*d-r*r)/(2*d)
            k=math.sqrt(max(0,l*l-f*f))
            fromhip=np.array([v[0]*.5,(f*v[1]+k*v[2])/d,(f*v[2]-k*v[1])/d])
            B=A+fromhip
            fk=rotation(pitch(fromhip)-pitch(b-a))
            sk=rotation(pitch(target-B)-pitch(c-b))
            toe=rotation(-.465*dy/rate+.263*dz,0,dead*1.521)
            out[leg]=(A,fk);out[knee]=(B,sk);out[paw]=(target,toe)
    return [[*(p*1024),*(q*32760),4096] for p,q in (out[k] for k in origin)]


def native(name):
    hare=name=='Hare';boar=name=='Boar'
    anchor=(0,.186,-.013) if hare else (0,.646,0) if boar else (0,.547,0)
    head=(0,.267,.207) if hare else (0,.669,.617) if boar else (0,.651,.471)
    ears=(.034,.364,.266) if hare else (.209,.796,.621) if boar else (.161,.849,.639)
    tail=(0,.181,-.264) if hare else (0,.741,-.811) if boar else (0,.594,-.555)
    origin={'Body':anchor,'Head':head,'Ear.L':ears,'Ear.R':(-ears[0],*ears[1:]),'Tail':tail}
    for side in ['.L','.R']:
        for k in ['Fore','Back']:
            for j in ['Hip','Knee','Foot']:origin[k+side+j]=None
    names=list(origin)
    empty=np.empty((0,3))
    c=Sculpt(names,['Fleece','Dark'],empty,np.empty((0,len(names))),np.empty(0,dtype=int),empty.astype(int))
    c.pts.clear();c.mat.clear();c.weights.clear();c.tri.clear()
    if boar:tusker(c)
    elif hare:leveret(c)
    else:snowdrop(c)
    for i in [-1,1]:
        for j in [-1,1]:leg(c,name,origin,i,j)
    c=Sculpt(names,c.slots,*c.final())
    if boar:
        c.coat(1762,lambda x,y,z,m,n:(y>.626)&(m<2)&(z<.686),.121,[0,-.331,-.846])
        c.coat(1067,lambda x,y,z,m,n:(y>.962)&(z<.553)&(z>-.428)&(n[:,1]>.19),.162,[0,.777,-.88],1)
        c.coat(511,lambda x,y,z,m,n:(y<.443)&(y>.31)&(z<.416)&(m==0),.087,[0,-1,-.169])
    elif hare:
        c.coat(1048,lambda x,y,z,m,n:(y>.051)&(y<.318)&(z<.184),.027,[0,-.493,-.813])
    else:c.coat(1611,lambda x,y,z,m,n:(y>.327)&(m==0),.053,[0,-1,-.176])
    inv=np.tile(np.eye(4),(len(names),1,1))
    origin={k:np.asarray(p) for k,p in origin.items()}
    for j,k in enumerate(names):inv[j,:3,3]=-origin[k]
    sequence=[]
    for clip,duration in [('rest',3.24),('look',3.6),('walk',1.06),('run',.59),('eat',5.81),('attack',1.16),('death',1.03),('flinch',.48)]:
        count=31 if clip in ('walk','run','attack') else round(duration*18)+1
        sequence.append((clip,duration,np.asarray([frame(name,origin,clip,u) for u in np.linspace(0,1,count)])))
    return names,c.slots,inv,*c.final(),None,sequence
