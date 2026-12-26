// Blueback Institute of Multimodal Transportation: course catalog.
// Every course is its own enrollment. Tuition lives in the database so the
// registrar can set it; free courses are marked here and can never be charged.

export const INSTITUTE = {
  name: 'Blueback Institute of Multimodal Transportation',
  short: 'Blueback Institute',
  city: 'Kansas City, Missouri',
  mission: 'Teach people who struggle with reading and tests how to learn and how to test, then train adults for transportation jobs and connect them to employers that pay a living wage.',
  mastery: 80,
};

export const TRACKS = [
  { id: 'core', name: 'Start Here', blurb: 'Discovery shows you every road, from trucks to the courtroom. The Learning Core gives you five weeks of reading, memory and test skills. Both are free.' },
  { id: 'cdl', name: 'CDL', blurb: 'Free permit prep through Class A and endorsements. Behind-the-wheel training comes from a partner school on FMCSA\u2019s Training Provider Registry.' },
  { id: 'captain', name: 'Captain', blurb: 'Coast Guard licenses from deckhand to near coastal. The app keeps the sea-time log; a USCG-approved provider gives the final exam.' },
  { id: 'pilot', name: 'Pilot', blurb: 'Starts with the Part 107 drone license, then airplane ground school. Flight hours come from a partner flight school.' },
  { id: 'broker', name: 'Broker', blurb: 'Four levels from freight agent to customs broker. Graduates of the first two work the Blueback Freight Exchange.' },
  { id: 'youth', name: 'Youth', blurb: 'Learn to Learn for ages 7 to 17, guided by Mr. DooBeFlunkin. No licensing content.' },
];

// units = mastery checks required before a certificate can be issued.
export const COURSES = [
  { id: 'DISC-100', track: 'core', level: 0, title: 'Discovery', units: 6, free: true, leadsTo: 'Choosing your track; the Certificate of Discovery', partner: null },
  { id: 'CORE-100', track: 'core', level: 0, title: 'Learning Core', units: 5, free: true, leadsTo: 'Every other course', partner: null },

  { id: 'CDL-101', track: 'cdl', level: 1, title: 'CDL Permit Prep', units: 6, free: true, leadsTo: 'Commercial learner\u2019s permit', partner: null },
  { id: 'CDL-201', track: 'cdl', level: 2, title: 'Class B Theory', units: 8, free: false, leadsTo: 'Box truck, dump truck and local delivery jobs', partner: 'Behind-the-wheel and skills test with a TPR-listed school' },
  { id: 'CDL-301', track: 'cdl', level: 3, title: 'Class A Theory', units: 10, free: false, leadsTo: 'Regional and over-the-road tractor-trailer jobs', partner: 'Behind-the-wheel and skills test with a TPR-listed school' },
  { id: 'CDL-401', track: 'cdl', level: 4, title: 'Tanker Endorsement (N)', units: 3, free: false, leadsTo: 'Fuel and liquid bulk hauling', partner: null },
  { id: 'CDL-402', track: 'cdl', level: 4, title: 'Doubles/Triples Endorsement (T)', units: 3, free: false, leadsTo: 'Linehaul', partner: null },
  { id: 'CDL-403', track: 'cdl', level: 4, title: 'Hazmat (H) and Tank-Hazmat (X)', units: 5, free: false, leadsTo: 'Hazmat and fuel hauling', partner: 'TSA background check' },
  { id: 'CDL-404', track: 'cdl', level: 4, title: 'Passenger (P) and School Bus (S)', units: 5, free: false, leadsTo: 'Transit and school routes', partner: 'Skills test in a bus' },

  { id: 'CAP-001', track: 'captain', level: 0, title: 'Deckhand Starter', units: 4, free: false, leadsTo: 'Deckhand on river and harbor boats', partner: 'TWIC application, first aid and CPR' },
  { id: 'CAP-101', track: 'captain', level: 1, title: 'OUPV (Six-Pack) Inland', units: 8, free: false, leadsTo: 'Charters and tours with up to 6 paying passengers', partner: 'USCG-approved course exam; about 360 days of sea time' },
  { id: 'CAP-201', track: 'captain', level: 2, title: 'Master 25/50/100 Ton Inland', units: 8, free: false, leadsTo: 'Inspected vessels: water taxis, tour boats', partner: 'USCG-approved course exam' },
  { id: 'CAP-301', track: 'captain', level: 3, title: 'Near Coastal Upgrade', units: 5, free: false, leadsTo: 'Operations up to 200 miles offshore', partner: '720 days of sea time' },
  { id: 'CAP-401', track: 'captain', level: 4, title: 'Assistance Towing', units: 3, free: false, leadsTo: 'Boat towing and salvage', partner: 'Requires OUPV or Master' },

  { id: 'PIL-101', track: 'pilot', level: 1, title: 'Remote Pilot (Part 107 Drone)', units: 6, free: false, leadsTo: 'Paid drone work: inspection, mapping, real estate, film', partner: 'FAA knowledge test at a testing center' },
  { id: 'PIL-201', track: 'pilot', level: 2, title: 'Private Pilot Ground School', units: 10, free: false, leadsTo: 'Flying for yourself', partner: 'Flight training with an instructor' },
  { id: 'PIL-301', track: 'pilot', level: 3, title: 'Instrument Rating Ground School', units: 8, free: false, leadsTo: 'Flying in clouds; needed for most pilot jobs', partner: 'Instrument flight training' },
  { id: 'PIL-401', track: 'pilot', level: 4, title: 'Commercial Pilot Ground School', units: 8, free: false, leadsTo: 'Paid flying, airlines and air cargo', partner: 'Commercial flight training' },
  { id: 'PIL-501', track: 'pilot', level: 5, title: 'Air Cargo Operations', units: 4, free: false, leadsTo: 'Air cargo terminal jobs', partner: 'Partner airports' },

  { id: 'BRK-101', track: 'broker', level: 1, title: 'Freight Agent and Dispatcher', units: 6, free: false, leadsTo: 'Booking loads on commission under Blueback\u2019s authority', partner: null },
  { id: 'BRK-201', track: 'broker', level: 2, title: 'Licensed Property Broker', units: 8, free: false, leadsTo: 'Your own FMCSA broker authority', partner: null },
  { id: 'BRK-301', track: 'broker', level: 3, title: 'Freight Forwarder and Intermodal', units: 8, free: false, leadsTo: 'Rail, drayage, barge and air cargo desks', partner: null },
  { id: 'BRK-401', track: 'broker', level: 4, title: 'Customs Broker Exam Prep', units: 10, free: false, leadsTo: 'CBP customs broker license', partner: 'CBP Customs Broker License Exam' },

  { id: 'YTH-101', track: 'youth', level: 1, title: 'Learn to Learn (ages 7\u201310)', units: 5, free: true, leadsTo: 'Stronger reading and test skills at school', partner: null },
  { id: 'YTH-201', track: 'youth', level: 2, title: 'Study Smart (ages 11\u201313)', units: 5, free: true, leadsTo: 'Planning and self-checking for schoolwork', partner: null },
  { id: 'YTH-301', track: 'youth', level: 3, title: 'Career Explorer (ages 14\u201317)', units: 5, free: true, leadsTo: 'Meeting the trades; Part 107 prep from age 16', partner: null },
];

