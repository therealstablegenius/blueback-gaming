"""Offline real-browser UI regression for Spades and Bid Whist.
Usage: python deploy/test-parlor-card-ui.py --root . --chromium /path/to/chromium --output /tmp/parlor-evidence
No accounts, real actions, network, or game engine state; only mocked frontend render inputs.
"""
import argparse, json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
parser.add_argument("--chromium")
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
public = args.root / "public"
shared = (public / "room.js").read_text()
# Use the real shared DOM card, group and score helpers, without evaluating auth or fetch bootstrapping.
helpers = shared[shared.index("function button(label,fn"):shared.index("window.stagePick=index")]
setup = """
const BB={names:{},text(t,x,c){const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e},button(label,fn,cls){const e=document.createElement('button');e.className=cls;e.textContent=label;e.onclick=fn;return e}};
let sending=false, selection=[];
window.actions=[];window.toggles=[];
"""
harness = """
window.fixture=(game, phase, legal, hand=(game==='spades'?[0,13,2,14,4,15,16,17,26,27,28,39,40]:[0,13,2,14,4,15,16,17,26,27,28,39]))=>{
 document.body.dataset.game=game;
 document.querySelector('h1').textContent=game==='spades'?'Spades':'Bid Whist';
 const area=document.getElementById('game-area'),ctrl=document.getElementById('game-controls');
 area.replaceChildren();ctrl.replaceChildren();selection=[];actions.length=0;toggles.length=0;
 const s={game,phase,legal,hand,scores:[0,0],bags:[0,0],handNo:1,maxHands:6,turn:0,finished:false,trick:phase==='play'?[{seat:3,card:12}]:[],tricks:[0,0,0,0],bids:[3,3,3,3],dealerSeat:1,mode:'up'};
 const render=()=>{area.replaceChildren();ctrl.replaceChildren();ParlorRoom.render({s,p:0,area,ctrl,room:{solo:true},active:true,selection,OPP:()=> 'AI',group,cards,card,score,button,send:a=>actions.push(a),message:()=>{},el:(t,x,c)=>BB.text(t,x,c),toggle:(i)=>{toggles.push(i);selection=selection.includes(i)?selection.filter(v=>v!==i):[...selection,i];render()}})};
 render();
};
"""
html = """<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><body class="room-page"><main id="room-main"><section id="room-play" class="room-shell"><h1></h1><button id="before">Before hand</button><div id="game-area"></div><div id="game-controls"></div><button id="after">After hand</button></section></main></body></html>"""

