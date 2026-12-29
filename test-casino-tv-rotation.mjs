import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

function verifyTv(run, source, check) {
  const elements = new Map();
  const events = new Map();
  const commands = [];
  function element() {
    const listeners = new Map();
    const attributes = new Map();
    const children = [];
    return {
      children, value: '60', textContent: '', hidden: false,
      addEventListener(name, fn) { listeners.set(name, fn); },
      click() { listeners.get('click')?.(); },
      appendChild(child) { children.push(child); },
      removeChild(child) { children.splice(children.indexOf(child), 1); },
      get firstChild() { return children[0]; },
      setAttribute(name, value) { attributes.set(name, String(value)); },
      getAttribute(name) { return attributes.get(name) ?? null; },
      removeAttribute(name) { attributes.delete(name); },
      get src() { return this.getAttribute('src'); },
      set src(url) { this.setAttribute('src', url); },
      contentWindow: {postMessage(data) { commands.push(JSON.parse(data)); }}
    };
  }
  const node = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const document = {
    body: {dataset: {view: 'room', room: 'tv'}}, hidden: false,
    getElementById: node, createElement: element, addEventListener() {}
  };
  const window = {
    location: {origin: 'https://example.invalid'},
    addEventListener(name, fn) { events.set(name, fn); }
  };
  const audio = {enabled: false, set(v) { this.enabled = v; }};
  run(source, {document, window, BBAudio: audio, URL, setTimeout() { return 1; }, clearTimeout() {}});
  const frame = node('tvFrame');
  const button = node('tvPlayBtn');
  function tune(channel) {
    const entry = node('tvChannels').children.find(n => n.children[0].textContent.startsWith(channel + ' ·'));
    check(Boolean(entry), 'Channel listed: ' + channel);
    entry.click();
  }
  function state(info) {
    events.get('message')({origin: 'https://www.youtube-nocookie.com', source: frame.contentWindow,
      data: JSON.stringify({event: 'onStateChange', info})});
  }
  const results = [];
  function verify(actual, expected, name) {
    check(actual === expected, name + ': expected ' + expected + ', got ' + actual);
    results.push(name);
  }
  tune(1);
  const initial = frame.src;
  state(0);
  verify(frame.src !== initial && frame.src.includes('/D3kGIiRRE-s?'), true, 'Ended clip advances Main');
  verify(new URL(frame.src).searchParams.get('mute'), '1', 'Next autoplay stays muted');
  verify(button.textContent, 'Pause', 'Incoming clip owns its transport label');
  button.click();
  verify(commands.at(-1)?.func, 'pauseVideo', 'First tap pauses incoming clip');
  state(1);
  verify(button.textContent, 'Pause', 'Normal YouTube playing event');
  tune(5);
  state(0);
  verify(button.textContent, 'Play', 'Standalone end remains stopped');
  button.click();
  verify(commands.at(-1)?.func, 'playVideo', 'Standalone replay command');
  tune(1);
  state(0);
  state(0);
  verify(frame.src, null, 'Muted Granicus stays unloaded');
  node('tvSoundBtn').click();
  verify(new URL(frame.src).hostname, 'kansascity.granicus.com', 'Explicit Granicus load');
  document.body.dataset.room = 'studio';
  events.get('blueback-room')();
  verify(frame.src, null, 'Leaving TV unloads Granicus');
  return results;
}

test('an outgoing TV rotation clip cannot overwrite the next transport state', () => {
  const source = readFileSync(new URL('./axiom0-casino/floor/tv.js', import.meta.url), 'utf8');
  verifyTv(runInNewContext, source, assert.ok);
});
