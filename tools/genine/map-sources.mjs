// Blueback's two standalone browser modules live inside a CommonJS package.
// Supply their exact bytes as ES modules for Node. Keep the shared floor and
// its package settings untouched. Only these fixed, local files are loaded.
import { readFileSync } from 'node:fs';

function browserModule(path) {
  const source = readFileSync(new URL(path, import.meta.url));
  return import('data:text/javascript;base64,' + source.toString('base64'));
}

export const { lines } = await browserModule('../../axiom0-casino/floor/kc-centerlines.js');
export const { localCityWays } = await browserModule('../../axiom0-casino/floor/local-city-streets.js');
