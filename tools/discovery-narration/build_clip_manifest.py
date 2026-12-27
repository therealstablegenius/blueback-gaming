#!/usr/bin/env python3
"""Clip manifest: line id -> file -> duration/size, from ffprobe.
Also the per-clip speech-energy check: RMS level in each third of the
clip (a track that exists is not a track that plays — every clip must
carry speech energy through its body, not just at the head)."""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path.home() / "workspace/discovery-narration-work"
manifest = json.loads((ROOT / "tools/narration-manifest.json").read_text())

def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration,size",
                        "-of", "json", str(p)], capture_output=True, text=True)
    f = json.loads(r.stdout)["format"]
    return float(f["duration"]), int(f["size"])

def third_rms(p, dur):
    out = []
    for i in range(3):
        ss = dur * i / 3
        r = subprocess.run(["ffmpeg", "-v", "info", "-ss", f"{ss:.2f}", "-t", f"{dur/3:.2f}",
                            "-i", str(p), "-af", "astats=metadata=1", "-f", "null", "-"],
                           capture_output=True, text=True)
        rms = None
        for line in r.stderr.splitlines():
            if "RMS level dB" in line:
                rms = float(line.rsplit(":", 1)[1])
        out.append(rms)
    return out

rows, total_dur, total_size, weak = [], 0.0, 0, []
for c in manifest:
    p = ROOT / "floor" / pathlib.Path(c["out"]).relative_to("axiom0-casino/floor")
    dur, size = probe(p)
    rms = third_rms(p, dur)
    voiced_thirds = sum(1 for v in rms if v is not None and v > -45)
    if voiced_thirds < 2:
        weak.append(c["key"])
    rows.append({"id": c["key"], "file": "discovery-voice/" + p.name, "duration_s": round(dur, 2),
                 "bytes": size, "third_rms_db": [None if v is None else round(v, 1) for v in rms],
                 "voiced_thirds": voiced_thirds})
    total_dur += dur; total_size += size

doc = {"experience": "Discovery Flight — Wheeler Downtown Airport", "voice": "avocado_v2:vdc_12430",
       "format": "MP3 mono 64 kbps", "lines": len(rows), "total_duration_s": round(total_dur, 1),
       "total_bytes": total_size, "clips": rows}
(ROOT / "clip-manifest.json").write_text(json.dumps(doc, indent=1) + "\n")
print(f"clips {len(rows)} | total {total_dur:.1f}s | {total_size} bytes | weak-third clips: {weak}")
sys.exit(1 if weak else 0)
