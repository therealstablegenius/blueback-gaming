"""Records the reserve's lines with the live game's own recorder (deploy/tour-voice.py), into reserve/<game>/voice/, where nothing on the site reads them.
  node reserve/lines.mjs > plan.json && python3 reserve/voice.py plan.json <folder with kokoro-v1.0.onnx and voices-v1.0.bin>
24 kHz is what the voice makes; 48 kbps mono keeps a night near a megabyte. Skips lines already recorded. voice/lines.json says which file belongs to which episode (a werewolf night is ldn-2)."""
import importlib.util, json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('tour_voice', os.path.join(here, '../deploy/tour-voice.py')); V = importlib.util.module_from_spec(spec); spec.loader.exec_module(V)
plan, models = json.load(open(sys.argv[1])), sys.argv[2]; k = V.Kokoro(models + '/kokoro-v1.0.onnx', models + '/voices-v1.0.bin'); n = 0
for game, episodes in plan.items():
    out = os.path.join(here, game, 'voice'); os.makedirs(out, exist_ok=True); index = os.path.join(out, 'lines.json'); said = json.load(open(index)) if os.path.exists(index) else {}
    for ep, lines in episodes.items():
        for old in set(said.get(ep, [])) - set(lines):
            if os.path.exists(os.path.join(out, old + '.mp3')): os.remove(os.path.join(out, old + '.mp3'))
        for name, line in lines.items():
            dest = os.path.join(out, name + '.mp3')
            if not os.path.exists(dest): V.record(k, {'kbps': 48, 'hz': 24000, **line}, dest, n); n += 1
        said[ep] = sorted(lines)
    json.dump(dict(sorted(said.items(), key=lambda x: (x[0].split('-')[0] if '-' in x[0] else '', int(x[0].split('-')[-1])))), open(index, 'w'), indent=1); print(game, {e: len(v) for e, v in said.items()}, flush=True)
print(n, 'recorded')
