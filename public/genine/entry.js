// The game, speech, WebGL and save code load only after an explicit choice.
// A fresh document, including a direct route link, always starts here.
const button = document.getElementById('enterGame');
const reduced = document.getElementById('reduced');
reduced.checked = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
button.disabled = false;
button.addEventListener('click', async () => {
  button.disabled = true;
  const busy=document.getElementById('loading');
  if(busy)busy.hidden=false;
  let context;
  const withVoice=!!document.getElementById('withVoice')?.checked;
  // Unlock mobile audio on this exact gesture and only when requested.
  if(withVoice)try{
    context=new (window.AudioContext||window.webkitAudioContext)();
    context.resume().catch(()=>{});
  }catch{}
  try {
    document.getElementById('soft').checked = reduced.checked;
    const game = await import('./game.js');
    await game.enter(withVoice,context);
    document.getElementById('warning').hidden = true;
    document.getElementById('experience').hidden = false;
    if(busy)busy.hidden=true;
  } catch (error) {
    context?.close().catch(()=>{});
    if(busy)busy.hidden=true;
    console.error('Genine startup', error);
    document.getElementById('experience').hidden = true;
    document.getElementById('warning').hidden = false;
    document.body.dataset.phase = 'warning';
    document.getElementById('entryError').textContent = 'Genine couldn’t load. Check your connection and retry.';
    button.disabled = false;
  }
});
