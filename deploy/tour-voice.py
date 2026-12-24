"""Records Ezmerelda's tour lines with the voice she already has (Kokoro 82M v1.0, af_heart). Only recordings ship.
pip install kokoro-onnx soundfile (and praat-parselmouth for lines with fire); get kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx releases on GitHub, then:
  node deploy/tour-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <model folder>
Makes 48 kHz mono MP3s at 96 kbps, -19 LUFS, peaks held near -2 dB. Skips lines already recorded, removes ones no longer said."""
import json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
SPOKEN = [(r'\bSt\. (?=[A-Z])', 'Saint '), (r'\bNo\. (?=\d)', 'number '), (r'&', 'and'), ('Paseo', 'Pasayo'), ('YMCA', 'Y M C A'), ('J\\. C\\. ', 'J C '), (r'\bHERE\b', 'here')]
def fire(a, sr, f):
    """Fervor: the voice climbs and falls further than it would by itself, sits a little higher, and leans on the strong words. 1 is as recorded."""
    import parselmouth; from parselmouth.praat import call
    s = parselmouth.Sound(a.astype(np.float64), sr); m = call(s, 'To Manipulation', 0.01, 65, 420); t = call(m, 'Extract pitch tier'); n = call(t, 'Get number of points')
    if n < 5: return a
    v = np.array([call(t, 'Get value at index', i + 1) for i in range(n)]); x = [call(t, 'Get time from index', i + 1) for i in range(n)]; med = np.median(v); st = np.clip(12 * np.log2(v / med) * f, -9, 11) + (f - 1) * 2.2
    call(t, 'Remove points between', 0, s.duration + 1)
    for at, up in zip(x, st): call(t, 'Add point', float(at), float(med * 2 ** (up / 12)))
    call([m, t], 'Replace pitch tier'); o = call(m, 'Get resynthesis (overlap-add)').values[0]; w = int(sr * .05); e = np.sqrt(np.convolve(o ** 2, np.ones(w) / w, 'same')) + 1e-4
    return (o * np.clip((e / np.percentile(e, 80)) ** ((f - 1) * .7), .45, 1.7)).astype(np.float32)
def who(k, v):
    """'am_onyx' is one voice; 'am_onyx+am_fenrir:0.4' is the first with four tenths of the second in it."""
    if '+' not in v: return v
    a, b = v.split('+'); b, part = b.split(':'); return k.get_voice_style(a) * (1 - float(part)) + k.get_voice_style(b) * float(part)
def record(k, line, dest, n=0, voice='af_heart'):
    """One line, one file. line: {text, voice, speed, fire, radio, kbps, hz}."""
    text = line['text']
    for a, b in SPOKEN: text = re.sub(a, b, text)
    a, sr = k.create(text.replace('\u2019', "'"), voice=who(k, line.get('voice', voice)), speed=line.get('speed', 0.96), lang='en-us')
    if line.get('fire'): a = fire(a, sr, line['fire'])
    if line.get('radio'):  # heard over a scanner: narrow, a little rough
        F = np.fft.rfft(a); hz = np.fft.rfftfreq(len(a), 1 / sr); F *= 1 / (1 + (420 / np.maximum(hz, 1)) ** 6) / (1 + (hz / 2900) ** 8); a = np.fft.irfft(F, len(a)); a = np.tanh(a / (np.abs(a).max() + 1e-9) * 2.6).astype(np.float32) * .6; a += (np.random.default_rng(n).normal(0, .006, len(a))).astype(np.float32)
    a = np.concatenate([np.zeros(int(sr * .08), a.dtype), a, np.zeros(int(sr * .25), a.dtype)])
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, a, sr, subtype='FLOAT')
        lv = re.findall(r'\{[^{}]*input_i[^{}]*\}', subprocess.run(['ffmpeg', '-hide_banner', '-i', w.name, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr); m = json.loads(lv[-1]) if lv and 'inf' not in json.loads(lv[-1])['input_i'] else {'input_i': 20 * np.log10(np.sqrt(np.mean(a.astype(float) ** 2)) + 1e-9) - .7}
        gain = -19 - float(m['input_i'])  # same loudness for every line; the limiter only touches the few peaks above -2 dB
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w.name, '-af', f'aresample={line.get('hz', 48000)}:resampler=swr:filter_size=64:cutoff=0.97,volume={gain}dB,alimiter=limit=0.794:attack=3:release=60:level=disabled', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', f"{line.get('kbps', 96)}k", dest], check=True)

if __name__ == '__main__':
    lines, models = json.load(open(sys.argv[1])), sys.argv[2]
    folder, voice = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ('tour-voice', 'af_heart')  # the Queen: queen-voice af_bella
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../axiom0-casino/floor', folder); os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.mp3') and f[:-4] not in lines: os.remove(os.path.join(out, f))
    k = Kokoro(models + '/kokoro-v1.0.onnx', models + '/voices-v1.0.bin')
    for n, (name, line) in enumerate(lines.items()):
        dest = os.path.join(out, name + '.mp3')  # a game with a cast gives each line its own voice
        if not os.path.exists(dest): record(k, line if isinstance(line, dict) else {'text': line}, dest, n, voice)
        if n % 20 == 0: print(n, name, flush=True)
