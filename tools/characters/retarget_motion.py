"""Turns three captured takes from the CMU Graphics Lab Motion Capture Database into the small looping clips that
kc3d/human-motion.js plays on the Blueback human rig (docs/character-pipeline.md, docs/graphics-asset-licenses.md).

  walk 07_12 "brisk walk" · run 16_45 "run" · idle 113_21 "standing still"
  BVH conversion by Bruce Hahne (cgspeed), read from https://github.com/una-dinosauria/cmu-mocap

    python3 tools/characters/retarget_motion.py --bvh /tmp/cmu --body axiom0-casino/floor/kc3d/human_marcus.glb.gz \
        --out axiom0-casino/floor/kc3d/human_motion.json        (--fetch downloads the three takes first)

What is captured: joint rotations, hip travel and foot paths. What is edited here: one stride is cut out and its ends
are joined, travel is straightened to +Z, sizes are scaled to the rig's legs, and each planted foot is held exactly
still (the capture lets it drift a little) and given a few centimetres of clearance when it swings. Idle feet are not from the capture; the player places them.
"""
import argparse, gzip, json, os, struct, urllib.request
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp

RAW = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/'
TAKES = {'walk': ('007', '07_12'), 'run': ('016', '16_45'), 'idle': ('113', '113_21')}
UNIT = (1 / .45) * 2.54 / 100  # CMU length unit to metres, from the database FAQ
# rig joint: (its parent in this list, captured joint, rest direction on the rig, captured child that gives its direction)
DOWN = np.array([0, -1., 0])
JOINTS = {'hips': (None, 'Hips', None, None), 'spine': ('hips', 'Spine', None, None), 'chest': ('spine', 'Spine1', None, None), 'neck': ('chest', 'Neck1', None, None), 'head': ('neck', 'Head', None, None),
          'armR': ('chest', 'RightArm', DOWN, 'RightForeArm'), 'elbowR': ('armR', 'RightForeArm', DOWN, 'RightHand'), 'armL': ('chest', 'LeftArm', DOWN, 'LeftForeArm'), 'elbowL': ('armL', 'LeftForeArm', DOWN, 'LeftHand'),
          'thighR': ('hips', 'RightUpLeg', DOWN, 'RightLeg'), 'thighL': ('hips', 'LeftUpLeg', DOWN, 'LeftLeg')}
HEEL, BALL = -0.08, 0.185  # sole pivots along the shoe, metres from the ankle (the shoe has no toe joint)


def load(path):
    lines = open(path).read().split('\n'); names, par, off, ch, stack = [], [], [], [], []; i = 0
    while True:
        t = lines[i].split(); i += 1
        if not t: continue
        if t[0] == 'MOTION': break
        if t[0] in ('ROOT', 'JOINT', 'End'):
            names.append(t[1] if t[0] != 'End' else names[-1] + '_end'); par.append(stack[-1] if stack else -1); off.append(None); ch.append([]); cur = len(names) - 1
        elif t[0] == '{': stack.append(cur)
        elif t[0] == '}': stack.pop()
        elif t[0] == 'OFFSET': off[stack[-1]] = [float(x) for x in t[1:4]]
        elif t[0] == 'CHANNELS': ch[stack[-1]] = t[2:]
    dt = float(lines[i + 1].split()[2]); D = np.array([[float(x) for x in l.split()] for l in lines[i + 2:] if l.strip()])
    off = np.array(off) * UNIT; G, P, c = [], [], 0
    for j in range(len(names)):
        d = D[:, c:c + len(ch[j])]; c += len(ch[j]); pos = np.tile(off[j], (len(D), 1)); rot = R.identity(len(D))
        if len(ch[j]) == 6: pos = d[:, :3] * UNIT
        if ch[j]: rot = R.from_euler(''.join(x[0] for x in ch[j][-3:]), d[:, -3:], degrees=True)
        if par[j] < 0: G.append(rot); P.append(pos)
        else: G.append(G[par[j]] * rot); P.append(P[par[j]] + G[par[j]].apply(pos))
    # frame 0 is the T-pose the BVH conversion added, facing +Z: every rotation is measured from it
    tpose = {n: g[0] for n, g in zip(names, G)}
    return dt, {n: g[1:] * tpose[n].inv() for n, g in zip(names, G)}, {n: p[1:] for n, p in zip(names, P)}, {n: p[0] for n, p in zip(names, P)}


