"""Fit the wardrobe to each of the two Blender forms.

Working height is 1800 mm from heel to crown with an additional 26 mm
outsole. Each row in tailor.json is a radial section measured on the
CC0 bodies by measure.py. Joint pivots live in this same space. Faces,
bodies and props only change stature together at the very last stage.
"""
from functools import lru_cache
measurements=json.loads((ROOT/'assets/tailor.json').read_text('utf-8'))

@lru_cache(maxsize=24000)
def section(sex,key,mm):
    return interpol(measurements[sex][key],mm)
@lru_cache(maxsize=24000)
def chest(sex,h):
    f=sex=='female'
    # Separate the sleeve from the scanned shoulder where the arm joins
    # the body. Hang the hem freely below the hips for a walking stride.
    depth=section(sex,'trunk',min(1510,max(895,h-26)))
    reference=interpol(shape,max(.747,min(h*.001,1.553)))
    seam=interpol([(677,251,181,173),(781,231,173,16e1),(868,218,162,150),
                   (930,206,144,133),(1002,189,141,127),(1062,176,132,122),
                   (1210,156 if f else 188,153,119),(1294,174 if f else 201,155,134),
                   (1351,187 if f else 207,155,137),(1414,181 if f else 213,128,131),
                   (1463,189 if f else 213,119,124),(1491,176 if f else 193,107,117),
                   (1534,112 if f else 119,95,96),(1554,76 if f else 84,81,91)],h)
    # The looser underarm, straight lower edge and belt have their own
    # allowances. Average the front readings over a small arc so the
    # cloth spans the ribs and hangs across the chest.
    live=smooth(875,952,h)*(1-smooth(1406,1501,h))
    side=min(seam[1]+4,max(seam[1]-14,depth[11]+(22 if f else 18)))
    w=seam[1]+(side-seam[1])*live
    front=.38*depth[1]+.3*depth[3]+.32*max(depth[3:6])
    bust=(.017*gauss(h,1354,68) if f else 0)
    face=max(seam[2]-22,min(seam[2]+26,front+12))*.001
    back=max(seam[3]-27,min(seam[3]+8,depth[-1]+22))*.001
    return (w*.001/reference[1],
            (seam[2]*.001*(1-live)+face*live+bust)/reference[2],
            (seam[3]*.001*(1-live)+back*live)/reference[2])

def trunk(x,y,z,sex,tag):
    w,d,b=chest(sex,round(y*1000))
    k=.88
    if y<.747:
        w=.89+.007*gauss(y,.705,.032)
        d=.871;b=.868
    if tag=='Madder':
        # The cloth turns down at the front rather than projecting through
        # the jaw. The high back meets the nape.
        m=smooth(1.425,1.544,y)
        d=d*(1-m)+.94*m
        b=b*(1-m)+.881*m
        w=w*(1-m)+(.816 if sex=='female' else .87)*m
        y-=m*(.007+.025*smooth(-.04,.068,z))
        z+=m*.016
    elif tag=='Ends':
        return (x*.901,y-.019,z*.89)
    else:
        collar=smooth(1.487,1.533,y)
        if tag=='Waycoat':
            y-=collar*(.006+.012*smooth(-.045,.075,z))
            z+=collar*.018
        else:y-=collar*.006
    # Take the garment in under the girdle. A flat belt cannot cover
    # every radial section of the gathered linen and underlying shirt.
    if tag in ['Kirtle','Linen apron','Skirt mantle','Coattails','Caftan','Willow','Hauberk','Scraps','Gambeson','Border']:
        tuck=smooth(.886,.996,y)*(1-smooth(1.026,1.126,y))
        w*=1-.146*tuck;d*=1-.194*tuck;b*=1-.158*tuck
        if tag in ['Kirtle','Linen apron','Skirt mantle','Coattails']:
            w*=1-.139*gauss(y,.795,.219)
    if tag in ['Hauberk','Lamellar','Burial coat','Arden']:
        # A rigid coat of plates bridges the lower ribs without taking
        # on every crease of the close-fitting cloth below.
        m=smooth(1.073,1.163,y)*(1-smooth(1.438,1.542,y))
        d=d*(1-m)+1.08*m;b=b*(1-m)+.987*m
        w=w*(1-m)+(.835 if sex=='female' else .94)*m
    # All outer layers (straps, embroidery, rivets) follow the same fit.
    front=smooth(-.043,.044,z)
    scale=b+(d-b)*front
    y+=.041*(1-smooth(.669,.945,y))
    return x*w,y,z*scale

