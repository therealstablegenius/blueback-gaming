/**
 * The world map screen near the Central Library: Mercator turning into Equal Earth, which the U.N. General Assembly
 * backed 164 to 1 on Sept 4, 2026. Original silent animation from Natural Earth data (public domain); no broadcast footage.
 * The link its button opens is set in the admin console (src/city-screen.ts).
 */
import { CityHallBillboard } from './city-hall-billboard.js';

export const WORLD_MAP = Object.freeze({ lat: 39.102682, lon: -94.583889, name: 'World map screen' }); // 14 W 10th St, from the map's own address record
export const WIDE = Object.freeze({ at: WORLD_MAP, group: 'KC_WORLD_MAP_VIDEO', label: 'world map', width: 8, height: 4.5, up: 2.6, clear: 4.3, view: { deep: 16, half: 6.5 },
  source: new URL('./world-map-video.mp4', import.meta.url).href, poster: new URL('./world-map-video.webp', import.meta.url).href });

export class WorldMapBillboard extends CityHallBillboard {
  constructor(scene, { navButton, linkButton, signs = null, ...options }) {
    super(scene, options, WIDE);
    this.signs = signs; this.navButton = navButton; this.linkButton = linkButton; this.link = null;
    navButton.hidden = !this.enabled;
    if (this.enabled) this.ready = this.load();
  }
  /** A failed read keeps the picture up and leaves the button off. */
  async load() {
    try {
      const r = await fetch('/api/city-screen', { cache: 'no-store' }); if (!r.ok) return;
      const s = await r.json();
      if (s.on === false) { this.suspend(); this.enabled = false; this.group.visible = false; this.navButton.hidden = true; return; }
      const u = s.url ? new URL(s.url) : null;
      if (u?.protocol === 'https:') { this.link = u.href; this.linkButton.href = u.href; this.linkButton.textContent = s.label + ' ↗'; }
    } catch { /* offline */ }
    this.controls();
  }
  update(dt, x, z) {
    super.update(dt, x, z);
    // Free-standing campaign signs keep off this corner, as they do at Team Honk's. Wall screens stay.
    if (this.enabled && this.spot) for (const p of this.signs?.pool || []) if (p.kind !== 'screen' && p.g.visible && Math.hypot(p.g.position.x - this.spot.x, p.g.position.z - this.spot.z) < 26) p.g.visible = false;
  }
  controls() { super.controls(); if (this.linkButton) {
    const off = !this.active || !this.link, shown = this.linkButton.hidden && !off; this.linkButton.hidden = off;
    if (shown) this.linkButton.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // the strip scrolls sideways on a phone
  } }
}
