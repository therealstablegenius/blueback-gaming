"""Shared helpers for Blueback photoreal asset generators.

Everything here is original, deterministic and dependency-light (NumPy, SciPy, Pillow).
- Seamless (periodic) procedural noise via FFT power-law filtering.
- Height -> tangent-space normal (OpenGL / glTF +Y convention) and cavity AO.
- Minimal glTF 2.0 binary (GLB) writer with metallic-roughness PBR materials and
  embedded PNG textures. Optimisation (meshopt, WebP, resize) is done afterwards by
  tools/photoreal/optimize.sh with @gltf-transform/cli.
Units are metres; glTF is +Y up, +Z forward.
"""
import io, json, struct, math
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage  # noqa

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / 'assets' / 'photoreal'


# ---------------------------------------------------------------- textures
def rng(seed):
    return np.random.default_rng(seed)


def periodic_noise(n, beta=2.0, seed=0, lo=1.0, hi=None):
    """Tileable fractal noise in [0,1]. beta = spectral falloff (2 = brown/pinkish)."""
    r = rng(seed)
    white = r.standard_normal((n, n))
    f = np.fft.fft2(white)
    ky = np.fft.fftfreq(n)[:, None] * n
    kx = np.fft.fftfreq(n)[None, :] * n
    k = np.sqrt(kx * kx + ky * ky)
    k[0, 0] = 1
    amp = 1.0 / np.power(k, beta / 2.0)
    amp[k < lo] = 0
    if hi:
        amp[k > hi] = 0
    out = np.real(np.fft.ifft2(f * amp))
    out -= out.min()
    out /= max(out.max(), 1e-9)
    return out


def wrap_blur(a, sigma):
    return ndimage.gaussian_filter(a, sigma, mode='wrap')


