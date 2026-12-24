#!/usr/bin/env python3
"""Stage 1 of the Blueback human pipeline: shape, pose, dress and weight each character (numpy + scipy only).

Input : MakeHuman's CC0 data folder (base mesh, shape targets, joint and weight tables). No MakeHuman code is used.
Output: <out>/<id>.npz, one per character, read by build_humans.py (Blender) for LODs, occlusion and GLB export.
Everything a player recognises (face mix, build, hair, clothes, shoes, colours) is authored here for Blueback.

  python3 shape_humans.py --mh /path/to/makehuman/data --out /tmp/humans
Axes: metres, Y up, the figure faces +Z, its left side is +X. Rest pose: standing, arms hanging, soles on y = 0.
"""
import argparse, json, os
import numpy as np
from scipy.sparse import coo_matrix, diags

ap = argparse.ArgumentParser(); ap.add_argument('--mh', required=True); ap.add_argument('--out', required=True); ap.add_argument('--only', default='')
A = ap.parse_args(); os.makedirs(A.out, exist_ok=True)
T = A.mh + '/targets/'

# The Truth Ave runners plus shared bodies. race: african / caucasian / asian mix; m muscle, w weight (0..1).
CAST = {
    'marcus':  dict(sex='male',   H=1.80, race=(.85, .10, .05), m=.62, w=.42, wear='jacket', hair='fade',
                    face={'head/head-oval': .5, 'chin/chin-width-incr': .25, 'nose/nose-scale-horiz-decr': .15}),
    'devon':   dict(sex='male',   H=1.88, race=(1, 0, 0), m=.48, w=.30, wear='jacket', hair='afro',
                    face={'head/head-rectangular': .5, 'cheek/*-cheek-bones-incr': .5, 'chin/chin-height-incr': .3}),
    'strong':  dict(sex='male',   H=1.80, race=(.8, .15, .05), m=.88, w=.62, wear='jacket', hair='fade',
                    face={'head/head-square': .6, 'chin/chin-width-incr': .5, 'neck/neck-scale-horiz-incr': .4}),
    'elena':   dict(sex='female', H=1.68, race=(.25, .55, .20), m=.58, w=.55, wear='jacket', hair='bun',
                    face={'head/head-oval': .6, 'mouth/mouth-upperlip-volume-incr': .3}),
    'tasha':   dict(sex='female', H=1.74, race=(.95, .05, 0), m=.68, w=.52, wear='jacket', hair='bun',
                    face={'head/head-oval': .3, 'cheek/*-cheek-bones-incr': .5}),
    'simone':  dict(sex='female', H=1.68, race=(.8, .2, 0), m=.50, w=.45, wear='dress', hair='bun',
                    face={'head/head-oval': .7, 'cheek/*-cheek-bones-incr': .4, 'eyes/*-eye-scale-incr': .25}),
}

# ---------------------------------------------------------------- base mesh
V0, VT, FACES, g = [], [], {}, None
for line in open(A.mh + '/3dobjs/base.obj'):
    p = line.split()
    if not p: continue
    if p[0] == 'v': V0.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': FACES.setdefault(g, []).append([[int(y or 0) - 1 for y in x.split('/')[:2]] for x in p[1:]])
V0, VT = np.array(V0), np.array(VT); NV = len(V0)

def target(name):
    d = np.zeros((NV, 3))
    for line in open(T + name + '.target'):
        if line[0] == '#' or not line.strip(): continue
        i, x, y, z = line.split()[:4]; d[int(i)] = float(x), float(y), float(z)
    return d

rig = json.load(open(A.mh + '/rigs/default.mhskel')); BONES, JOINTS = rig['bones'], rig['joints']
WT = json.load(open(A.mh + '/rigs/default_weights.mhw'))['weights']
names = list(BONES); bi = {n: i for i, n in enumerate(names)}
W0 = np.zeros((NV, len(names)))
for n, lst in WT.items():
    for i, w in lst: W0[i, bi[n]] = w
W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-9)
def chain(root):
    out = [root]
    for n in names:
        p = BONES[n]['parent']
        while p and p != root: p = BONES[p]['parent']
        if p == root: out.append(n)
    return out
