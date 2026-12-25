"""Reproduce the 29 local decoded-signal measurements; requires FFmpeg, no network."""
import array
import json
import math
import re
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1] / "public/the-don/narration"
data = json.loads((ROOT / "reconciliation.json").read_text())
source = (ROOT.parent / "speech-envelope.js").read_text()
envelopes = json.loads(re.search(r"const envelopes=Object.freeze\((\{.*?\})\);", source).group(1))
for clip in data["recordings"]:
    pcm = subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i",
        str(ROOT / clip["file"]), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"
    ])
    samples = array.array("f")
    samples.frombytes(pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    assert samples and all(math.isfinite(x) for x in samples), clip["file"]
    rms = math.sqrt(math.fsum(x*x for x in samples) / len(samples))
    peak = max(abs(x) for x in samples)
    frame_rms = [
        math.sqrt(math.fsum(x*x for x in samples[i:i+640]) / len(samples[i:i+640]))
        for i in range(0, len(samples), 640)
    ]
    threshold = max(.006, max(frame_rms)*.075)
    active = [i for i,v in enumerate(frame_rms) if v > threshold]
    actual = {
        "durationSeconds": len(samples)/16000,
        "rmsDbFS": 20*math.log10(rms),
        "peakDbFS": 20*math.log10(peak),
        "firstActiveSeconds": active[0]*.04,
        "lastActiveSeconds": min(len(samples)/16000,(active[-1]+1)*.04),
        "activeFrames": len(active),
        "totalFrames": len(frame_rms),
    }
    for key, value in actual.items():
        tolerance = 1 if key == "activeFrames" else .04 if key.endswith("Seconds") or key.endswith("DbFS") else 0
        assert abs(value-clip[key]) <= tolerance, (clip["file"],key,value,clip[key])
    if clip["voice"] == "fictional-don":
        # Recompute the same linearly interpolated 90th percentile used by the generator.
        positive = sorted(frame_rms[i] for i in active)
        rank = (len(positive)-1)*.90
        lower, upper = math.floor(rank), math.ceil(rank)
        p90 = positive[lower]+(rank-lower)*(positive[upper]-positive[lower])
        levels = [round(100*max(0,min(1,(v-threshold)/(p90-threshold)))) for v in frame_rms]
        expected = envelopes[clip["file"]]
        assert expected["interval"] == .04 and len(levels) == len(expected["levels"])
        assert max(abs(a-b) for a,b in zip(levels,expected["levels"])) <= 1, clip["file"]
    print(clip["file"], round(actual["durationSeconds"],3), round(actual["rmsDbFS"],2), "dBFS")
print(f"{len(data['recordings'])}/{len(data['recordings'])} local MP3 waveform checks passed")
