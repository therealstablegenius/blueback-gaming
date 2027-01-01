# Start Yo Diesel: flows that must keep working

Check these after any change to `axiom0-casino/floor/diesel*`.

1. Set up 2–6 seats and options, then start.
2. Roll, then pick a broker offer.
3. Drive with the keyboard (W/S/A/D, Space, R, E, Q, J, Y, V, P, H) and with touch.
4. Switch between chase, cab and dock views; use autopilot.
5. Back into the door, or let the yard dog do it.
6. Answer the Freight Math card; a right answer pays $10,000.
7. Computer drivers take their turns; the board and cash list stay current.
8. The game ends at $1,000,000.
9. Play again offline after one visit. Radio and narrator still load.

Automated: `deploy/test-diesel-visual.mjs` covers 1–6 on desktop and phone sizes.
Page options for looking around: `?sky=day|night&wx=clear|rain|snow|fog|storm&quality=high|low`.
