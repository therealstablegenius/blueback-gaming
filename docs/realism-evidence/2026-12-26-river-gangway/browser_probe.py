"""Launch gate for the paired full-page River Run browser tests.
If all launches succeed, run deploy/test-river-run-look.mjs with exact built parent/candidate and PARTS=shots,input,play.
This preflight deliberately does not replace actual play/graphics verification.
"""
import json, os, pathlib
from playwright.sync_api import sync_playwright
out = pathlib.Path(__file__).with_name("browser-launch.json")
results=[]
with sync_playwright() as pw:
    for revision in ("before","after"):
        for profile, viewport in (("desktop",{"width":1366,"height":768}),("touch",{"width":390,"height":844})):
            row={"revision":revision,"profile":profile,"viewport":viewport,"emulated_touch":profile=="touch","launch":False,"play_executed":False}
            try:
                browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE","/usr/bin/chromium"),args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
                try:
                    ctx=browser.new_context(viewport=viewport,has_touch=profile=="touch",is_mobile=profile=="touch")
                    page=ctx.new_page()
                    page.goto("about:blank")
                    row["launch"]=True
                    ctx.close()
                finally:
                    browser.close()
            except Exception as ex: row["error"]=str(ex)
            results.append(row)
out.write_text(json.dumps(results,indent=2)+"\n")
print(json.dumps([{"revision":r["revision"],"profile":r["profile"],"launch":r["launch"],"error":r.get("error","").splitlines()[0] if r.get("error") else ""} for r in results],indent=2))
