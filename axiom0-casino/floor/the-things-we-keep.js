'use strict';
/* THE THINGS WE KEEP — a story-anthology game in the Black Salt story-kit pattern:
   scene -> talk/choose -> consequence -> save, told in Chestnut Morris's voice.
   Locations grounded in our own maps: Kansas City in 3D city-data.js (districts,
   avenues, streets, hubs) — see LOCATIONS.md for the trace per episode.
   All people and events are fictional. Streets are real. */
const EPISODES = [
 { n:1, title:"Big Mama's Boa", city:"Kansas City, MO", place:"Prospect Ave & 31st St — Paseo & Prospect district",
   map:"KC3D city-data.js: Prospect Ave x=215, 31st St z=215, district 'paseo'",
   body:["The call said 'animal removal, deceased owner.' The house on Prospect smelled of fried food, cedar shavings, and something muskier underneath. Big Mama fed half the block from this kitchen — and fed something else in the back room.",
         "The boa was fourteen feet of patience, curled in a converted closet with a heat lamp still burning. It hadn't eaten in weeks. It watched Chestnut the way rent watches a man — without blinking. Animal control came, took the snake, left the shed skin hanging on the door like a curtain."],
   thing:"A single perfect shed skin, head to tail, translucent as a communion veil — and a feeding ledger in Big Mama's hand: names, dates, and every name on the last page crossed out except one. Chestnut's.",
   item:"Big Mama's Shed Skin", line:"A snake don't shed what it was. It sheds proof it outgrew it. Question is what I'm still wearing.",
   keep:"You roll the skin gentle as a blueprint and take the ledger too. That night it hangs itself over your closet door. You did not hang it there.",
   leave:"You leave the skin on its nail. Driving off, every porch on Prospect seems to have one curtain too many, and all of them sway when you pass.",
   destroy:"You burn the skin in the sink. It doesn't curl — it relaxes, like something finally allowed to stop holding a shape. The ledger's last page burns first. Your name goes up smiling." },
 { n:2, title:"Eight Legs on Prospect", city:"Kansas City, MO", place:"Prospect Ave & 39th St",
   map:"KC3D city-data.js: Prospect Ave x=215, 39th St z=295",
   body:["A tarantula breeder's duplex, condemned after the pipes burst. Two hundred enclosures, most empty, lids chewed or lifted from inside. The neighbors swore they heard scratching in the walls at night, all of them, in rhythm.",
         "Chestnut found the nursery in the ceiling joists: egg sacs like gray fruit, and a notebook — a breeding record that stopped being about spiders around page forty and started being about the neighbors. Their schedules. Their sleeping hours."],
   thing:"One unhatched egg sac, warm as a fresh biscuit, that pulses — slowly — in time with your own heart. Or is that your heart matching it?",
   item:"The Warm Egg Sac", line:"Everything alive wants out. Man's the only animal builds the cage, locks it, then acts surprised at the scratching.",
   keep:"You keep it in a jar by the bed for the warmth. Some nights there are two pulses in the room. Some nights there's only one, and it isn't yours slowing down — it's both of you agreeing.",
   leave:"You seal the house and go. For a month, every manhole cover on Prospect has eight pale legs drawn in chalk. The city paints over them. The chalk comes back.",
   destroy:"You crush and burn the sac under a paint can lid. The sound it makes is small and, God help you, disappointed. The walls of the duplex go quiet mid-scratch — all at once, like a choir cut off." },
 { n:3, title:"The Gator on 39th", city:"Kansas City, MO", place:"39th St & Truth Ave (Troost Ave)",
   map:"KC3D city-data.js: Truth Ave · Troost x=95, 39th St z=295",
   body:["Somebody kept an alligator in a bathtub off 39th and fed it rotisserie chickens and, the neighbors said, secrets. When the water got shut off, the gator got out through a rotted floor and into the storm drains, where the whole East Side could hear it bellowing under the grates.",
         "They found the man a week later, peaceful in his recliner, television on, slippers set neat by the tub — both slippers. The gator was never found. Only the bathtub, drained, with claw marks climbing out. And going back down. And climbing out."],
   thing:"A gator tooth the size of a thumb, still wet, sitting in the exact center of the dry tub. Under it, scratched into the porcelain in a shaky hand: IT GOES HOME WHEN IT'S HUNGRY.",
   item:"The Wet Gator Tooth", line:"You can take a wild thing out the swamp. You can't take the swamp out of it — you just teach it your address.",
   keep:"You pocket the tooth. It stays wet. Weeks later, on rainy nights, something under your street answers your faucet when you run the bath — a low note, patient as plumbing.",
   leave:"You leave the tooth in the tub. The city fills the drain that week, but old men on 39th still stop at that grate, mid-sentence, the way you stop when somebody calls your name from far off.",
   destroy:"You drop the tooth down the deepest drain yourself, so it can go home the fast way. The bellow that comes up is not anger. It's gratitude. That is somehow worse." },
 { n:4, title:"The Bug Man", city:"Kansas City, MO", place:"18th & Vine district",
   map:"KC3D city-data.js: Vine St x=175, 18th St z=95, district 'vine', landmark 18TH & VINE",
   body:["In the Vine district, in a brick building that once heard better music, an exterminator died owning ten thousand insects. Pinned, labeled, loved. Roaches in regimental rows. Beetles like black jewelry. He knew every tenant's business because his bugs went everywhere first.",
         "His logbooks listed addresses, dates — and conversations. Things said in kitchens at 2 a.m. that nobody repeated. The last entry, in fresher ink than a dead man should own: 'Morris, C. Cleanup. Arrives Thursday.'"],
   thing:"His master logbook, and one living specimen in a jar with no label and no holes in the lid — a beetle that turns, wherever you set the jar down, to face you.",
   item:"The Bug Man's Logbook", line:"A man who listens through walls ain't hearing secrets. He's hearing himself — the part he keeps in other people's houses.",
   keep:"You keep the logbook. It gains entries. Your address. Your dates. Your 2 a.m. kitchen words, in handwriting that is almost — almost — yours.",
   leave:"You leave the book open on his table, a professional courtesy. The beetle in the jar turns to watch you go. You tell yourself glass is glass. You check your own walls for a month.",
   destroy:"You burn the logbook page by page. The jar, empty now, still has a beetle-shaped shadow in it at certain hours. Some information, once collected, collects itself." },
 { n:5, title:"Rat Season", city:"Kansas City, MO", place:"River Market — the Missouri Riverfront",
   map:"KC3D city-data.js: district 'riverfront', River Market landmark x=-60 z=-28; spec: Missouri River band z<-70",
   body:["Spring flood took the River Market low ground, and when the Missouri gave the houses back, it kept the basements a while longer. Chestnut's crew pumped out a row of them. In the last basement, the waterline on the wall was not a line. It was a border — below it, everything had been arranged.",
         "Bones sorted by size. Bottle caps in a spiral. And a dry shelf above the water, where the rat colony had carried one thing to safety, the way you'd carry a baby or a Bible: a child's red shoe, kept clean through a flood."],
   thing:"The red shoe, dry as Sunday, and inside it — folded with terrible care — a list of every house on the block, with the flooded ones marked, and yours, two miles uphill, marked too. In advance.",
   item:"The Red Shoe List", line:"Water don't hate you. Water just remembers every low place you ever tried to forget. So do rats. So do I, now.",
   keep:"You take the shoe. On the next rainy night, your basement — dry for twenty years — has one wet footprint in it. Small. Five toes. And a sixth mark you don't study too close.",
   leave:"You leave the shoe on its shelf, above the water, where its owners wanted it. The flood list stays folded. Some mail you don't open because it isn't yours. It arrives anyway, eventually. But not tonight.",
   destroy:"You burn the list unread and drop the shoe in the river that made it holy. The current takes it the wrong way — upstream — just long enough for you to see it go." },
 { n:6, title:"Everybody Eats", city:"Kansas City, MO", place:"Truth Ave (Troost Ave) & 31st St — Truth Ave Corridor",
   map:"KC3D city-data.js: Truth Ave · Troost x=95, 31st St z=215, district 'truthave'",
   body:["The house on Truth Ave fed everybody. Church suppers, rent parties, plates left on porches up and down Troost — the old woman cooked like hunger was a personal insult. After the funeral, the family asked Chestnut to clear the kitchen. The stove was still warm. The funeral was in March. This was June.",
         "Every pot was full. Every dish was somebody's favorite — dishes for people whose names the family didn't know, at addresses that don't exist anymore, in a hand that wrote 'eat, baby' on every lid. The cooking had not stopped. It had just lost its cook."],
   thing:"One covered dish, still steaming, labeled in that hand: FOR THE CLEANUP MAN. Under the lid is the exact meal your grandmother made the last time you ever saw her. You have never told anyone what it was. You are the only living person who knows.",
   item:"The Cleanup Man's Dish", line:"Grief is just love with nowhere to sit down. Sometimes it pulls up a stove.",
   keep:"You eat one bite — refusing felt like a cruelty — and take the dish home. Your kitchen, some mornings, smells like somebody already started. The dish is never quite empty. You stop checking what's in it. That's the arrangement.",
   leave:"You set the dish on the porch, where plates on this street have always gone, and you do not look back. Behind you, a screen door opens. Closes. Opens. The street takes care of its own.",
   destroy:"You empty the dish into the earth of her garden and wash it three times. The steam that rises spells nothing. It just rises, the way steam does, the way the dead are supposed to. You choose to believe it." },
 { n:7, title:"Pretty Bird", city:"Kansas City, MO", place:"The Paseo & 18th St",
   map:"KC3D city-data.js: The Paseo x=155, 18th St z=95",
   body:["A parrot outlived its owner by eleven days, alone in a house off the Paseo, and in those eleven days it said everything. The neighbors called in a noise complaint, then a welfare check, then — one of them — a priest. The bird knew the dead woman's voice better than she had. It did her laugh. It did her praying. It did the argument from the last night, both sides.",
         "Animal control took a silent bird in a covered cage. Whatever had been talking had finished. On the answering machine, under a dozen condolences, was one message the family begged Chestnut to erase and he swore he did."],
   thing:"The answering machine tape. On it, in the dead woman's voice — a voice the parrot could do, a voice the parrot is no longer anywhere near — your name, and the words: 'He's in the walls of the next house too. Tell him I said pretty bird.'",
   item:"The Answering Machine Tape", line:"A voice is a thing a body lends out. Trouble starts when it don't come back on time.",
   keep:"You keep the tape. Your own machine at home starts answering on the first ring, in your voice, before you can reach it. Callers say you sound tired. Callers say you sound like you're reading.",
   leave:"You leave the tape sealed in the house for the family to find or not find. The parrot, wherever it is, learns one new word that month. The word is your name. Birds learn what they're taught. You never taught it.",
   destroy:"You erase the tape twice and cut it for good measure. That night every bird on the Paseo goes silent at the same moment, the way a room does when somebody walks in. Then, one by one, they start again — a half-beat off." },
 { n:8, title:"No Pets Allowed", city:"Kansas City, MO", place:"Prospect Ave & 12th St",
   map:"KC3D city-data.js: Prospect Ave x=215, 12th St z=30",
   body:["The rental row off 12th and Prospect had a landlord with one rule, painted on every door: NO PETS ALLOWED. When he died, Chestnut's crew opened twelve units. Eleven were empty the way poor people's homes get emptied — fast, and by other people. The twelfth was full of pet food. Bowls in every room. Beds made in closets. Water dishes, fresh. Twelve years of receipts for food, toys, vet bills — and not one animal, ever, in any record, in any photograph.",
         "The lease in the twelfth unit was signed in the landlord's own hand. The tenant's name was the landlord's name, spelled backwards. The rent was paid in cash, monthly, in envelopes, to himself. Something had been living there, being fed, being loved, being hidden — by the only man with the keys."],
   thing:"The twelfth unit's collar, sized for something that walks upright when it can, laid on the made bed — with a tag engraved: IF FOUND, DO NOT RETURN. HE KNOWS THE WAY.",
   item:"The Twelfth Collar", line:"Every rule a man paints on a door is a confession about his own house. Read the doors, you read the man.",
   keep:"You take the collar. Some nights it is not where you left it. Some nights there's warmth in it, like it just came off a neck. You have started leaving a water dish by your door. You tell yourself it's for strays.",
   leave:"You leave the collar on the bed and lock the unit behind you — the only lock you ever set gently. Walking out, you hear, from the twelfth unit, the sound of a tenant coming home: keys, a sigh, a dish set down. You keep walking. That's the job.",
   destroy:"You cut the collar and burn the tag. The metal takes a long time to give up the words. IF FOUND melts last — and for one second the smoke over Prospect smells like a home-cooked meal in an empty house." },
 { n:9, title:"The Fish Room", city:"St. Louis, MO", place:"Cherokee St & Gravois Ave — a brick two-flat, South St. Louis",
   map:"Repo STL maps: maps/streets/stl-cherokee-street.json — Cherokee Street + Gravois Avenue ways",
   body:["The second route took Chestnut across the state, I-70 in a truck that smelled of bleach and old coffee, to a brick two-flat off Cherokee where a man had turned one room into the river. Forty tanks. Catfish from the Mississippi, blind and bearded, circling in green light. The room had no windows and one chair, facing the biggest tank, the way you'd face a television or an altar.",
         "The man hadn't drowned, whatever the family feared. He'd dried out — that's the coroner's word, dried — in that chair, in a room full of water he never drank. The fish were fed. The fish were fat. The fish, the neighbors said, had been fed on schedule the whole month since."],
   thing:"The big tank holds one fish too many. It has the man's slow blink. It has his mole, there, by the mouth. It rises when you enter the room, the way a man rises from his chair when company comes.",
   item:"The Tank Key", line:"A man can pour his whole life into a thing and call it a hobby. Pour long enough, the thing starts holding the man.",
   keep:"You take the tank key and a promise you don't remember making. At home, your faucet runs a second longer than you turned it. Your dreams develop a current. Something in you has started circling, slowly, in green light.",
   leave:"You drain nothing, feed everything one last time, and leave the key with the family. On the drive back to Kansas City you cross the Missouri at dusk, and the whole river, for one mile, keeps pace with the truck.",
   destroy:"You empty the big tank into the storm drain that runs to the river, and the fish goes home the way water goes home — without hurrying and without thanks. The blink it gives you at the grate is the last dry thing about it." },
 { n:10, title:"Little Brother", city:"St. Louis, MO", place:"St. Louis Ave — North City, St. Louis",
   map:"Repo STL maps: maps/streets/stl-the-ville.json + stl-old-north.json — Saint Louis Avenue way",
   body:["North City, in a house on St. Louis Avenue, a family raised four children and a fifth presence they called Little Brother. He had a plate at the table. He had a stocking at Christmas. He had rules: don't photograph the corner of the parlor, don't ask who tracked the small prints in from the garden in January, don't ever, ever set a place for six.",
         "The family didn't die and didn't flee. They grew up, grew old, and moved — all four, on the same day, to four different cities — leaving the house, the parlor, and the place-setting, in trust, with instructions that the cleanup man was to be paid double and asked nothing. Chestnut was asked nothing. He noticed everything. That's the same thing, done quietly."],
   thing:"The fifth place-setting, washed and put away wet this morning. And in the parlor corner, at exactly a child's height, a handprint in the paint that is — the crew measured it twice — very slowly getting bigger.",
   item:"The Fifth Place-Setting", line:"A family ain't the people in the photograph. It's the chairs nobody's allowed to move.",
   keep:"You take the plate home, because leaving a fed thing unfed felt like the true cruelty. Your table now seats one more than you set for. Guests count the plates and go quiet, and you find you've cooked too much. Every time. Exactly one plate too much.",
   leave:"You wash the plate, dry it properly this time, and put it back in the cabinet with its family. The handprint, as you leave, has stopped growing. Or it has finished. You drive home under a sky the color of parlor paint and you do not stop in that neighborhood again. It stops in yours, though. Once. Years later. A knock, at a child's height.",
   destroy:"You break the plate on the hearth — and the house makes a sound no house should know: small, and shocked, and betrayed. The handprint is gone from the paint. It's on the inside of your truck windshield for one breath's fog, the whole drive home." },
 { n:11, title:"Forever Home", city:"St. Louis, MO", place:"Delmar Blvd — the Delmar Divide, St. Louis",
   map:"Repo STL maps: maps/streets/stl-delmar-loop.json — Delmar Boulevard way",
   body:["Real-estate language did this one. A house on Delmar, sold eleven times in eleven years, always 'charming,' always 'priced to move,' always back on the market by spring with the paint still fresh. Every buyer left in the night. Every buyer left everything. The agent — the eleventh — finally hired Chestnut to find out what the house was keeping.",
         "It was keeping them. Not their bodies — their arrangements. Eleven living rooms, layered like sediment: eleven televisions facing eleven chairs, eleven tables set for eleven dinners, each room a family's whole life, preserved, dusted, and — this is the part the agent screamed at — recently rearranged. The house didn't haunt its people out. It adopted them, one room at a time, and kept the furniture the way it remembered them sitting."],
   thing:"In the twelfth room — the house has eleven — there is a twelfth living room. The furniture is yours. The chair is worn where you wear it. On the table is today's newspaper, and the photograph above the mantel is of this house, and in its window, very small, a man is standing. He's holding a mop.",
   item:"The Twelfth Room Key", line:"Every house wants to be a forever home. That's the sales pitch and the threat, in the same words.",
   keep:"You take the twelfth key because a man should own the door to his own ending. At home, your hallway has started, very slightly, to have a room at the end of it that the floor plan doesn't mention. You haven't opened it. The key is warm.",
   leave:"You leave the key in the twelfth room and sell nothing, tell nothing — some listings a man just walks away from. The house on Delmar stays off the market one year, two. In the third year it sells, charming, priced to move. The cleanup call, when it comes, has your name already on the work order. In your handwriting.",
   destroy:"You burn the twelfth room's photograph over the stove, all eleven burners lit by nobody. The house settles — eleven rooms exhaling, one room holding its breath. It can hold it a long time. Longer than you. That's fine. That's the deal you made." },
 { n:12, title:"Lost and Found", city:"St. Louis, MO", place:"Soulard — S 9th St, by the river, St. Louis",
   map:"Repo STL maps: maps/streets/stl-soulard.json — South 9th Street way",
   body:["The last job on the St. Louis route was a lost-and-found that had never been a business — a Soulard storefront where a woman took in the city's mislaid things for fifty years and gave them back, she claimed, to the people they'd been lost from. Umbrellas. Wedding rings. One glass eye. She died with ten thousand items tagged in her hand: names, dates, and a column she called 'still looking' and a column she called 'already found them.' The dead, Chestnut understood, standing in that kind light, were the second column.",
         "Everything was claimed within the month — families came from three states for a glove, a key, a father's lighter. Everything except the box under the counter, tagged in her hand with the cleanup man's name. She had died twenty years before Chestnut took his first cleanup job. She had been expecting him a while."],
   thing:"The box holds one item from every house Chestnut has ever cleaned — including houses he hasn't cleaned yet, tagged in her hand, in the future tense. On top lies an item from a house with a roasting smell, at an address he knows better than any on either route. His own.",
   item:"The Lost-and-Found Box", line:"Nothing's lost. It's just waiting somewhere to be found by the wrong man at the right time. I ought to know. I'm both.",
   keep:"You take the box home. Of course you do — it's yours, it was always yours, that's the horror of it. It sits in your hallway, and items in it shift at night, finding each other, the way lost things in this city have always found each other. Through you.",
   leave:"You leave the box under her counter where fifty years of lost things were safe. The storefront is a café now. Sometimes a customer finds a glove in their coat that isn't theirs, with a tag, in a dead woman's hand, with their name spelled right. The city keeps its system. You just stopped being its address.",
   destroy:"You burn the box in the riverfront wind off the Mississippi, tag by tag. The future-tense tags burn slowest. One — the roasting one — won't catch at all, until you stop trying to burn it and just read the address aloud. Then it goes up like it was waiting to be said." }
];
const FINALE = { n:13, title:"Chestnuts Roasting", city:"Kansas City, MO", place:"Chestnut's own house — The Paseo at 31st St",
  map:"KC3D city-data.js: The Paseo x=155, 31st St z=215; HUBS.paseo = {x:155,z:215,'Paseo hub'}",
  body:"Christmas week, back in Kansas City, the call comes in on Chestnut's own phone, in his own dispatcher's voice, for his own address off the Paseo. Furnace fire. One occupant. Cleanup authorized. He goes home the way he's gone into thirteen hundred houses — gloves on, bucket in hand, philosopher in his chest keeping the fear filed down to a size a man can carry. The house is warm. Something is roasting. The smell is sweet, and nutty, and wrong in a way that lives under the tongue." };
