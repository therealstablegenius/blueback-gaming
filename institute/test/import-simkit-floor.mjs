import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const floor = new URL('../../axiom0-casino/floor/', import.meta.url).href;

// Browser modules live below a CommonJS package. Preserve their real file URLs
// so relative imports resolve in the local Node tests as they do in the browser.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === './three.module.js' && context.parentURL?.startsWith(floor)) {
      return nextResolve('three', context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith(floor) && url.endsWith('.js')) {
      return { format: 'module', source: readFileSync(new URL(url), 'utf8'), shortCircuit: true };
    }
    return nextLoad(url, context);
  }
});

export function importFloor(filename) {
  return import(new URL(filename, floor).href);
}
