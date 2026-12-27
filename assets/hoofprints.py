"""Plant feet in the source clip before packing rotations.
The stride is measured in each skeleton's own units. Nearly planted feet
travel backwards at the same speed as the actor travels forwards.
"""
import numpy as np


def contact(bake,bones,clip,name):
    if clip=='eat' and 'FF.L' in bones:
        # Tilt only the grazing half-cycle. Tall grass should reach the muzzle.
        h=bake[:,bones.index('Head'),1]/1024
        low=np.clip((h.max()-h)/max(.01,h.max()-h.min()),0.,1.)
        delta={'Deer':.49,'Stag':.231,'Cow':.291,'Horse':.201,'Wolf':.24,'Fox':.133}[name]
        for j,key in enumerate(bones):
            k={'Neck1':.11,'Neck2':.39,'Neck3':.77,'Head':1.}.get(key,1 if key.startswith('Ear') else 0)
            bake[:,j,1]-=low*low*delta*1024*k
    if clip not in ('walk','run') or 'FF.L' not in bones:return None
    # Positions along the path are arc length. Search for the low, retreating
    # half-cycle of each hoof, including plants that span the ends of the loop.
    distance={'Wolf':(2.51,5.03),'Fox':(2.52,5.05),'Deer':(2.83,6.45),'Stag':(2.81,6.47),
              'Horse':(2.98,6.56),'Cow':(2.96,6.56)}.get(name,(3,6))[clip=='run']
    count=bake.shape[0]-1
    for side in ['.L','.R']:
        for back in [True,False]:
            names=(['FFB','IKBackLeg','BackLowerLeg','BackUpperLeg'] if back
                   else ['FF','IKFrontLeg','FrontLowerLeg','FrontUpperLeg'])
            ids=[bones.index(n+side) for n in names]
            foot=bake[:-1,ids[0],:3]/1024
            height=foot[:,1]
            retreat=(np.roll(foot[:,2],1)-np.roll(foot[:,2],-1))*count/2
            y0=np.quantile(height,.15)
            plant=(height-y0<(.087 if clip=='run' else .056))&(retreat>distance*.24)
            if np.sum(plant)<2:continue
            u=np.arange(count)/count
            t0=np.angle(np.mean(np.exp(2j*np.pi*u[plant])))/(2*np.pi)
            du=(u-t0+.5)%1-.5
            w=np.clip(1-np.maximum(np.abs(du)-np.max(np.abs(du[plant]))+.022,0)/.148,0,1)
            w*=w*(3-2*w)
            at=foot[:,2]+distance*du
            anchor=np.mean(at[plant])
            offset=np.clip(anchor-at,-.245,.245)
            shift=np.zeros_like(foot)
            shift[:,1]=np.clip(y0-foot[:,1],-.024,.024)
            shift[:,2]=offset
            correction=shift*w[:,None]*1024
            for b,k in zip(ids,[1.,1.,.352,.068]):
                bake[:-1,b,:3]+=k*correction
    bake[-1]=bake[0]
    return distance


def ground(bake,clip,name,pos,order,weights,inverse,rot):
    # Stable contact heights on baked clips. Use actual soles or, on a fall,
    # include haunches, shoulders and horns. Preserve the flight of a gallop.
    if clip not in ('death','walk','run','rest','attack','low','eat','look','flinch'):return
    if clip=='death':
        sel=np.arange(0,len(pos),max(1,len(pos)//12700))
    else:sel=np.flatnonzero(pos[:,1]<.282)
    if len(sel)==0:return
    q=bake[:,:,3:7];scale=bake[:,:,7:8]/4096.
    y=rot(q.reshape(-1,4))[:,1].reshape(len(bake),len(inverse),3)*scale
    by=np.concatenate([y,bake[:,:,1:2]/1024.],axis=2)
    row=np.einsum('tni,nij->tnj',by,inverse)
    homogeneous=np.c_[pos[sel],np.ones(len(sel))]
    height=sum(np.einsum('tvi,vi->tv',row[:,order[sel,i]],homogeneous*weights[sel,i,None]) for i in range(4))
    if clip=='death':
        lowest=np.quantile(height,.00026,axis=1)
    else:
        lowest=np.quantile(height,.00074,axis=1)
    if clip=='run':
        threshold=.011 if name in ('Yeti','Frog') else .017
        # The authored gallop has a brief airborne phase.
        lowest=np.minimum(lowest,threshold)
    shift=-lowest-(.001 if name in ('Boar','Hare','Ewe') else .005)
    if clip=='death':
        # Remove outliers when a single antler briefly touches the ground.
        filtered=np.convolve(np.pad(shift,(2,2),mode='edge'),[.043,.193,.528,.193,.043],mode='valid')
        shift=np.clip(filtered,shift-.031,shift+.027)
    else:
        t=shift[:-1]
        q=np.clip(.68*t+.16*(np.roll(t,-1)+np.roll(t,1)),t-.021,t+.023)
        shift=np.r_[q,q[0]]
    bake[:,:,1]+=1024.*shift[:,None]
