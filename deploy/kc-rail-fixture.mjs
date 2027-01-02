// Real Kansas City Terminal track (public domain) standing in for the federal rail services in tests.
import {readFileSync} from 'node:fs';
const DATA = JSON.parse(readFileSync(new URL('./fixtures/kc-rail-terminal.json', import.meta.url), 'utf8'));
export function fakeRail({fail = []} = {}) {
  return async (url) => {
    const u = new URL(url), kind = /Rail_Network_Lines/.test(url) ? 'lines' : /Grade_Crossings/.test(url) ? 'crossings' : null; if (!kind) throw Error('unexpected source ' + url);
    if (fail.includes(kind)) return new Response('{}', {status: 503});
    const [w, s, e, n] = u.searchParams.get('geometry').split(',').map(Number), inside = ([x, y]) => x >= w && x <= e && y >= s && y <= n;
    return new Response(JSON.stringify({features: DATA[kind].filter((f) => f.geometry.paths ? f.geometry.paths[0].some(inside) : inside([f.geometry.x, f.geometry.y]))}));
  };
}
