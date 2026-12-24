# Mandingo Wave Radio — engineering and release roadmap

Station owner: Howard Rice Media. DJ identity: SEXCHUN8. Public route:
`/mandingo-wave-radio`, with `/sexchun8-radio` preserved.

The worker's target is a globally available, high-quality, responsive and AI-assisted
radio experience. “Sentient” is a product ambition for contextual assistance, not a
claim that the software has consciousness. Ratings and performance claims require
measurement. All work stays isolated from game, wallet and payment functionality.

| Capability | Staged / next work |
|---|---|
| Original realistic 3D boombox | Responsive original CSS shell and three skin choices staged; optional interactive 3D renderer and device tests next. |
| AI DJ | Reviewed text shout-outs staged; authorized/generated voice announcements, context and moderation next. |
| Live DJ | Local two-deck DJ tools staged; authenticated broadcast operator controls and permitted audio source pending. |
| Worldwide synchronization | Shared UTC slot schedule, local/KC clocks and shared approved announcement queue staged; audio transport and synchronization pending licensed source. |
| Concerts | Design authorized-performance player and event access; no media bundled. |
| Equalizer | Ten filters, output volume, balance and compressor staged; real-device audio verification pending. |
| Visualization | Actual analyser-based peak/RMS and frequency meters staged; mock graph tests only. |
| Artist discovery | 50-entry directory, search and local favorites staged; verified bios, interviews and opt-in profiles next. |
| Listener requests | Persistent moderated request links/shout-outs staged; abuse-resistant voting next. |
| Listener map | Plan opt-in aggregated coarse regions with privacy thresholds; no synthetic audiences or exact addresses. |
| Mixing console | Two user-selected local files, native transports, equal-power crossfade, main-output solo cue staged; separate hardware headphone routing and audio testing pending. |
| Background listening | Independent app identity staged; browser/OS lock-screen and vehicle interoperability require real-device testing and a broadcast source. |
| Channels | Design regional and genre editorial schedules; only one existing station schedule preserved today. |
| Artist submissions | Design authorized upload intake, attribution, rights declarations, human review and storage quotas. Never publish without permission. |
| Personalization | Local boombox skins and artist favorites staged; opt-in listening history and additional preferences next. |

## Release gates
- No unrelated diffs; reconcile current main with the candidate branch before merging.
- All repository release tests and focused radio tests pass; real iOS/Android/desktop
  media, UI, keyboard and network recovery verification before production release.
- Confirm permitted broadcast source, rights, regions, format and moderation workflow.
  User-submitted external links remain review references, not media sources.
- Verify the radio route, tenant isolation, privacy controls, requests and shout-outs.
- Record measured startup/response latency, audible playback, performance and WCAG
  accessibility results; distinguish target metrics and test simulations from measurements.
- Obtain owner release approval; monitoring and a rollback plan must be ready.
