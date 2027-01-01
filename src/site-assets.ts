// Shared routing for the premium static assets. APIs are routed before this.
/** Short game URLs redirect (308) to the page's real folder, so its relative ./*.js and ./*.css load. */
export const SITE_REDIRECTS: Record<string,string> = {
  '/hooligan-kc-3d':'/hooligan-kc-3d/index.html','/hooligan-kc-3d/':'/hooligan-kc-3d/index.html',
  '/what-the-mind-cannot-3d':'/what-the-mind-cannot-3d/index.html','/what-the-mind-cannot-3d/':'/what-the-mind-cannot-3d/index.html',
  '/misfits/number-one-fan':'/misfits/number-one-fan/index.html','/misfits/number-one-fan/':'/misfits/number-one-fan/index.html','/africa':'/africa/index.html','/africa/':'/africa/index.html','/big-blue':'/big-blue/index.html','/big-blue/':'/big-blue/index.html',
  '/hooligan-kc':'/hooligan-kc/index.html','/hooligan-kc/':'/hooligan-kc/index.html',
  '/what-the-mind-cannot':'/what-the-mind-cannot/index.html','/what-the-mind-cannot/':'/what-the-mind-cannot/index.html',
  '/night-shift-on-the-river':'/night-shift-on-the-river/index.html','/night-shift-on-the-river/':'/night-shift-on-the-river/index.html',
  '/the-holler':'/the-holler/index.html','/the-holler/':'/the-holler/index.html',
  '/hells-half-acre':'/hells-half-acre/index.html','/hells-half-acre/':'/hells-half-acre/index.html',
  '/the-gay-area':'/casino-floor/the-gay-area.html','/the-gay-area/':'/casino-floor/the-gay-area.html',
  '/level-zero':'/casino-floor/level-zero.html','/level-zero/':'/casino-floor/level-zero.html',
  '/mystery-reels':'/casino-floor/mystery-reels.html','/mystery-reels/':'/casino-floor/mystery-reels.html',
  '/genine':'/genine/index.html','/genine/':'/genine/index.html',
  '/big-blue':'/big-blue/index.html','/big-blue/':'/big-blue/index.html',
  '/no-one-can-hear-you-scream':'/no-one-can-hear-you-scream/index.html','/no-one-can-hear-you-scream/':'/no-one-can-hear-you-scream/index.html','/no-one-can-hear-you-screaming':'/no-one-can-hear-you-scream/index.html',
  '/the-don':'/the-don/index.html','/the-don/':'/the-don/index.html',
  '/slaughterhouse9':'/slaughterhouse9/index.html','/slaughterhouse9/':'/slaughterhouse9/index.html',
  '/truth-ave':'/casino-floor/truth-ave.html','/truth-ave/':'/casino-floor/truth-ave.html','/casino-floor/truth-ave':'/casino-floor/truth-ave.html',
  '/truth-ave/terms':'/casino-floor/truth-ave-terms.html','/truth-ave-terms':'/casino-floor/truth-ave-terms.html',
  '/truth-ave/privacy':'/casino-floor/truth-ave-privacy.html','/truth-ave-privacy':'/casino-floor/truth-ave-privacy.html','/privacy/truth-ave':'/casino-floor/truth-ave-privacy.html',
  '/npc-reactions':'/casino-floor/npc-reactions.html','/npc-reactions/':'/casino-floor/npc-reactions.html',
  '/homes':'/casino-floor/homes.html','/homes/':'/casino-floor/homes.html','/for-sale':'/casino-floor/homes.html',
  '/kc-3d':'/casino-floor/kc-3d.html','/kc-3d/':'/casino-floor/kc-3d.html','/kansas-city':'/casino-floor/kc-3d.html','/kc-map':'/casino-floor/kc-3d.html','/tour':'/casino-floor/kc-3d.html?tab=tour','/book-tour':'/casino-floor/book-tour.html','/book':'/casino-floor/book-tour.html','/history-tour':'/casino-floor/kc-3d.html?tab=tour','/3rd-district':'/casino-floor/kc-3d.html?tab=3rd-district',
  '/truthave':'/casino-floor/truthave.html','/truthave/':'/casino-floor/truthave.html','/play/truth-ave':'/casino-floor/truth-ave.html',
  '/killa-city':'/casino-floor/killa-city.html','/killa-city/':'/casino-floor/killa-city.html','/casino-floor/killa-city':'/casino-floor/killa-city.html',
  '/arena':'/casino-floor/killa-city.html','/arena/':'/casino-floor/killa-city.html',
  // The River Ledger (St. Louis) — Truth Ave's engine on the St. Louis city profile (Truth Ave itself is Kansas City only)
  '/crossroads':'/casino-floor/crossroads.html','/slaughterhaus-8':'/casino-floor/slaughterhaus-8.html','/alone':'/casino-floor/alone.html','/magic-girl-black':'/casino-floor/magic-girl-black.html','/doobeflunkin':'/casino-floor/doobeflunkin.html','/institute':'/casino-floor/institute.html','/university':'/casino-floor/institute.html','/blueback-university':'/casino-floor/institute.html','/institute/':'/casino-floor/institute.html','/blueback-institute':'/casino-floor/institute.html','/registrar':'/casino-floor/registrar.html','/practice':'/casino-floor/practice.html','/osats':'/casino-floor/osats.html','/certificate':'/casino-floor/certificate.html','/anatomy':'/casino-floor/anatomy.html','/operating-room':'/casino-floor/operating-room.html','/ekg':'/casino-floor/ekg.html','/ecg':'/casino-floor/ekg.html','/ekg-lab':'/casino-floor/ekg.html','/heart-rhythm':'/casino-floor/ekg.html','/or':'/casino-floor/operating-room.html','/surgery':'/casino-floor/operating-room.html','/surgery-sim':'/casino-floor/operating-room.html','/human-body':'/casino-floor/anatomy.html','/body':'/casino-floor/anatomy.html','/surgical-lab':'/casino-floor/osats.html','/practice-tests':'/casino-floor/practice.html','/institute/registrar':'/casino-floor/registrar.html','/ales-circle':'/casino-floor/ales-circle.html','/ales':'/casino-floor/ales-circle.html','/badly-broken':'/casino-floor/badly-broken.html','/heavell':'/casino-floor/heavell.html','/stl-nights':'/casino-floor/stl-nights.html','/wicked-cricket':'/casino-floor/wicked.html','/wicked':'/casino-floor/wicked.html','/infinite-queen':'/casino-floor/queen.html','/queen':'/casino-floor/queen.html','/the-things-we-keep':'/casino-floor/the-things-we-keep.html','/black-salt':'/casino-floor/black-salt.html?part=1','/black-salt-2':'/casino-floor/black-salt.html?part=2','/black-salt-3':'/casino-floor/black-salt.html?part=3','/causeway':'/casino-floor/causeway.html','/bridge':'/casino-floor/causeway.html','/mall':'/casino-floor/howard-mall.html','/howard-mall':'/casino-floor/howard-mall.html','/drag':'/casino-floor/drag.html','/drag-howard':'/casino-floor/drag.html','/fleet':'/casino-floor/fleet.html','/gulf-fleet':'/casino-floor/fleet.html','/last-exit':'/casino-floor/gate70.html','/last-exit/':'/casino-floor/gate70.html','/lastexit':'/casino-floor/gate70.html','/dracula':'/casino-floor/gate70.html','/cave-kit':'/casino-floor/cave-kit.html','/cave-kit/':'/casino-floor/cave-kit.html','/caves':'/casino-floor/cave-kit.html','/cave-world':'/casino-floor/cave-world.html','/cave-world/':'/casino-floor/cave-world.html','/cathedral-cave':'/casino-floor/cave-world.html','/prison-sim':'/casino-floor/prison-sim.html','/prison-sim/':'/casino-floor/prison-sim.html','/cellblock':'/casino-floor/prison-sim.html','/underground':'/casino-floor/underground.html','/underground/':'/casino-floor/underground.html','/under':'/casino-floor/underground.html','/underworld':'/casino-floor/underground.html','/courtroom':'/casino-floor/courtroom.html','/courtroom/':'/casino-floor/courtroom.html','/court':'/casino-floor/courtroom.html','/court-3d':'/casino-floor/court-3d.html','/chamber-sims':'/casino-floor/chamber-sims.html','/kenworth':'/casino-floor/chamber-sims.html?machine=kenworth-triples','/heli':'/casino-floor/chamber-sims.html?machine=afrosphere-one','/flight':'/casino-floor/chamber-sims.html?machine=chamber-flight','/discovery-flight':'/casino-floor/chamber-sims.html?machine=discovery-flight','/the-chair':'/casino-floor/chamber-sims.html?machine=the-chair','/crossing-drill':'/casino-floor/chamber-sims.html?machine=truth-ave-crossing','/low-bridge':'/casino-floor/chamber-sims.html?machine=truth-ave-underpass','/trial':'/casino-floor/chamber-sims.html?machine=trial-actions','/walkaround':'/casino-floor/chamber-sims.html?machine=kmkc-walkaround','/tower':'/casino-floor/chamber-sims.html?machine=kmkc-tower','/rec-deck':'/casino-floor/chamber-sims.html?machine=rec-deck','/court-3d/':'/casino-floor/court-3d.html','/yard':'/casino-floor/court-3d.html','/court-evidence':'/casino-floor/chamber-sims.html?machine=court-evidence','/dump-sim':'/casino-floor/dump-sim.html','/dump-sim/':'/casino-floor/dump-sim.html','/city-works':'/casino-floor/dump-sim.html','/dump-truck':'/casino-floor/dump-sim.html','/dungeon':'/casino-floor/dungeon-chamber.html','/dungeon/':'/casino-floor/dungeon-chamber.html','/crossing':'/casino-floor/crossing.html','/crossing/':'/casino-floor/crossing.html','/long-swim':'/casino-floor/crossing.html','/channel-swim':'/casino-floor/crossing.html','/prison-werewolf':'/casino-floor/prison-werewolf.html','/prison-werewolf/':'/casino-floor/prison-werewolf.html','/breakout':'/casino-floor/prison-werewolf.html','/london':'/casino-floor/truth-ave.html?city=ldn','/london/':'/casino-floor/truth-ave.html?city=ldn','/ldn':'/casino-floor/truth-ave.html?city=ldn','/dubai':'/casino-floor/truth-ave.html?city=dxb','/dubai/':'/casino-floor/truth-ave.html?city=dxb','/dxb':'/casino-floor/truth-ave.html?city=dxb','/dxb/':'/casino-floor/truth-ave.html?city=dxb','/cape-town':'/casino-floor/truth-ave.html?city=cpt','/cape-town/':'/casino-floor/truth-ave.html?city=cpt','/capetown':'/casino-floor/truth-ave.html?city=cpt','/capetown/':'/casino-floor/truth-ave.html?city=cpt','/tokyo':'/casino-floor/truth-ave.html?city=tyo','/tokyo/':'/casino-floor/truth-ave.html?city=tyo','/anchorage':'/casino-floor/truth-ave.html?city=anc','/anchorage/':'/casino-floor/truth-ave.html?city=anc','/world-tour':'/casino-floor/werewolf.html','/world-tour/':'/casino-floor/werewolf.html','/werewolf':'/casino-floor/werewolf.html','/werewolf/':'/casino-floor/werewolf.html',
  '/st-louis':'/casino-floor/truth-ave.html?city=stl','/st-louis/':'/casino-floor/truth-ave.html?city=stl','/stl':'/casino-floor/truth-ave.html?city=stl','/casino-floor/st-louis':'/casino-floor/truth-ave.html?city=stl','/play/st-louis':'/casino-floor/truth-ave.html?city=stl',
  '/columbia':'/casino-floor/truth-ave.html?city=como','/columbia/':'/casino-floor/truth-ave.html?city=como','/como':'/casino-floor/truth-ave.html?city=como',
  '/keeper-of-the-rage':'/casino-floor/keeper.html','/keeper':'/casino-floor/keeper.html','/manual':'/casino-floor/manual.html','/help':'/casino-floor/manual.html','/how-to-play':'/casino-floor/manual.html','/estates':'/casino-floor/estates.html','/dive':'/casino-floor/ozark-dive.html','/diesel':'/casino-floor/diesel.html','/she-devil':'/casino-floor/she-devil.html','/shedevil':'/casino-floor/she-devil.html','/game-18':'/casino-floor/she-devil.html','/18':'/casino-floor/she-devil.html','/paseo':'/casino-floor/paseo.html','/date-night':'/casino-floor/paseo.html','/paseo-date':'/casino-floor/paseo.html','/prospect':'/casino-floor/prospect.html','/prospect-kc':'/casino-floor/prospect.html','/the-warehouse':'/casino-floor/prospect.html','/heist':'/casino-floor/heist.html','/blueback-heist':'/casino-floor/heist.html','/the-heist':'/casino-floor/heist.html','/train':'/casino-floor/bullet-train.html','/bullet-train':'/casino-floor/bullet-train.html','/show-me-bullet':'/casino-floor/bullet-train.html','/high-speed-train':'/casino-floor/bullet-train.html','/casino-floor/river-run.html':'/casino-floor/riverboat.html','/casino-floor/river-run':'/casino-floor/riverboat.html','/river-run':'/casino-floor/riverboat.html','/riverrun':'/casino-floor/riverboat.html','/boat':'/casino-floor/riverboat.html','/riverboat':'/casino-floor/riverboat.html','/start-yo-diesel':'/casino-floor/diesel.html','/startyodiesel':'/casino-floor/diesel.html','/truck-it-up-3d':'/casino-floor/diesel.html','/paramotor':'/casino-floor/paramotor.html','/paraglide':'/casino-floor/paramotor.html','/sky-run':'/casino-floor/paramotor.html','/skyrun':'/casino-floor/paramotor.html','/ozark-deep':'/casino-floor/ozark-dive.html','/ozarks':'/casino-floor/ozark-dive.html','/diving':'/casino-floor/ozark-dive.html','/estate':'/casino-floor/estates.html','/fly':'/casino-floor/estates.html','/jet':'/casino-floor/estates.html','/i70':'/casino-floor/i70.html','/i-70':'/casino-floor/i70.html','/i70/':'/casino-floor/i70.html','/casino-floor/i70':'/casino-floor/i70.html',
  '/jefferson-city':'/casino-floor/truth-ave.html?city=jc','/jefferson-city/':'/casino-floor/truth-ave.html?city=jc','/jeff-city':'/casino-floor/truth-ave.html?city=jc','/jc':'/casino-floor/truth-ave.html?city=jc',
};
export function siteRedirect(path: string, search = ''): string | null {
  if (!Object.hasOwn(SITE_REDIRECTS, path)) return null;
  const to = SITE_REDIRECTS[path];
  return to + (search && to.includes('?') ? '&' + search.replace(/^\?/, '') : search);
}
export function siteAssetPath(path: string): string {
  const pages: Record<string,string> = {
    '/':'/index.html','/cabinet':'/cabinet.html','/room':'/room.html','/rtp':'/rtp.html','/trust':'/rtp.html',
    '/mandingo-wave-radio':'/sexchun8-radio.html','/mandingo-wave-radio/':'/sexchun8-radio.html',
    '/sexchun8-radio':'/sexchun8-radio.html','/sexchun8-radio/':'/sexchun8-radio.html',
    '/admin':'/admin.html','/display':'/display.html','/pair':'/pair.html',
    '/casino-floor/':'/casino-floor/index.html'
  };
  if(path==='/privacy'||path==='/privacy/')return '/privacy/index.html';
  if(/^\/privacy\/[a-z0-9-]+$/.test(path))return path+'.html'; // one policy per game (deploy/policies.mjs)
  return Object.hasOwn(pages,path) ? pages[path] : path;
}
const FLOOR = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://unpkg.com; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: https:; frame-src https://www.youtube-nocookie.com https://kansascity.granicus.com; connect-src 'self' https: blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
// Operating Room: the floor policy plus a haptic bridge on the student's own computer (institute/surgical-sim/haptic_bridge.py).
const OR_PAGE = FLOOR.replace("connect-src 'self' https: blob:", "connect-src 'self' https: blob: ws://localhost:8765 ws://127.0.0.1:8765");
const CABINET = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src http: https:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
const SF_WORKER = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; base-uri 'none'";
// Blueback Estates: the floor policy plus USGS National Map aerial imagery (public domain) under the jet.
const ESTATES = FLOOR.replace("img-src 'self' data: blob:", "img-src 'self' data: blob: https://basemap.nationalmap.gov https://s3.amazonaws.com");
// Kansas City 3D may also talk to npc_vision.py on the player's own computer (Howard approved 2026-12-22). Nothing else.
// Permit only the existing map startup watchdog and the marina desk's embedded CSS.
const KC3D = ESTATES
  .replace("script-src 'self' 'wasm-unsafe-eval'", "script-src 'self' 'wasm-unsafe-eval' 'sha256-qffHnDlHw2GHizDr0Tpm5VQHpkkYD9Wmx6Ytv0Zaqfk='")
  .replace("style-src 'self'", "style-src 'self' 'sha256-6NUMnVytM29hwON6F4ijaSpYltNC8eOm/kE7b/iSsoU='")
  .replace("frame-src https://www.youtube-nocookie.com", "frame-src 'self' https://www.youtube-nocookie.com") // Big Blue dock: the map frames its own /big-blue/ page (Howard, 2026-12-31)
  .replace('https://basemap.nationalmap.gov https://s3.amazonaws.com','https://basemap.nationalmap.gov https://s3.amazonaws.com https://mapservices.weather.noaa.gov').replace("connect-src 'self' https: blob:", "connect-src 'self' https: blob: ws://localhost:8765 ws://127.0.0.1:8765")+"; worker-src 'self' blob:"; // blob: the photo city's mesh decoder starts its worker that way
