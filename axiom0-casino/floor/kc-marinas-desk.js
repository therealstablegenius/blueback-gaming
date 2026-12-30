// The desk reuses existing district destinations. Only the host can enter boat
// mode, after its check for water in the currently loaded map tiles.
import { DISTRICTS, STL_DISTRICTS } from './kc-grid.js';

const docks = [
  DISTRICTS.find(d => d.id === 'river-market'),
  STL_DISTRICTS.find(d => d.id === 'stl-downtown'),
].filter(Boolean);

export function createMarinasDesk({ go, setMode, say, playerLatLon }, doc = globalThis.document) {
  let dialog, status, launch, travel, generation = 0;

  function open() {
    if (!dialog) {
      dialog = doc.createElement('dialog');
      dialog.id = 'marinas';
      const title = doc.createElement('h2');
      title.id = 'marinas-title';
      title.textContent = 'Blueback Marinas';
      dialog.setAttribute('aria-labelledby', title.id);
      status = doc.createElement('p');
      status.setAttribute('role', 'status');
      const button = (text, fn) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.addEventListener('click', fn);
        return b;
      };
      travel = docks.map(d => button('Travel to ' + d.name, async () => {
        const trip = ++generation;
        for (const b of [...travel, launch]) b.disabled = true;
        status.textContent = 'Loading ' + d.name + '…';
        try {
          setMode('orbit');
          await go(d.lat, d.lon, d.name);
          if (trip !== generation || !dialog.open) return;
          const here = playerLatLon();
          status.textContent = here && Math.hypot(here.lat - d.lat, here.lon - d.lon) < 0.01
            ? 'Wait for the river to appear, then launch near ' + d.name + '.'
            : 'You moved away from the destination. Choose a riverfront again.';
        } catch {
          if (trip === generation) status.textContent = 'The destination did not load. Try again.';
        } finally {
          if (trip === generation) for (const b of [...travel, launch]) b.disabled = false;
        }
      }));
      launch = button('Launch on nearby water', () => {
        dialog.close();
        setMode('boat');
      });
      dialog.append(title, button('Close', () => dialog.close()), status, ...travel, launch);
      doc.body.append(dialog);
    }
    if (dialog.open) return;
    generation++;
    for (const b of [...travel, launch]) b.disabled = false;
    status.textContent = 'Choose a riverfront or launch on water already in view.';
    dialog.showModal();
    say(status.textContent);
  }
  return { open };
}
