/**
 * SHOW-ME BULLET — the rules and the physics, with no drawing (testable in Node).
 *  The train: 600 mph design speed, beside I-70 from Kansas City to St. Louis (or back).
 *  Over 600 for 4 seconds, too hot (100%), too fast for a curve, or a cow on the track at speed: the train derails.
 *  Trivia: Black history and Kansas City. Every wrong (or missed) answer surges the train and heats it, and raises
 *  the throttle floor so it won't slow down as easily. Every right answer cools it and lowers the floor.
 *  Everyone riding online at the same time gets the same question at the same moment (the question comes from the
 *  clock), so riders can race each other without the server picking anything.
 */
import { EXTRA_QUESTIONS } from './bullet-trivia-bank.js';

export const MPH = 2.23694, FT = 3.28084;
export const V_DESIGN = 600 / MPH;          // 268.2 m/s
export const V_FATAL = 650 / MPH;           // instant derail
export const OVERSPEED_S = 4;               // seconds over 600 before the train leaves the rails
export const LAT_LIMIT = 2.4;               // m/s² lateral: the posted curve speed
export const LAT_FATAL = 3.4;               // m/s² lateral: the train goes over
export const QUIZ_MS = 30000, ANSWER_S = 15;
export const COW_SAFE_MPH = 100, HORN_MPH = 300, HORN_RANGE = 3200; // pass a cow under 100 mph, or sound the horn within 2 mi under 300 mph

/** The ATP braking curve: distance (m) to slow from v to vt at the service rate. */
export const SERVICE_DECEL = 2.4;
export function brakingDistance(v, vt, decel = SERVICE_DECEL) { return v <= vt ? 0 : (v * v - vt * vt) / (2 * decel); }
/** Posted speed (m/s) for a curve of curvature k (1/m). */
export function curveLimit(k) { return k < 1e-7 ? V_DESIGN : Math.min(V_DESIGN, Math.sqrt(LAT_LIMIT / k)); }
export function curveFatal(k) { return k < 1e-7 ? Infinity : Math.sqrt(LAT_FATAL / k); }

export const MASS_KG = 715000, LINE_KV = 25;   // a 16-car consist, 25 kV overhead line
/** Wheel-rail adhesion falls with speed (Curtius-Kniffler); powered axles carry 75% of the weight. */
export function adhesionMu(v) { return 7.5 / (v * 3.6 + 44) + 0.161; }

