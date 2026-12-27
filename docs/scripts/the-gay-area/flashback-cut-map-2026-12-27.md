# THE GAY AREA — Flashback Reel Cut Map (2026-12-27)

Master: `axiom0-casino/floor/flashback/council-session-2019-11-14-reel.mp4`
SHA-256 `74e71f10f1b70b1ac7540c1bb450d5d2c88f34d77dcd6ab50082263e27341c7b` · 50,721,166 B · 200.103 s · 830×618 · HEVC + AAC.
The author's screen recording of the public Granicus stream of the Council
Legislative Session, November 14, 2019 — the session where Ordinance 190902
passed. The master is held byte-identical under the author's standing
raw-capture rule; the author's direction ("chopped up and replayed for
flash backs") is executed as timestamped source ranges in
`axiom0-casino/floor/the-gay-area-flashbacks.js`, played by seek-and-stop.
No derivative clip files were rendered.

## Method

- Audio extracted (mono 16 kHz WAV) and segmented with ffmpeg
  `silencedetect`: speech segments at noise −25 dB / min duration 0.5 s
  (15 silences → 16 speech runs); sub-pauses inside the one long run at
  −20 dB / 0.4 s. Mean volume −25.0 dB, max −9.4 dB; at −32 dB the
  recording's noise floor reads as near-continuous, so −25 dB (the mean)
  is the segmentation threshold of record.
- Camera structure from frame inspection at 22 timestamps: the clerk's
  lectern (the reader at the podium, papers in hand, the clerk's desk in
  the foreground) holds from the start until between 2:00 and 2:12; the
  wide chamber shot holds from there until between 3:10 and 3:13; the
  lectern returns for the final segment (3:13.3 → end).
- No transcription tooling is installed locally (no whisper / faster-whisper
  / vosk / speech_recognition), so cuts are labeled by shot and by their
  place in the item — never by quoted words. If a transcript is ever made,
  labels can be refined against it; the ranges stand on the audio analysis.

## The map

Speech runs at −25 dB (seconds): 1.061–2.223 (fragment) · 2.892–17.792 ·
18.294–31.194 · 31.996–32.849 (fragment) · 33.371–46.280 · 46.867–55.282 ·
55.959–61.581 · 62.179–69.960 · 70.643–73.446 · 74.015–76.499 ·
77.297–80.469 · 81.158–157.560 (the long continuous reading; −20 dB
sub-pauses at 85.165, 90.952, 93.873, 142.218, 150.073) · 158.363–169.957 ·
170.505–192.418 · 193.255–200.103.

The bank's 17 cuts (FB-01…FB-17) are these runs — fragments folded into
their neighboring cut, the short 70.6–80.5 exchanges merged into one cut,
the long run split at its sub-pauses with two window cuts across the
48-second unbroken passage (94.477–142.218, split at 118.000; the camera
leaves the lectern inside the second window). Cuts never overlap; all lie
within [0, 200.103]. Eligibility for flashback beats (≤ 15 s): FB-01–10,
FB-13, FB-14, FB-15, FB-17 (14 cuts). FB-11, FB-12, FB-16 are bank record.

## Gap note

The reel is HEVC-encoded, like the ward screens and the opening; browsers
without HEVC support may not play it natively. A flashback that cannot
play dismisses itself and the run continues. Nothing was transcoded;
transcoding is the author's call.