/* Sentience (fiction): the things are aware minds, and what is KEPT knows the Bag.
   Kept items are not inert — each carries its tale's sentience profile (from
   boa-room.js DAMAGE_MODEL when loaded) and a weight equal to its tale's place
   on the escalation curve, which the finale reads. In our docs we describe this
   truthfully as scripted, state-driven behavior — the software is not sentient. */
const SENTIENCE = (typeof DAMAGE_MODEL !== 'undefined') ? DAMAGE_MODEL.map(d => ({ tale: d.tale, wants: d.sentience.wants, weight: d.severity })) : [];
function keptWeight(keptCount) { return SENTIENCE.slice(0, keptCount).reduce((a, s) => a + s.weight, 0); }
function endingFor(kept, choice){
  if(kept>=8) return { id:'the-house-keeps-you', title:'ENDING — THE HOUSE KEEPS YOU',
    body:"You brought home eight, nine, ten, eleven pieces of other people's endings, and a house is just a bag with rooms. In the kitchen, everything you kept has arranged itself — skin over the door, dish on the stove, collar by the water bowl you don't remember filling, a fifth plate set beside yours. The roasting smell is the smell of a chestnut over a fire: a hard shell, splitting, giving up what's inside. Chestnut sits down at his own table, in his own twelfth room, and eats, because everybody eats. The cleanup, when the next man comes, will take a while. You left a lot behind. You always did reveal who you were." };
  if(kept>=4) return { id:'the-shelf', title:'ENDING — THE SHELF',
    body:"You kept some. Not everything — you're not a fool — but some, and some is a shelf, and a shelf is a promise. On Christmas week the kept things behave: the dish stays empty, the sac stays still, the tooth dries, almost, by the fire. Chestnut roasts chestnuts in a pan on his own stove like his grandmother taught him, and eats them hot, and tells the shelf — out loud, the way you talk to family — 'That's all. That's the whole collection.' From the hallway, politely, something accepts the terms. For this year. A shelf can hold. A man just has to know what a shelf is for: keeping, yes — and keeping count." };
  return { id:'clean-hands', title:'ENDING — CLEAN HANDS',
    body:"You came home nearly empty, and empty, it turns out, is a kind of armor. The roasting smell fades by midnight into what it always should have been: chestnuts in a pan, a working man's Christmas, a house with nothing in it that belongs to anybody else's ending. Chestnut washes his hands at his own sink — the last step of every job, the first step of being home — and the water runs clear, and stays clear, and the drains of Kansas City say nothing at all. What people leave behind reveals who they were. What a man refuses to carry reveals who he is. He sleeps. The city, for one night, cleans up after itself." };
}
/* ---------- browser engine (story-kit pattern: scene, choice, consequence, save) ---------- */
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  let S = { idx:0, kept:[], haunt:0, done:false };
  try { const s = localStorage.getItem('twk-save'); if (s) { S = JSON.parse(s); $('btn-resume').hidden = false; $('btn-reset').hidden = false; } } catch(e){}
  const save = () => { try { localStorage.setItem('twk-save', JSON.stringify(S)); } catch(e){} };
  const show = id => { for (const s of ['screen-intro','screen-tale','screen-outcome','screen-end','screen-scene']) $(s).hidden = s !== id; window.scrollTo(0,0); };
  /* ---------- Stage 1: Tale 1 plays as the Boa Room (boa-room.js + boa-3d.js + boa-audio.js) ---------- */
  let room = null, roomTarget = null, sceneFinishText = '';
  function sceneSay(who, text) { $('scene-who').textContent = who; $('scene-text').textContent = text; }
  function renderTargets() { const box = $('scene-targets'); box.innerHTML = '';
    for (const t of window.BOA_ROOM.BOA_TARGETS) { const b = document.createElement('button'); b.className = 'target' + (roomTarget === t.id ? ' sel' : '');
      b.innerHTML = '<strong>' + t.label + '</strong><span>' + t.hint + '</span>'; b.onclick = () => selectTarget(t.id); box.appendChild(b); } }
  function renderActions() { const box = $('scene-actions'); box.innerHTML = ''; if (!room || !roomTarget) return;
    for (const o of room.optionsFor(roomTarget)) { const b = document.createElement('button'); b.className = 'action'; b.textContent = o.label;
      b.onclick = () => doAction(roomTarget, o.id); box.appendChild(b); } }
  function selectTarget(id) { roomTarget = id; renderTargets(); renderActions();
    if (window.TWK_BOA3D) window.TWK_BOA3D.apply({ walkTo: id });
    if (window.TWK_AUDIO) window.TWK_AUDIO.rustle(); }
  function doAction(target, action) { const res = room.act(target, action);
    sceneSay(res.who, res.text);
    if (window.TWK_AUDIO) { if (res.events.includes('sound-crunch-soft')) { window.TWK_AUDIO.crunch(0.5); window.TWK_AUDIO.spurt(); }
      if (res.cerebral >= 2) window.TWK_AUDIO.heartbeat(0.3); if (res.events.includes('boa-advance')) window.TWK_AUDIO.rustle(); }
    if (window.TWK_BOA3D) window.TWK_BOA3D.apply({ events: res.events, state: res.state, walkTo: target });
    $('scene-truths').textContent = 'Truths earned: ' + res.truths + ' of 3' + (res.climax ? ' — the room is done with you. Decide below.' : ' — work the room. The choice comes when the room is done with you.');
    if (res.climax) $('scene-climax').hidden = false;
    renderActions(); }
  function startScene() { S.phase = 'tale'; hud(); room = window.BOA_ROOM.createBoaRoom(); roomTarget = null; sceneFinishText = '';
    $('scene-climax').hidden = true; $('scene-truths').textContent = 'Truths earned: 0 of 3 — work the room. The choice comes when the room is done with you.';
    sceneSay('The Room — Prospect Ave & 31st St', 'The flashlight finds her face first. Half of it. Then the coil in her chair, then the animal wearing it, then the rest of the room she fed a block from. Animal control has not come yet. Nobody is coming but you. Work the room, Chestnut. Everyone in it is waiting on something specific.');
    renderTargets(); renderActions(); show('screen-scene');
    if (window.TWK_AUDIO) { window.TWK_AUDIO.unlock(); window.TWK_AUDIO.toneStart(); }
    const cv = $('view3d'); let started = null;
    if (window.TWK_BOA3D) started = window.TWK_BOA3D.start(cv, id => selectTarget(id));
    if (!started) { let tries = 0; const iv = setInterval(() => { tries++;
      if (window.TWK_BOA3D && window.TWK_BOA3D.start(cv, id => selectTarget(id))) { clearInterval(iv); $('scene-3d-note').hidden = true; }
      else if (tries > 12) { clearInterval(iv); $('scene-3d-note').hidden = false; } }, 250); } }
  document.querySelectorAll('#scene-climax button').forEach(b => b.onclick = () => { if (!room) return;
    const fin = room.finish(b.dataset.schoice); sceneFinishText = fin.text;
    if (window.TWK_AUDIO) window.TWK_AUDIO.crunch(0.35);
    if (window.TWK_BOA3D) window.TWK_BOA3D.stop(); if (window.TWK_AUDIO) window.TWK_AUDIO.toneStop();
    choose(b.dataset.schoice); });
  /* ---------- warning gate: the first thing seen, an informed tap ---------- */
  $('btn-warning').onclick = () => { $('screen-warning').hidden = true; $('app').hidden = false;
    if (window.TWK_AUDIO) window.TWK_AUDIO.unlock(); window.scrollTo(0,0); };
  function hud(){ $('progress').textContent = 'Tale ' + Math.min(S.idx + (S.phase==='tale'?1:0), 13) + ' of 13'; $('haunt-label').textContent = 'Haunting: ' + S.haunt + '%';
    $('haunt-fill').style.width = S.haunt + '%';
    $('bag-items').innerHTML = S.kept.length ? S.kept.map(k => '<span>' + k + '</span>').join('') : '<em>Empty. For now.</em>'; }
  function tale(i){ if (i === 0 && window.BOA_ROOM) { startScene(); return; } const e = EPISODES[i]; S.phase = 'tale'; hud();
    $('tale-kicker').textContent = 'TALE ' + e.n + ' OF 13 · ' + e.city.toUpperCase();
    $('tale-title').textContent = e.title; $('tale-street').textContent = '📍 ' + e.place;
    $('tale-body').innerHTML = e.body.map(p => '<p>' + p + '</p>').join('');
    $('thing-text').textContent = e.thing; $('chestnut-line').textContent = 'Chestnut: “' + e.line + '”'; show('screen-tale'); }
  function finale(){ S.phase = 'finale'; hud(); const names = S.kept.length ? S.kept.join(' · ') : 'nothing at all';
    $('tale-kicker').textContent = 'TALE 13 OF 13 · KANSAS CITY, MO'; $('tale-title').textContent = FINALE.title;
    $('tale-street').textContent = '📍 ' + FINALE.place;
    $('tale-body').innerHTML = '<p>' + FINALE.body + '</p><p>In your bag, brought home across two cities: <strong>' + names + '</strong>. Haunting: ' + S.haunt + '%.</p>';
    $('thing-text').textContent = 'Your own house. Your own table. Everything you kept, waiting in the warm.';
    $('chestnut-line').textContent = "Chestnut: “A man is the sum of what he couldn't leave behind.”"; show('screen-tale'); }
  function choose(c){ if (S.phase === 'finale') { const e = endingFor(S.kept.length, c); S.done = true; save();
      $('end-title').textContent = e.title; $('end-body').innerHTML = '<p>' + e.body + '</p>';
      $('end-stats').textContent = 'Kept: ' + S.kept.length + ' of 12 · Haunting: ' + S.haunt + '% · Ending: ' + e.id; show('screen-end'); return; }
    const e = EPISODES[S.idx];
    if (c === 'keep') { S.kept.push(e.item); S.haunt = Math.min(100, S.haunt + 8); }
    if (c === 'destroy') S.haunt = Math.min(100, S.haunt + 2);
    $('outcome-title').textContent = e.title + ' — ' + (c === 'keep' ? 'You kept it.' : c === 'leave' ? 'You left it.' : 'You destroyed it.');
    $('outcome-body').innerHTML = (sceneFinishText ? '<p>' + sceneFinishText + '</p>' : '') + '<p>' + e[c] + '</p>'; sceneFinishText = '';
    $('outcome-haunt').textContent = c === 'keep' ? 'It goes in the bag. The bag goes home. Haunting: ' + S.haunt + '%' : 'The bag stays ' + (c === 'leave' ? 'lighter' : 'lighter — mostly') + '. Haunting: ' + S.haunt + '%';
    S.idx++; save(); hud(); show('screen-outcome'); }
  document.querySelectorAll('#choices button').forEach(b => b.onclick = () => choose(b.dataset.choice));
  $('btn-next').onclick = () => { if (S.idx >= EPISODES.length) finale(); else tale(S.idx); };
  $('btn-start').onclick = () => { S = { idx:0, kept:[], haunt:0, done:false }; save(); tale(0); };
  $('btn-resume').onclick = () => { if (S.done) { $('btn-again').click(); } else if (S.idx >= EPISODES.length) finale(); else tale(S.idx || 0); };
  $('btn-reset').onclick = () => { S = { idx:0, kept:[], haunt:0, done:false }; save(); tale(0); };
  $('btn-again').onclick = () => { try { localStorage.removeItem('twk-save'); } catch(e){} S = { idx:0, kept:[], haunt:0, done:false }; tale(0); };
  hud();
  /* ---------- headless autotest hook (?autotest=1 full play / ?autotest=scene stops in the room) ---------- */
  if (new URLSearchParams(location.search).has('autotest')) {
    const mode = new URLSearchParams(location.search).get('autotest');
    const log = document.createElement('div'); log.id = 'autotest-log'; document.body.appendChild(log);
    const step = (name, fn, delay) => setTimeout(() => { try { fn(); log.textContent += '|' + name + ':OK'; } catch (e) { log.textContent += '|' + name + ':FAIL:' + e.message; } }, delay);
    step('warning', () => { if ($('screen-warning').hidden) throw Error('warning not first'); $('btn-warning').click(); if ($('screen-intro').hidden) throw Error('intro not shown'); }, 300);
    step('start', () => $('btn-start').click(), 700);
    step('scene', () => { if ($('screen-scene').hidden) throw Error('scene not shown'); if (!document.querySelectorAll('#scene-targets button').length) throw Error('no targets'); }, 1100);
    if (mode !== 'scene') {
      step('ledger', () => doAction('ledger', 'read-last'), 1500);
      step('night', () => doAction('bigmama', 'ask-night'), 1900);
      step('steady', () => doAction('boa', 'hold-steady'), 2300);
      step('climax-ready', () => { if ($('scene-climax').hidden) throw Error('climax locked'); }, 2700);
      step('keep', () => document.querySelector('#scene-climax button[data-schoice="keep"]').click(), 3100);
      step('outcome', () => { if ($('screen-outcome').hidden) throw Error('no outcome'); if (!/Shed Skin/.test($('bag-items').textContent)) throw Error('bag missing skin'); }, 3500);
      step('next', () => $('btn-next').click(), 3900);
      step('tale2', () => { if ($('screen-tale').hidden || !/Eight Legs/.test($('tale-title').textContent)) throw Error('tale 2 not reached intact'); log.textContent += '|AUTOTEST-DONE'; document.title = 'AUTOTEST-DONE'; }, 4300);
    } else { step('scene-shot', () => { log.textContent += '|AUTOTEST-SCENE'; document.title = 'AUTOTEST-SCENE'; }, 3200); }
  }
}
if (typeof module !== 'undefined') module.exports = { EPISODES, FINALE, endingFor, SENTIENCE, keptWeight };
