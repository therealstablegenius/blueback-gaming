"""Actual isolated Three.js PBR/LOD render verification; software GPU, not a frame-rate benchmark."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
SCREENSHOTS=os.getenv('THE_DON_SCREENSHOT_DIR')
# Comma-separated subset for quick art regression; unset runs the full matrix.
MODEL_FILTER=set(filter(None,os.getenv('THE_DON_MODEL_ID','').split(',')))
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,options in [('desktop',dict(viewport={'width':1366,'height':768})),('mobile',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2))]:
        if os.getenv('THE_DON_MODEL_VIEWPORT') not in (None,label):continue
        ctx=browser.new_context(**options);page=ctx.new_page();errors=[]
        page.on('pageerror', lambda e:errors.append(str(e)))
        # A virtual standard gamepad tests the existing GamepadInput poll/mapping code, not a physical controller.
        page.add_init_script("""window.testPad={connected:true,id:'Synthetic standard gamepad',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}; Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page.goto(URL,wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#continue').click()
        page.locator('#utility-select').select_option('iris')
        # Keyboard entry/exit for the selected-model trigger; preview is
        # nonmodal and returns focus to the exact button on explicit dismissal.
        selected=page.locator('#utility-preview')
        selected.press('Enter')
        page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='iris'")
        assert selected.get_attribute('aria-expanded')=='true'
        assert page.evaluate("document.activeElement.id==='preview-title'")
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.id==='preview-close'")
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.id==='preview-turn-reverse'")
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.id==='preview-turn'")
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.id==='preview-turn-reset'")
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.id==='preview-quality'")
        page.keyboard.press('Escape')
        assert page.locator('#asset-preview').is_hidden()
        assert selected.get_attribute('aria-expanded')=='false'
        assert page.evaluate("document.activeElement.id==='utility-preview'")
        page.locator('#equipment-toggle').click()
        model_ids=page.locator('#equipment-catalog [data-preview]').evaluate_all("(nodes)=>nodes.map(n=>n.dataset.preview)")
        assert len(model_ids)==58
        names=page.locator('#equipment-catalog [data-preview]').evaluate_all("(nodes)=>nodes.map(n=>n.getAttribute('aria-label'))")
        assert len(set(names))==58 and all(names)
        # Switch objects without closing the turntable: one canvas/context,
        # new identity, reset LOD, and graceful interruption/recovery.
        preview=page.locator('#asset-preview')
        page.locator('[data-preview=iris]').click()
        page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='iris'")
        page.evaluate("window.previewFixtureCanvas=document.querySelector('#preview-canvas canvas')")
        page.locator('#preview-quality').click()
        page.locator('[data-preview=cairn]').click()
        page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='cairn'")
        assert page.evaluate("window.previewFixtureCanvas===document.querySelector('#preview-canvas canvas')")
        assert preview.get_attribute('data-lod')=='high'
        assert preview.get_attribute('data-preview-state')=='ready'
        assert page.locator('[data-preview=iris]').get_attribute('aria-expanded')=='false'
        assert page.locator('[data-preview=cairn]').get_attribute('aria-expanded')=='true'
        assert page.evaluate("document.activeElement.id==='preview-title'")
        # Actual extension-driven context loss, when supported by this browser.
        page.locator('#preview-quality').focus()
        has_extension=page.evaluate("""()=>{
            const gl=window.previewFixtureCanvas.getContext('webgl2');
            window.previewFixtureLoss=gl?.getExtension('WEBGL_lose_context');
            if(!window.previewFixtureLoss)return false;
            window.previewFixtureLoss.loseContext();return true;
        }""")
        if has_extension:
            page.wait_for_function("document.getElementById('asset-preview').dataset.previewState==='context-lost'")
            assert preview.get_attribute('data-triangles') is None
            assert page.locator('#preview-turn').is_disabled() and page.locator('#preview-quality').is_disabled()
            assert page.evaluate("document.activeElement.id==='preview-title'")
            page.locator('[data-preview=mender]').click()
            assert preview.get_attribute('data-preview-state')=='context-lost'
            page.evaluate("window.previewFixtureLoss.restoreContext()")
            page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='mender'",timeout=30000)
            assert page.evaluate("window.previewFixtureCanvas===document.querySelector('#preview-canvas canvas')")
            assert preview.get_attribute('data-preview-state')=='ready'
            assert page.locator('#preview-turn').is_enabled()
        page.locator('#preview-close').click()
        assert page.locator('#preview-canvas canvas').count()==0
        assert preview.get_attribute('data-preview-state') is None
        expected_opener='mender' if has_extension else 'cairn'
        assert page.evaluate("id=>document.activeElement.dataset.preview===id",expected_opener)
        assert page.locator('[data-preview='+expected_opener+']').get_attribute('aria-expanded')=='false'
        # Filtering closes a preview without pulling focus away from search.
        page.locator('[data-preview=iris]').press('Enter')
        search=page.locator('#equipment-search')
        search.fill('cairn')
        assert preview.is_hidden()
        assert page.evaluate("document.activeElement.id==='equipment-search'")
        assert page.locator('[data-preview=iris]').get_attribute('aria-expanded')=='false'
        page.locator('#equipment-clear').click()
        assert page.evaluate("document.activeElement.id==='equipment-search'")
        page.evaluate("delete window.previewFixtureCanvas;delete window.previewFixtureLoss")
        print(json.dumps({'viewport':label,'preview_canvas_reused':True,'actual_context_loss_restore':has_extension}),flush=True)
        checked=model_ids if label=='desktop' else ['lumen-pulse','aegis-field','iris','glyph','supply','cairn','wren','zephyr','silt','mosaic','deepwatch','spark','shieldkart','puffer','veil-vest','dune-mask','medsling','float','relay-tower','storybox','field-grid','shelter','lightbridge','triage','trace-gloves','sable-kit','bridge-guard','caretaker','roadrunner','tideway','breakwater','bluehaven']
        for id in checked:
            if MODEL_FILTER and id not in MODEL_FILTER:continue
            if id in ['lumen-pulse','aegis-field']:
                row=page.locator('[data-asset-id='+id+']')
                assert row.get_attribute('data-readiness')=='baseline'
                assert row.locator('[data-equip],[data-vehicle]').count()==0
            if id in ['veil-vest','dune-mask','lightbridge']:
                row=page.locator('[data-asset-id='+id+']')
                assert row.get_attribute('data-readiness')=='concept'
                assert row.locator('[data-equip],[data-vehicle]').count()==0
            if id in ['trace-gloves','sable-kit']:
                row=page.locator('[data-asset-id='+id+']')
                assert row.get_attribute('data-readiness')=='utility'
                assert row.locator('[data-equip]').count()==1
            page.locator('[data-preview='+id+']').click()
            preview=page.locator('#asset-preview')
            page.wait_for_function("id=>document.getElementById('asset-preview').dataset.modelId===id",arg=id,timeout=30000)
            assert page.locator('#preview-canvas canvas').count()==1
            high=int(preview.get_attribute('data-triangles'));high_draws=int(preview.get_attribute('data-draws'))
            assert high>0 and high_draws>0
            if SCREENSHOTS and id in ['lumen-pulse','aegis-field','iris','glyph','supply','cairn','wren','zephyr','silt','mosaic','deepwatch','spark','shieldkart','puffer','veil-vest','dune-mask','medsling','float','relay-tower','storybox','field-grid','shelter','lightbridge','triage','trace-gloves','sable-kit','bridge-guard','caretaker','roadrunner','tideway','breakwater','bluehaven']:
                Path(SCREENSHOTS).mkdir(parents=True,exist_ok=True)
                page.locator('#asset-preview').screenshot(path=str(Path(SCREENSHOTS)/f'{label}-{id}.png'),timeout=30000)
            page.locator('#preview-turn').click()
            page.locator('#preview-quality').click()
            low=int(preview.get_attribute('data-triangles'));low_draws=int(preview.get_attribute('data-draws'))
            assert preview.get_attribute('data-lod')=='low' and 0<low<high and 0<low_draws<=high_draws,(id,high,low,high_draws,low_draws)
            if id in ['veil-vest','dune-mask','trace-gloves','sable-kit','lightbridge']:
                # Protective/support/engineering concept upgrades must remain inspectable from
                # behind on small screens and preserve the low/high angle.
                # Capture the real rear view when screenshot output is enabled.
                assert (high,low)=={'veil-vest':(392,240),'dune-mask':(756,236),'trace-gloves':(336,216),'sable-kit':(404,152),'lightbridge':(432,300)}[id]
                for _ in range(3):page.locator('#preview-turn').click()
                assert preview.get_attribute('data-rotation')=='180'
                assert preview.get_attribute('data-preview-state')=='ready'
                if SCREENSHOTS:
                    page.locator('#asset-preview').screenshot(path=str(Path(SCREENSHOTS)/f'{label}-{id}-rear-reduced.png'),timeout=30000)
                page.locator('#preview-quality').click()
                assert preview.get_attribute('data-lod')=='high' and preview.get_attribute('data-rotation')=='180'
                assert int(preview.get_attribute('data-triangles'))==high
                if SCREENSHOTS:
                    page.locator('#asset-preview').screenshot(path=str(Path(SCREENSHOTS)/f'{label}-{id}-rear-detailed.png'),timeout=30000)
            print(json.dumps({'viewport':label,'model':id,'high_triangles':high,'low_triangles':low,'high_draws':high_draws,'low_draws':low_draws}),flush=True)
            page.locator('#preview-close').click()
            assert page.locator('#preview-canvas canvas').count()==0
        page.locator('#equipment-toggle').click()
        page.locator('#launch').click()
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        # Wait for module/controller initialization before raising the virtual button.
        page.wait_for_timeout(400)
        page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        page.wait_for_function("TheDon.snapshot().utility.charges===2",timeout=15000)
        page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        assert page.locator('#utility-guide').inner_text()
        assert not errors,errors
        print(json.dumps({'viewport':label,'synthetic_controller_X':True,'page_errors':errors}),flush=True)
        ctx.close()
    browser.close()