export class Train {
  constructor() { this.v = 0; this.throttle = 0; this.brake = 0; this.heat = 22; this.floor = 0; this.over = 0; this.odo = 0; this.lockT = 0; this.wrong = 0; this.right = 0;
    this.accelG = 0; this.slip = 0; this.pipe = 5; this.amps = 0; this.tilt = 0; this.cabPa = 101325; }
  /** inp: { throttle 0..1, brake 0..1, emergency } — returns the acceleration used. */
  step(dt, inp) {
    const want = Math.max(this.floor, inp.throttle || 0);
    this.throttle += (want - this.throttle) * Math.min(1, dt * 1.2);
    const br = inp.emergency ? 1 : (inp.brake || 0); this.brake += (br - this.brake) * Math.min(1, dt * 3);
    let traction = this.throttle * Math.min(1.4, 260 / Math.max(this.v, 1));             // motors: 1.4 m/s² low down, power-limited above ~415 mph
    // adhesion: past what the wheels can hold, they slip and the traction computer pulls the torque back
    const grip = adhesionMu(this.v) * 9.80665 * 0.75; this.slip = 0;
    if (traction > grip) { this.slip = Math.min(18, (traction - grip) / grip * 25); traction = grip * 0.94; }
    const drag = 0.004 + 6e-6 * this.v * this.v;                                          // air drag rules up high; flat out it would pass 700 mph
    const brakeA = this.brake * (inp.emergency ? 4.2 : 2.4);
    const a = this.v > 0.05 ? traction - drag - brakeA : Math.max(0, traction - brakeA);
    this.v = Math.max(0, this.v + a * dt); this.odo += this.v * dt;
    // the instruments: longitudinal g, brake pipe (5 bar released, 3.4 full service, 0 emergency), line current, tilt into curves
    this.accelG = a / 9.80665; this.pipe += ((inp.emergency ? 0 : 5 - this.brake * 1.6) - this.pipe) * Math.min(1, dt * 4.5);
    this.amps = Math.max(traction, 0) * MASS_KG * this.v / (LINE_KV * 1000);
    const lat = this.v * this.v * (inp.curveK || 0), tiltT = this.v > 10 ? Math.max(-6, Math.min(6, -Math.atan(lat / 9.80665) * 180 / Math.PI * 0.65)) : 0;
    this.tilt += (tiltT - this.tilt) * Math.min(1, dt * 3);
    const r = this.v / V_DESIGN;
    // motors and brakes heat toward a level set by speed, power and braking; the coolers pull it back down slowly
    const target = 22 + 85 * r ** 6 * (0.4 + 0.6 * this.throttle) + this.brake * (inp.emergency ? 70 : 35) * Math.min(1, r * 2);
    this.heat += (target - this.heat) * Math.min(1, dt * 0.02);
    this.heat = Math.max(22, this.heat);
    this.over = this.v > V_DESIGN ? this.over + dt : Math.max(0, this.over - dt * 2);
    return a;
  }
  /** A wrong (or missed) answer: the train surges and heats up, and the throttle floor rises. */
  wrongAnswer() { this.wrong++; this.v += 35 / MPH; this.heat += 10; this.floor = Math.min(0.6, this.floor + 0.08); }
  rightAnswer() { this.right++; this.heat = Math.max(22, this.heat - 8); this.floor = Math.max(0, this.floor - 0.08); }
  get mph() { return this.v * MPH; }
  /** Why it derails now, if it does: 'overspeed' | 'heat' | null (curves and cows are checked by the track). */
  fault() { if (this.v > V_FATAL || this.over >= OVERSPEED_S) return 'overspeed'; if (this.heat >= 100) return 'heat'; return null; }
}

/** The cow on the track: what happens when the train reaches it. */
export function cowOutcome(mph, hornedWithin) { if (mph <= COW_SAFE_MPH) return 'safe'; if (hornedWithin && mph <= HORN_MPH) return 'scared'; return 'hit'; }