def run(page, game, label, touch):
    outcomes = {}
    def check(name, condition):
        outcomes[name] = bool(condition)
    legal = [{"type":"play","card":i} for i in [0,2,4]]
    page.evaluate("([g,l])=>fixture(g,'play',l)", [game, legal])
    hand = page.locator(".hand-panel .playing-card")
    count = 13 if game=="spades" else 12
    check("expected hand size", hand.count() == count)
    check("exact legal enabled set", hand.evaluate_all("(a)=>a.map((e,i)=>e.disabled?null:i).filter(x=>x!==null)") == [0,2,4])
    check("muted unavailable cards", page.locator(".hand-panel .muted-card").count() == count-3)
    check("explicit availability guidance", "available" in page.locator(".hand-label").last.inner_text())
    check("names retained", hand.nth(0).get_attribute("aria-label") == "Ace of spades" and hand.nth(1).get_attribute("aria-label") == "Ace of hearts")
    cdp=page.context.new_cdp_session(page)
    root=cdp.send("DOM.getDocument")["root"]["nodeId"]
    def accessibility(selector):
        node=cdp.send("DOM.querySelector",{"nodeId":root,"selector":selector})["nodeId"]
        ax=cdp.send("Accessibility.getPartialAXTree",{"nodeId":node,"fetchRelatives":False})["nodes"][0]
        return (ax["role"]["value"],{p["name"]:p["value"]["value"] for p in ax.get("properties",[])})
    r1,p1=accessibility(".hand-panel .playing-card:nth-child(1)")
    r2,p2=accessibility(".hand-panel .playing-card:nth-child(2)")
    check("native accessibility disabled state",r1=="button" and r2=="button" and p2.get("disabled")==True and not p1.get("disabled",False))
    cdp.detach()

    page.locator("#before").focus()
    page.keyboard.press("Tab")
    first=page.evaluate("document.activeElement.getAttribute('aria-label')")
    page.keyboard.press("Tab")
    second=page.evaluate("document.activeElement.getAttribute('aria-label')")
    check("keyboard skips unavailable cards", [first,second] == ["Ace of spades","3 of spades"])
    page.screenshot(path=str(args.output / f"{game}-{label}.jpg"), type="jpeg", quality=85, full_page=True, animations="disabled")
    page.evaluate("document.querySelectorAll('.hand-panel .playing-card')[1].click()")
    check("unavailable card emits no action", page.evaluate("actions.length") == 0)
    hand.nth(2).focus()
    page.keyboard.press("Enter")
    check("keyboard sends exact legal card",page.evaluate("actions") == [{"type":"play","card":2}])
    (hand.nth(4).tap() if touch else hand.nth(4).click())
    check("pointer sends exact legal card",page.evaluate("actions")[-1] == {"type":"play","card":4})
    check("no horizontal overflow", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    bounds=hand.nth(0).bounding_box()
    page.evaluate("([g,l])=>fixture(g,'play',l,[0,1,2])", [game,[{"type":"play","card":i} for i in range(3)]])
    check("all legal remains fully enabled",page.locator(".hand-panel .playing-card:not(:disabled)").count()==3 and page.locator(".muted-card").count()==0)
    page.evaluate("g=>fixture(g,'play',[])",game)
    check("waiting hand disabled",page.locator(".hand-panel .playing-card:not(:disabled)").count()==0)
    page.evaluate("g=>fixture(g,'bid',[{type:'bid',bid:3,books:3,mode:'up'}])",game)
    check("bid phase hand remains disabled",page.locator(".hand-panel .playing-card:not(:disabled)").count()==0)
    if game=="spades":
        page.get_by_label("Your bid").select_option("3")
        page.get_by_role("button",name="Bid",exact=True).click()
        check("Spades bid unaffected",page.evaluate("actions")==[{"type":"bid","bid":3}])
    else:
        page.get_by_label("Books").select_option("5")
        page.get_by_label("Direction").select_option("down")
        page.get_by_role("button",name="Bid",exact=True).click()
        check("Whist bid unaffected",page.evaluate("actions")==[{"type":"bid","books":5,"mode":"down"}])
        page.evaluate("()=>fixture('bid-whist','kitty',[{type:'discard',trump:0}],Array.from({length:18},(_,i)=>i))")
        check("kitty 18 cards enabled",page.locator(".hand-panel .playing-card:not(:disabled)").count()==18)
        discard=page.get_by_role("button",name="Discard six · name trump")
        check("discard disabled until six chosen",discard.is_disabled())
        for i in range(6): page.locator(".hand-panel .playing-card").nth(i).click()
        check("six selected; exact discard enabled",page.locator(".hand-panel .selected").count()==6 and discard.is_enabled())
        page.get_by_label("Trump suit").select_option("1")
        discard.click()
        check("kitty action unchanged",page.evaluate("actions")==[{"type":"discard","cards":[0,1,2,3,4,5],"trump":1}])
    return {"game":game,"viewport":label,"card_css_px":[bounds["width"],bounds["height"]],"checks":outcomes,"passed":sum(outcomes.values()),"total":len(outcomes)}

results=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
    version=b.version
    for label,w,h,touch in [("desktop",1280,720,False),("phone",390,844,True)]:
        ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion="reduce")
        page=ctx.new_page()
        page.route("**/*",lambda route:route.abort())
        for game in ["spades","bid-whist"]:
            page.set_content(html)
            for css in ["lobby.css","room.css"]: page.add_style_tag(content=(public/css).read_text())
            page.add_script_tag(content=setup+helpers)
            page.add_script_tag(content=(public/"parlor-room.js").read_text())
            page.add_script_tag(content=harness)
            results.append(run(page,game,label,touch))
            page.close()
            page=ctx.new_page()
            page.route("**/*",lambda route:route.abort())
        ctx.close()
    b.close()
report={"browser":version,"method":"offline fixture, real Chromium DOM, CSS, keyboard, pointer/touch; reduced motion; no GPU or network measurement","results":results}
(args.output/"results.json").write_text(json.dumps(report,indent=2)+"\n")
for r in results: print(r["game"],r["viewport"],f"{r['passed']}/{r['total']}",[k for k,v in r["checks"].items() if not v],r["card_css_px"])
raise SystemExit(0 if all(r["passed"]==r["total"] for r in results) else 1)
