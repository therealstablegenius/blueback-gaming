/**
 * Everything Sexchun 8 says on the air. Original talk, recorded with a computer voice (sexchun8-voice/, deploy/radio-lines.mjs).
 * Written "Sexchun 8", said "Section 8". No lyrics, no real person's words, nothing about private people, and no weather that isn't
 * on the air only when /api/kc-today says so.
 */
export const LINES = Object.freeze({
  id: [
    'This is Sexchun 8 Radio. Mandingo Wave, all day, all night, every station on the dial.',
    'Spin the knob all you want. It is Sexchun 8 on every one of them. Mandingo Wave Radio.',
    'Sexchun 8 in the building, and I own the building. Mandingo Wave, Kansas City.',
    'You are riding the Mandingo Wave. I am Sexchun 8, and I do not take lunch.',
    'Twenty four hours, seven days, one DJ. Sexchun 8 Radio.',
    'If you can hear this, you are home. Sexchun 8. Mandingo Wave.',
  ],
  talk: [
    'Shout out to everybody on 27th Street with the windows down in the wrong season.',
    'Somebody out there is playing with one bar of health and full confidence. This one is for you.',
    'I see you in the parking lot, not going in yet, waiting on the song to finish. Respect.',
    'Whoever is driving, you are not lost. You are just taking the long way through Kansas City.',
    'If your trunk rattles, that is not a problem. That is percussion.',
    'Barbecue rule number one: if there is no line, keep driving.',
    'I had a request for silence. Denied.',
    'Check your mirrors. Check your fuel. Check on your people. Then turn me up.',
    'To the one working overnight: I am up too. We got this shift.',
    'Whatever game you are in right now, somebody in it can hear this. Think about that.',
    'Put your seat back up. You are making the car look bad.',
    'I been asked where the station is. It is wherever you are standing.',
    'Howard runs the store, the mall, the casino and the ledger. I run the radio. We do not discuss it.',
    'Somebody just checked behind them. Good. Keep doing that.',
    'If the lights flicker, that is the bass. Probably.',
    'Call your mother. I will hold the record.',
    'You can turn me off. There is a switch. I will still be here, on the same song as everybody else.',
    'Every block has one car that sounds better than it looks. Be that car.',
    'Drink some water. That is the public service portion of the program.',
    'Take the scenic route. Take The Paseo.',
  ],
  morning: ['Good morning, Kansas City. Get up. Somebody already beat you to the good parking.', 'Morning shift, this is your ride in.'],
  day: ['Middle of the day on Mandingo Wave. If the boss walks in, it is research.', 'Afternoon, Kansas City. Halfway there.'],
  evening: ['Evening, Kansas City. Porch lights on, bass up.', 'Sun is down or thinking about it. Let us ride.'],
  night: ['Late night on Mandingo Wave. Only the real ones and the raccoons are up.', 'It is late. Lock the door, leave the radio on.'],
  snow: ['There is snow on the ground in Kansas City. Drive like your grandmother is in the back with a pie.', 'Snow on the streets, for real, right now. Dig out your neighbor before you dig out your car.'],
  ice: ['It is ice out there, Kansas City. Real ice. Walk like a penguin and keep your pride at home.'],
  rain: ['Rain on Kansas City right now. Slow down and let the wipers keep time.'],
  hot: ['It is hot out there, Kansas City. Water first, music second, nothing third.'],
  cold: ['That wind outside is serious. Hat, gloves, and I do not want to hear about it.'],
  gap: ['That one ended early. Good. Now you get the wave.', 'Hold on. Let the wave ride until the next one.'],
  next: {
    techN9ne: 'Kansas City royalty next. Tech N9ne.', paseo: 'This one is named after the street. Tech N9ne.', rich: 'Next up, Rich The Factor. Kansas City, Missouri.', fatTone: 'This next one is Fat Tone.',
    popper: 'The Popper is next. You know the city.', ronRon: 'Ron Ron, coming up.', janelle: 'Out of Kansas City, Kansas: Janelle Monáe.', krizz: 'Krizz Kaliko, next.', cesCru: 'CES Cru, right after this.',
    joeyCool: 'Joey Cool is next.', macLethal: 'Mac Lethal, coming up. Try to keep up.', kcYoungBoss: 'KC Young Boss, next on the wave.', nelly: 'Across the state to St. Louis. Nelly.', zeus: 'Zeus Rebel Waters, next.',
    e40: 'Out to the Bay with E-40.', boosie: 'Down to Baton Rouge. Boosie.', ugk: 'Port Arthur, Texas. UGK.', tooShort: 'Oakland. Too Short.', amy: 'Slowing it down. Amy Winehouse.',
  },
});
/** { clip name: words }, one entry for each thing he can say. */
export function clips() { const out = {}; for (const [k, v] of Object.entries(LINES)) if (Array.isArray(v)) v.forEach((t, i) => { out[`${k}-${i}`] = t; }); else for (const [a, t] of Object.entries(v)) out[`next-${a}`] = t; return out; }
