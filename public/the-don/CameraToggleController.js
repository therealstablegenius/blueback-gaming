import {MobilityInput} from './mobility-input.js';

export class CameraToggleController {
  constructor(cameraRig, hudButtonSelector = '#btn-chase-view', {
    enabled = () => true, onChange, keyboardTarget = globalThis.window
  } = {}) {
    this.cameraRig = cameraRig;
    this.hudButton = typeof hudButtonSelector === 'string'
      ? globalThis.document?.querySelector(hudButtonSelector) : hudButtonSelector;
    this.enabled = enabled;
    this.onChange = onChange;
    this.input = new MobilityInput();
    this.keyboardTarget = keyboardTarget;
    this.key = e => {
      if (e.code !== 'KeyC' || e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey ||
          e.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
      this.toggle();
    };
    this.click = () => this.toggle();
    this.blur = () => this.input.reset();
    keyboardTarget?.addEventListener('keydown', this.key);
    keyboardTarget?.addEventListener('blur', this.blur);
    this.hudButton?.addEventListener('click', this.click);
    if (!onChange) this.sync();
  }
  sync() {
    const mode = this.cameraRig.mode;
    if (this.onChange) this.onChange(mode);
    else if (this.hudButton) this.hudButton.textContent = mode === 'chase' ? 'Chase view' : 'Cockpit view';
    return mode;
  }
  toggle() {
    if (!this.enabled()) return this.cameraRig.mode;
    this.cameraRig.toggleView();
    return this.sync();
  }
  // The game can forward its single polled sample so a held button only fires once.
  pollGamepad(sample) {
    if (!sample) {
      let pads;
      try { pads = globalThis.navigator?.getGamepads?.(); } catch { /* Policy can disable the API. */ }
      sample = this.input.poll(pads);
    }
    if (sample.armed && sample.edges.includes(3)) this.toggle();
    return sample;
  }
  dispose() {
    this.keyboardTarget?.removeEventListener('keydown', this.key);
    this.keyboardTarget?.removeEventListener('blur', this.blur);
    this.hudButton?.removeEventListener('click', this.click);
    this.input.reset();
  }
}
