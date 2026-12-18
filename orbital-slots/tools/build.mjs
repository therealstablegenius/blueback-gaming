// Inline the tested engine into the template -> one self-contained index.html
// Howard can open anywhere. The engine in the page is byte-identical to the
// engine the tests ran against; there is no second copy to drift.
import { readFileSync, writeFileSync } from 'node:fs';
const engine = readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
const tpl = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
if (!tpl.includes('/*__ENGINE__*/')) throw new Error('template placeholder missing');
if (engine.includes('</script>')) throw new Error('engine must not contain </script>');
writeFileSync(new URL('../index.html', import.meta.url), tpl.replace('/*__ENGINE__*/', () => engine));
console.log('built index.html');