def wsum(root): return W0[:, [bi[n] for n in chain(root)]].sum(1)

# The game rig (AXIOM bone names). Every source bone folds into one of these.
RIG = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw'] + [b + s for s in 'LR' for b in ('upperArm', 'foreArm', 'hand', 'upperLeg', 'lowerLeg', 'foot')]
ri = {n: i for i, n in enumerate(RIG)}
W = np.zeros((NV, len(RIG)))
def fold(roots, to):
    for r in roots: W[:, ri[to]] += W0[:, bi[r]]
fold(['root', 'pelvis.L', 'pelvis.R'], 'hips'); fold(['spine05', 'spine04'], 'spine'); fold(['spine03', 'spine02', 'spine01', 'breast.L', 'breast.R', 'clavicle.L', 'clavicle.R'], 'chest')
fold(['neck01', 'neck02', 'neck03'], 'neck')
jaw = chain('jaw'); fold(jaw, 'jaw'); fold([n for n in chain('head') if n not in jaw], 'head')
for s in 'LR':
    e = '.' + s
    # The deltoid follows the arm most of the way; the rest stays with the chest so a raised arm keeps a shoulder.
    W[:, ri['upperArm' + s]] += .55 * W0[:, bi['shoulder01' + e]]; W[:, ri['chest']] += .45 * W0[:, bi['shoulder01' + e]]
    fold(['upperarm01' + e, 'upperarm02' + e], 'upperArm' + s); fold(['lowerarm01' + e, 'lowerarm02' + e], 'foreArm' + s); fold(chain('wrist' + e), 'hand' + s)
    fold(['upperleg01' + e, 'upperleg02' + e], 'upperLeg' + s); fold(['lowerleg01' + e, 'lowerleg02' + e], 'lowerLeg' + s); fold(chain('foot' + e), 'foot' + s)

# ---------------------------------------------------------------- helpers
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def rot_between(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)
def axis_rot(ax, ang):
    ax = unit(np.asarray(ax, float)); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
def turn(P, w, pivot, R): return P + w[:, None] * ((P - pivot) @ R.T + pivot - P)
def joint(P, b, end='head'): return P[JOINTS[BONES[b][end]]].mean(0)

class Mesh:
    """Triangles with per-vertex position, uv and rig weights (attributes are interpolated by split and clip)."""
    def __init__(s, P, UV, W, F, extra=None): s.P, s.UV, s.W, s.F, s.X = P, UV, W, np.asarray(F, int), extra if extra is not None else np.zeros((len(P), 1))
    def pick(s, keep):
        F = s.F[keep]; u, inv = np.unique(F, return_inverse=True); return Mesh(s.P[u], s.UV[u], s.W[u], inv.reshape(-1, 3), s.X[u])
    def normals(s):
        # Welded by position, so uv seams stay invisible.
        _, inv = np.unique(np.round(s.P, 5), axis=0, return_inverse=True); inv = inv.ravel()
        n = np.cross(s.P[s.F[:, 1]] - s.P[s.F[:, 0]], s.P[s.F[:, 2]] - s.P[s.F[:, 0]]); N = np.zeros((inv.max() + 1, 3))
        for k in range(3): np.add.at(N, inv[s.F[:, k]], n)
        return unit(N[inv])
    def smooth(s, it, lam=.5, pin=None):
        _, inv = np.unique(np.round(s.P, 5), axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1
        E = np.vstack([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]); E = inv[E]; E = np.vstack([E, E[:, ::-1]])
        M = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)).tocsr()
        # Rims only average along themselves, so hems and openings stay clean lines.
        rim = np.unique(E[np.asarray(M[E[:, 0], E[:, 1]]).ravel() == 1]); R1 = M.copy(); R1.data = (R1.data == 1).astype(float); on = np.zeros(n); on[rim] = 1; M.data[:] = 1; M = diags(1 - on) @ M + diags(on) @ R1; L = diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
        Q = np.zeros((n, 3)); Q[inv] = s.P; k = np.full((n, 1), lam)
        if pin is not None: k[inv[pin]] = 0
        for _ in range(it): Q = Q + k * (L @ Q - Q)
        s.P = Q[inv]; return s
    def split(s):
        F = s.F; E = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel() + len(s.P); a, b, c = inv.reshape(3, -1)
        mid = lambda X: np.vstack([X, (X[u[:, 0]] + X[u[:, 1]]) / 2])
        return Mesh(mid(s.P), mid(s.UV), mid(s.W), np.vstack([np.c_[F[:, 0], a, c], np.c_[a, F[:, 1], b], np.c_[c, b, F[:, 2]], np.c_[a, b, c]]), mid(s.X))
    def clip(s, f):
        """Keep the part where f > 0, cutting triangles so hems come out as clean lines."""
        P, UV, Wt, X, out, cut = [s.P], [s.UV], [s.W], [s.X], [], {}
        n = [len(s.P)]; pos = f > 0
        def edge(i, j):
            k = (min(i, j), max(i, j))
            if k not in cut:
                t = f[i] / (f[i] - f[j])
                for L, S in ((P, s.P), (UV, s.UV), (Wt, s.W), (X, s.X)): L.append((S[i] + (S[j] - S[i]) * t)[None])
                cut[k] = n[0]; n[0] += 1
            return cut[k]
        c = pos[s.F].sum(1); out += s.F[c == 3].tolist()
        for t in s.F[(c == 1) | (c == 2)]:
            q = []
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                if pos[a]: q.append(a)
                if pos[a] != pos[b]: q.append(edge(a, b))
            out += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
        m = Mesh(np.vstack(P), np.vstack(UV), np.vstack(Wt), np.array(out), np.vstack(X)); return m.pick(np.arange(len(m.F)))
