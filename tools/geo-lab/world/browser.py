import asyncio,asyncpg,os
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=await b.new_page()
  p.on('pageerror',lambda e:print(str(e)[:200]))
  await p.goto('http://127.0.0.1:18579/preview/')
  await p.wait_for_function("document.querySelector('output').textContent.includes('connected ·') && document.querySelector('output').textContent.startsWith('Stream')",timeout=10000)
  import h3
  db=await asyncpg.connect('postgresql://postgres@127.0.0.1:55439/postgres',statement_cache_size=0,ssl=False)
  await db.execute("INSERT INTO live_entities(id,layer,h3_cell,geom,alt_datum) VALUES ('demo','telemetry',$1,ST_SetSRID(ST_MakePoint(-94.71,39.3,600),4979),'ellipsoid')",h3.latlng_to_cell(39.3,-94.71,6))
  await p.wait_for_function("document.querySelector('output').textContent.includes('1 markers')",timeout=7000)
  await db.execute("DELETE FROM live_entities WHERE id='demo'")
  await p.wait_for_function("document.querySelector('output').textContent.includes('0 markers')",timeout=7000)
  db.terminate()
  await b.close()
  print('Browser PASS')
asyncio.run(main())
