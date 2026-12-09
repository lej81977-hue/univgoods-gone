"""부산대 학위복 대여 데모 — 실제 클릭 기반 E2E 검증 (Playwright)"""
import os, sys, threading, functools, http.server, socketserver
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/workspace/.pw/browsers')
from playwright.sync_api import sync_playwright, expect

ROOT = '/workspace/work/univgoods-gown-demo'
PORT = 8781
BASE = f'http://127.0.0.1:{PORT}/index.html'
OUT = '/workspace/browser'
os.makedirs(OUT, exist_ok=True)
os.makedirs('/workspace/downloads', exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
srv = Q(('127.0.0.1', PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

passed, failed = [], []
def ok(msg): passed.append(msg); print('PASS', msg)
def bad(msg): failed.append(msg); print('FAIL', msg)
def check(cond, msg): (ok if cond else bad)(msg)

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              locale='ko-KR', accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))

    page.goto(BASE, wait_until='networkidle')
    page.evaluate("localStorage.clear()")
    page.reload(wait_until='networkidle')
    check(page.title().startswith('부산대학교 학위복'), '페이지 로드 · 제목: ' + page.title())

    tabs = page.eval_on_selector_all('.tab', 'els => els.map(e => e.textContent.trim())')
    check(len(tabs) == 3 and all('키오스크' not in t for t in tabs), f'탭 3개 구성: {tabs}')

    # ---------- 1. 학과 선택 · 잔여 수량 ----------
    page.select_option('#stuDept', 'A::통계학과')
    page.wait_for_timeout(150)
    nums = page.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    check(nums == ['2벌', '9벌', '7벌', '2벌'], f'통계학과 잔여 S/M/L/XL = {nums} (엑셀 2/9/7/2)')
    page.screenshot(path=f'{OUT}/01-student-dept.png', full_page=False)

    page.select_option('#stuDept', 'H::나노에너지공학과')
    page.wait_for_timeout(120)
    note = page.inner_text('#stuPoolNote')
    nums = page.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    check(nums == ['5벌', '29벌', '30벌', '4벌'], f'나노 5개 전공 공유 재고 = {nums} (엑셀 5/29/30/4)')
    check('5개 전공' in note, '나노 공유 재고 안내 문구 표시')

    page.select_option('#stuDept', 'N::원예생명과학과(재직자)')
    page.wait_for_timeout(120)
    nums = page.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    check(nums == ['1벌', '4벌', '4벌', '1벌'], f'원예(재직자) 공유 재고 = {nums} (엑셀 1/4/4/1)')

    # ---------- 2. 필수 동의 체크 검증 ----------
    page.select_option('#stuDept', 'A::통계학과')
    page.wait_for_timeout(100)
    page.click('.size-btn[data-size="S"]')
    page.fill('#stuNo', '202012345')
    page.fill('#stuName', '홍길동')
    page.fill('#stuPhone', '010-0000-0001')
    page.check('#stuAgree')            # 두 번째(실비 변상) 동의는 비워 둠
    page.click('#stuSubmit')
    page.wait_for_timeout(200)
    err = page.locator('.field-error[data-for="stuAgree2"]')
    check(err.is_visible() and '실비 변상' in err.inner_text(), '실비 변상 동의 미체크 시 신청 차단: ' + err.inner_text()[:50])
    check(page.locator('#stuResult').is_hidden(), '동의 미체크 상태에서는 QR이 발급되지 않음')
    page.screenshot(path=f'{OUT}/02-student-consent-error.png', full_page=False)

    # ---------- 3. 신청 → QR ----------
    page.check('#stuAgree2')
    page.click('#stuSubmit')
    expect(page.locator('#stuResult')).to_be_visible()
    code1 = page.inner_text('#stuResult .qr-code')
    check(code1 == 'UG-0001', f'신청 1건 완료 · 신청번호 {code1}')
    keep1 = page.inner_text('#stuResult .kn-value')
    check(keep1 == '통계-001', f'보관 순번 자동 발급 ({keep1})')
    page.screenshot(path=f'{OUT}/03b-student-keepno.png', full_page=False)

    decoded = page.evaluate("""() => {
        const c = document.querySelector('#qrBox canvas');
        const ctx = c.getContext('2d');
        const d = ctx.getImageData(0,0,c.width,c.height);
        const r = jsQR(d.data, d.width, d.height);
        return r ? r.data : null;
    }""")
    check(decoded is not None and '?scan=UG-0001' in (decoded or ''), f'QR 역디코딩 성공 → {decoded}')

    nums = page.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    check(nums[0] == '1벌', f'신청 즉시 재고 차감 (S 잔여 {nums[0]})')
    page.screenshot(path=f'{OUT}/03-student-qr.png', full_page=True)

    # ---------- 4. 품절 차단 ----------
    page.select_option('#stuDept', 'A::통계학과')
    page.click('.size-btn[data-size="S"]')
    page.fill('#stuNo', '202012346')      # 졸업자 명단(샘플)에 있는 학생
    page.fill('#stuName', 'KIM MINHO')
    page.fill('#stuPhone', '010-0000-0002')
    page.check('#stuAgree'); page.check('#stuAgree2')
    page.click('#stuSubmit')
    expect(page.locator('#stuResult .qr-code')).to_have_text('UG-0002')
    keep2 = page.inner_text('#stuResult .kn-value')
    check(keep2 == '통계-002', f'같은 학과 다음 순번 ({keep2})')

    page.select_option('#stuDept', 'A::통계학과')
    page.wait_for_timeout(100)
    page.click('.size-btn[data-size="S"]', force=True)   # 잔여 0 → 품절 안내
    page.wait_for_timeout(150)
    warn = page.inner_text('#stuSoldout')
    check('품절입니다' in warn, f'품절 안내 문구: {warn[:90]}')
    cls = page.locator('.size-btn[data-size="S"]').get_attribute('class') or ''
    check('is-soldout' in cls and page.locator('.size-btn[data-size="S"]').get_attribute('aria-disabled') == 'true',
          '품절 사이즈 버튼 비활성 표시 (aria-disabled)')
    page.screenshot(path=f'{OUT}/04-student-soldout.png', full_page=False)

    # ---------- 5. 스태프: 옷걸이 메모 + 1회 대여 / 2회 반납 / 3회 경고 ----------
    page.click('.tab[data-view="staff"]')
    page.click('[data-test-scan="UG-0001"]')
    expect(page.locator('#staffResult .staff-card')).to_be_visible()
    page.fill('#hangerMemo', 'GOWN-S-012')     # 선택 입력(스캐너/직접 입력)
    page.click('#actRent')
    expect(page.locator('#staffResult')).to_contain_text('대여 완료')
    status = page.inner_text('#staffResult .badge')
    check(status == '대여중', f'1회차 스캔 → 대여 완료 (상태 {status})')
    check('GOWN-S-012' in page.inner_text('#staffResult'), '옷걸이 번호 메모가 카드에 기록됨')
    kb = page.inner_text('#staffResult .kb-value')
    check(kb == '통계-001', f'스태프 화면 보관 순번 크게 표시 ({kb})')
    fs = page.evaluate("getComputedStyle(document.querySelector('#staffResult .kb-value')).fontSize")
    check(float(fs.replace('px','')) >= 36, f'보관 순번 글자 크기 {fs} (매우 크게)')
    page.screenshot(path=f'{OUT}/05-staff-rented.png', full_page=True)

    page.click('.tab[data-view="staff"]')
    page.click('[data-test-scan="UG-0001"]')
    page.click('#actReturn')
    expect(page.locator('#staffResult')).to_contain_text('반납 완료')
    status = page.inner_text('#staffResult .badge')
    check(status == '반납완료', f'2회차 스캔 → 반납 완료 (상태 {status})')
    nums = page.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    check(nums[0] == '1벌', f'반납 후 재고 복구 확인 (S 잔여 {nums[0]})')

    page.click('.tab[data-view="staff"]')
    page.click('[data-test-scan="UG-0001"]')
    third = page.inner_text('#staffResult')
    check('이미 반납 완료된 건입니다' in third, '3회차 스캔 → 중복 처리 경고 표시')
    page.screenshot(path=f'{OUT}/06-staff-returned-warning.png', full_page=False)

    # ---------- 6. 관리자: 수량 수정 · CSV ----------
    page.click('.tab[data-view="admin"]')
    stats = page.inner_text('#adminStats')
    check('전체 신청' in stats and '반납완료' in stats, '관리자 대시보드 렌더링')
    page.fill('#stockBody input[data-pool="A"][data-size="S"]', '5')
    page.locator('#stockBody input[data-pool="A"][data-size="S"]').press('Tab')
    page.wait_for_timeout(200)
    left = page.inner_text('[data-left="A-S"]')
    check(left == '잔여 4', f'관리자 수량 수정 → 잔여 재계산 ({left})')

    with page.expect_download() as d1:
        page.click('#stockCsvDown')
    dl1 = d1.value
    path1 = '/workspace/downloads/' + dl1.suggested_filename
    dl1.save_as(path1)
    body1 = open(path1, encoding='utf-8-sig').read()
    check('학부,학과,S,M,L,XL' in body1 and '나노과학기술대학' in body1, f'보유수량 CSV ({dl1.suggested_filename})')

    with page.expect_download() as d2:
        page.click('#appsCsvDown')
    dl2 = d2.value
    path2 = '/workspace/downloads/' + dl2.suggested_filename
    dl2.save_as(path2)
    body2 = open(path2, encoding='utf-8-sig').read()
    check('UG-0001' in body2 and '반납완료' in body2 and 'GOWN-S-012' in body2, f'정산 CSV · 옷걸이 열 포함 ({dl2.suggested_filename})')
    check('보관순번' in body2 and '통계-001' in body2, '정산 CSV · 보관 순번 열 포함')
    page.screenshot(path=f'{OUT}/07-admin.png', full_page=True)

    # 필터: 미반납만
    page.check('#fUnreturned')
    page.wait_for_timeout(150)
    rows = page.eval_on_selector_all('#appsBody tr', 'els => els.length')
    page.uncheck('#fUnreturned')

    # ---------- 7. 카메라 QR 진입(?scan=) ----------
    page.goto(BASE + '?scan=UG-0002')
    page.wait_for_timeout(400)
    staff_open = page.locator('#view-staff.is-active').count()
    card = page.inner_text('#staffResult')
    check(staff_open == 1 and 'UG-0002' in card, '?scan= 링크로 스태프 화면 자동 진입')

    # ---------- 8. 수량 원복 + 미리보기 ----------
    page.click('.tab[data-view="admin"]')
    page.fill('#stockBody input[data-pool="A"][data-size="S"]', '2')
    page.locator('#stockBody input[data-pool="A"][data-size="S"]').press('Tab')
    page.wait_for_timeout(150)

    page.click('.tab[data-view="student"]')
    page.wait_for_timeout(250)
    page.screenshot(path='/workspace/downloads/univgoods-gown-demo-preview.png', full_page=False)
    page.screenshot(path=f'{OUT}/08-final-student-mobile.png', full_page=True)

    # 데스크톱 확인
    page.set_viewport_size({'width': 1280, 'height': 900})
    page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/09-desktop-student.png', full_page=False)
    page.click('.tab[data-view="staff"]')
    page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/10-desktop-staff.png', full_page=False)

    check(not [e for e in errors if 'favicon' not in e], f'콘솔 오류 없음 (발견: {errors[:3]})')

    browser.close()

srv.shutdown()
print('\n===== 결과 =====')
print(f'통과 {len(passed)} · 실패 {len(failed)}')
for f in failed:
    print(' -', f)
sys.exit(1 if failed else 0)
