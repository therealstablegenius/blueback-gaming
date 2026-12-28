"""Loopback-only desktop and portrait software-WebGL controller menu tests.

Synthetic standard-layout controller edges; never claims physical hardware.
Run from a static fixture with the repository's built Three.js/game-input.
"""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("THE_DON_BASE_URL", "http://127.0.0.1:8765/the-don/index.html")
INIT = """() => {
 const pad={connected:true,mapping:'standard',index:0,id:'Menu test gamepad',axes:[0,0,0,0],
 buttons:Array.from({length:16},(_,i)=>({pressed:i===0,value:Number(i===0)}))};
 window.menuTestPad=pad;
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
}"""
def next_frames(page, buttons):
    page.evaluate("""async buttons=>{
        const p=window.menuTestPad;p.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed)});
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }""", buttons)

def press(page, *buttons):
    next_frames(page, list(buttons))
    next_frames(page, [])

def focus(page, root, selector):
    """Move focus using only D-pad edges, wrap in the shorter direction."""
    focus_state = """({root,selector})=>{
      const r=document.querySelector(root);
      const a=[...r.querySelectorAll('button,select,a[href]')].filter(e=>!e.disabled&&
        e.getAttribute('aria-disabled')!=='true'&&e.tabIndex>=0&&!e.closest('[hidden],[inert]')&&e.getClientRects().length);
      return {current:a.indexOf(document.activeElement),target:a.indexOf(r.querySelector(selector)),size:a.length};
    }"""
    for _ in range(140):
        s=page.evaluate(focus_state, {"root":root,"selector":selector})
        assert s["target"]>=0, (root,selector,s)
        if s["current"]==s["target"]:
            return
        forward=(s["target"]-s["current"])%s["size"]
        backward=(s["current"]-s["target"])%s["size"]
        press(page, 13 if s["current"]<0 or forward<=backward else 12)
    raise AssertionError((root,selector,"controller failed to focus"))

def choose(page, root, selector, value):
    focus(page,root,selector)
    for _ in range(60):
        s=page.locator(selector).evaluate("""(e,v)=>({actual:e.value,index:e.selectedIndex,target:[...e.options].findIndex(o=>o.value===v)})""",value)
        assert s["target"]>=0
        if s["actual"]==value:
            return
        press(page,15 if s["target"]>s["index"] else 14)
    raise AssertionError((selector,value))

