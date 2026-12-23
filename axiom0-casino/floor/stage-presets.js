/**
 * Stage presets: Live & Local channels for the Sankofa Stage. The same sources the
 * TV Lounge already plays (tv.js): KCMO Channel 2 live, Kansas City Granicus meeting
 * clips and Howard's Blueback TV picks. Shared by the server seed (src/stage.ts) and
 * the admin panel's "Restore Live & Local" button.
 */
export const LIVE_LOCAL = Object.freeze([
 {id: 'live-kcmo-2', title: 'Fountain City TV — Channel 2 LIVE', artist: 'City of Kansas City, MO', genre: 'Civic', url: 'https://www.youtube.com/channel/UCYYgwhGr1HSqRi_h5uPF2Kg/live', bpm: 90, energy: 'ambient', category: 'Live & Local'},
 {id: 'kc-granicus-14624', title: 'Finance, Governance & Public Safety Committee', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14624', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'kc-granicus-14617', title: 'Finance, Governance & Public Safety Committee', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14617', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'kc-granicus-14613', title: 'Budget Hearing — Mar 5, 2026', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14613', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'kc-granicus-14611', title: 'Budget Hearing — Feb 25, 2026', artist: 'KCMO City Council', genre: 'Civic', url: 'https://kansascity.granicus.com/player/clip/14611', bpm: 90, energy: 'ambient', category: 'KC Council & Committees'},
 {id: 'bbtv-lineup-2027', title: 'Blueback Gaming 2027 Lineup', artist: 'Howard Rice Media', genre: 'Trailer', url: 'https://www.youtube.com/watch?v=RHiXmzqfeEk', bpm: 100, energy: 'groove', category: 'Blueback TV Picks'},
 {id: 'bbtv-kc-bomber', title: 'Kansas City Bomber', artist: "Howard's pick", genre: 'Film', url: 'https://www.youtube.com/watch?v=D3kGIiRRE-s', bpm: 100, energy: 'groove', category: 'Blueback TV Picks'},
 {id: 'bbtv-kc-confidential', title: 'Kansas City Confidential (1952)', artist: "Howard's pick", genre: 'Film', url: 'https://www.youtube.com/watch?v=61nbSaU7ufc', bpm: 90, energy: 'jazz', category: 'Blueback TV Picks'},
]);