def height_to_normal(h, strength=1.0):
    """h in [0,1]; strength ~ world height range / texel size. OpenGL (+Y up) normal map."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * strength
    # image rows go down; glTF expects +Y (green) = up in texture space (v decreasing rows)
    nx, ny, nz = -dx, dy, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    n = np.stack([nx / l, ny / l, nz / l], -1)
    return ((n * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)


def cavity_ao(h, radii=(2, 6, 16), power=1.0):
    ao = np.zeros_like(h)
    for r in radii:
        ao += np.clip((h - wrap_blur(h, r)) * 4.0 + 0.5, 0, 1)
    ao /= len(radii)
    ao = np.clip(0.55 + ao * 0.9, 0, 1) ** power
    return ao


def to8(a):
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)


def srgb_encode(lin):
    lin = np.clip(lin, 0, 1)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)


def save_png(arr, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(arr).save(path, optimize=True)


def save_webp(arr, path, lossless=False, q=90):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(arr).save(path, 'WEBP', quality=q, method=6, lossless=lossless)


def orm(ao, rough, metal):
    """glTF packed occlusion(R) / roughness(G) / metalness(B)."""
    return np.stack([to8(ao), to8(rough), to8(metal)], -1)


def png_bytes(arr):
    b = io.BytesIO()
    Image.fromarray(arr).save(b, 'PNG', optimize=True)
    return b.getvalue()


# ---------------------------------------------------------------- geometry
class Mesh:
    """Indexed triangle soup collected per material."""

    def __init__(self):
        self.p, self.n, self.uv, self.i = [], [], [], []

    @property
    def count(self):
        return len(self.p)

    def add(self, pos, nrm, uv, idx):
        base = len(self.p)
        self.p += [tuple(map(float, v)) for v in pos]
        self.n += [tuple(map(float, v)) for v in nrm]
        self.uv += [tuple(map(float, v)) for v in uv]
        self.i += [base + int(k) for k in idx]

    def quad(self, a, b, c, d, uva=(0, 0), uvb=(1, 0), uvc=(1, 1), uvd=(0, 1), nrm=None):
        a, b, c, d = map(np.asarray, (a, b, c, d))
        if nrm is None:
            nrm = np.cross(b - a, d - a)
            nrm = nrm / (np.linalg.norm(nrm) + 1e-12)
        self.add([a, b, c, d], [nrm] * 4, [uva, uvb, uvc, uvd], [0, 1, 2, 0, 2, 3])

    def box(self, center, size, uv_scale=1.0):
        """Axis-aligned box; UVs in metres * uv_scale (box-projected)."""
        cx, cy, cz = center
        sx, sy, sz = (s / 2 for s in size)
        x0, x1, y0, y1, z0, z1 = cx - sx, cx + sx, cy - sy, cy + sy, cz - sz, cz + sz
        s = uv_scale
        P = lambda x, y, z: np.array([x, y, z])
        # +Z
        self.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), (x0 * s, y0 * s), (x1 * s, y0 * s), (x1 * s, y1 * s), (x0 * s, y1 * s))
        # -Z
        self.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), (x1 * s, y0 * s), (x0 * s, y0 * s), (x0 * s, y1 * s), (x1 * s, y1 * s))
        # +X
        self.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), (z1 * s, y0 * s), (z0 * s, y0 * s), (z0 * s, y1 * s), (z1 * s, y1 * s))
        # -X
        self.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), (z0 * s, y0 * s), (z1 * s, y0 * s), (z1 * s, y1 * s), (z0 * s, y1 * s))
        # +Y
        self.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), (x0 * s, z1 * s), (x1 * s, z1 * s), (x1 * s, z0 * s), (x0 * s, z0 * s))
        # -Y
        self.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), (x0 * s, z0 * s), (x1 * s, z0 * s), (x1 * s, z1 * s), (x0 * s, z1 * s))

    def extrude_x(self, profile, x0, x1, uv_len=1.0, closed=True, smooth=False):
        """Extrude a 2D (y,z) polyline along X. Normals per-segment (flat) or averaged."""
        pts = [np.array(p, float) for p in profile]
        n = len(pts)
        segs = n if closed else n - 1
        # arc length for v
        arc = [0.0]
        for k in range(1, n + (1 if closed else 0)):
            arc.append(arc[-1] + np.linalg.norm(pts[k % n] - pts[k - 1]))
        total = arc[-1]
        seg_n = []
        for k in range(segs):
            a, b = pts[k], pts[(k + 1) % n]
            d = b - a
            seg_n.append(np.array([0.0, -d[1], d[0]]) if False else np.array([0.0, d[1], -d[0]]))
        seg_n = [v / (np.linalg.norm(v) + 1e-12) for v in seg_n]
        for k in range(segs):
            a, b = pts[k], pts[(k + 1) % n]
            if smooth:
                na = seg_n[k - 1] + seg_n[k] if (closed or k > 0) else seg_n[k]
                nb = seg_n[k] + seg_n[(k + 1) % segs] if (closed or k < segs - 1) else seg_n[k]
                na, nb = na / np.linalg.norm(na), nb / np.linalg.norm(nb)
            else:
                na = nb = seg_n[k]
            va, vb = arc[k] * uv_len, arc[k + 1] * uv_len
            A = [x0, a[0], a[1]]; B = [x1, a[0], a[1]]; C = [x1, b[0], b[1]]; D = [x0, b[0], b[1]]
            self.add([A, B, C, D], [na, na, nb, nb], [(x0 * uv_len, va), (x1 * uv_len, va), (x1 * uv_len, vb), (x0 * uv_len, vb)], [0, 2, 1, 0, 3, 2])
        return total

    def cylinder(self, base, axis, radius, length, seg=12, cap=True, uv_scale=1.0):
        base = np.asarray(base, float); axis = np.asarray(axis, float); axis /= np.linalg.norm(axis)
        t = np.cross(axis, [0, 1, 0] if abs(axis[1]) < .9 else [1, 0, 0]); t /= np.linalg.norm(t)
        b = np.cross(axis, t)
        top = base + axis * length
        for k in range(seg):
            a0, a1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg
            d0 = t * math.cos(a0) + b * math.sin(a0); d1 = t * math.cos(a1) + b * math.sin(a1)
            u0, u1 = k / seg * uv_scale, (k + 1) / seg * uv_scale
            self.add([base + d0 * radius, base + d1 * radius, top + d1 * radius, top + d0 * radius], [d0, d1, d1, d0],
                     [(u0, 0), (u1, 0), (u1, length * uv_scale), (u0, length * uv_scale)], [0, 1, 2, 0, 2, 3])
            if cap:
                self.add([top, top + d0 * radius, top + d1 * radius], [axis] * 3, [(.5, .5), (.5 + .5 * math.cos(a0), .5 + .5 * math.sin(a0)), (.5 + .5 * math.cos(a1), .5 + .5 * math.sin(a1))], [0, 1, 2])

    def transformed(self, fn):
        m = Mesh()
        m.p = [tuple(fn(np.array(v))) for v in self.p]
        m.n, m.uv, m.i = list(self.n), list(self.uv), list(self.i)
        return m


def write_glb(path, parts, materials, textures, node_name='asset', extras=None):
    """parts: list of (mesh, material_index, name). materials: list of glTF material dicts that may
    reference textures by index. textures: list of (png_bytes) or None."""
    bin_ = bytearray()
    views, accessors, images, gl_textures = [], [], [], []

    def align():
        while len(bin_) % 4:
            bin_.append(0)

    def view(data, target=None):
        align(); off = len(bin_); bin_.extend(data)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target: v['target'] = target
        views.append(v); return len(views) - 1

    for png in textures:
        images.append({'bufferView': view(png), 'mimeType': 'image/png'})
        gl_textures.append({'source': len(images) - 1, 'sampler': 0})

    prims = []
    tri = 0
    for mesh, mi, name in parts:
        if not mesh.i: continue
        P = np.asarray(mesh.p, np.float32); N = np.asarray(mesh.n, np.float32); T = np.asarray(mesh.uv, np.float32)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        I = np.asarray(mesh.i, np.uint32)
        tri += len(I) // 3
        acc = {}
        for key, arr, typ in (('POSITION', P, 'VEC3'), ('NORMAL', N, 'VEC3'), ('TEXCOORD_0', T, 'VEC2')):
            a = {'bufferView': view(arr.tobytes(), 34962), 'componentType': 5126, 'count': len(arr), 'type': typ}
            if key == 'POSITION': a['min'] = P.min(0).tolist(); a['max'] = P.max(0).tolist()
            accessors.append(a); acc[key] = len(accessors) - 1
        accessors.append({'bufferView': view(I.tobytes(), 34963), 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'})
        prims.append({'attributes': acc, 'indices': len(accessors) - 1, 'material': mi})
    gltf = {
        'asset': {'version': '2.0', 'generator': 'Blueback photoreal generator (tools/photoreal)', 'copyright': 'Original asset by Howard Rice Media / Blueback Gaming. CC0-style internal use.'},
        'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'name': node_name, 'mesh': 0, **({'extras': extras} if extras else {})}],
        'meshes': [{'name': node_name, 'primitives': prims}],
        'materials': materials, 'accessors': accessors, 'bufferViews': views,
        'buffers': [{'byteLength': 0}],
    }
    if images:
        gltf['images'] = images; gltf['textures'] = gl_textures
        gltf['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
    align(); gltf['buffers'][0]['byteLength'] = len(bin_)
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_))
    out += struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(out)
    return tri


def pbr(name, base=None, orm_tex=None, normal=None, color=(1, 1, 1, 1), metal=1.0, rough=1.0, alpha=None, double=False, nscale=1.0):
    m = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': list(color), 'metallicFactor': metal, 'roughnessFactor': rough}}
    if base is not None: m['pbrMetallicRoughness']['baseColorTexture'] = {'index': base}
    if orm_tex is not None:
        m['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': orm_tex}
        m['occlusionTexture'] = {'index': orm_tex}
    if normal is not None: m['normalTexture'] = {'index': normal, 'scale': nscale}
    if alpha: m['alphaMode'] = alpha
    if alpha == 'MASK': m['alphaCutoff'] = 0.5
    if double: m['doubleSided'] = True
    return m


def lathe(mesh, profile, center, axis='x', seg=24, uv_v=1.0, a0=0.0, a1=2 * math.pi):
    """Revolve a (radius, offset) polyline around an axis through `center`. axis 'x' (wheels) or 'y' (poles).
    Normals are computed from the profile tangent (smooth)."""
    c = np.asarray(center, float)
    prof = [np.array(p, float) for p in profile]
    arc = [0.0]
    for k in range(1, len(prof)): arc.append(arc[-1] + np.linalg.norm(prof[k] - prof[k - 1]))
    tang = [prof[min(k + 1, len(prof) - 1)] - prof[max(k - 1, 0)] for k in range(len(prof))]
    def place(r, o, a):
        if axis == 'x': return c + np.array([o, r * math.cos(a), r * math.sin(a)])
        return c + np.array([r * math.cos(a), o, r * math.sin(a)])
    def nrm(t, a):
        # profile normal in (r, o) plane: rotate tangent by -90deg -> (dt_o, -dt_r)
        nr, no = t[1], -t[0]
        l = math.hypot(nr, no) or 1; nr, no = nr / l, no / l
        if axis == 'x': return np.array([no, nr * math.cos(a), nr * math.sin(a)])
        return np.array([nr * math.cos(a), no, nr * math.sin(a)])
    for s in range(seg):
        aa, ab = a0 + (a1 - a0) * s / seg, a0 + (a1 - a0) * (s + 1) / seg
        for k in range(len(prof) - 1):
            (ra, oa), (rb, ob) = prof[k], prof[k + 1]
            P = [place(ra, oa, aa), place(ra, oa, ab), place(rb, ob, ab), place(rb, ob, aa)]
            N = [nrm(tang[k], aa), nrm(tang[k], ab), nrm(tang[k + 1], ab), nrm(tang[k + 1], aa)]
            U = [(s / seg, arc[k] * uv_v), ((s + 1) / seg, arc[k] * uv_v), ((s + 1) / seg, arc[k + 1] * uv_v), (s / seg, arc[k + 1] * uv_v)]
            mesh.add(P, N, U, [0, 1, 2, 0, 2, 3] if axis == 'x' else [0, 2, 1, 0, 3, 2])


def merge(*meshes):
    m = Mesh()
    for x in meshes:
        b = len(m.p); m.p += x.p; m.n += x.n; m.uv += x.uv; m.i += [b + k for k in x.i]
    return m