export const course = id => COURSES.find(c => c.id === id) || null;

// Certificate programs: finish every course listed and the registrar issues
// the program certificate automatically. All are Blueback Institute
// certificates of completion, not government licenses.
export const ADVISOR = { name: 'Ezmerelda', role: 'Student advisor' };

export const PROGRAMS = [
  { id: 'DISCOVERY', title: 'Certificate of Discovery', courses: ['DISC-100'], blurb: 'Explored every Blueback track and chose a path.' },
  { id: 'LEARN', title: 'Learning Core Certificate', courses: ['CORE-100'], blurb: 'Mastered reading, memory and test-taking skills.' },
  { id: 'CDL-PATH', title: 'Commercial Driver Pathway Certificate', courses: ['CORE-100', 'CDL-101', 'CDL-301'], blurb: 'Permit prep and Class A theory, ready for behind-the-wheel training.' },
  { id: 'CAPTAIN-PATH', title: 'Captain Pathway Certificate', courses: ['CORE-100', 'CAP-001', 'CAP-101'], blurb: 'Deckhand basics and OUPV exam preparation.' },
  { id: 'PILOT-PATH', title: 'Pilot Pathway Certificate', courses: ['CORE-100', 'PIL-101', 'PIL-201'], blurb: 'Drone pilot and private pilot ground school.' },
  { id: 'BROKER-PATH', title: 'Freight Broker Certificate', courses: ['CORE-100', 'BRK-101', 'BRK-201'], blurb: 'Freight agent work and opening a licensed brokerage.' },
  { id: 'MULTIMODAL', title: 'Multimodal Logistics Certificate', courses: ['CORE-100', 'BRK-101', 'BRK-301', 'PIL-501'], blurb: 'Truck, rail, river and air freight coordination.' },
  { id: 'YOUTH', title: 'Learn to Learn Certificate', courses: ['YTH-101', 'YTH-201', 'YTH-301'], blurb: 'Completed every Youth course.' },
];
