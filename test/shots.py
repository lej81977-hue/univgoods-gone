import os
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH','/workspace/.pw/browsers')
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8765/index.html'; OUT='/workspace/browser'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='ko-KR')
    pg=ctx.new_page(); pg.goto(BASE, wait_until='networkidle')
    pg.screenshot(path=f'{OUT}/s1-initial.png')          # 학과 선택 전
    pg.select_option('#stuDept','A::통계학과'); pg.wait_for_timeout(150)
    pg.screenshot(path=f'{OUT}/s2-dept-stock.png')
    # 품절 상태 만들기: S 2벌 모두 신청
    for i,(no,nm) in enumerate([('202012345','홍길동'),('202054321','김테스트')]):
        pg.select_option('#stuDept','A::통계학과'); pg.wait_for_timeout(80)
        pg.click('.size-btn[data-size="S"]')
        pg.fill('#stuNo',no); pg.fill('#stuName',nm); pg.fill('#stuPhone','010-0000-0002')
        pg.check('#stuAgree'); pg.check('#stuAgree2'); pg.click('#stuSubmit'); pg.wait_for_timeout(150)
    pg.select_option('#stuDept','A::통계학과'); pg.wait_for_timeout(100)
    pg.click('.size-btn[data-size="S"]', force=True); pg.wait_for_timeout(150)
    pg.locator('.size-grid').scroll_into_view_if_needed(); pg.wait_for_timeout(150)
    pg.screenshot(path=f'{OUT}/s3-soldout.png')
    # 스태프: 스캔 전
    pg.click('.tab[data-view="staff"]'); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}/s4-staff-idle.png')
    pg.click('[data-test-scan="UG-0001"]'); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}/s5-staff-card.png')
    # 관리자 표 첫 위치
    pg.click('.tab[data-view="admin"]'); pg.wait_for_timeout(250)
    pg.eval_on_selector('.table-wrap','e=>e.scrollLeft=0')
    pg.screenshot(path=f'{OUT}/s6-admin-top.png')
    pg.locator('#stockBody').scroll_into_view_if_needed(); pg.wait_for_timeout(150)
    pg.screenshot(path=f'{OUT}/s7-admin-stock.png')
    b.close()
print('ok')
