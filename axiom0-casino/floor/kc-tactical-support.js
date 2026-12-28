/**
 * KC-3D LAW ENFORCEMENT ENGINE — TACTICAL SUPPORT MATRIX.
 * Howard's kit (2026-12-28: src/systems/tacticalSupportMatrix.js), verbatim.
 * Attached to each citation payload (by kc-police.js when the citation lands) so
 * the COURT and RECORD tabs can show callsign / tier / support state. The house
 * constraints are hard-coded here: kineticActionsEnabled false,
 * yieldTerminationGuarantee true, creditSettlementOnly true.
 */
export function buildSupportAttributes(jurisdictionId, fleeSeconds = 0, profile) {
  const tier =
    fleeSeconds === 0 ? 'STANDBY' :
    fleeSeconds < 8 ? 'ILLUMINATE_HOLD' :
    fleeSeconds < 16 ? 'CORRIDOR_BOX_ADVISORY' : 'MAX_MULTIPLIER_HOLD';

  return {
    jurisdictionId,
    callsign: profile.callsign,
    netChannel: profile.netChannel,
    telemetryLock: profile.telemetryLock,
    tier,
    kineticActionsEnabled: false,
    yieldTerminationGuarantee: true,
    creditSettlementOnly: true,
    supportUnits: [
      { role: 'PRIMARY_INTERCEPT', status: 'ACTIVE', count: 1 },
      { role: 'TRAIL_RELAY', status: fleeSeconds > 8 ? 'TRACKING' : 'STANDBY', count: fleeSeconds > 8 ? 1 : 0 },
      { role: 'DISPATCH_LOG', status: 'RECORDING', count: 1 }
    ]
  };
}
