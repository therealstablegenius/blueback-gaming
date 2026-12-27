/** alone — a Misfits Theater game: Howard Rice's script (./alone-book.js) played by the story engine. */
import { run } from './story-engine.js';
import { LOW, params } from './walk-kit.js';
import { buildMedicalBed } from './alone-medical-bed.js';
import { BOOK } from './alone-book.js';
run({ id: 'alone', book: BOOK, home: [39.0771,-94.5525], medicalBed: () => buildMedicalBed(LOW ? 'mobile' : params.get('quality') === 'high' ? 'high' : 'medium') });
