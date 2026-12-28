/**
 * KC-3D LAW ENFORCEMENT ENGINE — THE POLICE ROSTER.  ★ HOWARD EDITS THIS FILE ★
 *
 * Single officer / department / vehicle / voice-line edit file for the living city
 * (Howard's kit, 2026-12-28: src/data/policeRoster.js, woven into the floor as-is).
 * The pull-over panel, the citation, and the patrol units all read from here, so
 * updating the police characters is a DATA edit in this one file — no code changes
 * anywhere else. Howard: "i will update police characters."
 *
 * Per jurisdiction: department, unitPrefix, vehicleId (the patrol unit's label), and
 * officers[] with id, name, badge, rank, and voiceLines { pullOver, warning, ticket,
 * fleeEnd } — the lines the officer speaks at each beat of a stop.
 */
/**
 * CHIEF OF POLICE — ALL JURISDICTIONS (Howard, 2026-12-28).
 * Howard Rice is Chief of Police in every jurisdiction on the map.
 * All calls, complaints, and reviews route to the Chief: dispatch call
 * reviews, citizen complaints about a stop, and citation reviews land on
 * the Chief's desk — no other desk. Voice lines are Howard's to write.
 */
export const CHIEF_OF_POLICE = {
  name: 'Howard Rice',
  title: 'Chief of Police',
  scope: 'ALL_JURISDICTIONS',
  routesToChief: ['dispatch_calls', 'citizen_complaints', 'citation_reviews', 'shift_reviews']
};

export const POLICE_ROSTER = {
  kansas_city: {
    department: 'Kansas City PD',
    unitPrefix: 'KCPD',
    vehicleId: 'patrol_sedan_kcpd',
    officers: [
      { id: 'kcpd_01', name: 'Sgt. Raymond Cole', badge: '4182', rank: 'Sergeant',
        voiceLines: {
          pullOver: 'KCPD 4182. Pull to the right and ease off the throttle.',
          warning: 'First stop in KC—take the warning and hold the posted limit.',
          ticket: 'Clocked over the limit. Citation is logged to your record.',
          fleeEnd: 'Smart move shutting it down. Stopping ends the pursuit.' } },
      { id: 'kcpd_02', name: 'Ofc. Denise Morales', badge: '5039', rank: 'Officer',
        voiceLines: {
          pullOver: 'KCPD traffic unit. Step onto the shoulder for me.',
          warning: 'Clean slate so far. Keep it steady through the corridor.',
          ticket: 'Repeat stops scale the fine and points. Here is your ticket.',
          fleeEnd: 'Good call pulling over. We handle the rest on paper.' } }
    ]
  },
  st_louis: {
    department: 'St. Louis Metropolitan PD', unitPrefix: 'SLMPD', vehicleId: 'patrol_suv_slmpd',
    officers: [
      { id: 'stl_01', name: 'Ofc. Darnell Brooks', badge: '2910', rank: 'Officer',
        voiceLines: {
          pullOver: 'SLMPD. Signal and come to a full stop on the right.',
          warning: 'Warning only on this first pass. Watch your speed.',
          ticket: 'Citation issued under city traffic limits.',
          fleeEnd: 'Chase is over. Paperwork starts now.' } }
    ]
  },
  chicago: {
    department: 'Chicago PD', unitPrefix: 'CPD', vehicleId: 'patrol_sedan_cpd',
    officers: [
      { id: 'chi_01', name: 'Ofc. Tommy Kowalski', badge: '7741', rank: 'Officer',
        voiceLines: {
          pullOver: 'CPD. Curb it now and keep your hands visible.',
          warning: 'First offense in Chicago gets a warning. Do not test it twice.',
          ticket: 'Logged for speeding. Check your docket for court or payment.',
          fleeEnd: 'Running only stacked the multiplier. Glad you stopped.' } }
    ]
  },
  oklahoma_city: {
    department: 'Oklahoma City PD', unitPrefix: 'OCPD', vehicleId: 'patrol_suv_ocpd',
    officers: [
      { id: 'okc_01', name: 'Ofc. Caleb Vance', badge: '3314', rank: 'Officer',
        voiceLines: {
          pullOver: 'OKC PD. Bring it to a stop on the shoulder.',
          warning: 'Warning logged. Hold the limit through town.',
          ticket: 'Speeding citation issued. Points apply on your record.',
          fleeEnd: 'Appreciate you stopping. No tricks—just the citation.' } }
    ]
  },
  tulsa: {
    department: 'Tulsa PD', unitPrefix: 'TPD', vehicleId: 'patrol_sedan_tpd',
    officers: [
      { id: 'tul_01', name: 'Ofc. Maya Jenkins', badge: '6128', rank: 'Officer',
        voiceLines: {
          pullOver: 'Tulsa PD. Pull over and hold position.',
          warning: 'First stop here—warning only.',
          ticket: 'Citation recorded. You can pay or contest in court.',
          fleeEnd: 'Stopping ends the chase right here.' } }
    ]
  },
  corridor_hp: {
    department: 'Highway Patrol', unitPrefix: 'HP', vehicleId: 'patrol_interceptor_hp',
    officers: [
      { id: 'hp_01', name: 'Trooper Marcus Hale', badge: '804', rank: 'State Trooper',
        voiceLines: {
          pullOver: 'Highway Patrol. Ease onto the shoulder and stay in the cab.',
          warning: 'Corridor warning only. Keep it inside the posted cap.',
          ticket: 'Radar lock confirmed. Citation added to your docket.',
          fleeEnd: 'Good decision shutting it down before the next exit.' } }
    ]
  }
};

