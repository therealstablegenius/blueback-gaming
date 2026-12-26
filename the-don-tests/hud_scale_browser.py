"""Browser integration: software WebGL, virtual pad, stub speech/clipboard/X; actual GLTF and PNG."""
import os,json,struct,sys,base64,time
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
def metric_fixture(compressed=False, textured=False):
 # A genuine binary GLB with all geometry embedded: no data: URI or remote resources.
 binary=struct.pack('<9f',0,0,0,1,0,0,0,2,0)
 gltf={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0}}]}],'buffers':[{'byteLength':len(binary)}],'bufferViews':[{'buffer':0,'byteLength':len(binary)}],'accessors':[{'bufferView':0,'componentType':5126,'count':3,'type':'VEC3','min':[0,0,0],'max':[1,2,0]}]}
 if compressed:
  # Same original triangle, encoded locally with the pinned Three.js Draco encoder.
  binary=base64.b64decode('RFJBQ08CAgEBAAAAAwEAAQAAAQf/AREB/wAAAQAJAwAAAgEBAQAPB1UVK60qA/Vvgf8/AAAA/P8BAACAAAAAAAD/PwAAAAAAAAAAAAAAAAAAAAAAQA4=')
  gltf['extensionsUsed']=gltf['extensionsRequired']=['KHR_draco_mesh_compression']
  gltf['meshes'][0]['primitives'][0]['extensions']={'KHR_draco_mesh_compression':{'bufferView':0,'attributes':{'POSITION':0}}}
  gltf['accessors'][0].pop('bufferView')
  gltf['buffers'][0]['byteLength']=gltf['bufferViews'][0]['byteLength']=len(binary)
  binary+=b'\x00'*((-len(binary))%4)
 if textured:
  # Original one-pixel RGBA KTX2 written with the pinned KTX parser's writer.
  # An embedded bufferView forces GLTFLoader -> blob URL -> KTX2Loader under CSP.
  tex=base64.b64decode('q0tUWCAyMLsNChoKJQAAAAEAAAABAAAAAQAAAAAAAAAAAAAAAQAAAAEAAAAAAAAAaAAAAFwAAADEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADEAAAAAAAAAAQAAAAAAAAABAAAAAAAAABcAAAAAAAAAAIAWAABAQEAAAAAAAQAAAAAAAAAAAAHAAAAAAAAAAAA/wAAAAgABwEAAAAAAAAAAP8AAAAQAAcCAAAAAAAAAAD/AAAAGAAHDwAAAAAAAAAA/wAAACCg3P8=')
  uv=struct.pack('<6f',0,0,1,0,0,1);off=len(binary);binary+=uv
  gltf['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(uv)})
  gltf['accessors'].append({'bufferView':1,'componentType':5126,'count':3,'type':'VEC2'})
  off=len(binary);binary+=tex;gltf['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(tex)})
  gltf['images']=[{'bufferView':2,'mimeType':'image/ktx2'}];gltf['textures']=[{'extensions':{'KHR_texture_basisu':{'source':0}}}];gltf['materials']=[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0}}}]
  gltf['extensionsUsed']=gltf['extensionsRequired']=['KHR_texture_basisu'];gltf['meshes'][0]['primitives'][0]['attributes']['TEXCOORD_0']=1;gltf['meshes'][0]['primitives'][0]['material']=0
  gltf['buffers'][0]['byteLength']=len(binary)
 chunk=json.dumps(gltf,separators=(',',':')).encode();chunk+=b' '*((-len(chunk))%4)
 return struct.pack('<4sII',b'glTF',2,12+8+len(chunk)+8+len(binary))+struct.pack('<I4s',len(chunk),b'JSON')+chunk+struct.pack('<I4s',len(binary),b'BIN\x00')+binary
if len(sys.argv)==3 and sys.argv[1]=='--prepare':
 dest=Path(sys.argv[2])/'the-don'/'asset-loaders'/'test-metric.glb';dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(metric_fixture());dest.with_name('test-metric-draco.glb').write_bytes(metric_fixture(True));dest.with_name('test-metric-ktx2.glb').write_bytes(metric_fixture(textured=True));sys.exit(0)
