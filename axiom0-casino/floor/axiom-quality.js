// AXIOM Hyper-Engine: quality tiers + dynamic resolution. No dependencies; opt-in.
// 'low' is the existing look: applyQuality() changes nothing there, so it is always a safe fallback.
export const TIERS = Object.freeze(['low', 'medium', 'high', 'ultra']);

const tier = (o) => Object.freeze(o);
export const TIER_SETTINGS = Object.freeze({
  low: tier({ pixelRatioCap: null, anisotropy: 1, textureMaxSize: 1024, shadowMapSize: 0, hdrEnvironment: false, bloom: false, ambientOcclusion: false, screenSpaceReflections: false, volumetricFog: false, dynamicResolution: false, lodBias: 0.5, streamRadius: 96 }),
  medium: tier({ pixelRatioCap: 1.25, anisotropy: 4, textureMaxSize: 2048, shadowMapSize: 1024, hdrEnvironment: true, bloom: false, ambientOcclusion: false, screenSpaceReflections: false, volumetricFog: false, dynamicResolution: true, lodBias: 0.75, streamRadius: 144 }),
  high: tier({ pixelRatioCap: 1.5, anisotropy: 8, textureMaxSize: 2048, shadowMapSize: 2048, hdrEnvironment: true, bloom: true, ambientOcclusion: true, screenSpaceReflections: false, volumetricFog: true, dynamicResolution: true, lodBias: 1, streamRadius: 224 }),
  ultra: tier({ pixelRatioCap: 2, anisotropy: 16, textureMaxSize: 4096, shadowMapSize: 4096, hdrEnvironment: true, bloom: true, ambientOcclusion: true, screenSpaceReflections: true, volumetricFog: true, dynamicResolution: true, lodBias: 1.5, streamRadius: 320 }),
});

/** Pure classification of a device description (see probeDevice). Conservative: unknown -> medium at most. */
export function detectTier(info = {}) {
  const gpu = String(info.gpu || '').toLowerCase();
  if (info.webgl2 === false || info.saveData || /swiftshader|llvmpipe|softpipe|software|basic render/.test(gpu)) return 'low';
  const memory = info.deviceMemory || 4, cores = info.cores || 4, maxTex = info.maxTextureSize || 4096;
  if (memory <= 2 || cores <= 2 || maxTex < 4096) return 'low';
  if (info.mobile) return memory >= 6 && cores >= 6 && /apple|adreno \(tm\) [78]\d\d|mali-g7\d|immortalis|xclipse/.test(gpu) ? 'medium' : 'low';
  const discrete = /rtx|radeon rx|geforce gtx (10[6-8]0|16\d0)|arc\(?tm\)? [ab]\d{3}|apple m\d (pro|max|ultra)/.test(gpu);
  if (discrete && cores >= 8 && memory >= 8 && maxTex >= 16384) {
    return /rtx (30[789]0|40[789]0|50[789]0)|rx (6[89]|7[89]|9[0-9])\d0|apple m\d (max|ultra)/.test(gpu) ? 'ultra' : 'high';
  }
  return 'medium';
}

/** Read what the browser exposes. Pass an existing WebGL context to avoid creating one. */
export function probeDevice(gl = null, win = globalThis.window) {
  const nav = win?.navigator || {};
  let own = false;
  if (!gl && win?.document) { gl = win.document.createElement('canvas').getContext('webgl2'); own = !!gl; }
  const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
  const info = {
    gpu: gl ? gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : '',
    webgl2: !!gl,
    maxTextureSize: gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 0,
    deviceMemory: nav.deviceMemory, cores: nav.hardwareConcurrency,
    mobile: !!win?.matchMedia?.('(pointer: coarse)').matches,
    saveData: !!nav.connection?.saveData,
    webgpu: !!nav.gpu,
  };
  if (own) gl.getExtension('WEBGL_lose_context')?.loseContext();
  return info;
}

/** ?quality=low|medium|high|ultra wins, then the stored player choice, then detection. */
export function resolveTier({ gl = null, win = globalThis.window, storageKey = 'bb-quality' } = {}) {
  const query = new URLSearchParams(win?.location?.search || '').get('quality');
  let stored = null;
  try { stored = win?.localStorage?.getItem(storageKey); } catch { /* private mode */ }
  const forced = [query, stored].find((v) => TIERS.includes(v));
  const name = forced || detectTier(probeDevice(gl, win));
  return { tier: name, forced: !!forced, settings: TIER_SETTINGS[name] };
}

/** Apply renderer-level settings for a tier. Scene features (bloom, AO, ...) stay the game's job. */
export function applyQuality(renderer, name, { devicePixelRatio = globalThis.devicePixelRatio || 1 } = {}) {
  const settings = TIER_SETTINGS[name];
  if (!settings) throw new Error('Unknown quality tier: ' + name);
  if (name !== 'low') {
    renderer.setPixelRatio(Math.min(devicePixelRatio, settings.pixelRatioCap));
    if (renderer.shadowMap) renderer.shadowMap.enabled = settings.shadowMapSize > 0;
  }
  return settings;
}

/**
 * Frame-time driven resolution scale. Call sample(ms) once per rendered frame.
 * Under vsync a fast GPU never reports less than the refresh interval, so scaling up is a probe:
 * it happens after several on-target windows and backs off if the probe fails.
 */
export function createDynamicResolution({ targetMs = 1000 / 60, min = 0.6, max = 1, step = 0.1, window = 30, onChange = () => {} } = {}) {
  let scale = max, sum = 0, n = 0, good = 0, patience = 4, probing = false;
  const set = (next) => {
    next = Math.min(max, Math.max(min, Math.round(next * 100) / 100));
    if (next === scale) return false;
    scale = next; onChange(scale); return true;
  };
  return {
    get scale() { return scale; },
    sample(ms) {
      if (!(ms > 0) || ms > 1000) return scale; // tab switches and debugger pauses
      sum += Math.min(ms, 100); n++;
      if (n < window) return scale;
      const avg = sum / n; sum = 0; n = 0;
      if (avg > targetMs * 1.2) {
        if (probing) patience = Math.min(patience * 2, 64);
        probing = false; good = 0; set(scale - step);
      } else if (avg <= targetMs * 1.05) {
        probing = false;
        if (++good >= patience) { good = 0; probing = set(scale + step); }
      } else good = 0;
      return scale;
    },
    reset() { sum = n = good = 0; patience = 4; probing = false; set(max); },
  };
}