/**
 * TACTICAL SUPPORT PROFILES (Howard's kit, 2026-12-28) — per-jurisdiction callsign,
 * net channel, telemetry lock, and the audio profile the Tactical Audio Engine
 * (kc-tactical-audio.js) plays by. House constraints hold in every jurisdiction:
 * airSupport is NONE, and the support matrix (kc-tactical-support.js) hard-locks
 * kineticActionsEnabled false, yieldTerminationGuarantee true, creditSettlementOnly
 * true. Same single edit surface as the roster above.
 */
export const TACTICAL_SUPPORT_PROFILES = {
  kansas_city: {
    callsign: 'REDLINE-KC',
    netChannel: 'TAC-01 / UHF-ENC',
    airSupport: { available: false, mode: 'NONE' },
    telemetryLock: 'RADAR-X',
    audioProfile: { sirenPattern: 'WAIL_YELP_ALT', chirpHz: 1180, radioNoiseFloorDb: -34, squelchTailMs: 140, hudToneHz: 660 }
  },
  st_louis: {
    callsign: 'IRON-STL',
    netChannel: 'TAC-02 / VHF-DIG',
    airSupport: { available: false, mode: 'NONE' },
    telemetryLock: 'LIDAR-S',
    audioProfile: { sirenPattern: 'HI_LO_PULSE', chirpHz: 1040, radioNoiseFloorDb: -36, squelchTailMs: 120, hudToneHz: 620 }
  },
  chicago: {
    callsign: 'VECTOR-CHI',
    netChannel: 'TAC-03 / AES-LOCAL',
    airSupport: { available: false, mode: 'NONE' },
    telemetryLock: 'LOOP-CAM-GUARD',
    audioProfile: { sirenPattern: 'PHASER_SWEEP', chirpHz: 1320, radioNoiseFloorDb: -32, squelchTailMs: 160, hudToneHz: 740 }
  },
  oklahoma_city: {
    callsign: 'SENTINEL-OKC',
    netChannel: 'TAC-04 / UHF-DIG',
    airSupport: { available: false, mode: 'NONE' },
    telemetryLock: 'RADAR-K',
    audioProfile: { sirenPattern: 'WAIL_STEADY', chirpHz: 980, radioNoiseFloorDb: -38, squelchTailMs: 110, hudToneHz: 590 }
  },
  tulsa: {
    callsign: 'RECON-TUL',
    netChannel: 'TAC-05 / UHF-DIG',
    airSupport: { available: false, mode: 'NONE' },
    telemetryLock: 'RADAR-KA',
    audioProfile: { sirenPattern: 'YELP_BURST', chirpHz: 1120, radioNoiseFloorDb: -35, squelchTailMs: 125, hudToneHz: 640 }
  },
  corridor_hp: {
    callsign: 'VANGUARD-HP',
    netChannel: 'CORRIDOR-NET',
    airSupport: { available: false, mode: 'NONE' },
    telemetryLock: 'CORRIDOR-DOPPLER',
    audioProfile: { sirenPattern: 'INTERCEPT_RUMBLE', chirpHz: 890, radioNoiseFloorDb: -30, squelchTailMs: 180, hudToneHz: 520 }
  }
};
