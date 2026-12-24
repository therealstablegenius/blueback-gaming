"""The voice worker: records every line in the plan that is new or was changed. GitHub runs it in shares ("Voice worker").
  node deploy/narrate-lines.mjs > plan.json
  python3 deploy/voice-worker.py plan.json <model folder> <out folder> [share/shares]   records one share into <out>/<folder>/<name>.mp3
  python3 deploy/voice-worker.py plan.json --gather <out folder>                        puts the shares in place, drops lines nobody says, writes said.json
What was recorded, and how, is in deploy/voice-state.json; a line is recorded again when its words, voice, pace or fire change."""
import hashlib, importlib.util, json, os, shutil, sys, time
here = os.path.dirname(os.path.abspath(__file__)); floor = os.path.join(here, '../axiom0-casino/floor'); state_file = os.path.join(here, 'voice-state.json')
plan = json.load(open(sys.argv[1])); state = json.load(open(state_file)) if os.path.exists(state_file) else {}
key = lambda l: l['folder'] + '/' + l['name']
sig = lambda l: hashlib.sha1(json.dumps({k: v for k, v in l.items() if k not in ('folder', 'name')}, sort_keys=True).encode()).hexdigest()[:10]
if sys.argv[2] == '--gather':
    got = sys.argv[3]; new = 0; folders = {l['folder'] for l in plan}; want = {key(l) for l in plan}
    for l in plan:
        src = os.path.join(got, l['folder'], l['name'] + '.mp3')
        if os.path.exists(src) and os.path.getsize(src) > 1500: os.makedirs(os.path.join(floor, l['folder']), exist_ok=True); shutil.copyfile(src, os.path.join(floor, l['folder'], l['name'] + '.mp3')); state[key(l)] = sig(l); new += 1
    for f in folders:
        d = os.path.join(floor, f)
        if os.path.isdir(d):
            for n in os.listdir(d):
                if n.endswith('.mp3') and f + '/' + n[:-4] not in want: os.remove(os.path.join(d, n))
    state = {k: v for k, v in sorted(state.items()) if k in want}; json.dump(state, open(state_file, 'w'), indent=0)
    said = sorted(n[:-4] for n in os.listdir(os.path.join(floor, 'said-voice')) if n.endswith('.mp3')) if os.path.isdir(os.path.join(floor, 'said-voice')) else []
    json.dump({'said': ' '.join(said)}, open(os.path.join(floor, 'said.json'), 'w')); left = [l for l in plan if state.get(key(l)) != sig(l)]; print(new, 'recorded,', len(said), 'for the narrator,', len(left), 'still to do'); sys.exit(0)
if sys.argv[2] == '--seed':  # these folders were just recorded this way by hand
    for l in plan:
        if l['folder'] in sys.argv[3:] and os.path.exists(os.path.join(floor, l['folder'], l['name'] + '.mp3')): state[key(l)] = sig(l)
    json.dump(dict(sorted(state.items())), open(state_file, 'w'), indent=0); sys.exit(0)
models, out = sys.argv[2], sys.argv[3]; share, shares = map(int, (sys.argv[4] if len(sys.argv) > 4 else '0/1').split('/'))
todo = [l for l in plan if state.get(key(l)) != sig(l) or not os.path.exists(os.path.join(floor, l['folder'], l['name'] + '.mp3'))]; mine = todo[share::shares]; print(len(todo), 'to record,', len(mine), 'here', flush=True)
if mine:
    spec = importlib.util.spec_from_file_location('tv', os.path.join(here, 'tour-voice.py')); tv = importlib.util.module_from_spec(spec); spec.loader.exec_module(tv); k = tv.Kokoro(models + '/kokoro-v1.0.onnx', models + '/voices-v1.0.bin'); t0 = time.time(); bad = 0
    for n, l in enumerate(mine):
        if time.time() - t0 > float(os.environ.get('SECONDS_MAX', 1e9)): print('out of time at', n); break
        os.makedirs(os.path.join(out, l['folder']), exist_ok=True)
        try: tv.record(k, l, os.path.join(out, l['folder'], l['name'] + '.mp3'), n)
        except Exception as e: bad += 1; print('could not record', l['text'][:80], repr(e)[:160], flush=True)
        if n % 25 == 0: print(n, round(time.time() - t0), 's', flush=True)
    if bad > len(mine) * .02 + 2: sys.exit('too many lines failed')
