"""Verify direct card-to-card Solitaire moves against a disposable local table."""
import os
import re
from pathlib import Path
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const store=openStore(),core=new MachineCore(store);
const fetch=core.fetch.bind(core);
core.fetch=async request=>{
  const response=await fetch(request);
  if(request.method!=='POST'||new URL(request.url).pathname!=='/casino/rooms'||response.status!==201)return response;
  const room=await response.clone().json();
  if(room.game!=='solitaire'||!room.solo)return response;
  // A complete, unique 52-card deal: five of hearts can move directly onto six of spades.
  // Fixture is applied only to this in-memory test server, after normal guest/table creation.
  const deck=[17,...Array.from({length:52},(_,i)=>i).filter(i=>i!==17&&i!==5)];
  deck.splice(2,0,5);
  const deal=()=>{const cards=[...deck],tableau=Array.from({length:7},(_,i)=>({cards:cards.splice(0,i+1),open:1}));
    return {tableau,stock:cards,waste:[],foundations:[[],[],[],[]],redeals:0,moves:0}};
  const state={game:'solitaire',boards:[deal(),deal()],finished:false,message:'Same shuffle, separate boards.'};
  store.exec('UPDATE arcade_rooms SET state=? WHERE id=?',JSON.stringify(state),room.id);
  const view=await fetch(new Request(new URL('/casino/rooms/'+room.id,request.url),{headers:request.headers}));
  if(!view.ok)throw Error('Unable to read local fixture');
  return new Response(await view.text(),{status:201,headers:response.headers});
};
const server=localServer(core,{assetsDir:'dist-casino'});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""


def check(browser, origin):
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    legacy = os.getenv("BASELINE_ROOM_JS")
    for width, height in [(320, 640), (390, 844), (1280, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                has_touch=True, is_mobile=width < 500,
                                service_workers="block", reduced_motion="reduce")
        page.set_default_timeout(10000)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
        if legacy:
            page.route(origin + "/room.js*", lambda r: r.fulfill(
                path=legacy, content_type="text/javascript"))
        try:
            page.goto(origin + "/room?game=solitaire", wait_until="domcontentloaded")
            page.locator("#solo-table").tap()
            expect(page.locator("#room-play")).to_be_visible(timeout=20000)
            tableau = page.locator(".tableau")
            source = tableau.get_by_role("button", name="5 of hearts", exact=True)
            destination = tableau.get_by_role("button", name="6 of spades", exact=True)
            source.tap()
            # The old UI merely selected the destination card again.
            expect(destination).to_have_class(re.compile(r"\bsol-legal\b"))
            with page.expect_response(lambda r: "/action" in r.url and r.request.method == "POST") as action:
                destination.tap()
            assert action.value.ok, action.value.status
            assert action.value.request.post_data_json["action"] == {
                "type": "move", "from": "t0", "index": 0, "to": "t1"}
            expect(tableau.locator(".tableau-col").nth(0).locator(".sol-empty")).to_be_visible()
            expect(tableau.locator(".tableau-col").nth(1).locator(".playing-card").last).to_have_attribute(
                "aria-label", "5 of hearts")
            page.reload(wait_until="domcontentloaded")
            expect(page.locator("#room-play")).to_be_visible(timeout=20000)
            expect(tableau.locator(".tableau-col").nth(1).locator(".playing-card").last).to_have_attribute(
                "aria-label", "5 of hearts")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), "Page overflows"
            print(f"{width}x{height} · direct tap accepted, restored after reload, layout fits", flush=True)
        finally:
            page.close()


if __name__ == "__main__":
    if not (ROOT / "dist-casino/build.json").exists():
        raise SystemExit("Run npm run build:casino first")
    with subprocess.Popen(["node", "--input-type=module", "-e", SERVER], cwd=ROOT,
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            url = server.stdout.readline().strip()
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                try:
                    check(browser, url)
                finally:
                    browser.close()
        finally:
            server.terminate()
