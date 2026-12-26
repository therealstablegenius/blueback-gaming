"""Matched orthographic cross section from actual local Three meshes.
Not a WebGL/game screenshot. Axes are metres; crystal facets projected along path tangent.
"""
import json, sys
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
folder=Path(sys.argv[1])
views=json.loads((folder/'section-data.json').read_text())
for key,view in views.items():
    p=np.array([[float('nan') if x is None else x for x in r] for r in view['profile']])
    fig,ax=plt.subplots(figsize=(9,4.8),dpi=120,facecolor='#17202a')
    ax.set_facecolor('#17202a')
    ax.fill_between(p[:,0],-48,p[:,1],color='#62594a',alpha=.92,where=np.isfinite(p[:,1]))
    ax.plot(p[:,0],p[:,1],color='#d4c1a4',lw=1.5,label='Rock surface at fixed section')
    ax.fill_between(p[:,0],p[:,1],p[:,2],where=np.isfinite(p[:,1])&np.isfinite(p[:,2])&(p[:,1]<p[:,2]),color='#287d91',alpha=.40)
    ax.plot(p[:,0],p[:,2],color='#43c9d3',lw=1.5,label='Water ribbon')
    tris=sorted(view['tris'],key=lambda t:sum(v[2] for v in t)/3)
    faces=[]
    for tri in tris:
        a,b,c=np.array(tri);n=np.cross(b-a,c-a);length=np.linalg.norm(n);light=.4+.6*abs(n[1]/length) if length else .4
        faces.append((.25*light,.86*light,.78*light,1))
    ax.add_collection(PolyCollection([[(v[0],v[1]) for v in t] for t in tris],facecolors=faces,edgecolors='#263c41',linewidth=.35))
    ax.set(xlim=(-43,43),ylim=(-43,-15),xlabel='Transverse position (m)',ylabel='Elevation relative to path (m)')
    ax.set_aspect('equal',adjustable='box')
    ax.grid(alpha=.12,color='#a4b6c7');ax.tick_params(colors='#ccd9e4');ax.xaxis.label.set_color('#ccd9e4');ax.yaxis.label.set_color('#ccd9e4')
    for spine in ax.spines.values():spine.set_color('#607080')
    ax.set_title('Deep Lake Cathedral • '+key.replace('-', ' / ').title(),color='#e6eef5',fontsize=14,loc='left')
    fig.text(.12,.035,'Fixed orthographic section · crystal triangles projected from nearby depth · geometry diagnostic, not gameplay',color='#b2c3d1',fontsize=8)
    legend=ax.legend(loc='upper right',facecolor='#26313d',labelcolor='#e5edf5',edgecolor='#607080',fontsize=8)
    fig.tight_layout(rect=(0,.07,1,1))
    fig.savefig(folder/(key+'.png'),facecolor=fig.get_facecolor());plt.close(fig)
