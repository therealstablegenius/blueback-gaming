import fs from 'node:fs';
import { buildCueBank1000 } from './kc_meltdown_cues_1000.js';

const cues = buildCueBank1000();

fs.writeFileSync(
  './kc_meltdown_cues_1000.jsonl',
  cues.map((c) => JSON.stringify(c)).join('\n') + '\n',
  'utf8'
);

const csvEscape = (v) => `"${String(v).replaceAll('"', '""')}"`;
const csvRows = [
  'cueId,beatId,topic,register,attribution,line',
  ...cues.map((c) =>
    [c.cueId, c.beatId, c.topic, c.register, c.attribution, c.line].map(csvEscape).join(',')
  ),
];
fs.writeFileSync('./kc_meltdown_cues_1000.csv', csvRows.join('\n') + '\n', 'utf8');

console.log(`Exported ${cues.length} staged cues (JSONL + CSV).`);