def join(ms):
    o = 0; F = []
    for m in ms: F.append(m.F + o); o += len(m.P)
    return Mesh(np.vstack([m.P for m in ms]), np.vstack([m.UV for m in ms]), np.vstack([m.W for m in ms]), np.vstack(F), np.vstack([m.X for m in ms]))

def group(P, *gs):
    """A base-mesh group as triangles; vertices are split at uv seams."""
    quads = [q for g in gs for q in FACES[g]]; key, idx = {}, []
    for q in quads: idx.append([key.setdefault((c[0], c[1]), len(key)) for c in q])
    src = np.array([k[0] for k in key]); uv = VT[[k[1] for k in key]]
    F = [[q[0], q[i], q[i + 1]] for q in idx for i in range(1, len(q) - 1)]
    return Mesh(P[src], uv, W[src], F, src[:, None].astype(float))

def noise(p, seed):
    """Smooth, repeatable 3D noise (sum of rotated sines), about -1..1."""
    r = np.random.default_rng(seed); o = np.zeros(len(p))
    for _ in range(7): o += np.sin(p @ (unit(r.normal(size=3)) * r.uniform(.7, 1.6)) + r.uniform(0, 6.3))
    return o / 3.2
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- one character
def macro(c):
    g, mu, w = c['sex'], c['m'], c['w']; P = np.zeros((NV, 3))
    ms = {'maxmuscle': max(0, 2 * mu - 1), 'minmuscle': max(0, 1 - 2 * mu)}; ms['averagemuscle'] = 1 - sum(ms.values())
    ws = {'maxweight': max(0, 2 * w - 1), 'minweight': max(0, 1 - 2 * w)}; ws['averageweight'] = 1 - sum(ws.values())
    for mn, a in ms.items():
        for wn, b in ws.items():
            if a * b > 0:
                P += a * b * target(f'macrodetails/universal-{g}-young-{mn}-{wn}'); P += (.25 if g == 'male' else .55) * a * b * target(f'macrodetails/proportions/{g}-young-{mn}-{wn}-idealproportions')
    for r, k in zip(('african', 'caucasian', 'asian'), c['race']):
        if k: P += k * target(f'macrodetails/{r}-{g}-young')
    for n, k in c['face'].items():
        for m in ([n.replace('*', 'l'), n.replace('*', 'r')] if '*' in n else [n]): P += k * target(m)
    return V0 + P

