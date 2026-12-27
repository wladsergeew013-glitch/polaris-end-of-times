"""Fit our original UVs, sculpt and expression deltas to the co-ordinates
in portrait-base.bin. Run via actors.py. Provenance and units in measure.py.
"""
import zlib
from mathutils.bvhtree import BVHTree
def smooth(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)

def load_faces():
    blob=zlib.decompress((ROOT/'assets/portrait-base.bin').read_bytes())
    assert blob[:8]==b'POLHEAD1'
    off=8
    for soft in (False,True):
        n,nf=struct.unpack_from('<II',blob,off)
        off+=8
        pts=[]
        for i in range(n):
            x,y,z,a=struct.unpack_from('<hhhB',blob,off);off+=7
            pts.append((.00001*x,.00001*y,.00001*z,a/255.))
        polys=[p for p in struct.iter_unpack('<4H',blob[off:off+8*nf])]
        off+=8*nf
        yield soft,pts,polys
    assert off==len(blob)

# Measured local landmarks in the unposed face. The reference portraits
# are frontal and have slightly different camera and brow proportions.
yAnchors=[
 [(-.128,1242),(-.118,1211),(-.092,1081),(-.078,1013),(-.0715,965),
  (-.064,915),(-.047,845),(-.042,812),(-.034,765),(-.019,673),
  (-.006,594),(0,562),(.004,541),(.014,494),(.036,373),(.069,191),(.109,7)],
 [(-.124,1241),(-.114,1203),(-.09,1096),(-.078,1032),(-.069,968),
  (-.06,908),(-.045,842),(-.041,815),(-.032,761),(-.017,663),
  (-.005,574),(0,542),(.005,514),(.014,460),(.036,336),(.069,143),(.109,4)]]
def uv_for(x,y,z,soft):
    sx=abs(x);s=1 if x>0 else -1
    yy=y
    mouth=-.069 if soft else -.0715
    # Keep the line of the lips in the groove, including the corners.
    yy+=gauss(y,mouth,.015)*smooth(.013,.026,sx)*(.00196 if soft else .0012)
    sy=interpol(yAnchors[int(soft)],yy)[1]
    near=gauss(y,-.003,.009)*gauss(sx,.033,.016)
    if y>0:sy-=5*near
    else:sy+=6*near
    # Compress at the boundary, long before the ear or outside the image.
    shift=gauss(y,-.048,.052)
    if soft:
        cx=626+.73*sin(y*76)
        nx=sx*5684*(1-.101*gauss(y,-.038,.018)*gauss(sx,.011,.014))
        nx*=1-.114*gauss(y,-.072,.022)*gauss(sx,.014,.026)
        nx=nx-.146*max(0,nx-289)
    else:
        cx=631+10*shift-1.6*gauss(y,.03,.021)
        nx=sx*5260*(1+.068*gauss(y,-.043,.011)*gauss(sx,.011,.014))
        nx*=1-.032*gauss(y,-.072,.018)*gauss(sx,.021,.022)
        nx=nx-.225*max(0,nx-252)
    u=clamp((cx+s*nx)/1254)
    return u,1-clamp(sy/1254)

def sculpt(x,y,z,soft):
    # Small shape edits to the cheek, brow, nasal ridge, chin and larynx.
    # No re-projection of the ear or jaw onto a cylindrical shell.
    u=abs(x)
    def g(X,Y,W,H):return gauss(u,X,W)*gauss(y,Y,H)
    front=smooth(.044,.075,z)
    dx=dy=dz=0
    if soft:
        dx=-x*(.038*g(.054,-.082,.031,.039)+.012*gauss(y,.012,.054))
        dz=-.0044*g(.009,-.058,.033,.058)+.0023*g(.036,-.018,.024,.024)
        dz+=.0012*g(.033,.014,.023,.013)
        dy=-.0019*g(0,-.021,.018,.019)
    else:
        dx=x*(.048*g(.054,-.081,.028,.032)-.034*g(.063,.015,.022,.035))
        dz=.0018*g(.042,-.021,.018,.015)+.0024*g(.026,.015,.024,.009)
        dz+=.0023*g(.004,-.025,.007,.029)+.0032*g(.0,-.103,.024,.015)
        dz-=.0038*g(0,-.067,.035,.026)
        dy=-.0021*g(0,-.038,.024,.027)
    # Live asymmetry in the face. Avoid affecting the hinge of the eyelids.
    orb=g(.033,0,.022,.009)
    dy+=.00069*sin(43*x+.517)*gauss(y,-.05,.037)
    dx+=.00082*g(.0,-.037,.018,.023)
    dz+=.00097*sin(56*x-.61)*gauss(y,-.04,.061)
    x+=dx*front*(1-orb);y+=dy*front;z+=dz*front*(1-orb)
    if y<-.10:
        # Draw the lowest cut a few mm inwards to clear the lining. Neck
        # and clavicle stay a single surface even with a turned head.
        m=smooth(-.129,-.206,y)
        x*=1-.31*m
        z=z*(1-.31*m)-.013*m
    return x,y,z

