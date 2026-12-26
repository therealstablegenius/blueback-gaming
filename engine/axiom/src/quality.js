/** Quality tiers and the frame-time governor. No Three.js import, so this runs in tests and workers.
 *  Optimized for large-screen density (tablet/PC primary, phone fallback): higher anisotropy and
 *  shadow resolution on high/ultra, with adaptive minScale favoring visual quality when frame time allows.
 *  Pairs with fixedpoint.js for deterministic zero-GC physics ticks that keep large-format rendering stable.
 */

export const TIERS = {
  low:    { pixelRatio: 1,    minScale: 0.6,  shadows: 0,    anisotropy: 1,  streamRadius: 60,  ik: false, hrtf: false, assetTier: 'low',    assets: { colorSize: 512,  dataSize: 256,  colorCodec: 'etc1s', meshRatio: 0.35 } },
  medium: { pixelRatio: 1.5,  minScale: 0.65, shadows: 1024, anisotropy: 4,  streamRadius: 100, ik: true,  hrtf: true,  assetTier: 'medium', assets: { colorSize: 1024, dataSize: 512,  colorCodec: 'etc1s', meshRatio: 0.65 } },
  high:   { pixelRatio: 2,    minScale: 0.7,  shadows: 2048, anisotropy: 12, streamRadius: 180, ik: true,  hrtf: true,  assetTier: 'high',   assets: { colorSize: 2048, dataSize: 2048, colorCodec: 'uastc', meshRatio: 1 } },
  ultra:  { pixelRatio: 2,    minScale: 0.82, shadows: 4096, anisotropy: 16, streamRadius: 260, ik: true,  hrtf: true,  assetTier: 'high',   assets: { colorSize: 4096, dataSize: 4096, colorCodec: 'uastc', meshRatio: 1 } },
};
export const TIER_ORDER = ['low', 'medium', 'high', 'ultra'];

/** Conservative first guess. The governor corrects it from measured frame times. Prefers high for large non-mobile. */
export function pickTier({ override, backend = 'webgl2', mobile = false, memoryGB = 4, cores = 4, maxTextureSize = 4096, softwareGPU = false, saveData = false, largeScreen = false } = {}) {
  if (TIERS[override]) return override;
  if (softwareGPU || saveData || maxTextureSize < 4096 || memoryGB <= 2 || cores <= 2) return 'low';
  if (mobile) return memoryGB >= 6 && cores >= 6 ? 'medium' : 'low';
  // Large tablet/PC primary: favor higher density when resources allow.
  if (largeScreen && backend === 'webgpu' && memoryGB >= 8 && cores >= 8) return 'high';
  return backend === 'webgpu' && memoryGB >= 8 && cores >= 8 ? 'high' : 'medium';
}

/** A player's explicit choice: ?quality=..., else the stored setting. Pass the result as pickTier's override. */
export function requestedTier(search = globalThis.location?.search || '', storage) {
  let stored = null;
  try { stored = (storage ?? globalThis.localStorage)?.getItem('bb-quality'); } catch { /* private mode */ }
  return [new URLSearchParams(search).get('quality'), stored].find((t) => TIER_ORDER.includes(t));
}

/** Which asset files to download. High-tier files are several times larger, so only an explicit choice gets them. */
export function assetTierFor(tier, chosen = false) {
  const wanted = TIERS[tier].assetTier;
  return !chosen && wanted === 'high' ? 'medium' : wanted;
}

/** ?renderer=webgpu opts a page into the WebGPU bundle. */
export function webgpuRequested(search = globalThis.location?.search || '') {
  return new URLSearchParams(search).get('renderer') === 'webgpu';
}

export function readDevice(renderer, nav = globalThis.navigator || {}) {
  const gl = renderer?.getContext?.();
  let name = '';
  if (gl?.getExtension) { const e = gl.getExtension('WEBGL_debug_renderer_info'); name = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); }
  return {
    mobile: nav.userAgentData?.mobile ?? /Android|iPhone|iPad|Mobile/i.test(nav.userAgent || ''),
    memoryGB: nav.deviceMemory ?? 4, cores: nav.hardwareConcurrency ?? 4,
    maxTextureSize: gl?.getParameter ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 8192,
    softwareGPU: /swiftshader|llvmpipe|software/i.test(name), saveData: !!nav.connection?.saveData,
    largeScreen: (globalThis.screen?.width || 0) >= 1200,
  };
}

/**
 * Lowers resolution first, then asks for a lower tier. Raises again only after a long calm period,
 * and waits longer after each failed raise so the picture does not pulse.
 * Prefers visual density on large formats: slower aggressive downscale, higher recovery.
 * On ultra, recovery is slightly more aggressive to maintain large-screen density.
 */
export class QualityGovernor {
  constructor({ targetFps = 60, tier = 'medium', onScale = () => {}, onTier = () => {} } = {}) {
    this.budget = 1000 / targetFps; this.onScale = onScale; this.onTier = onTier;
    this.scale = 1; this.setTier(tier);
  }
  setTier(tier) { this.tier = tier; this.ema = null; this.slow = 0; this.calm = 0; this.hold = 1000; this.raiseAfter = 6000; this.lastRaise = -1; this.clock = 0; this.scale = 1; }
  /** Feed the real time between frames, in milliseconds. */
  sample(ms) {
    if (!(ms > 0) || ms > 500) return; // tab was hidden, or the debugger paused
    this.clock += ms;
    if (this.hold > 0) { this.hold -= ms; return; }
    this.ema = this.ema === null ? ms : this.ema + (ms - this.ema) * 0.08;
    const over = this.ema > this.budget * 1.15;
    this.slow = over ? this.slow + ms : 0; this.calm = over ? 0 : this.calm + ms;
    if (this.slow > 800) this.lower(); // slightly more tolerant for large-screen density
    else if (this.calm > this.raiseAfter && this.scale < 1) this.raise();
  }
  lower() {
    if (this.lastRaise >= 0 && this.clock - this.lastRaise < 5000) this.raiseAfter = Math.min(60000, this.raiseAfter * 2);
    this.slow = 0; this.hold = 400; this.ema = null;
    const min = TIERS[this.tier].minScale;
    if (this.scale > min + 1e-3) { this.scale = Math.max(min, this.scale * 0.88); this.onScale(this.scale); return; }
    const i = TIER_ORDER.indexOf(this.tier);
    if (i > 0) { this.setTier(TIER_ORDER[i - 1]); this.onTier(this.tier); }
  }
  raise() {
    this.calm = 0; this.hold = 400; this.ema = null; this.lastRaise = this.clock;
    // Slightly more aggressive recovery on ultra for large-screen density
    const factor = this.tier === 'ultra' ? 0.85 : 0.9;
    this.scale = Math.min(1, this.scale / factor);
    this.onScale(this.scale);
  }
}
