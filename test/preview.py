import os
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH','/workspace/.pw/browsers')
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8767/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='ko-KR')
    pg=ctx.new_page(); pg.goto(BASE,wait_until='load')
    pg.evaluate("localStorage.clear()"); pg.reload(wait_until='load')
    pg.select_option('#stuDept','A::통계학과'); pg.wait_for_timeout(250)
    pg.screenshot(path='/workspace/downloads/univgoods-gown-demo-preview.png')
    # 스태프 화면(신청 1건 후)
    pg.fill('#stuNo','202012345'); pg.fill('#stuName','홍길동'); pg.fill('#stuPhone','010-0000-0001')
    pg.check('#stuAgree'); pg.check('#stuAgree2'); pg.click('.size-btn[data-size="S"]'); pg.click('#stuSubmit')
    pg.wait_for_timeout(300)
    pg.screenshot(path='/workspace/downloads/univgoods-gown-demo-qr.png', full_page=True)
    pg.click('.tab[data-view="staff"]'); pg.click('[data-test-scan="UG-0001"]'); pg.wait_for_timeout(250)
    pg.screenshot(path='/workspace/downloads/univgoods-gown-demo-staff.png')
    b.close()
print('ok')
