"""Records Ezmerelda's tour lines with the voice she already has (Kokoro 82M v1.0, af_heart). Only recordings ship.
pip install kokoro-onnx soundfile; get kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx releases on GitHub, then:
  node deploy/tour-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <model folder>
Makes 48 kHz mono MP3s at 96 kbps, -19 LUFS, peaks held near -2 dB. Skips lines already recorded, removes ones no longer said."""
import json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
lines, models = json.load(open(sys.argv[1])), sys.argv[2]
folder, voice = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ('tour-voice', 'af_heart')  # the Queen: queen-voice af_bella
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../axiom0-casino/floor', folder); os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f.endswith('.mp3') and f[:-4] not in lines: os.remove(os.path.join(out, f))
k = Kokoro(models + '/kokoro-v1.0.onnx', models + '/voices-v1.0.bin')
SPOKEN = [(r'\bSt\. (?=[A-Z])', 'Saint '), (r'\bNo\. (?=\d)', 'number '), (r'&', 'and'), ('Paseo', 'Pasayo'), ('YMCA', 'Y M C A'), ('J\\. C\\. ', 'J C '), (r'\bHERE\b', 'here')]
for n, (name, line) in enumerate(lines.items()):
    line = line if isinstance(line, dict) else {'text': line}; text = line['text']  # a game with a cast gives each line its own voice
    dest = os.path.join(out, name + '.mp3')
    if os.path.exists(dest): continue
    for a, b in SPOKEN: text = re.sub(a, b, text)
    a, sr = k.create(text.replace('\u2019', "'"), voice=line.get('voice', voice), speed=line.get('speed', 0.96), lang='en-us')
    if line.get('radio'):  # heard over a scanner: narrow, a little rough
        F = np.fft.rfft(a); hz = np.fft.rfftfreq(len(a), 1 / sr); F *= 1 / (1 + (420 / np.maximum(hz, 1)) ** 6) / (1 + (hz / 2900) ** 8); a = np.fft.irfft(F, len(a)); a = np.tanh(a / (np.abs(a).max() + 1e-9) * 2.6).astype(np.float32) * .6; a += (np.random.default_rng(n).normal(0, .006, len(a))).astype(np.float32)
    a = np.concatenate([np.zeros(int(sr * .08), a.dtype), a, np.zeros(int(sr * .25), a.dtype)])
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, a, sr, subtype='FLOAT')
        lv = re.search(r'\{[^{}]+\}\s*$', subprocess.run(['ffmpeg', '-hide_banner', '-i', w.name, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr); m = json.loads(lv.group(0))
        gain = -19 - float(m['input_i'])  # same loudness for every line; the limiter only touches the few peaks above -2 dB
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w.name, '-af', f'aresample=48000:resampler=swr:filter_size=64:cutoff=0.97,volume={gain}dB,alimiter=limit=0.794:attack=3:release=60:level=disabled', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', f"{line.get('kbps', 96)}k", dest], check=True)
    if n % 20 == 0: print(n, name, flush=True)
