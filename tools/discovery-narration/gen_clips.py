#!/usr/bin/env python3
"""Generate the Discovery Flight narration clips from tools/narration-manifest.json.

The house pipeline (same as the KC3D full narration): /opt/hatch/bin/tts
speak with Ziggy's narration voice (default = avocado_v2:vdc_12430), then
ffmpeg-normalize to mono 64 kbps MP3. Raw renders stage in raw/ so a
re-run resumes. Usage: gen_clips.py [workers] (default 6).
Writes tools/gen-failures.json with any keys that could not be voiced.
"""
import json, subprocess, sys, pathlib, concurrent.futures, threading

ROOT = pathlib.Path.home() / "workspace/discovery-narration-work"
RAW = ROOT / "raw"
RAW.mkdir(parents=True, exist_ok=True)
manifest = json.loads((ROOT / "tools/narration-manifest.json").read_text())
files = {}
for c in manifest:
    files.setdefault(c["out"], c)  # first key wins for a shared file

lock = threading.Lock()
done = {"ok": 0, "skip": 0}
failures = []

def render(item):
    out_rel, c = item
    final = ROOT / "floor" / pathlib.Path(out_rel).relative_to("axiom0-casino/floor")
    final.parent.mkdir(parents=True, exist_ok=True)
    if final.exists() and final.stat().st_size > 3000:
        with lock: done["skip"] += 1
        return
    raw = RAW / (pathlib.Path(out_rel).stem + ".raw.mp3")
    ok = False
    for attempt in range(3):
        if not (raw.exists() and raw.stat().st_size > 3000):
            r = subprocess.run(["/opt/hatch/bin/tts", "speak", "--text-stdin",
                                "--speed", str(c["speed"]), "--output", str(raw)],
                               input=c["text"], capture_output=True, text=True, timeout=180)
            if r.returncode != 0 or not raw.exists():
                continue
        e = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw),
                            "-ac", "1", "-b:a", "64k", "-codec:a", "libmp3lame", str(final)],
                           capture_output=True, text=True)
        if e.returncode == 0 and final.exists() and final.stat().st_size > 3000:
            ok = True
            break
    with lock:
        if ok: done["ok"] += 1
        else: failures.append({"key": c["key"], "out": out_rel, "text": c["text"][:80]})
    if done["ok"] % 20 == 0 and ok:
        print(f"  ...{done['ok']} rendered", flush=True)

workers = int(sys.argv[1]) if len(sys.argv) > 1 else 6
print(f"unique files to render: {len(files)} (workers={workers})", flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
    list(ex.map(render, files.items()))
print("DONE", done, "failures:", len(failures))
(ROOT / "tools/gen-failures.json").write_text(json.dumps(failures, indent=1))
