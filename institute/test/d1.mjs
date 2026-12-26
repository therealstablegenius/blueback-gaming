// In-memory database for tests, using the same adapter the Azure server runs.
import { openRegistrarDb } from '../src/sqlite-d1.mjs';

export const d1 = () => openRegistrarDb(':memory:');