def sleeve(x,y,z,sex,tag):
    # For the two-bone sleeve, transfer the anatomical radii to the local
    # straightened arm, leaving the measured bend at the wrist.
    dist=-y
    level=max(950,min(1380,round(1411-dist*849)))
    _,w,d,_,_=section(sex,'sleeve',level)
    elbow=gauss(dist,.305,.048)
    midpoint=interpol([(-.10,0),(0,0),(.227,.003),(.3,-.004),(.35,.002),
                       (.41,.017),(.479,.031),(.553,.061),(.597,.065)],dist)[1]
    ref=interpol([(-.12,85,91),(.11,89,95),(.217,89,97),(.239,91,97),(.284,64,71),
                  (.313,62,63),(.356,65,68),(.397,62,66),(.437,55,60),(.48,44,46),
                  (.53,36,41),(.56,35,38)],dist)
    sw=sw0=min(.938,max(.688,(w+4.8)/ref[1]))
    sd=sd0=min(.959,max(.71,(d+4.5)/ref[2]))
    hem=smooth(.227,.32,dist)
    upperW=.817 if sex=='male' else .756
    upperD=.843 if sex=='male' else .745
    sw=upperW+(sw-upperW)*hem
    sd=upperD+(sd-upperD)*hem
    sw=sw+(min(.848,sw0)-sw)*smooth(.398,.457,dist)
    sd=sd+(min(.889,sd0)-sd)*smooth(.398,.457,dist)
    # Keep the bracer in contact with the grip and its cord.
    wrist=smooth(.458,.547,dist)
    sw+=wrist*(.869-sw);sd+=wrist*(.929-sd)
    return x*sw,y,midpoint+(z-midpoint)*sd

def leg(x,y,z,sex,tag):
    h=y+.945
    _,w,d,cx,cz=section(sex,'leg',min(762,max(110,round((h-.026)*1000))))
    # Top stitching and the pants receive different clearances, but
    # share the same knee position, calf and ankle.
    ref=interpol([(0,87,152),(.125,77,92),(.192,78,81),(.31,89,93),(.443,102,101),
                  (.477,89,88),(.542,87,95),(.611,85,97),(.731,96,109),
                  (.84,114,120),(.912,96,107)],h)
    knee=smooth(.48,.591,h)
    ex=13+10*(1-knee)
    sw=min(1.,max(.67,(w+ex)/ref[1]))
    sd=min(1.,max(.73,(d+ex)/ref[2]))
    shoe=measurements[sex]['foot']
    t=smooth(.131,.264,h)
    sw=(shoe[1]+21)/186*(1-t)+sw*t
    sd=(shoe[0]+37)/333*(1-t)+sd*t
    # Recess at the ankle and instep. A small outward kick below the
    # knee keeps the tibia and calf from reading as a straight column.
    ankle=gauss(h,.175,.094)
    return x*sw, y, z*sd-.0165*gauss(h,.295,.178)-.007*ankle+.007*gauss(h,.517,.064)

def tailor(items):
    for name in items:
        obj=parts[name];base=obj.data
        method=sleeve if name in ['Sleeve','Cuff',*armPieces] else leg if name in ['Boots','Legwrap',*legPieces] else trunk
        forms=[]
        for sex in ['female','male']:
            if sex=='female':
                new=obj.copy()
                new.data=base.copy()
                new.name=new.data.name=name+'.F'
                library.objects.link(new)
                parts[new.name]=new
            else:new=obj
            for v in new.data.vertices:
                x,z,y=v.co
                v.co=world(method(x,y,-z,sex,name))
            new.data.update()
tailor(['Waycoat','Harness','Border',*outfits,*armPieces,*legPieces,'Madder','Ends','Sleeve','Cuff','Boots','Legwrap'])
