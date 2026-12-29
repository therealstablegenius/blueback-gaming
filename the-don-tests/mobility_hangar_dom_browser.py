"""Isolated real-DOM regression for the read-only hangar list; no WebGL or production."""
import functools
import http.server
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/":
            page = b'<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="fleet"></div></body></html>'
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(page)))
            self.end_headers()
            self.wfile.write(page)
        else:
            super().do_GET()
    def log_message(self, *_args):
        pass

def run(page, url, mobile):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    result = page.evaluate("""async () => {
      const { FLEET } = await import('/public/the-don/mobility-core.js');
      const { normalizeGarden } = await import('/public/the-don/garden-profile.js');
      const { renderFleetList } = await import('/public/the-don/mobility-hangar.js');
      const host = document.querySelector('#fleet');
      const profile = normalizeGarden({courses:{cairn:0}});
      const calls = [];
      const first = id => calls.push('old:' + id);
      const latest = id => calls.push('new:' + id);
      renderFleetList(host,FLEET,'cairn',first,profile);
      const nodes = [...host.children], handlers = nodes.map(n=>n.onclick);
      const selected = nodes.find(n=>n.dataset.craft==='cairn');
      selected.focus();
      const mutations=new MutationObserver(()=>{});
      mutations.observe(host,{subtree:true,childList:true,attributes:true,characterData:true});
      for(let i=0;i<20;i++)renderFleetList(host,FLEET,'cairn',latest,profile);
      const identicalMutations=mutations.takeRecords().length;
      const heldFocus=document.activeElement===selected;
      const stableRows=nodes.every((n,i)=>n===host.children[i]);
      const stableHandlers=nodes.filter((n,i)=>n.onclick===handlers[i]).length;
      const update=normalizeGarden({courses:{cairn:5},support:{cairn:3}});
      renderFleetList(host,FLEET,'cairn',latest,update);
      const score=selected.querySelector('.fleet-record').textContent;
      const changedMutations=mutations.takeRecords().length;
      mutations.disconnect();
      window.testHangar={calls,host,selected,update,latest,renderFleetList,FLEET};
      return {stableRows,heldFocus,stableHandlers,identicalMutations,changedMutations,score,rows:nodes.length};
    }""")
    assert result == {"stableRows": True, "heldFocus": True, "stableHandlers": 33,
                      "identicalMutations": 0, "changedMutations": 1,
                      "score": "Best rings 5/5 · Support 3/5", "rows": 33}, result
    button = page.locator('[data-craft="cairn"]')
    if mobile:
        button.tap()
    else:
        button.press("Enter")
    assert page.evaluate("testHangar.calls") == ["new:cairn"]
    repair = page.evaluate("""() => {
      const {host,selected,update,latest,renderFleetList,FLEET} = testHangar;
      selected.querySelector('.fleet-record').replaceWith(document.createElement('small'));
      renderFleetList(host,FLEET,'cairn',latest,update);
      const current=host.querySelector('[data-craft=cairn]');
      return {repaired: current!==selected, label: current.querySelector('.fleet-record')?.textContent,
              selected: current.getAttribute('aria-pressed'), count: host.children.length};
    }""")
    assert repair == {"repaired": True, "label": "Best rings 5/5 · Support 3/5",
                      "selected": "true", "count": 33}, repair
    assert not errors, errors
    print(f"{'mobile touch' if mobile else 'desktop keyboard'}: {result}; nested row repaired")

def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0),
        functools.partial(Handler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as p:
            options = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROMIUM_EXECUTABLE"):
                options["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
            browser = p.chromium.launch(**options)
            for mobile in (False, True):
                context = browser.new_context(
                    viewport={"width": 390 if mobile else 1280, "height": 844 if mobile else 900},
                    is_mobile=mobile, has_touch=mobile)
                try:
                    run(context.new_page(), url, mobile)
                finally:
                    context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
