"""CPU geometry-only view of emitted Godot buffers (not the game renderer)."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

NAMES = ("Darius", "Reece", "Ellis")
WIDTH, HEIGHT, SCALE = 900, 590, 205
AA = 2

def unit(v):
    return v / np.linalg.norm(v)

eye = np.array([3.0, 1.72, -5.0])
target = np.array([0.0, 0.95, 0.0])
forward = unit(target - eye)
right = unit(np.cross(forward, [0, 1, 0]))
up = np.cross(right, forward)
light = unit(np.array([-2.0, 5.0, -4.0]))

def project(points, center):
    q = points - target
    return np.column_stack((center + SCALE * (q @ right), 300 - SCALE * (q @ up))) * AA

def render(src, dest, title):
    im = Image.new("RGB", (WIDTH * AA, HEIGHT * AA), "#17222d")
    draw = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 16 * AA)
        head = ImageFont.truetype("DejaVuSans-Bold.ttf", 24 * AA)
    except OSError:
        font = head = ImageFont.load_default()
    draw.text((30*AA, 22*AA), title, "#f0eee7", font=head)
    draw.text((30*AA, 58*AA), "Same orthographic camera • Godot mesh buffers • neutral CPU lighting", "#b5c2cc", font=font)
    for i, name in enumerate(NAMES):
        center = 150 + i*300
        ground = project(np.array([[-.57,0,0],[.57,0,0]]),center)
        draw.line(list(map(tuple,ground)), fill="#78969b", width=2*AA)
        for meter in (0.0,0.5,1.0,1.5,2.0):
            tick = project(np.array([[-.62,meter,0],[-.56,meter,0]]),center)
            draw.line(list(map(tuple,tick)), fill="#627888", width=AA)
        ruler=project(np.array([[-.62,0,0],[-.62,2,0]]),center)
        draw.line(list(map(tuple,ruler)), fill="#627888", width=AA)
        tris = []
        for piece in json.loads((src / (name + ".json")).read_text()):
            v = np.asarray(piece["vertices"])
            f = np.asarray(piece["indices"]).reshape(-1,3)
            v3 = v[f]
            norm = np.cross(v3[:,1] - v3[:,0],v3[:,2] - v3[:,0])
            lengths = np.linalg.norm(norm, axis=1)
            valid = lengths > 1e-10
            norm[valid] /= lengths[valid,None]
            # Orient each surface toward the fixed viewing hemisphere.
            norm *= np.where((norm @ (-forward))[:,None]<0,-1,1)
            shade = .42 + .57*np.maximum(norm @ light,0)
            color = np.asarray(piece["color"])[None,:]
            shades = np.clip((color*shade[:,None] + .029)*255,0,255).astype(int)
            p2 = project(v, center)
            depths = ((v3.mean(axis=1)-eye) @ forward)
            tris.extend((float(depths[j]), [tuple(x) for x in p2[f[j]]], tuple(shades[j])) for j in np.nonzero(valid)[0])
        for _,points,color in sorted(tris,key=lambda x:x[0],reverse=True):
            draw.polygon(points,fill=color)
        draw.text((center*AA, 515*AA), name, "#f0eee7", font=font, anchor="mt")
    draw.text((30*AA, 558*AA), "Geometry illustration only • not the Godot framebuffer, PBR validation, or gameplay screenshot.", "#b5c2cc", font=font)
    im.resize((WIDTH,HEIGHT),Image.Resampling.LANCZOS).save(dest,quality=91,optimize=True)

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("geometry_dir",type=Path)
    p.add_argument("output_dir",type=Path)
    a = p.parse_args()
    a.output_dir.mkdir(parents=True,exist_ok=True)
    render(a.geometry_dir/"parent",a.output_dir/"before.jpg","Before — primitive capsule cast")
    render(a.geometry_dir/"candidate",a.output_dir/"after.jpg","After — original neutral-stance cast")
