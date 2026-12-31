/** CROSSROADS: The Ninth Frequency, by Howard Rice: his game script, word for word, as data.
 * Made by tools from CROSSROADS-The-Ninth-Frequency.md and Scene-Camera-Breakdown.csv. Do not retype; regenerate.
 * k: place (scene heading), stage (what happens), camera (his camera note), line (who says it), cue (PLAYER CONTROL, ACTION SEQUENCE, CUT TO),
 * list (what the player must do), choice (Remember, Forget, Cross), title. */
export const BOOK = {
 "title": "CROSSROADS: The Ninth Frequency",
 "subtitle": "A Blueback Gaming supernatural mystery",
 "note": "Written for an all-Black cast. Set in Kansas City, Missouri. Game II of the anthology, leading into G in Yo Troost and Slaughterhouse 9.",
 "genre": "Supernatural mystery, psychological horror, urban exploration.",
 "setting": "Open-world Kansas City, using the shared Blueback street maps throughout the game.",
 "tagline": "Every street remembers something.",
 "cast": [
  {
   "name": "Malcolm Reed, 44",
   "about": "Host of Crossroads Radio and investigator of unexplained phenomena."
  },
  {
   "name": "Imani Cross, 32",
   "about": "Audio engineer who discovers voices hidden inside ordinary recordings."
  },
  {
   "name": "Gabriel \"G\" Freeman, 38",
   "about": "A mysterious Troost Avenue resident who knows the city's supernatural boundaries."
  },
  {
   "name": "Detective Denise Holloway, 49",
   "about": "An investigator haunted by an unsolved disappearance."
  },
  {
   "name": "Mother Evelyn, 74",
   "about": "Keeper of generations of Kansas City oral history."
  },
  {
   "name": "Isaiah Banks, 27",
   "about": "A documentary filmmaker whose camera captures things invisible to the human eye."
  },
  {
   "name": "Howard",
   "about": "A mysterious recurring figure communicating through the radio."
  },
  {
   "name": "The Unremembered",
   "about": "A supernatural consciousness composed of forgotten memories."
  }
 ],
 "acts": [
  {
   "roman": "I",
   "title": "Dead Air",
   "beats": [
    {
     "k": "place",
     "text": "EXT. CROSSROADS DISTRICT — NIGHT"
    },
    {
     "k": "stage",
     "text": "Rain falls over Kansas City. Cars pass through intersections. People leave restaurants and galleries. In the distance, a train moves slowly through the darkness."
    },
    {
     "k": "camera",
     "text": "Aerial establishing shot above downtown. Descend between buildings toward 19th Street, transitioning into a street-level tracking shot."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Kansas City has two maps. One tells you where the streets are. The other tells you what happened on them. Most people spend their entire lives traveling the first, never realizing the second exists."
    },
    {
     "k": "place",
     "text": "INT. CROSSROADS RADIO STUDIO"
    },
    {
     "k": "stage",
     "text": "Malcolm sits behind his microphone. Imani monitors the soundboard."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Good evening, Kansas City. Tonight we're discussing the things we hear when nobody else is listening."
    },
    {
     "k": "stage",
     "text": "The telephone rings."
    },
    {
     "k": "line",
     "who": "CALLER",
     "text": "Malcolm, I need you to come outside."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Who is this?"
    },
    {
     "k": "line",
     "who": "CALLER",
     "text": "You know who I am. You buried me."
    },
    {
     "k": "stage",
     "text": "The telephone disconnects."
    },
    {
     "k": "stage",
     "text": "Imani removes her headphones."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "Malcolm, that call came from inside this building."
    },
    {
     "k": "stage",
     "text": "The studio clock stops."
    },
    {
     "k": "camera",
     "text": "Extreme close-up of the soundboard. Every audio channel becomes active simultaneously."
    },
    {
     "k": "stage",
     "text": "A voice emerges from the speakers."
    },
    {
     "k": "line",
     "who": "UNKNOWN VOICE",
     "text": "Find G. Go to Troost."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL ENABLED"
    },
    {
     "k": "list",
     "items": [
      "Search the recording studio.",
      "Recover the mysterious recording.",
      "Follow a moving shadow into the Crossroads streets.",
      "Locate the source using a handheld frequency detector."
     ]
    },
    {
     "k": "stage",
     "text": "The shadow disappears at an intersection. Every traffic signal turns red."
    }
   ],
   "anchor": "Crossroads and 19th Street",
   "camera": "Aerial descent; street tracking; soundboard close-up",
   "play": "Search studio; recover recording; track shadow; scan frequency",
   "leadsTo": "Find G"
  },
  {
   "roman": "II",
   "title": "The Man in the Photograph",
   "beats": [
    {
     "k": "place",
     "text": "INT. ABANDONED PHOTOGRAPHY GALLERY — CROSSROADS"
    },
    {
     "k": "stage",
     "text": "Malcolm and Isaiah enter a fictional gallery near 18th Street."
    },
    {
     "k": "stage",
     "text": "Hundreds of photographs cover the walls."
    },
    {
     "k": "stage",
     "text": "Isaiah illuminates a photograph marked 1956."
    },
    {
     "k": "stage",
     "text": "Malcolm is standing in it."
    },
    {
     "k": "line",
     "who": "ISAIAH",
     "text": "Tell me that's your grandfather."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "My grandfather never had this scar."
    },
    {
     "k": "stage",
     "text": "Malcolm touches his forehead."
    },
    {
     "k": "camera",
     "text": "Slow push toward the photograph. The photographed Malcolm turns his head and looks directly at the player."
    },
    {
     "k": "stage",
     "text": "The gallery doors slam shut."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "stage",
     "text": "Photographs fall from the walls. Figures emerge from their frames, moving only when the player looks away."
    },
    {
     "k": "stage",
     "text": "The player must:"
    },
    {
     "k": "list",
     "items": [
      "Navigate the gallery using intermittent camera flashes.",
      "Recover three photographs.",
      "Rescue Isaiah.",
      "Escape through the rear exhibition corridor."
     ]
    },
    {
     "k": "stage",
     "text": "Outside, Isaiah checks his camera."
    },
    {
     "k": "stage",
     "text": "The footage shows Malcolm entering the gallery alone."
    },
    {
     "k": "line",
     "who": "ISAIAH",
     "text": "How come I'm not in the video?"
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "That was the first time Malcolm questioned whether the people traveling beside him were actually alive."
    }
   ],
   "anchor": "Crossroads near 18th Street",
   "camera": "Slow push-in; unsettling photograph reveal",
   "play": "Navigate gallery; retrieve three photos; rescue Isaiah; escape",
   "leadsTo": "Missing person evidence"
  },
  {
   "roman": "III",
   "title": "Echoes of 18th and Vine",
   "beats": [
    {
     "k": "place",
     "text": "EXT. 18TH AND VINE — NIGHT"
    },
    {
     "k": "stage",
     "text": "Malcolm drives east from the Crossroads through the shared Kansas City road network."
    },
    {
     "k": "stage",
     "text": "The dashboard radio begins playing an unexplained broadcast."
    },
    {
     "k": "line",
     "who": "RADIO ANNOUNCER",
     "text": "Welcome back, Malcolm. We've been waiting since 1956."
    },
    {
     "k": "camera",
     "text": "Hood-mounted driving camera, followed by a wide shot of the historic district."
    },
    {
     "k": "stage",
     "text": "For several seconds, modern Kansas City transforms into a historical version of itself."
    },
    {
     "k": "stage",
     "text": "Vehicles change. Buildings appear younger. Pedestrians wear period clothing."
    },
    {
     "k": "stage",
     "text": "A fictional jazz club glows with warm light."
    },
    {
     "k": "place",
     "text": "INT. JAZZ CLUB"
    },
    {
     "k": "stage",
     "text": "Mother Evelyn sits alone at a table."
    },
    {
     "k": "line",
     "who": "MOTHER EVELYN",
     "text": "You think the dead haunt the living. Sometimes it's the living who won't let the dead rest."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "What happened to this city?"
    },
    {
     "k": "line",
     "who": "MOTHER EVELYN",
     "text": "Nothing it hasn't survived before. But somebody has been collecting what it lost."
    },
    {
     "k": "stage",
     "text": "She hands him a brass key engraved with the number nine."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "stage",
     "text": "The player must move between present-day and historical versions of the district, reconstructing a missing person's final memories."
    },
    {
     "k": "stage",
     "text": "Each recovered memory reveals another piece of a hidden street map."
    }
   ],
   "anchor": "18th and Vine",
   "camera": "Hood-mounted driving camera; district wide shot",
   "play": "Switch between historical and modern layers; recover memories",
   "leadsTo": "Brass key nine"
  },
  {
   "roman": "IV",
   "title": "G in Yo Troost",
   "beats": [
    {
     "k": "place",
     "text": "EXT. 31ST STREET AND TROOST AVENUE — NIGHT"
    },
    {
     "k": "stage",
     "text": "Malcolm arrives at the intersection."
    },
    {
     "k": "stage",
     "text": "Gabriel stands underneath a flickering streetlight."
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "You took your time."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Who are you?"
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "Everybody calls me G."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "What does the G stand for?"
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "Depends which side of the street you're standing on."
    },
    {
     "k": "camera",
     "text": "Low-angle shot of Gabriel. Behind him, his shadow stretches impossibly across the entire intersection."
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "Troost ain't just a street, brother. It's a boundary. Some folks cross it without ever realizing they crossed into something else."
    },
    {
     "k": "stage",
     "text": "Gabriel steps into the roadway."
    },
    {
     "k": "stage",
     "text": "The buildings on both sides change appearance."
    },
    {
     "k": "cue",
     "text": "PLAYER CONTROL ENABLED — GABRIEL"
    },
    {
     "k": "stage",
     "text": "For the first time, the player controls G."
    },
    {
     "k": "stage",
     "text": "His abilities include:"
    },
    {
     "k": "list",
     "items": [
      "Seeing supernatural disturbances.",
      "Entering residual memories.",
      "Detecting false versions of people.",
      "Crossing between parallel versions of Kansas City."
     ]
    },
    {
     "k": "stage",
     "text": "The player follows Troost south toward Armour Boulevard, 39th Street and surrounding neighborhoods."
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "Whatever you do, Malcolm, don't follow somebody just because they have a familiar face."
    },
    {
     "k": "stage",
     "text": "A woman calls Malcolm's name from behind him."
    },
    {
     "k": "stage",
     "text": "It is his deceased mother."
    }
   ],
   "anchor": "31st and Troost; Armour Boulevard; 39th Street",
   "camera": "Low-angle character reveal; street transformation",
   "play": "Play Gabriel; detect disturbances; cross realities",
   "leadsTo": "Malcolm's mother appears"
  },
  {
   "roman": "V",
   "title": "The Other Kansas City",
   "beats": [
    {
     "k": "place",
     "text": "EXT. DOWNTOWN KANSAS CITY — NIGHT"
    },
    {
     "k": "stage",
     "text": "The city's GPS begins displaying two incompatible road networks."
    },
    {
     "k": "stage",
     "text": "Malcolm's navigation screen shows streets that do not exist."
    },
    {
     "k": "line",
     "who": "IMANI, OVER RADIO",
     "text": "I'm looking at your coordinates. You're moving, but according to the map you're inside another building."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "I'm standing in the middle of the street."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "Which street?"
    },
    {
     "k": "stage",
     "text": "Malcolm looks at the street sign."
    },
    {
     "k": "stage",
     "text": "His own name is written on it."
    },
    {
     "k": "camera",
     "text": "Continuous 360-degree orbit as the environment transforms around the player."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "stage",
     "text": "The player travels through interconnected environments:"
    },
    {
     "k": "list",
     "items": [
      "Crossroads.",
      "Downtown and City Hall.",
      "West Bottoms.",
      "River Market.",
      "Southwest Boulevard.",
      "Troost Avenue.",
      "Prospect Avenue.",
      "Independence Avenue.",
      "I-70 and connecting corridors."
     ]
    },
    {
     "k": "stage",
     "text": "Every district contains supernatural incidents, hidden witnesses and recorded stories."
    },
    {
     "k": "stage",
     "text": "The real map remains the geographic foundation, while the supernatural layer changes buildings, lighting, traffic, weather and encounters."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "The city wasn't changing its streets. It was changing the memories attached to them."
    }
   ],
   "anchor": "Crossroads; downtown; West Bottoms; River Market; Southwest Boulevard; Troost; Prospect; Independence Avenue; I-70",
   "camera": "Continuous 360-degree orbit; driving and street-level cameras",
   "play": "Explore shared map; investigate anomalies; gather witness recordings",
   "leadsTo": "Memory map revelation"
  },
  {
   "roman": "VI",
   "title": "Everybody Knows Your Name",
   "beats": [
    {
     "k": "place",
     "text": "EXT. PROSPECT AVENUE — PREDAWN"
    },
    {
     "k": "stage",
     "text": "Malcolm discovers that every person he encounters knows his name."
    },
    {
     "k": "stage",
     "text": "A bus driver greets him."
    },
    {
     "k": "stage",
     "text": "A woman standing outside her home recognizes him."
    },
    {
     "k": "stage",
     "text": "A stranger approaches and hands him a photograph of a funeral."
    },
    {
     "k": "stage",
     "text": "It is Malcolm's funeral."
    },
    {
     "k": "stage",
     "text": "Detective Holloway arrives."
    },
    {
     "k": "line",
     "who": "HOLLOWAY",
     "text": "I've been investigating your disappearance for twenty-three years."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "I'm standing right here."
    },
    {
     "k": "line",
     "who": "HOLLOWAY",
     "text": "So was the last version of you."
    },
    {
     "k": "camera",
     "text": "Tight handheld close-up, gradually introducing a tilted horizon as Malcolm loses his sense of reality."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "stage",
     "text": "The player must investigate nine witnesses scattered across the city."
    },
    {
     "k": "stage",
     "text": "Some offer truthful memories. Others provide fabricated histories designed to alter the player's identity."
    },
    {
     "k": "stage",
     "text": "Player choices determine which memories become permanent."
    },
    {
     "k": "stage",
     "text": "Gabriel's voice emerges through the radio."
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "Quit asking who remembers you. Start asking who benefits if you forget yourself."
    }
   ],
   "anchor": "Prospect Avenue and connected streets",
   "camera": "Handheld close-up; tilted horizon",
   "play": "Interview nine witnesses; distinguish authentic and false memories",
   "leadsTo": "Identity crisis"
  },
  {
   "roman": "VII",
   "title": "The Voice Beneath the City",
   "beats": [
    {
     "k": "place",
     "text": "INT. UNDERGROUND CHAMBER — NIGHT"
    },
    {
     "k": "stage",
     "text": "Malcolm discovers a fictional limestone chamber beneath the city."
    },
    {
     "k": "stage",
     "text": "Hundreds of radios are broadcasting simultaneously."
    },
    {
     "k": "stage",
     "text": "Each radio contains the voice of a missing person."
    },
    {
     "k": "line",
     "who": "HOWARD, OVER RADIO",
     "text": "You finally found it."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Who are you?"
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Someone who made a terrible agreement a long time ago."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "With what?"
    },
    {
     "k": "stage",
     "text": "The radios fall silent."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "With something that understood the value of a human soul."
    },
    {
     "k": "stage",
     "text": "A massive shape moves behind the limestone walls."
    },
    {
     "k": "stage",
     "text": "The Unremembered speaks using thousands of overlapping voices."
    },
    {
     "k": "line",
     "who": "THE UNREMEMBERED",
     "text": "I am everything this city has forgotten."
    },
    {
     "k": "cue",
     "text": "ACTION SEQUENCE"
    },
    {
     "k": "list",
     "items": [
      "Restore power to the chamber.",
      "Decode seven intercepted transmissions.",
      "Navigate shifting limestone corridors.",
      "Rescue trapped memories.",
      "Escape as groundwater begins flooding the chamber."
     ]
    },
    {
     "k": "stage",
     "text": "Howard provides directions over the radio."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Remember this place. There are eight chambers you haven't seen yet."
    }
   ],
   "anchor": "Fictional limestone chamber",
   "camera": "Close-up radio array; cavern reveal",
   "play": "Restore power; decode seven transmissions; rescue memories; escape flood",
   "leadsTo": "Eight additional chambers"
  },
  {
   "roman": "VIII",
   "title": "Midnight on Troost",
   "beats": [
    {
     "k": "place",
     "text": "EXT. TROOST AVENUE — MIDNIGHT"
    },
    {
     "k": "stage",
     "text": "Every streetlight goes dark."
    },
    {
     "k": "stage",
     "text": "Gabriel stands in the center of the road."
    },
    {
     "k": "stage",
     "text": "The Unremembered appears behind him, assuming different human faces."
    },
    {
     "k": "line",
     "who": "THE UNREMEMBERED",
     "text": "Gabriel, you promised me another one."
    },
    {
     "k": "stage",
     "text": "Malcolm looks at G."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "You brought me here to die?"
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "I brought you here to make a decision I couldn't make myself."
    },
    {
     "k": "camera",
     "text": "Slow circular tracking shot around Malcolm and Gabriel. Rain freezes in midair."
    },
    {
     "k": "stage",
     "text": "The player is offered three choices:"
    },
    {
     "k": "choice",
     "name": "Remember",
     "text": "Restore the stolen memories, exposing the supernatural reality of Kansas City."
    },
    {
     "k": "choice",
     "name": "Forget",
     "text": "Return the city to normal while permanently sacrificing Malcolm's recovered memories."
    },
    {
     "k": "choice",
     "name": "Cross",
     "text": "Enter the other Kansas City with Gabriel, leaving the ordinary world behind."
    },
    {
     "k": "stage",
     "text": "Regardless of the decision, the supernatural boundaries remain unstable."
    },
    {
     "k": "stage",
     "text": "G gives Malcolm a final warning."
    },
    {
     "k": "line",
     "who": "GABRIEL",
     "text": "The Crossroads was never the destination. It was the introduction."
    }
   ],
   "anchor": "Troost Avenue",
   "camera": "Circular tracking shot; frozen rainfall",
   "play": "Choose Remember; Forget; or Cross",
   "leadsTo": "Branch outcome"
  },
  {
   "roman": "IX",
   "title": "Slaughterhowze 8",
   "beats": [
    {
     "k": "place",
     "text": "INT. CROSSROADS RADIO STUDIO — THREE WEEKS LATER"
    },
    {
     "k": "stage",
     "text": "Malcolm returns to his microphone."
    },
    {
     "k": "line",
     "who": "MALCOLM",
     "text": "Good evening, Kansas City. Tonight, we received a recording from a man who claims to have discovered eight underground chambers."
    },
    {
     "k": "stage",
     "text": "Imani begins playing the recording."
    },
    {
     "k": "line",
     "who": "HOWARD, RECORDING",
     "text": "If you're hearing this, I need you to find the pharmacy on Independence Avenue. Whatever happens, keep your radio on."
    },
    {
     "k": "stage",
     "text": "A second voice interrupts."
    },
    {
     "k": "line",
     "who": "UNKNOWN VOICE",
     "text": "Howard. Your agreement is due."
    },
    {
     "k": "cue",
     "text": "CUT TO:"
    },
    {
     "k": "stage",
     "text": "A sprawling three-tower mansion near 95th Street."
    },
    {
     "k": "stage",
     "text": "Horses move nervously inside a stable. An animal cries from behind a barn door. Helicopters sit motionless in the darkness."
    },
    {
     "k": "stage",
     "text": "Howard stands on the waterfront porch, staring toward the horizon."
    },
    {
     "k": "camera",
     "text": "Aerial pullback revealing the estate, farmland and distant supernatural fog."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Eight chambers. Nine trials. Half a soul."
    },
    {
     "k": "stage",
     "text": "He turns toward the camera."
    },
    {
     "k": "line",
     "who": "HOWARD",
     "text": "Welcome to Slaughterhouse."
    },
    {
     "k": "cue",
     "text": "CUT TO BLACK."
    },
    {
     "k": "stage",
     "text": "A goat screams."
    },
    {
     "k": "stage",
     "text": "The radio clicks off."
    }
   ],
   "anchor": "Crossroads studio; Independence Avenue reference; fictional estate near 95th Street",
   "camera": "Studio close-up; estate aerial pullback; cut to black",
   "play": "Story epilogue; carry choice state into sequel",
   "leadsTo": "Slaughterhouse 9 and G in Yo Troost"
  }
 ],
 "finale": [
  {
   "k": "title",
   "text": "Every street remembers something."
  },
  {
   "k": "cue",
   "text": "END CREDITS SCENE"
  },
  {
   "k": "stage",
   "text": "Gabriel walks alone down Troost Avenue. His phone rings."
  },
  {
   "k": "line",
   "who": "GABRIEL",
   "text": "Yeah. I'm still here."
  },
  {
   "k": "stage",
   "text": "He laughs quietly."
  },
  {
   "k": "line",
   "who": "GABRIEL",
   "text": "You ain't seen nothing yet."
  },
  {
   "k": "cue",
   "text": "TITLE REVEAL: G IN YO TROOST"
  }
 ],
 "footer": "Original game-script draft. The Crossroads characters and dialogue are newly created, with the ending incorporating established Slaughterhouse 9 story elements. Supernatural events and interiors are fictional. The existing audio drama, novel and G in Yo Troost scripts have not been supplied for canon verification."
};
export const ACTS = BOOK.acts;