def pose(P):
    """A-pose to the game's rest pose: limbs hang straight below their joints, fingers relaxed."""
    down = np.array([0, -1., 0])
    for s, k in (('L', 1), ('R', -1)):
        e = '.' + s
        arm = wsum('clavicle' + e); P = turn(P, arm, joint(P, 'clavicle' + e), axis_rot((0, 0, 1), -k * .06))
        sh = wsum('shoulder01' + e); up = wsum('upperarm01' + e); S = joint(P, 'upperarm01' + e)
        d = joint(P, 'lowerarm01' + e) - S; ang = np.arctan2(abs(d[0]), -d[1])
        P = turn(P, sh, joint(P, 'shoulder01' + e), axis_rot((0, 0, 1), -k * ang * .22))
        for _ in range(3):                                   # small steps keep the armpit volume
            S = joint(P, 'upperarm01' + e); d = unit(joint(P, 'lowerarm01' + e) - S); P = turn(P, up, S, rot_between(d, unit(d + (down - d) * .55)))
        S = joint(P, 'upperarm01' + e); P = turn(P, up, S, rot_between(joint(P, 'lowerarm01' + e) - S, down))
        E = joint(P, 'lowerarm01' + e); P = turn(P, wsum('lowerarm01' + e), E, rot_between(joint(P, 'wrist' + e) - E, down))
        w = joint(P, 'wrist' + e); mid = joint(P, 'finger3-1' + e); P = turn(P, wsum('wrist' + e), w, rot_between(mid - w, down + np.array([0, 0, .10])))
        # Curl the fingers toward the palm about the knuckle line.
        kn = unit(joint(P, 'finger2-1' + e) - joint(P, 'finger5-1' + e)); palm = np.array([-k, 0, 0.])
        for f, amt in ((2, .22), (3, .28), (4, .34), (5, .40)):
            for j, q in ((1, .8), (2, 1.25), (3, .8)):
                b = f'finger{f}-{j}{e}'; v = unit(joint(P, b, 'tail') - joint(P, b)); ax = np.cross(v, palm)
                P = turn(P, wsum(b), joint(P, b), axis_rot(ax, amt * q))
        b = 'finger1-2' + e; v = unit(joint(P, b, 'tail') - joint(P, b)); P = turn(P, wsum(b), joint(P, b), axis_rot(np.cross(v, down), .25))
        H = joint(P, 'upperleg01' + e); P = turn(P, wsum('upperleg01' + e), H, rot_between(joint(P, 'lowerleg01' + e) - H, down))
        K = joint(P, 'lowerleg01' + e); P = turn(P, wsum('lowerleg01' + e), K, rot_between(joint(P, 'foot' + e) - K, down))
        f = joint(P, 'foot' + e); toe = joint(P, 'toe2-1' + e) - f; yaw = np.arctan2(toe[0], toe[2]); P = turn(P, wsum('foot' + e), f, axis_rot((0, 1, 0), k * .10 - yaw))
    return P

