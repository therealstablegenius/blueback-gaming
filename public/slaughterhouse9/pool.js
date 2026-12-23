// Adapted from the supplied SentientEntityPool3000.js. This simulation
// reuses its typed arrays. No character art or voices are stored here.
// Stride = 8 floats per entity: [courage, aggression, trust, fear, energy, infection, memX, memZ]

export const ENTITY_COUNT = 3000;
export const SENTIENCE_STRIDE = 8;

export class SentientEntityPool3000 {
  constructor(count = ENTITY_COUNT) {
    this.count = count;
    this.state = new Float32Array(count * SENTIENCE_STRIDE);
    this.isZombie = new Uint8Array(count);
    this.goalId = new Uint8Array(count);
    this.lodTier = new Uint8Array(count); // 0=LOD0_HERO, 1=LOD1_MID, 2=LOD2_IMPOSTOR
  }

  hydrate(entities) {
    if (entities.length !== this.count) throw new RangeError('Incomplete SH9 roster');
    const n = this.count;
    for (let i = 0; i < n; i++) {
      const e = entities[i];
      const o = i * SENTIENCE_STRIDE;
      const s = e.sentience;
      this.state[o + 0] = s.courage;
      this.state[o + 1] = s.aggression;
      this.state[o + 2] = s.trust;
      this.state[o + 3] = 0.0; // live fear
      this.state[o + 4] = 1.0; // live stamina/energy
      this.state[o + 5] = s.infection_stage;
      this.state[o + 6] = 0.0; // remembered noise X
      this.state[o + 7] = 0.0; // remembered noise Z
      this.isZombie[i] = e.category === 'zombie' ? 1 : 0;
      const lp = e.visuals.lod_profile;
      this.lodTier[i] = lp === 'LOD0_HERO_4K' ? 0 : (lp === 'LOD1_MID_2K' ? 1 : 2);
    }
  }

  // Fast deterministic utility-AI + fear/fire response tick
  step(dt, fireIntensity01 = 0.0, noiseLevel01 = 0.25) {
    if (!Number.isFinite(dt) || dt < 0) return;
    fireIntensity01 = Number.isFinite(+fireIntensity01) ? Math.max(0, Math.min(1, +fireIntensity01)) : 0;
    noiseLevel01 = Number.isFinite(+noiseLevel01) ? Math.max(0, Math.min(1, +noiseLevel01)) : 0.25;
    for (let i = 0; i < this.count; i++) {
      const o = i * SENTIENCE_STRIDE;
      const courage = this.state[o + 0];
      const aggr = this.state[o + 1];
      let fear = this.state[o + 3];
      let energy = this.state[o + 4];

      if (this.isZombie[i]) {
        // Zombies are drawn by noise and repelled slightly by intense fire
        fear = Math.max(0, Math.min(1, fear + (fireIntensity01 * 0.45 - noiseLevel01 * 0.2) * dt));
      } else {
        // Sentient NPCs weigh courage vs. noise/threat
        const threat = Math.max(0, noiseLevel01 - courage * 0.6);
        fear = Math.max(0, Math.min(1, fear + (threat - 0.15) * dt));
      }

      energy = Math.max(0.1, Math.min(1.0, energy + (fear > 0.6 ? -0.05 : 0.02) * dt));
      this.state[o + 3] = fear;
      this.state[o + 4] = energy;
      this.goalId[i] = fear > 0.7 ? 1 /* FLEE */ : (aggr > 0.6 ? 2 /* HUNT/ENGAGE */ : 0 /* HOLD/SCAVENGE */);
    }
  }
}
