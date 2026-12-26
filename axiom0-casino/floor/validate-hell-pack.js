/** Howard's check for the hell pack (extended 2026-12-24): missing parts, numbers out of range, the nine circles, sound buses, states that lead nowhere, contradiction lines and scars. Run by tools/wicked-pack.mjs and the tests. */
export function validateHellPack(pack) {
  const errors = [];
  if (!pack || typeof pack !== "object") {
    return { valid: false, errors: ["Pack must be a non-null JSON object."] };
  }

  for (const key of [
    "packId",
    "namespace",
    "version",
    "simulation",
    "visualAssets",
    "audioAssets",
    "entities"
  ]) {
    if (!(key in pack)) errors.push(`Missing required top-level key: "${key}"`);
  }

  // World metrics bounds check
  const metrics = pack.simulation?.worldMetrics || {};
  for (const [name, def] of Object.entries(metrics)) {
    if (
      typeof def.min !== "number" ||
      typeof def.max !== "number" ||
      typeof def.initial !== "number"
    ) {
      errors.push(`Metric "${name}" must define numeric min, max, and initial.`);
    } else if (def.min > def.max || def.initial < def.min || def.initial > def.max) {
      errors.push(`Metric "${name}" has invalid bounds (${def.min} <= ${def.initial} <= ${def.max}).`);
    }
  }

  // Circles 1..9 validation
  const circles = pack.simulation?.circles;
  if (!Array.isArray(circles) || circles.length !== 9) {
    errors.push("simulation.circles must be an array of exactly 9 circle definitions.");
  } else {
    const seenIds = new Set();
    circles.forEach((circle, idx) => {
      const expectedId = `C${idx + 1}`;
      if (!circle || typeof circle !== "object") {
        errors.push(`Circle at index ${idx} must be an object.`);
        return;
      }
      if (circle.id !== expectedId) {
        errors.push(`Circle at index ${idx} must have id "${expectedId}", got "${circle.id}".`);
      }
      if (seenIds.has(circle.id)) {
        errors.push(`Duplicate circle id "${circle.id}".`);
      }
      seenIds.add(circle.id);
      if (typeof circle.rule !== "string" || circle.rule.trim().length === 0) {
        errors.push(`Circle "${circle.id}" must define a non-empty rule.`);
      }
    });
  }

  // Audio bus cross-reference & beatLock check
  const buses = new Set(pack.audioAssets?.buses || []);
  for (const preset of pack.audioAssets?.synthPresets || []) {
    if (!buses.has(preset.bus)) {
      errors.push(`Synth preset "${preset.id}" references undefined audio bus "${preset.bus}".`);
    }
  }
  const beatLock = pack.audioAssets?.beatLock;
  if (!beatLock || typeof beatLock !== "object") {
    errors.push("audioAssets.beatLock is required for DC brownout sub-bus synthesis.");
  } else {
    if (!buses.has(beatLock.bus)) {
      errors.push(`beatLock references undefined audio bus "${beatLock.bus}".`);
    }
    if (typeof beatLock.thresholdSag !== "number" || beatLock.thresholdSag < 0 || beatLock.thresholdSag > 100) {
      errors.push("beatLock.thresholdSag must be a number between 0 and 100.");
    }
  }

  // Entity FSM, contradictionLines, and persistence scars
  const satan = pack.entities?.satan_sovereign;
  if (!satan?.states || !satan.states[satan.initialState]) {
    errors.push(`Entity "satan_sovereign" missing valid initialState "${satan?.initialState}".`);
  } else {
    const stateKeys = new Set(Object.keys(satan.states));
    for (const [stateName, cfg] of Object.entries(satan.states)) {
      for (const target of cfg.next || []) {
        if (!stateKeys.has(target)) {
          errors.push(`State "${stateName}" points to undefined next state "${target}".`);
        }
      }
      if (!Array.isArray(cfg.lines) || cfg.lines.length === 0) {
        errors.push(`State "${stateName}" must contain at least one dialogue line.`);
      }
    }
    if (!Array.isArray(satan.contradictionLines) || satan.contradictionLines.length === 0) {
      errors.push('Entity "satan_sovereign" must define non-empty contradictionLines.');
    }
  }

  const scars = pack.persistence?.scars;
  if (!Array.isArray(scars)) {
    errors.push("persistence.scars must be an array.");
  } else {
    const validCircleIds = new Set(Array.from({ length: 9 }, (_, i) => `C${i + 1}`));
    scars.forEach((scar, i) => {
      if (!scar || typeof scar !== "object") {
        errors.push(`persistence.scars[${i}] must be an object.`);
        return;
      }
      if (!validCircleIds.has(scar.circleId)) {
        errors.push(`persistence.scars[${i}] has invalid circleId "${scar.circleId}".`);
      }
      if (typeof scar.verdict !== "string" || scar.verdict.trim().length === 0) {
        errors.push(`persistence.scars[${i}] must define a non-empty verdict.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}
