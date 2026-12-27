"""Bind-space sculpting for Polaris. No textures, Blender or runtime dependency.
Lofts use the same joints as the surface underneath them. Fur follows the four
local weights, including on the tail. Eyes and jaws use head-space coordinates.
"""
import math
import numpy as np


def unit(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-10)


def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)


def interp(a,steps):
    if steps==1:return a
    p=np.pad(a,((1,1),(0,0)),mode='edge')
    i=np.arange(len(a)-1).repeat(steps)
    t=np.tile(np.arange(steps)/steps,len(a)-1)[:,None]
    left,c,d,right=p[i],p[i+1],p[i+2],p[i+3]
    b=c+.5*t*(d-left+t*(2*left-5*c+4*d-right+t*(right-left+3*(c-d))))
    return np.vstack((b,a[-1]))


def rings(n,count):
    i=np.arange(n*(count-1))
    j=i+1-(i%n==n-1)*n
    return np.vstack((np.c_[i,j,i+n],np.c_[j,j+n,i+n]))


class Sculpt:
    def __init__(self,names,slots,points,weights,materials,faces):
        self.bones=names
        self.slots=slots
        self.pts=[points]
        self.weights=[weights]
        self.mat=[materials]
        self.tri=[faces]
        self.count=len(points)
        self.mouth=None
        self.rng=np.random.default_rng(133123)
    def slot(self,material):
        if isinstance(material,str):
            if material not in self.slots:self.slots.append(material)
            return self.slots.index(material)
        return material
    def add(self,p,f,mat,bone='Head'):
        if isinstance(bone,str):
            influence=np.zeros((len(p),len(self.bones)))
            influence[:,self.bones.index(bone)]=1
        else:influence=bone
        self.weights.append(influence)
        self.mat.append(np.full(len(p),self.slot(mat)) if np.isscalar(mat) else mat)
        self.pts.append(p);self.tri.append(f+self.count);self.count+=len(p)
    def loft(self,mat,path,n=8,steps=2,bone='Head',normal=(1,0,0),rib=0,axis=None):
        """Each cross-section is (x,y,z,radius[,second radius])."""
        c=interp(np.array([(*r,r[3]) if len(r)==4 else r for r in path]),steps)
        p=c[:,:3]
        tangent=unit(np.gradient(p,axis=0)) if axis is None else np.broadcast_to(np.array(axis,dtype='f8'),p.shape)
        nrm=np.array(normal,dtype='f8')
        if np.max(np.abs(tangent@nrm))>.986:
            nrm=np.eye(3)[np.argmin(np.max(np.abs(tangent),axis=0))]
        v=unit(np.cross(tangent,nrm))
        u=np.cross(v,tangent)
        ray=2*math.pi*np.arange(n)/n
        x=(np.cos(ray)*(1+rib*np.cos(ray*4)))[None,:,None]
        y=(np.sin(ray)*(1+rib*np.cos(ray*4)))[None,:,None]
        pos=p[:,None]+(u*np.maximum(c[:,3:4],.0001))[:,None]*x+(v*np.maximum(c[:,4:5],.0001))[:,None]*y
        f=rings(n,len(p))
        cap=np.arange(1,n-1)
        f=np.vstack((f,np.c_[cap+1,cap,cap*0],np.c_[cap*0,cap,cap+1]+n*(len(p)-1)))
        self.add(pos.reshape(-1,3),f,mat,bone)
    def oval(self,mat,center,radii,bone='Head',angle=0,n=12,lat=7):
        a,b=np.meshgrid(np.arange(n)*math.tau/n,np.linspace(-1.567,1.567,lat))
        p=np.stack((np.cos(a)*np.cos(b),np.sin(a)*np.cos(b),np.sin(b)),axis=-1).reshape(-1,3)*radii
        if angle:
            c,s=math.cos(angle),math.sin(angle)
            p[:,[0,2]]=p[:,[0,2]]@np.array([[c,-s],[s,c]])
        self.add(p+np.array(center),rings(n,lat),mat,bone)
    def coat(self,count,choose,length,direction,color=None):
        """Tufts tapered along the growth direction. Avoid exposed card edges."""
        pos=self.pts[0];faces=self.tri[0]
        tri=pos[faces];origin=tri.mean(axis=1)
        norm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
        area=np.linalg.norm(norm,axis=1)
        mask=choose(*origin.T,self.mat[0][faces[:,0]],unit(norm))
        prob=np.maximum(area*mask,0)
        if prob.sum()<1e-10:return
        sel=self.rng.choice(len(tri),count,p=prob/prob.sum())
        f=faces[sel];w=self.rng.dirichlet(np.ones(3),count)
        p=(pos[f]*w[:,:,None]).sum(1)
        weights=(self.weights[0][f]*w[:,:,None]).sum(1)
        pigment=self.mat[0][f[:,0]] if color is None else np.full(count,self.slot(color))
        n=unit(norm[sel])
        a=self.rng.uniform(.36,1.22,size=(count,1))*length
        g=np.broadcast_to(direction,p.shape).copy()+self.rng.normal(0,.176,p.shape)
        g=unit(g-n*(g*n).sum(1,keepdims=True))
        wing=unit(np.cross(g,n))*a*self.rng.uniform(.046,.124,(count,1))
        root=p-n*a*.041
        ridge=p+a*(g*.37+n*.083)
        tip=p+a*(g*.959+n*.192)
        mesh=np.stack((root+wing,root-wing,ridge+wing*.71,ridge-wing*.71,tip),axis=1)
        poly=np.array([[0,1,2],[2,1,3],[2,3,4]])
        self.add(mesh.reshape(-1,3),(poly+np.arange(count)[:,None,None]*5).reshape(-1,3),
                 np.repeat(pigment,5),np.repeat(weights,5,axis=0))
    def final(self):
        return np.vstack(self.pts),np.vstack(self.weights),np.concatenate(self.mat),np.vstack(self.tri)


