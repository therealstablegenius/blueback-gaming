"""Synthetic local controls only. Load actual DOM, styles and room code. No live network."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path('public')
html=re.sub(r'<script\b[^>]*>.*?</script>', '', (root/'room.html').read_text(),flags=re.S|re.I)
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for mobile in [False,True]:
        ctx=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844},has_touch=mobile,is_mobile=mobile,service_workers='block')
        page=ctx.new_page()
        def serve(r):
            path=r.request.url.split('?')[0].split('/')[-1]
            if path=='room':return r.fulfill(body=html,content_type='text/html')
            if path in ['lobby.css','room.css','stage.css','ez-checkin.css']:return r.fulfill(path=str(root/path),content_type='text/css')
            r.abort()
        page.route('**/*',serve)
        page.goto('http://127.0.0.1:3333/room?game=pitty-pat')
        page.evaluate("""()=>{window.BB={auth:()=>({}),names:{'pitty-pat':'Pitty Pat'},text:(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;n.className=cls||'';return n},button:(text,fn,cls)=>{const n=BB.text('button',text,cls);n.onclick=fn;return n}}}""")
        page.add_script_tag(content=(root/'room.js').read_text()+"""
        window.deal=(upcard)=>{selection=[];room={game:'pitty-pat',id:'practice',players:['A','B'],seat:0,status:'active',solo:true,state:{hand:[12,13,40],turn:0,stockCount:3,opponentCount:3,upcard,phase:'draw'}};render()};""")
        page.evaluate('deal(0)')
        stock=page.get_by_role('button',name='Turn stock card',exact=True)
        pair=page.get_by_role('button',name='Match selected rank',exact=True)
        assert stock.is_disabled() and pair.is_disabled()
        for card,ok in [('King of spades',False),('Ace of hearts',True)]:
            target=page.get_by_role('button',name=card,exact=True)
            target.tap() if mobile else target.click()
            assert pair.is_enabled()==ok and stock.is_disabled()
        page.evaluate('deal(7)')
        assert stock.is_enabled() and pair.is_disabled()
        print('PITTY_DOM_PASS',mobile,flush=True)
        ctx.close()
    browser.close()
