# Traceability — Howard's 100 data points → design disposition

Every point accounted for. **KEEP** = legitimate fun, shipped.
**INVERT** = shipped as its safeguard. **REFUSE** = extraction trap, not built.

## Core Reinforcement & Reward Uncertainty (1–20)
- 1 Variable-ratio schedule — KEEP: inherent to honest RNG; bonus ~1/28 paid spins.
- 2 High hit frequency, low volatility — KEEP: 31.6% hit rate, published.
- 3 Reward prediction error — KEEP: genuine uncertainty, no manufactured surprises.
- 4 Anticipatory suspense — KEEP: staggered reel stops (skippable, outcome pre-drawn).
- 5 Too-short post-win pause — INVERT: win banner + counter dwell; auto-play pauses on big wins.
- 6 Win clusters / "hot" feeling — KEEP as chance only; UI never claims a hot state.
- 7 Progressive jackpot — KEEP: seeded 1,000, +1% of paid bets, pool always displayed.
- 8 Bonus rounds / free spins — KEEP: 3+ scatters → 8 free spins at 2×.
- 9 Escalating stakes prompts — REFUSE: fixed bet options, no "raise to win it back" nudges.
- 10 Cashless friction removal — INVERT: play credits only; balance + net always on screen.
- 11 Auto-spin removing decisions — INVERT: capped at 10, stops on bonus/big win/check/limit.
- 12 No natural stopping cues — INVERT: reality check every 50 paid spins; clock always visible.
- 13 Immediate feedback — KEEP: result, net-this-spin, and history every spin.
- 14 Partial reinforcement extinction — INVERT: session limits + summary break the loop by design.
- 15 Overestimated win rate from LDWs — INVERT: partial returns labeled net losses with amounts.
- 16 "Due" illusion — INVERT: UI states each spin is independent; nothing is due.
- 17 Dopamine sensitization — INVERT: time limit + reality checks cap exposure per session.
- 18 Incentive salience cues — KEEP, bounded: sound/light only for true net wins; mutable.
- 19 Habit loops — INVERT: no daily rewards, no streaks, no notifications.
- 20 Tolerance / escalating sessions — INVERT: limits lock at start; raising requires ending.

## Near-Miss, LDW & Outcome Distortion (21–40)
- 21–24 Engineered near-misses, LDW celebration — REFUSE: grid shown is grid drawn;
  weights published; partial return gets neutral tone, no animation, net stated.
- 25 Multi-line LDW inflation — INVERT: 10 lines fixed, total bet and net always shown.
- 26–28 LDW arousal / win overestimation — INVERT: honest classification in engine
  (`PARTIAL_RETURN`), session net + history + exportable log.
- 29–34 Near-miss placement, clustering, "almost jackpot" — REFUSE: no symbol
  weighting for closeness; every cell independent at published weights.
- 35–38 Celebratory LDW animation/counter/sound — REFUSE: celebration reserved for
  payout > bet; counter shows net, not gross.
- 39 Tuned near-miss frequency — REFUSE: near-miss rate is whatever honest RNG gives.
- 40 Frustration-driven play — INVERT: no "so close" messaging anywhere in the UI.

## Sensory, Immersion & Flow (41–60)
- 41–43 Lights, win tones, themed audio — KEEP: space theme, synthesized tones,
  distinct per honest outcome class, sound toggle.
- 44 Rapid spin speed — INVERT: ~1s cycle, skippable animation, no turbo mode.
- 45–50 Ergonomics/flow/zone — KEEP the comfort, INVERT the zone: clock, net, and
  reality checks keep time and money awareness inside the experience.
- 51–55 Deceleration suspense, particles, music, haptics, visual richness — KEEP:
  particles/haptics only on true wins; reduced-motion honored.
- 56–60 Dark flow, time loss, sensory overload, instant restart, meter builds —
  INVERT: no ambient loop, no bonus-meter tease, restart is a deliberate tap,
  session summary closes every session.

## Cognitive Biases, Illusions & Rules (61–80)
- 61 Illusion of control — REFUSE: stop button labeled "Skip animation"; outcome
  pre-drawn and the UI says so. No line-picking theater.
- 62–70 Gambler's/hot-hand fallacy, confirmation bias, superstition, sunk cost,
  loss aversion chase — INVERT: independence stated, full history kept, loss limit
  enforced by engine, no chase prompts.
- 71–80 Overconfidence, FOMO, pattern-seeking, machine personality, EV discounting —
  INVERT: published RTP/weights/paytable generated from engine constants;
  no countdowns, no "someone just won," no personality copy.

## Environmental, Emotional, Social & Escalation (81–100)
- 81–90 Layout traps, isolation, emotional escape, cue craving, social proof,
  loyalty points, "one more spin," chasing, tolerance, withdrawal — REFUSE/INVERT:
  no loyalty program, no winner feeds, no ads, end-session button always present,
  limits enforced, helpline note on the page.
- 91–99 Cue craving, walk-away FOMO, personalization, near-bonus indicators,
  time distortion, memory distortion, cross-session hope — REFUSE: no accounts,
  no tracking, no near-bonus meter, summary + export give true memory.
- 100 Asymmetric collusion (machine extracts until funds deplete) — INVERTED, the
  whole design point: the machine's job is a bounded, honest, fun session that
  ends on the player's pre-set terms — coding to provide solutions.
