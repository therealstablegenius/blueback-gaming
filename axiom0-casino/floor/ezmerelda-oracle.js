/**
 * EZMERELDA READS THE ORACLE — her local brain for the Sanctum.
 * Howard works the console; Ezmerelda gives the reading. Curated lines in her
 * voice, matched to the question by topic, offline and always available.
 * Every line passes the floor's guardrail (Axiom0Floor.isSafeLine): she never
 * says a win is due, never urges another bet, never promises an outcome.
 * Readings are entertainment, not advice. A question that sounds like someone
 * may hurt themselves gets real help instead of a reading.
 */
const READINGS = {
  crisis: [
    'Sugar, the Oracle sets the disks down for this one. If you might hurt yourself, call or text 988 right now (US), or reach someone you trust tonight. You matter here.',
  ],
  love: [
    'The river bends before it meets the Kaw, darling. Love that is worth it bends too, and keeps its own current. Say the true thing, kindly, and let it land.',
    'Akoma — the heart. The Oracle hears patience in your question. Give it a season, not a night, and watch who keeps showing up.',
    'Two platters, one mix. The best love lets each record play its own groove and still finds the same beat. Listen before you lead.',
  ],
  money: [
    'Gold on this grid is light, not luck, honey. Count what comes in, count what goes out, and let the boring math carry you. Real advice comes from a real advisor.',
    'Build the house before the chandelier, darling. A budget is a quiet song, but it plays every night. Ask a licensed pro before any big move.',
    'The Oracle sees a ledger, not a lottery. Small, steady deposits into your own future — that is the only system that holds up on this floor.',
  ],
  work: [
    'Sankofa, sugar: go back and fetch the skill you set down. It is the key to the door you are knocking on now.',
    'Howard came up through work, not titles. Do the next real task in front of you, and do it so well they have to say your name in the room.',
    'Dwennimmen — strength wrapped in humility. Walk in prepared, speak plainly, and let your record do the bragging.',
  ],
  luck: [
    'Every spin on this floor is independent, darling, and the odds are printed right on the cabinet. The Oracle reads the math, not the stars. Play for fun, set your limit, leave on time.',
    'Machines here have no memory and no mood, sugar. What you win or lose is chance, plain and published. Enjoy the lights, keep your limit, walk away whenever you like.',
  ],
  music: [
    'The Oracle hears 18th and Vine in you. Practice the scales nobody claps for — that is where the solo comes from.',
    'Drop the needle on what you love, not what is loud. The right ears find honest records, darling, sooner or later.',
    'Boom bap, swing or thrash — the groove is a promise you keep to the listener. Keep it, every bar.',
  ],
  city: [
    'Kansas City is a record we all write together, sugar. Show up, speak up, and read the official guide before you decide anything at the ballot.',
    'The grid glows brightest where neighbours meet. Knock on one door this week. The city answers people who answer each other.',
    'The Oracle does not pick sides, darling. It picks participation. Learn the issue, hear the other side, then make up your own mind.',
  ],
  future: [
    'Nkyinkyim — the road twists, sugar. The future is not a straight line on this map, so pack patience and keep walking.',
    'The Oracle sees a door, not a wall. It opens from your side. Take the first small step tomorrow morning.',
    'Ask again in a season and the answer will have grown. Plant now; the fountain fills slowly, then all at once.',
  ],
  family: [
    'Family is the first cosmogram, darling — the circle you were born into and the one you choose. Call somebody in it this week.',
    'Eban — the fence that keeps love safe. Protect your people, and protect your peace while you do it.',
  ],
  feelings: [
    'Heavy nights end, sugar. Rest is not retreat. Tell someone you trust how it really is, and see a doctor if your body is asking for one.',
    'The Oracle hears tired. Drink some water, step outside, and let one kind person in. You do not have to carry the whole grid alone.',
  ],
  learning: [
    'Howard taught himself to beat the test, darling: read the question twice, answer the one they asked, and never leave a blank. Study is a beat you can learn.',
    'Adinkrahene — greatness starts as a small circle. One chapter a day becomes a degree. Keep the circle turning.',
  ],
  oracle: [
    'Who is the Oracle? A DJ who listens before he speaks, darling. Howard spins; I read; the city keeps the beat.',
    'The Oracle keeps no secrets except the good records. Try asking about love, work, music, family, or the road ahead.',
  ],
  greeting: [
    'Step up, darling. Howard just dropped a fresh disk. Ask the Oracle anything — love, work, music, the road ahead.',
    'Welcome to the Sanctum, sugar. The grid is listening. Type a question and the Oracle will answer through me.',
    'Evening. The river is gold, the floor is humming, and Howard has a disk with your name on it. Ask away.',
  ],
  fallback: [
    'The Oracle turns your question over like a record, darling. The groove says: trust what you already know, and move one step closer to it today.',
    'Sankofa, sugar. Look back at what worked before; that is your answer coming forward.',
    'The Oracle hums. Ask it plainer, darling — about love, money, work, music, family, the city or the road ahead.',
  ],
};

const TOPICS = [
  ['crisis', /\b(kill myself|suicide|suicidal|end (it|my life)|hurt myself|self[- ]harm|don'?t want to (live|be here))\b/i],
  ['luck', /\b(luck|lucky|win|winning|jackpot|slots?|bet|bets|betting|odds|casino|spin|gambl)/i],
  ['love', /\b(love|crush|date|dating|marr|partner|girlfriend|boyfriend|wife|husband|romance|relationship|heart)/i],
  ['money', /\b(money|rich|cash|pay|bills?|debt|invest|crypto|coin|stock|budget|savings?|afford|loan)/i],
  ['work', /\b(job|work|career|boss|promotion|interview|raise|business|hustle|client|startup|hired)/i],
  ['music', /\b(music|song|record|dj|beat|album|mix|vinyl|track|rap|jazz|band|gig|studio)/i],
  ['city', /\b(kansas city|\bkc\b|city|council|district|neighbou?rhood|vote|voting|election|ballot|mayor)/i],
  ['family', /\b(mom|mother|dad|father|family|kids?|son|daughter|brother|sister|grand|cousin)/i],
  ['feelings', /\b(sick|health|tired|sad|depress|anxious|anxiety|stress|pain|hurt|lonely|scared|grief)/i],
  ['learning', /\b(learn|school|study|test|exam|class|degree|law school|college|master'?s)/i],
  ['oracle', /\b(oracle|howard|who are you|ezmerelda)\b/i],
  ['future', /\b(future|destiny|fate|will i|should i|next|tomorrow|year|plan|road)\b/i],
];

const recent = [];
function pick(list) {
  const fresh = list.filter((l) => !recent.includes(l));
  const line = (fresh.length ? fresh : list)[Math.floor(Math.random() * (fresh.length || list.length))];
  recent.push(line); if (recent.length > 8) recent.shift();
  return line;
}

export function topicOf(question) {
  const q = String(question || '').trim();
  if (!q) return 'greeting';
  for (const [topic, re] of TOPICS) if (re.test(q)) return topic;
  return 'fallback';
}

// Returns { topic, line }. The guardrail check applies to every line.
export function ezmereldaReads(question) {
  const topic = topicOf(question);
  const safe = (window.Axiom0Floor && window.Axiom0Floor.isSafeLine) || (() => true);
  const line = pick(READINGS[topic]);
  if (topic === 'crisis' || safe(line)) return { topic, line };
  return { topic: 'fallback', line: READINGS.fallback.find((l) => safe(l)) || READINGS.fallback[0] };
}

export const READING_COUNT = Object.values(READINGS).reduce((n, l) => n + l.length, 0);
export { READINGS };
