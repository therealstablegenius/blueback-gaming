from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=__import__('os').getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 for w in [1280,390]:
  p=browser.new_page(viewport=dict(width=w,height=840),offline=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('Blueback-Earth-Geo-Lab.html').resolve().as_uri())
  assert not errors,errors
  p.evaluate("""()=>{for(let o of $("mesh").options){$("mesh").value=o.value;$("mesh").onchange()}if(!$("airinfo").textContent.includes("3 complete"))throw Error("MCI");$("airport").value="MKC";$("airport").oninput();if(!$("airinfo").textContent.includes("2 complete"))throw Error("MKC");$("airport").value="MCI";$("airport").oninput()}""")
  print(w,p.evaluate("""()=>{
  let total=0;
  for(let i=0;i<4;i++){
   $('city').value=i;load();
   if(!route.d||paths(A,()=>true).path(B))throw Error('graph');
   for(let j=0;j<10;j++){
    $('group').value=j;$('group').onchange();
    for(let k=0;k<4;k++){
     $('mode').value=k;$('mode').onchange();
     if(!$('result').textContent||/NaN|undefined|Infinity/.test($('result').textContent)||mode!==4*j+k)throw Error('activity '+mode);
     if(quiz){[...$('options').children].find(x=>x.textContent===answer).click();if(!$('result').textContent.includes('Correct'))throw Error('quiz')}
     if(BluebackGeo.nearest(...sample(.5).p).meters>.01||BluebackGeo.nearest(0,0)!==null)throw Error('position');
     progress=.62;draw();total++
    }
   }
  }
  return total
  }"""))
  p.locator('#play').click();p.wait_for_timeout(250);p.locator('#play').click()
  assert p.evaluate('progress>.62 && !playing && document.documentElement.scrollWidth<=innerWidth')
  with p.expect_download() as f:p.locator('#save').click()
  assert f.value.path().stat().st_size>200
  assert not errors,errors
  p.evaluate("""()=>{for(let o of $("mesh").options){$("mesh").value=o.value;$("mesh").onchange()}if(!$("airinfo").textContent.includes("3 complete"))throw Error("MCI");$("airport").value="MKC";$("airport").oninput();if(!$("airinfo").textContent.includes("2 complete"))throw Error("MKC");$("airport").value="MCI";$("airport").oninput()}""")
  p.close()
 browser.close()
