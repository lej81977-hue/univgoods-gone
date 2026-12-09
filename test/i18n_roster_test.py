"""KO/EN 전환 + 졸업자 명단 대조 검증 — 단일 파일(미니앱 빌드) 대상 E2E.

내장 HTTP 서버를 띄워 work/univgoods-gown-app/index.html 을 연다.
"""
import os, threading, functools, http.server, socketserver, sys
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/workspace/.pw/browsers')
from playwright.sync_api import sync_playwright, expect

ROOT = '/workspace/work'
PORT = 8771
BASE = f'http://127.0.0.1:{PORT}/univgoods-gown-app/index.html'
SHOT = '/workspace/browser'
os.makedirs(SHOT, exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
srv = Q(('127.0.0.1', PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

ok, bad = [], []
def c(cond, msg):
    (ok if cond else bad).append(msg)
    print(('PASS ' if cond else 'FAIL ') + msg)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)

    pg.goto(BASE, wait_until='load')
    pg.evaluate("localStorage.clear()")
    pg.reload(wait_until='load')

    # ---------------- 0. 기본(한국어) ----------------
    c(pg.inner_text('.lang-btn[data-lang="ko"]') == '한국어' and pg.inner_text('.lang-btn[data-lang="en"]') == 'English',
      '헤더에 한국어 / English 전환 버튼')
    c(pg.inner_text('.tab[data-view="student"]').strip().endswith('학생 신청'), 'KO 탭 라벨')
    c(pg.inner_text('#stuRosterSample').find('통계학과 202012345 홍길동') > -1, 'KO 테스트 예시 배지: ' + pg.inner_text('#stuRosterSample'))

    # ---------------- 1. 명단 불일치(미등록자) 차단 ----------------
    pg.select_option('#stuDept', 'A::통계학과')
    pg.wait_for_timeout(120)
    before = pg.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    pg.click('.size-btn[data-size="S"]')
    pg.fill('#stuNo', '202099999')
    pg.fill('#stuName', '김사칭')
    pg.fill('#stuPhone', '010-0000-0009')
    pg.check('#stuAgree'); pg.check('#stuAgree2')
    pg.click('#stuSubmit')
    pg.wait_for_timeout(250)
    warn = pg.inner_text('#stuRoster')
    c(pg.locator('#stuRoster').is_visible() and '졸업자 명단과 일치하지 않습니다' in warn, 'KO 명단 불일치 차단: ' + warn[:60])
    c(pg.locator('#stuResult').is_hidden(), '불일치 시 QR 미발급')
    after = pg.eval_on_selector_all('.stock-cell .num', 'els => els.map(e => e.textContent.trim())')
    c(before == after, f'불일치 시 재고 그대로 {before} → {after}')
    c(pg.evaluate("Store.getApps().length") == 0, '불일치 시 신청 기록 없음')

    # ---------------- 2. 타 학과 사칭 차단 (학번·이름 일치, 학과만 다름) ----------------
    pg.select_option('#stuDept', 'G::디자인학과')
    pg.wait_for_timeout(120)
    pg.click('.size-btn[data-size="S"]')
    pg.fill('#stuNo', '202012345')   # 통계학과 명단 인원
    pg.fill('#stuName', '홍길동')
    pg.fill('#stuPhone', '010-0000-0010')
    pg.check('#stuAgree'); pg.check('#stuAgree2')
    pg.click('#stuSubmit')
    pg.wait_for_timeout(250)
    c(pg.locator('#stuRoster').is_visible() and pg.evaluate("Store.getApps().length") == 0,
      '타 학과 사칭(학과만 불일치) 차단')

    # ---------------- 3. 명단 일치 → 신청·QR ----------------
    pg.select_option('#stuDept', 'A::통계학과')
    pg.wait_for_timeout(120)
    pg.click('.size-btn[data-size="S"]')
    pg.fill('#stuNo', '202012345')
    pg.fill('#stuName', ' 홍 길동 ')     # 공백 무시 비교
    pg.fill('#stuPhone', '010-0000-0001')
    pg.check('#stuAgree'); pg.check('#stuAgree2')
    pg.click('#stuSubmit')
    pg.wait_for_timeout(300)
    c(pg.locator('#stuResult').is_visible(), '명단 일치 시 신청 통과')
    c(pg.inner_text('#stuResult .qr-code') == 'UG-0001', '신청번호 UG-0001')
    c(pg.inner_text('#stuResult .kn-value') == '통계-001', '보관 순번 통계-001')
    dec = pg.evaluate("""() => { const c=document.querySelector('#qrBox canvas'); const x=c.getContext('2d');
        const d=x.getImageData(0,0,c.width,c.height); const r=jsQR(d.data,d.width,d.height); return r&&r.data; }""")
    c('?scan=UG-0001' in (dec or ''), 'QR 역디코딩 ' + str(dec))
    pg.screenshot(path=f'{SHOT}/i18n-01-ko-applied.png', full_page=True)

    # ---------------- 4. English 전환 ----------------
    pg.click('.lang-btn[data-lang="en"]')
    pg.wait_for_timeout(300)
    c(pg.get_attribute('html', 'lang') == 'en', 'lang=en')
    c(pg.inner_text('.lang-btn[data-lang="en"]').strip() == 'English' and 'is-active' in pg.get_attribute('.lang-btn[data-lang="en"]', 'class'),
      'English 버튼 활성 표시')
    c(pg.inner_text('h1') == 'PNU Gown Rental', '헤더 제목 영어: ' + pg.inner_text('h1'))
    c(pg.inner_text('.tab[data-view="student"]').strip().endswith('Student')
      and pg.inner_text('.tab[data-view="staff"]').strip().endswith('Staff')
      and pg.inner_text('.tab[data-view="admin"]').strip().endswith('Admin'), '탭 3개 영어')
    c(pg.inner_text('#termPill') == 'Feb 2027 Commencement', '학기 표시 영어: ' + pg.inner_text('#termPill'))
    c(pg.inner_text('#view-student h2') == 'Gown Rental Application', '학생 화면 제목 영어')
    c('personal QR code' in pg.inner_text('#view-student .intro'), '안내문 영어')
    c(pg.inner_text('#view-student .step-head h3') == 'Choose your department', '1단계 제목 영어')
    c(pg.inner_text('label.field .label') == 'College · Department', '학부·학과 라벨 영어')
    c(pg.inner_text('#stuSubmit') == 'Apply and get my QR code', '신청 버튼 영어')
    labels = pg.eval_on_selector_all('#view-student .label', 'els => els.map(e => e.textContent.trim())')
    c('Student ID' in labels and 'Full name' in labels and 'College · Department' in labels, f'입력 라벨 영어: {labels}')
    opts = pg.eval_on_selector_all('#stuDept optgroup', 'els => els.map(e => e.label)')
    c('College of Natural Sciences' in opts and 'College of Engineering' in opts, f'학부 영문 optgroup: {opts[:3]}')
    dept_text = pg.eval_on_selector_all('#stuDept option', 'els => els.map(e => e.textContent)')
    c('Department of Statistics' in dept_text, '학과 영문명 Department of Statistics')
    c(any('School of Electrical and Electronics Engineering' in t for t in dept_text), '전기전자공학부 영문명')
    c(any('Department of Optics and Mechatronics Engineering' in t for t in dept_text), '광메카트로닉스 영문명')
    c(any('Department of Horticultural Bioscience (working students)' in t for t in dept_text), '원예(재직자) 영문명')
    c('shared stock' in ' '.join(dept_text), '공유 재고 표기 (shared stock)')
    sizes = pg.eval_on_selector_all('.size-btn', 'els => els.map(e => e.innerText.replace(/\\n/g, " "))')
    c(all('Remaining:' in t for t in sizes[:1]), f'잔여 수량 영어: {sizes[:2]}')
    stock = pg.eval_on_selector_all('.stock-cell', 'els => els.map(e => e.innerText.replace(/\\n/g, " "))')
    c(' left' in stock[0], f'재고 패널 영어: {stock[0]}')
    c(pg.inner_text('#stuRosterSample').startswith('Test examples:'), '영문 테스트 예시 배지')

    # 이미 발급된 결과 카드도 영어로
    res = pg.inner_text('#stuResult')
    c('Your application is complete' in res and 'Storage No.' in res, '신청 완료 카드 영어')
    c('Save QR (PNG)' in res, 'Save QR 버튼 영어')
    c(pg.inner_text('#stuResult .qr-sub').endswith('Size S'), 'QR 부제 영어: ' + pg.inner_text('#stuResult .qr-sub'))
    c(pg.inner_text('#stuResult .badge') == 'Unclaimed', '상태 배지 Unclaimed: ' + pg.inner_text('#stuResult .badge'))
    pg.screenshot(path=f'{SHOT}/i18n-02-en-applied.png', full_page=True)

    # ---------------- 5. 영어 모드 명단 불일치 ----------------
    pg.select_option('#stuDept', 'A::통계학과')
    pg.wait_for_timeout(120)
    pg.click('.size-btn[data-size="S"]')
    pg.fill('#stuNo', '202012346')
    pg.fill('#stuName', 'KIM MINHO')     # 통계학과 명단에 있음 → 통과해야 함
    pg.fill('#stuPhone', '010-0000-0011')
    pg.check('#stuAgree'); pg.check('#stuAgree2')
    pg.click('#stuSubmit')
    pg.wait_for_timeout(300)
    c(pg.inner_text('#stuResult .qr-code') == 'UG-0002', '영문 이름 대소문자 무시 비교 통과 (UG-0002)')

    pg.select_option('#stuDept', 'A::통계학과')
    pg.wait_for_timeout(120)
    pg.click('.size-btn[data-size="M"]')
    pg.fill('#stuNo', '202012346')
    pg.fill('#stuName', 'KIM MINA')      # 이름 불일치
    pg.fill('#stuPhone', '010-0000-0012')
    pg.check('#stuAgree'); pg.check('#stuAgree2')
    pg.click('#stuSubmit')
    pg.wait_for_timeout(250)
    en_warn = pg.inner_text('#stuRoster')
    c('do not match the graduation roster' in en_warn, 'EN 명단 불일치 안내: ' + en_warn)
    c('contact 1688-0147' in en_warn, 'EN 안내에 문의 번호 포함')
    pg.screenshot(path=f'{SHOT}/i18n-03-en-mismatch.png', full_page=True)

    # ---------------- 6. 품절 표시 영어 ----------------
    pg.evaluate("""() => { Store.updateStock('A','S',2); }""")
    pg.select_option('#stuDept', 'A::통계학과')
    pg.wait_for_timeout(150)
    pg.evaluate("""() => { Store.updateStock('A','M',0); }""")
    pg.evaluate("""() => { StudentView.relabel(); }""")
    pg.wait_for_timeout(150)
    sold = pg.eval_on_selector_all('.size-btn', 'els => els.map(e => e.innerText.replace(/\\n/g," "))')
    c(any('Sold Out' in t for t in sold), f'품절 Sold Out 표시: {sold}')

    # ---------------- 7. 스태프 화면 영어 ----------------
    pg.click('.tab[data-view="staff"]')
    pg.wait_for_timeout(200)
    c(pg.inner_text('#view-staff h2') == 'On-site Staff · QR Rent & Return', '스태프 제목 영어')
    c(pg.inner_text('#staffRefresh') == 'Refresh', '새로고침 영어')
    c('Test QR scan' in pg.inner_text('#staffList'), '테스트 스캔 버튼 영어')
    pg.click('[data-test-scan="UG-0001"]')
    pg.wait_for_timeout(250)
    card = pg.inner_text('#staffResult')
    c('Storage No.' in card and 'Complete rental' in card, '스태프 카드 영어')
    c(pg.inner_text('#staffResult .badge') == 'Unclaimed', '스태프 상태 Unclaimed')
    pg.click('#actRent')
    pg.wait_for_timeout(250)
    c(pg.inner_text('#staffResult .badge') == 'Rented', '대여 후 Rented')
    c('Rental complete' in pg.inner_text('#staffResult'), '대여 완료 안내 영어')
    pg.click('.tab[data-view="staff"]')
    pg.click('[data-test-scan="UG-0001"]')
    pg.wait_for_timeout(200)
    pg.click('#actReturn')
    pg.wait_for_timeout(250)
    c(pg.inner_text('#staffResult .badge') == 'Returned', '반납 후 Returned')
    c('Return complete' in pg.inner_text('#staffResult'), '반납 완료 안내 영어')
    pg.click('.tab[data-view="staff"]')
    pg.click('[data-test-scan="UG-0001"]')
    pg.wait_for_timeout(200)
    c('already been returned' in pg.inner_text('#staffResult'), '3회차 중복 방지 안내 영어')
    pg.screenshot(path=f'{SHOT}/i18n-04-en-staff.png', full_page=True)

    # ---------------- 8. 관리자 화면 영어 + 명단 관리 ----------------
    pg.click('.tab[data-view="admin"]')
    pg.wait_for_timeout(250)
    stats = pg.inner_text('#adminStats')
    c('Applications' in stats and 'Unclaimed' in stats and 'On loan' in stats, '관리자 통계 영어')
    c(pg.inner_text('#view-admin .banner').startswith('About this demo'), '데모 안내 영어')
    c(pg.inner_text('#rosterCount') == '8', '명단 인원 표시 ' + pg.inner_text('#rosterCount'))
    c(pg.inner_text('#view-admin').find('Graduation roster') > -1, '졸업자 명단 관리 섹션 영어')
    c(pg.inner_text('#rosterSampleList').startswith('Statistics 202012345'), '샘플 명단 영문 표시: ' + pg.inner_text('#rosterSampleList')[:40])
    c(pg.inner_text('#rosterCountLine').startswith('Showing'), '명단 수 표시 영어')
    status_opts = pg.eval_on_selector_all('#fStatus option', 'els => els.map(e => e.textContent)')
    c('All statuses' in status_opts and 'Unclaimed' in status_opts and 'Rented' in status_opts, f'상태 필터 영어 {status_opts}')
    pg.screenshot(path=f'{SHOT}/i18n-05-en-admin.png', full_page=True)

    # 명단 직접 추가
    pg.evaluate("document.querySelector('#rosterAddForm').closest('details').open = true")
    pg.wait_for_timeout(100)
    pg.select_option('#rosterDept', '통계학과')
    pg.fill('#rosterAddForm input[name="studentNo"]', '202077777')
    pg.fill('#rosterAddForm input[name="name"]', 'Test Student')
    pg.click('#rosterAddForm button[type="submit"]')
    pg.wait_for_timeout(250)
    c(pg.inner_text('#rosterCount') == '9', '명단 직접 추가 → 9명')
    c(pg.evaluate("Store.verifyRoster('A','통계학과','202077777','teststudent').ok"), '추가한 명단으로 검증 통과(공백·대소문자 무시)')

    # 명단 CSV 업로드
    csv = 'Department,Student ID,Name\nDepartment of Statistics,202088888,PARK JISU\n'
    open('/workspace/downloads/roster_test_en.csv', 'w', encoding='utf-8').write(csv)
    pg.set_input_files('#rosterCsvUp', '/workspace/downloads/roster_test_en.csv')
    pg.wait_for_timeout(400)
    c(pg.inner_text('#rosterCount') == '10', 'CSV 업로드 → 10명')
    c(pg.evaluate("Store.verifyRoster('A','통계학과','202088888','PARK JISU').ok"), 'CSV로 올린 학생 검증 통과')

    # ---------------- 9. 검증 OFF → 미등록자도 신청 ----------------
    pg.click('.tab[data-view="student"]')
    pg.wait_for_timeout(150)
    pg.click('#setRoster') if False else None
    pg.click('.tab[data-view="admin"]')
    pg.wait_for_timeout(150)
    pg.uncheck('#setRoster')
    pg.wait_for_timeout(200)
    c(pg.is_visible('#rosterOffWarn'), '검증 OFF 경고 표시')
    pg.click('.tab[data-view="student"]')
    pg.wait_for_timeout(200)
    c(pg.locator('#stuRosterSample').is_hidden(), '검증 OFF이면 예시 배지 숨김')
    pg.select_option('#stuDept', 'A::통계학과')
    pg.wait_for_timeout(120)
    pg.click('.size-btn[data-size="S"]')
    pg.fill('#stuNo', '202055555')
    pg.fill('#stuName', 'NOT ON ROSTER')
    pg.fill('#stuPhone', '010-0000-0013')
    pg.check('#stuAgree'); pg.check('#stuAgree2')
    pg.click('#stuSubmit')
    pg.wait_for_timeout(300)
    c(pg.inner_text('#stuResult .qr-code') == 'UG-0003', '검증 OFF이면 미등록자도 신청 가능 (UG-0003)')

    # 다시 ON
    pg.click('.tab[data-view="admin"]')
    pg.wait_for_timeout(150)
    pg.check('#setRoster')
    pg.wait_for_timeout(200)

    # ---------------- 10. 한국어 복귀 ----------------
    pg.click('.lang-btn[data-lang="ko"]')
    pg.wait_for_timeout(250)
    c(pg.inner_text('h1') == '부산대학교 학위복 대여', '한국어 복귀 제목')
    c(pg.inner_text('#view-student h2') == '학위복 대여 신청', '한국어 복귀 학생 화면')
    c(pg.inner_text('#adminStats').find('전체 신청') > -1, '한국어 복귀 관리자')
    ko_opts = pg.eval_on_selector_all('#stuDept option', 'els => els.map(e => e.textContent)')
    c('통계학과' in ko_opts, '한국어 복귀 학과명')
    c(pg.inner_text('#stuRosterSample').startswith('테스트 예시:'), '한국어 복귀 예시 배지')

    # ---------------- 11. 새로 고침 후에도 언어 유지 ----------------
    pg.click('.lang-btn[data-lang="en"]')
    pg.wait_for_timeout(200)
    pg.reload(wait_until='load')
    pg.wait_for_timeout(300)
    c(pg.get_attribute('html', 'lang') == 'en' and pg.inner_text('h1') == 'PNU Gown Rental', '새로 고침 후 영어 유지')
    c(pg.evaluate("Store.getRoster().length") == 10, '새로 고침 후 명단 유지')
    pg.screenshot(path=f'{SHOT}/i18n-06-en-reload.png', full_page=True)

    # ---------------- 12. 데스크톱 폭 ----------------
    pg.set_viewport_size({'width': 1280, 'height': 900})
    pg.wait_for_timeout(250)
    overflow = pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2")
    c(not overflow, '가로 스크롤 없음 (1280px)')
    pg.screenshot(path=f'{SHOT}/i18n-07-en-desktop.png', full_page=False)

    # ---------------- 13. 기존 저장본(명단 없던 버전) 자동 마이그레이션 ----------------
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.evaluate("""() => {
      const s = { ver: 1, term: '2027년 2월 학위수여식', pools: JSON.parse(JSON.stringify(UG_SEED.pools)),
        apps: [{ id:'app_old', code:'UG-0007', seq:7, storageNo:'통계-001', poolId:'A', poolName:'통계학과',
                 college:'자연과학대학', major:'통계학과', studentNo:'202012345', name:'홍길동',
                 phone:'010-0000-0001', size:'M', status:'미수령', createdAt:new Date().toISOString(),
                 rentedAt:null, returnedAt:null, returnedBy:null, hanger:null, stockReleased:false }],
        seq:7, counters:{A:1}, settings:{restockOnReturn:true} };
      localStorage.setItem('ug_gown_demo_v1', JSON.stringify(s));
    }""")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(300)
    c(pg.evaluate("Store.getRoster().length") == 8, '옛 저장본 → 졸업자 명단 8명 자동 보충')
    c(pg.evaluate("Store.getState().settings.rosterCheck") is True, '옛 저장본 → 명단 검증 기본 ON')
    c(pg.evaluate("Store.getApps().length") == 1, '옛 신청 기록 유지')
    c('UG-0007' in pg.inner_text('#staffList'), '옛 신청이 명단에 표시')

    c(not [e for e in errs if 'favicon' not in e], f'콘솔/스크립트 오류 없음 {errs[:3]}')
    b.close()

srv.shutdown()
print(f'\n===== 통과 {len(ok)} · 실패 {len(bad)} =====')
for f in bad:
    print(' -', f)
sys.exit(1 if bad else 0)
