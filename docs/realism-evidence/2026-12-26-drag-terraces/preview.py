"""Same-camera geometry diagnostic from actual source Three AABB probes.
Not gameplay screenshots; no WebGL/lighting or material fidelity claim.
"""
import json, sys
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
p=Path(sys.argv[1] if len(sys.argv)>1 else ".")
d=json.loads((p/"metrics.json").read_text())
for tag in ("before","after"):
    rows=d[tag]["rows"]
    base=tag=="before"; col="#4a4456" if base else "#b5aea3"
    fig=plt.figure(figsize=(10,5.2),facecolor="#f9fafb")
    ax=fig.add_subplot(121,projection="3d")
    # Only the first 12m are projected, as declared in the figure. Cross-section dimensions exact.
    for r in rows:
        if r["min"][0]<0: continue
        x,y,z=r["min"]; X,Y,_=r["max"]; Z=z+12
        v=[(x,z,y),(X,z,y),(X,Z,y),(x,Z,y),(x,z,Y),(X,z,Y),(X,Z,Y),(x,Z,Y)]
        faces=[[v[j] for j in f] for f in [(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]]
        ax.add_collection3d(Poly3DCollection(faces,facecolors=[col,"#d3cbbf" if not base else "#7b7489",col,col,col,col],edgecolor="#32353b",linewidth=.45))
    ax.plot_surface(*__import__("numpy").meshgrid([10.5,16.6],[-15,-3]), __import__("numpy").full((2,2),-.03), color="#aaa79d",alpha=.4)
    ax.set(xlim=(10.5,16.6),ylim=(-15,-3),zlim=(-.25,2.7),xlabel="Cross-track (m)",ylabel="Along track (m)",zlabel="Height (m)")
    ax.set_box_aspect((6.1,12,2.95));ax.view_init(elev=20,azim=-65);ax.set_proj_type("ortho")
    ax.set_title("Near-end geometry (12 m cut)")
    sec=fig.add_subplot(122)
    for r in rows:
        if r["min"][0]<0: continue
        x,y,_=r["min"];X,Y,_=r["max"]
        sec.add_patch(Rectangle((x,y),X-x,Y-y,facecolor=col,edgecolor="#32353b",lw=1))
    sec.axhline(-.03,c="#918067",lw=2,label="Visible grade (-0.03 m)")
    sec.set(xlim=(10.5,16.6),ylim=(-.25,2.7),xlabel="Cross-track (m)",ylabel="Height (m)",aspect="equal")
    sec.set_title("Same end elevation")
    sec.grid(alpha=.17);sec.legend(loc="upper left",fontsize=8)
    fig.suptitle(f"DRAG HOWARD · {tag.upper()} | source-mesh geometry diagnostic")
    fig.text(.5,.025,"Same camera, section and metric scale. Not a gameplay render; concrete finish schematic only.",ha="center",fontsize=9)
    fig.tight_layout(rect=(0,.07,1,.94))
    fig.savefig(p/f"{tag}.png",dpi=120);plt.close(fig)