def rest(path):
    b = gzip.open(path).read(); j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]]); N = j['nodes']; up = {c: i for i, n in enumerate(N) for c in n.get('children', [])}; out = {}
    for i in j['skins'][0]['joints']:
        p, k = np.zeros(3), i
        while k is not None: p, k = p + np.array(N[k].get('translation', [0, 0, 0])), up.get(k)
        out[N[i]['name']] = p
    return out


def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v)
    return R.identity() if s < 1e-9 else R.from_rotvec(v / s * np.arctan2(s, a @ b))


def pose(G, tp, heading):
    """World rotations for each rig joint, turned so travel is +Z."""
    out = {}
    for n, (_, src, d, child) in JOINTS.items():
        fix = R.identity() if d is None else between(d, tp[child] - tp[src])
        out[n] = heading * G[src] * fix
    return out


def sample(rot, at):
    return Slerp(np.arange(len(rot)), rot)(np.clip(at, 0, len(rot) - 1))


def loop_rot(rot, i0, T, N):
    """N samples of one cycle. The end-to-start difference is spread along the whole cycle, so the loop has no jump."""
    ph = np.arange(N) / N; q = sample(rot, i0 + ph * T); gap = (sample(rot, [i0]) * sample(rot, [i0 + T]).inv())[0].as_rotvec()
    return R.from_rotvec(np.outer(ph - .5, gap)) * q


def loop_pos(p, i0, T, N):
    ph = np.arange(N) / N; at = lambda x: np.stack([np.interp(x, np.arange(len(p)), p[:, k]) for k in range(p.shape[1])], 1)
    return at(i0 + ph * T) - np.outer(ph - .5, (at(np.array([i0 + T])) - at(np.array([i0])))[0])


def locals_(W):
    return {n: (W[n] if p is None else W[p].inv() * W[n]) for n, (p, *_ ) in JOINTS.items()}


def pack(L):
    out = {}
    for n, q in L.items():
        a = q.as_quat(); a *= np.sign(a[:, 3:4] + 1e-12)
        for i in range(1, len(a)):
            if a[i] @ a[i - 1] < 0: a[i] *= -1
        out[n] = [int(v) for v in np.round(a * 10000).ravel()]
    return out


def pitch_of(rot): f = rot.apply([0, 0, 1.]); return np.arctan2(-f[..., 1], np.hypot(f[..., 0], f[..., 2]))  # + is toes down
def yaw_of(rot): f = rot.apply([0, 0, 1.]); return np.arctan2(f[..., 0], f[..., 2])



def foot_angles(rot, flat):
    """Pitch and yaw of a foot about its own sideways axis. In a run the heel swings up until the foot is past vertical, where
    pitch_of folds back and yaw_of jumps half a turn; that put the ankle out of the leg's reach. These two stay smooth."""
    side = rot.apply([1., 0, 0]); yaw = np.arctan2(-side[:, 2], side[:, 0]); f = (R.from_euler('y', -yaw[:, None]) * rot).apply([0, 0, 1.])
    return np.unwrap(np.arctan2(-f[:, 1], f[:, 2])) - flat, yaw


def flat_pitch(toe_h, foot): return float(np.median(pitch_of(foot)[toe_h < np.percentile(toe_h, 20)]))  # the foot's own angle when its toe rests on the ground


