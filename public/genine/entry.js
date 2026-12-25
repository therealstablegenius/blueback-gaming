// The game, speech, WebGL and save code load only after an explicit choice.
// A fresh document, including a direct route link, always starts here.
const button = document.getElementById('enterGame');
const reduced = document.getElementById('reduced');
reduced.checked = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
button.disabled = false;
button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    document.getElementById('soft').checked = reduced.checked;
    const game = await import('./game.js');
    document.getElementById('warning').hidden = true;
    document.getElementById('experience').hidden = false;
    game.enter();
  } catch (error) {
    console.error('Genine startup', error);
    document.getElementById('experience').hidden = true;
    document.getElementById('warning').hidden = false;
    document.body.dataset.phase = 'warning';
    document.getElementById('entryError').textContent = 'Genine couldn’t load. Check your connection and retry.';
    button.disabled = false;
  }
});
