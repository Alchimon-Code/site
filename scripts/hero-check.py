import os,subprocess
from playwright.sync_api import sync_playwright
root=os.getenv('LIVE','http://127.0.0.1:39764')
server=None if os.getenv('LIVE') else subprocess.Popen(['node','server.js'],env={**os.environ,'HOST':'127.0.0.1','PORT':'39764'},stdout=subprocess.DEVNULL)
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(channel='msedge',headless=True)
  for width in [320,390,768,820,1024,1440]:
   for zoom in ([1,1.25,1.5,2] if width>=768 else [1]):
    p=br.new_page(viewport={'width':int(width/zoom),'height':int(900/zoom)},device_scale_factor=zoom)
    p.goto(root,wait_until='domcontentloaded')
    p.evaluate('document.fonts.ready')
    data=p.locator('h1').evaluate("""e=>{let words=[];for(const n of [e.firstChild,e.querySelector('.hero__accent')?.firstChild].filter(Boolean)){const r=new Range();r.selectNodeContents(n);words.push([...r.getClientRects()].filter(a=>a.width>0).map(a=>[a.left,a.right,a.top,a.bottom]));} const c=e.getBoundingClientRect(), l=document.querySelector('.hero__lead').getBoundingClientRect();return {w:words,left:c.left,right:c.right,bottom:c.bottom,lead:l.top,overflow:document.documentElement.scrollWidth>innerWidth}}""")
    if os.getenv('BEFORE'):
     print(width,zoom,p.locator('h1 .ch').count(),data,flush=True);p.close();continue
    assert len(data['w'])==2 and all(len(w)==1 and data['left']<=w[0][0]+1 and w[0][1]<=data['right']+1 for w in data['w']) and data['bottom']<=data['lead'] and not data['overflow'], (width,zoom,data)
    if zoom==1 and width in [390,820,1440] and os.getenv('LIVE'):
     p.wait_for_timeout(1200);p.locator('.hero__inner').screenshot(path=f'../ALCHIMON-fixed-hero-{width}.png')
    p.close()
   print('PASS',width,flush=True)
finally:
 if server: server.terminate();server.wait()