// Black Salt can use the player's camera, so the page and its camera worker may talk to this site and nowhere else.
const SEEN = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
// The card tables: the usual policy plus Sexchun 8 Radio (YouTube's player, his recorded voice).
const ROOM = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; worker-src 'self'";
// THE DON: exact-page policies. The cave's embedded vehicle operation must be same-origin;
// the entertainment tent accepts only the privacy-enhanced YouTube embed origin.
const DON = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'";
// Wicked Cricket: the floor policy, plus SoundCloud's player for his theme song. The frame loads only when somebody presses the button.
const WICKED = FLOOR.replace(/frame-src ([^;]*)/, 'frame-src $1 https://w.soundcloud.com');
export function siteFrameOptions(path:string): string | undefined {
  return path==='/the-don/mobility.html'?'SAMEORIGIN':undefined;
}
export function sitePagePolicy(path: string): string | undefined {
  // Local anatomy decoding, audio packs and in-browser simulation workers.
  if (/^\/blueback-university\/(?:anatomy|cranial|ekg|health|howard|operating-room|surgery(?:-focus|-3d)?)\.html$/.test(path))
    return "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
  if(path==='/hooligan-kc/index.html'||path==='/hooligan-kc-3d/index.html')return "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/what-the-mind-cannot/index.html'||path==='/what-the-mind-cannot-3d/index.html')return "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/misfits/number-one-fan/index.html')return "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: https:; connect-src 'self' https: blob:; frame-src https://www.youtube-nocookie.com https://www.youtube.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; worker-src 'self' blob:";
  if(path==='/africa/index.html')return "default-src 'self'; script-src 'self' https://esm.sh 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https://esm.sh https://api.gbif.org https://raw.githubusercontent.com https://www.gstatic.com https:; font-src 'self' data: https:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/big-blue/index.html')return "default-src 'self'; script-src 'self'; style-src 'self' https://api.fontshare.com; font-src 'self' data: https://api.fontshare.com https://cdn.fontshare.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https:; object-src 'none'; frame-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
  if(path==='/night-shift-on-the-river/index.html'||path==='/night-shift-on-the-river/classic.html')return "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/the-holler/index.html')return DON;
  if(path==='/hells-half-acre/index.html')return DON;
  if(path==='/university-directory.html')return "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://kansascity.granicus.com; media-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
  if(path==='/no-one-can-hear-you-scream/index.html'||path==='/no-one-can-hear-you-scream/city.html')return "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/genine/index.html')return "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/big-blue/index.html')return "default-src 'self'; script-src 'self'; style-src 'self' https://api.fontshare.com; font-src 'self' data: https://api.fontshare.com https://cdn.fontshare.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https:; object-src 'none'; frame-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"; // Big Blue (Howard, 2026-12-31): fontshare type, live USGS/NWS fetches, frame-ancestors 'self' so the KC-3D dock may frame it
  if(path==='/the-don/index.html')return DON.replace("frame-src 'none'","frame-src 'self'");
  if(path==='/the-don/mobility.html')return DON.replace("frame-ancestors 'none'","frame-ancestors 'self'");
  if(path==='/the-don/garden.html')return DON.replace("frame-src 'none'","frame-src https://www.youtube-nocookie.com");
  if(path==='/the-don/skyshield.html'||path==='/the-don/director-cam.html')return DON;
  if(path==='/sexchun8-radio.html')return "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; media-src 'self' blob:";
  if(path==='/room.html')return ROOM;
  if(path==='/casino-floor/the-gay-area.html')return FLOOR;
  if(path==='/casino-floor/level-zero.html')return FLOOR;
  if(path==='/casino-floor/mystery-reels.html')return "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  if(path==='/casino-floor/black-salt.html')return SEEN;
  if(path==='/casino-floor/bb-sight-worker.js')return SF_WORKER;
  if(path==='/casino-floor/kc-3d.html')return KC3D.replace("frame-src 'self' https://www.youtube-nocookie.com","frame-src 'self' https://www.youtube-nocookie.com https://visiphone.bluebackgaming.com");
  if(path==='/casino-floor/npc-reactions.html')return FLOOR;
  if(path==='/casino-floor/estates.html'||path==='/casino-floor/paramotor.html')return ESTATES;
  if(path==='/casino-floor/operating-room.html')return OR_PAGE;
  if(path==='/casino-floor/crossroads.html'||path==='/casino-floor/slaughterhaus-8.html'||path==='/casino-floor/alone.html'||path==='/casino-floor/magic-girl-black.html'||path==='/casino-floor/doobeflunkin.html'||path==='/casino-floor/institute.html'||path==='/casino-floor/registrar.html'||path==='/casino-floor/practice.html'||path==='/casino-floor/osats.html'||path==='/casino-floor/certificate.html'||path==='/casino-floor/anatomy.html'||path==='/casino-floor/ekg.html'||path==='/casino-floor/the-things-we-keep.html'||path==='/casino-floor/manual.html'||path==='/casino-floor/causeway.html'||path==='/casino-floor/howard-mall.html'||path==='/casino-floor/drag.html'||path==='/casino-floor/book-tour.html'||path==='/casino-floor/fleet.html'||path==='/casino-floor/ales-circle.html'||path==='/casino-floor/badly-broken.html'||path==='/casino-floor/queen.html'||path==='/casino-floor/heavell.html'||path==='/casino-floor/stl-nights.html')return FLOOR;
  if(path==='/casino-floor/homes.html')return DON;
  if(path==='/casino-floor/wicked.html')return WICKED;
  if(path==='/casino-floor/ozark-dive.html')return FLOOR;
  if(path==='/casino-floor/sunken-town.html')return FLOOR;
  if(path==='/casino-floor/diesel.html')return FLOOR;
  if(path==='/casino-floor/dump-sim.html')return FLOOR;
  if(path==='/casino-floor/riverboat.html')return FLOOR;
  if(path==='/casino-floor/bullet-train.html')return ESTATES;
  if(path==='/casino-floor/heist.html')return FLOOR;
  if(path==='/casino-floor/paseo.html')return FLOOR;
  if(path==='/casino-floor/keeper.html')return FLOOR;
  if(path==='/casino-floor/she-devil.html')return FLOOR;
  if(path==='/casino-floor/prospect.html')return FLOOR;
  if(path==='/casino-floor/index.html')return FLOOR;
  // Kansas City: Truth Ave Relay — same floor policy (OpenStreetMap + Open-Meteo over https, same-origin WebSocket).
  if(path==='/casino-floor/court-evidence.html'||path==='/casino-floor/truth-ave.html'||path==='/casino-floor/truth-ave-store.html'||path==='/casino-floor/truth-ave-store-ldn.html'||path==='/casino-floor/killa-city.html'||path==='/casino-floor/truthave.html'||path==='/casino-floor/truth-ave-privacy.html'||path==='/casino-floor/truth-ave-terms.html'||path==='/casino-floor/gate70.html'||path==='/casino-floor/cave-kit.html'||path==='/casino-floor/prison-sim.html'||path==='/casino-floor/cave-world.html'||path==='/casino-floor/prison-werewolf.html'||path==='/casino-floor/crossing.html'||path==='/casino-floor/underground.html'||path==='/casino-floor/courtroom.html'||path==='/casino-floor/court-3d.html'||path==='/casino-floor/chamber-sims.html'||path==='/casino-floor/dungeon-chamber.html'||path==='/casino-floor/i70.html')return FLOOR;
  // Stockfish runs as a dedicated worker; workers take their own CSP and need WebAssembly compilation.
  if(path==='/casino-floor/stockfish-19-lite-single.js')return SF_WORKER;
  // Basis/KTX2 texture transcoder worker (static file, same WASM-only worker policy).
  if(path==='/casino-floor/axiom-ktx2-worker.js')return SF_WORKER;
  if(path==='/slots.html')return CABINET.replace('connect-src http: https:',"connect-src 'none'");
  if(path==='/orbital.html')return CABINET.replace('connect-src http: https:','connect-src \'none\'');
  return undefined; // retain standard Worker/API policy on all other routes
}

/** A deploy once lost every file's type, and phones offered the front page as a download (Dec 23, 2026). Never send a page without one. */
const TYPES: Record<string,string> = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json; charset=utf-8',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',mp4:'video/mp4',wasm:'application/wasm',glb:'model/gltf-binary',pdf:'application/pdf',txt:'text/plain; charset=utf-8'};
export function assetType(path: string, given: string | null): string | null {
  if (given && !/^(application\/octet-stream|application\/null|binary\/octet-stream)/i.test(given)) return null;
  return TYPES[/\.([a-z0-9]+)$/i.exec(path)?.[1].toLowerCase() || ''] || null;
}
// Media-only cache; HTML, scripts and configuration revalidate on release.
export function assetCacheControl(path:string,status:number):string {
 return (status===200||status===206)&&/\.(?:webp|jpg|png|mp4)$/i.test(path)
   ?'public, max-age=3600':'no-cache';
}
