import json
import math
import os
import random
import struct
import wave

SR = 48000
BIT_DEPTH = 3  # 24-bit PCM


def write_wav_stereo(path: str, samples_l: list[float], samples_r: list[float]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    n = min(len(samples_l), len(samples_r))
    max_val = (1 << (BIT_DEPTH * 8 - 1)) - 1
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(BIT_DEPTH)
        wf.setframerate(SR)
        buf = bytearray()
        for i in range(n):
            l = max(-1.0, min(1.0, samples_l[i]))
            r = max(-1.0, min(1.0, samples_r[i]))
            li = int(l * max_val)
            ri = int(r * max_val)
            # Signed 24-bit little-endian PCM: do not shift samples before packing.
            buf += struct.pack("<i", li)[:3]
            buf += struct.pack("<i", ri)[:3]
        wf.writeframes(bytes(buf))


def one_pole_lp(signal: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * max(20.0, min(cutoff_hz, SR * 0.45)))
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    out = [0.0] * len(signal)
    y = 0.0
    for i, x in enumerate(signal):
        y += alpha * (x - y)
        out[i] = y
    return out


def make_hum(duration: float, freq: float, pan: float = 0.0, gain: float = 0.25) -> tuple[list[float], list[float]]:
    n = int(SR * duration)
    l_gain = gain * math.cos((pan + 1.0) * math.pi / 4.0)
    r_gain = gain * math.sin((pan + 1.0) * math.pi / 4.0)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.15, (duration - t) / 0.15)
        val = (
            0.65 * math.sin(2 * math.pi * freq * t)
            + 0.25 * math.sin(2 * math.pi * freq * 2 * t + 0.4)
            + 0.10 * math.sin(2 * math.pi * freq * 3 * t + 1.1)
        ) * env
        l[i] = val * l_gain
        r[i] = val * r_gain
    return l, r


def make_pulse(duration: float, freq: float, bpm_hz: float = 1.3, gain: float = 0.5) -> tuple[list[float], list[float]]:
    n = int(SR * duration)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        phase = (t * bpm_hz) % 1.0
        lub = math.exp(-((phase - 0.05) ** 2) / 0.0012)
        dub = math.exp(-((phase - 0.22) ** 2) / 0.0009) * 0.72
        env = lub + dub
        s = math.sin(2 * math.pi * freq * t) * env * gain
        l[i] = s
        r[i] = s
    return l, r


def make_noise_burst(duration: float, lp_hz: float, pan: float = 0.0, gain: float = 0.4, seed: int = 1) -> tuple[list[float], list[float]]:
    rng = random.Random(seed)
    n = int(SR * duration)
    raw = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    filt = one_pole_lp(raw, lp_hz)
    l_gain = gain * math.cos((pan + 1.0) * math.pi / 4.0)
    r_gain = gain * math.sin((pan + 1.0) * math.pi / 4.0)
    return [x * l_gain for x in filt], [x * r_gain for x in filt]


