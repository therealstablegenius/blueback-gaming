import test from 'node:test';
import assert from 'node:assert/strict';
import { directory } from '../catalog.mjs';
import { studyPass } from '../web/study-pass.mjs';

function storage(){
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key)
  };
}
const browser = (localStorage=storage()) => ({ crypto, localStorage, sessionStorage:storage() });
const file = pass => new Blob([JSON.stringify(pass)]);

test('all catalog classes support free self-study, no personal fields or grades', () => {
  const tab = browser();
  const service = studyPass(directory, tab);
  const first = service.enroll('CDL-101');
  service.mark('CDL-101', 2, true);
  for (const c of directory) {
    service.enroll(c.id);
    service.mark(c.id, 1, true);
    service.mark(c.id, 1, true);
  }
  const {pass, remember} = service.read();
  assert.equal(remember, false);
  assert.equal(pass.id, first.id);
  assert.equal(Object.keys(pass.courses).length, 67);
  assert.deepEqual(pass.courses['CDL-101'], [1,2]);
  assert.deepEqual(Object.keys(pass).sort(), ['courses','id','version']);
  assert.equal(studyPass(directory, browser(tab.localStorage)).read().pass, null);
  assert.deepEqual(service.mark('CDL-101', 2, false).courses['CDL-101'], [1]);
  assert.throws(() => service.enroll('BAD-ID'));
  assert.throws(() => service.mark('CDL-101', 10, true));
  assert.throws(() => service.mark('CDL-101', 1.2, true));
});

test('remember is opt-in, reversible, and confined to the study pass', () => {
  const tab = browser();
  tab.localStorage.setItem('unrelated','unchanged');
  const first = studyPass(directory, tab), next = studyPass(directory, browser(tab.localStorage));
  first.enroll('MED-110', true);
  first.mark('MED-110', 3, true);
  assert.deepEqual(next.read().pass.courses['MED-110'], [3]);
  first.enroll('PIL-101', false);
  assert.equal(next.read().pass, null);
  assert.deepEqual(first.read().pass.courses['MED-110'], [3]);
  first.clear();
  assert.equal(first.read().pass, null);
  assert.equal(tab.localStorage.getItem('unrelated'),'unchanged');
});

test('portable passes merge checkmarks, reject conflicts, and cannot inject application fields', async () => {
  const first = studyPass(directory,browser()), second = studyPass(directory,browser());
  first.enroll('DISC-100');
  const saved = first.mark('DISC-100', 1, true);
  const restored = await second.restore(file({...saved, name:'Discard', email:'discard@example.test', grades:[100]}));
  assert.deepEqual(restored, saved);
  second.mark('DISC-100', 3, true);
  second.enroll('XCR-101');
  const merged = await second.restore(file(saved));
  assert.deepEqual(merged.courses, {'DISC-100':[1,3],'XCR-101':[]});
  const another = studyPass(directory,browser()).enroll('CORE-100');
  await assert.rejects(second.restore(file(another)), /different pass/);
  for(const bad of [file(null),file({}),file({...saved,id:'123'}),new Blob(['x'.repeat(17000)]),
    new Blob(['{']),file({...saved,courses:{'DISC-100':[-1]}}),file({...saved,courses:{'constructor':[]}})]){
    await assert.rejects(second.restore(bad));
  }
  assert.deepEqual(second.read().pass,merged);
});

test('storage errors never look like a successful enrollment', () => {
  const locked = { getItem(){throw Error('blocked')}, setItem(){throw Error('blocked')} };
  const service = studyPass(directory, { crypto, localStorage:locked, sessionStorage:locked });
  assert.equal(service.read().pass, null);
  assert.throws(() => service.enroll('CDL-101'), /could not save/);
  assert.throws(() => service.enroll('CDL-101', true), /could not save/);
});
