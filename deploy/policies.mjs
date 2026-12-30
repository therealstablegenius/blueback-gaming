// One privacy policy per game, written from one fact sheet. build-casino.mjs renders them to /privacy/<slug>.
// When a game starts or stops collecting something, change its line in GAMES. The page follows.
// Truth Ave's own page is hand-written: axiom0-casino/floor/truth-ave-privacy.html
import {mkdirSync,writeFileSync,cpSync} from 'node:fs';
import {join} from 'node:path';
export const EFFECTIVE='December 27, 2026',EMAIL='therealhowardrice@gmail.com';
const CITY='grid chat voice member youtube weather osm links';
const g=(slug,name,play,facts,where)=>({slug,name,play,facts:facts.split(' ').filter(Boolean),where});
const table=(slug,name)=>g(slug,name,'/room?game='+slug,'account',"in Blueback Gaming's game rooms");
export const GAMES=[
 g('the-holler','The Holler','/the-holler','saves'),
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
const NO_RADIO=new Set(['the-holler','black-salt','blueback-royale','blueback-slots','orbital-slots']);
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
const mail='<a href="mailto:'+EMAIL+'">'+EMAIL+'</a>';
const li=a=>'<ul>\n'+a.map(t=>'<li>'+t+'</li>').join('\n')+'\n</ul>';
const pageShell=(title,desc,body)=>`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="stylesheet" href="/privacy/policy.css">
</head>
<body>
<header><a href="/">BLUEBACK GAMING</a><a href="/privacy">Privacy</a><a href="/terms.html">Terms of play</a></header>
<main>
${body}
</main>
</body>
</html>
`;
// Short per-game ADDENDUM (2026-12-27 consolidation): the core policy at /privacy
// covers the whole site. A game's page now lists ONLY what that game does
// differently, drawn from the same fact sheet as before.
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
 const companies=Object.keys(COMPANIES).filter(k=>has(k)||(k==='playfab'&&has('grid'))).map(k=>COMPANIES[k]);
 const subj=x.name.replace(/&.*?;/g,'')+' data deletion';
 const ask='Email <a href="mailto:'+EMAIL+'?subject='+encodeURIComponent(subj)+'">'+EMAIL+'</a> with the subject "'+subj+'"';
 const del=[];
 const runner=has('grid')?'rid':has('arena')?'arena':'';
 if(runner)del.push('<strong>Server record:</strong> kept until you ask us to delete it. '+ask+' and your runner ID. We will delete the matching records within 30 days.'+(has('grid')?' Because Truth Ave family games share a record, this clears your standing in all of them.':''));
 if(has('chess'))del.push('<strong>Chess tables:</strong> your display name stays with a table until a new game replaces it. To remove it sooner, '+ask[0].toLowerCase()+ask.slice(1)+' and the table number.');
 if(has('account'))del.push('<strong>Account and tables:</strong> kept until you ask us to delete them. '+ask+' and your username or guest name. Within 30 days we will delete your username and passphrase record and take your name off past tables.');
 if(has('cabinet'))del.push('<strong>Play records:</strong> spin and credit records are kept as a permanent fairness log. They carry only a random player ID, not your name or contact details. Questions about them can go to '+mail+'.');
 const deviceLine=has('account')?'Your browser or app keeps a sign-in cookie so you stay seated at your tables, along with your sound settings.':has('cabinet')?'Your browser or app keeps a session cookie and your display and sound settings.':has('local')?'Spins and credits are worked out on your device and are not sent to us. The game may save small settings there.':x.facts.length?'Your progress, play credits and settings are saved on your device.':'The game runs on your device. It does not send your play to us.';
 const unique=receives.length||has('near')||has('voice')||has('camera')||has('alerts')||companies.length;
 const body=`<h1>${x.name} — Privacy Addendum</h1>
<p class="date">Effective ${EFFECTIVE}</p>
<p>One core <a href="/privacy">Privacy Policy</a> covers every game on bluebackgaming.com, including ${x.name}${x.where?' '+x.where:''}. This addendum lists <strong>only what ${x.name} does differently</strong>. If a subject isn't mentioned here, the core policy is the whole story. ${x.name} is published by Howard Rice, doing business as Blueback Gaming, in Kansas City, Missouri. Privacy questions go to ${mail}.</p>
<h2>On your device</h2>
<p>${deviceLine}</p>
${unique?`<h2>What is different in ${x.name}</h2>
${receives.length?li(receives):''}${has('near')?`
<p><strong>How far am I?</strong> If you tap this button and allow location access, your browser estimates the distance to game locations. The comparison runs on this device and your location is not sent to us or saved by the game. You can play without sharing your location.</p>`:''}${has('voice')?`
<p><strong>Voice chat and your microphone:</strong> voice chat is off until you turn it on and allow microphone access. Your voice is sent only while you hold the talk button. It goes directly to nearby players and is not recorded or stored by us. Because voice connects players directly, other players in voice chat may be able to see your IP address. You can leave voice off and still play.</p>`:''}${has('camera')?`
<p><strong>Your camera:</strong> the camera is off until you turn it on in the game and allow it in your browser. While it is on, your device works out where your head, shoulders and hands are so a character can react. Each picture is dropped as soon as it is measured. No picture, video or body measurement is saved or sent to us or anyone else. The camera stops when you press stop, leave the tab or close the page.</p>`:''}${has('alerts')?`
<p><strong>Notifications:</strong> if you allow alerts, the game can show reminders about your estates. They are made on your device from your saved game. You can turn them off in your device settings.</p>`:''}${companies.length?`
<p>Services in this game, beyond the ones in the core policy:</p>
${li(companies)}`:''}`:`<h2>What is different in ${x.name}</h2>
<p>Nothing. ${x.name} adds no data flow of its own — no account, no server record, no voice, no shared world. The <a href="/privacy">core Privacy Policy</a> covers it completely.</p>`}
${del.length?`<h2>Deleting your data</h2>
${li(del)}<p>Clearing the site data for bluebackgaming.com in your browser removes everything ${x.name} keeps on your device. The full deletion guide is in the <a href="/privacy">core policy</a>.</p>`:`<h2>Deleting your data</h2>
<p>Clear the site data for bluebackgaming.com in your browser. That removes everything ${x.name} keeps on your device, and there is no server record for this game to delete.</p>`}`;
 return pageShell(x.name+' Privacy Addendum','Privacy addendum for '+x.name+', a game from Blueback Gaming. The core policy is at /privacy.',body);
}
// The ONE core Privacy Policy for the whole site (2026-12-27 consolidation),
// replacing the index of separate full policies. Addenda above carry only
// the per-game differences, from the same fact sheet.
export function indexHtml(){
 const item=(h,n)=>`<li><a href="${h}">${n}</a></li>`;
 const body=`<h1>Privacy Policy</h1>
<p class="date">Effective ${EFFECTIVE}</p>
<p>This is the one privacy policy for bluebackgaming.com and every Blueback Gaming game on it. The games are published by Howard Rice, doing business as Blueback Gaming, in Kansas City, Missouri. Privacy questions go to ${mail}.</p>
<p>Some games do a few things differently — a shared leaderboard here, a microphone there. Those differences, and only those, are written on each game's short addendum, linked at the bottom of this page. If a subject isn't in a game's addendum, this page is the whole story for that game.</p>
<h2>The short version</h2>
${li(["You can play without an account, and no game asks for your real name, email or phone number to play.","We don't show ads, use analytics trackers or sell your data.","There are no real-money purchases or payouts anywhere on this site. Credits in every game are for play only and have no cash value.","Playing online lets other players see the name you choose and what you do in the game. Please don't use your real name or share personal details in names or messages."])}
<h2>What stays on your device</h2>
<p>Your progress, play credits and settings are saved in your browser or app storage on your device. That is how the games remember you between visits. Clearing the site data for bluebackgaming.com removes all of it, for every Blueback game on that device.</p>
<h2>Accounts and game tables</h2>
${li([RECEIVES.account,RECEIVES.cabinet])}
<h2>Player records and leaderboards</h2>
${li([RECEIVES.grid,RECEIVES.cloud,RECEIVES.arena])}
<h2>Playing live with other people</h2>
<p>Some games are shared while you play. What you do in them is passed to the other players in the room, crew, match or world with you:</p>
${li([RECEIVES.crew,RECEIVES.crewchat,RECEIVES.chat,RECEIVES.presence,RECEIVES.deeds,RECEIVES.riders,RECEIVES.chess,RECEIVES.tour,RECEIVES.duel,RECEIVES.link])}
<h2>Voice and your microphone</h2>
<p>Voice chat is off until you turn it on in a game that offers it and allow microphone access. Your voice is sent only while you hold the talk button. It goes directly to nearby players and is not recorded or stored by us. Because voice connects players directly, other players in voice chat may be able to see your IP address. You can leave voice off and still play. Google connection servers help players' devices find each other when voice chat is on.</p>
<p>Truth Ave's hold-to-talk is covered in its own addendum, which is hand-written: <a href="/casino-floor/truth-ave-privacy.html">Truth Ave Privacy Policy</a>.</p>
<h2>Services we use</h2>
<p>These services receive your IP address and basic device or browser details when your device connects to them, and handle that information under their own policies:</p>
${li(['<strong>Cloudflare</strong> hosts the site and stores the records described above for us.','<strong>YouTube (Google)</strong> plays the music and video in most games, using its privacy-enhanced player. YouTube may collect information about what you play.','A few games use more services — for example weather from Open-Meteo, map data from OpenStreetMap, aerial imagery from the U.S. Geological Survey, a photographed 3D city from Google Maps, chess data from Lichess, a theme song from SoundCloud, or meeting video from Kansas City\'s Granicus service. Each game\'s addendum names the ones it uses.'])}
<p>We may disclose information if the law requires it.</p>
<h2>How we protect data</h2>
<p>Connections between your device and our server are encrypted. Voice chat is encrypted between players. No system is perfectly secure, so please don't put personal details in the game.</p>
<h2>How long data is kept, and how to delete it</h2>
${li(["<strong>On your device:</strong> clear the site data for bluebackgaming.com in your browser. This clears saves for all Blueback games on that device.","<strong>Player records and accounts on our server:</strong> kept until you ask us to delete them. Email "+mail+" with the subject line naming the game and \u201cdata deletion\u201d, plus your runner ID or username. We will delete the matching records within 30 days. Because Truth Ave family games share a record, one request clears your standing in all of them.","<strong>Sign-in:</strong> you stay signed in for up to 7 days, or until you sign out.","<strong>Cabinet play records:</strong> spin and credit records are kept as a permanent fairness log. They carry only a random player ID, not your name or contact details."])}
<h2>Children</h2>
<p>Blueback Gaming is not meant for children under 13, and we don't knowingly collect personal information from them. If you believe a child under 13 has shared personal information in a game, email us and we will delete it.</p>
<h2>Changes</h2>
<p>If this policy changes, we will post the new version here and update the date at the top. The per-game addenda change with it.</p>
<h2>Per-game addenda</h2>
<p>Short pages, one per game, listing only what that game does differently:</p>
<ul class="list">
${[item('/casino-floor/truth-ave-privacy.html','Truth Ave'),...GAMES.map(x=>item('/privacy/'+x.slug,x.name))].join('\n')}
</ul>`;
 return pageShell('Privacy Policy | Blueback Gaming','The one core privacy policy for bluebackgaming.com and every Blueback Gaming game, with short per-game addenda.',body);
}
// The ONE core Terms of Play for the whole site (new, 2026-12-27).
export function termsHtml(){
 const body=`<h1>Terms of Play</h1>
<p class="date">Effective ${EFFECTIVE}</p>
<p>These are the terms for playing on bluebackgaming.com. The site and its games are published by Howard Rice, doing business as Blueback Gaming, in Kansas City, Missouri. Questions go to ${mail}. The privacy side of the house is in the <a href="/privacy">Privacy Policy</a>.</p>
<h2>What this is</h2>
<p>Blueback Gaming is a house of free demo games that play in your browser. There is nothing to download and nothing to buy.</p>
<h2>Play credits only</h2>
<p>Every game on this site runs on play credits. There are no real-money deposits, wagers, purchases or payouts anywhere on the site, and play credits have no cash value and cannot be redeemed for money or anything else of value.</p>
<h2>Guest seats and demo accounts</h2>
<p>You can play most of the house as a guest. Some rooms and tables offer a free demo account — a username and a passphrase you choose. Demo accounts exist only to hold your seat and your standing in these games. Keep your passphrase to yourself; anyone who signs in as you plays as you. We may close a guest seat, account or table that is being used to break these terms or disrupt other players.</p>
<h2>Fair play</h2>
${li(['Play the game in front of you. Cheating, tampering with a shared game, or disrupting other players\' tables, crews or worlds is not allowed.','Names and messages are visible to other players in shared games. Don\'t use them to harass anyone, and don\'t put personal details in them.','Some games carry a content warning before they start. The warning is part of the door — what it names is what is inside.'])}
<h2>Your saves live on your device</h2>
<p>Progress, credits and settings for most games are stored in your browser or app storage. If you clear the site data, switch devices without a cloud-save game, or the browser drops it, that progress is gone. We can't restore what was only on your device.</p>
<h2>The house changes</h2>
<p>Games are updated often. Titles can change, gain episodes, or retire, and shared rooms and records can be reset when the house is rebuilt. An episode count or feature named in the lobby describes the game as it stands when you read it.</p>
<h2>As it stands</h2>
<p>These are demo games, offered as they stand, for entertainment. We work to keep the doors open and the games honest, but we don't promise the site or any game will always be available, uninterrupted or error-free.</p>
<h2>Changes</h2>
<p>If these terms change, we will post the new version here and update the date at the top. Playing after a change means playing under the new terms.</p>`;
 return pageShell('Terms of Play | Blueback Gaming','The one core terms of play for bluebackgaming.com: play credits only, demo accounts, fair play.',body);
}
export function writePolicies(repo,out){
 const dir=join(out,'privacy');mkdirSync(dir,{recursive:true});
 for(const f of ['policy.css','policy.js'])cpSync(join(repo,'deploy','policy-assets',f),join(dir,f));
 for(const x of GAMES)writeFileSync(join(dir,x.slug+'.html'),policyHtml(x));
 writeFileSync(join(dir,'index.html'),indexHtml());
 writeFileSync(join(out,'terms.html'),termsHtml());
}
