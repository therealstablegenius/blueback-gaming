(function () {
  window.__bootTrail = [];
  var diagEl = null;
  var lastError = null;
  var MAXLINES = 16;
  function renderDiag() {
    if (!diagEl) return;
    diagEl.textContent = 'BOOT DIAG - tap to hide\n' + window.__bootTrail.slice(-MAXLINES).join('\n');
  }
  function ensureDiag() {
    if (diagEl) return diagEl;
    if (!document.body) return null;
    diagEl = document.createElement('div');
    diagEl.id = 'boot-diag';
    diagEl.setAttribute('style', 'position:fixed;left:8px;bottom:118px;z-index:99999;max-width:92vw;max-height:34vh;overflow:hidden;background:rgba(0,0,0,0.88);color:#ffd97a;font:10.5px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:6px 8px;border:1px solid #e6b85c;border-radius:6px;white-space:pre-wrap;');
    diagEl.addEventListener('click', function () { diagEl.style.display = 'none'; });
    document.body.appendChild(diagEl);
    renderDiag();
    if (lastError) {
      var mt0 = document.getElementById('mission-text');
      if (mt0) mt0.textContent = lastError;
    }
    return diagEl;
  }
  function pushLine(line) {
    window.__bootTrail.push(line);
    ensureDiag();
    renderDiag();
  }
  window.__bootMark = function (name) { pushLine('[ok] ' + name); };
  window.__bootError = function (text) {
    lastError = text;
    pushLine('[ERR] ' + text);
    var mt = document.getElementById('mission-text');
    if (mt) mt.textContent = text;
  };
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target !== window && e.target.tagName === 'SCRIPT') {
      if (/^https:\/\/static\.cloudflareinsights\.com\//.test(e.target.src)) return; // visitor counting, not the game
      window.__bootError('script failed to load: ' + (e.target.src || '(inline module)'));
      return;
    }
    var msg = (e && e.message) ? e.message : 'unknown window error';
    var where = '';
    if (e && e.filename) where = ' @ ' + String(e.filename).split('/').pop() + ':' + e.lineno + ':' + e.colno;
    window.__bootError('ERROR: ' + msg + where);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e ? e.reason : null;
    var msg = (r && r.message) ? r.message : String(r);
    window.__bootError('UNHANDLED REJECTION: ' + msg);
  });
  var tries = 0;
  (function mount() {
    if (ensureDiag()) return;
    if (++tries < 200) setTimeout(mount, 50);
  })();
  window.__bootMark('diag armed (head script ran)');
})();
  
