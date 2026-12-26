// Blueback Institute practice tests: a starter bank for every course.
// Each question: q, choices (4), a (index of the right choice), why (the
// explanation shown after answering), src (where the fact comes from).
// Practice only: real exams are given by the agencies named in the course.

const Q = (q, choices, a, why, src) => ({ q, choices, a, why, src });

export const TESTS = {
  'DISC-100': [
    Q('Which Blueback track trains people to run boats for paying passengers?', ['CDL', 'Captain', 'Broker', 'Youth'], 1, 'The Captain track leads to Coast Guard licenses like the OUPV (Six-Pack).', 'Discovery, unit 3'),
    Q('Which job arranges freight between shippers and carriers without driving?', ['Deckhand', 'Freight broker', 'Pilot', 'Mechanic'], 1, 'Brokers arrange the moves; carriers haul them.', 'Discovery, unit 5'),
    Q('Which aviation credential can you start at age 16 with no instructor sign-off for the test?', ['Commercial pilot', 'Part 107 drone (Remote Pilot)', 'Airline transport pilot', 'Flight instructor'], 1, 'The Part 107 knowledge test needs no instructor endorsement, and the minimum age is 16.', 'Discovery, unit 4'),
    Q('What does a Blueback Institute certificate show?', ['A government license', 'That you completed a Blueback course', 'A college degree', 'A driver\u2019s license'], 1, 'Our certificates show completion. Licenses come from the DMV, FAA, Coast Guard or CBP.', 'Discovery, unit 1'),
    Q('Which free course teaches reading, memory and test skills?', ['Learning Core', 'Class A Theory', 'Customs Broker Exam Prep', 'Near Coastal Upgrade'], 0, 'The Learning Core is free and comes before the license courses.', 'Discovery, unit 1'),
    Q('Who is every Blueback student\u2019s advisor?', ['Mr. DooBeFlunkin', 'Ezmerelda', 'Howard the Oracle', 'The Registrar'], 1, 'Ezmerelda is assigned to every student and keeps track of their progress.', 'Discovery, unit 6'),
  ],
  'CORE-100': [
    Q('You just read a chapter. Which study move builds the strongest memory?', ['Read it again', 'Highlight the key lines', 'Close the book and recall it from memory', 'Copy it word for word'], 2, 'Pulling an answer out of memory (retrieval practice) strengthens it more than rereading or highlighting.', 'Learning Core, week 3'),
    Q('You have 5 days before a test. When should you review?', ['All 5 hours the night before', 'A little each day, coming back to old material', 'Only on the morning of the test', 'Not at all if you read it once'], 1, 'Spacing review over several days beats one long session.', 'Learning Core, week 3'),
    Q('A question asks which answer is NOT true. What should you do first?', ['Pick the longest answer', 'Mark the word NOT so you don\u2019t miss it', 'Pick the first true statement you see', 'Skip it'], 1, 'Key words like NOT, EXCEPT and ALWAYS flip what the question wants. Marking them is the first step.', 'Learning Core, week 4'),
    Q('You are sure of two wrong answers on a 4-choice question. What are your odds if you guess between the rest?', ['1 in 4', '1 in 3', '1 in 2', 'No better than before'], 2, 'Eliminating two choices leaves two, so a guess is right half the time.', 'Learning Core, week 4'),
    Q('You missed a question because you read it too fast. What goes in your error log?', ['Didn\u2019t know it', 'Misread it', 'Ran out of time', 'Nothing'], 1, 'Sorting misses by cause tells you what to fix: reading speed and care, not the content.', 'Learning Core, week 5'),
    Q('Before checking an answer you rate yourself \u201csure,\u201d and you were wrong. What does that tell you?', ['Nothing', 'That topic needs review, because you felt sure and weren\u2019t', 'The test was unfair', 'Stop rating yourself'], 1, 'Confident misses show where your sense of knowing is off. Those are the topics to review first.', 'Learning Core, week 5'),
  ],

  'CDL-101': [
    Q('Below 40 mph, how much following distance should a CDL driver keep?', ['1 second total', 'At least 1 second for each 10 feet of vehicle length', '2 car lengths', '100 feet'], 1, 'The CDL manual rule: at least 1 second for every 10 feet of vehicle length below 40 mph, plus 1 more second above 40 mph.', 'State CDL manual, Section 2'),
    Q('Above 40 mph, what changes in that following-distance rule?', ['Nothing', 'Add 1 second', 'Subtract 1 second', 'Double it'], 1, 'Above 40 mph, add 1 second to the 1-second-per-10-feet figure.', 'State CDL manual, Section 2'),
    Q('Which three things make up total stopping distance?', ['Speed, weight, tires', 'Perception distance, reaction distance, braking distance', 'Road, weather, light', 'Brake lag only'], 1, 'Total stopping distance = perception distance + reaction distance + braking distance (plus brake lag with air brakes).', 'State CDL manual, Section 2'),
    Q('If your speed doubles, roughly how much farther does braking take?', ['Twice as far', 'About four times as far', 'The same', 'Half as far'], 1, 'Braking distance grows with the square of speed, so double the speed takes about four times the distance.', 'State CDL manual, Section 2'),
    Q('When should you use your hazard warning flashers and set out reflective triangles?', ['When parked legally at a truck stop', 'When stopped on or beside the road', 'Only at night', 'Never on highways'], 1, 'Warn other drivers whenever you\u2019re stopped on or by the roadway: flashers first, then triangles.', 'State CDL manual, Section 2'),
    Q('What is the main reason for a pre-trip inspection?', ['It is optional', 'Safety: find problems before they cause a crash or breakdown', 'Only to fill out a log', 'To check fuel price'], 1, 'Inspections catch defects that could cause a crash. Drivers are responsible for checking the vehicle.', 'State CDL manual, Section 2'),
    Q('Your vehicle starts to skid on a slippery road. What do you do first?', ['Brake hard', 'Stop braking or accelerating and steer where you want to go', 'Turn the wheel the opposite way hard', 'Shift into neutral and coast'], 1, 'Take your foot off the brake (or gas), steer, and countersteer as the vehicle straightens.', 'State CDL manual, Section 2'),
  ],

  'CDL-201': [
    Q('What does Class B cover?', ['Any combination over 26,001 lbs', 'A single vehicle of 26,001 lbs or more, or one towing a trailer of 10,000 lbs or less', 'Only passenger cars', 'Motorcycles'], 1, 'Class B is a heavy straight truck or bus: a single vehicle of 26,001+ lbs GVWR, towing no more than 10,000 lbs.', 'FMCSA CDL classes'),
    Q('Which knowledge tests does a Class B driver with air brakes take?', ['General Knowledge and Air Brakes', 'Only Combination Vehicles', 'Doubles/Triples', 'None'], 0, 'Class B drivers take General Knowledge, plus Air Brakes if the truck has them.', 'State DMV knowledge test lists'),
    Q('Who must provide your behind-the-wheel training for a first CDL?', ['Any licensed driver', 'A provider on FMCSA\u2019s Training Provider Registry', 'Your employer, always', 'Nobody, it\u2019s optional'], 1, 'Entry-level driver training must come from a provider listed on the Training Provider Registry.', 'FMCSA ELDT rules'),
    Q('Can simulator time count as behind-the-wheel training?', ['Yes, all of it', 'Yes, half', 'No', 'Only at night'], 2, 'A simulation device cannot be used for behind-the-wheel instruction.', 'FMCSA ELDT guidance'),
    Q('What score must you reach on the ELDT theory assessment?', ['60%', '70%', '80%', '100%'], 2, 'Driver-trainees need an overall score of at least 80% on the theory assessment.', 'FMCSA ELDT final rule'),
  ],

  'CDL-301': [
    Q('What does Class A cover?', ['Single vehicles only', 'A combination of 26,001+ lbs where the towed unit is over 10,000 lbs', 'Buses only', 'Pickup trucks'], 1, 'Class A is a combination vehicle of 26,001+ lbs GCWR towing more than 10,000 lbs.', 'FMCSA CDL classes'),
    Q('Which extra knowledge test does Class A require?', ['Combination Vehicles', 'School Bus', 'Passenger', 'Motorcycle'], 0, 'Class A adds the Combination Vehicles test to General Knowledge and Air Brakes.', 'State DMV knowledge test lists'),
    Q('When coupling, what do you check before backing under the trailer?', ['Radio station', 'That the trailer is at the right height, a bit lower than the fifth wheel', 'Fuel level', 'Nothing'], 1, 'The trailer should be just low enough that it is raised slightly when the tractor backs under it.', 'State CDL manual, Combination Vehicles'),
    Q('After coupling, how do you test the connection?', ['Drive away fast', 'Pull gently forward in low gear with the trailer brakes locked', 'Honk the horn', 'Check the mirrors only'], 1, 'The tug test: pull forward gently against locked trailer brakes to make sure the fifth wheel is locked.', 'State CDL manual, Combination Vehicles'),
    Q('What is the biggest rollover risk in combination vehicles?', ['Driving slowly', 'Taking curves and ramps too fast', 'Using mirrors', 'Light loads in the rear'], 1, 'High center of gravity plus speed on curves causes rollovers. Slow well below posted ramp speeds.', 'State CDL manual, Combination Vehicles'),
  ],

  'CDL-401': [
    Q('What is \u201csurge\u201d in a partly full tank?', ['Engine noise', 'Liquid sloshing forward and back, pushing the truck', 'Tire pressure loss', 'Fuel leak'], 1, 'Liquid movement in a partly full tank pushes the vehicle, especially when starting and stopping.', 'State CDL manual, Tank Vehicles'),
    Q('What do baffles do in a tank?', ['Keep liquid cold', 'Reduce front-to-back surge', 'Stop side-to-side surge completely', 'Measure the load'], 1, 'Baffles slow front-to-back surge. Side-to-side surge can still happen.', 'State CDL manual, Tank Vehicles'),
    Q('Why is an unbaffled (smooth bore) tank harder to stop?', ['It is lighter', 'Nothing slows the liquid, so forward-and-back surge is strong', 'Its brakes are weaker', 'It is not harder'], 1, 'Smooth bore tanks have nothing to slow the liquid, so surge is strong.', 'State CDL manual, Tank Vehicles'),
    Q('Why must tanks never be filled completely?', ['To save money', 'Liquids expand as they warm', 'It is too heavy', 'Inspectors forbid it'], 1, 'Liquids expand as they warm, so leave outage (space) in the tank.', 'State CDL manual, Tank Vehicles'),
  ],

  'CDL-402': [
    Q('Which trailer is most likely to turn over in doubles and triples?', ['The first one', 'The last one', 'The middle one', 'They are all equal'], 1, 'The rearmost trailer is most likely to roll over because of the crack-the-whip effect.', 'State CDL manual, Doubles and Triples'),
    Q('Where should the heaviest trailer go?', ['At the back', 'First, right behind the tractor', 'In the middle', 'It doesn\u2019t matter'], 1, 'Put the heaviest trailer first, behind the tractor.', 'State CDL manual, Doubles and Triples'),
    Q('Which CDL class is the Doubles/Triples endorsement valid for?', ['Class A only', 'Class B', 'Class C', 'All classes'], 0, 'The T endorsement is for Class A only.', 'State DMV endorsement tables'),
    Q('What device connects the second trailer to the first?', ['A fifth wheel on the tractor', 'A converter dolly', 'A hitch ball', 'A tow strap'], 1, 'A converter dolly carries the front of the second trailer.', 'State CDL manual, Doubles and Triples'),
  ],

  'CDL-403': [
    Q('Besides the knowledge test, what does a first-time hazmat endorsement need?', ['Nothing', 'A TSA background check', 'A Class C license only', 'A medical waiver'], 1, 'Hazmat (H) and tank-hazmat (X) applicants must pass a TSA security threat assessment.', 'State DMV hazmat endorsement pages'),
    Q('What does the X endorsement combine?', ['Passenger and school bus', 'Tank and hazmat', 'Doubles and triples', 'Air brakes and tank'], 1, 'X combines the Tank (N) and Hazmat (H) endorsements.', 'State DMV endorsement tables'),
    Q('What must be in a driver\u2019s reach while hauling hazmat?', ['A cookbook', 'Shipping papers', 'Spare tire', 'The bill of sale'], 1, 'Shipping papers must be within reach (or on the seat or in the door pouch when out of the cab).', 'State CDL manual, Hazardous Materials'),
    Q('Who gives first-time H applicants their required theory training?', ['Anyone', 'A provider on FMCSA\u2019s Training Provider Registry', 'The shipper', 'No training needed'], 1, 'Hazmat theory training under ELDT comes from a registered provider before the knowledge test.', 'FMCSA ELDT rules'),
  ],

  'CDL-404': [
    Q('The Passenger (P) endorsement is needed for a vehicle designed to carry how many?', ['8 or more including the driver', '16 or more including the driver', '30 or more', 'Any number'], 1, 'P is required for vehicles designed to transport 16 or more passengers, including the driver.', 'State DMV endorsement tables'),
    Q('Do you need a skills test for the School Bus (S) endorsement?', ['No', 'Yes, in a school bus', 'Only for Class A', 'Only at night'], 1, 'S requires a knowledge test and a skills test in a school bus.', 'State DMV endorsement pages'),
    Q('Can you hold an S endorsement without a P endorsement?', ['Yes', 'No, school bus drivers also need P', 'Only in summer', 'Only with Class A'], 1, 'School bus drivers must also have the Passenger endorsement.', 'State DMV endorsement pages'),
    Q('Where must a bus stop at a railroad crossing?', ['On the tracks', 'Between 15 and 50 feet before the nearest rail', 'After crossing', 'It never stops'], 1, 'Stop 15 to 50 feet before the nearest rail, look and listen, then cross without shifting gears.', 'State CDL manual, Passenger Transport'),
  ],

  'CAP-001': [
    Q('What federal ID card do mariners need to work on most commercial vessels?', ['A passport', 'A TWIC card', 'A CDL', 'A pilot certificate'], 1, 'The Transportation Worker Identification Credential (TWIC) is required for Coast Guard licenses.', 'USCG / TSA'),
    Q('Which side of a boat is port?', ['Right, facing forward', 'Left, facing forward', 'The back', 'The front'], 1, 'Port is the left side when facing the bow; starboard is the right.', 'Boating basics'),
    Q('What color is a boat\u2019s starboard sidelight?', ['Red', 'Green', 'White', 'Yellow'], 1, 'Starboard (right) is green; port (left) is red.', 'Navigation Rules'),
    Q('When does sea time start counting toward a Coast Guard license?', ['At birth', 'Underway time logged and signed by the vessel owner or operator', 'Only time on cruise ships', 'Only on weekends'], 1, 'Sea service must be documented, usually on forms signed by the vessel owner or captain.', 'USCG sea service documentation'),
  ],

  'CAP-101': [
    Q('How many paying passengers can an OUPV (Six-Pack) captain carry?', ['2', '6', '12', '49'], 1, 'The OUPV license allows up to six paying passengers on uninspected vessels.', 'USCG OUPV'),
    Q('How much boating experience do most OUPV applicants document?', ['30 days', '90 days', 'About 360 days, with 90 in the last 3 years', '1,000 days'], 2, 'Most applicants need 360 days of qualifying experience, including 90 days in the last three years.', 'USCG OUPV requirements'),
    Q('What is the minimum age for an OUPV license?', ['16', '18', '21', '25'], 1, 'Applicants must be at least 18.', 'USCG OUPV requirements'),
    Q('Two power-driven vessels meet head-on. What do both do?', ['Both turn left', 'Both turn to starboard (right)', 'The bigger one stops', 'Both speed up'], 1, 'In a head-on situation, each vessel alters course to starboard.', 'Navigation Rules, Rule 14'),
  ],

  'CAP-201': [
    Q('What decides whether a Master license is 25, 50 or 100 ton?', ['The test score', 'The size of the vessels in your sea time', 'Your age', 'The state you live in'], 1, 'Tonnage is set by the gross tonnage of the vessels you logged your days on.', 'USCG 46 CFR 11.422'),
    Q('What can a Master license do that an OUPV can\u2019t?', ['Nothing', 'Operate inspected vessels with more passengers', 'Fly drones', 'Drive trucks'], 1, 'A Master license covers inspected vessels and more passengers, up to its tonnage.', 'USCG Master license'),
    Q('Do you need an OUPV before applying for a Master license?', ['Yes, always', 'No, you can go straight to Master if you meet the requirements', 'Only for 100 ton', 'Only near coastal'], 1, 'The Coast Guard does not require an OUPV first.', 'USCG Master requirements'),
    Q('Who is the stand-on vessel when a power-driven vessel crosses from your right?', ['You', 'The vessel on your right', 'The faster one', 'Neither'], 1, 'In a crossing situation, the vessel with the other on its starboard side gives way.', 'Navigation Rules, Rule 15'),
  ],

  'CAP-301': [
    Q('How far offshore does a Near Coastal license allow?', ['3 miles', '12 miles', 'Up to 200 miles', 'Unlimited'], 2, 'Near Coastal covers operations up to 200 miles offshore.', 'USCG Master Near Coastal'),
    Q('How much sea time does Master Near Coastal usually require?', ['360 days', '720 days, with 360 beyond the boundary line', '90 days', '30 days'], 1, 'Master Near Coastal requires 720 days, with 360 outside the boundary line.', 'USCG requirements summary'),
    Q('What does a red, right, returning rule mean in U.S. waters?', ['Keep red buoys on your right when returning from sea', 'Keep red buoys on your left always', 'Red buoys mean stop', 'Turn right at red buoys'], 0, 'Returning from sea, keep red aids to navigation on your starboard (right) side.', 'U.S. Aids to Navigation'),
    Q('Which publication lists tides for a harbor?', ['A road atlas', 'Tide tables', 'A dictionary', 'A CDL manual'], 1, 'Tide tables give the times and heights of high and low water.', 'Navigation basics'),
  ],

  'CAP-401': [
    Q('What license must you hold before adding Assistance Towing?', ['A CDL', 'An OUPV or Master license', 'A drone license', 'None'], 1, 'Assistance Towing is an endorsement added to an OUPV or Master license.', 'USCG Assistance Towing'),
    Q('Before towing a disabled boat, what is the first priority?', ['Speed', 'Everyone\u2019s safety, including the people on the disabled boat', 'The paperwork', 'Fuel price'], 1, 'Make sure people are safe and wearing life jackets before rigging the tow.', 'Assistance Towing course'),
    Q('Why keep a tow line long in rough water?', ['It looks better', 'It absorbs shock and keeps the boats from colliding', 'It saves line', 'No reason'], 1, 'A longer line stretches and absorbs shock, and keeps the tow from running into you.', 'Assistance Towing course'),
  ],

  'PIL-101': [
    Q('What is the minimum age for a Remote Pilot certificate?', ['14', '16', '18', '21'], 1, 'Part 107 applicants must be at least 16.', 'FAA 14 CFR 107.61'),
    Q('How often must a Remote Pilot complete recurrent training?', ['Every 6 months', 'Every 12 months', 'Within 24 months', 'Never'], 2, 'Remote pilots take recurrent training within 24 months of their last test or training.', 'FAA AIM 11-5'),
    Q('What is the maximum altitude for a small drone under Part 107, in most places?', ['200 feet above ground', '400 feet above ground', '1,000 feet', 'No limit'], 1, 'Stay at or below 400 feet above ground level, or within 400 feet of a structure.', 'FAA Part 107'),
    Q('Who must be able to see the drone during flight?', ['Nobody', 'The remote pilot or a visual observer, with unaided vision', 'Only a camera', 'Air traffic control'], 1, 'The drone must stay within visual line of sight of the remote pilot or a visual observer.', 'FAA Part 107'),
    Q('Do you need an instructor\u2019s endorsement before the Part 107 knowledge test?', ['Yes', 'No', 'Only over 18', 'Only for night'], 1, 'The Part 107 initial knowledge test has no instructor endorsement requirement.', 'FAA AIM 11-5'),
    Q('What is the name of the Part 107 initial knowledge test?', ['Private Pilot Airplane', 'Unmanned Aircraft General \u2013 Small (UAG)', 'Instrument Rating', 'TRUST'], 1, 'The initial exam is Unmanned Aircraft General \u2013 Small (UAG). TRUST is the recreational test.', 'FAA: Become a Drone Pilot'),
  ],

  'PIL-201': [
    Q('What do you need before taking the Private Pilot knowledge test?', ['Nothing', 'An instructor endorsement or an approved-school graduation certificate', 'A college degree', 'A drone license'], 1, 'You need a written statement or logbook endorsement from an instructor, or an approved-school certificate.', 'FAA knowledge test requirements'),
    Q('What score passes most FAA knowledge tests?', ['50%', '60%', '70%', '90%'], 2, 'The FAA passing grade is 70%.', 'FAA / AOPA'),
    Q('What are the four forces of flight?', ['Lift, weight, thrust, drag', 'Speed, height, fuel, wind', 'Pitch, roll, yaw, spin', 'Push, pull, lift, fall'], 0, 'Lift opposes weight; thrust opposes drag.', 'FAA Pilot\u2019s Handbook of Aeronautical Knowledge'),
    Q('What does increasing the angle of attack past the critical angle cause?', ['More lift forever', 'A stall', 'More speed', 'Nothing'], 1, 'Beyond the critical angle of attack, airflow separates and the wing stalls, at any airspeed.', 'FAA Pilot\u2019s Handbook of Aeronautical Knowledge'),
  ],

  'PIL-301': [
    Q('What does an instrument rating let a pilot do?', ['Fly drones', 'Fly in clouds and low visibility under instrument flight rules', 'Carry passengers for hire', 'Fly without a medical'], 1, 'The instrument rating allows flight under IFR in instrument conditions.', 'FAA instrument rating'),
    Q('Which instrument shows the aircraft\u2019s attitude relative to the horizon?', ['Altimeter', 'Attitude indicator', 'Airspeed indicator', 'Compass'], 1, 'The attitude indicator shows pitch and bank against an artificial horizon.', 'FAA Instrument Flying Handbook'),
    Q('What is spatial disorientation?', ['Getting lost on a map', 'The body\u2019s senses giving a false sense of position, especially without outside references', 'Engine failure', 'Radio trouble'], 1, 'Without visual references the inner ear can mislead you. Trust the instruments.', 'FAA Instrument Flying Handbook'),
  ],

  'PIL-401': [
    Q('What does a commercial pilot certificate allow?', ['Flying for compensation or hire, within its limits', 'Flying only for fun', 'Instructing without a rating', 'Flying airliners as captain'], 0, 'Commercial pilots may fly for compensation or hire within the limits of their certificate.', 'FAA commercial pilot'),
    Q('Which certificate is needed before commercial?', ['None', 'Private pilot', 'Drone license', 'Flight engineer'], 1, 'Commercial training builds on a private pilot certificate.', 'FAA certification path'),
    Q('Why do most pilot jobs need an instrument rating too?', ['It is cheaper', 'Paid flying often happens in clouds and low visibility', 'It is required for drones', 'It isn\u2019t needed'], 1, 'Commercial work regularly meets instrument conditions.', 'FAA certification path'),
  ],

  'PIL-501': [
    Q('What is a ULD in air cargo?', ['A pilot license', 'A unit load device: a container or pallet loaded onto the aircraft', 'An airport code', 'A fuel type'], 1, 'Unit load devices let cargo be loaded and unloaded as single units.', 'Air cargo operations'),
    Q('Why must cargo weight be recorded accurately?', ['For billing only', 'Weight and balance affect safe flight', 'It doesn\u2019t matter', 'To pick music'], 1, 'Aircraft weight and balance must stay within limits for safe takeoff and flight.', 'Air cargo operations'),
    Q('What do dangerous goods rules cover in air cargo?', ['Only food', 'How hazardous items are identified, packed and declared', 'Pilot uniforms', 'Ticket prices'], 1, 'Dangerous goods must be classified, packed, marked and declared correctly.', 'Air cargo operations'),
  ],

  'BRK-101': [
    Q('What does a freight broker do?', ['Drives the truck', 'Arranges transportation between shippers and carriers', 'Builds trailers', 'Writes traffic tickets'], 1, 'A broker arranges freight moves between shippers and motor carriers for pay.', 'FMCSA broker definition'),
    Q('What document confirms the rate and terms for one load with a carrier?', ['A rate confirmation', 'A birth certificate', 'A title', 'A receipt for fuel'], 0, 'The rate confirmation records the agreed rate, pickup and delivery details.', 'Brokerage operations'),
    Q('Before booking a carrier, what should you verify?', ['Their favorite music', 'Active operating authority, insurance and safety record', 'Truck color', 'Nothing'], 1, 'Check that the carrier has active authority, insurance on file and an acceptable safety record.', 'Carrier vetting'),
    Q('Shipper pays $2,400; carrier is paid $2,000. What is the broker\u2019s gross margin?', ['$200', '$400', '$2,000', '$4,400'], 1, '$2,400 minus $2,000 is $400.', 'Rate math'),
    Q('That $400 is what percent of the $2,400 shipper rate?', ['About 10%', 'About 16.7%', '25%', '40%'], 1, '400 divided by 2,400 is about 0.167, or 16.7%.', 'Rate math'),
  ],

  'BRK-201': [
    Q('How much financial security must a property broker keep?', ['$10,000', '$25,000', '$75,000', '$750,000'], 2, 'Brokers must keep a $75,000 surety bond or trust fund.', '49 CFR 387.307'),
    Q('Where do first-time brokers apply for authority?', ['The state DMV', 'FMCSA\u2019s Unified Registration System (URS)', 'The IRS', 'The Coast Guard'], 1, 'New broker applicants register through URS.', 'FMCSA broker registration'),
    Q('What is Form BOC-3?', ['A tax form', 'The designation of process agents', 'A driver\u2019s log', 'A bill of lading'], 1, 'BOC-3 names process agents; a broker may name itself in the state where it writes contracts.', 'FMCSA broker registration'),
    Q('If the bond drops below $75,000 and isn\u2019t restored, what happens?', ['Nothing', 'FMCSA suspends the broker\u2019s authority', 'A small fine only', 'The bond doubles'], 1, 'Since January 16, 2026, authority is suspended if security isn\u2019t replenished within 7 business days of notice.', 'FMCSA financial responsibility rule'),
    Q('How long must brokers keep a record of each transaction?', ['30 days', '1 year', '3 years', 'Forever'], 2, 'Brokers keep records of each transaction for three years.', 'FMCSA broker records rule'),
  ],

  'BRK-301': [
    Q('What is drayage?', ['Long-haul trucking', 'Short truck moves of containers to and from rail yards or ports', 'Air freight', 'Barge loading'], 1, 'Drayage moves containers short distances between ports, rail ramps and warehouses.', 'Intermodal operations'),
    Q('What makes freight \u201cintermodal\u201d?', ['It uses one truck', 'It moves in one container across two or more modes, like rail and truck', 'It is very small', 'It is illegal'], 1, 'Intermodal freight stays in the same container while switching modes.', 'Intermodal operations'),
    Q('Who issues freight forwarder authority for surface freight?', ['FMCSA', 'The FAA', 'The state police', 'Nobody'], 0, 'Freight forwarders register with FMCSA and carry the same $75,000 security requirement as brokers.', 'FMCSA'),
  ],

  'BRK-401': [
    Q('How many questions are on the Customs Broker License Exam?', ['50', '80', '100', '150'], 1, 'The CBLE is 80 multiple-choice questions.', 'CBP Publication 3433'),
    Q('What score passes the customs broker exam?', ['60%', '70%', '75%', '90%'], 2, 'A score of 75% is required to pass.', 'CBP exam announcements'),
    Q('Is the customs broker exam open book?', ['No', 'Yes', 'Only for the tariff', 'Only online'], 1, 'It is open book, based on designated editions of the HTSUS, Title 19 CFR and other references.', 'CBP'),
    Q('How long do examinees get?', ['2 hours', '3 hours', '4.5 hours', '8 hours'], 2, 'The exam allows four and a half hours (270 minutes).', 'CBP October 2024 exam directions'),
    Q('Which agency issues customs broker licenses?', ['FMCSA', 'U.S. Customs and Border Protection', 'The FAA', 'The Coast Guard'], 1, 'CBP issues licenses after the exam, an application and a background investigation.', 'CBP'),
  ],

  'YTH-101': [
    Q('Mr. DooBeFlunkin\u2019s S.T.O.P. starts with Slow down. What comes next?', ['Talk fast', 'Think', 'Throw it', 'Tell a joke'], 1, 'S.T.O.P.: Slow down, Think, Observe, Prove.', 'Mr. DooBeFlunkin'),
    Q('Five students are on the bus and eight more get on. How many MORE got on than were there?', ['13', '3', '5', '8'], 1, '8 minus 5 is 3. The question asks how many more, not how many in all.', 'Mr. DooBeFlunkin, \u201cLast Bus\u201d'),
    Q('What is the smartest thing to say when you\u2019re not sure?', ['\u201cI\u2019m right anyway\u201d', '\u201cI don\u2019t know yet\u201d', 'Nothing ever', '\u201cThat\u2019s easy\u201d'], 1, '\u201cI don\u2019t know yet\u201d means you\u2019re still learning.', 'Mr. DooBeFlunkin'),
  ],

  'YTH-201': [
    Q('You have a big project due Friday. What is the best first step?', ['Start Thursday night', 'Break it into small parts with a day for each', 'Ask someone else to do it', 'Wait until it feels easy'], 1, 'Planning small steps across the week makes big work manageable.', 'Study Smart'),
    Q('You got a quiz back with mistakes. What helps most?', ['Throw it away', 'Write down why each mistake happened', 'Hide it', 'Only look at the grade'], 1, 'An error log shows what to practice next.', 'Study Smart'),
    Q('Which is a good way to check your understanding?', ['Explain it to someone in your own words', 'Read it once quickly', 'Copy a friend', 'Skip the hard parts'], 0, 'If you can explain it simply, you understand it.', 'Study Smart'),
  ],

  'MED-101': [
    Q('What does the suffix "-itis" mean?', ['Removal', 'Inflammation', 'Study of', 'Pain'], 1, 'Appendicitis is inflammation of the appendix; tonsillitis, of the tonsils.', 'Medical Language, unit 1'),
    Q('The prefix "brady-" means:', ['Fast', 'Slow', 'Large', 'Small'], 1, 'Bradycardia is a slow heart rate; tachycardia is a fast one.', 'Medical Language, unit 2'),
    Q('"Hepat/o" refers to which organ?', ['Kidney', 'Heart', 'Liver', 'Lung'], 2, 'Hepatitis is inflammation of the liver.', 'Medical Language, unit 3'),
    Q('Which word means "toward the front of the body"?', ['Posterior', 'Anterior', 'Lateral', 'Distal'], 1, 'Anterior is front; posterior is back.', 'Medical Language, unit 4'),
  ],
  'MED-110': [
    Q('What is the largest artery in the body?', ['Pulmonary vein', 'Aorta', 'Carotid artery', 'Femoral artery'], 1, 'The aorta carries blood from the left ventricle to the whole body. Find it in /anatomy and fly the bloodstream.', 'BodyParts3D explorer'),
    Q('What is the longest bone in the body?', ['Humerus', 'Tibia', 'Femur', 'Spine'], 2, 'The femur, the thigh bone, is the longest and strongest bone.', 'Anatomy, unit 2'),
    Q('How many chambers does the human heart have?', ['Two', 'Three', 'Four', 'Six'], 2, 'Two atria and two ventricles.', 'Anatomy, unit 5'),
    Q('Which vessels carry blood back to the heart?', ['Arteries', 'Veins', 'Capillaries only', 'Lymph nodes'], 1, 'Veins return blood to the heart; arteries carry it away.', 'Anatomy, unit 5'),
  ],
  'MED-130': [
    Q('For adult CPR, how fast should chest compressions be?', ['60 to 80 a minute', '80 to 100 a minute', '100 to 120 a minute', '140 to 160 a minute'], 2, 'Push hard and fast: 100 to 120 compressions a minute.', 'American Heart Association CPR guidelines'),
    Q('How deep should compressions be on an adult?', ['About 1 inch', 'At least 2 inches, not more than 2.4', 'About 4 inches', 'As deep as possible'], 1, 'At least 2 inches (5 cm) but not more than 2.4 inches (6 cm).', 'American Heart Association CPR guidelines'),
    Q('One rescuer, adult CPR: what is the ratio of compressions to breaths?', ['15:2', '30:2', '5:1', '50:5'], 1, '30 compressions, then 2 breaths.', 'American Heart Association CPR guidelines'),
    Q('What should you do first when you find someone collapsed?', ['Give water', 'Check the scene is safe', 'Move them to a car', 'Start rescue breaths'], 1, 'Make sure the scene is safe for you, then check responsiveness and call for help.', 'First aid, unit 1'),
  ],
  'MED-140': [
    Q('At standard paper speed, how long is one small box?', ['0.02 s', '0.04 s', '0.20 s', '1 s'], 1, 'At 25 mm a second, one 1 mm box is 0.04 s; a big box of five is 0.20 s.', 'EKG Lab, Learn'),
    Q('There are 4 big boxes between two R waves. What is the rate?', ['50', '60', '75', '100'], 2, '300 divided by the big boxes: 300 / 4 = 75 a minute.', 'EKG Lab, calipers'),
    Q('What is a normal PR interval?', ['0.04 to 0.10 s', '0.12 to 0.20 s', '0.24 to 0.40 s', 'Over 0.40 s'], 1, 'Longer than 0.20 s, with every P conducted, is first-degree AV block.', 'EKG Lab, Learn'),
    Q('An irregularly irregular rhythm with no clear P waves is most likely:', ['Sinus rhythm', 'Atrial fibrillation', 'Third-degree block', 'Asystole'], 1, 'Atrial fibrillation: a wavy baseline and no organised P waves.', 'EKG Lab, Read a strip'),
    Q('The PR gets longer each beat until one P wave is not followed by a QRS. This is:', ['Type II second-degree block', 'Wenckebach (type I second-degree block)', 'First-degree block', 'Atrial flutter'], 1, 'Longer, longer, longer, drop: Wenckebach.', 'EKG Lab, Learn'),
    Q('Where does V1 go?', ['5th intercostal space, midclavicular line', '4th intercostal space, right edge of the sternum', 'Left midaxillary line', 'Right shoulder'], 1, 'V1 is the 4th intercostal space at the right sternal border; V2 mirrors it on the left.', 'EKG Lab, 12-lead placement'),
    Q('Which of these rhythms is NOT shockable?', ['Ventricular fibrillation', 'Pulseless ventricular tachycardia', 'Asystole', 'None of them are shockable'], 2, 'Asystole needs CPR and a search for causes; shocks do not help a flat line.', 'American Heart Association ACLS guidance'),
    Q('Raised ST segments in an awake patient with chest pain suggest:', ['A normal finding', 'A heart attack in progress', 'Low potassium only', 'A loose lead every time'], 1, 'Treat it as a STEMI until proven otherwise and get help fast.', 'EKG Lab, Monitor'),
  ],
  'MED-120': [
    Q('What is a normal resting heart rate for an adult?', ['30 to 50', '60 to 100', '110 to 140', '150 to 180'], 1, '60 to 100 beats a minute is the usual adult resting range.', 'Physiology, unit 2'),
    Q('Where does oxygen pass from the lungs into the blood?', ['Bronchi', 'Alveoli', 'Trachea', 'Diaphragm'], 1, 'Gas exchange happens across the thin walls of the alveoli.', 'Physiology, unit 3'),
    Q('Which organ makes insulin?', ['Liver', 'Pancreas', 'Spleen', 'Thyroid'], 1, 'Beta cells in the pancreas make insulin, which lowers blood sugar.', 'Physiology, unit 6'),
    Q('What happens to heart rate as blood is lost?', ['It falls', 'It rises', 'It stays the same', 'It stops at once'], 1, 'The heart speeds up to keep blood pressure up. Watch it happen on the Operating Room monitor.', 'Physiology, unit 2; Operating Room'),
  ],
  'MED-201': [
    Q('Federal rules require nurse aide training of at least how many hours?', ['16', '40', '75', '200'], 2, 'At least 75 hours, including at least 16 hours of supervised practical training.', '42 CFR 483.152'),
    Q('What is the single best way to stop the spread of infection?', ['Wearing a mask all day', 'Hand hygiene', 'Opening windows', 'Antibiotics'], 1, 'Clean hands before and after every resident contact.', 'CDC hand hygiene guidance'),
    Q('A resident refuses a bath. What do you do?', ['Bathe them anyway', 'Respect the choice and tell the nurse', 'Ignore it', 'Call their family to insist'], 1, 'Residents have the right to refuse care. Report it so the nurse can follow up.', 'Resident rights, 42 CFR 483.10'),
  ],
  'MED-210': [
    Q('In START triage, what color tag does a patient needing immediate care get?', ['Green', 'Yellow', 'Red', 'Black'], 2, 'Red is immediate, yellow delayed, green minor, black expectant or deceased.', 'START triage'),
    Q('What is the range of the Glasgow Coma Scale?', ['0 to 10', '3 to 15', '1 to 20', '5 to 25'], 1, 'Eyes 1 to 4, verbal 1 to 5, motor 1 to 6: 3 to 15 in all.', 'Glasgow Coma Scale'),
    Q('Which body certifies EMTs nationally?', ['FAA', 'National Registry of Emergency Medical Technicians', 'FMCSA', 'AAMC'], 1, 'The National Registry gives the national exam; the state then issues the license.', 'NREMT'),
    Q('What is the first priority at any emergency scene?', ['Patient history', 'Scene safety', 'Vital signs', 'Transport'], 1, 'An injured rescuer helps no one. Check the scene first.', 'EMT Theory, unit 1'),
  ],
  'MED-220': [
    Q('What does OSATS stand for?', ['Operating Surgical Assessment and Training System', 'Objective Structured Assessment of Technical Skills', 'Online Surgical Aptitude Test Series', 'Open Suture and Tie Skills'], 1, 'OSATS is the standard rating scale for surgical skill. Score yourself at /osats.', 'Martin et al., Br J Surg 1997'),
    Q('In the WHO Surgical Safety Checklist, which pause happens just before the incision?', ['Sign in', 'Time out', 'Sign out', 'Debrief'], 1, 'The team confirms patient, site and procedure in the time out.', 'WHO Surgical Safety Checklist'),
    Q('In the Operating Room, what should come before cautery on a bleeding field?', ['A second incision', 'Suction to find the source', 'Closing the wound', 'Nothing'], 1, 'Clear the blood, find the source, then cauterise it. Cautery on dry tissue only burns.', 'Operating Room, Bleeding control'),
    Q('What does "economy of motion" mean?', ['Using cheap tools', 'Reaching the goal with the shortest, smoothest path', 'Operating quickly at any cost', 'Using one hand only'], 1, 'Straight, smooth, purposeful movement. The Operating Room measures it as straightness and jerk.', 'OSATS; Operating Room'),
  ],
  'MED-230': [
    Q('Which imaging method uses no ionizing radiation and no magnet?', ['CT', 'X-ray', 'Ultrasound', 'MRI'], 2, 'Ultrasound uses sound waves.', 'Imaging Basics, unit 3'),
    Q('What does MRI use to make images?', ['X-rays', 'Strong magnetic fields and radio waves', 'Sound waves', 'Visible light'], 1, 'MRI has no ionizing radiation, but metal in the body must be checked first.', 'Imaging Basics, unit 4'),
    Q('Fluoroscopy is:', ['A still X-ray photo', 'Real-time moving X-ray imaging', 'A kind of ultrasound', 'A blood test'], 1, 'It shows X-ray images live, used to guide catheters. Try it in the Operating Room vessel module.', 'Imaging Basics, unit 2'),
  ],
  'MED-301': [
    Q('Which federal law protects the privacy of patient health information?', ['FMLA', 'HIPAA', 'OSHA', 'ADA'], 1, 'The HIPAA Privacy Rule protects identifiable health information.', 'HIPAA Privacy Rule, 45 CFR Part 164'),
    Q('Informed consent means the patient:', ['Signed any form', 'Understands the risks, benefits and options, and agrees freely', 'Was told what will happen', 'Has insurance'], 1, 'Understanding and free agreement, not just a signature.', 'Ethics, unit 2'),
    Q('Before giving a medication, how many patient identifiers should you check?', ['None', 'At least two', 'Only the room number', 'Only the name'], 1, 'Use at least two identifiers, such as name and date of birth. A room number is not one.', 'The Joint Commission National Patient Safety Goals'),
  ],
  'MED-401': [
    Q('How many scored sections does the MCAT have?', ['Two', 'Three', 'Four', 'Six'], 2, 'Chemical/physical, CARS, biological/biochemical, and psychological/social.', 'AAMC'),
    Q('What is the range of the total MCAT score?', ['200 to 800', '472 to 528', '1 to 36', '0 to 100'], 1, 'Each section is 118 to 132; the total is 472 to 528.', 'AAMC'),
    Q('After medical school, doctors train in their specialty during:', ['Internship only', 'Residency', 'A gap year', 'Undergrad'], 1, 'Residency lasts about 3 to 7 years depending on the specialty.', 'Pre-Med Pathway, unit 6'),
  ],
  'YTH-301': [
    Q('What age do you need to be to take the FAA drone pilot test?', ['12', '14', '16', '21'], 2, 'You must be 16 for a Part 107 Remote Pilot certificate.', 'FAA 14 CFR 107.61'),
    Q('Which job moves freight between shippers and trucks without driving?', ['Freight broker', 'Pilot', 'Deckhand', 'Mechanic'], 0, 'Brokers arrange the moves; carriers drive them.', 'Career Explorer'),
    Q('Which license lets a captain take six paying passengers fishing?', ['CDL', 'OUPV (Six-Pack)', 'Drone license', 'Customs broker'], 1, 'The OUPV, or Six-Pack, covers up to six paying passengers.', 'Career Explorer'),
  ],
};