def case(browser, mobile, role, chapter, utility):
    context=browser.new_context(viewport={"width":390,"height":844} if mobile else {"width":1366,"height":768},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    page=context.new_page()
    page.add_init_script("("+INIT+")()")
    errors=[]
    page.on("pageerror", lambda error:errors.append(str(error)))
    page.goto(BASE,wait_until="domcontentloaded")
    page.bring_to_front()
    expect(page.locator("body")).to_have_attribute("data-ready","true",timeout=30000)
    expect(page.locator("#home .menu-pad-help")).to_contain_text("Release controller",timeout=10000)
    # A already held when connected must not navigate or equip anything.
    assert page.evaluate("TheDon.snapshot().screen")=="home"
    next_frames(page,[])
    expect(page.locator("#home .menu-pad-help")).to_contain_text("moves focus")
    focus(page,"#home","#play-"+role)
    press(page,0)
    expect(page.locator("#play-"+role)).to_have_attribute("aria-pressed","true")
    focus(page,"#home","#choose")
    next_frames(page,[0])
    expect(page.locator("#catalog")).to_be_visible()
    next_frames(page,[0])
    assert page.evaluate("TheDon.snapshot().screen")=="catalog"
    next_frames(page,[])
    focus(page,"#catalog",f"#episode-grid button:nth-child({chapter})")
    press(page,0)
    expect(page.locator("#briefing")).to_be_visible()
    expect(page.locator("#briefing > .panel > .menu-pad-help")).to_contain_text("moves focus")
    choose(page,"#briefing","#utility-select",utility)
    assert page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-loadout-v1'))")[role]==utility
    focus(page,"#briefing","#utility-preview")
    press(page,0)
    preview=page.locator("#asset-preview")
    expect(preview).to_have_attribute("data-preview-state","ready")
    expect(preview).to_have_attribute("data-model-id",utility)
    assert page.locator("#preview-canvas canvas").count()==1
    focus(page,"#asset-preview","#preview-turn")
    press(page,0)
    expect(preview).to_have_attribute("data-rotation","45")
    focus(page,"#asset-preview","#preview-turn-reverse")
    press(page,0)
    expect(preview).to_have_attribute("data-rotation","0")
    focus(page,"#asset-preview","#preview-turn-reverse")
    press(page,0)
    expect(preview).to_have_attribute("data-rotation","315")
    focus(page,"#asset-preview","#preview-turn-reset")
    press(page,0)
    expect(preview).to_have_attribute("data-rotation","0")
    focus(page,"#asset-preview","#preview-quality")
    press(page,0)
    expect(preview).to_have_attribute("data-lod","low")
    high_low=int(preview.get_attribute("data-triangles"))
    assert high_low>0
    # Back beats A, restores opener, and cannot cascade while held.
    next_frames(page,[1,0])
    expect(preview).to_be_hidden()
    next_frames(page,[1,0])
    expect(page.locator("#briefing")).to_be_visible()
    next_frames(page,[])
    assert page.locator("#preview-canvas canvas").count()==0
    assert page.evaluate("document.activeElement.id")=="utility-preview"
    focus(page,"#briefing","#equipment-toggle")
    press(page,0)
    expect(page.locator("#equipment-controls")).to_be_visible()
    # Shoulder buttons jump between visible equipment domains without
    # activating an equip/link/preview action or changing the saved loadout.
    expect(page.locator("#briefing > .panel > .menu-pad-help")).to_contain_text("LB/RB jumps")
    visible_groups = page.evaluate("""() => [...document.querySelectorAll('#equipment-catalog section:not([hidden])')].map(s=>s.querySelector('h4').textContent)""")
    assert len(visible_groups)==12,visible_groups
    current_group = lambda:page.evaluate("document.activeElement.closest('#equipment-catalog section')?.querySelector('h4').textContent || null")
    initial_choice = page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")
    press(page,5)
    assert current_group()==visible_groups[0],current_group()
    next_frames(page,[5])
    assert current_group()==visible_groups[1],current_group()
    next_frames(page,[5])
    assert current_group()==visible_groups[1],current_group()
    next_frames(page,[])
    press(page,4)
    assert current_group()==visible_groups[0],current_group()
    press(page,4,0)
    assert current_group()==visible_groups[-1],current_group()
    press(page,4,5,0)
    assert current_group()==visible_groups[-1],current_group()
    assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==initial_choice
    expect(preview).to_be_hidden()
    assert page.evaluate("TheDon.snapshot().screen")=="briefing"
    choose(page,"#briefing","#equipment-filter","concept")
    choose(page,"#briefing","#equipment-domain","Protection")
    expect(page.locator("#equipment-results")).to_have_text("2 of 58 equipment entries")
    assert page.locator("#equipment-catalog [data-asset-id]:visible").evaluate_all("(rows)=>rows.map(row=>row.dataset.assetId)") == ["veil-vest", "dune-mask"]
    press(page,5)
    assert current_group()=="Protection"
    press(page,4)
    assert current_group()=="Protection"
    # An empty result set disables domain jumps and keeps focus on filter.
    page.locator("#equipment-search").fill("no-catalog-result")
    # Switching from touch/keyboard search to the gamepad should resume
    # beside the search field, not restart at the top of the briefing.
    assert page.evaluate("document.activeElement.id")=="equipment-search"
    press(page,13)
    assert page.evaluate("document.activeElement.id")=="equipment-filter"
    page.locator("#equipment-search").focus()
    press(page,15,0)  # directional edge beats A; no option or equip is activated
    assert page.evaluate("document.activeElement.id")=="equipment-filter"
    assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==initial_choice
    choose(page,"#briefing","#equipment-domain","Protection")
    press(page,5)
    assert page.evaluate("document.activeElement.id")=="equipment-domain"
    expect(page.locator("#equipment-results")).to_contain_text("No equipment matches")
    page.locator("#equipment-search").fill("")
    expect(page.locator("#equipment-results")).to_have_text("2 of 58 equipment entries")
    assert page.locator("#equipment-catalog [data-asset-id]:visible").evaluate_all("(rows)=>rows.map(row=>row.dataset.assetId)") == ["veil-vest", "dune-mask"]
    focus(page,"#briefing",'[data-preview="veil-vest"]')
    press(page,0)
    expect(preview).to_have_attribute("data-model-id","veil-vest")
    assert page.evaluate("document.activeElement.id")=="preview-title"
    press(page,5)
    assert page.evaluate("document.activeElement.id")=="preview-title"
    expect(preview).to_have_attribute("data-rotation","0")
    press(page,1)
    expect(preview).to_be_hidden()
    next_frames(page,[1])
    expect(page.locator("#equipment-controls")).to_be_hidden()
    next_frames(page,[1])
    expect(page.locator("#briefing")).to_be_visible()
    next_frames(page,[])
    assert page.evaluate("document.activeElement.id")=="equipment-toggle"
    # Controller disconnect and hot reconnect require a neutral press.
    page.evaluate("window.menuTestPad.connected=false")
    next_frames(page,[])
    expect(page.locator("#briefing > .panel > .menu-pad-help")).to_have_count(0)
    # Set the held A and reconnection atomically. Two separate evaluate
    # calls allow a slow browser to poll a neutral controller between them.
    page.evaluate("""() => {
      const p=window.menuTestPad;p.buttons.forEach((b,i)=>{b.pressed=i===0;b.value=Number(i===0)});
      p.connected=true;
    }""")
    next_frames(page,[0])
    expect(page.locator("#briefing > .panel > .menu-pad-help")).to_contain_text("Release controller")
    expect(page.locator("#equipment-controls")).to_be_hidden()
    next_frames(page,[])
    focus(page,"#briefing","#launch")
    next_frames(page,[0])
    page.wait_for_function("TheDon.snapshot()?.screen==='playing'")
    next_frames(page,[0])
    snapshot=page.evaluate("TheDon.snapshot()")
    assert (snapshot["mode"],snapshot["episode"],snapshot["utility"]["id"])==(role,chapter,utility),snapshot
    assert snapshot["utility"]["charges"]==2,snapshot["utility"]
    assert page.locator(".menu-pad-help").count()==0
    next_frames(page,[])
    # Existing in-game X/square action must still work after controller launch.
    press(page,2)
    page.wait_for_function("TheDon.snapshot().utility.charges===1")
    assert not errors,errors
    print(f"{'portrait touch viewport' if mobile else 'desktop'} {role} ep{chapter}: controller role/episode, equip {utility}, PBR reduced {high_low} triangles, filters, domain jumps, back/neutral/disconnect, deploy and X utility; zero page errors",flush=True)
    context.close()

if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,
           headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        try:
            case(browser,False,"don",9,"bridge-guard")
            case(browser,True,"ally",4,"caretaker")
        finally:
            browser.close()
