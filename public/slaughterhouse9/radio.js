// Howard speaks directly to the survivor. Each answer indexes its own choices.
export const episodes = [
  null,
  {
    intro:'Three knocks at the pharmacy, two taps from you. Pick up the radios along Independence and watch for crows and walkers inside the cave.',
    outro:'Six signals came through, including the pharmacy. Those knocks below your feet are coming from the stock pens.',
    questions:[
      {q:'The pharmacy gives you three knocks. How do you answer?',choices:['One tap','Two taps','Three taps'],answer:1,why:'Two taps tell the people behind the shutter you heard them.'},
      {q:'Your Pulse is ready, but a wreck blocks your lane. What gets you past it?',choices:['Switch lanes','Pulse twice','Wait for a signal'],answer:0,why:'Pulse clears birds and walkers. The wreck stays put.'},
      {q:'You picked up four radios. How many more do I need to open that gate?',choices:['Four','One','Two'],answer:2,why:'The gate needs six signals. Four plus two gets us there.'}
    ]
  },
  {
    intro:'That pounding is a goat on the ramp. Watch the red lamp and keep your bow handy for the infected handlers coming through behind it.',
    outro:'You held the pens. Somebody circled “tigers” on the zoo transfer sheet under that sign.',
    questions:[
      {q:'The lamp over the left pen lights up. Where does your brace go?',choices:['Left gate','Center gate','Right gate'],answer:0,why:'The red lamp marks the gate the goat will hit.'},
      {q:'You’re lined up under the goat. What keeps the gate shut at impact?',choices:['Release Brace','Change gates','Hold Brace'],answer:2,why:'You need the cyan brace in position and held when the goat hits.'},
      {q:'Seven charges stopped, two breaches. What gets you through the pens?',choices:['Two more blocks','One more block','One more breach'],answer:1,why:'Eight blocks clear the pens. A third breach ends the attempt.'}
    ]
  },
  {
    intro:'The radio’s fading, so I’m using a speaker in the stone. Those tiger tracks cross a line of human footprints under the pillars.',
    outro:'You brought the freight channel back. I can hear somebody at the pharmacy counting people, and now I hear boards splitting ahead of you.',
    questions:[
      {q:'The pillars flash center, then left. What do you send back?',choices:['Left, center','Center, right','Center, left'],answer:2,why:'Repeat each pulse in the order you saw it.'},
      {q:'The lights are still playing their pattern. When do you tap?',choices:['During the first pulse','After the last pulse','During every pulse'],answer:1,why:'Watch the whole pattern and wait for the repeat cue.'},
      {q:'I’m waiting on your next tap. How long can you go quiet before you lose a chance?',choices:['Four seconds','Eight seconds','Ten seconds'],answer:0,why:'Each reply has a four-second limit. Another correct tap resets the clock.'}
    ]
  },
  {
    intro:'The walkers have packed all three lanes. I can hear hooves and wings behind them, so keep your bow close when the freight lock lifts.',
    outro:'See that wet paw print under the open lock? The tiger found a way around us.',
    questions:[
      {q:'Left is at 18% damage, center at 91%, right at 34%. Which needs you first?',choices:['Left','Center','Right'],answer:1,why:'Center is closest to failing. Any barricade at 100% ends the defense.'},
      {q:'The boards are giving way in your lane. How do you bring damage down?',choices:['Keep moving','Wait by the lock','Hold Repair'],answer:2,why:'Repair lowers damage on the selected barricade while you hold it.'},
      {q:'You’ve kept the boards up for 30 seconds. How much longer do I need?',choices:['Six seconds','Ten seconds','Twelve seconds'],answer:0,why:'The freight lock needs 36 seconds. You’re six seconds away.'}
    ]
  },
  {
    intro:'That second shadow is a tiger. Look between the cyan strips and save your arrows for the walkers and goats waiting at the ledge.',
    outro:'The ledge gave way, but you’re still on the air. Look under the water for a white arrow on a valve wheel.',
    questions:[
      {q:'That next gap is off to your left. How can you sidestep in place?',choices:['Keep Run held','Let go of Run','Release the steering'],answer:1,why:'Release Run, then steer sideways to line up with the opening.'},
      {q:'What marks a safe opening in the limestone?',choices:['Two cyan edges','A red lamp','An amber dial'],answer:0,why:'The two cyan strips frame the route through each wall.'},
      {q:'You cleared nine gaps. How many more before the ledge?',choices:['Five','Two','Three'],answer:2,why:'There are twelve openings. Three remain after the ninth.'}
    ]
  },
  {
    intro:'You’re in the pump vault. When that water drops, the walkway will open up for you and every infected thing on the other side.',
    outro:'The first stop on that wet manifest is our pharmacy on Independence. Get up to the crane and we’ll put supplies on the lift.',
    questions:[
      {q:'You turn the center wheel once. Which other arrow moves with it?',choices:['The left one','Both outer arrows','The right one'],answer:2,why:'Each turn also moves the wheel immediately to its right.'},
      {q:'The first two arrows point up. Which wheel can you turn without disturbing them?',choices:['Right','Center','Left'],answer:0,why:'The right wheel has no neighbor on its right, so it turns alone.'},
      {q:'One arrow points left. How many clockwise quarter turns take it straight up?',choices:['Three','One','Two'],answer:1,why:'One clockwise step takes an arrow from nine o’clock to twelve.'}
    ]
  },
  {
    intro:'The pharmacy is down to one battery. Load those crates and watch the shadows under the crane for walkers and a crouching tiger.',
    outro:'All five crates are aboard and the dock is clear. Clip in beside the load and watch that steel door above you.',
    questions:[
      {q:'What does that little mark on the floor tell you?',choices:['Where the crate will land','Where the crane started','How high the hook is'],answer:0,why:'The mark predicts the landing point with the crate’s sideways motion.'},
      {q:'You let go while the crane moves right. Which way does the crate drift?',choices:['Straight back','To the right','To the left'],answer:1,why:'The crate keeps moving sideways as it falls.'},
      {q:'Four crates landed and two missed. What does the next drop need to do?',choices:['Stay on the hook','Miss the pallet','Land on the pallet'],answer:2,why:'The fifth landing wins. A third miss ends the run.'}
    ]
  },
  {
    intro:'You’re five seals from daylight. Twelve infected are waiting above the lift, and the people at the pharmacy are still listening.',
    outro:'That flare across the moat is mine. Follow it to the hangar, take the lead seat and bring those people their supplies.',
    questions:[
      {q:'The cyan needle enters the amber window. What tells you to tap Lock?',choices:['The rim goes red','The rim goes dark','The rim turns cyan'],answer:2,why:'A cyan rim confirms the pointer is inside the moving window.'},
      {q:'The lift has two misses already. What happens if you miss again?',choices:['The timer resets','The lift jams','A seal opens'],answer:1,why:'Three misses jam the lift, even with time left.'},
      {q:'You’ve locked four seals. How many more before the door opens?',choices:['One','Two','Three'],answer:0,why:'The fifth seal opens the way to the last cave fight.'}
    ]
  },
  {
    intro:'You’re leading eight helicopters at dawn. Those three knocks on Independence got you here, so let’s take the pharmacy its supplies.',
    outro:'The crate’s down on Independence. Three knocks from the pharmacy, two taps back from you, and the shutter rises.',
    questions:[
      {q:'You’re flying low and the next ring is high in your lane. What do you tap?',choices:['Left','Altitude','Right'],answer:1,why:'Altitude toggles between low and high flight without changing lanes.'},
      {q:'You cleared five of the first seven rings. What has to happen at the last one?',choices:['Clear it','Fly around it','Stay below it'],answer:0,why:'You need six of eight. A final miss would be your third.'},
      {q:'Where are we taking these supplies when we clear the moat?',choices:['The stock pens','The pump vault','The pharmacy'],answer:2,why:'The people behind the pharmacy shutter on Independence are waiting for us.'}
    ]
  }
];

// Optional rescue prompt. A decline always leaves the free retry available.
export const rescueAside='I can pull you out for half the soul you have left, or you can try again for free. Your call.';
