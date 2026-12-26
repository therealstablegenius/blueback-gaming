/** MR. DOOBEFLUNKIN — Howard Rice's script, word for word, as game data. Made by tools/script-book.mjs from docs/scripts/doobeflunkin/. Regenerate; do not retype. */
export const BOOK = {
 "title": "MR. DOOBEFLUNKIN",
 "subtitle": "The Third-Grade Challenge",
 "lines": [
  "Nine-level Blueback University educational comedy"
 ],
 "about": {
  "intro": [
   "**Original character concept by Howard Steven Rice Sr. | Misfits Theater Company / Blueback Theater**",
   "Mr. DooBeFlunkin is 54 years old and still in third grade. He confidently supplies answers before the teacher finishes asking the question. The children coach him with S.T.O.P.: Slow down, Think, Observe, Prove. The joke is his overconfidence and impatience, never a child's learning difficulty.",
   "The recovered classroom treatment includes the \"Last Bus\" sketch: five and eight students make thirteen altogether, but when the question asks how many more, the correct answer is three. This script preserves that scene and builds eight additional educational missions around it."
  ],
  "audience": "Children working on third-grade skills, with adjustable difficulty and supportive hints.",
  "genre": "Educational comedy, classroom exploration, math and reading puzzles, science activities.",
  "tagline": "The smartest thing you can say is, \"I don't know yet.\"",
  "cast": "All Black. Friendly adult educators, children and family voices.",
  "setting": "Fictional Blueback University elementary classroom, school grounds, library, school garden and imaginary field-trip spaces. Kansas City exterior landmarks may appear in simulated school trips, but young players remain in bounded, supervised learning environments.",
  "player role": "Choose to coach Mr. DooBeFlunkin as a student, or play as Mr. DooBeFlunkin with the class's help. Answer questions by selecting, moving objects, entering a number, or speaking in the proposed optional voice mode with appropriate parental controls.",
  "learning progression": "Mistakes do not cost lives. Wrong answers trigger a hint or another representation, and learners retry at their own pace."
 },
 "cast": [
  {
   "name": "Mr. DooBeFlunkin",
   "about": "a cheerful 54-year-old third-grader, dressed in an original colorful, playful patterned costume inspired by the storytelling tradition of Anansi. He likes inventing answers."
  },
  {
   "name": "Ms. Johnson",
   "about": "patient classroom teacher who expects everyone to explain their thinking."
  },
  {
   "name": "Amari",
   "about": "student who likes math and drawing."
  },
  {
   "name": "Zora",
   "about": "curious student who enjoys reading and science."
  },
  {
   "name": "Malik",
   "about": "student who likes building models."
  },
  {
   "name": "Imani",
   "about": "student who explains ideas with pictures."
  },
  {
   "name": "The Classroom Narrator",
   "about": "warm, encouraging guide."
  },
  {
   "name": "Additional students and adult staff",
   "about": "all Black performers."
  }
 ],
 "notes": [
  "## Production notes",
  "- Adapted from Mr. DooBeFlunkin's recovered story treatment in Rice-Story-Slate-Expanded.docx, p. 5: https://chatgpt.com/library?file_id=libfile_fde3_f-4531442d99f8819196665e8e680b1f6c_5b02d22908b48191bfdd13f99fffdb44&account_id=personal",
  "- Original character age, grade, behavior, S.T.O.P. coaching method and Last Bus scene are preserved. Other characters, scenes, objectives and curriculum activities are newly created.",
  "- The activity answers have been checked for elementary arithmetic correctness. This is a draft learning script, not a certified curriculum or assessment.",
  "- Fully voice narration, character lines, prompts and hints; caption every audio cue. Use large targets, no reading-only barriers, adjustable difficulty and unlimited retries.",
  "- Keep individual progress local or within parent/educator-controlled systems; no public leaderboards, unnecessary child data collection, external chat or public map access.",
  "- Use only original or authorized sound assets when producing the game. No music or voice recordings are included in this ZIP.",
  "- No executable game or Blueback University deployment is included."
 ],
 "chapters": [
  {
   "act": "I",
   "actTitle": "STOP AND THINK",
   "level": 1,
   "title": "THE LAST BUS",
   "beats": [
    {
     "k": "place",
     "text": "INT. THIRD-GRADE CLASSROOM — MORNING"
    },
    {
     "k": "stage",
     "text": "A cheerful school bell rings. Mr. DooBeFlunkin marches through the doorway with an oversized backpack."
    },
    {
     "k": "camera",
     "text": "Low-angle entrance reveal with a playful musical-free sound cue, then a wide view of the classroom. Highlight the teacher's board at reading height."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Good morning, class! I'm ready to answer every question!"
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "Mr. DooBeFlunkin, the question hasn't started."
    },
    {
     "k": "stage",
     "text": "She draws two buses."
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "Eight students rode the blue bus. Five students rode the yellow bus. How many more rode the blue bus?"
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Thirteen!"
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "You added before I finished the question."
    },
    {
     "k": "line",
     "who": "AMARI",
     "text": "We need to find the difference."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Place eight student tokens next to five.",
      "Pair students one-for-one.",
      "Count the three unmatched blue-bus tokens.",
      "Select or enter the answer, 3."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Three more! Thirteen was a fine answer. Somebody find me the question it belongs to."
    },
    {
     "k": "line",
     "who": "ZORA",
     "text": "How many students rode both buses altogether?"
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "See? I was right about a different question!"
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Listen to the whole question before answering."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "S.T.O.P. skill — Slow down. Practice target: distinguish addition from comparison."
    }
   ],
   "csv": {
    "Act": "I",
    "Level": "1",
    "Title": "The Last Bus",
    "Map anchor": "Fictional classroom",
    "Camera": "Entrance reveal; board close-up",
    "Interactive learning activity": "Pair eight and five tokens; compare; add",
    "Expected result": "Difference 3; total 13"
   }
  },
  {
   "act": "I",
   "actTitle": "STOP AND THINK",
   "level": 2,
   "title": "THE CASE OF THE MISSING CRAYONS",
   "beats": [
    {
     "k": "place",
     "text": "INT. ART CORNER — MORNING"
    },
    {
     "k": "stage",
     "text": "A crayon box has twelve crayons. Four are being used at another table."
    },
    {
     "k": "camera",
     "text": "Top-down close-up of the crayons; cut to Mr. DooBeFlunkin searching under a huge stack of paper."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I know what happened. The crayons escaped!"
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "They didn't escape. Four students borrowed them."
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "How many remain in the box?"
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Start with twelve draggable crayon tokens.",
      "Move four to the borrowed tray.",
      "Count the eight remaining tokens.",
      "Try a new example: 15 minus 6 equals 9."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Twelve minus four equals eight! I solved the whole case!"
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Subtraction helps us find what remains or what separates two amounts."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "S.T.O.P. skill — Think. Practice target: subtraction within 20."
    }
   ],
   "csv": {
    "Act": "I",
    "Level": "2",
    "Title": "The Case of the Missing Crayons",
    "Map anchor": "Fictional art corner",
    "Camera": "Top-down tokens; comedic search",
    "Interactive learning activity": "Subtract with movable objects",
    "Expected result": "12 minus 4 equals 8; 15 minus 6 equals 9"
   }
  },
  {
   "act": "I",
   "actTitle": "STOP AND THINK",
   "level": 3,
   "title": "MR. DOOBEFLUNKIN'S LUNCH ORDER",
   "beats": [
    {
     "k": "place",
     "text": "INT. FICTIONAL SCHOOL CAFETERIA — MIDDAY"
    },
    {
     "k": "stage",
     "text": "Three tables each need four folded napkins."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I'll bring three napkins and four more. Seven!"
    },
    {
     "k": "line",
     "who": "MALIK",
     "text": "Three groups of four."
    },
    {
     "k": "camera",
     "text": "Wide cafeteria establishing shot; top-down view of three clearly labeled tables."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Put four napkins on each table.",
      "Count repeated groups: 4 + 4 + 4 = 12.",
      "Choose the matching multiplication expression: 3 × 4 = 12.",
      "Solve a second challenge: 2 groups of 5 make 10."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Oh! Multiplication is a faster way of adding equal groups!"
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "Exactly. Now everybody has a napkin."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "S.T.O.P. skill — Observe. Practice target: multiplication as equal groups."
    }
   ],
   "csv": {
    "Act": "I",
    "Level": "3",
    "Title": "Mr. DooBeFlunkin's Lunch Order",
    "Map anchor": "Fictional cafeteria",
    "Camera": "Wide cafeteria; overhead tables",
    "Interactive learning activity": "Build equal groups",
    "Expected result": "3 times 4 equals 12; 2 times 5 equals 10"
   }
  },
  {
   "act": "II",
   "actTitle": "SHOW YOUR WORK",
   "level": 4,
   "title": "SHARE FAIR",
   "beats": [
    {
     "k": "place",
     "text": "INT. CLASSROOM — AFTERNOON"
    },
    {
     "k": "stage",
     "text": "A basket holds twelve paper stars. Four students will share them equally."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I'll take twelve and they can admire mine!"
    },
    {
     "k": "stage",
     "text": "The class laughs."
    },
    {
     "k": "line",
     "who": "ZORA",
     "text": "That's not sharing."
    },
    {
     "k": "camera",
     "text": "Top-down activity board displaying the basket and four named student trays."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Distribute one paper star at a time into each tray.",
      "Check that all four trays have three stars.",
      "Match 12 ÷ 4 = 3.",
      "Try 15 ÷ 5 = 3 with counters."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Everybody gets three! Even when I'm not everybody."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Division can help us make equal shares."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "S.T.O.P. skill — Prove. Practice target: division as sharing."
    }
   ],
   "csv": {
    "Act": "II",
    "Level": "4",
    "Title": "Share Fair",
    "Map anchor": "Fictional classroom",
    "Camera": "Overhead four trays",
    "Interactive learning activity": "Distribute equally",
    "Expected result": "12 divided by 4 equals 3; 15 divided by 5 equals 3"
   }
  },
  {
   "act": "II",
   "actTitle": "SHOW YOUR WORK",
   "level": 5,
   "title": "THE HALF-AND-QUARTER MYSTERY",
   "beats": [
    {
     "k": "place",
     "text": "INT. ART ROOM — NEXT DAY"
    },
    {
     "k": "stage",
     "text": "Ms. Johnson sets an imaginary paper pie on a table. She asks Mr. DooBeFlunkin to draw one-half."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I drew two pieces. One's bigger, so mine is the half!"
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "Halves have to be equal parts of the same whole."
    },
    {
     "k": "camera",
     "text": "Overhead puzzle view with clear fraction labels and high-contrast outlines."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Divide a rectangle into two equal parts and shade one: 1/2.",
      "Divide another rectangle into four equal parts and shade two: 2/4.",
      "Compare the shaded areas: 1/2 = 2/4 for the same-sized whole.",
      "Identify an unequal partition that is not two halves."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "My big piece was just a big piece!"
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "That's a good discovery."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Practice target: fractions as equal parts."
    }
   ],
   "csv": {
    "Act": "II",
    "Level": "5",
    "Title": "The Half-and-Quarter Mystery",
    "Map anchor": "Fictional art room",
    "Camera": "Overhead labeled fraction board",
    "Interactive learning activity": "Divide into equal parts; compare",
    "Expected result": "1/2 equals 2/4"
   }
  },
  {
   "act": "II",
   "actTitle": "SHOW YOUR WORK",
   "level": 6,
   "title": "READ THE WHOLE THING",
   "beats": [
    {
     "k": "place",
     "text": "INT. SCHOOL LIBRARY — AFTERNOON"
    },
    {
     "k": "stage",
     "text": "Zora opens a short original story on a big classroom display."
    },
    {
     "k": "line",
     "who": "TEXT",
     "text": "\"Kai planted a seed on Monday. He watered it and put it near a sunny window. On Friday, he saw a tiny green shoot.\""
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "What did Kai see on Friday?"
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Monday!"
    },
    {
     "k": "line",
     "who": "ZORA",
     "text": "That's a day, not what he saw."
    },
    {
     "k": "camera",
     "text": "Friendly medium character framing; zoom into the relevant sentence without obscuring the words."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Read or listen to the complete passage.",
      "Select \"a tiny green shoot\" as the answer.",
      "Highlight the sentence containing the evidence.",
      "Put the events in order: planted seed, watered it, saw a shoot.",
      "Retell the passage using pictures."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I can prove my answer because it's right there in the story."
    },
    {
     "k": "line",
     "who": "NARRATOR",
     "text": "Good readers look back at the words to check their answers."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Practice target: reading comprehension and evidence."
    }
   ],
   "csv": {
    "Act": "II",
    "Level": "6",
    "Title": "Read the Whole Thing",
    "Map anchor": "Fictional library",
    "Camera": "Text zoom; character medium",
    "Interactive learning activity": "Listen/read; identify evidence; sequence",
    "Expected result": "Kai sees a tiny green shoot"
   }
  },
  {
   "act": "III",
   "actTitle": "BUILD, DISCOVER, TEACH",
   "level": 7,
   "title": "THE MEASURING MACHINE",
   "beats": [
    {
     "k": "place",
     "text": "INT. FICTIONAL SCHOOL MAKER ROOM — MORNING"
    },
    {
     "k": "stage",
     "text": "Malik wants to build a paper bridge for toy cars. He needs a strip exactly 12 centimeters long."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I measured it with my shoe!"
    },
    {
     "k": "line",
     "who": "MALIK",
     "text": "That's a start, but our shoes aren't the same length."
    },
    {
     "k": "camera",
     "text": "Close-up of a clear centimeter ruler aligned with the zero mark. Use a stable, zoomable tabletop camera."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Align a virtual ruler with the start of an object.",
      "Select the 12-centimeter strip.",
      "Compare strips of 8 and 12 centimeters; find the difference of 4 centimeters.",
      "Assemble the bridge from the selected paper parts.",
      "Test a toy vehicle in a bounded simulation."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "A centimeter doesn't change just because I put on a bigger shoe!"
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Practice target: measurement and comparison."
    }
   ],
   "csv": {
    "Act": "III",
    "Level": "7",
    "Title": "The Measuring Machine",
    "Map anchor": "Fictional maker room",
    "Camera": "Stable tabletop ruler view",
    "Interactive learning activity": "Measure; compare strips; build",
    "Expected result": "12 cm; difference 4 cm"
   }
  },
  {
   "act": "III",
   "actTitle": "BUILD, DISCOVER, TEACH",
   "level": 8,
   "title": "THE GARDEN EXPERIMENT",
   "beats": [
    {
     "k": "place",
     "text": "EXT. FICTIONAL SCHOOL GARDEN — DAY"
    },
    {
     "k": "stage",
     "text": "Zora and Amari plan a simple virtual investigation involving two similar plants and different light conditions."
    },
    {
     "k": "camera",
     "text": "Wide supervised school garden scene; close-up of labeled plant pots and observation cards."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I think plants like jokes. If I tell this one a funny joke, it'll grow twice as tall."
    },
    {
     "k": "line",
     "who": "ZORA",
     "text": "That's an idea. How would we check it?"
    },
    {
     "k": "stage",
     "text": "The class chooses to investigate light instead, keeping other simulated conditions the same."
    },
    {
     "k": "cue",
     "text": "PLAYABLE ACTIVITY"
    },
    {
     "k": "list",
     "items": [
      "Choose one variable: light.",
      "Set equal amounts of water and the same type of plant in the virtual experiment.",
      "Record a teacher-provided fictional observation over seven simulated days.",
      "Compare the reported observations.",
      "Choose a conclusion supported by the displayed evidence; do not claim all plants grow identically in every environment."
     ]
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "The evidence tells me more than my guess."
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "And you can always ask another question."
    },
    {
     "k": "line",
     "who": "LEVEL COMPLETE",
     "text": "Practice target: observation, fair comparison and evidence."
    }
   ],
   "csv": {
    "Act": "III",
    "Level": "8",
    "Title": "The Garden Experiment",
    "Map anchor": "Fictional school garden",
    "Camera": "Wide supervised space; observation close-up",
    "Interactive learning activity": "Control variables; compare observations",
    "Expected result": "Vary light while holding other conditions equal"
   }
  },
  {
   "act": "III",
   "actTitle": "BUILD, DISCOVER, TEACH",
   "level": 9,
   "title": "THE STUDENTS BECOME THE TEACHERS",
   "beats": [
    {
     "k": "place",
     "text": "INT. CLASSROOM — AFTERNOON"
    },
    {
     "k": "stage",
     "text": "The classroom transforms into a colorful game-show set made from the children's art. Mr. DooBeFlunkin stands at the front clutching a microphone prop."
    },
    {
     "k": "camera",
     "text": "Wide celebration shot, then a brief close-up of each student's activity station. No real camera access is required."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "I'm ready! Ask me anything!"
    },
    {
     "k": "stage",
     "text": "The class raises four signs."
    },
    {
     "k": "line",
     "who": "CLASS",
     "text": "Slow down! Think! Observe! Prove!"
    },
    {
     "k": "cue",
     "text": "FINAL PRACTICE CHALLENGE"
    },
    {
     "k": "list",
     "items": [
      "Six red counters and four blue counters: how many altogether? **10.**",
      "Six red counters and four blue counters: how many more red? **2.**",
      "Three groups of five blocks: **15.**",
      "Twelve stickers shared equally among three friends: **4 each.**",
      "Four equal parts with two shaded: **2/4 or 1/2.**",
      "In Kai's story, what did he see on Friday? **A tiny green shoot.**",
      "A ribbon is 9 cm long and another is 6 cm long. Difference? **3 cm.**",
      "In a fair comparison of plant light, what should remain the same? **The other conditions, such as water and plant type.**",
      "Why do we show our work? **To explain and check our reasoning. Accept equivalent explanations.**"
     ]
    },
    {
     "k": "stage",
     "text": "Each station provides manipulatives, narrated hints and retries. When the player completes the challenge, Mr. DooBeFlunkin asks the students to invent a new problem whose answer is thirteen."
    },
    {
     "k": "line",
     "who": "AMARI",
     "text": "Seven plus six."
    },
    {
     "k": "line",
     "who": "IMANI",
     "text": "Twenty minus seven."
    },
    {
     "k": "line",
     "who": "MALIK",
     "text": "Thirteen groups of one."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "You mean one answer can belong to all those questions?"
    },
    {
     "k": "line",
     "who": "MS. JOHNSON",
     "text": "That's what you've been learning."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "Then I'm ready for the next question!"
    },
    {
     "k": "stage",
     "text": "He pauses."
    },
    {
     "k": "line",
     "who": "MR. DOOBEFLUNKIN",
     "text": "After you've finished asking it, of course."
    },
    {
     "k": "stage",
     "text": "The class celebrates."
    },
    {
     "k": "stage",
     "text": "**TITLE: MR. DOOBEFLUNKIN**"
    },
    {
     "k": "line",
     "who": "POST-CREDITS",
     "text": "The classroom narrator invites players to choose a different lesson in the fictional Blueback University learning hub."
    }
   ],
   "csv": {
    "Act": "III",
    "Level": "9",
    "Title": "The Students Become the Teachers",
    "Map anchor": "Fictional classroom",
    "Camera": "Wide celebration; learning station close-ups",
    "Interactive learning activity": "Nine-question practice challenge; invent a question",
    "Expected result": "Practice all eight skills; unlock learning hub"
   }
  }
 ],
 "finale": [],
 "after": []
};