def shoe(side, ankle, L, W2, heel, sole, collar):
    """A shoe lofted from its own profile: rounded toe, arched waist, padded collar, separate sole (extra = 1)."""
    nz, nu = 26, 22; t = np.linspace(0, 1, nz); z = -.30 * L + L * (1 - np.cos(np.pi * t)) / 2
    q = (z - z[0]) / L; half = W2 * np.interp(q, [0, .04, .12, .3, .5, .72, .88, .96, 1], [.30, .52, .64, .66, .74, 1, .86, .55, .20])
    top = np.interp(q, [0, .05, .2, .36, .52, .7, .86, .96, 1], [.62, .96, 1, .97, .70, .47, .36, .27, .16]) * collar; bend = side * .012 * np.sin(np.pi * q) - side * .006
    def ring(i, y0, h, wmul, p):
        a = np.linspace(-np.pi / 2, 1.5 * np.pi, nu, endpoint=False); c, sn = np.cos(a), np.sin(a); x = np.sign(c) * abs(c) ** p * half[i] * wmul; y = np.where(sn > 0, abs(sn) ** p, -abs(sn) ** .35) * h / 2 + h / 2
        x = x * (1 - .34 * np.clip(y / max(h, 1e-6), 0, 1) ** 2 * (h > .05)); return np.c_[x + bend[i], y0 + y, np.full(nu, z[i])]
    def loft(rows):
        P = np.vstack(rows + [rows[0].mean(0)[None], rows[-1].mean(0)[None]]); n = len(rows); F = []
        for i in range(n - 1):
            for u in range(nu):
                a, b = i * nu + u, i * nu + (u + 1) % nu; F += [[a, b, a + nu], [b, b + nu, a + nu]]
        for u in range(nu): F += [[n * nu, (u + 1) % nu, u], [n * nu + 1, (n - 1) * nu + u, (n - 1) * nu + (u + 1) % nu]]
        return P, np.array(F)
    lift = heel * (1 - step(.25, .62, q)); up, F1 = loft([ring(i, sole + lift[i] - .004, top[i] - lift[i] * .6, 1, .82) for i in range(nz)]); so, F2 = loft([ring(i, 0 if heel < .02 else lift[i], sole, 1.05, .45) for i in range(nz)])
    parts = [(up, F1, 0), (so, F2, 1)]
    if heel >= .02:
        a = np.linspace(0, 2 * np.pi, 10, endpoint=False); r = [np.c_[np.cos(a) * w, np.full(10, y), np.sin(a) * w + z[0] + .028] for w, y in ((.012, 0), (.012, heel * .5), (.024, heel + sole * .6))]
        P = np.vstack(r + [[[0, 0, z[0] + .028]]]); F = [[i * 10 + u, (i + 1) * 10 + u, i * 10 + (u + 1) % 10] for i in range(2) for u in range(10)] + [[i * 10 + (u + 1) % 10, (i + 1) * 10 + u, (i + 1) * 10 + (u + 1) % 10] for i in range(2) for u in range(10)] + [[30, u, (u + 1) % 10] for u in range(10)]
        parts.append((P, np.array(F), 1))
    ms = []
    for P, F, k in parts:
        w = np.zeros((len(P), len(RIG))); w[:, ri['foot' + ('L' if side > 0 else 'R')]] = 1
        m = Mesh(P + [ankle[0], 0, ankle[2]], np.c_[P[:, 0], P[:, 2]] * 6, w, F, np.full((len(P), 1), float(k)))
        c = m.P.mean(0); n = np.cross(m.P[F[:, 1]] - m.P[F[:, 0]], m.P[F[:, 2]] - m.P[F[:, 0]])
        if (n * (m.P[F].mean(1) - c)).sum() < 0: m.F = m.F[:, ::-1]
        ms.append(m)
    return join(ms)

