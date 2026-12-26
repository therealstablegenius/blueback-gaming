"""Matched orthographic CPU projection of actual buildTown() ramp triangle positions.
Not a playable screenshot, light/render performance or real-world surveyed geometry.
"""
from pathlib import Path
import json
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection

root=Path(__file__).parent
view=np.array([-.32,.54,.78]); view/=np.linalg.norm(view)
right=np.cross([0,1,0],view);right/=np.linalg.norm(right)
up=np.cross(view,right)
light=np.array([-.3,.9,.24]);light/=np.linalg.norm(light)
center=np.array([159.7,1.7,2])
for tier in ('desktop','compact'):
    d=json.loads((root/f'{tier}-geometry.json').read_text())
    for rev in ('before','after'):
        verts=np.asarray(d[rev]['p']).reshape(-1,3,3)
        c=np.asarray(d[rev]['c']).reshape(-1,3,3).mean(axis=1)
        shifted=verts-center
        n=np.cross(verts[:,1]-verts[:,0],verts[:,2]-verts[:,0])
        n/=np.linalg.norm(n,axis=1)[:,None]
        shade=.54+.46*np.abs(n@light)
        rgb=np.clip(c*shade[:,None],0,1)**(1/2.2)
        p=np.stack((shifted@right,shifted@up),axis=-1)
        order=np.argsort((shifted@view).mean(axis=1))
        fig,ax=plt.subplots(figsize=(10,5.6),facecolor='#142131')
        ax.set_facecolor('#263c52')
        ax.add_collection(PolyCollection(p[order],facecolors=rgb[order],edgecolors='none',antialiased=True))
        ax.set(xlim=(-7,7),ylim=(-4.15,4.15),aspect='equal')
        ax.set_axis_off()
        fig.text(.05,.94,f"RIVER RUN  /  {rev.upper()}  /  {tier.upper()}",color='white',fontsize=17,fontweight='bold')
        fig.text(.05,.035,"ACTUAL SOURCE TRIANGLES · MATCHED ORTHOGRAPHIC CAMERA · GEOMETRY DIAGNOSTIC ONLY",color='#bfcbd7',fontsize=10)
        fig.savefig(root/f'{rev}-{tier}.png',dpi=135)
        plt.close(fig)