def gait(path, body, N, contact_h, contact_v, angles=lambda rot, flat: (pitch_of(rot) - flat, yaw_of(rot))):
    dt, G, P, tp = load(path); leg = np.linalg.norm(tp['LeftLeg'] - tp['LeftUpLeg']) + np.linalg.norm(tp['LeftFoot'] - tp['LeftLeg'])
    mine = body['upperLegL'][1] - body['footL'][1]; k = mine / leg; hip = P['Hips']; n = len(hip)
    X = np.concatenate([P[j] - hip for j in ('LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'LeftHand', 'RightHand')], 1)
    _, T, i0 = min((np.linalg.norm(X[i + T] - X[i]), T, i) for T in range(int(.55 / dt), min(n - 1, int(1.2 / dt))) for i in range(n - T))
    v = hip[i0 + T] - hip[i0]; heading = R.from_euler('y', -np.arctan2(v[0], v[2])); stride = np.hypot(v[0], v[2]) * k; speed = stride / (T * dt)
    turn = lambda p: heading.apply(p) * k
    W = {j: loop_rot(q, i0, T, N) for j, q in pose(G, tp, heading).items()}
    ph = np.arange(N) / N; origin = turn(hip)[i0]; thigh = (P['LeftUpLeg'] + P['RightUpLeg']) / 2; H = loop_pos(turn(hip) - origin, i0, T, N); H[:, 0] -= H[:, 0].mean(); H[:, 2] -= H[:, 2].mean()
    floor = min(np.percentile(turn(P[f'{s}ToeBase'])[:, 1], 3) for s in ('Left', 'Right')); feet = {}
    for s, S in (('R', 'Right'), ('L', 'Left')):
        F = loop_rot(heading * G[S + 'Foot'], i0, T, N); raw_a, raw_t = turn(P[S + 'Foot']), turn(P[S + 'ToeBase'])
        A = loop_pos(raw_a - turn(hip), i0, T, N) + H; toe = loop_pos(raw_t - turn(hip), i0, T, N) + H  # looped, moving with the body
        # the sole as a stiff plate under the ankle: its lowest end is the point that can touch the ground
        flat = flat_pitch(raw_t[:, 1] - floor, heading * G[S + 'Foot']); pit = angles(F, flat)[0]; piv = np.where(pit > 0, BALL, HEEL)
        low = A[:, 1] - piv * np.sin(pit) - .0969 * np.cos(pit); low -= np.percentile(low, 8); fwd = A[:, 2] + piv * np.cos(pit) - .0969 * np.sin(pit)
        # speed of each end over the ground; a planted end hardly moves
        d = lambda v: (np.roll(v, -1) - np.roll(v, 1)) * N / (2 * T * dt); ends = [np.abs(d(A[:, 2] + q * np.cos(pit) - .0969 * np.sin(pit)) + speed) for q in (HEEL, BALL)]; ground_v = np.where(pit > 0, ends[1], ends[0])
        down = (low < contact_h) & (np.minimum(ground_v, np.minimum(*ends)) < contact_v * speed)
        # longest unbroken contact, then heel strike a little earlier (heel is down before the toe marker settles)
        runs = []; start = None
        for i in range(2 * N):
            if down[i % N] and start is None: start = i
            if (not down[i % N]) and start is not None: runs.append((i - start, start)); start = None
        m, a = max(runs); feet[s] = dict(F=F, A=A, a=a, m=m, flat=flat)
    # phase 0 = left heel strike
    p0 = feet['L']['a'] % N; roll = lambda x: np.roll(x, -p0, 0); W = {j: R.from_quat(roll(q.as_quat())) for j, q in W.items()}; H = roll(H); # height is that of the thigh joints over a flat foot's ankle, so the legs bend as much as the captured legs did
    ankle = min(np.percentile(turn(P[f'{s}Foot'])[:, 1], 8) for s in ('Left', 'Right')); H[:, 1] = roll(loop_pos(turn(thigh), i0, T, N)[:, 1]) - ankle + body['footL'][1] - body['upperLegL'][1]
    out = dict(stride=round(float(stride), 4), speed=round(float(speed), 4), seconds=round(T * dt, 4), hip=[], feet={}, frames=N, take_frames=[int(i0), int(i0 + T)])
    for s, f in feet.items():
        F = R.from_quat(roll(f['F'].as_quat())); A = roll(f['A']); a = (f['a'] - p0) % N; m = f['m']; idx = (a + np.arange(m)) % N
        pit, yaw = angles(F, f['flat']); yaw_plant = np.median(yaw[idx])
        # the point of the sole that is on the ground, then where the ankle would be if the foot were flat there
        piv = np.where(pit > 0, BALL, HEEL); sole = -.0969
        cz = piv * np.cos(pit) + sole * np.sin(pit); low = -piv * np.sin(pit) + sole * np.cos(pit)  # pivot relative to the ankle: forward, up
        pz = A[:, 2] + cz - piv; px = A[:, 0]; u = ((np.arange(N) - a) % N) / N; dur = (m - 1) / N
        # planted: slides back exactly one stride per cycle. Swing: the leftover differences are eased out between plants
        zn = pz / stride; line = np.mean(zn[idx] + u[idx]); res = lambda i: (line - u[i]) - zn[i]; xm = np.mean(px[idx]); r0, r1 = res(idx[-1]), res(idx[0]); x0, x1 = xm - px[idx[-1]], xm - px[idx[0]]
        z, x, y = zn.copy(), px.copy(), A[:, 1] + low; y = np.maximum(0, y - np.median(y[idx])); yw = yaw.copy(); lift = np.zeros(N)
        for i in range(N):
            if u[i] <= dur + 1e-9: z[i], x[i], yw[i] = line - u[i], xm, yaw_plant; continue
            w = (u[i] - dur) / (1 - dur); e = w * w * (3 - 2 * w); z[i] += r0 * (1 - e) + r1 * e * 1; x[i] += x0 * (1 - e) + x1 * e; lift[i] = max(y[i] * min(1, 6 * w, 6 * (1 - w)), .042 * min(1, 7 * w, 4.5 * (1 - w)))  # the stiff sole would skim the ground without a few centimetres of clearance
            yw[i] = yaw_plant + (yw[i] - yaw_plant) * np.sin(np.pi * w)
        out['feet'][s] = dict(plant=[round(a / N, 4), round(dur, 4)], z=[round(float(v), 4) for v in z], x=[round(float(v), 4) for v in x], y=[round(float(v), 4) for v in lift], pitch=[round(float(v), 4) for v in pit], yaw=[round(float(v), 4) for v in yw])
        print(f'  {s}: plant from {a / N:.3f} for {dur:.3f}  lift {lift.max():.3f} m  pitch {pit.min():.2f}..{pit.max():.2f}  captured drift while planted {np.ptp((zn[idx] + u[idx]) * stride) * 100:.1f} cm')
    out['hip'] = [round(float(v), 4) for v in H.ravel()]
    print(os.path.basename(path), 'cycle', T, 'from', i0, f'speed {speed:.2f} stride {stride:.2f} hip offset {H[:, 1].min():.3f}..{H[:, 1].max():.3f} leg scale {k:.3f}', {j: round(float(np.mean(pitch_of(W[j]))), 2) for j in ('hips', 'spine', 'chest', 'neck', 'head')})
    return out, W


def idle(path, body, seconds, fps):
    dt, G, P, tp = load(path); k = (body['upperLegL'][1] - body['footL'][1]) / (np.linalg.norm(tp['LeftLeg'] - tp['LeftUpLeg']) + np.linalg.norm(tp['LeftFoot'] - tp['LeftLeg']))
    T, fade = int(seconds / dt), int(1 / dt); n = len(P['Hips']); feet = np.concatenate([P['LeftToeBase'], P['RightToeBase'], P['LeftFoot'], P['RightFoot']], 1); hands = np.concatenate([P[f'{s}Hand'] - P['Hips'] for s in ('Left', 'Right')], 1)
    cost = lambda i: np.ptp(feet[i:i + T + fade], 0).max() * 3 + np.ptp(hands[i:i + T + fade], 0).max() + np.linalg.norm(hands[i + T] - hands[i]) + 2 * np.ptp(P['Hips'][i:i + T + fade], 0).max()
    i0 = min(range(0, n - T - fade, 12), key=cost); f = G['Hips'][i0:i0 + T].mean(); heading = R.from_euler('y', -yaw_of(f)); W = pose(G, tp, heading); mid, thigh = (P['LeftFoot'] + P['RightFoot']) / 2, (P['LeftUpLeg'] + P['RightUpLeg']) / 2
    H = heading.apply(P['Hips'] - mid) * k; H[:, 1] = (thigh - mid)[:, 1] * k + body['footL'][1] - body['upperLegL'][1]; at = np.arange(0, T, 1 / (fps * dt)); w = np.clip(at / fade, 0, 1); w = w * w * (3 - 2 * w); out = {}
    for j, q in W.items():  # first second fades in from the second that follows the loop
        a, b = sample(q, i0 + at), sample(q, np.minimum(i0 + at + T, n - 1)); out[j] = b * R.from_rotvec((b.inv() * a).as_rotvec() * w[:, None])
    pick = lambda x: np.stack([np.interp(x, np.arange(n), H[:, c]) for c in range(3)], 1); h = pick(i0 + at) * w[:, None] + pick(i0 + at + T) * (1 - w[:, None]); h -= h.mean(0); h[:, 1] -= .01  # the actor's leg lengths leave this rig crouching, so stand 1 cm below full height
    print(os.path.basename(path), f'idle from {i0 * dt:.1f} s, foot drift {np.ptp(feet[i0:i0 + T + fade], 0).max() * 100:.1f} cm, sway {np.ptp(h, 0).round(3)}', {j: round(float(np.mean(pitch_of(out[j]))), 2) for j in ('hips', 'spine', 'chest', 'neck', 'head')})
    return dict(seconds=round(T * dt, 3), frames=len(at), hip=[round(float(v), 4) for v in h.ravel()], take_frames=[int(i0), int(i0 + T + fade)]), out


def level(W, target):
    """The T-pose's head and spine are not quite this rig's neutral, so set each one's average pitch (radians) and keep the captured movement around it."""
    for j, want in target.items(): W[j] = R.from_euler('x', want - float(np.mean(pitch_of(W[j])))) * W[j]
    return W


def calm(W, joints, keep):
    """The actor looks around widely while standing. Face forward on average and keep only part of each turn (call before level)."""
    for j in joints: m = W[j].mean().inv(); W[j] = R.from_rotvec((W[j] * m).as_rotvec() * keep)
    return W


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--bvh', required=True); ap.add_argument('--body', required=True); ap.add_argument('--out', required=True); ap.add_argument('--fetch', action='store_true'); o = ap.parse_args(); files = {}
    for n, (folder, take) in TAKES.items():
        files[n] = os.path.join(o.bvh, take + '.bvh')
        if o.fetch: os.makedirs(o.bvh, exist_ok=True); urllib.request.urlretrieve(RAW + folder + '/' + take + '.bvh', files[n])
    B = rest(o.body); clips = {}
    for n, args in (('walk', (48, .04, .35)), ('run', (48, .05, .35, foot_angles))):
        clip, W = gait(files[n], B, *args); W = level(W, {'walk': {'hips': .04, 'spine': .05, 'chest': .06, 'neck': .06, 'head': .02}, 'run': {'hips': .10, 'spine': .16, 'chest': .19, 'neck': .10, 'head': .03}}[n]); clips[n] = {**clip, 'q': pack(locals_(W)), 'take': TAKES[n][1]}
    clip, W = idle(files['idle'], B, 9, 10); W = level(calm(W, ('neck', 'head'), .33), {'hips': 0, 'spine': .01, 'chest': .02, 'neck': .05, 'head': .02}); clips['idle'] = {**clip, 'q': pack(locals_(W)), 'take': TAKES['idle'][1]}
    json.dump({'about': 'Motion data from mocap.cs.cmu.edu (CMU Graphics Lab Motion Capture Database, NSF EIA-0196217), BVH conversion by Bruce Hahne; retargeted by tools/characters/retarget_motion.py. May be used in products and redistributed; may not be resold as data.', 'joints': list(JOINTS), 'sole': [round(float(B['footL'][1]), 4), HEEL, BALL], 'clips': clips}, open(o.out, 'w'), separators=(',', ':'))
    print(o.out, os.path.getsize(o.out), 'bytes')
