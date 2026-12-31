// A portable, ungraded study checklist. Never send this to the registrar or
// use it as proof of identity, credit, payment, or permission to access work.
// The production Cloudflare site is public-only, with no school API.
export const publicSite = ['bluebackgaming.com', 'www.bluebackgaming.com'].includes(globalThis.location?.hostname);

const KEY = 'bu.self-study.v1';
const MAX_BYTES = 16384;

export function studyPass(directory, browser = globalThis) {
  const classes = new Map(directory.map(c => [c.id, c.topics.length]));
  const valid = id => typeof id === 'string' && classes.has(id);
  function decode(raw) {
    const invalid = () => { throw Error('Choose a Blueback self-study pass downloaded from My Courses.'); };
    if (typeof raw !== 'string' || raw.length > MAX_BYTES) invalid();
    let data;
    try { data = JSON.parse(raw); } catch { invalid(); }
    if (data?.version !== 1 || typeof data.id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(data.id) ||
        !data.courses || typeof data.courses !== 'object' || Array.isArray(data.courses) ||
        !Object.keys(data.courses).length) invalid();
    const courses = {};
    for (const [id, done] of Object.entries(data.courses)) {
      if (!valid(id) || !Array.isArray(done) || done.length > classes.get(id) ||
          done.some(n => !Number.isInteger(n) || n < 1 || n > classes.get(id))) invalid();
      courses[id] = [...new Set(done)].sort((a, b) => a - b);
    }
    return { version: 1, id: data.id, courses };
  }
  function read() {
    for (const key of ['sessionStorage', 'localStorage']) {
      try {
        const raw = browser[key].getItem(KEY);
        if (raw) return { pass: decode(raw), remember: key === 'localStorage' };
      } catch { /* Blocked storage must not prevent browsing the catalog. */ }
    }
    return { pass: null, remember: false };
  }
  function save(pass, remember) {
    const raw = JSON.stringify(pass);
    const key = remember ? 'localStorage' : 'sessionStorage';
    const other = remember ? 'sessionStorage' : 'localStorage';
    try {
      browser[key].setItem(KEY, raw);
      if (browser[key].getItem(KEY) !== raw) throw Error();
      if (browser[other].getItem(KEY)) browser[other].removeItem(KEY);
    } catch {
      throw Error('Your browser could not save this pass. Allow site storage and retry, or open a practice test without a pass.');
    }
    return pass;
  }
  function enroll(id, remember = false) {
    if (!valid(id)) throw Error('Choose a class from the catalog.');
    const pass = read().pass || { version: 1, id: browser.crypto.randomUUID(), courses: {} };
    pass.courses[id] ??= [];
    return save(pass, remember);
  }
  function mark(id, step, done) {
    const { pass, remember } = read();
    if (!valid(id) || !pass?.courses[id] || !Number.isInteger(step) || step < 1 || step > classes.get(id))
      throw Error('Reopen your pass to update this class.');
    const steps = new Set(pass.courses[id]);
    if (done) steps.add(step);
    else steps.delete(step);
    pass.courses[id] = [...steps].sort((a, b) => a - b);
    return save(pass, remember);
  }
  async function restore(file, remember = false) {
    if (!file || file.size > MAX_BYTES) throw Error('Select a Blueback pass file smaller than 16 KB.');
    const incoming = decode(await file.text());
    const current = read().pass;
    if (current && current.id !== incoming.id)
      throw Error('A different pass is open. Download it and remove it from this device before switching.');
    // Restoring an older copy must not discard newer checkmarks.
    for (const [id, steps] of Object.entries(current?.courses || {})) {
      incoming.courses[id] = [...new Set([...(incoming.courses[id] || []), ...steps])].sort((a,b) => a-b);
    }
    return save(incoming, remember);
  }
  function clear() {
    for (const key of ['sessionStorage', 'localStorage']) {
      try { browser[key].removeItem(KEY); } catch { /* May be unavailable. */ }
    }
    if (read().pass) throw Error('This pass could not be removed. Clear this site’s storage on your device.');
  }
  return { read, enroll, mark, restore, clear };
}
