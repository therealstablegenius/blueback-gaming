"""Original deterministic, tileable London building/road PBR material authoring.
No external photos or third-party texture data. Height is authored, not inferred
from color. OpenGL tangent-space normals (green +Y).
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image,ImageDraw
OUT=Path(__file__).resolve().parents[1]/"materials"
N=1024
rng=np.random.default_rng(20261221)
y,x=np.mgrid[0:N,0:N]; x=x/N; y=y/N
def noise(s):
    n=gaussian_filter(rng.normal(0,1,(N,N)),s,mode='wrap')
    return n/(np.std(n)+1e-8)
micro=noise(.7); grain=noise(3); cloud=noise(23); broad=noise(80)
def save(name, color, height, rough, strength=.16):
    out=OUT/name;out.mkdir(parents=True,exist_ok=True)
    c=np.clip(color,0,255).astype('uint8')
    Image.fromarray(c).save(out/"basecolor.jpg",quality=93,subsampling=0)
    dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*N*.5*strength
    dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*N*.5*strength
    n=np.stack([-dx,dy,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    Image.fromarray(np.uint8(np.clip(n*.5+.5,0,1)*255)).save(out/"normal.png")
    Image.fromarray(np.uint8(np.clip(rough,0,1)*255)).save(out/"roughness.png")
    Image.fromarray(np.uint16(np.clip(height,0,1)*65535)).save(out/"height.png")
def blocks(nx,ny,ratio,colors,mortar,strength,stone=False):
    row=np.floor(y*ny).astype(int); xx=(x*nx+.5*(row%2))%nx
    col=np.floor(xx).astype(int); u=xx%1;v=(y*ny)%1
    edge=np.minimum(np.minimum(u,1-u)*ratio,np.minimum(v,1-v))
    mask=np.clip((edge-.025+micro*.004)/.04,0,1)
    pal=np.array(colors,dtype=float); ci=(row*57+col*31+(row*col)%7)%len(colors)
    base=pal[ci]+(grain*3+cloud*4+micro*2)[...,None]
    c=base*mask[...,None]+(np.array(mortar)+(grain*4+micro*2)[...,None])*(1-mask[...,None])
    ht=.24+.42*mask+mask*(grain*.013+micro*.008+cloud*.015)+(1-mask)*grain*.015
    rough=.76+.055*grain+.075*(1-mask) if not stone else .56+.08*grain+.08*(1-mask)
    return c,ht,rough,strength
save("soot_brick",*blocks(8,20,1.6,[(103,72,53),(121,81,56),(137,94,68),(94,65,49),(146,109,78),(117,84,67)],(85,82,74),.018))
save("portland_limestone",*blocks(4,8,1.2,[(169,161,142),(188,179,160),(176,169,153),(156,150,136)],(102,99,90),.015,True))
save("granite_setts",*blocks(9,14,1,[(87,87,86),(102,101,99),(115,111,104),(67,70,75),(91,94,99)],(47,47,45),.037,True))
color=np.array([52,54,54])[None,None,:]+(micro*5+grain*3+cloud*4+broad*4)[...,None]; h=np.clip(.50+micro*.03+grain*.02,0,1)
save("rain_dark_asphalt",color,h,np.clip(.52+.08*cloud+.07*micro,.28,.9),.009)
# Economical facade atlas for far volumes: no expensive per-pixel hash shader.
# Each sheet represents an original 6m three-storey bay; emissive mask is separate.
brick=np.asarray(Image.open(OUT/"soot_brick"/"basecolor.jpg"))
for name,stone in [("georgian_bay",False),("limestone_bay",True)]:
    mat=np.asarray(Image.open(OUT/("portland_limestone" if stone else "soot_brick")/"basecolor.jpg"))
    img=Image.fromarray(mat.copy());d=ImageDraw.Draw(img);em=Image.new("RGB",(N,N));e=ImageDraw.Draw(em)
    trim=(166,153,126) if not stone else (203,194,178)
    for yy in [34,357,680,987]:
        d.rectangle((0,yy,1023,yy+17),fill=trim);d.rectangle((0,yy+17,1023,yy+20),fill=(90,86,76))
    for floor in range(3):
        for bay in range(3):
            xx=84+bay*314; yy=78+floor*323; w=208; ht=229
            d.rectangle((xx-17,yy-16,xx+w+17,yy+ht+13),fill=trim)
            d.rectangle((xx-8,yy-7,xx+w+8,yy+ht+5),fill=(49,43,35))
            lit=(bay+floor*2)%4==0; glass=(73,63,42) if lit else (30,37,43)
            d.rectangle((xx,yy,xx+w,yy+ht),fill=glass)
            if lit:e.rectangle((xx+10,yy+10,xx+w-10,yy+ht-10),fill=(230,151,62))
            for a in [xx+6,xx+w//2,xx+w-6]:
                d.rectangle((a-5,yy,a+5,yy+ht),fill=(76,70,58));e.rectangle((a-5,yy,a+5,yy+ht),fill=(0,0,0))
            for a in [yy+5,yy+ht//2,yy+ht-5]:
                d.rectangle((xx,a-5,xx+w,a+5),fill=(76,70,58));e.rectangle((xx,a-5,xx+w,a+5),fill=(0,0,0))
            d.rectangle((xx-24,yy+ht+6,xx+w+24,yy+ht+15),fill=trim)
    out=OUT/name;out.mkdir(exist_ok=True)
    img.save(out/"basecolor.jpg",quality=94,subsampling=0);em.save(out/"emissive.png")
    # Non-metal roughness map; glazing is smooth but not a real reflected view.
    rough=Image.new("L",(N,N),195);r=ImageDraw.Draw(rough)
    for floor in range(3):
        for bay in range(3):
            xx=84+bay*314;yy=78+floor*323;r.rectangle((xx,yy,xx+208,yy+229),fill=52)
    rough.save(out/"roughness.png")
print("Authored PBR maps and low-cost facade texture sheets.")
