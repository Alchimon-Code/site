import subprocess,os,time,pathlib,urllib.request
from playwright.sync_api import sync_playwright
root='http://127.0.0.1:39764'
serv=subprocess.Popen(['node','server.js'],env={**os.environ,'HOST':'127.0.0.1','PORT':'39764'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(channel='msedge',headless=True)
  for width in [390,1440]:
   pg=br.new_page(viewport={'width':width,'height':844},reduced_motion='reduce')
   errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
   pg.route('**/*',lambda route:route.continue_() if route.request.url.startswith(root) else route.abort())
   pg.goto(root,wait_until='domcontentloaded')
   if width==390:
    pg.locator('.burger').click();assert pg.locator('.burger').get_attribute('aria-expanded')=='true';pg.keyboard.press('Escape');assert pg.locator('.burger').get_attribute('aria-expanded')=='false'
   f=pg.locator('#catalog-search'); f.fill('ПУЭ Электрощит');pg.wait_for_timeout(300);assert pg.locator('#catalog-count').inner_text()=='1'
   f.fill('xxxxxy');pg.wait_for_timeout(300);pg.locator('#catalog-reset').click();assert pg.locator('#catalog-count').inner_text()=='20'
   pg.locator('.artifact [data-order="electrozen"]').first.click();m=pg.locator('#order-modal'); m.wait_for(state='visible',timeout=4000);m.locator('[data-term="d30"]').click();assert '690' in m.locator('#order-price').inner_text();assert m.locator('#order-shop').get_attribute('href')=='https://alchimonstore.ru/elektroshchit'
   pg.keyboard.press('Escape');assert not m.evaluate("e=>e.classList.contains('is-open')")
   assert pg.goto(root+'/missing/deep/route').status==404;assert pg.locator('link[rel=stylesheet]').first.evaluate('e=>!!e.sheet')
   pg.locator('.nf a[href="index.html#catalog"]').click();assert pg.url==root+'/index.html#catalog'
   assert not errors,errors;print('PASS browser',width);pg.close()
  br.close()
finally:serv.terminate();serv.wait()