/** Which question the clock is on (the same for everyone riding at that moment). */
export function quizSlot(now = Date.now()) { return Math.floor(now / QUIZ_MS); }
// Fixed deterministic permutation: unlike hashing each slot modulo the bank size,
// every consecutive bank.length slots contain every question exactly once.
// Use the same order across cycle boundaries to avoid boundary repeats.
const questionOrders = new Map();
function questionOrder(length) {
  if (!questionOrders.has(length)) {
    const order = Array.from({ length }, (_, i) => i);
    let state = (0x3c6ef372 ^ length) >>> 0;
    for (let i = length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(state / 0x100000000 * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    questionOrders.set(length, order);
  }
  return questionOrders.get(length);
}
export function questionFor(slot, bank = QUESTIONS) {
  const n = bank.length;
  if (!n || !Number.isSafeInteger(slot)) return null;
  return questionOrder(n)[((slot % n) + n) % n];
}
/** Reserve a question when it is shown, not when answered. Skipped or repeated
 * clock slots never replace a question with a different one for online riders.
 * Once all questions have been shown, this ride receives no further questions. */
export function nextRideQuestion(slot, seen, bank = QUESTIONS) {
  const id = questionFor(slot, bank);
  if (id === null || seen.has(id)) return null;
  seen.add(id);
  return id;
}

/** Black history and Kansas City trivia: [category, question, [four choices], index of the answer, fact]. */
export const QUESTIONS = Object.freeze([
  // ——— Kansas City ———
  ['kc', 'Kansas City\u2019s 18th & Vine district is world famous for which music?', ['Jazz', 'Bluegrass', 'Opera', 'Polka'], 0, '18th & Vine was the heart of Kansas City jazz.'],
  ['kc', 'Which museum stands at 18th & Vine?', ['The Negro Leagues Baseball Museum', 'The Nelson-Atkins', 'The Steamboat Arabia Museum', 'Union Station\u2019s Science City'], 0, 'The Negro Leagues Baseball Museum shares a building with the American Jazz Museum.'],
  ['kc', 'The Negro National League was founded in 1920 at which Kansas City building?', ['The Paseo YMCA', 'Union Station', 'City Hall', 'The Gem Theater'], 0, 'The league was organized at the Paseo YMCA in February 1920.'],
  ['kc', 'Who founded the Negro National League?', ['Rube Foster', 'Buck O\u2019Neil', 'J.L. Wilkinson', 'Satchel Paige'], 0, 'Andrew \u201cRube\u201d Foster organized the league.'],
  ['kc', 'Which legendary pitcher starred for the Kansas City Monarchs?', ['Satchel Paige', 'Bob Gibson', 'Nolan Ryan', 'Cy Young'], 0, 'Satchel Paige pitched for the Monarchs for years.'],
  ['kc', 'Buck O\u2019Neil became the first Black coach in the major leagues in 1962 with which team?', ['Chicago Cubs', 'Kansas City Athletics', 'Brooklyn Dodgers', 'St. Louis Cardinals'], 0, 'The Cubs hired him as a coach in 1962.'],
  ['kc', 'Before the Brooklyn Dodgers, Jackie Robinson played for which team?', ['Kansas City Monarchs', 'Homestead Grays', 'Chicago American Giants', 'Newark Eagles'], 0, 'Robinson played for the Monarchs in 1945.'],
  ['kc', 'In 1930 the Kansas City Monarchs pioneered what?', ['Night games under portable lights', 'Batting helmets', 'Artificial turf', 'Radio broadcasts of every game'], 0, 'J.L. Wilkinson\u2019s portable lighting rig let the Monarchs play at night.'],
  ['kc', 'Kansas City is nicknamed the City of ___?', ['Fountains', 'Bridges', 'Lakes', 'Towers'], 0, 'KC claims more fountains than almost any city in the world.'],
  ['kc', 'In what year did Kansas City\u2019s Union Station open?', ['1914', '1889', '1932', '1951'], 0, 'Union Station opened in October 1914.'],
  ['kc', 'Kansas City is home to America\u2019s official museum and memorial for which war?', ['World War I', 'The Civil War', 'World War II', 'The Korean War'], 0, 'The National WWI Museum and Memorial, at the Liberty Memorial.'],
  ['kc', 'Which two rivers meet at Kansas City?', ['The Missouri and the Kansas (Kaw)', 'The Mississippi and the Missouri', 'The Osage and the Missouri', 'The Platte and the Kansas'], 0, 'The confluence is at Kaw Point.'],
  ['kc', 'Who is called the father of Kansas City barbecue?', ['Henry Perry', 'Arthur Bryant', 'Ollie Gates', 'George Gates'], 0, 'Henry Perry sold smoked meat downtown in the early 1900s.'],
  ['kc', 'Which barbecue restaurant grew out of Henry Perry\u2019s business?', ['Arthur Bryant\u2019s', 'Jack Stack', 'Joe\u2019s Kansas City', 'Q39'], 0, 'Charlie and Arthur Bryant took over after Perry.'],
  ['kc', 'Who was Kansas City, Missouri\u2019s first Black mayor?', ['Emanuel Cleaver II', 'Sly James', 'Alvin Brooks', 'Bruce Watkins'], 0, 'Emanuel Cleaver II took office in 1991.'],
  ['kc', 'In which years did the Kansas City Royals win the World Series?', ['1985 and 2015', '1980 and 2014', '1976 and 1985', '2014 and 2015'], 0, 'They beat the Cardinals in 1985 and the Mets in 2015.'],
  ['kc', 'Which Super Bowl was the Chiefs\u2019 first win?', ['Super Bowl IV', 'Super Bowl I', 'Super Bowl LIV', 'Super Bowl X'], 0, 'They beat the Vikings in January 1970.'],
  ['kc', 'Which bandleader\u2019s orchestra came out of Kansas City\u2019s 1930s jazz scene?', ['Count Basie', 'Duke Ellington', 'Glenn Miller', 'Cab Calloway'], 0, 'Count Basie built his band in Kansas City.'],
  ['kc', 'Kansas City saxophone genius Charlie Parker was nicknamed what?', ['Bird', 'Satchmo', 'Diz', 'Prez'], 0, '\u201cBird\u201d (or Yardbird) Parker grew up in Kansas City.'],
  ['kc', 'The Kansas City Call, a Black newspaper, was founded in which year?', ['1919', '1899', '1936', '1955'], 0, 'Chester A. Franklin founded The Call in 1919.'],
  ['kc', 'Which journalist edited The Call and fought for admission to the University of Missouri journalism school?', ['Lucile Bluford', 'Ida B. Wells', 'Ethel Payne', 'Daisy Bates'], 0, 'Lucile Bluford led The Call for decades.'],
  ['kc', 'Who developed the Country Club Plaza?', ['J.C. Nichols', 'Tom Pendergast', 'Joyce Hall', 'William Volker'], 0, 'J.C. Nichols\u2019 company built the Plaza in the 1920s.'],
  ['kc', 'What was Walt Disney\u2019s early Kansas City animation studio called?', ['Laugh-O-Gram', 'Toon Town', 'Funny Pages', 'Mickey Works'], 0, 'Laugh-O-Gram Films, in the early 1920s.'],
  ['kc', 'Which greeting card company is headquartered in Kansas City?', ['Hallmark', 'American Greetings', 'Papyrus', 'Blue Mountain'], 0, 'Hallmark is based at Crown Center.'],
  ['kc', 'Tech N9ne co-founded which independent record label?', ['Strange Music', 'Def Jam', 'Rap-A-Lot', 'No Limit'], 0, 'Strange Music, in the Kansas City area.'],
  ['kc', 'Kansas City\u2019s modern downtown streetcar opened in which year?', ['2016', '2008', '2020', '1999'], 0, 'The KC Streetcar opened in May 2016.'],
  ['kc', 'Westport was an outfitting point for which trails?', ['The Santa Fe, Oregon and California', 'The Chisholm and Goodnight', 'The Natchez and Wilderness', 'The Mormon and Bozeman'], 0, 'Wagons outfitted in Westport for the trails west.'],
  ['kc', 'In what year was the Negro Leagues Baseball Museum founded?', ['1990', '1975', '2001', '1964'], 0, 'It was founded in 1990.'],
  ['kc', 'In 2019, Kansas City voters restored the name of which boulevard after it was renamed for Dr. King?', ['The Paseo', 'Troost Avenue', 'Prospect Avenue', 'Ward Parkway'], 0, 'The vote restored the name The Paseo.'],
  ['kc', 'From which city did the Chiefs move to Kansas City in 1963?', ['Dallas', 'Houston', 'Denver', 'Oakland'], 0, 'They were the Dallas Texans.'],
  ['kc', 'In what year did Arrowhead Stadium open?', ['1972', '1963', '1985', '1969'], 0, 'Arrowhead opened in 1972.'],
  ['kc', 'The historic Gem Theater stands in which district?', ['18th & Vine', 'Westport', 'River Market', 'The Crossroads'], 0, 'The Gem has stood at 18th & Vine since 1912.'],
  // ——— Black history ———
  ['black', 'Dred Scott first sued for his freedom in which city?', ['St. Louis', 'Kansas City', 'Jefferson City', 'Chicago'], 0, 'At the Old Courthouse in St. Louis, in 1846.'],
  ['black', 'In what year did the Supreme Court decide Dred Scott v. Sandford?', ['1857', '1820', '1863', '1896'], 0, 'March 1857.'],
  ['black', 'George Washington Carver was born near which Missouri town?', ['Diamond', 'Joplin', 'Sedalia', 'Hannibal'], 0, 'The George Washington Carver National Monument is at Diamond.'],
  ['black', 'Lincoln University in Jefferson City was founded in 1866 by soldiers of which units?', ['The 62nd and 65th U.S. Colored Infantry', 'The 54th Massachusetts', 'The Buffalo Soldiers', 'The Tuskegee Airmen'], 0, 'The soldiers pooled their pay to found the school.'],
  ['black', 'Poet Langston Hughes was born in which Missouri city?', ['Joplin', 'St. Louis', 'Kansas City', 'Springfield'], 0, 'Hughes was born in Joplin in 1901.'],
  ['black', 'Maya Angelou was born in which city?', ['St. Louis', 'Stamps', 'Oakland', 'Memphis'], 0, 'She was born in St. Louis in 1928.'],
  ['black', 'Entertainer and Resistance agent Josephine Baker was born in which city?', ['St. Louis', 'New Orleans', 'Paris', 'Kansas City'], 0, 'She was born in St. Louis in 1906.'],
  ['black', 'Rock and roll pioneer Chuck Berry was from which city?', ['St. Louis', 'Memphis', 'Detroit', 'Chicago'], 0, 'Berry was born and raised in St. Louis.'],
  ['black', 'Annie Turnbo Malone built which beauty college and company headquarters in St. Louis?', ['Poro College', 'Spelman College', 'Walker College', 'Fisk College'], 0, 'Poro College opened in 1918.'],
  ['black', 'Madam C.J. Walker is often cited as America\u2019s first self-made female ___?', ['Millionaire', 'Senator', 'Pilot', 'Doctor'], 0, 'Her hair-care company made her a millionaire.'],
  ['black', 'Juneteenth marks June 19, 1865, when freedom was announced in which city?', ['Galveston, Texas', 'Richmond, Virginia', 'New Orleans, Louisiana', 'Atlanta, Georgia'], 0, 'Union General Gordon Granger read the order in Galveston.'],
  ['black', 'The Emancipation Proclamation took effect on what date?', ['January 1, 1863', 'July 4, 1863', 'April 9, 1865', 'December 6, 1865'], 0, 'Lincoln signed it to take effect New Year\u2019s Day 1863.'],
  ['black', 'Missouri abolished slavery on January 11, 1865. Which amendment then ended it nationwide that year?', ['The 13th', 'The 14th', 'The 15th', 'The 19th'], 0, 'The 13th Amendment was ratified in December 1865.'],
  ['black', 'Brown v. Board of Education was decided in which year?', ['1954', '1948', '1964', '1896'], 0, 'May 17, 1954.'],
  ['black', 'Who was the first Black justice of the U.S. Supreme Court?', ['Thurgood Marshall', 'Clarence Thomas', 'Charles Hamilton Houston', 'Ralph Bunche'], 0, 'Marshall joined the Court in 1967.'],
  ['black', 'Who was the first Black woman elected to the U.S. Congress?', ['Shirley Chisholm', 'Barbara Jordan', 'Fannie Lou Hamer', 'Maxine Waters'], 0, 'Shirley Chisholm won in 1968.'],
  ['black', 'How long did the Montgomery Bus Boycott last?', ['381 days', '30 days', '90 days', '2 years'], 0, 'December 1955 to December 1956.'],
  ['black', 'Who was the first Black woman to travel into space?', ['Mae Jemison', 'Katherine Johnson', 'Stephanie Wilson', 'Guion Bluford'], 0, 'Dr. Mae Jemison flew on the shuttle Endeavour in 1992.'],
  ['black', 'How many gold medals did Jesse Owens win at the 1936 Berlin Olympics?', ['Four', 'Two', 'Three', 'Five'], 0, 'The 100 m, 200 m, long jump and 4 \u00d7 100 m relay.'],
  ['black', 'Who was the first Black winner of the Nobel Peace Prize?', ['Ralph Bunche', 'Martin Luther King Jr.', 'Desmond Tutu', 'W.E.B. Du Bois'], 0, 'Bunche won in 1950 for his Middle East mediation.'],
  ['black', 'In 1863 Harriet Tubman helped lead an armed raid on which river?', ['The Combahee', 'The Potomac', 'The James', 'The Savannah'], 0, 'The Combahee River Raid freed more than 700 people.'],
  ['black', 'What was the name of Frederick Douglass\u2019s abolitionist newspaper?', ['The North Star', 'The Liberator', 'Freedom\u2019s Journal', 'The Crisis'], 0, 'Douglass launched The North Star in 1847.'],
  ['black', 'Which 1820 act admitted Missouri as a slave state?', ['The Missouri Compromise', 'The Kansas-Nebraska Act', 'The Compromise of 1850', 'The Fugitive Slave Act'], 0, 'It paired Missouri with free-state Maine.'],
  ['black', 'Which 1948 Supreme Court case, from a St. Louis family, struck down court enforcement of racial covenants?', ['Shelley v. Kraemer', 'Plessy v. Ferguson', 'Loving v. Virginia', 'Gaines v. Canada'], 0, 'The Shelleys had bought a home in St. Louis.'],
  ['black', 'Who was the first Black U.S. senator?', ['Hiram Revels', 'Blanche Bruce', 'Edward Brooke', 'Frederick Douglass'], 0, 'Revels of Mississippi took his seat in 1870.'],
  ['black', 'Dr. King gave his \u201cI Have a Dream\u201d speech in which year?', ['1963', '1955', '1968', '1965'], 0, 'At the March on Washington, August 28, 1963.'],
  ['black', 'Which journalist led a national campaign against lynching in the 1890s?', ['Ida B. Wells', 'Mary McLeod Bethune', 'Sojourner Truth', 'Zora Neale Hurston'], 0, 'Her pamphlet Southern Horrors came out in 1892.'],
  ['black', 'Garrett Morgan patented an early version of which invention in 1923?', ['The three-position traffic signal', 'The light bulb', 'The telephone', 'The refrigerator'], 0, 'He also invented a safety hood used in rescues.'],
  ['black', 'Who was the first African American woman to earn a pilot\u2019s license?', ['Bessie Coleman', 'Amelia Earhart', 'Willa Brown', 'Mae Jemison'], 0, 'Bessie Coleman earned hers in France in 1921.'],
  ['black', 'The \u201cKing of Ragtime,\u201d Scott Joplin, made his name in which Missouri town?', ['Sedalia', 'Joplin', 'Hannibal', 'Rolla'], 0, 'His Maple Leaf Rag is named for Sedalia\u2019s Maple Leaf Club.'],
  ['black', 'The Tuskegee Airmen were the first Black ___ in the U.S. Army Air Forces.', ['Military pilots', 'Generals', 'Paratroopers', 'Astronauts'], 0, 'They trained at Tuskegee, Alabama, in World War II.'],
  ['black', 'Lewis Latimer drafted the patent drawings for which inventor\u2019s telephone?', ['Alexander Graham Bell', 'Thomas Edison', 'Nikola Tesla', 'Elisha Gray'], 0, 'Latimer also improved the carbon filament for light bulbs.'],
  ...EXTRA_QUESTIONS,
]);

/** Shuffle a question's choices for display (the answer moves with them). */
export function shuffled(q, rnd = Math.random) {
  const order = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { cat: q[0], text: q[1], choices: order.map((i) => q[2][i]), answer: order.indexOf(q[3]), fact: q[4] };
}