def build_pack(root: str = "hells_half_acre_audio_pack") -> None:
    sfx_dir = os.path.join(root, "02_one_shots_sfx")
    stem_dir = os.path.join(root, "01_stems_master")
    auto_dir = os.path.join(root, "03_automation")
    man_dir = os.path.join(root, "00_manifest")

    files = {
        "ACT1_fridge_60hz_hum.wav": make_hum(8.0, 60.0, pan=-0.85, gain=0.22),
        "ACT1_clock_tick_dry.wav": make_noise_burst(4.0, 6500.0, pan=0.0, gain=0.28, seed=11),
        "ACT1_sub_pulse_40hz.wav": make_pulse(6.0, 40.0, bpm_hz=1.4, gain=0.65),
        "ACT1_table_breach_LR.wav": make_noise_burst(2.5, 4800.0, pan=0.65, gain=0.6, seed=21),
        "ACT2_creek_slapback_bed.wav": make_noise_burst(8.0, 1800.0, pan=0.0, gain=0.32, seed=31),
        "ACT2_brush_snuffle_R.wav": make_noise_burst(3.5, 1100.0, pan=0.8, gain=0.55, seed=41),
        "ACT2_cave_stone_scrape_binaural.wav": make_noise_burst(6.0, 2200.0, pan=-0.35, gain=0.45, seed=51),
        "ACT2_swarm_chitin_4_9khz.wav": make_noise_burst(4.0, 8500.0, pan=0.2, gain=0.38, seed=61),
        "ACT2_pebble_drop_3s_tail.wav": make_noise_burst(4.2, 3200.0, pan=0.0, gain=0.4, seed=71),
        "ACT3_jump_lpf300_thump.wav": make_pulse(3.0, 52.0, bpm_hz=0.4, gain=0.75),
        "ACT3_latch_click_dry.wav": make_noise_burst(0.4, 9000.0, pan=0.25, gain=0.7, seed=81),
        "ACT3_tinnitus_8khz_decay6s.wav": make_hum(6.0, 8000.0, pan=0.0, gain=0.14),
        "ACT4_ballast_120hz_buzz.wav": make_hum(8.0, 120.0, pan=0.0, gain=0.25),
        "ACT4_suction_pump_1hz.wav": make_pulse(6.0, 95.0, bpm_hz=1.0, gain=0.42),
        "ACT4_hollow_heartbeat_110hz.wav": make_pulse(8.0, 110.0, bpm_hz=0.95, gain=0.35),
    }

    for name, (l, r) in files.items():
        write_wav_stereo(os.path.join(sfx_dir, name), l, r)

    # Master stem placeholders (combine key layers per bus)
    stem_defs = {
        "STEM01_SubDrone_MASTER.wav": ["ACT1_sub_pulse_40hz.wav", "ACT3_jump_lpf300_thump.wav"],
        "STEM02_EnvBed_MASTER.wav": ["ACT1_fridge_60hz_hum.wav", "ACT2_creek_slapback_bed.wav"],
        "STEM03_FoleyTactile_MASTER.wav": ["ACT2_cave_stone_scrape_binaural.wav", "ACT2_swarm_chitin_4_9khz.wav"],
        "STEM04_ThreatJump_MASTER.wav": ["ACT1_table_breach_LR.wav", "ACT2_brush_snuffle_R.wav"],
        "STEM05_ClinicalMotif_MASTER.wav": ["ACT4_ballast_120hz_buzz.wav", "ACT4_hollow_heartbeat_110hz.wav"],
    }

    for stem_name, src_names in stem_defs.items():
        mix_l, mix_r = [], []
        for sname in src_names:
            with wave.open(os.path.join(sfx_dir, sname), "rb") as wf:
                frames = wf.readframes(wf.getnframes())
                n = wf.getnframes()
                if len(mix_l) < n:
                    mix_l.extend([0.0] * (n - len(mix_l)))
                    mix_r.extend([0.0] * (n - len(mix_r)))
                for i in range(n):
                    b = frames[i * 6 : (i + 1) * 6]
                    li = struct.unpack("<i", b[:3] + (b"\xff" if b[2] & 0x80 else b"\x00"))[0]
                    ri = struct.unpack("<i", b[3:6] + (b"\xff" if b[5] & 0x80 else b"\x00"))[0]
                    mix_l[i] += (li / 8388608.0) * 0.65
                    mix_r[i] += (ri / 8388608.0) * 0.65
        write_wav_stereo(os.path.join(stem_dir, stem_name), mix_l, mix_r)

    os.makedirs(auto_dir, exist_ok=True)
    with open(os.path.join(auto_dir, "hollow_motif_curve.json"), "w", encoding="utf-8") as f:
        json.dump(
            {"name": "hollow_heartbeat_110hz_fade",
             "points": [{"seq": 19, "db": -28}, {"seq": 22, "db": -22}, {"seq": 23, "db": -39}]},
            f, indent=2,
        )

    os.makedirs(man_dir, exist_ok=True)
    with open(os.path.join(man_dir, "markers_23seq.ffmetadata"), "w", encoding="utf-8") as f:
        f.write(";FFMETADATA1\n")
        for i in range(1, 24):
            start_ms = (i - 1) * 15000
            f.write(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={start_ms}\nEND={start_ms + 15000}\ntitle=Seq {i:02d}\n\n")


if __name__ == "__main__":
    build_pack()
    print("Built hells_half_acre_audio_pack (48kHz / 24-bit WAV).")
