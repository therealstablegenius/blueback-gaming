// River Run — photorealistic plates for the running-boat game.
// Fail-safe: if a plate fails to load, the game looks exactly as before.
import launch from './river-plate-launch.js';
import interior from './river-plate-interior.js';
import confluence from './river-plate-confluence.js';
import captain from './river-plate-captain.js';

const backdrop = document.createElement('img');
backdrop.id = 'rr-backdrop';
backdrop.alt = '';
document.body.prepend(backdrop);

const hb = document.getElementById('rr-hb');
if (hb) hb.style.backgroundImage = "linear-gradient(rgba(8,18,22,.88), rgba(8,18,22,.94)), url('" + interior + "')";
const howard = document.getElementById('rr-howard');
if (howard) howard.style.backgroundImage = "linear-gradient(rgba(40,4,6,.88), rgba(40,4,6,.92)), url('" + captain + "')";

const menu = document.getElementById('rr-menu');
const end = document.getElementById('rr-end');
function sync() {
  if (menu && !menu.hidden) { backdrop.src = launch; backdrop.style.opacity = '1'; }
  else if (end && !end.hidden) { backdrop.src = confluence; backdrop.style.opacity = '1'; }
  else backdrop.style.opacity = '0';
}
sync();
setInterval(sync, 600);
