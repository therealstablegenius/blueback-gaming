"""Project the exact sampled creature triangles, NOT a live game or PBR render."""
import json,sys
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
p=Path(sys.argv[1] if len(sys.argv)>1 else '.')
d=json.loads((p/'mesh-snapshots.json').read_text())
# Fixed orthographic 3/4 view with nose at left. Same transform, bounds and
# palette on parent and candidate (and both quality tiers).
right=np.array([-.37,0,.929]);right/=np.linalg.norm(right)
up=np.array([.20,.966,.08]);up-=right*np.dot(up,right);up/=np.linalg.norm(up)
toward=np.cross(right,up)
def panel(ax,data,zoom=False):
    v=np.array(data['position']).reshape(-1,3);idx=np.array(data['index']).reshape(-1,3)
    col=np.array(data['color']).reshape(-1,3);tri=v[idx];center=tri.mean(axis=1)
    n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
    # Orthographic painter's approximation, simple diffuse color, not shader reproduction.
    shade=.34+.66*np.clip(n@np.array([.26,.91,-.33]),0,1)
    rgb=np.clip(col[idx].mean(axis=1)*shade[:,None]*1.5+.06,0,1)
    order=np.argsort(center@toward);proj=np.stack([tri@right,tri@up],axis=-1)
    ax.add_collection(PolyCollection(proj[order],facecolors=rgb[order],edgecolors='#31574f',linewidths=.18))
    # Actual eye sphere centers with nominal radius only; circles are a diagnostic overlay.
    for i,c in enumerate(data['eyeCenters']):
        c=np.array(c);ax.add_patch(plt.Circle((c@right,c@up),.04,facecolor='#9bffe2',edgecolor='#e8fff7',lw=.7,alpha=.8))
    ax.set(xlim=(-.27,.45) if zoom else (-.28,2.04),ylim=(-.32,.34) if zoom else (-.32,.50),aspect='equal')
    ax.grid(color='#26383b',alpha=.35,lw=.5);ax.set_facecolor('#0e1d21')
    ax.tick_params(colors='#a3b8b7',labelsize=7)
    for x in ax.spines.values():x.set_color('#40585a')
for tier in ['high','low']:
    for revision in ['before','after']:
        fig,axs=plt.subplots(2,1,figsize=(8,5.1),gridspec_kw={'height_ratios':[1,1.5]},facecolor='#112429')
        fig.suptitle('CAVE EXPEDITION / '+tier.upper()+' / '+revision.upper(),color='#ebf5ed',weight='bold',fontsize=15)
        panel(axs[0],d[tier][revision]);panel(axs[1],d[tier][revision],True)
        axs[0].set_title('Full silhouette (m)',color='#c3dad7',fontsize=10)
        axs[1].set_title('Fixed head crop (m): eye-center circles are a diagnostic overlay',color='#c3dad7',fontsize=10)
        fig.text(.5,.017,'Exact mesh projection • sampled phase 8/48 • geometry-only, not gameplay',ha='center',color='#a6bcb9',fontsize=9)
        fig.subplots_adjust(top=.86,bottom=.08,hspace=.34)
        fig.savefig(p/f'{tier}-{revision}.png',dpi=120);plt.close(fig)