def dog(c,wolf):
    x,y,z=c.pts[0].T
    # Flatten the underside of the original closed muzzle. Hinge the new
    # mandible just behind the line of the eyes. Retain the upper lip seam.
    off=0 if wolf else .134
    dz=0 if wolf else -.081
    upper=1.955+dz+np.maximum(0,z-2.27-off)*.127
    mask=smooth((z-(2.013+off))/.164)
    y+=np.maximum(0,upper-y)*mask
    def mouth(mat,rows,n=12):
        c.loft(mat,[(a,b+dz,k+off,w,h) for a,b,k,w,h in rows],n)
    dark='#24161b/0.55'
    mouth(dark,[(0,1.982,2.038,.171,.034),(0,1.97,2.137,.171,.049),(0,1.968,2.24,.148,.037),
                (0,1.972,2.332,.138,.027),(0,1.983,2.438,.122,.028),(0,1.997,2.52,.082,.022),
                (0,2.015,2.542,.016,.009)])
    for i in [-1,1]:
        # Skull and eye angle are shared by the dark socket and corneal bead.
        u,v,w=(.231,2.239,2.087) if wolf else (.228,2.152,2.206)
        angle=i*.785
        c.oval('#291b17/0.27',(u*i,v,w),(.071,.041,.039),angle=angle)
        c.oval('#d99031/1.41',((u+.017)*i,v-.003,w+.021),(.033,.028,.021),angle=angle)
        c.oval('#140f0b/0.97',((u+.03)*i,v-.003,w+.034),(.021,.024,.009),angle=angle)
        c.oval('#fff1bb/1.32',((u+.04)*i,v+.009,w+.038),(.008,.007,.006),n=7,lat=4)
        c.loft('#503733' if wolf else '#692c11',
               [(i*(u+.092),v+.041,w-.127,.007),(i*(u+.049),v+.038,w-.034,.023),
                (i*(u-.013),v+.033,w+.029,.017),(i*(u-.072),v+.017,w+.059,.003)])
        for k,r in enumerate([.043,.044,.032,.102,.049]):
            zp=2.21+.068*k
            xp=i*(.114-.011*k)
            yp=1.988+max(0,zp-2.29)*.112
            mouth('#decca2/0.34',[(xp,yp,zp,.024,.021),(xp,yp-r*.52,zp+.009,.016,.014),
                    (xp*.971,yp-r,zp-.005,.001,.002)],8)
        for k in range(7):
            x=.103+k*.004
            y=2.04+.014*(k%2)
            z=2.473-.026*k
            mouth('#4d3729/0.11',[(i*x,y,z,.005,.006),(i*(x+.011),y+.002,z,.004,.004),(i*(x+.151),y-.009*k,z-.086,.001,.001)],5)
    c.coat(875 if wolf else 440,lambda x,y,z,m,n:(y>1.17)&(z<1.6)&(z>-.95)&(m!=1),.124,[0,-.51,-.85])
    c.coat(368,lambda x,y,z,m,n:(y>1.62)&(y<2.32)&(z>1.36)&(z<2.04)&(np.abs(x)>.21),.175,[0,-.48,-.62])
    c.coat(536,lambda x,y,z,m,n:z<-1.34,.148,[0,-.12,-1])
    c.mouth={'first':c.count,'pivot':[0,1.979+dz,2.105+off],'angle':.741 if wolf else .48}
    mouth('#ac9576' if wolf else '#dfbe9c',
          [(0,1.873,1.966,.067,.039),(0,1.89,2.1,.143,.093),(0,1.886,2.28,.116,.066),
           (0,1.902,2.426,.087,.047),(0,1.93,2.485,.061,.038),(0,1.951,2.511,.003,.008)])
    mouth(dark,[(0,1.943,2.048,.121,.026),(0,1.942,2.154,.151,.032),
                (0,1.94,2.252,.132,.026),(0,1.954,2.43,.101,.023),(0,1.965,2.489,.067,.021),
                (0,1.964,2.519,.007,.005)])
    mouth('#963e42/0.54',[(0,1.964,2.099,.074,.029),(0,1.968,2.213,.097,.022),
                           (0,1.976,2.334,.063,.017),(0,1.979,2.394,.006,.003)])
    for i in [-1,1]:
        for k,r in enumerate([.04,.037,.067,.038]):
            z0=2.255+k*.07
            x0=i*(.111-.012*k)
            mouth('#dacdae/0.29',[(x0,1.943,z0,.018,.02),(x0,1.967+r*.36,z0+.005,.012,.014),
                                    (x0,1.967+r*.708,z0+.003,.001,.001)],7)


