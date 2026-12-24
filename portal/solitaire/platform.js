// One adapter for every store. The build adds the right SDK script
// (Playgama Bridge, CrazyGames SDK v3, or none for the plain web build) and
// this file talks to whichever one loaded. Every call is guarded so a missing
// or changed SDK method never stops the game.

const pg = () => window.bridge;
const cg = () => window.CrazyGames && window.CrazyGames.SDK;
let kind = 'web', lastAd = 0, playing = false;
const AD_GAP_MS = 180000; // at most one break ad every 3 minutes
const listeners = { pause: [], resume: [], mute: [] };

async function safe(fn) { try { return await fn(); } catch (e) { console.warn('[platform]', e && e.message); } }

export const platform = {
  get kind() { return kind; },
  on(evt, fn) { (listeners[evt] || []).push(fn); },

  async init() {
    if (pg()) {
      kind = 'playgama';
      await safe(() => pg().initialize());
      await safe(() => pg().platform.on && pg().platform.on('pause_state_changed', paused => emit(paused ? 'pause' : 'resume')));
      await safe(() => pg().platform.on && pg().platform.on('audio_state_changed', on => emit('mute', !on)));
    } else if (cg()) {
      kind = 'crazygames';
      await safe(() => cg().init());
    }
    document.addEventListener('visibilitychange', () => emit(document.hidden ? 'pause' : 'resume'));
  },

  progress(p) {
    if (kind === 'playgama') safe(() => pg().setGameLoadingProgress(Math.round(p)));
  },

  ready() {
    if (kind === 'playgama') safe(() => pg().platform.sendMessage('game_ready'));
    if (kind === 'crazygames') safe(() => cg().game.loadingStop());
  },

  audioAllowed() {
    if (kind === 'playgama') { try { return pg().platform.isAudioEnabled !== false; } catch { return true; } }
    return true;
  },

  gameplay(on) {
    if (on === playing) return;
    playing = on;
    if (kind === 'playgama') safe(() => pg().platform.sendMessage(on ? 'gameplay_started' : 'gameplay_stopped'));
    if (kind === 'crazygames') safe(() => on ? cg().game.gameplayStart() : cg().game.gameplayStop());
  },

  celebrate() {
    if (kind === 'crazygames') safe(() => cg().game.happytime());
  },

  // A break ad between games, never during one. Resolves when play can go on.
  async breakAd() {
    if (Date.now() - lastAd < AD_GAP_MS) return;
    lastAd = Date.now();
    this.gameplay(false);
    if (kind === 'playgama') {
      await safe(() => new Promise(done => {
        const adv = pg().advertisement;
        if (!adv || typeof adv.showInterstitial !== 'function') return done();
        const off = state => { if (['closed', 'failed'].includes(state)) done(); };
        if (adv.on) adv.on('interstitial_state_changed', off);
        adv.showInterstitial();
        setTimeout(done, 30000);
      }));
    } else if (kind === 'crazygames') {
      await safe(() => new Promise(done => {
        cg().ad.requestAd('midgame', { adStarted: () => emit('mute', true), adFinished: () => { emit('mute', false); done(); }, adError: () => done() });
        setTimeout(done, 30000);
      }));
    }
  },

  // Saved games and best times. localStorage can throw inside some portal frames.
  load(key, fallback) { try { const v = localStorage.getItem('silver-solitaire:' + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  save(key, value) { try { localStorage.setItem('silver-solitaire:' + key, JSON.stringify(value)); } catch {} },
};

function emit(evt, arg) { (listeners[evt] || []).forEach(fn => { try { fn(arg); } catch {} }); }
