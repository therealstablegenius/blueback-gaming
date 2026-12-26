/** SLAUGHTERHAUS 8: The Eighth Door — Howard Rice's script, word for word, as game data. Made by tools/script-book.mjs from docs/scripts/slaughterhaus-8/. Regenerate; do not retype. */
export const BOOK = {
 "title": "SLAUGHTERHAUS 8: The Eighth Door",
 "subtitle": "A Blueback Gaming supernatural horror game",
 "lines": [
  "Game III — Following CROSSROADS: The Ninth Frequency"
 ],
 "about": {
  "intro": [
   "An original, fully voiced game-script draft featuring an entirely Black principal and supporting cast. The story follows the Crossroads transmission into a fictional Kansas City underground complex, establishing the circumstances that lead to Slaughterhouse 9.",
   "The game takes place after the Crossroads radio broadcast, before the first pharmacy mission of Slaughterhouse 9. Malcolm's previous Remember, Forget or Cross choice alters his early dialogue and appearances when that save data is available, but all branches reach the same opening circumstances for Slaughterhouse 9.",
   "The eight doors refer to supernatural seals, not eight completed Slaughterhouse 9 levels. This preserves the later game's nine-trial progression."
  ],
  "genre": "Psychological horror, survival, paranormal investigation and open-world exploration.",
  "setting": "Kansas City, Missouri — shared Blueback Kansas City street atlas, with fictional underground chambers and a fictional three-tower estate in the 95th Street corridor.",
  "tagline": "Eight doors should never have been opened."
 },
 "cast": [
  {
   "name": "Howard",
   "about": "The mysterious estate owner whose earlier bargain has put the city at risk. Playable during the estate chapters."
  },
  {
   "name": "Malcolm Reed",
   "about": "Crossroads Radio host, carrying the consequences of his investigation."
  },
  {
   "name": "Imani Cross",
   "about": "Audio engineer and mission coordinator."
  },
  {
   "name": "Gabriel \"G\" Freeman",
   "about": "Troost's supernatural boundary keeper."
  },
  {
   "name": "Dr. Naomi Bell",
   "about": "Veterinarian and animal welfare specialist, summoned to examine disturbances near the estate."
  },
  {
   "name": "Elijah Price",
   "about": "Retired underground surveyor who once worked on the fictional chamber complex."
  },
  {
   "name": "Detective Denise Holloway",
   "about": "Investigator tracking disappearances associated with the radio signal."
  },
  {
   "name": "The Unremembered",
   "about": "The consciousness discovered beneath Kansas City in Crossroads."
  },
  {
   "name": "The Ninth Voice",
   "about": "An entity that knows Howard's name, his estate and the terms of his bargain."
  },
  {
   "name": "Additional witnesses, responders, crew and neighbors",
   "about": "all Black characters."
  }
 ],
 "notes": [
  "## Production continuity notes",
  "- Use the existing Blueback Kansas City geography and road network for all public travel. Preserve verified street identities and keep invented interiors, chambers, gates and private estate roads in fictional layers.",
  "- Fully voice narration, dialogue, radio mission clues, ambient witness encounters and branch-dependent lines; subtitle all spoken material and provide visual alternatives for audio puzzles.",
  "- Use player-controlled exploration between cinematic beats. Camera sequences should yield to gameplay promptly after their story purpose is complete.",
  "- The opening pharmacy supply cache, the eight limestone chambers, the rescue bargain, Howard's estate and the eight helicopters connect to established Slaughterhouse 9 concepts.",
  "- The new dialogue, characters, seal mythology and intermediate events are proposed original additions. The source Slaughterhaus/Slaughterhowze 8 novel was not provided, so this script is not a verified adaptation of its text. Preserve the existing nine-trial sequel structure until novel continuity can be reviewed.",
  "- No game code, map geometry, recorded audio, existing music or deployment assets are included in this script package."
 ],
 "chapters": [
  {
   "act": "I",
   "actTitle": "THE RECORDING THAT SURVIVED",
   "level": null,
   "title": "THE RECORDING THAT SURVIVED",
   "beats": [
    {
     "k": "place",
     "text": "EXT. CROSSROADS DISTRICT — NIGHT"
    },
    {
     "k": "stage",
     "text": "Rain glistens across the brick buildings. A dark sedan passes beneath a streetlight. Somewhere in the distance, thunder rolls."
    },
    {
     "k": "camera",
     "text": "Aerial establishing shot from the Kansas City skyline. Descend toward 19th Street. Track a sedan at street level. Cut to a close-up of its radio dial, which moves without being touched."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "When the Crossroads investigation ended, everybody decided the story was over. Everybody except the thing that had been listening."
    },
    {
     "k": "place",
     "text": "INT. CROSSROADS RADIO STUDIO"
    },
    {
     "k": "stage",
     "text": "Imani is preparing an archival recording when an isolated track begins playing. The file contains Howard's voice."
    },
    {
     "k": "line",
     "who": "HOWARD, RECORDING",
     "text": "If you're hearing this, the agreement is breaking. Do not turn the radio off."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "Malcolm, this recording is different. Listen to the background."
    },
    {
     "k": "stage",
     "text": "She starts the recording again. Eight locks click, each at a different distance from the microphone."
    },
    {
     "k": "stage",
     "text": "A ninth sound follows: a deep breath."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Where was that recorded?"
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "According to the metadata, here. According to the acoustics, underground."
    },
    {
     "k": "stage",
     "text": "The lights flicker. A waveform rises on a muted channel."
    },
    {
     "k": "line",
     "who": "NINTH VOICE",
     "text": "One of you already owes me something."
    },
    {
     "k": "camera",
     "text": "Rack focus from Imani's reflection in the studio glass to an empty chair beyond it. The chair slowly rotates."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL — MALCOLM"
    },
    {
     "k": "list",
     "items": [
      "Examine the recovered Crossroads recording.",
      "Separate the eight supernatural signals.",
      "Collect the brass key recovered at 18th and Vine.",
      "Leave the studio and follow the strongest signal through the real Crossroads street network.",
      "Contact G using the handheld radio."
     ]
    },
    {
     "k": "stage",
     "text": "If the Crossroads save carried Remember, Malcolm recognizes the voices. If Forget, Imani supplies the missing context. If Cross, G's radio supplies Malcolm's first brief appearance from the alternate city."
    },
    {
     "k": "line",
     "who": "G, OVER RADIO",
     "text": "You're looking for a door. You're assuming it's attached to a wall."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "What else could it be attached to?"
    },
    {
     "k": "line",
     "who": "G",
     "text": "A promise."
    }
   ],
   "csv": {
    "Act": "I",
    "Title": "The Recording That Survived",
    "Map anchor": "Crossroads and 19th Street",
    "Playable character": "Malcolm",
    "Cinematic camera": "Aerial descent; sedan tracking; reflection rack focus",
    "Playable objective": "Recover recording; isolate signals; contact G",
    "Continuity outcome": "Crossroads save-state acknowledged"
   }
  },
  {
   "act": "II",
   "actTitle": "THE STREET THAT ANSWERED BACK",
   "level": null,
   "title": "THE STREET THAT ANSWERED BACK",
   "beats": [
    {
     "k": "place",
     "text": "EXT. 31ST STREET AND TROOST AVENUE — NIGHT"
    },
    {
     "k": "stage",
     "text": "Gabriel is waiting beneath a streetlight. Its reflection in a puddle shows a different sky."
    },
    {
     "k": "camera",
     "text": "Low street-level dolly shot through the reflection. Tilt upward to G. Hold on the street beyond him as an ordinary neighborhood and its supernatural counterpart alternate."
    },
    {
     "k": "line",
     "who": "G",
     "text": "Howard thought he could buy time. What he bought was a debt."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "What's underneath his estate?"
    },
    {
     "k": "line",
     "who": "G",
     "text": "Nothing that belongs there."
    },
    {
     "k": "stage",
     "text": "A passing city bus momentarily shows the names of missing people in place of its destination."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE — PLAY AS G"
    },
    {
     "k": "list",
     "items": [
      "Trace the first seal along Troost and the connected Armour Boulevard corridor.",
      "Follow repeating audio echoes rather than conventional waypoint markers.",
      "Use supernatural sight to distinguish false witnesses from real ones.",
      "Protect Malcolm as the mirrored street network temporarily changes.",
      "Recover a survey marker labeled SEAL 01."
     ]
    },
    {
     "k": "stage",
     "text": "A shadow crosses the road without a body. The streetlights extinguish in a wave. G anchors the player to the true street network by tuning the handheld radio."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Did it follow us from the Crossroads?"
    },
    {
     "k": "line",
     "who": "G",
     "text": "It was here before either one of us."
    },
    {
     "k": "stage",
     "text": "**CUT TO: EXT. PROSPECT AVENUE**"
    },
    {
     "k": "stage",
     "text": "Detective Holloway approaches with a folder of missing-person reports."
    },
    {
     "k": "line",
     "who": "HOLLOWAY",
     "text": "These addresses are real. The people are real. The dates keep changing."
    },
    {
     "k": "stage",
     "text": "The folder contains a sketch of a three-tower mansion."
    },
    {
     "k": "line",
     "who": "HOLLOWAY",
     "text": "I need to know who owns this place."
    }
   ],
   "csv": {
    "Act": "II",
    "Title": "The Street That Answered Back",
    "Map anchor": "31st and Troost; Armour corridor; Prospect",
    "Playable character": "Gabriel G",
    "Cinematic camera": "Low dolly; reflection tilt; shifting street wide shot",
    "Playable objective": "Trace seal one; expose false witnesses; protect Malcolm",
    "Continuity outcome": "Estate identified"
   }
  },
  {
   "act": "III",
   "actTitle": "INDEPENDENCE AVENUE",
   "level": null,
   "title": "INDEPENDENCE AVENUE",
   "beats": [
    {
     "k": "place",
     "text": "EXT. INDEPENDENCE AVENUE — PREDAWN"
    },
    {
     "k": "stage",
     "text": "A pharmacy with fictional signage sits on the block. Its owner, Ms. Odessa Carter, is preparing for the morning."
    },
    {
     "k": "camera",
     "text": "Wide establishing shot of the avenue. Follow Malcolm inside in a continuous shoulder-height tracking shot. Cut to a close-up of a package left on the counter."
    },
    {
     "k": "line",
     "who": "ODESSA",
     "text": "Howard asked me to keep these supplies here until somebody came for them."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Somebody with a name?"
    },
    {
     "k": "line",
     "who": "ODESSA",
     "text": "He said I'd know when the radio started talking by itself."
    },
    {
     "k": "stage",
     "text": "The radio activates."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Odessa. Get away from the back room."
    },
    {
     "k": "stage",
     "text": "The fluorescent lights dim. The stockroom's exterior wall appears as a limestone surface for several terrible seconds."
    },
    {
     "k": "line",
     "who": "ODESSA",
     "text": "I have worked in this building thirty years. There is no basement like that."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Identify the medicine, sealed water and emergency supplies that must remain at the pharmacy for the later rescue.",
      "Interview Odessa and recover Howard's written contingency instructions.",
      "Escort employees and customers away from the anomalous stockroom.",
      "Locate the second seal through the surrounding avenue map.",
      "Follow Holloway's investigation to a safe rendezvous without entering private properties."
     ]
    },
    {
     "k": "stage",
     "text": "The player sees an empty delivery cart move by itself across the stockroom."
    },
    {
     "k": "line",
     "who": "IMANI, OVER RADIO",
     "text": "Eight voices. One for each seal. If they all speak together—"
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Then don't let them."
    },
    {
     "k": "stage",
     "text": "Malcolm asks Howard where he is."
    },
    {
     "k": "stage",
     "text": "For the first time, Howard answers directly."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Home."
    }
   ],
   "csv": {
    "Act": "III",
    "Title": "Independence Avenue",
    "Map anchor": "Independence Avenue fictional pharmacy",
    "Playable character": "Malcolm",
    "Cinematic camera": "Avenue wide; continuous interior tracking; package close-up",
    "Playable objective": "Preserve supplies; interview Odessa; escort witnesses; locate second seal",
    "Continuity outcome": "Pharmacy rescue cache established"
   }
  },
  {
   "act": "IV",
   "actTitle": "THE MAN IN THE THREE TOWERS",
   "level": null,
   "title": "THE MAN IN THE THREE TOWERS",
   "beats": [
    {
     "k": "place",
     "text": "EXT. 95TH STREET CORRIDOR — FICTIONAL ESTATE APPROACH — DUSK"
    },
    {
     "k": "stage",
     "text": "Howard's estate emerges from the trees: three towers, pasture, barns, a waterfront porch and a fenced aviation area."
    },
    {
     "k": "camera",
     "text": "Vehicle-mounted shot along the public road network, then a wide reveal from the estate's fictional private approach. Drone-style exterior orbit establishes the grounds."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Malcolm had spent years asking whether ghosts needed a house. Howard had spent years learning what a house could demand of its owner."
    },
    {
     "k": "place",
     "text": "INT. ESTATE — WEST TOWER STUDY"
    },
    {
     "k": "stage",
     "text": "Howard stands over a large survey map. Elijah reenacts a past survey with photographs, documents and a physical model."
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "Eight chambers. All connected in some fashion. But this section was never on any survey we completed."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Where?"
    },
    {
     "k": "stage",
     "text": "Elijah points at a blank region marked with a circle."
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "The blank space."
    },
    {
     "k": "stage",
     "text": "Howard uncovers an older map containing the same markings."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Do the numbers change when you leave the room?"
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "No."
    },
    {
     "k": "stage",
     "text": "He looks down again."
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "They just did."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL — HOWARD"
    },
    {
     "k": "stage",
     "text": "The estate is explorable: mansion towers, stable, pastures, porch, fictional private roads and the aviation yard."
    },
    {
     "k": "list",
     "items": [
      "Walk the property with Elijah and Naomi.",
      "Inspect the livestock enclosures and confirm animal welfare.",
      "Check the estate cameras from Howard's study.",
      "Compare the underground model with the Blueback street atlas.",
      "Discover seals three and four are resonating beneath the estate.",
      "Record a radio warning for Malcolm."
     ]
    },
    {
     "k": "place",
     "text": "INT. ESTATE — EAST TOWER"
    },
    {
     "k": "stage",
     "text": "Naomi approaches a distressed goat with calm, careful movements. It inexplicably stops bleating whenever she looks at it."
    },
    {
     "k": "line",
     "who": "NAOMI",
     "text": "Howard, this isn't ordinary illness. I need to isolate this animal safely and get help."
    },
    {
     "k": "stage",
     "text": "From the adjacent empty stall, something speaks in Howard's voice."
    },
    {
     "k": "line",
     "who": "EMPTY STALL",
     "text": "You promised me."
    },
    {
     "k": "camera",
     "text": "Slow rack focus from Naomi to the dark passage behind the stall. No reveal of the creature."
    }
   ],
   "csv": {
    "Act": "IV",
    "Title": "The Man in the Three Towers",
    "Map anchor": "95th Street corridor fictional estate",
    "Playable character": "Howard",
    "Cinematic camera": "Vehicle tracking; estate aerial orbit; stall rack focus",
    "Playable objective": "Explore mansion; inspect livestock; compare maps; recover seals three and four",
    "Continuity outcome": "Estate and animal anomaly established"
   }
  },
  {
   "act": "V",
   "actTitle": "THE AGREEMENT",
   "level": null,
   "title": "THE AGREEMENT",
   "beats": [
    {
     "k": "place",
     "text": "INT. ESTATE — WATERFRONT PORCH — NIGHT"
    },
    {
     "k": "stage",
     "text": "Howard stands overlooking the water. The electric lights along the porch pulse in time with the Crossroads signal."
    },
    {
     "k": "stage",
     "text": "G steps out of the shadows."
    },
    {
     "k": "line",
     "who": "G",
     "text": "Tell them what you gave up."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "It wasn't supposed to come to this."
    },
    {
     "k": "line",
     "who": "G",
     "text": "It never is."
    },
    {
     "k": "camera",
     "text": "Profile two-shot with the water beyond them. Push slowly into Howard's face. Reflections show an earlier version of the conversation."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "There was a rescue. People were trapped. I thought I could get them out."
    },
    {
     "k": "line",
     "who": "G",
     "text": "At what cost?"
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Something I thought belonged to me alone."
    },
    {
     "k": "stage",
     "text": "Howard opens his journal. A line reads: HALF A SOUL."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "I made an agreement I didn't understand. I still mean to save whoever I can."
    },
    {
     "k": "stage",
     "text": "The Ninth Voice emerges from the water."
    },
    {
     "k": "line",
     "who": "NINTH VOICE",
     "text": "A promise does not disappear because you regret it."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE — FRACTURED MEMORY"
    },
    {
     "k": "stage",
     "text": "Players control Howard in an abstract recollection of the old bargain. The space is symbolic rather than a literal reconstruction."
    },
    {
     "k": "list",
     "items": [
      "Recover three conflicting memories.",
      "Protect the trapped voices from the Ninth Voice's interference.",
      "Identify which part of the bargain Howard actually remembers.",
      "Return to the estate before the fifth seal ruptures."
     ]
    },
    {
     "k": "stage",
     "text": "The player's choices change Howard's memories and narration, but not the established fact of the rescue bargain."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "I owe you. They don't."
    },
    {
     "k": "line",
     "who": "NINTH VOICE",
     "text": "Then why are so many of them here?"
    }
   ],
   "csv": {
    "Act": "V",
    "Title": "The Agreement",
    "Map anchor": "Fictional estate waterfront porch",
    "Playable character": "Howard",
    "Cinematic camera": "Profile two-shot; mirror reflection; slow character push-in",
    "Playable objective": "Recover bargain memories; stabilize fifth seal",
    "Continuity outcome": "Half-soul rescue bargain established"
   }
  },
  {
   "act": "VI",
   "actTitle": "THE FAMILIAR VOICES",
   "level": null,
   "title": "THE FAMILIAR VOICES",
   "beats": [
    {
     "k": "place",
     "text": "EXT. KANSAS CITY — NIGHT"
    },
    {
     "k": "stage",
     "text": "The signal spreads beyond the estate. Radios across the map begin receiving fragments of conversations that have not yet happened."
    },
    {
     "k": "camera",
     "text": "Aerial montage bounded to the game's world: Crossroads warehouses, Downtown and City Hall, River Market, West Bottoms, 18th and Vine, Prospect, Troost, Independence Avenue and an I-70 corridor."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "I'm tracking three synchronized disturbances. One of them moves whenever Howard moves."
    },
    {
     "k": "line",
     "who": "HOLLOWAY",
     "text": "Give me locations, not ghost stories."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "The locations are the ghost story."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE — OPEN-WORLD RESPONSE"
    },
    {
     "k": "stage",
     "text": "The player moves between currently available Kansas City districts using the shared atlas."
    },
    {
     "k": "list",
     "items": [
      "Collect transmissions at Crossroads and 18th and Vine.",
      "Reconcile contradictory witness accounts on Troost and Prospect.",
      "Recover the sixth seal's frequency near a fictional maintenance location.",
      "Prevent a false map overlay from diverting exposed witnesses into anomalous areas.",
      "Coordinate safe return routes to the pharmacy and the estate."
     ]
    },
    {
     "k": "place",
     "text": "EXT. FICTIONAL SERVICE ACCESS — NIGHT"
    },
    {
     "k": "stage",
     "text": "Elijah unlocks a surveyer's cabinet containing the original chamber plans."
    },
    {
     "k": "stage",
     "text": "The plan shows eight portals connected around one sealed, inaccessible central region."
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "That central chamber doesn't belong on this plan."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Could somebody have built it later?"
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "No. It looks like everybody else built around it."
    },
    {
     "k": "stage",
     "text": "A voice comes from the radio."
    },
    {
     "k": "line",
     "who": "NAOMI",
     "text": "Howard, some of the containment readings are failing. We need outside help."
    },
    {
     "k": "stage",
     "text": "Howard responds."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Keep everybody clear. I'm calling in the crews."
    }
   ],
   "csv": {
    "Act": "VI",
    "Title": "The Familiar Voices",
    "Map anchor": "Crossroads; downtown; River Market; West Bottoms; Vine; Troost; Prospect; Independence Avenue; I-70",
    "Playable character": "Malcolm and Howard",
    "Cinematic camera": "Aerial city montage; investigation close-ups",
    "Playable objective": "Recover transmissions; locate sixth seal; coordinate safe routes",
    "Continuity outcome": "Missing people and eighth-door threat linked"
   }
  },
  {
   "act": "VII",
   "actTitle": "THE EIGHTH DOOR",
   "level": null,
   "title": "THE EIGHTH DOOR",
   "beats": [
    {
     "k": "place",
     "text": "INT. FICTIONAL LIMESTONE COMPLEX — NIGHT"
    },
    {
     "k": "stage",
     "text": "The seventh seal has failed. The passage is partially flooded. Water echoes from a distant chamber."
    },
    {
     "k": "camera",
     "text": "Shoulder-height flashlight tracking. Reveal immense limestone walls through a wide lens. Cut to overhead environmental framing as the corridors begin shifting."
    },
    {
     "k": "stage",
     "text": "On a wall, eight symbols glow in sequence. Seven are darkened. The eighth offers a glimpse of the pharmacy's stockroom."
    },
    {
     "k": "stage",
     "text": "Howard and Elijah see an impossible silhouette in the distance."
    },
    {
     "k": "line",
     "who": "ELIJAH",
     "text": "There is no way the road above us fits this width."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Then stop measuring it like a road."
    },
    {
     "k": "stage",
     "text": "A radio transmitter beside the eighth seal broadcasts voices of trapped people."
    },
    {
     "k": "line",
     "who": "THE UNREMEMBERED",
     "text": "Open the door. Let them be remembered."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Who are you helping?"
    },
    {
     "k": "line",
     "who": "THE UNREMEMBERED",
     "text": "Whoever is left."
    },
    {
     "k": "cue",
     "text": "SURVIVAL SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Keep the portable radio functioning through signal interference.",
      "Find protective routes around rising groundwater and unstable geometry.",
      "Recover the eighth seal's control recording.",
      "Place the recovered evidence in an escape cache.",
      "Escort Elijah back to a designated safe zone."
     ]
    },
    {
     "k": "stage",
     "text": "The chamber shakes. The eighth door opens despite Howard's actions."
    },
    {
     "k": "stage",
     "text": "Beyond it is not another room. It is a deeper darkness with nine points of light."
    },
    {
     "k": "line",
     "who": "NINTH VOICE",
     "text": "Eight doors. Nine trials. Your debt is still unpaid."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Then I'll come back."
    },
    {
     "k": "camera",
     "text": "Extreme close-up of Howard's hand gripping the radio. Cut abruptly to black as the eighth door closes behind the escaping group."
    }
   ],
   "csv": {
    "Act": "VII",
    "Title": "The Eighth Door",
    "Map anchor": "Fictional limestone complex",
    "Playable character": "Howard",
    "Cinematic camera": "Flashlight shoulder tracking; wide cavern reveal; overhead corridors",
    "Playable objective": "Recover eighth seal recording; guide Elijah out; escape flood",
    "Continuity outcome": "Eight doors opened; ninth trial remains"
   }
  },
  {
   "act": "VIII",
   "actTitle": "THE LAST CALL",
   "level": null,
   "title": "THE LAST CALL",
   "beats": [
    {
     "k": "place",
     "text": "EXT. HOWARD'S ESTATE — DAWN"
    },
    {
     "k": "stage",
     "text": "Eight helicopters stand in the fictional aviation yard. Crews assemble under the morning sky. Naomi briefs responders on the animal welfare situation and restricted areas."
    },
    {
     "k": "stage",
     "text": "Water rolls through the estate's drainage channels. The livestock enclosure remains isolated. The mansion's three towers loom through the fog."
    },
    {
     "k": "camera",
     "text": "Slow aerial reveal over the estate. Track along the porch. Cut to Howard standing alone with his radio."
    },
    {
     "k": "line",
     "who": "NAOMI",
     "text": "We need those supplies. We need the missing people back."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "They're at the pharmacy on Independence Avenue."
    },
    {
     "k": "line",
     "who": "NAOMI",
     "text": "And the chambers?"
    },
    {
     "k": "stage",
     "text": "Howard does not answer."
    },
    {
     "k": "place",
     "text": "INT. CROSSROADS RADIO STUDIO"
    },
    {
     "k": "stage",
     "text": "Imani receives a final transmission."
    },
    {
     "k": "line",
     "who": "HOWARD, RECORDING",
     "text": "The eight doors are open. The rescue has to begin. I cannot guarantee what will be waiting inside."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "Howard, do you know what this means?"
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "It means I can't leave those people down there."
    },
    {
     "k": "stage",
     "text": "Malcolm speaks into the microphone."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Kansas City, if you're hearing this, you're not alone."
    },
    {
     "k": "cue",
     "text": "FINAL PLAYABLE SEQUENCE"
    },
    {
     "k": "stage",
     "text": "The player follows the shared Kansas City road atlas from the active mission area toward Independence Avenue. The route is dynamic; no new fictional street is added to the authoritative map."
    },
    {
     "k": "stage",
     "text": "During the journey, G speaks one last time."
    },
    {
     "k": "line",
     "who": "G, OVER RADIO",
     "text": "I told you Troost was a boundary. Howard found out what happens when you take a boundary with you."
    },
    {
     "k": "stage",
     "text": "The radio briefly goes silent."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Whoever you are, go to the pharmacy. Pick up the supplies. Keep your radio on. I'll help you find the people we're missing."
    },
    {
     "k": "camera",
     "text": "First-person viewpoint, fading into a wide exterior of the pharmacy. The door opens. A radio waits inside."
    },
    {
     "k": "stage",
     "text": "A clock ticks nine times."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Eight doors had opened beneath Kansas City. The ninth trial was about to begin."
    },
    {
     "k": "cue",
     "text": "CUT TO BLACK."
    }
   ],
   "csv": {
    "Act": "VIII",
    "Title": "The Last Call",
    "Map anchor": "Fictional estate and Independence Avenue",
    "Playable character": "Howard then player",
    "Cinematic camera": "Estate aerial; porch tracking; first-person arrival",
    "Playable objective": "Coordinate rescue; drive to pharmacy; receive Howard's instructions",
    "Continuity outcome": "Direct handoff to Slaughterhouse 9"
   }
  }
 ],
 "finale": [
  {
   "k": "title",
   "text": "SLAUGHTERHAUS 8"
  },
  {
   "k": "title",
   "text": "THE EIGHTH DOOR"
  },
  {
   "k": "cue",
   "text": "POST-CREDITS — CONTINUITY HANDOFF"
  },
  {
   "k": "stage",
   "text": "Howard sits at his estate desk. He opens a journal. Eight chapter markings are crossed through; the ninth page is blank."
  },
  {
   "k": "stage",
   "text": "The radio crackles."
  },
  {
   "k": "line",
   "who": "UNKNOWN PLAYER, OVER RADIO",
   "text": "Howard? I'm at the pharmacy."
  },
  {
   "k": "stage",
   "text": "Howard presses the transmit button."
  },
  {
   "k": "line",
   "who": "HOWARD",
   "text": "Good. Let's get you through this."
  },
  {
   "k": "stage",
   "text": "**TITLE REVEAL: SLAUGHTERHOUSE 9 — DEAD AIR**"
  },
  {
   "k": "stage",
   "text": "---"
  }
 ],
 "after": []
};
