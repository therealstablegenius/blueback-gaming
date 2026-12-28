/**
 * KC-3D LAW ENFORCEMENT ENGINE — GTA OFFICER RIG.
 * Howard's kit (2026-12-28, drop 6: src/systems/gtaOfficerRig.js), woven into the
 * floor verbatim except the module filename. Officer movement states + attributes
 * for the AI officers; doctrine hard locks ride inside the attributes (no kinetic
 * actions, no weapons, no ramming, yield ends pursuit, play credits only). In the
 * base system kc-police.js steps this machine for the engaging unit; ON THE BEAT
 * (Officer Mode) reuses the same state names for the player's stop-sequence HUD.
 */
export const OFFICER_STATES = {
  PATROL_CRUISE: 'PATROL_CRUISE',
  LIGHTBAR_LOCK: 'LIGHTBAR_LOCK',
  SHOULDER_INTERCEPT: 'SHOULDER_INTERCEPT',
  DOOR_EXIT: 'DOOR_EXIT',
  WINDOW_APPROACH: 'WINDOW_APPROACH',
  CITATION_WRITEUP: 'CITATION_WRITEUP',
  STAND_DOWN: 'STAND_DOWN'
};

export function createOfficerRigAttributes(jurisdictionId, officer) {
  const isCorridor = jurisdictionId === 'corridor_hp';
  return {
    officerId: officer?.id || 'unit_00',
    jurisdictionId,
    walkSpeedMps: isCorridor ? 1.55 : 1.38,
    jogSpeedMps: isCorridor ? 3.8 : 3.4,
    approachOffsetMeters: { lateral: -1.35, longitudinal: 0.9 },
    perimeterRadiusMeters: 6.5,
    laneYieldAwareness: 0.92,
    headTurnRateRadSec: 2.8,
    stanceBlend: {
      idle: 'PATROL_HANDS_HIP',
      approach: 'CLIPBOARD_RADIO_READY',
      deescalate: 'OPEN_PALM_YIELD'
    },
    doctrine: {
      kineticActionsEnabled: false,
      weaponsDrawn: false,
      rammingAllowed: false,
      yieldEndsPursuit: true,
      settlementMode: 'PLAY_CREDITS_ONLY'
    }
  };
}

export function stepOfficerMovement(rigState, frame) {
  const { dt, playerSpeedMph, distanceToPlayerMeters, pursuitActive, citationIssued } = frame;

  if (citationIssued) {
    rigState.state = OFFICER_STATES.STAND_DOWN;
    rigState.targetSpeedMps = 0;
    rigState.animClip = 'WALK_BACK_TO_CRUISER';
    return rigState;
  }

  if (!pursuitActive) {
    rigState.state = OFFICER_STATES.PATROL_CRUISE;
    rigState.targetSpeedMps = 0;
    rigState.animClip = 'CRUISER_LANE_HOLD';
    return rigState;
  }

  if (playerSpeedMph > 12) {
    rigState.state = OFFICER_STATES.LIGHTBAR_LOCK;
    rigState.targetSpeedMps = 0;
    rigState.animClip = 'PURSUIT_FORMATION_HOLD';
    return rigState;
  }

  if (playerSpeedMph >= 3) {
    rigState.state = OFFICER_STATES.SHOULDER_INTERCEPT;
    rigState.targetSpeedMps = rigState.attrs.jogSpeedMps * 0.5;
    rigState.animClip = 'SHOULDER_STABILIZE';
    return rigState;
  }

  rigState.stateTimer = (rigState.stateTimer || 0) + dt;
  if (rigState.stateTimer < 1.1) {
    rigState.state = OFFICER_STATES.DOOR_EXIT;
    rigState.targetSpeedMps = rigState.attrs.walkSpeedMps;
    rigState.animClip = 'EXIT_CRUISER_DOOR';
  } else if (distanceToPlayerMeters > 2.2) {
    rigState.state = OFFICER_STATES.WINDOW_APPROACH;
    rigState.targetSpeedMps = rigState.attrs.walkSpeedMps;
    rigState.animClip = rigState.attrs.stanceBlend.approach;
  } else {
    rigState.state = OFFICER_STATES.CITATION_WRITEUP;
    rigState.targetSpeedMps = 0;
    rigState.animClip = 'TABLET_CITATION_ENTRY';
  }

  return rigState;
}