def build(cid, c):
    female = c['sex'] == 'female'; P = macro(c)
    blink = sum(target(f'expression/units/{r}/eye-{s}-closure') * k for r, k in zip(('african', 'caucasian', 'asian'), c['race']) for s in ('left', 'right'))
    smile = sum(target(f'expression/units/{r}/mouth-corner-puller') * k for r, k in zip(('african', 'caucasian', 'asian'), c['race']))
    P = pose(P); body = np.unique([k[0] for q in FACES['body'] for k in q]); lo, hi = P[body, 1].min(), P[body, 1].max()
    k = c['H'] / (hi - lo); base = np.array([0, lo, P[JOINTS[BONES['upperleg01.L']['head']]].mean(0)[2]]); P = (P - base) * k; blink, smile = blink * k, smile * k
    lift = .022 if c['wear'] == 'jacket' else .012; P[:, 1] += lift       # stand on the soles, not in them
    J = {'hips': (joint(P, 'upperleg01.L') + joint(P, 'upperleg01.R')) / 2 + [0, .02, 0]}
    J.update(spine=joint(P, 'spine04'), chest=joint(P, 'spine03'), neck=joint(P, 'neck01'), head=joint(P, 'head'), jaw=joint(P, 'jaw'))
    for s in 'LR':
        e = '.' + s
        J.update({'upperArm' + s: joint(P, 'upperarm01' + e), 'foreArm' + s: joint(P, 'lowerarm01' + e), 'hand' + s: joint(P, 'wrist' + e), 'upperLeg' + s: joint(P, 'upperleg01' + e), 'lowerLeg' + s: joint(P, 'lowerleg01' + e), 'foot' + s: joint(P, 'foot' + e)})
    for n in J: J[n] = np.asarray(J[n], float)
    neckY, hipY, wristY, elbowY, kneeY = J['neck'][1], J['hips'][1], J['handL'][1], J['foreArmL'][1], J['lowerLegL'][1]; ank = J['footL']
    S = c['H'] / 1.78
    armw = lambda m: m.W[:, [ri[b + s] for s in 'LR' for b in ('upperArm', 'foreArm', 'hand')]].sum(1)
    legw = lambda m: m.W[:, [ri[b + s] for s in 'LR' for b in ('upperLeg', 'lowerLeg', 'foot')]].sum(1)
    out = {}
    # ---- cloth, tailored from the smooth suit helper that follows the body
    suit = group(P, 'helper-tights').smooth(3).split().smooth(4)
    def cloth(m, off, folds, seed, it=2):
        N = m.normals(); m.P = m.P + N * off[:, None]; m.smooth(it); N = m.normals(); m.P = m.P + N * folds(m.P)[:, None]; return m
    def ridges(p, freq, seed, sharp=1.6): return np.clip(1 - abs(noise(p * freq, seed)), 0, 1) ** sharp - .45  # soft creases
    if c['wear'] == 'jacket':
        m = suit.pick(np.arange(len(suit.F))); waist = hipY + .075 * S
        m = m.clip(np.where(armw(m) > .5, -1, 1) * 1.0 * np.minimum(1, abs(armw(m) - .5) + .01)); m = m.clip(waist + .03 - m.P[:, 1]); hem = .072 * S; m = m.clip(m.P[:, 1] - hem - (m.P[:, 2] - ank[2]) * .22)
        m = m.split(); y = m.P[:, 1]
        off = .001 + .015 * step(hipY - .03, hipY - .17, y) * (1 - step(hipY - .12, hipY - .30, y) * .3) + .013 * (1 - step(hem, kneeY, y))
        fold = lambda p: (.0075 * np.exp(-((p[:, 1] - hem - .07) / .07) ** 2) + .0045 * np.exp(-((p[:, 1] - kneeY + .02) / .08) ** 2) + .0035 * np.exp(-((p[:, 1] - hipY + .06) / .08) ** 2) + .0012) * ridges(p * [1, 2.6, 1], 21, 11)
        pants = cloth(m, off, fold, 1, 3)
        out['pants'] = pants
        m = suit.pick(np.arange(len(suit.F))); arm = armw(m); m = m.clip(np.where(arm > .5, m.P[:, 1] - wristY - .004, m.P[:, 1] - (hipY - .025 * S)))
        nk = neckY + (.030 if female else .034) * S; m = m.clip(nk + .10 * np.clip(-m.P[:, 2] + J['neck'][2], -.2, .05) - m.P[:, 1])
        y0 = neckY - (.17 if female else .15) * S; tee = m
        front = (m.P[:, 2] - J['chest'][2]); m = m.clip(np.where((front > 0) & (m.P[:, 1] > y0 - .05), abs(m.P[:, 0]) - .30 * np.clip(m.P[:, 1] - y0, -.05, .14) - .002, .1))
        jf = lambda p: (.0065 * np.exp(-((p[:, 1] - elbowY) / .085) ** 2) * (abs(p[:, 0]) > .17 * S) + .0055 * np.exp(-((p[:, 1] - hipY - .11) / .07) ** 2) * (abs(p[:, 0]) < .2 * S) + .0055 * np.exp(-((p[:, 1] - wristY - .08) / .05) ** 2) * (abs(p[:, 0]) > .17 * S) + .0020) * ridges(p * [1, 2.1, 1], 23, 7)
        m = m.split(); y = m.P[:, 1]; arm = armw(m); cuff = np.where(arm > .5, y - wristY, y - hipY); off = .014 + .005 * step(.2, .6, arm) + .004 * np.exp(-((cuff - .10) / .06) ** 2) - .006 * (1 - step(.035, .055, cuff)) * step(.4, .6, arm)
        out['jacket'] = cloth(m, off, jf, 2, 3)
        t = tee.clip(tee.P[:, 2] - J['chest'][2]); t = t.clip(.13 - abs(t.P[:, 0])); t = t.clip(t.P[:, 1] - y0 + .06); t = t.clip(neckY + .005 - .9 * np.clip(.055 - abs(t.P[:, 0]), 0, 1) - t.P[:, 1]).split()
        out['top'] = cloth(t, np.full(len(t.P), .0045), lambda p: .001 * ridges(p, 26, 5), 3, 1)
    else:
        m = suit.pick(np.arange(len(suit.F))); m = m.clip(.42 - armw(m)); m = m.clip(m.P[:, 1] - hipY - .072)
        neckline = neckY - .060 * S - np.where(m.P[:, 2] > J['chest'][2], .060 * S * np.clip(1 - abs(m.P[:, 0]) / (.105 * S), 0, 1) ** .7, 0) + .02 * step(.07, .12, abs(m.P[:, 0])); m = m.clip(neckline - m.P[:, 1]).split()
        bod = cloth(m, np.full(len(m.P), .0055), lambda p: .0028 * np.exp(-((p[:, 1] - hipY - .13) / .07) ** 2) * ridges(p * [1, 2.4, 1], 22, 9), 1, 2)
        sk = group(P, 'helper-skirt').smooth(2).split(); sk = sk.clip(sk.P[:, 1] - kneeY - .06); sk = sk.clip(hipY + .085 - sk.P[:, 1]).split(); y = sk.P[:, 1]; a = np.arctan2(sk.P[:, 2], sk.P[:, 0]); k = 1 - step(kneeY, hipY + .02, y)
        ctr = np.array([0, 0, sk.P[:, 2].mean()]); r = unit((sk.P - ctr) * [1, 0, 1]); sk.P += r * (.0075 + k * (.012 * np.sin(a * 9 + .6 * np.sin(a * 2)) + .010))[:, None]; sk.smooth(1)
        # Skirt weights: each side follows its own leg, blended across the middle, so it swings instead of splitting.
        w = np.zeros_like(sk.W); d = 1 - step(hipY - .22, hipY + .03, y); side = step(-.10, .10, sk.P[:, 0]); w[:, ri['hips']] = 1 - .88 * d; w[:, ri['upperLegL']] = .88 * d * side; w[:, ri['upperLegR']] = .88 * d * (1 - side); sk.W = w
        out['jacket'] = join([bod, sk])
    # ---- skin: only what the clothes leave visible, kept a little way under each hem
    m = group(P, 'body'); y = m.P[:, 1]; arm = armw(m); hand = m.W[:, [ri['handL'], ri['handR']]].sum(1); leg = legw(m)
    if c['wear'] == 'jacket': f = np.where(arm > .5, wristY + .035 - y, y - (neckY - .16 * S))
    else: f = np.where(leg > .5, np.minimum(hipY - .31 - y, y - .085), np.where(arm > .2, 1, y - (neckY - .17 * S)))
    keep = f[m.F].max(1) > 0; m = m.pick(keep); src = m.X[:, 0].astype(int); out['skin'] = m; morph = np.stack([blink[src], smile[src]])
    # ---- eyes: true spheres with a painted iris, plus lashes
    eyes = []
    for s, gname in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
        e = group(P, gname); ctr = (e.P.min(0) + e.P.max(0)) / 2; r = (e.P.max(0) - e.P.min(0)).max() / 2; nu, nv = 18, 12; Q, U, F = [], [], []
        for v in range(nv + 1):
            th = np.pi * v / nv * .62
            for u in range(nu + 1): ph = 2 * np.pi * u / nu; Q.append([np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph), np.cos(th)]); U.append([.5 + .5 * th / (np.pi * .62) * np.cos(ph), .5 + .5 * th / (np.pi * .62) * np.sin(ph)])
        for v in range(nv):
            for u in range(nu): a = v * (nu + 1) + u; F += [[a, a + nu + 1, a + 1], [a + 1, a + nu + 1, a + nu + 2]]
        w = np.zeros((len(Q), len(RIG))); w[:, ri['head']] = 1; eyes.append(Mesh(np.array(Q) * r * .985 + ctr, np.array(U), w, F, np.full((len(Q), 1), 0.))); J['eye' + s] = ctr
    out['eyes'] = join(eyes)
    # ---- shoes
    Ln = (.285 if not female else .255) * S * (1 if c['wear'] == 'jacket' else .96); Wd = (.050 if not female else .043) * S
    out['shoes'] = join([shoe(k, J['foot' + s], Ln, Wd, *((.0, .026, .098 * S) if c['wear'] == 'jacket' else (.040, .012, .128))) for s, k in (('L', 1), ('R', -1))])
    # ---- hair: a scalp cap; build_humans.py turns it into layered strands
    b = group(P, 'body'); hd = J['head']; eyeY = J['eyeL'][1]; earZ = hd[2]; p = b.P; top = p[p[:, 1] > eyeY][:, 1].max(); h = top - eyeY
    n = b.normals(); fz = (p[:, 2] - earZ); line = eyeY + h * np.interp(fz / (.1 * S), [-1.2, -.6, -.1, .25, .55, .95, 1.4], [-.62, -.55, -.05, .10, .42, .60, .64])
    if female: line = eyeY + h * np.interp(fz / (.1 * S), [-1.2, -.6, -.1, .25, .55, .95, 1.4], [-.80, -.66, -.02, .22, .48, .58, .62])
    hw = b.W[:, ri['head']] + b.W[:, ri['neck']]; fld = np.where(hw > .6, (p[:, 1] - line) / h, -1); ears = (abs(p[:, 0]) > .066 * S) & (p[:, 1] < eyeY + .32 * h) & (abs(fz) < .035 * S); fld = np.where(ears, -1, fld)
    cap = b.clip(fld); cap.X = np.interp(cap.P[:, 1], [eyeY, eyeY + h * .55, top], [0, .7, 1])[:, None]; cap = cap.split().smooth(1)
    _, inv = np.unique(np.round(cap.P, 5), axis=0, return_inverse=True); inv = inv.ravel(); E = np.vstack([cap.F[:, [0, 1]], cap.F[:, [1, 2]], cap.F[:, [2, 0]]]); key = np.sort(inv[E], 1); _, idx, cnt = np.unique(key, axis=0, return_index=True, return_counts=True); edge = cap.P[np.unique(E[idx[cnt == 1]])]
    from scipy.spatial import cKDTree
    d = cKDTree(edge).query(cap.P)[0]; cap.X = np.c_[cap.X, np.clip(d / ((.050 if c['hair'] == 'afro' else .022) * S), 0, 1)]
    if c['hair'] == 'bun':
        low, puff = cid == 'elena', 1.85 if cid == 'simone' else 1; n = 14; th, ph = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, 2 * n + 1), indexing='ij'); q = np.stack([np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)], -1).reshape(-1, 3)
        back = p[(p[:, 1] > eyeY - .2 * h) & (hw > .6)][:, 2].min(); ctr = np.array([0, eyeY - .10 * h, back - .012]) if low else np.array([0, eyeY + .72 * h, back + .004]); q = q * (1 + .05 * np.sin(q @ [9., 14, 7]))[:, None]
        f = [[a, a + 1, a + 2 * n + 1] for i in range(n - 1) for a in range(i * (2 * n + 1), i * (2 * n + 1) + 2 * n)]; f += [[a + 1, a + 2 * n + 2, a + 2 * n + 1] for a, _, _ in f]
        w = np.zeros((len(q), len(RIG))); w[:, ri['head']] = 1; bun = Mesh(q * np.array([.042, .038, .034]) * S * puff + ctr + [0, .016 * (puff > 1), 0], np.c_[ph.ravel(), th.ravel()] * .04 * puff, w, f, np.ones((len(q), 2))); out['bun'] = bun
    out['hair'] = cap
    data = {'joints': json.dumps({n: [round(float(x), 5) for x in v] for n, v in J.items()}), 'rig': RIG, 'morph': morph, 'meta': json.dumps({k: c[k] for k in ('sex', 'H', 'wear', 'hair')}), 'src': src}
    for n, m in out.items():
        for a, v in (('P', m.P), ('UV', m.UV), ('W', m.W), ('F', m.F), ('X', m.X), ('N', m.normals())): data[f'{n}_{a}'] = v
    np.savez(f'{A.out}/{cid}.npz', **data); print(cid, {n: len(m.F) for n, m in out.items()}, 'hip %.3f shoulder %.3f' % (hipY, J['upperArmL'][1]))

if __name__ == '__main__':
    for cid, c in CAST.items():
        if not A.only or cid in A.only.split(','): build(cid, c)
