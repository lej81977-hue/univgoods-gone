import os, sys, threading, functools, http.server, socketserver
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH','/workspace/.pw/browsers')
from playwright.sync_api import sync_playwright, expect

ROOT = '/workspace/work/univgoods-gown-app'
PORT = 8782
BASE = f'http://127.0.0.1:{PORT}/index.html'

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
srv = Q(('127.0.0.1', PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

ok=[]; bad=[]
def c(cond,msg):
    (ok if cond else bad).append(msg); print(('PASS ' if cond else 'FAIL ')+msg)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='ko-KR')
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE, wait_until='load')
    pg.evaluate("localStorage.clear()")
    pg.reload(wait_until='load')
    c(pg.title().startswith('부산대학교'), '단일 파일 로드')
    c(pg.locator('#scanStart').is_hidden(), '미니앱 모드: 카메라 버튼 숨김')
    pg.select_option('#stuDept','H::나노메카트로닉스공학과'); pg.wait_for_timeout(120)
    c(pg.inner_text('.stock-cell .num') == '5벌', '나노 공유 재고 정상')
    pg.click('.size-btn[data-size="M"]'); pg.fill('#stuNo','201912345'); pg.fill('#stuName','이샘플')
    pg.fill('#stuPhone','010-0000-0003'); pg.check('#stuAgree'); pg.check('#stuAgree2'); pg.click('#stuSubmit')
    expect(pg.locator('#stuResult .qr-code')).to_have_text('UG-0001')
    c(True,'신청·QR 발급')
    c(pg.inner_text('#stuResult .kn-value')=='나노-001', '보관 순번 자동 발급 (나노-001)')
    dec=pg.evaluate("""()=>{const c=document.querySelector('#qrBox canvas');const x=c.getContext('2d');const d=x.getImageData(0,0,c.width,c.height);const r=jsQR(d.data,d.width,d.height);return r&&r.data}""")
    c('?scan=UG-0001' in (dec or ''), 'QR 역디코딩')
    pg.click('.tab[data-view="staff"]'); pg.click('[data-test-scan="UG-0001"]')
    pg.fill('#hangerMemo','GOWN-M-003'); pg.click('#actRent')
    expect(pg.locator('#staffResult')).to_contain_text('대여 완료')
    c(pg.inner_text('#staffResult .badge')=='대여중','대여 처리')
    c(pg.inner_text('#staffResult .kb-value')=='나노-001', '스태프 화면 보관 순번 표시')
    # 관리자: 모달 확인창
    pg.click('.tab[data-view="admin"]'); pg.wait_for_timeout(200)
    pg.click('#appsBody [data-cancel="UG-0001"]')
    expect(pg.locator('.modal')).to_be_visible()
    c('취소 처리' in pg.inner_text('.modal'), '모달 확인창 표시 (confirm 대체)')
    pg.click('.modal [data-act="yes"]'); pg.wait_for_timeout(200)
    c(pg.inner_text('#adminStats').find('대여중')>0 and '0건' in pg.inner_text('#adminStats'), '모달 확인 후 신청 취소 처리')
    # 초기화 모달
    pg.click('#resetAll'); expect(pg.locator('.modal')).to_be_visible()
    pg.click('.modal [data-act="no"]'); pg.wait_for_timeout(100)
    c(pg.locator('.modal').count()==0, '모달 취소 동작')
    c(not errs, f'스크립트 오류 없음 {errs[:2]}')
    pg.screenshot(path='/workspace/browser/m1-miniapp.png', full_page=True)
    b.close()
srv.shutdown()
print(f'\n통과 {len(ok)} · 실패 {len(bad)}')
