"""Focused duplicate-commit protection replay using the pinned ten-room implementation."""
import json, runpy, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
qa=runpy.run_path(str(Path(__file__).with_name('check-ten-room-matrix.py')))
out=qa['OUT']
results=[]
original=qa['context']
def trace(browser,origin,mobile):
    c,p,err,external=original(browser,origin,mobile)
    p.add_init_script("""window.testClicks=[];document.addEventListener('click', e=>window.testClicks.push([e.target.tagName,e.target.id,e.isTrusted]),true);""")
    def record():
        try:
            snapshot=p.evaluate("""() => ({clicks:window.testClicks, retryHidden:document.querySelector('#retry-action')?.hidden,status:document.querySelector('#game-status')?.textContent})""")
            results[-1].update(snapshot,posts=[x[1].split('/')[-1] for x in p._qa_requests],errors=err)
            p.screenshot(path=str(out/f"retry-{len(results)}.png"))
        except Exception as e:results[-1]['trace_error']=str(e)
    close=c.close
    def finish():
        record()
        close()
    c.close=finish
    return c,p,err,external
qa['loss_retry'].__globals__['context']=trace
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        for trial in range(6):
            with subprocess.Popen(['node','--input-type=module','-e',qa['SERVER']],cwd=qa['ROOT'],stdout=subprocess.PIPE,text=True) as server:
                try:
                    origin=server.stdout.readline().strip()
                    assert origin.startswith('http://127.0.0.1:')
                    results.append({'trial':trial+1})
                    results[-1]['result']=qa['loss_retry'](browser,origin)
                except Exception as e:results[-1]['failure']=str(e)
                finally:server.terminate()
            print('SOLITAIRE_RETRY',json.dumps(results[-1]),flush=True)
    finally:
        browser.close()
        (out/'solitaire-retry.json').write_text(json.dumps(results,indent=2))
assert len(results)==6 and all(r.get('result',{}).get('same_request_key') and not r.get('errors') and not r.get('trace_error') for r in results)
