import { loadKcSources, pilotFromKc } from './kc-fixture.mjs';
const day = process.argv.length > 2 ? Number(process.argv[2]) : 0;
const pilot = pilotFromKc(await loadKcSources());
const snapshot = pilot.dailySnapshot(day);
console.log(JSON.stringify({
  mode: 'development-only fictional KC life pilot', day, residents: snapshot.length,
  birthdays: snapshot.filter(r => r.summary.birthday).length,
  ageStageTransitions: snapshot.filter(r => r.summary.stageChanged).length,
  plannedAppointments: snapshot.reduce((n,r) => n+r.summary.plannedAppointments,0),
  sample: snapshot.slice(0,3)
}, null, 2));
