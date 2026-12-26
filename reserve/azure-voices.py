"""Works out which reserve recordings Azure doesn't have yet, and gets them ready to upload. Run by .github/workflows/reserve-voices.yml.
  python3 reserve/azure-voices.py plan.json have.txt <Kokoro models> <out>    fills <out>/<game>/<file>.mp3
  python3 reserve/azure-voices.py plan.json have.txt --check                  fails if Azure is still missing one
plan.json is from reserve/lines.mjs. have.txt is what Azure has, one <game>/<file>.mp3 on a line. A recording that's in the repository is copied;
one that isn't is recorded, the same way reserve/voice.py does it. Nothing here writes to the repository or deletes anything from Azure."""
import glob, json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
def wanted(plan):
    """{ 'game/file.mp3': how to record it, or None when only the repository has it }: every line planned, and every line kept in voice/lines.json."""
    out = {f'{g}/{f}.mp3': None for i in sorted(glob.glob(os.path.join(HERE, '*/voice/lines.json'))) for g in [i.split(os.sep)[-3]] for l in json.load(open(i)).values() for f in l}
    out.update({f'{g}/{f}.mp3': line for g, eps in plan.items() for lines in eps.values() for f, line in lines.items()})
    return out
def main(plan, have, *rest):
    want = wanted(json.load(open(plan))); got = set(open(have).read().split()); need = sorted(set(want) - got)
    print(f'{len(want)} recordings wanted, {len(want) - len(need)} already in Azure, {len(need)} to go', flush=True)
    if rest == ('--check',):
        if need: print('Missing:', *need[:20], sep='\n  '); sys.exit(1)
        return
    models, out = rest; copied = made = 0; lost = []; k = V = None
    for f in need:
        dest = os.path.join(out, f); os.makedirs(os.path.dirname(dest), exist_ok=True); game, name = f.split('/'); here = os.path.join(HERE, game, 'voice', name)
        if os.path.exists(here): shutil.copyfile(here, dest); copied += 1; continue
        if want[f] is None: lost.append(f); continue
        if k is None:
            import importlib.util
            spec = importlib.util.spec_from_file_location('tour_voice', os.path.join(HERE, '../deploy/tour-voice.py')); V = importlib.util.module_from_spec(spec); spec.loader.exec_module(V); k = V.Kokoro(models + '/kokoro-v1.0.onnx', models + '/voices-v1.0.bin')
        V.record(k, {'kbps': 48, 'hz': 24000, **want[f]}, dest, made); made += 1
    print(f'{copied} copied from the repository, {made} recorded', flush=True)
    if lost: print('Kept in voice/lines.json, but with no words and no file:', *lost[:20], sep='\n  '); sys.exit(1)
if __name__ == '__main__': main(*sys.argv[1:])
