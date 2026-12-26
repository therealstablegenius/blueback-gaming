// Independent manual SIM panel: remains usable if the 3D module cannot initialize.
import { connectPublicSafetyPanel } from './public-safety-manager.js';
import { municipalMinute } from './kc-municipal-justice.js';

export function mountPublicSafetyFallback(doc=globalThis.document, { connect=connectPublicSafetyPanel, clock=municipalMinute }={}) {
  const dialog=doc?.getElementById('public-safety'), launcher=doc?.getElementById('public-safety-btn');
  // The normal renderer owns the same panel when it initialized. Never attach a second queue.
  if (!dialog || !launcher || dialog.dataset.safetyMode) return null;
  const auto=dialog.querySelector('[data-safety-auto]'), note=dialog.querySelector('[data-safety-map-status]');
  if (!auto || !note) return null;
  const minute=clock(); // frozen fictional city clock; no background tick or actual telemetry
  const manager=connect(dialog,launcher,{clock:()=>minute});
  dialog.dataset.safetyMode='manual';
  auto.disabled=true;
  auto.setAttribute('aria-pressed','false');
  auto.textContent='Auto SIM unavailable without 3D';
  note.textContent='3D map unavailable. Manual fictional exercises and external resources remain accessible. The exercise clock is frozen at the saved fictional city time (08:00 if none). No vehicle animation or automatic SIM calls in this mode.';
  return manager;
}

// Wait for the regular parser-inserted deferred 3D module to finish or fail; a failed
// import or unavailable WebGL must not stop this separate, renderer-independent module.
if (typeof window!=='undefined' && typeof document!=='undefined') {
  if (document.readyState==='complete') mountPublicSafetyFallback();
  else window.addEventListener('load',()=>mountPublicSafetyFallback(),{once:true});
}
