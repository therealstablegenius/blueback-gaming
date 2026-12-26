"""Browser startup gate for paired desktop/touch source tests."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
rows=[]
with sync_playwright() as p:
    for rev in ['baseline','candidate']:
        for profile in ['desktop','touch']:
            row={'revision':rev,'profile':profile,'viewport':{'width':1280,'height':900} if profile=='desktop' else {'width':390,'height':844},'navigation':False}
            try:
                browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader'])
                row['launched']=True; browser.close()
            except Exception as ex:
                row['launched']=False; row['error']=str(ex)
            rows.append(row)
out=Path(sys.argv[1] if len(sys.argv)>1 else '.')
(out/'browser-attempts.json').write_text(json.dumps(rows,indent=2))
print([(r['revision'],r['profile'],r['launched']) for r in rows])
