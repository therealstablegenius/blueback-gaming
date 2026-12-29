"""Real DOM hangar write regression; graphics modules are deliberately stubbed.
Run from the repo with Chromium and Python Playwright. No production traffic.
"""
import functools
import http.server
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def run(context, base, mobile):
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/mobility-render.js", lambda route: route.fulfill(
        content_type="text/javascript",
        body="export class MobilityRenderer { constructor(){throw Error('Unexpected live renderer')} }"))
    page.route("**/arsenal-preview.js", lambda route: route.fulfill(
        content_type="text/javascript",
        body="export const createAssetPreview=()=>({show(){throw Error('Unexpected preview')},close(){}})"))
    page.goto(base + "/public/the-don/mobility.html?vehicle=cairn&role=ally&episode=3")
    page.wait_for_selector("body[data-ready=true]")
    choice = page.locator('[data-craft="cairn"]')
    page.locator("#fleet-pin").click()
    choice.focus()
    before = page.evaluate("""() => {
      const host=document.querySelector('#fleet'),choice=host.querySelector('[data-craft=cairn]');
      const hangar=document.querySelector('#hangar');
      const monitor=new MutationObserver(()=>{});
      monitor.observe(hangar,{subtree:true,childList:true,attributes:true,characterData:true});
      for(let i=0;i<20;i++)document.querySelector('#fleet-order').dispatchEvent(new Event('change'));
      const repeated=monitor.takeRecords().length;
      monitor.disconnect();
      window.writeProbe={choice,rows:[...host.children],comparison:[...document.querySelector('#comparison-rows').children]};
      return {repeated,focused:document.activeElement===choice,rows:host.children.length};
    }""")
    assert before == {"repeated": 0, "focused": True, "rows": 33}, before

    # Native activation on each device profile, rather than JS calling onclick.
    if mobile:
        choice.tap()
    else:
        choice.press("Enter")
    assert page.locator("#selected-name").inner_text() == "Cairn 6 Armored Transport"
    result = page.evaluate("""() => {
      const host=document.querySelector('#fleet'),{choice,rows,comparison}=writeProbe;
      const monitor=new MutationObserver(()=>{});
      monitor.observe(document.querySelector('#hangar'),{subtree:true,childList:true,attributes:true,characterData:true});
      choice.focus();
      const nativeFocus=HTMLElement.prototype.focus;
      window.focusCalls=[];
      HTMLElement.prototype.focus=function(options){
        focusCalls.push([this.dataset.craft||this.id,options?.preventScroll===true]);
        return nativeFocus.call(this,options);
      };
      const key='bb-the-don-living-garden-v1';
      const value=JSON.stringify({courses:{cairn:4},support:{cairn:2}});
      localStorage.setItem(key,value);
      dispatchEvent(new StorageEvent('storage',{key,newValue:value,storageArea:localStorage}));
      const entries=monitor.takeRecords();
      const count=entries.length;
      const attrs=entries.filter(entry=>entry.type==='attributes').length;
      monitor.disconnect();
      return {count,attrs,rows:rows.every((node,i)=>node===host.children[i]),
        comparison:comparison.every((node,i)=>node===document.querySelector('#comparison-rows').children[i]),
        row:choice.querySelector('.fleet-record').textContent,
        selected:document.querySelector('#selected-record').textContent,
        snapshot:TheDonMobility.snapshot(),focusCalls:[...focusCalls]};
    }""")
    assert result["count"] == 7 and result["attrs"] == 0, result
    assert result["rows"] and result["comparison"], result
    assert result["focusCalls"] == [], result
    assert result["row"] == "Best rings 4/5 · Support 2/5", result
    assert "4/5 rings · 2/5 support" in result["selected"] and result["snapshot"] is None, result
    page.locator("#fleet-search").fill("not-a-fictional-craft")
    assert page.locator("#fleet-count").inner_text() == "0 craft"
    assert page.locator("#start").is_disabled() and page.locator("#fleet-comparison").is_visible()
    page.locator("#fleet-clear").click()
    assert page.locator("#fleet").locator("button").count() == 33
    assert page.locator("#start").is_enabled()
    # The real DOM must restore the same focused craft if a record changes
    # sorting, then return to the filter if that craft is removed.
    page.locator("#fleet-order").select_option("untried")
    zephyr = page.locator('[data-craft="zephyr"]')
    zephyr.focus()
    page.evaluate('window.beforeFocus = document.activeElement')
    def scores(cairn, zephyr):
        page.evaluate('''([cairn, zephyr]) => {
          const key='bb-the-don-living-garden-v1';
          const value=JSON.stringify({courses:{cairn,zephyr},support:{cairn:2}});
          localStorage.setItem(key,value);
          dispatchEvent(new StorageEvent('storage',{key,newValue:value,storageArea:localStorage}));
        }''', [cairn, zephyr])
    page.evaluate("focusCalls.length=0")
    scores(4, 1)
    assert page.evaluate("focusCalls") == [["zephyr", True]]
    assert page.evaluate('document.activeElement.dataset.craft==="zephyr" && document.activeElement!==beforeFocus')
    assert page.locator("#selected-name").inner_text() == "Cairn 6 Armored Transport"
    page.locator("#fleet-progress").select_option("rings")
    zephyr.focus()
    page.evaluate("focusCalls.length=0")
    scores(4, 5)
    assert page.evaluate("focusCalls") == [["fleet-progress", True]]
    assert zephyr.count() == 0
    assert page.locator("#fleet-progress").evaluate("(el)=>document.activeElement===el")
    page.locator("#fleet-search").focus()
    scores(5, 5)
    assert page.locator("#fleet-search").evaluate("(el)=>document.activeElement===el")
    assert page.locator("#fleet").locator("button").count() == 0
    assert page.locator("#start").is_disabled() and page.evaluate("TheDonMobility.snapshot()") is None
    # A separate visible control can have a craft ID without belonging to
    # the fleet. This is not permission to redirect its focus.
    page.locator("#fleet-progress").select_option("all")
    page.evaluate("""() => {
      const other=document.createElement('button');other.id='external-craft-control';
      other.dataset.craft='zephyr';other.textContent='Other control';
      document.querySelector('#hangar').append(other);other.focus();focusCalls.length=0;
    }""")
    scores(3, 5)
    assert page.evaluate('document.activeElement.id==="external-craft-control" && !focusCalls.length')
    # Simulate synchronous focus transfer by a host/blur integration during
    # a real DOM replacement. The outer refresh must never override it.
    zephyr.focus()
    page.evaluate("""() => {
      const host=document.querySelector('#fleet'),replace=host.replaceChildren;
      host.replaceChildren=function(...nodes){
        replace.apply(host,nodes);document.querySelector('#fleet-search').focus();
      };
      const key='bb-the-don-living-garden-v1',value=JSON.stringify({courses:{cairn:3},support:{cairn:2}});
      focusCalls.length=0;
      localStorage.setItem(key,value);
      dispatchEvent(new StorageEvent('storage',{key,newValue:value,storageArea:localStorage}));
      delete host.replaceChildren;
    }""")
    assert page.evaluate('document.activeElement.id==="fleet-search" && focusCalls.length===1')
    page.locator("#fleet-progress").select_option("rings")
    page.locator("#start").focus()
    page.evaluate("focusCalls.length=0")
    page.evaluate("""() => {
      const key='bb-the-don-living-garden-v1',value=JSON.stringify({courses:{cairn:5},support:{cairn:2}});
      localStorage.setItem(key,value);
      dispatchEvent(new StorageEvent('storage',{key,newValue:value,storageArea:localStorage}));
    }""")
    assert page.locator("#fleet-progress").evaluate("(el)=>document.activeElement===el")
    assert page.evaluate("focusCalls") == [["fleet-progress", True]]
    assert page.evaluate("TheDonMobility.snapshot()") is None
    assert not errors, errors
    print(f"{'mobile touch' if mobile else 'desktop keyboard'}: {before}; record update {result}")


def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0),
        functools.partial(Handler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            opts = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROMIUM_EXECUTABLE"):
                opts["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
            browser = p.chromium.launch(**opts)
            for mobile in (False, True):
                context = browser.new_context(viewport={"width": 390 if mobile else 1280, "height": 844 if mobile else 900},
                                              is_mobile=mobile, has_touch=mobile)
                try:
                    run(context, f"http://127.0.0.1:{server.server_port}", mobile)
                finally:
                    context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
