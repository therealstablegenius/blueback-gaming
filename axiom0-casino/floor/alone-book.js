/** ALONE — Howard Rice's script, word for word, as game data. Made by tools/script-book.mjs from docs/scripts/alone/. Regenerate; do not retype. */
export const BOOK = {
 "title": "ALONE",
 "subtitle": "A Blueback Gaming psychological thriller",
 "lines": [
  "Nine-level adaptation of Howard Steven Rice Sr.'s original stage story"
 ],
 "about": {
  "intro": [
   "**Original story by Howard Steven Rice Sr. | Misfits Theater Company / Blueback Theater**",
   "The original plot is preserved: Daniel betrays Marcus; Marcus becomes paralyzed and can move one finger; Daniel becomes his caregiver; Lena tries to protect Marcus's voice; a technician recovers evidence; Aunt dies after learning the truth; lightning at her funeral reverses the brothers' conditions; Marcus collapses in the basement; Daniel's final single-finger gesture remains unresolved.",
   "The first, middle and final three levels correspond to the original three-act structure. All new missions and dialogue are adaptation proposals."
  ],
  "tagline": "The person who knows you best can become your greatest danger.",
  "genre": "Psychological horror, family betrayal, mystery, suspense, supernatural reversal.",
  "cast": "All Black.",
  "setting": "A fictional Kansas City family home and garage, accessible medical and care environments, and a fictional cemetery. Public travel uses the shared Blueback Kansas City street network; private interiors and narrative locations are game-specific."
 },
 "cast": [
  {
   "name": "Marcus Evans",
   "about": "a charismatic mechanic and motorcycle club member, played before and after a life-changing injury."
  },
  {
   "name": "Daniel Evans",
   "about": "Marcus's brother, educated and envious, whose desire for recognition turns into control."
  },
  {
   "name": "Lena Carter",
   "about": "Marcus's former love and a passionate advocate for his autonomy."
  },
  {
   "name": "Aunt",
   "about": "the brothers' family elder, who loves both but must face the truth."
  },
  {
   "name": "The Technician",
   "about": "a specialist restoring a damaged video recording."
  },
  {
   "name": "The Narrator",
   "about": "a voice that describes the spaces between what the characters say and what they mean."
  },
  {
   "name": "Additional motorcycle club members, neighbors, medical personnel and witnesses",
   "about": "all Black performers."
  }
 ],
 "notes": [
  "## Production notes",
  "- Original stage canon reconstructed in Rice-Story-Slate-Expanded.docx, pages 2–3: https://chatgpt.com/library?file_id=libfile_fde3_f-4531442d99f8819196665e8e680b1f6c_5b02d22908b48191bfdd13f99fffdb44&account_id=personal",
  "- The original recovered ending remains ambiguous. All new scene dialogue and player tasks are proposed adaptation.",
  "- Fully voice dialogue, narration and optional descriptive audio. Use subtitles and a switch-accessible communication mode. Provide adjustable camera motion and flashing.",
  "- Do not implement actionable sabotage or methods of poisoning. Keep the accident and evidence non-operational.",
  "- The full manuscript was not recovered; this is a game adaptation of the available treatment. No executable, asset pack, narration recording or deployment is included."
 ],
 "chapters": [
  {
   "act": "I",
   "actTitle": "GENESIS AND BETRAYAL",
   "level": 1,
   "title": "THE BROTHER EVERYBODY KNOWS",
   "beats": [
    {
     "k": "place",
     "text": "EXT. KANSAS CITY — EVENING"
    },
    {
     "k": "stage",
     "text": "A motorcycle club passes through the fictional story route on public roads. Marcus rolls into a fictional garage as neighbors greet him."
    },
    {
     "k": "camera",
     "text": "Wide skyline reveal, follow-camera behind the motorcycle, then a continuous dolly into the garage."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Marcus always knew somebody. Daniel knew things. For years, they both believed their own way of being known was enough."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "You know what I like about this job? Somebody brings you a problem and you send them home with a solution."
    },
    {
     "k": "stage",
     "text": "Daniel watches another customer embrace his brother."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "Must be nice."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "Come on. There's room for two of us in here."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL — MARCUS"
    },
    {
     "k": "list",
     "items": [
      "Ride a fictional, checkpoint-based route between the garage and neighborhood.",
      "Complete a light mechanical diagnosis minigame.",
      "Help three customers and meet Lena.",
      "Visit Aunt and listen to the brothers' family history."
     ]
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "You talk to strangers like you grew up with them."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "Maybe everybody's a stranger you haven't given a chance yet."
    },
    {
     "k": "camera",
     "text": "Hold on Daniel, apart from the laughter. His face is unreadable."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Brotherhood and neighborhood trust established."
    }
   ],
   "csv": {
    "Act": "I",
    "Level": "1",
    "Title": "The Brother Everybody Knows",
    "Map anchor": "Kansas City fictional garage and public street tiles",
    "Playable character": "Marcus",
    "Camera": "Motorcycle follow; skyline reveal; dolly",
    "Gameplay": "Ride; diagnose; meet the family",
    "Story outcome": "Establish Marcus and Daniel"
   }
  },
  {
   "act": "I",
   "actTitle": "GENESIS AND BETRAYAL",
   "level": 2,
   "title": "ONE TAP FOR YES",
   "beats": [
    {
     "k": "place",
     "text": "INT. FAMILY LIVING ROOM — NIGHT"
    },
    {
     "k": "stage",
     "text": "Marcus and Daniel sit with Aunt. Their teasing gives way to talk of childhood games."
    },
    {
     "k": "line",
     "who": "AUNT",
     "text": "When your mama was asleep, y'all used to communicate by tapping on the wall."
    },
    {
     "k": "stage",
     "text": "Marcus taps once."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "Yes."
    },
    {
     "k": "stage",
     "text": "He taps twice."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "No."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "Still remember that?"
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "How you forget your own brother?"
    },
    {
     "k": "camera",
     "text": "Extreme close-up of the two hands on opposite sides of a table. Echo the tap against the garage's workbench."
    },
    {
     "k": "cue",
     "text": "PLAYABLE SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Collect family photographs, listen to childhood memories and choose Marcus's responses.",
      "Visit Lena and Daniel in separate conversation scenes.",
      "Learn the one-finger communication system.",
      "Recognize subtle shifts in Daniel's dialogue without assigning criminal guilt based on personality alone."
     ]
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "The smallest language in their house would become the only one Marcus had left."
    },
    {
     "k": "stage",
     "text": "Daniel watches Marcus leave for the garage."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "The shared communication code is established."
    }
   ],
   "csv": {
    "Act": "I",
    "Level": "2",
    "Title": "One Tap for Yes",
    "Map anchor": "Fictional family home",
    "Playable character": "Marcus",
    "Camera": "Hand close-up; family two-shot",
    "Gameplay": "Memories; dialogue; communication tutorial",
    "Story outcome": "Tap code established"
   }
  },
  {
   "act": "I",
   "actTitle": "GENESIS AND BETRAYAL",
   "level": 3,
   "title": "THE BASEMENT",
   "beats": [
    {
     "k": "place",
     "text": "INT. FICTIONAL FAMILY BASEMENT — NIGHT"
    },
    {
     "k": "stage",
     "text": "Marcus returns home. The room looks ordinary. Something is wrong."
    },
    {
     "k": "camera",
     "text": "A slow shoulder-height descent. Ambient sound gradually becomes muffled. Do not show details of how a safety system was compromised."
    },
    {
     "k": "stage",
     "text": "Marcus grows weak and collapses. The screen fades. Time passes in an impressionistic sequence; emergency personnel arrive."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "The accident that everybody thought had happened by chance was not the whole story."
    },
    {
     "k": "place",
     "text": "INT. MEDICAL ROOM — LATER"
    },
    {
     "k": "stage",
     "text": "Marcus wakes up. His movement is profoundly limited, but he can move one finger."
    },
    {
     "k": "stage",
     "text": "Daniel sits beside him."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "Don't worry. I'll take care of everything."
    },
    {
     "k": "stage",
     "text": "Marcus attempts to speak, then taps once."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "That's right. You trust me."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL — MARCUS"
    },
    {
     "k": "list",
     "items": [
      "Learn accessible one-finger, gaze and switch-style interaction mechanics.",
      "Select yes/no responses with extended timing and optional assistance.",
      "Signal awareness to a care professional.",
      "Recognize the difference between Marcus's choice and another person's interpretation."
     ]
    },
    {
     "k": "stage",
     "text": "Do not score or dramatize disability as moral punishment. Marcus remains a person with agency, preferences and relationships."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Marcus survives; Daniel becomes his caregiver."
    }
   ],
   "csv": {
    "Act": "I",
    "Level": "3",
    "Title": "The Basement",
    "Map anchor": "Fictional home and medical room",
    "Playable character": "Marcus",
    "Camera": "Shoulder descent; fade; bedside view",
    "Gameplay": "Accessible one-finger interaction",
    "Story outcome": "Injury and caregiver transition"
   }
  },
  {
   "act": "II",
   "actTitle": "REVELATIONS AND RUIN",
   "level": 4,
   "title": "THE ROOM THAT ISN'T YOURS",
   "beats": [
    {
     "k": "place",
     "text": "INT. MARCUS'S BEDROOM — DAY"
    },
    {
     "k": "stage",
     "text": "Visitors have stopped coming as often. Daniel reorganizes the room."
    },
    {
     "k": "camera",
     "text": "Marcus's visual perspective from the chair, with an optional comfortable fixed-camera view. Daniel occasionally blocks the scene."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "Marcus, do you want me to stay?"
    },
    {
     "k": "stage",
     "text": "Daniel answers before Marcus can respond."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "He gets tired."
    },
    {
     "k": "stage",
     "text": "Lena waits."
    },
    {
     "k": "stage",
     "text": "Marcus taps once."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "Then I'll stay."
    },
    {
     "k": "cue",
     "text": "GAMEPLAY"
    },
    {
     "k": "list",
     "items": [
      "Choose Marcus's responses directly rather than letting another character interpret them.",
      "Notice changes to the room, missing objects and contradictions in conversation.",
      "Keep a private record of Marcus's own choices through assisted communication.",
      "Ask appropriate care staff for an independent conversation."
     ]
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Everybody had something to say about Marcus. Few people waited long enough to hear him."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Marcus's testimony journal unlocked."
    }
   ],
   "csv": {
    "Act": "II",
    "Level": "4",
    "Title": "The Room That Isn't Yours",
    "Map anchor": "Fictional bedroom",
    "Playable character": "Marcus",
    "Camera": "Fixed chair-level perspective",
    "Gameplay": "Communicate; observe; journal",
    "Story outcome": "Agency and testimony journal"
   }
  },
  {
   "act": "II",
   "actTitle": "REVELATIONS AND RUIN",
   "level": 5,
   "title": "ONE FINGER",
   "beats": [
    {
     "k": "place",
     "text": "INT. FAMILY HOME — EVENING"
    },
    {
     "k": "stage",
     "text": "Lena arrives with documents related to ensuring Marcus's decisions are respected. The exact legal procedures are fictional and should be reviewed before production."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "He wants you to leave."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "That what you asked him?"
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "I know my brother."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "Marcus, you want me to leave?"
    },
    {
     "k": "stage",
     "text": "Silence. Daniel walks toward the door."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "Marcus, you want Daniel to leave?"
    },
    {
     "k": "stage",
     "text": "One tap."
    },
    {
     "k": "stage",
     "text": "Daniel keeps his hand on the doorknob."
    },
    {
     "k": "camera",
     "text": "Close on Marcus's finger; then hold a wide three-shot so the player's choice is visible."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL — LENA AND MARCUS"
    },
    {
     "k": "list",
     "items": [
      "Offer Marcus choices in an accessible, unhurried interface.",
      "Cross-check contradictory statements against Marcus's testimony journal.",
      "Arrange independent support rather than forcing a particular answer.",
      "Locate a possible surviving recording from the night of the accident."
     ]
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Independent investigation unlocked."
    }
   ],
   "csv": {
    "Act": "II",
    "Level": "5",
    "Title": "One Finger",
    "Map anchor": "Fictional family home",
    "Playable character": "Lena and Marcus",
    "Camera": "Finger macro; wide three-shot",
    "Gameplay": "Independent communication; gather clues",
    "Story outcome": "Investigation unlocked"
   }
  },
  {
   "act": "II",
   "actTitle": "REVELATIONS AND RUIN",
   "level": 6,
   "title": "THE RESTORED FRAME",
   "beats": [
    {
     "k": "place",
     "text": "INT. TECHNICIAN'S FICTIONAL WORKSHOP — NIGHT"
    },
    {
     "k": "stage",
     "text": "Lena watches a damaged family recording being restored. The technician pauses on a frame that suggests the accident was deliberate."
    },
    {
     "k": "camera",
     "text": "Over-the-shoulder view of the monitor. Keep the incriminating evidence abstract and non-operational: a timestamp, Daniel's presence and a contradiction in his account, not a detailed depiction of sabotage."
    },
    {
     "k": "line",
     "who": "TECHNICIAN",
     "text": "There's more here than he told you."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "Can you prove who was there?"
    },
    {
     "k": "line",
     "who": "TECHNICIAN",
     "text": "I can recover what the camera saw. We have to be careful about what it means."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Piece together three abstract video fragments.",
      "Synchronize timestamps and compare them with Marcus's journal.",
      "Save an evidence copy through an in-game forensic interface.",
      "Drive Lena along an approved fictional route to Aunt's home.",
      "Present the evidence without fabricating what it cannot establish."
     ]
    },
    {
     "k": "stage",
     "text": "Aunt looks at both brothers in an old photograph."
    },
    {
     "k": "line",
     "who": "AUNT",
     "text": "My babies."
    },
    {
     "k": "stage",
     "text": "She is overcome. Later, she dies after becoming critically unwell. No medical mechanism is claimed as fact."
    },
    {
     "k": "line",
     "who": "DANIEL",
     "text": "I didn't want this."
    },
    {
     "k": "line",
     "who": "LENA",
     "text": "What did you want?"
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Recovered evidence and the family rupture."
    }
   ],
   "csv": {
    "Act": "II",
    "Level": "6",
    "Title": "The Restored Frame",
    "Map anchor": "Fictional workshop and Aunt's home",
    "Playable character": "Lena",
    "Camera": "Monitor OTS; evidence close-up",
    "Gameplay": "Restore video; compare evidence; drive",
    "Story outcome": "Betrayal revealed and Aunt dies"
   }
  },
  {
   "act": "III",
   "actTitle": "REVERSAL AND POETIC JUSTICE",
   "level": 7,
   "title": "THE FUNERAL",
   "beats": [
    {
     "k": "place",
     "text": "EXT. FICTIONAL CEMETERY — STORM"
    },
    {
     "k": "stage",
     "text": "Aunt's funeral begins. Marcus is present with support. Daniel stands nearby."
    },
    {
     "k": "camera",
     "text": "Wide cemetery scene, slow walk behind the family, then close-up of the two brothers in the rain."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "There are things a family buries and things that refuse to stay buried."
    },
    {
     "k": "stage",
     "text": "Lightning fills the frame. A reduced-flash version uses a white fade and thunder caption."
    },
    {
     "k": "stage",
     "text": "When the image returns, Marcus is standing. Daniel cannot move."
    },
    {
     "k": "stage",
     "text": "The scene does not imply that real paralysis is cured by lightning: this is explicitly supernatural fiction."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "Daniel?"
    },
    {
     "k": "stage",
     "text": "Daniel moves one finger."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Play Marcus in a disorienting dreamlike transition.",
      "Help other mourners reach shelter through cinematic weather.",
      "Signal emergency support for Daniel.",
      "Hear the first distorted echo of the brothers' old tapping code."
     ]
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "The impossible reversal."
    }
   ],
   "csv": {
    "Act": "III",
    "Level": "7",
    "Title": "The Funeral",
    "Map anchor": "Fictional cemetery",
    "Playable character": "Marcus",
    "Camera": "Rain wide; reduced-flash effect",
    "Gameplay": "Dreamlike transition; assist mourners",
    "Story outcome": "Supernatural reversal"
   }
  },
  {
   "act": "III",
   "actTitle": "REVERSAL AND POETIC JUSTICE",
   "level": 8,
   "title": "THE HOUSE REMEMBERS",
   "beats": [
    {
     "k": "place",
     "text": "INT. FAMILY HOME — NIGHT"
    },
    {
     "k": "stage",
     "text": "Marcus returns to the house. Old tools, photographs and the chair remain exactly where Daniel left them."
    },
    {
     "k": "camera",
     "text": "Mirror Level 4's fixed viewpoint, but with Marcus now standing. Reverse the direction of the earlier camera movement."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "You told everybody you knew what I wanted."
    },
    {
     "k": "stage",
     "text": "Daniel taps."
    },
    {
     "k": "stage",
     "text": "The player chooses whether Marcus waits long enough to understand. Neither choice is framed as an automatic moral victory."
    },
    {
     "k": "cue",
     "text": "PLAYABLE SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Explore the home as memories overlay present rooms.",
      "Assemble what Marcus knew, what Lena recovered and what Daniel withheld.",
      "Visit the basement threshold.",
      "Decide whether Marcus calls Lena and leaves, or continues into the memory sequence."
     ]
    },
    {
     "k": "stage",
     "text": "All paths converge on the original unsettling finale as a symbolic, supernatural scene."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Getting your body back doesn't mean you get your old life back."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "The truth is assembled; the final basement memory unlocked."
    }
   ],
   "csv": {
    "Act": "III",
    "Level": "8",
    "Title": "The House Remembers",
    "Map anchor": "Fictional family home",
    "Playable character": "Marcus",
    "Camera": "Reversed chair perspective; memory overlay",
    "Gameplay": "Reassemble events; select responses",
    "Story outcome": "Final confrontation"
   }
  },
  {
   "act": "III",
   "actTitle": "REVERSAL AND POETIC JUSTICE",
   "level": 9,
   "title": "ALONE",
   "beats": [
    {
     "k": "place",
     "text": "INT. BASEMENT — DARK"
    },
    {
     "k": "stage",
     "text": "Marcus enters the basement. The familiar room begins reproducing his fragmented memories of the earlier collapse. Sound dulls and the image narrows."
    },
    {
     "k": "camera",
     "text": "Slow fixed-point push-in. Fade as Marcus collapses. Do not show any repeatable mechanism of injury."
    },
    {
     "k": "stage",
     "text": "Daniel is nearby, unable to move except for one finger."
    },
    {
     "k": "stage",
     "text": "Marcus hears a tap."
    },
    {
     "k": "stage",
     "text": "One."
    },
    {
     "k": "stage",
     "text": "He cannot tell where it came from."
    },
    {
     "k": "cue",
     "text": "PLAYER INTERACTION"
    },
    {
     "k": "stage",
     "text": "The player may choose to listen, call out or attempt to signal for help. The final cut preserves ambiguity; no outcome makes a disability a punishment or treats abuse as justice."
    },
    {
     "k": "line",
     "who": "MARCUS",
     "text": "Daniel?"
    },
    {
     "k": "stage",
     "text": "Daniel reaches one finger toward him."
    },
    {
     "k": "camera",
     "text": "Tight macro shot, holding before the gesture completes. The only sound is the soft scrape of a chair."
    },
    {
     "k": "cue",
     "text": "CUT TO BLACK."
    },
    {
     "k": "stage",
     "text": "One tap."
    },
    {
     "k": "stage",
     "text": "**TITLE: ALONE**"
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "The question was never whether he could hear his brother. It was whether he would listen."
    }
   ],
   "csv": {
    "Act": "III",
    "Level": "9",
    "Title": "Alone",
    "Map anchor": "Fictional basement",
    "Playable character": "Marcus and Daniel",
    "Camera": "Fixed push; macro finger",
    "Gameplay": "Listen; signal; contextual interaction",
    "Story outcome": "Original ambiguous ending"
   }
  }
 ],
 "finale": [],
 "after": []
};
