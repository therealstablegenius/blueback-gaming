"""Paired projections of actual Three vertex arrays, not game screenshots.
Usage: python preview.py /path/to/EVIDENCE_DIR /path/to/output
"""
import sys,json
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection, LineCollection
root,out=map(Path,sys.argv[1:3])
out.mkdir(parents=True,exist_ok=True)
def unit(a):return a/np.linalg.norm(a)
def project(p,eye,target):
    direction=unit(np.array(target)-eye)
    right=unit(np.cross(direction,[0,1,0]))
    up=np.cross(right,direction)
    return np.asarray(p)@np.array([right,up,direction]).T
def paint(ax,d,eye,target,limits,detail=None):
    pos=np.array(d['points']).reshape(-1,3)
    projected=project(pos,eye,target)
    idx=np.array(d['index']).reshape(-1,3)
    col=np.array(d['colors']).reshape(-1,3)
    face=idx[np.argsort(-projected[idx,2].mean(axis=1))]
    color=np.clip(col[face].mean(axis=1),0,1)**(1/2.2)
    ax.add_collection(PolyCollection(projected[face,:2],facecolors=color,edgecolors='none',zorder=2))
    for a,c in zip(d['lines'],['#bdccd7','#f77d7a']):
        seg=project(np.array(a).reshape(-1,3),eye,target).reshape(-1,2,3)
        ax.add_collection(LineCollection(seg[:,:,:2],colors=c,linewidths=.26 if detail is None else 1,zorder=3,alpha=.85))
    if detail is not None:
        ref=next(a for a in d['anchors'] if a['u']==detail[0] and a['v']==detail[1])
        pt=project(np.array([ref['target'],ref['end']]),eye,target)
        ax.scatter(pt[0,0],pt[0,1],c='#80f6ac',s=46,marker='+',linewidths=1.8,zorder=6)
        ax.scatter(pt[1,0],pt[1,1],facecolors='none',edgecolors='#ff756b',s=58,marker='o',linewidths=1.5,zorder=5)
        ax.plot(pt[:,0],pt[:,1],c='#ff756b',linewidth=2,zorder=4)
        mm=np.linalg.norm(np.array(ref['target'])-ref['end'])*1000
        ax.set_title(f'Same anchor (zoom) · error {mm:.6f} mm',color='white',fontsize=10)
    ax.set(xlim=limits[0],ylim=limits[1],aspect='equal')
    ax.set_facecolor('#101927');ax.tick_params(colors='#9cabc1',labelsize=7)
    for spine in ax.spines.values():spine.set_color('#2a3b52')
    ax.set_xlabel('projected metres',color='#9cabc1',fontsize=8)
for tier in ['high','low']:
    original=json.loads((root/f'before-{tier}.json').read_text())
    ref=max(original['anchors'],key=lambda a:np.linalg.norm(np.array(a['target'])-a['end']))
    detail=(ref['u'],ref['v'])
    eye=np.array([0,-4,14]);target=np.array([0,5,0])
    pc=project(np.array([ref['target']]),eye,target)[0]
    for rev in ['before','after']:
        d=json.loads((root/f'{rev}-{tier}.json').read_text())
        fig,axes=plt.subplots(1,2,figsize=(10,5),dpi=125,gridspec_kw={'width_ratios':[1.6,1]},facecolor='#101927')
        paint(axes[0],d,eye,target,((-5.6,5.6),(-.4,7.4)))
        paint(axes[1],d,eye,target,((pc[0]-.088,pc[0]+.088),(pc[1]-.088,pc[1]+.088)),detail)
        axes[0].set_title('Original 38-cell canopy · left-brake pose',color='white',fontsize=10)
        fig.suptitle(f'SKY RUN  /  {tier.upper()}  /  {rev.upper()}',color='white',fontsize=14,fontweight='bold',y=.96)
        fig.text(.5,.025,'CPU geometry projection · fixed camera · green + = mesh UV target · red ○ = line endpoint',ha='center',color='#aab8cb',fontsize=9)
        fig.tight_layout(rect=(0,.13,1,.91))
        fig.savefig(out/f'{rev}-{tier}-geometry.png',facecolor=fig.get_facecolor());plt.close(fig)