INIT="""window.spoken=[];window.shareUrl='';window.copied='';
Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>spoken.push(u.text),cancel:()=>{}}});
window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t}}});
window.open=(u)=>{window.shareUrl=u};
window.virtualPad={buttons:[],axes:[0,0]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[{index:0,id:'Virtual test',mapping:'standard',connected:true,axes:virtualPad.axes,buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:virtualPad.buttons.includes(i)?1:0}))}]});
"""
def wait(page,expr,arg=None,timeout=30000):
 end=time.monotonic()+timeout/1000
 while time.monotonic()<end:
  if page.evaluate(expr,arg):return
  page.wait_for_timeout(50)
 raise AssertionError('Timed out: '+expr)
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':1000,'height':650},accept_downloads=True);page=ctx.new_page();page.add_init_script(INIT);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(URL+'?vehicle=solstice');wait(page,"()=>document.body.dataset.ready==='true'")
 # Exercise actual bundled GLTF parser with tiny locally served binary GLB, not an external avatar.
 result=page.evaluate("""async()=>{const T=await import('/casino-floor/three.module.js');const {createFullScaleAssetLoader}=await import('/the-don/FullScaleAssetLoader.js');const renderer=new T.WebGLRenderer();const loader=createFullScaleAssetLoader(renderer);
 const asset=await loader.loadMetricAsset('/the-don/asset-loaders/test-metric.glb');const compressed=await loader.loadMetricAsset('/the-don/asset-loaders/test-metric-draco.glb');const textured=await loader.loadMetricAsset('/the-don/asset-loaders/test-metric-ktx2.glb');let textureWidth=0;textured.scene.traverse(o=>{if(o.isMesh)textureWidth=o.material.map?.image?.width||0});const files=await Promise.all(['draco/draco_decoder.wasm','basis/basis_transcoder.wasm'].map(async f=>(await fetch('/the-don/asset-loaders/'+f)).ok));const x=asset.dimensions.x,y=asset.dimensions.y;loader.dispose();renderer.dispose();renderer.forceContextLoss();return {x,y,dracoHeight:compressed.dimensions.y,textureWidth,files};}""")
 assert abs(result['y']-1.82)<.001 and abs(result['dracoHeight']-1.82)<.001 and result['textureWidth']==1 and all(result['files']),result
 print('GLTF parser and decoder resources:',result,flush=True)
 page.locator('#quality').select_option('reduced');page.locator('#role').select_option('don');page.locator('#start').click()
 wait(page,"()=>TheDonMobility.snapshot()?.status==='playing' && document.getElementById('controller-status').textContent==='Controller ready'")
 assert 'COMMAND COMMS' in page.locator('#comms-sender').inner_text()
 assert 'Systems are tremendous' in page.locator('#comms-text').inner_text()
 assert page.evaluate("spoken.length")>=1
 page.locator('#btn-toggle-voice').click();assert page.locator('#btn-toggle-voice').get_attribute('aria-pressed')=='false'
 page.locator('#btn-toggle-voice').click();assert page.locator('#btn-toggle-voice').get_attribute('aria-pressed')=='true'
 page.locator('#camera').click();g=page.evaluate('TheDonMobility.graphics()')
 assert g['player']['pilotHeightM']==1.82 and g['player']['dimensionsM']['z']==11 and g['camera']['mode']=='chase',g
 before=g['player']['pilotPose']['steering'];page.keyboard.down('ArrowRight')
 wait(page,"before=>TheDonMobility.graphics().player.pilotPose.steering.some((v,i)=>Math.abs(v-before[i])>.02)",arg=before)
 page.keyboard.up('ArrowRight');page.keyboard.down('Equal')
 wait(page,"()=>TheDonMobility.snapshot().throttle>.95");page.keyboard.up('Equal')
 wait(page,"()=>TheDonMobility.snapshot().status==='complete'",timeout=120000)
 card=page.locator('#op-complete-card');assert card.is_visible();summary=page.evaluate('TheDonMobility.rank()');assert summary['totalGates']==5 and summary['formattedTime']
 assert page.locator('#result-comms').is_visible();assert page.evaluate('document.activeElement.id')=='btn-share-x'
 def buttons(ids):
  page.evaluate('(ids)=>virtualPad.buttons=ids',ids)
  page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 def tap(i):buttons([i]);buttons([])
 tap(15);assert page.evaluate('document.activeElement.id')=='btn-copy-score'
 tap(0);assert 'THE DON' in page.evaluate('copied')
 tap(14);tap(0);assert '/intent/tweet?text=' in page.evaluate('shareUrl')
 tap(15);tap(15);assert page.evaluate('document.activeElement.id')=='btn-download-card'
 with page.expect_download() as download:tap(0)
 path=download.value.path()
 with open(path,'rb') as f:png=f.read(24)
 assert png[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',png[16:24])==(800,480)
 tap(1);assert page.locator('#hangar').is_visible() and page.locator('#scene canvas').count()==0
 assert not errors,errors
 print(json.dumps({'desktop':True,'scale':g['player']['dimensionsM'],'pilotHeight':g['player']['pilotHeightM'],'steering':True,'actual_completion':summary,'virtual_gamepad':True,'voice_api_stub':True,'png':[800,480],'errors':errors}),flush=True)
 ctx.close()
 # Mobile actual cave + sub views, layout and controller-free voice controls.
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2);page=ctx.new_page();page.add_init_script(INIT);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 for craft in ['dustkart','deepwatch']:
  page.goto(URL+'?vehicle='+craft);wait(page,"()=>document.body.dataset.ready==='true'");page.locator('#start').click();wait(page,"()=>TheDonMobility.snapshot()?.status==='playing'")
  assert page.locator('#cockpit-comms').is_visible() and page.locator('#btn-toggle-voice').is_visible()
  page.locator('#camera').click();g=page.evaluate('TheDonMobility.graphics()')
  assert g['player']['pilotHeightM']==1.82 and g['player']['dimensionsM']['z']==(4.6 if craft=='dustkart' else 6.5),g
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  page.locator('#reset').click();print(json.dumps({'mobile':craft,'metrics':g['player']['dimensionsM'],'pilotHeight':g['player']['pilotHeightM']}),flush=True)
 assert not errors,errors
 ctx.close();b.close()