def blink(x,y,z,soft):
    # Fold an upper and lower lid over a spherical cornea. Inner and outer
    # edges approach the same point on the globe. Sclera never scales.
    u=abs(x)-.03287
    k=1-(u/.0156)**2
    if k<=0 or abs(y)>.018 or z<.066:return 0,0
    middle=(-.00005 if soft else -.00111)+u*.071
    w=smooth(.0,.346,k)*smooth(.067,.079,z)
    gap=(.00506 if soft else .00478)*k**.64
    closure=middle-.55*gap
    side=1 if y>middle else -1
    weight=w*gauss(max(0,abs(y-middle)-gap-.001),0,.0056)
    dy=side*(-1.53 if side>0 else -.481)*gap*weight
    # Lift the moving margin over the curvature of the wet globe.
    dz=(sqrt(max(0,.01215**2-u*u-(y+dy)**2))+.07273-z)
    dz=weight*max(-.00056,min(.0039,dz))
    return dy,dz

def lenses(m,soft):
    for sign in (-1,1):
        cx=sign*.03287;cy=.00006 if soft else -.00008;cz=.0715
        rows=[]
        for j in range(32):
            a=.0007+(2.137-.0007)*j/31
            row=[]
            for k in range(48):
                b=-k*tau/48
                shift=.00057*gauss(a,0,.391)
                x=cx+.01198*sin(a)*cos(b)
                y=cy+.01198*sin(a)*sin(b)
                z=cz+.01198*cos(a)+shift
                row.append(((x,y,z,*uv_for(x,y,z,soft)),1.0))
            rows.append(row)
        m.rows('eyes',rows)

# A shallow oral cavity, kept behind the neutral lip seam. The upper
# incisors are fixed to the maxilla, the lower lip moves over them.
def teeth(m,soft):
    h=-.0675 if soft else -.0715
    dep=.093 if soft else .0918
    m.oval('mouth',0,h-.004,dep-.011,.021,.013,.0085,n=24)
    for i in range(-4,4):
        x=(i+.5)*.0063
        z=dep-.0016-11.35*x*x
        size=1-.12*abs(i+.5)
        rows=[(h-.0027*size,.00232,.00096,z,x,.64),
              (h-.00196*size,.00313,.0015,z,x,.79),
              (h+.0011,.00319,.0019,z,x,.984),
              (h+.0055,.0029,.0019,z-.00092,x,.75),
              (h+.0071,.002,.0012,z-.0018,x,.31)]
        m.loft('tooth',rows,n=10)

def faces_from_blender():
    for soft,points,faces in load_faces():
        m=Skin('Softer' if soft else 'Angular','saga' if soft else 'ren')
        shell=[]
        for x,y,z,occ in points:
            pos=sculpt(x,y,z,soft)
            uv=uv_for(x,y,z,soft)
            dy,dz=blink(x,y,z,soft)
            # Deep contact shadows inside the mouth, nostrils, ear.
            exposure=(1.03 if not soft else 1.052)*(.11+.89*occ**1.58)
            m.point((*pos,*uv,dy,dz),'flesh',exposure)
            shell.append(pos)
        m.f+=faces;m.groups+=['flesh']*len(faces)
        head_bvh[soft]=BVHTree.FromPolygons(shell,faces)
        lenses(m,soft)
        teeth(m,soft)
        m.finish()

head_bvh={}
faces_from_blender()
def plane(x,y,soft=False,side=False):
    axis=-1 if not side else 1
    pt=head_bvh[soft].ray_cast((x,y,-axis*.22),(0,0,axis),.4)[0]
    if pt:return pt.z
    if abs(x)>.01 and y>-.13:
        pt=head_bvh[soft].find_nearest((x,y,max(.025,.083-abs(x)*.577)))[0]
        if pt:return pt.z
    return .075 if y<=-.115 else .016
@lru_cache(maxsize=24000)
def skull_at(y,soft):
    cut=[head_bvh[soft].ray_cast((.172,y,z),(-1,0,0),.18)[0] for z in (.002,.02,-.036)]
    width=max([p.x for p in cut if p]+[.015])
    return width,plane(0,y,soft),plane(0,y,soft,True)
