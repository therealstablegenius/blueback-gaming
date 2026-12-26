// One privacy policy per game, written from one fact sheet. build-casino.mjs renders them to /privacy/<slug>.
// When a game starts or stops collecting something, change its line in GAMES. The page follows.
// Truth Ave's own page is hand-written: axiom0-casino/floor/truth-ave-privacy.html
import {mkdirSync,writeFileSync,cpSync} from 'node:fs';
import {join} from 'node:path';
export const EFFECTIVE='December 23, 2026',EMAIL='therealhowardrice@gmail.com';
const CITY='grid chat voice member youtube weather osm links';
const g=(slug,name,play,facts,where)=>({slug,name,play,facts:facts.split(' ').filter(Boolean),where});
const table=(slug,name)=>g(slug,name,'/room?game='+slug,'account',"in Blueback Gaming's game rooms");
export const GAMES=[
 g('river-ledger','The River Ledger','/st-louis',CITY),
 g('ash-ledger','The Ash Ledger','/columbia',CITY),
 g('walls-ledger','The Walls Ledger','/jefferson-city',CITY),
 g('werewolf-in-london','Kansas City Werewolf in London','/london',CITY),
 g('werewolf-in-dubai','Kansas City Werewolf in Dubai','/dubai',CITY),
 g('werewolf-in-cape-town','Kansas City Werewolf in Cape Town','/cape-town',CITY),
 g('werewolf-in-tokyo','Kansas City Werewolf in Tokyo','/tokyo',CITY),
 g('werewolf-in-anchorage','Kansas City Werewolf in Anchorage','/anchorage',CITY),
 g('killa-city','Killa City Arena','/killa-city','arena youtube weather'),
 g('blueback-estates','Blueback Estates','/estates','grid deeds chat voice member alerts youtube weather osm usgs'),
 g('blueback-heist','Blueback Heist','/heist','grid crew member youtube'),
 g('prospect','Prospect','/prospect','grid crew crewchat member youtube'),
 g('show-me-bullet','Show-Me Bullet','/train','riders member youtube weather usgs'),
 g('i-70','I-70: Across Missouri','/i70','member youtube weather osm'),
 g('start-yo-diesel','Start Yo Diesel','/start-yo-diesel','weather'),
 g('river-run','River Run','/river-run','member youtube weather'),
 g('sky-run','Sky Run','/sky-run','member youtube weather osm usgs'),
 g('paseo','Paseo: Date Night','/paseo','member youtube weather'),
 g('she-devil','She Devil','/she-devil','weather'),
 g('ozark-deep','Ozark Deep','/dive','member'),
 g('sunken-town','The Sunken Town','/casino-floor/sunken-town.html',''),
 g('kansas-city-3d','Kansas City in 3D','/kc-3d','find tour usgs google3d youtube osm'),
 g('howard-mall','The Howard Mall','/mall',''),
 g('causeway','The Chroma Toxic Causeway','/causeway',''),
 g('drag-howard','Drag Howard Against the World','/drag','link','duel'),
 g('ales-circle','Ales Circle','/ales-circle','saves'),
 g('crossroads','Crossroads: The Ninth Frequency','/crossroads','saves'),
 g('slaughterhaus-8','Slaughterhaus 8: The Eighth Door','/slaughterhaus-8','saves'),
 g('alone','ALONE','/alone','saves'),
 g('magic-girl-black','Magic Girl Black','/magic-girl-black','saves'),
 g('doobeflunkin','Mr. Doobeflunkin','/doobeflunkin','saves'),
 g('institute','Blueback Institute','/institute',''),
 g('anatomy','The Human Body','/anatomy',''),
 g('operating-room','Operating Room','/operating-room',''),
 g('ekg','EKG Lab','/ekg',''),
 g('heavell','HEAVELL','/heavell','saves'),
 g('wicked-cricket','Wicked Cricket: The Twisted One','/wicked-cricket','saves soundcloud'),
 g('stl-nights','Show Me the Dark','/stl-nights','saves'),
 g('infinite-queen','Infinite Queen','/infinite-queen','saves'),
 g('badly-broken','Badly Broken','/badly-broken','saves'),
 g('black-salt','Black Salt','/black-salt','saves camera'),
 g('keeper-of-the-rage','Keeper of the Rage','/keeper-of-the-rage','saves near'),
 g('gulf-fleet','Gulf Fleet','/fleet',''),
 g('underground','The Underground','/underground',''),
 g('courtroom','Courtroom','/courtroom',''),
 g('dungeon','Dungeon Chamber','/dungeon',''),
 g('prison-block','Prison Block','/prison-sim',''),
 g('prison-breakout','Prison Breakout','/prison-werewolf',''),
 g('last-exit','The Last Exit','/last-exit',''),
 g('cathedrals','Cave World: The Cathedrals','/cave-world',''),
 g('cave-expedition','Cave Expedition','/cave-kit',''),
 g('long-swim','The Long Swim','/crossing','youtube'),
 g('pinnacle-chess','The Pinnacle Game (Pinnacle Chess)','/casino-floor/#/chess','presence chess lichess member'),
 g('casino-floor','Blueback Casino Floor','/casino-floor/','presence member alerts youtube stage'),
 g('blueback-royale','AXIOM VLT Cabinet and Blueback Royale','/cabinet','cabinet'),
 g('blueback-slots','The Blueback Casino Slots','/slots.html','local'),
 g('orbital-slots','Orbital Slots','/orbital.html','local'),
 table('solitaire','Solitaire'),table('blackjack','Blackjack'),table('tunk','Tunk'),table('pitty-pat','Pitty Pat'),table('slots','Game Room Slots'),
 table('craps','Craps'),table('dominoes','Dominoes'),table('poker','Poker'),table('baccarat','Baccarat'),table('roulette','Roulette'),
 table('spades','Spades'),table('bid-whist','Bid Whist'),table('holdem',"Texas Hold'em"),table('video-poker','Video Poker'),
 table('three-card','Three Card Poker'),table('pai-gow','Pai Gow Poker'),table('bingo','Bingo'),table('trucker-bingo','Trucker Bingo'),
];
// Sexchun 8 Radio plays YouTube's official uploads on every game with a page of its own but these.
const NO_RADIO=new Set(['black-salt','blueback-royale','blueback-slots','orbital-slots']);
for(const x of GAMES)if(!NO_RADIO.has(x.slug)&&!x.facts.includes('youtube'))x.facts.push('youtube');
const RECEIVES={
 grid:'<strong>Player record:</strong> a random runner ID, your callsign, your character, game results and the time of the last update. We save this so your standing carries over between sessions. Games in the Truth Ave family share this record.',
 city:'<strong>Soul Auction activity:</strong> your runner ID, callsign and the play credits you pledge. We save this to run auctions and return credits.',
 deeds:'<strong>Estate deeds:</strong> which estates you own, with your runner ID and callsign, and any ranch raids won or lost. We save this so other players can visit or raid.',
 pos:"<strong>Live game activity:</strong> your character's position on the game map and game events. These are passed to other players and not kept as a history.",
 crew:'<strong>Crew play:</strong> your callsign, position and mission choices are passed to the crew that shares your four-letter code. We don\'t save them.',
 crewchat:"<strong>Crew messages:</strong> these are filtered for blocked words and passed to your crew. We don't save them.",
 chat:"<strong>Text chat:</strong> messages are filtered for blocked words and passed to the players you send them to. We don't save them.",
 arena:"<strong>Arena record:</strong> a random runner ID, your callsign and division, and your career results, such as eliminations, extractions, best wave and play credits earned. We save this for the public arena leaderboard. During a match, your callsign, position, weapon and health are passed to the other players.",
 riders:"<strong>Live trivia:</strong> the first rider's name and your answers are passed to other players on the train. We don't save them.",
 presence:"<strong>Shared 3D world:</strong> your display name, color, position, emotes and chat are passed to other visitors. Chat is filtered for blocked words. We don't save any of it as a history.",
 chess:'<strong>Online chess tables:</strong> your display name, seat and moves. These are kept with the table until another game replaces them, and visitors can watch.',
 account:'<strong>Guest seat or account:</strong> a guest seat gets a random name. If you make an account, we save your username and a scrambled (hashed) version of your passphrase. We never store the passphrase itself, and we don\'t ask for an email.</li>\n<li><strong>Your tables:</strong> the games you join, your moves and results. The other player at your table sees your username, and open tables are listed publicly.</li>\n<li><strong>Abuse limits:</strong> a scrambled version of your IP address, kept briefly to block too many sign-in attempts.',
 cabinet:'<strong>Practice session:</strong> a random player ID, your practice credits, spins, limits and simulated payouts. We save these so results can be checked for fairness.</li>\n<li><strong>Abuse limits:</strong> a scrambled version of your IP address, kept briefly to stop too many new sessions.',
 cloud:'<strong>Cloud save:</strong> a random player code, your saved game progress (play credits, unlocks, best times) and game events such as runs won, with no name, email or location. We save this so your progress can come back on another device. Best times go on public leaderboards under your callsign.',
 member:'<strong>Blueback Gaming sign-in:</strong> if you are already signed in to Blueback Gaming on the same device, the game reads your username so it can greet you.',
};
RECEIVES.find='<strong>Address search:</strong> when you search for an address or corner, our server passes the words you typed to the U.S. Census Bureau\'s address finder to get a map position. We don\'t save your searches. If you use the drive-to-work calculator, the address you pick is kept only on your device, and you can clear it there.';
RECEIVES.tour='<strong>Live city and history tour:</strong> while the game is open, the display name you type (or a random guest name), how you\'re getting around, where you are in the game (never your real location), your seat, waves and chat are passed to other guests. Chat is filtered for blocked words, links, email addresses and phone numbers. You can turn off "Let other guests see me" while you drive, fly or walk. We don\'t save any of this.</li>\n<li><strong>Tour reservations:</strong> we save the departure, the seat and a random code that only your browser holds, with no name, and delete them after the tour. Your play credits stay in your browser.';
RECEIVES.duel='<strong>Live races:</strong> the name you type, your car and the moments you press go, shift and nitrous. The person you race sees them. We don\'t save races.';
RECEIVES.link='<strong>Race links:</strong> a link you choose to share holds only the car, your reaction time and your run time.';
const COMPANIES={
 youtube:'<strong>YouTube (Google)</strong> plays music or video in the game, using its privacy-enhanced player. YouTube may collect information about what you play.',
 soundcloud:'<strong>SoundCloud</strong> plays the theme song in its own player, and only after you press the theme button. SoundCloud may collect information about what you play.',
 voice:"<strong>Google</strong> connection servers help players' devices find each other when voice chat is on.",
 weather:'<strong>Open-Meteo</strong> supplies local weather for the place the game is set, not for where you are.',
 osm:"<strong>OpenStreetMap's Overpass services</strong> supply map data for the game's streets.",
 usgs:'<strong>The U.S. Geological Survey and Amazon Web Services</strong> supply aerial images and terrain for the game map. Close-up aerial photos come from the State of Missouri through our own server.',
 google3d:'<strong>Google Maps Platform</strong> streams the photographed 3D city, only after you choose that view. Google receives your IP address and the part of the city you are looking at, under <a href="https://policies.google.com/privacy">Google\'s Privacy Policy</a>. <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a> apply to that view.',
 lichess:'<strong>Lichess</strong> supplies puzzles, opening and endgame data, and live broadcasts. It may receive the chess position on your board.',
 playfab:'<strong>Microsoft Azure PlayFab</strong> stores cloud saves, leaderboards and game events for us.',
 stage:"<strong>Kansas City's public meeting video service (Granicus)</strong> and other video hosts supply some of the programs on the casino's screens.",
};
export function policyHtml(x){
 const f=new Set(x.facts),has=k=>f.has(k);
 const city=has('grid')&&has('links');
 const receives=[];
 if(has('grid'))receives.push(RECEIVES.grid);
 if(city)receives.push(RECEIVES.city);
 for(const k of ['deeds','crew','crewchat','arena','riders','presence','chess','account','cabinet','find','tour','duel','link'])if(has(k))receives.push(RECEIVES[k]);
 if(has('grid')&&!has('crew'))receives.push(RECEIVES.pos);
 if(has('chat'))receives.push(RECEIVES.chat);
 if(has('grid'))receives.push(RECEIVES.cloud);
 if(has('member'))receives.push(RECEIVES.member);
 const companies=['<strong>Cloudflare</strong> hosts the game'+(has('grid')||has('arena')||has('account')||has('cabinet')||has('chess')?' and stores the records described above for us.':'.'),...Object.keys(COMPANIES).filter(k=>has(k)||(k==='playfab'&&has('grid'))).map(k=>COMPANIES[k])];
 const social=['grid','arena','riders','presence','account','duel'].some(has),runner=has('grid')?'rid':has('arena')?'arena':'';
 const mail='<a href="mailto:'+EMAIL+'">'+EMAIL+'</a>',subj=x.name.replace(/&.*?;/g,'')+' data deletion';
 const li=a=>'<ul>\n'+a.map(t=>'<li>'+t+'</li>').join('\n')+'\n</ul>';
 const del=[];
 if(!has('account')&&!has('cabinet'))del.push("<strong>On your device:</strong> clear the app's storage, or uninstall the app. In a browser, clear the site data for bluebackgaming.com. This clears saves for all Blueback games on that device.");
 const ask='Email <a href="mailto:'+EMAIL+'?subject='+encodeURIComponent(subj)+'">'+EMAIL+'</a> with the subject "'+subj+'"';
 if(runner)del.push('<strong>On our server:</strong> saved records are kept until you ask us to delete them. '+ask+' and your runner ID. We will delete the matching records within 30 days.'+(has('grid')?' Because Truth Ave family games share a record, this clears your standing in all of them.':''));
 if(has('chess'))del.push('<strong>Chess tables:</strong> your display name stays with a table until a new game replaces it. To remove it sooner, '+ask[0].toLowerCase()+ask.slice(1)+' and the table number.');
 if(has('account'))del.push('<strong>Sign-in:</strong> you stay signed in for up to 7 days, or until you sign out.','<strong>Account and tables:</strong> kept until you ask us to delete them. '+ask+' and your username or guest name. We may ask you to show the account is yours. Within 30 days we will delete your username and passphrase record and take your name off past tables. This covers every game that uses your Blueback Gaming account.');
 if(has('cabinet'))del.push('<strong>Session:</strong> the cookie that links you to your practice session expires after 7 days. Clearing your browser or app data removes it sooner.','<strong>Play records:</strong> spin and credit records are kept as a permanent fairness log. They carry only a random player ID, not your name or contact details. Questions about them can go to '+mail+'.');
 return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${x.name} Privacy Policy</title>
<meta name="description" content="Privacy policy for ${x.name}, a game from Blueback Gaming.">
<link rel="stylesheet" href="/privacy/policy.css">
</head>
<body>
<header><a href="/">BLUEBACK GAMING</a><a href="/privacy">All game policies</a></header>
<main>
<h1>${x.name} Privacy Policy</h1>
<p class="date">Effective ${EFFECTIVE}</p>
<p>This policy covers the game ${x.name}${x.where?' '+x.where:''}, in the app and on bluebackgaming.com. The game is published by Howard Rice, doing business as Blueback Gaming, in Kansas City, Missouri. Privacy questions go to ${mail}.</p>
<h2>The short version</h2>
${li([(has('account')?"You can play as a guest. We don't ask":"You can play without an account. We don't ask")+(has('near')?' for your real name, email or phone number. If you press "How far am I?", your device asks before it shares your location. The distance is worked out on your device, and your location is not sent to us or saved.':' for your real name, email, phone number or location.'),"We don't show ads, use analytics trackers or sell your data.",...(social?['Playing online lets other players see the name you choose and what you do in the game.']:[]),'There are no real-money purchases or payouts. Credits in this game are for play only and have no cash value.'])}
<h2>What stays on your device</h2>
<p>${has('account')?'Your browser or app keeps a sign-in cookie so you stay seated at your tables, along with your sound settings.':has('cabinet')?'Your browser or app keeps a session cookie and your display and sound settings.':has('local')?'Spins and credits are worked out on your device and are not sent to us. The game may save small settings there.':x.facts.length?'Your progress, play credits and settings are saved on your device.':'The game runs on your device. It does not send your play to us.'}</p>
${receives.length?`<h2>What our server receives</h2>\n${li(receives)}${social?"\n<p>Please don't use your real name or share personal details in names or messages. Other players can see them.</p>":''}\n`:''}${has('voice')?`<h2>Voice chat and your microphone</h2>
<p>Voice chat is off until you turn it on and allow microphone access. Your voice is sent only while you hold the talk button. It goes directly to nearby players and is not recorded or stored by us. Because voice connects players directly, other players in voice chat may be able to see your IP address. You can leave voice off and still play.</p>
`:''}${has('camera')?`<h2>Your camera</h2>
<p>The camera is off until you turn it on in the game and allow it in your browser. You can play without it. While it is on, your device works out where your head, shoulders and hands are, so that a character can react when you wave, lean, duck, look away or leave. Each picture is dropped as soon as it is measured. No picture, video or body measurement is saved or sent to us or anyone else. There is no sound, and the game cannot tell who you are. The camera stops when you press stop, leave the tab or close the page.</p>
<p>The voice in the game also reacts to things this page can tell without a camera: how long you wait, whether you leave the tab, whether the sound is on, and the time on your device. None of that is saved or sent. When it speaks aloud, it uses a voice already on your device.</p>
`:''}${has('alerts')?`<h2>Notifications</h2>
<p>If you allow alerts, the game can show reminders about your estates. They are made on your device from your saved game. You can turn them off in your device settings.</p>
`:''}<h2>Other companies involved</h2>
<p>These services receive your IP address and basic device or browser details when your device connects to them, and handle that information under their own policies:</p>
${li(companies)}
<p>${has('links')?'The game also links to outside sites, such as traffic cameras. Those sites have their own policies. ':''}We may disclose information if the law requires it.</p>
<h2>How we protect data</h2>
<p>Connections between the game and our server are encrypted.${has('voice')?' Voice chat is encrypted between players.':''} No system is perfectly secure, so please don't put personal details in the game.</p>
<h2>How long data is kept, and how to delete it</h2>
${li(del)}
${runner?`<p class="id">Runner ID on this device: <code data-runner="${runner}">loading</code></p>
<p>Copy your runner ID before you clear your device. Without it we can't tell which record is yours.</p>
`:''}<h2>Children</h2>
<p>${x.name} is not meant for children under 13, and we don't knowingly collect personal information from them. If you believe a child under 13 has shared personal information in the game, email us and we will delete it.</p>
<h2>Changes</h2>
<p>If this policy changes, we will post the new version here and update the date at the top.</p>
</main>${runner?'\n<script type="module" src="/privacy/policy.js"></script>':''}
</body>
</html>
`;
}
export function indexHtml(){
 const item=(h,n)=>`<li><a href="${h}">${n}</a></li>`;
 return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>Privacy Policies | Blueback Gaming</title>
<link rel="stylesheet" href="/privacy/policy.css">
</head>
<body>
<header><a href="/">BLUEBACK GAMING</a></header>
<main>
<h1>Privacy policies</h1>
<p>Each Blueback game has its own policy. Pick the game you play.</p>
<ul class="list">
${[item('/casino-floor/truth-ave-privacy.html','Truth Ave'),...GAMES.map(x=>item('/privacy/'+x.slug,x.name))].join('\n')}
</ul>
</main>
</body>
</html>
`;
}
export function writePolicies(repo,out){
 const dir=join(out,'privacy');mkdirSync(dir,{recursive:true});
 for(const f of ['policy.css','policy.js'])cpSync(join(repo,'deploy','policy-assets',f),join(dir,f));
 for(const x of GAMES)writeFileSync(join(dir,x.slug+'.html'),policyHtml(x));
 writeFileSync(join(dir,'index.html'),indexHtml());
}
