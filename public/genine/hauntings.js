// Indexed by chapter ID minus one, including on alternate roads.
// The omen comes during the drive. The last two lines belong to the player's choice.
export const HAUNTINGS = Object.freeze([
  // The Awakening
  {
    omen: 'A tongue wets the keyhole from the inside.',
    remember: 'Alex smooths out the receipt. Under LOT 65 it says ALEX CARSON. Under BUYER, a wet thumbprint.',
    release: 'Alex lets the receipt blow away. A little bell rings inside the dash, the way it does when a shop door opens.'
  },
  {
    omen: 'The woman in the mirror has both hands over your eyes.',
    remember: 'Alex reads her lips. “Don’t let him see you looking.” In the glass, a third hand lowers hers.',
    release: 'Alex turns the mirror to the roof. All the way home, a woman’s heels walk slowly across it.'
  },
  {
    omen: 'You remember the taste of a tooth you still have.',
    remember: 'Alex follows the memory to a stranger’s kitchen. His place is set. His mother is there, thirty years younger, begging him to wake up.',
    release: 'The borrowed night slips away. In the morning Alex has to ask Emily which side of the bed he sleeps on.'
  },
  {
    omen: 'The oil gauge rises when David holds his breath.',
    remember: 'David finds a soft palate behind the air filter. He touches it with a pencil and feels the wood at the back of his own throat.',
    release: 'David closes the hood and washes his hands. The dark half-moons under his nails keep opening and closing.'
  },
  {
    omen: 'Emily hears herself pleading under the station identification.',
    remember: 'She plays the tape backward. In the silence after her disappearance, someone is teaching a new Emily how to laugh.',
    release: 'Emily erases the tape. For a week her friends hear a few seconds of dead air each time she says goodbye.'
  },
  {
    omen: 'An old photograph sweats where the driver used to be.',
    remember: 'They hold every title up to the light. The signatures form one long sentence asking whoever reads it to leave the trunk shut.',
    release: 'They put the names away. At the bottom of the drawer, nine fists knock once for yes.'
  },
  {
    omen: 'The woman backs away from the empty front seat.',
    remember: 'Alex follows her eyes down to his hands. A second set of knuckles is moving under his skin.',
    release: 'Alex forgives her for frightening him. “Thank you,” says the thing between his teeth.'
  },
  {
    omen: 'The auctioneer is older each time you pass.',
    remember: 'Alex marks the gate with his key. The next time around there are thousands of marks, all at the height of his hand.',
    release: 'He stops trying to find home. The auctioneer opens his mouth and the porch light comes on inside.'
  },
  {
    omen: 'Alex’s shadow falls out through the closed driver’s door.',
    remember: 'Emily keeps his last message. In the background David is still pounding on the glass, long after he has gone home.',
    release: 'They let the taillights go. All the way back, Alex’s shadow walks between them, trying to take their hands.'
  },

  // The Birth of Genine
  {
    omen: 'A fingerprint drags itself through three coats of factory paint.',
    remember: 'The foreman takes a rubbing. Each ridge is a line of little women standing shoulder to shoulder, facing the wall.',
    release: 'The foreman buffs out the print. His thumb comes away perfectly smooth, right down to the bone.'
  },
  {
    omen: 'Something under the dash clears its throat exactly like Genine.',
    remember: 'Genine writes down the first thing it says. As a little girl she made up those words to say when she was alone.',
    release: 'She gives the voice permission to leave. It asks how long she thinks she can manage without one.'
  },
  {
    omen: 'A black road unspools from the fold in the atlas.',
    remember: 'Genine holds her place with a pin. Miles ahead, a steel shaft splits the sky and goes straight through the pavement.',
    release: 'She shuts the atlas. The cars trapped between its pages sound their horns until the paper goes warm.'
  },
  {
    omen: 'Someone buried last winter is whistling through the milepost.',
    remember: 'Genine knows that whistle. She also knows the dry little cough at the end, the one that started after the funeral.',
    release: 'She walks away from the offer. The whistling breaks off mid-breath and a stranger asks for another try.'
  },
  {
    omen: 'Fine print curls up beneath Genine’s wedding ring.',
    remember: 'She reads the last clause in a mirror. For every minute the dead spend at home, somebody living must lie down in their place.',
    release: 'She lets go of the pen. Her hand stays behind on the page, finishing the signature.'
  },
  {
    omen: 'Through the windshield, Genine watches her own eyes being closed.',
    remember: 'Genine stands up in the back pew. Her mother looks right at her and gently signals the men to put the lid back on.',
    release: 'She lets them finish the service. For the rest of her life, loose earth falls out of her mouth whenever she says amen.'
  },
  {
    omen: 'Genine’s shadow gets up to give the stranger its seat.',
    remember: 'She calls him the Passenger. Every shadow in the room turns its head, including the one beneath her tongue.',
    release: 'She steps into the sun alone. Her shadow stays against the wall, hands neatly folded in its lap.'
  },
  {
    omen: 'Eight people inhale through the same small hole in the seat.',
    remember: 'Genine counts the breaths until she finds her own. It comes from the locked trunk, already hoarse from calling.',
    release: 'She breathes out for all nine of them. Somewhere a houseful of strangers sits up in bed, gasping.'
  },
  {
    omen: 'The new upholstery smells of the fire that destroyed it.',
    remember: 'The dealer keeps a piece of the wreck. Each morning the clean car is a little shorter and the piece is a little larger.',
    release: 'He throws the burned key in the river. A clean one drops out of his sleeve as he shakes the next buyer’s hand.'
  },

  // The Nine Owners
  {
    omen: 'The preacher’s fillings pick up confessions from empty pews.',
    remember: 'He stays to hear the last confession. It takes all night for the church to name the people it let down.',
    release: 'He offers absolution. A great weight lifts off the roof, and something very heavy settles beside him on the bench.'
  },
  {
    omen: 'The undertaker recognizes his own stitches in a passenger’s smile.',
    remember: 'He opens the burial ledger. Every entry now has a forwarding address, right down to the seat number.',
    release: 'He drives them home. In the morning there are fresh bouquets outside his bedroom door.'
  },
  {
    omen: 'A camera goes off inside the detective’s closed briefcase.',
    remember: 'The new photograph shows him kneeling at the open trunk. Somebody has circled the small part of him still outside.',
    release: 'He files the case away. The drawer slides shut on the sound of his younger self promising a mother he will keep looking.'
  },
  {
    omen: 'The meter is counting backward through the driver’s birthdays.',
    remember: 'He keeps the last fare slip. The pickup address is a maternity ward and the signature at the bottom is his mother’s.',
    release: 'He waives the fare. A dead man leans forward and gives him back a year he had very good reasons to forget.'
  },
  {
    omen: 'The porch at the end of the block keeps backing away.',
    remember: 'The runaway copies down the address. Inside every zero, a tiny face presses against a window and mouths “Keep going.”',
    release: 'The runaway puts away the bus ticket. Every house on the block calls out the same pet name in the same tired voice.'
  },
  {
    omen: 'All the museum cars lean toward the Impala on their springs.',
    remember: 'He brings a stethoscope to the gallery. One slow pulse travels down the row and pauses for him to catch up.',
    release: 'He gives the collection away. In the empty hall, a hundred warm patches of concrete begin to pant.'
  },
  {
    omen: 'A seat belt bruise tightens around the doctor’s white coat.',
    remember: 'She compares the charts. All twelve patients remember her face at the window and the little shake of her head before she walked away.',
    release: 'She sends the patients home. The empty beds rock gently over a stretch of bad road.'
  },
  {
    omen: 'Her husband’s ring vibrates before the telephone does.',
    remember: 'She listens past his goodbye. A polite man asks him to do it again, this time as though he really misses her.',
    release: 'She hangs up first. Across the room, the dent on his side of the mattress slowly fills out.'
  },
  {
    omen: 'The gavel strikes inside Alex’s chest before the bid.',
    remember: 'The auctioneer saves the recording. Alex never raised his hand. Something reached up through the sleeve of his coat.',
    release: 'He calls the lot sold and goes home. His wife is sitting at the kitchen table with a little numbered paddle.'
  },

  // The Road Beyond
  {
    omen: 'Your own taillights appear a mile ahead.',
    remember: 'Emily ties her scarf to the exit sign. On the next pass a woman wearing it is frantically waving them back.',
    release: 'They let the exit go by. A tired voice beneath the tires says, “Good. Now I can sleep.”'
  },
  {
    omen: 'The diner serves breakfast beneath a moon stiff with frost.',
    remember: 'David presses the dawn key into the clock. At six, the whole town starts making the sounds of the morning it died.',
    release: 'He leaves the clock alone. The waitress tops up his coffee and asks how many more winters he wants to stay awake.'
  },
  {
    omen: 'Someone turns down the bed inside the motel mirror.',
    remember: 'Emily finds an impression of her face in the pillow. Under it are eight more, each a little less frightened.',
    release: 'She checks out without her things. A woman with her mother’s voice asks the desk to put her back in the room.'
  },
  {
    omen: 'A crayon arrow crawls up the glass toward the moon.',
    remember: 'The child turns the drawing over. On the back, nine prisoners have worn holes in the paper trying to see out.',
    release: 'Emily lets the child fold the road away. A little paper car rattles inside her pocket, looking for an exit.'
  },
  {
    omen: 'A row of shoes waits behind the lowered crossing arm.',
    remember: 'When the gate lifts, the shoes walk past. The last pair stops in front of David and waits for him to take his off.',
    release: 'He waves the procession through. For an instant every house beyond the tracks is full of people standing perfectly still.'
  },
  {
    omen: 'David’s father wipes the same dead moth off both sides of the glass.',
    remember: 'David asks about the scar on his father’s hand. The man studies the photograph by the register and grows one.',
    release: 'David drives off without a hug. The man at the pump relaxes his face and hangs it on a hook beside the towels.'
  },
  {
    omen: 'Each Alex is missing a different front tooth.',
    remember: 'Emily asks them to tell her something private. Nine mouths open and one embarrassed answer travels from face to face.',
    release: 'She refuses to choose. One by one the men stop breathing, except the one who was holding his breath all along.'
  },
  {
    omen: 'The woman in white stitches the mirror shut with ribbon.',
    remember: 'Genine pulls the last stitch tight. On the other side, the Passenger puts his mouth to the seam and sucks in air.',
    release: 'Emily forgives her. For the first time Genine can lower her arms, and Emily sees the marks left by holding the glass closed.'
  },
  {
    omen: 'The tollbooth smells exactly like the safest room you ever knew.',
    remember: 'They save a photograph of the three of them laughing. None can remember who took it or why the photographer was crying.',
    release: 'The collector takes their happiest afternoon. As they pull away they hear him living it, laughing so hard he can hardly breathe.'
  },

  // The Children of the Blacktop
  {
    omen: 'The crayon car has moved closer to the edge of the paper.',
    remember: 'Emily saves the drawing. The child has drawn her too, bending over a smaller sheet of paper with a much closer car.',
    release: 'She lets the child erase it. On the real street, four clean patches open in the dust where the tires had been.'
  },
  {
    omen: 'The bus driver hears roll call in her own sleeping voice.',
    remember: 'She puts the names back on the roster. Beside each one, in her own careful hand, are the words “Left on bus.”',
    release: 'She opens the doors at the last stop. Little voices thank her for coming back, one for each year she drove past.'
  },
  {
    omen: 'The swings stand still while their shadows go higher and higher.',
    remember: 'David remembers pushing someone here. He holds out his hands, and a small, warm back meets them at the top of the arc.',
    release: 'He lets the last swing settle. From high in the branches a little voice says, “I thought you’d never get tired.”'
  },
  {
    omen: 'The girl’s imaginary friend whispers the combination to the family safe.',
    remember: 'Inside is a portrait of the family at dinner. The girl has drawn a dotted line around the only empty chair and labeled it MOM.',
    release: 'Her mother agrees to set one more place. At supper the girl turns to the empty chair to ask if the woman can stay.'
  },
  {
    omen: 'Warm laundry hangs between two houses that no longer exist.',
    remember: 'Emily dials a number from the missing block. A whole room goes quiet when she tells them there was never a search.',
    release: 'They take the last street sign down. A hundred front doors lock at once, each a little farther away.'
  },
  {
    omen: 'A row of school portraits blinks in alphabetical order.',
    remember: 'Under the class of 1965, everyone has written what they want to be when they grow up. Each answer is a current student’s full name.',
    release: 'The students close the yearbook. At dismissal the adults outside are wearing their grandparents’ faces and waving the right way.'
  },
  {
    omen: 'The chapel bell rings softly inside a sealed cassette.',
    remember: 'Emily separates the voices. Each child is singing a different home address to the same three notes.',
    release: 'She switches off the tape. Miles apart, people who have never met get up to open their front doors.'
  },
  {
    omen: 'The family tree grows a branch in Emily’s handwriting.',
    remember: 'Beside each owner she finds the name of a child. She recognizes her own childhood nickname under a man she has never met.',
    release: 'She lets the page go. Her mother calls to ask a delicate question. “How old were you when you came to live with us?”'
  },
  {
    omen: 'Black rain falls upward from the storm drains.',
    remember: 'Alex catches a drop on his finger. Inside it a dry Kansas City looks up in terror at the enormous face in the sky.',
    release: 'He lets the water rise. When the streets clear, the people across the road are wringing out clothes that he is still wearing.'
  },

  // The Machinery of Hell
  {
    omen: 'Loose bolts roll uphill to nest in a dented hubcap.',
    remember: 'David numbers the pieces in chalk. The only number missing turns up on an X-ray his dentist took last spring.',
    release: 'He leaves the last part out in the cold. At home he wakes to the sound of a loose bolt trying to get under the door.'
  },
  {
    omen: 'An ambulance slows beside a house demolished forty years ago.',
    remember: 'The dispatcher recognizes her first call. This time she hears herself leave the line open and go to lunch.',
    release: 'She lets the old call end. On the next line a young woman asks what she should do if she ever hears her older voice.'
  },
  {
    omen: 'The conductor punches a little black moon through each passenger’s face.',
    remember: 'A man holds his ticket up to the window. Through the hole he can see his wife still waiting on the platform, an old woman now.',
    release: 'He gives up his seat. By the time he reaches the aisle, the stranger sitting there remembers his entire marriage.'
  },
  {
    omen: 'The elevator announces a floor by your mother’s maiden name.',
    remember: 'The doors open on a hospital waiting room. A younger version of the family is still deciding whether to tell you.',
    release: 'You press the lobby button. In the brushed steel doors, your mother gets up and goes into the room without you.'
  },
  {
    omen: 'Every monitor in the ward pauses to listen.',
    remember: 'David records the gap between two beats. Inside it, the Passenger has time to walk the length of the ward and try every door.',
    release: 'David takes his hand off the monitor. The pulse continues up his arm, keeping slightly better time than his heart.'
  },
  {
    omen: 'A tired voice comes from the glove box asking for a break.',
    remember: 'The time cards go back sixty years. The same man has been clocking in every morning under the name of a different part.',
    release: 'David pulls the quitting whistle. All along the line, car doors open and empty work boots shuffle toward the gate.'
  },
  {
    omen: 'Every empty car signals a turn toward the house where you sleep.',
    remember: 'Emily follows one to a porch. A woman in slippers opens the door and calls into the house, “They’ve sent for the rest of him.”',
    release: 'Emily steps aside. The cars divide around her, leaving just enough room for someone holding her hand.'
  },
  {
    omen: 'In the mirror, a line of black cars follows your smallest movement.',
    remember: 'Alex scratches his cheek. Miles of windshield wipers make the same short, uncertain stroke.',
    release: 'Alex lets the procession pass. Through every open window he hears the next few seconds of a single private argument.'
  },
  {
    omen: 'A sleeping machine grinds its teeth down to your exact bite.',
    remember: 'David unrolls the blueprint. In the margin the Passenger has practiced his signature, down to the tremor he hides from his friends.',
    release: 'David lets the machine finish dreaming. It wakes up embarrassed and asks how long he has been watching.'
  },

  // The Kingdom of the Passenger
  {
    omen: 'A man keeps turning around when nobody calls his name.',
    remember: 'Emily reads the name sewn inside his coat. He weeps with relief until she asks whether the coat is his.',
    release: 'She gives him her name for the evening. By morning she has to follow him home to find out where she lives.'
  },
  {
    omen: 'The kneelers are worn through in the shape of your knees.',
    remember: 'At the altar a telephone rings. You remember the evening you let it ring and how quiet the house was afterward.',
    release: 'You pick up this time. A familiar voice whispers, “We’ll keep doing this until you let it ring.”'
  },
  {
    omen: 'A vendor offers samples of your father coming home early.',
    remember: 'David buys back a Saturday with his father. At the edge of the memory, strangers are standing in line for the same afternoon.',
    release: 'David sells the sound of the front door opening. His father spends the rest of the afternoon trying to get in.'
  },
  {
    omen: 'The pallbearers wait for Alex to get comfortable.',
    remember: 'He hears the eulogy through the satin. The story that gets the biggest laugh is something he has only thought about doing.',
    release: 'He sits beside his mother. She squeezes his hand and says the service was much easier the second time.'
  },
  {
    omen: 'Nine judges share a single pair of reading glasses.',
    remember: 'Through the lenses, Alex sees the jury box from inside a coffin. Each judge is waiting for him to name a replacement.',
    release: 'Alex withdraws his appeal. Eight judges look relieved. The ninth quietly takes off Alex’s glasses.'
  },
  {
    omen: 'Emily’s reflection is exhausted from keeping up.',
    remember: 'One Emily has a wedding ring and gray hair. She taps on the glass and begs to know which turn the others took.',
    release: 'Emily sits down to give the others a rest. In the morning she watches one of them get up and walk out.'
  },
  {
    omen: 'A retirement party is winding down six feet under the grass.',
    remember: 'David puts an ear to the stone. His future friends are telling a story about him, and he laughs before he hears the ending.',
    release: 'He leaves flowers for the life he lost. A much older hand reaches through the grass and straightens the card.'
  },
  {
    omen: 'The throne creaks with the sound of a familiar kitchen chair.',
    remember: 'Under the seat, Alex finds a list of everyone who ever wished for one more minute. Beside his name the clock is still running.',
    release: 'He stops asking for another minute. Far below the road the Passenger scrapes his chair closer to somebody else.'
  },
  {
    omen: 'Genine’s name passes through the crowd like a first breath.',
    remember: 'She makes each prisoner speak their name twice. The second time, they hear how much effort it takes the Passenger to say it first.',
    release: 'She lets the prisoners choose new names. For hours the Passenger calls after them with the old ones, sounding more and more like home.'
  },

  // The Death of Reality
  {
    omen: 'A woman in a bridal veil recognizes her elderly son.',
    remember: 'They compare calendars at the kitchen table. Each has a different date circled for the day the other one died.',
    release: 'They put the calendars away. For one breakfast she cuts his toast into strips with hands younger than his grandchildren’s.'
  },
  {
    omen: 'Young Alex saves a seat for the man he dreads becoming.',
    remember: 'The boy recites the worst thing Alex ever said to anyone. Then he asks how many birthdays he has left to change his mind.',
    release: 'Alex tells the boy he can forget it all. The boy smiles and asks, “Is that what you told me last time?”'
  },
  {
    omen: 'The headlights draw a small, cold noon across the asphalt.',
    remember: 'Emily charts the beams. Every abandoned car is pointing to the same spot in the sky, a little lower each day.',
    release: 'She turns off the last headlight. For a moment she can see the enormous palm that has been covering the sun.'
  },
  {
    omen: 'Someone below the pavement is knocking snow off their boots.',
    remember: 'Alex lifts a grate. An identical street lies below, and the man looking up has already lifted his.',
    release: 'He lets the grate fall. All evening, footsteps on the ceiling of the lower city follow him from room to room.'
  },
  {
    omen: 'A stranger on the radio is thinking about your kitchen.',
    remember: 'Emily transcribes his last thought. It ends halfway through a sentence she has just begun to write in her own diary.',
    release: 'She turns the dial past his voice. Station after station, strangers are trying to remember what they came into this room for.'
  },
  {
    omen: 'Emily’s fingertip leaves a blank space wherever it touches the page.',
    remember: 'She copies out the names. At the end of each line, in letters too small to notice at first, is the name of the person who looked away.',
    release: 'She leaves one line empty. The ink gathers along the margin, waiting for her to put down the pen.'
  },
  {
    omen: 'David’s father answers a question nobody has dared to ask.',
    remember: 'David unfolds the letter. In exchange for his father, he has promised the Passenger someone whose name he can no longer pronounce.',
    release: 'He lets himself believe the man is real. Over his father’s shoulder he sees Emily’s coat collapse gently onto the floor.'
  },
  {
    omen: 'Alex’s phone has years of photographs of an empty chair.',
    remember: 'He tells David about Emily until David cries. When Alex asks what he remembers, David says, “Only how you sound when you lie.”',
    release: 'He stops saving her a place. That night he hears a chair pull up to the table and a woman trying very hard to eat quietly.'
  },
  {
    omen: 'The road ends at the front tires and begins at the rear.',
    remember: 'Alex looks down through the rust. Two entire cities hang from the floor of the Impala by the threads of a seat belt.',
    release: 'He lets the old road fall away. For a long time there is only the sound of someone far below trying to start a car.'
  },

  // The Last Ride
  {
    omen: 'For the first time the Passenger sounds out of breath.',
    remember: 'Alex hears a frightened man asking a nurse to stay until he falls asleep. She has been sitting in that chair for sixty years.',
    release: 'Alex lets the man finish his last breath. In the silence that follows, he understands how easy it would be to take somebody else’s.'
  },
  {
    omen: 'Nine keys warm in turn against Alex’s palm.',
    remember: 'Each key opens the same front door on a different family. In every house someone is still scraping a cold supper into the trash.',
    release: 'He lets the keys slip through his fingers. Behind nine doors, nine people hear the sound that used to mean somebody made it home.'
  },
  {
    omen: 'The woman in the glass remembers how to blink.',
    remember: 'Genine says her whole name. Sixty years settle into her face in the time it takes her to say Holloway.',
    release: 'She steps away from the mirror. The young woman left in it touches her cheek, puzzled by the warmth of an old woman’s tears.'
  },
  {
    omen: 'David’s father keeps his coat on this time.',
    remember: 'David admits what he offered in exchange. His father studies him for a long time before asking him to say her name.',
    release: 'David holds the door for his father. Halfway down the walk the old man stops pretending he knows how to get home.'
  },
  {
    omen: 'A laugh catches in eight different throats at once.',
    remember: 'They piece Emily together from the stories they tell. When she opens her eyes, she quietly corrects the part they all agreed on.',
    release: 'Alex gives up his last perfect memory of Emily. The real Emily comes back furious with him, and he knows it worked.'
  },
  {
    omen: 'A million shadows lean forward to see the open gate.',
    remember: 'Alex watches until the last soul crosses. The road is bare except for the deep grooves left by people who had to be carried.',
    release: 'He waves them through. In a million empty houses the same floorboard settles at the foot of the stairs.'
  },
  {
    omen: 'In the perfect house, nobody ever finishes saying goodbye.',
    remember: 'Alex looks under the table. The prisoners are holding up the floor, taking turns so softly the silverware never moves.',
    release: 'He walks away from the life he wanted. His family keeps smiling through the window long after the house has gone dark.'
  },
  {
    omen: 'The Passenger runs out of voices halfway through a prayer.',
    remember: 'Alex listens to the last voice die away. It was his own, exactly as he heard it inside his head before he ever bought the car.',
    release: 'Alex lets the silence stand. For the first time in his life he hears a thought begin and knows where it came from.'
  },
  {
    omen: 'At sunrise the rearview mirror still holds the night.',
    remember: 'Years later, a curator finds the original receipt. The thumbprint beside BUYER matches the one he has just left on the glass.',
    release: 'Genine steps into the morning. Years later a museum guard finds a warm hollow in the driver’s seat and, beside it, room for one more.'
  }
]);