def sculpt(name,names,slots,pos,weight,material,faces):
    c=Sculpt(names,slots,pos,weight,material,faces)
    if name in ('Wolf','Fox'):dog(c,name=='Wolf')
    if name in ('Stag','Deer','Horse','Cow'):grazers(c,name)
    if name in ('Yeti','Frog'):
        from spirits import inhabit
        inhabit(c,name=='Yeti')
    return (*c.final(),c.mouth)


def wet_muzzle(c,name,nostril,lip):
    # Intersect rays with the actual faired skin for every section of
    # the lip and each nasal rim. A drawn ellipse can float when viewed
    # from underneath, particularly as the animal turns towards the lens.
    _,y,z,b=lip
    _,h,nose,r=nostril
    x0,y0,z0=c.pts[0].T
    # Broaden the soft part of the upper lip and bridge into the jaw.
    deform=smooth((z0-z+.15)/.23)*smooth((h+.276-y0)/.188)*smooth((y0-y+.223)/.169)
    x0*=1+deform*({'Cow':.119,'Horse':.274,'Deer':.113}.get(name,.078))
    raw=c.pts[0][c.tri[0]]
    tri=raw[(raw[:,:,2].max(1)>z-.228)&(raw[:,:,1].min(1)<h+.24)]
    a,u,v=tri[:,0],tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]
    def skin(origin,ray):
        origin=np.asarray(origin)
        ray=unit(np.asarray(ray))
        cross=np.cross(ray,v)
        det=(u*cross).sum(1)
        inv=np.zeros_like(det)
        np.divide(1.,det,out=inv,where=np.abs(det)>1e-10)
        d=origin-a
        e=(d*cross).sum(1)*inv
        w=np.cross(d,u)
        f=w@ray*inv
        t=(v*w).sum(1)*inv
        mask=(t>0)&(e>=-1e-6)&(f>=-1e-6)&(e+f<=1.000001)
        if not mask.any():raise ValueError((name,origin,ray,'outside muzzle'))
        return origin+ray*t[mask].min()
    lining='#2c1715/0.82' if name!='Cow' else '#64322c/0.51'
    tone='#4a2d21/0.77' if name!='Cow' else '#ba8272/0.64'
    lip=[]
    for q in np.linspace(-1.861,1.861,47):
        ray=np.array([math.sin(q),0,math.cos(q)])
        top=y-.014*math.cos(q*2.7)+.018*smooth((abs(q)-1.4)/.46)
        p=skin((0,top,z),ray)
        lip.append((*p,(.0012+.0064*math.cos(q*.74))*min(1.12,b/.153)))
    c.loft(lining,lip,n=7,normal=(0,1,0),steps=1)
    # A flesh rim around a dark, recessed ovoid instead of a black ball.
    for sign in (-1,1):
        angle={'Horse':.961,'Cow':.72,'Stag':.693,'Deer':.724}[name]
        ray=np.array([sign*math.sin(angle),0,math.cos(angle)])
        origin=np.array([0,h,nose-r*3.1])
        tangent=np.array([ray[2],0,-ray[0]])
        p=skin(origin,ray)
        normal=np.array([ray[0],.067,ray[2]])
        scale=1.16 if name=='Horse' else 1.
        c.oval('#160f0e/0.59',p+normal*r*.027,(r*.56*scale,r*.877*scale,r*.236),angle=sign*angle,n=16,lat=8)
        border=[]
        for theta in np.linspace(0,math.tau,24):
            sn,cs=math.sin(theta),math.cos(theta)
            spoke=tangent*(cs*.607+.166*sn*sign)*r*scale+np.array([0,r*.91*sn*scale,0])
            at=skin(origin+spoke,ray)
            border.append((*(at+normal*r*.087),r*(.166+.063*sn)))
        c.loft(tone,border,n=6,normal=ray,steps=1)
    return y,z


