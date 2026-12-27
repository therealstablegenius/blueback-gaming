"""Compare fixed screenshot silhouettes, excluding the common heading.
Usage: python compare-lro-views.py EVIDENCE_DIR (Pillow + NumPy, local review only)
"""
from PIL import Image
import numpy as np
import json,sys
from pathlib import Path
d=Path(sys.argv[1]);out=[]
for form,tier in [('desktop','high'),('desktop','medium'),('touch','low')]:
    for angle in ['','-reverse']:
        def read(t):return np.asarray(Image.open(d/f'{form}-{t}{angle}.jpg').convert('RGB'))[85:].astype(np.int16)
        a,b=read('source'),read(tier);bg=np.array([11,18,33])
        x=np.linalg.norm(a-bg,axis=2)>32;y=np.linalg.norm(b-bg,axis=2)>32
        out.append(dict(form=form,tier=tier,view=angle or 'front',maskIoU=float((x&y).sum()/(x|y).sum()),foregroundMAE=float(np.abs(a-b)[x|y].mean())))
(d/'visual-comparison.json').write_text(json.dumps(out,indent=2)+'\n')