def grazers(c,name):
    x,y,z,w,eye,nostril,lip={
        'Stag':(.32,3.862,2.447,1.,1.32,(.089,3.519,2.998,.043),(.157,3.39,2.813,.173)),
        'Deer':(.257,3.91,2.101,.824,1.327,(.071,3.681,2.717,.034),(.121,3.532,2.575,.141)),
        'Horse':(.255,4.145,2.934,.93,1.198,(.107,3.632,3.387,.052),(.146,3.473,3.283,.166)),
        'Cow':(.519,3.819,4.347,1.372,1.22,(.149,3.09,5.039,.061),(.219,2.92,4.87,.132))}[name]
    lower,chin=wet_muzzle(c,name,nostril,lip)
    c.mouth={'chew':True,'lip':lower,'chin':chin,'scale':w,'coat':len(c.pts[0])}
    # Recess the round placeholder eyes. New eyelids carry along the skin
    # edge, including the dark line and the few coarse lashes in silhouette.
    eyes=[4] if name=='Stag' else [j for j,s in enumerate(c.slots) if s in ('Eye_White','Eye_Black')]
    keep=~np.isin(c.mat[0][c.tri[0][:,0]],eyes)
    c.tri[0]=c.tri[0][keep]
    for i in [-1,1]:
        a=eye*i
        n=np.array([math.sin(a),0,math.cos(a)])
        b=np.array([-i*math.cos(a),0,i*math.sin(a)])
        center=np.array([x*i,y,z])
        def at(u,v,d):
            return center+w*(b*u+n*d+np.array([0,v,0]))
        c.oval('#44261e/0.34',at(0,-.002,-.031),(.11*w,.068*w,.049*w),angle=a)
        c.oval('#2a1716/0.61',at(0,0,-.013),(.085*w,.053*w,.041*w),angle=a)
        c.oval('#633217/0.84',at(0,0,.009),(.044*w,.038*w,.019*w),angle=a)
        c.oval('#130e0b/0.91',at(0,-.002,.021),(.036*w,.018*w,.013*w),angle=a)
        c.oval('#fffde4/1.26',at(.013,.012,.031),(.0061*w,.007*w,.0037*w),angle=a,n=8,lat=4)
        for side in (-1,1):
            lid=[]
            for q in np.linspace(-1,1,13):
                k=1-q*q
                lid.append((*at(q*.099,k*(.041 if side>0 else -.043)-.017*q,.039*k-.028),w*(.003+.013*k)))
            c.loft('#3d2218' if side>0 else '#502b1e',lid,n=8,normal=n,steps=1)
        for t in range(13):
            q=t/14-.681
            k=1-q*q
            c.loft('#261714',[
                (*at(q*.087,.032*k-q*.011,k*.041-.019),.004*w),
                (*at(q*.093,.038*k-q*.013,k*.051-.022),.0032*w),
                (*at(q*.114,.049*k-q*.011,k*.079-.038+.007*math.cos(t*11)),.0002)],n=4)
        c.loft('#522f1f',[
                (*at(-.127,.016,-.035),.002*w),(*at(-.066,.062,-.012),.019*w),
                (*at(.019,.059,-.014),.018*w),(*at(.119,.017,-.048),.004*w)],n=8)
    if name=='Stag':
        c.coat(1763,lambda x,y,z,m,n:(y>1.8)&(m!=1)&(z>.691)&(z<2.113)&(y<3.51),.214,[0,-.974,-.273])
        c.coat(331,lambda x,y,z,m,n:(m==2)&(y>2.191)&(z>1.426)&(y<3.166),.321,[0,-.932,.127])
    if name=='Horse':
        # The roan's mane is combed to the right.
        c.coat(2193,lambda x,y,z,m,n:(m==4)&(y>2.823)&(z>.64),.282,[.583,-.977,-.584])
        c.coat(581,lambda x,y,z,m,n:(m==4)&(z<-.76),.349,[0,-1,-.22])
        for j in range(13):
            x0=(.5-j/12)*.208
            c.loft('#211915',[(x0,4.357,2.784,.028),
                (x0,4.475,2.864,.041),(x0-.076,4.42,2.933,.034),
                (x0-.139,4.283,2.973,.018),(x0-.164,4.249-c.rng.uniform(.012,.153),3.028,.002)],n=6)
        for _ in range(131):
            x0=c.rng.uniform(-.146,.146)
            curl=c.rng.uniform(.016,.052)
            v=c.rng.uniform(.02,.151)
            c.loft(c.rng.choice(['#2d1f1b','#201a18','#3d251b']),
                 [(x0,4.379,2.787,.009),(x0-curl,4.485,2.871,.009),
                 (x0-2*curl,4.442,2.951,.011),(x0-.076,4.324,3.019,.008),
                 (x0-.104-v*.43,4.274-v,3.051,.001)],n=4)
    if name=='Cow':
        for j in range(19):
            d=(j/18-.5)*.49+c.rng.uniform(-.041,.039)
            c.loft('#b2997d',[(d,4.21,4.094,.04),(d,4.304,4.215,.056),
                (d+.081,4.283,4.319,.054),(d+.039,4.232-c.rng.random()*.182,4.442,.002)],n=7)
        for _ in range(271):
            v=c.rng.uniform(-.286,.257)
            r=c.rng.uniform(-.036,.028)
            taper=abs(v)*.15
            c.loft(c.rng.choice(['#bb9366','#ae8051','#d1ad81','#d9be98']),
              [(v,4.274,4.115,.017),(v+.028,4.328-taper,4.274,.019),
               (v+.074+r,4.264+r,4.352,.011),
               (v+.004+r,4.166+c.rng.uniform(-.107,.046),4.452+r,.001)],n=4)
        c.coat(470,lambda x,y,z,m,n:(z<-2.412)&(y<2.89),.149,[.016,-.97,.168])
