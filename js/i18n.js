/* =========================================================================
 * i18n.js — 한국어 / English 전환
 * -------------------------------------------------------------------------
 *  · 화면 문구는 t('key', {변수}) 로 꺼내 씁니다. (기본 ko)
 *  · 정적 HTML은 data-i18n / data-i18n-html / data-i18n-ph 속성으로 바뀝니다.
 *  · 학과·학부·상태·학기 이름은 부산대학교 공식 영문 명칭으로 바꿔 표시합니다.
 *      (학부/학과 영문명: PNU 영문 홈페이지 · Exchange Fact Sheet 기준)
 *  · 선택 언어는 localStorage(ug_lang_v1)에 기억됩니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  var STORE_KEY = 'ug_lang_v1';
  var lang = 'ko';
  try {
    var saved = global.localStorage && global.localStorage.getItem(STORE_KEY);
    if (saved === 'ko' || saved === 'en') lang = saved;
  } catch (e) { /* 저장소를 못 쓰면 한국어 */ }

  /* ------------------------------ 사전 ------------------------------ */
  var KO = {
    'doc.title': '부산대학교 학위복 대여 신청 · 유니브굿즈',
    'doc.desc': '부산대학교 학위복 대여 신청 및 QR 대여·반납 (유니브굿즈 · 박사가운사)',

    'header.title': '부산대학교 학위복 대여',
    'header.sub': '유니브굿즈 · 박사가운사 공식대리점',
    'header.demo': '데모',
    'header.langGroup': '언어 선택',
    'header.langKo': '한국어',
    'header.langEn': 'English',

    'tab.student': '학생 신청',
    'tab.staff': '현장 스태프',
    'tab.admin': '관리자',

    /* --- 학생 신청 --- */
    'student.title': '학위복 대여 신청',
    'student.intro': '학과와 사이즈를 선택하고 신청하면 <b>개인 QR코드</b>가 발급됩니다.<br>학위수여식 당일 부스에서 QR을 보여 주세요.',
    'student.step1': '학과 선택',
    'student.deptLabel': '학부 · 학과',
    'student.deptPlaceholder': '학과를 선택해 주세요',
    'student.step2': '사이즈 선택',
    'student.sizeHint': '학과를 먼저 선택하면 남은 수량이 표시됩니다.',
    'student.sizeNote': '학사복이라 학위 색상 선택은 없습니다.',
    'student.step3': '신청자 정보',
    'student.studentNo': '학번',
    'student.studentNoPh': '예: 202012345',
    'student.name': '이름',
    'student.namePh': '예: 홍길동',
    'student.phone': '연락처 (당일 안내용)',
    'student.phonePh': '010-0000-0000',
    'student.agree1': '학위수여식 당일 반납에 동의합니다. <em>(미반납 시 다음 학기 대여 제한)</em>',
    'student.agree2': '<b>[필수]</b> 미반납 또는 파손 시 소속 학과 통보 및 실비 변상에 동의합니다.',
    'student.submit': '신청하고 QR코드 받기',
    'student.sharedTag': ' (재고 공유)',
    'student.sizeRemain': '잔여 {n}벌',
    'student.sizeSold': '잔여 0',
    'student.stockUnit': '벌',
    'student.soldoutSome': '선택하신 사이즈({size})는 품절입니다. 현재 남은 사이즈({list}) 중에서 선택해 주세요.',
    'student.soldoutNone': '선택하신 사이즈({size})는 품절입니다. 현재 남은 사이즈가 없습니다. 현장 운영팀(1688-0147)에 문의해 주세요.',
    'student.soldoutItem': '{z} {n}벌',
    'student.pickDept': '학과를 선택해 주세요.',
    'student.pickSize': '사이즈를 선택해 주세요.',
    'student.errStudentNo': '학번을 정확히 입력해 주세요.',
    'student.errName': '이름을 입력해 주세요.',
    'student.errPhone': '연락처를 정확히 입력해 주세요.',
    'student.errAgree1': '반납 동의에 체크해 주세요.',
    'student.errAgree2': '미반납·파손 시 학과 통보 및 실비 변상 동의(필수)에 체크해 주세요.',
    'student.doneTitle': '신청이 완료되었습니다',
    'student.doneSub': '아래 QR을 저장해 두세요. 학위수여식 당일 부스에서 스캔합니다.',
    'student.storageLabel': '보관 순번',
    'student.storageHint': '신분증·보관물품 지퍼백에 이 번호를 적어 주세요',
    'student.qrSizeLine': '{major} · {size} 사이즈',
    'student.dtName': '이름',
    'student.dtStudentNo': '학번',
    'student.dtDept': '학과',
    'student.dtSize': '사이즈',
    'student.dtApplied': '신청 시각',
    'student.dtStorage': '보관 순번',
    'student.dtStatus': '상태',
    'student.saveQr': 'QR 저장 (PNG)',
    'student.demoRent': '📱 대여 처리 데모',
    'student.rosterNote': '졸업자 명단(학과·학번·이름)과 일치해야 신청됩니다.',
    'student.rosterExample': '테스트 예시: {list}',
    'student.rosterMismatch': '입력하신 학과·학번·성명이 졸업자 명단과 일치하지 않습니다. 소속 학과를 다시 확인하거나 문의(1688-0147)해 주세요.',
    'student.qrHint': 'QR에는 <b>?scan={code}</b> 주소가 들어 있어, 휴대폰 카메라로 찍으면 스태프 화면이 바로 열립니다.',
    'student.savedToast': '{name} 파일로 저장했습니다.',
    'student.appliedToast': '신청 완료 · {code}',

    /* --- 현장 스태프 --- */
    'staff.title': '현장 스태프 · QR 대여/반납',
    'staff.intro': '학생 QR을 <b>한 번 스캔하면 대여</b>, <b>같은 QR을 다시 스캔하면 반납</b>입니다.',
    'staff.step1': 'QR 스캔',
    'staff.scanStart': '📷 카메라로 스캔',
    'staff.scanStop': '카메라 끄기',
    'staff.scanFile': 'QR 이미지 선택',
    'staff.scanHint': 'QR코드를 사각형 안에 맞춰 주세요',
    'staff.manualPh': '신청번호(예: UG-0001) · 학번 · 이름 · 연락처',
    'staff.search': '조회',
    'staff.hint': '학생 휴대폰 카메라로 QR을 찍어도 이 화면이 바로 열립니다. 별도 장비 없이 <b>스태프 휴대폰만으로 4명 운영</b>이 가능합니다.',
    'staff.listTitle': '신청 목록',
    'staff.refresh': '새로고침',
    'staff.listHint': '데모에서는 아래 <b>“QR 스캔 테스트”</b>를 누르면 실제 카메라 없이 10초 만에 대여→반납을 확인할 수 있습니다.',
    'staff.testScan': 'QR 스캔 테스트',
    'staff.empty': '아직 신청이 없습니다.<br>‘학생 신청’ 탭에서 한 건 신청해 보세요.',
    'staff.hangerLabel': '옷걸이 번호 · 바코드 <span style="font-weight:600;color:#8b98ad">(선택)</span>',
    'staff.hangerPh': '예: GOWN-M-012 — 스캐너로 찍거나 직접 입력',
    'staff.hangerHint': '비워 두어도 됩니다. 스태프 휴대폰만으로 운영하므로 별도 장비·비용이 없습니다.',
    'staff.hangerHang': '같은 옷걸이 번호가 이미 대여 중입니다. 메모만 기록했습니다.',
    'staff.rentBtn': '대여 완료 처리',
    'staff.rentHint': '학생에게 학위복을 건넨 뒤 눌러 주세요. 대여 시각이 기록됩니다.',
    'staff.returnBtn': '반납 완료 처리',
    'staff.returnHintOn': '반납하면 {size} 사이즈 재고가 자동으로 복구됩니다.',
    'staff.returnHintOff': '현재 설정: 반납해도 재고에 더하지 않고 케어 대기로 분리됩니다.',
    'staff.alreadyReturned': '이미 반납 완료된 건입니다.',
    'staff.returnedLine': '반납 시각 {time} · 중복 처리는 되지 않습니다.',
    'staff.canceledMsg': '취소된 신청입니다.',
    'staff.canceledHint': '현장 운영팀에 문의해 주세요.',
    'staff.nextStudent': '다음 학생 스캔',
    'staff.keepNote': '신분증·보관물품 지퍼백에 이 번호로 보관 · 반납 시 바로 찾기',
    'staff.sizeLabel': 'SIZE',
    'staff.tlApplied': '신청 접수',
    'staff.tlRent': '대여',
    'staff.tlRentWait': '대여 (대기)',
    'staff.tlReturn': '반납',
    'staff.tlReturnWait': '반납 (대기)',
    'staff.remainLine': '{major} · {size} 현재 잔여 <b>{n}벌</b> · 연락처 {phone}',
    'staff.remainHanger': ' · 옷걸이 <b>{hanger}</b>',
    'staff.rentDone': '✅ <b>대여 완료</b> — {time} 대여 처리했습니다.',
    'staff.rentDoneHanger': ' 옷걸이 {hanger} 기록.',
    'staff.rentDoneHint': ' 같은 QR을 다시 스캔하면 반납입니다.',
    'staff.returnDone': '✅ <b>반납 완료</b> — {time} 처리했습니다.',
    'staff.returnRestocked': ' 재고 {size} {n}벌로 복구되었습니다.',
    'staff.rentToast': '대여 완료 · {code}',
    'staff.returnToast': '반납 완료 · {code}',
    'staff.unknownQr': '등록되지 않은 QR입니다.',
    'staff.unknownQrRead': '읽은 내용: {code}',
    'staff.unknownQrHint': '신청번호를 다시 확인하거나 관리자에게 문의해 주세요.',
    'staff.notFound': '신청 내역을 찾을 수 없습니다.',
    'staff.notFoundHint': '신청번호(UG-0001)·학번·이름·연락처 중 하나로 다시 조회해 주세요.',
    'staff.enterQuery': '신청번호 또는 이름을 입력해 주세요.',
    'staff.listRefreshed': '목록을 새로고침했습니다.',
    'staff.cameraUnsupported': '이 브라우저에서는 카메라를 열 수 없습니다. QR 이미지 선택 또는 신청번호 조회를 사용해 주세요.',
    'staff.cameraOpening': '카메라를 여는 중…',
    'staff.cameraDenied': '카메라 권한이 거부되었습니다. 브라우저 주소창의 카메라 권한을 허용해 주세요.',
    'staff.cameraError': '카메라를 열 수 없습니다. (HTTPS 또는 localhost에서 동작)',
    'staff.noCameraInApp': '앱 화면에서는 카메라를 직접 열 수 없습니다. QR 이미지 선택 또는 신청번호 조회를 사용해 주세요.',
    'staff.imgNoQr': '이미지에서 QR을 읽지 못했습니다. 밝은 곳에서 다시 찍어 주세요.',
    'staff.imgFail': '이미지를 열 수 없습니다.',
    'staff.scanTestOk': '{name} · {code}',

    /* --- 관리자 --- */
    'admin.banner': '<b>데모 버전 안내</b> — 지금은 모든 신청·대여·재고가 <b>이 브라우저(localStorage)에만</b> 저장되어 다른 기기와 공유되지 않습니다. 900명 본행사에서는 <b>실시간 공유 DB</b>로 전환되어 여러 부스의 스태프가 동시에 처리할 수 있습니다.',
    'admin.statTotal': '전체 신청',
    'admin.statReady': '미수령',
    'admin.statRented': '대여중 (미반납)',
    'admin.statReturned': '반납완료',
    'admin.statStock': '총 보유',
    'admin.statRemaining': '총 잔여',
    'admin.unitCount': '건',
    'admin.unitGown': '벌',
    'admin.stockTitle': '학과별 보유 수량',
    'admin.csvDown': 'CSV 내려받기',
    'admin.csvApply': 'CSV 반영',
    'admin.reset': '초기화',
    'admin.stockHint': '숫자를 바꾸면 <b>바로 저장</b>됩니다. 2027년 수량 변경·학과 추가에 그대로 사용하세요.',
    'admin.thCollege': '학부',
    'admin.thDept': '학과 / 재고그룹',
    'admin.thInUse': '사용중',
    'admin.thStockAria': '보유수량',
    'admin.deleteTitle': '학과 삭제',
    'admin.deleteAria': '{name} 삭제',
    'admin.tableHint': '표는 좌우로 넘겨서 볼 수 있습니다. →',
    'admin.addSummary': '＋ 학과(재고그룹) 추가',
    'admin.lblCollege': '학부',
    'admin.phCollege': '예: 공과대학',
    'admin.lblName': '학과명',
    'admin.phName': '예: 기계공학부',
    'admin.lblMajor': '신청 화면에 노출할 학과명 (쉼표로 여러 개)',
    'admin.phMajor': '비우면 학과명과 동일',
    'admin.addBtn': '학과 추가',
    'admin.appsTitle': '신청 · 대여 · 반납 현황',
    'admin.appsCsv': '정산용 CSV',
    'admin.filterAllDepts': '전체 학과',
    'admin.filterAllStatus': '전체 상태',
    'admin.onlyUnreturned': '미반납(대여중)만',
    'admin.searchPh': '이름 · 학번 · 신청번호',
    'admin.thCode': '신청번호',
    'admin.thStorage': '보관 순번',
    'admin.thDept': '학과',
    'admin.thStudentNo': '학번',
    'admin.thName': '이름',
    'admin.thSize': '사이즈',
    'admin.thStatus': '상태',
    'admin.thApplied': '신청',
    'admin.thRented': '대여',
    'admin.thReturned': '반납',
    'admin.settings': '운영 설정',
    'admin.restockLabel': '반납 시 재고 자동 복구 <em>(끄면 반납한 벌은 케어 대기로 빠지고 잔여에 더해지지 않습니다)</em>',
    'admin.resetData': '데이터 초기화',
    'admin.resetAllBtn': '모든 신청·재고를 처음 상태로',
    'admin.shareTag': '{n}개 학과 공유',
    'admin.stockLeftInline': '잔여 {n}',
    'admin.usedUnit': '{n}벌',
    'admin.footSum': '합계 · {n}개 학과',
    'admin.footTotal': '총 보유 {n}벌',
    'admin.footRemain': '잔여 {n}벌',
    'admin.emptyFilter': '조건에 맞는 신청이 없습니다.',
    'admin.emptyAll': '아직 신청이 없습니다. ‘학생 신청’ 탭에서 테스트해 보세요.',
    'admin.cancelBtn': '취소',
    'admin.appsCount': '표시 {shown}건 / 전체 {total}건 · 미반납(대여중) {rented}건',
    'admin.csvStockFile': '학위복_보유수량_{date}.csv',
    'admin.csvAppsFile': '학위복_정산_{date}.csv',
    'admin.toastCsvSaved': '보유수량 CSV를 내려받았습니다.',
    'admin.toastCsvEmpty': 'CSV에 데이터가 없습니다.',
    'admin.toastCsvFormat': 'CSV 형식이 맞지 않습니다. (학부, 학과, S, M, L, XL 열 필요)',
    'admin.toastCsvApplied': 'CSV 반영 완료 — 추가 {added}개 · 갱신 {updated}개',
    'admin.toastDeleted': '학과를 삭제했습니다.',
    'admin.toastAdded': '학과를 추가했습니다.',
    'admin.toastStockReset': '보유 수량을 원본으로 되돌렸습니다.',
    'admin.toastResetAll': '데모 데이터를 초기화했습니다.',
    'admin.toastNoAppsCsv': '내려받을 신청 내역이 없습니다.',
    'admin.toastAppsCsv': '{n}건 정산 CSV를 내려받았습니다.',
    'admin.toastRestockOn': '반납 시 재고 자동 복구: 켜짐',
    'admin.toastRestockOff': '반납 시 재고 자동 복구: 꺼짐 (케어 대기로 분리)',
    'admin.confirmDelete': '「{name}」 학과를 삭제할까요?\n신청·대여 이력이 있는 학과는 삭제되지 않습니다.',
    'admin.confirmDeleteOk': '삭제',
    'admin.confirmCancel': '{code} 신청을 취소할까요? 재고가 복구됩니다.',
    'admin.confirmCancelOk': '취소 처리',
    'admin.toastCanceled': '{code} 신청을 취소했습니다.',
    'admin.confirmStockReset': '보유 수량을 엑셀 원본(16개 학과 · 455벌)으로 되돌릴까요?\n신청 내역은 그대로 유지됩니다.',
    'admin.confirmStockResetOk': '되돌리기',
    'admin.confirmResetAll': '모든 신청·대여 기록과 수정한 재고를 지우고 처음 상태로 되돌릴까요?\n이 작업은 되돌릴 수 없습니다.',
    'admin.confirmResetAllOk': '초기화',

    'admin.rosterTitle': '졸업자 명단 관리',
    'admin.rosterToggle': '명단 검증 사용 — 학과·학번·이름이 일치할 때만 신청',
    'admin.rosterHint': '엑셀의 실제 학생 명단은 코드에 넣지 않았습니다. 지금은 데모용 가상 인원만 들어 있으니, 행사 전에 학과에서 받은 명단 CSV를 올려 주세요. (열: 학과, 학번, 이름)',
    'admin.rosterSampleTag': '테스트용 예시(샘플)',
    'admin.rosterOffWarn': '검증이 꺼져 있어 누구나 신청할 수 있습니다.',
    'admin.rosterCsvDown': '명단 CSV 내려받기',
    'admin.rosterCsvUp': '명단 CSV 올리기',
    'admin.rosterClear': '명단 전체 삭제',
    'admin.rosterSearchPh': '학과 · 학번 · 이름 검색',
    'admin.rosterEmpty': '등록된 명단이 없습니다. CSV를 올리거나 아래에서 한 명씩 추가해 주세요.',
    'admin.rosterThDept': '학과',
    'admin.rosterThNo': '학번',
    'admin.rosterThName': '이름',
    'admin.rosterLblDept': '학과',
    'admin.rosterLblNo': '학번',
    'admin.rosterLblName': '이름',
    'admin.rosterAdd': '명단에 추가',
    'admin.rosterCountLine': '표시 {shown} / 전체 {total}명',
    'admin.rosterDeleteAria': '{name}({no}) 명단에서 삭제',
    'admin.rosterCsvFile': '졸업자명단_{date}.csv',
    'admin.confirmRosterClear': '졸업자 명단을 모두 지울까요?\n명단이 비면 명단 검증이 켜져 있어도 아무도 신청할 수 없습니다.',
    'admin.confirmRosterClearOk': '전체 삭제',
    'admin.confirmRosterDelete': '명단에서 {name}({no}) 학생을 삭제할까요?\n삭제하면 이 학생은 신청할 수 없게 됩니다.',
    'admin.confirmRosterDeleteOk': '삭제',
    'admin.toastRosterAdded': '명단에 추가했습니다.',
    'admin.toastRosterDeleted': '명단에서 삭제했습니다.',
    'admin.toastRosterImported': '명단 CSV 반영 — 추가 {added}명 · 건너뜀 {skipped}명',
    'admin.toastRosterCleared': '졸업자 명단을 모두 지웠습니다.',
    'admin.toastRosterCsvEmpty': 'CSV에 명단이 없습니다.',
    'admin.toastRosterCsvFormat': 'CSV 형식이 맞지 않습니다. (학과, 학번, 이름 열 필요)',
    'admin.toastRosterCheckOn': '명단 검증: 켜짐',
    'admin.toastRosterCheckOff': '명단 검증: 꺼짐 (누구나 신청할 수 있습니다)',

    'footer.line1': '유니브굿즈 · 박사가운사(부울경 공식대리점) · 문의 1688-0147',
    'footer.line2': '데모 데이터 출처: 2026학위복_통합.xlsx 케어수량(16개 학과 · 455벌) · 학생 개인정보 미포함',

    'status.ready': '미수령',
    'status.rented': '대여중',
    'status.returned': '반납완료',
    'status.canceled': '취소',

    'common.cancel': '취소',
    'common.ok': '확인',

    'app.scanNotFound': 'QR을 읽었지만 신청 내역을 찾지 못했습니다.',

    'qr.aria': '학위복 신청 QR코드',
    'qr.imgTitle': '부산대학교 학위복 {size} 사이즈',
    'qr.brand': '유니브굿즈 · 박사가운사',
    'qr.file': '학위복_QR_{code}.png',

    /* --- 저장소(store.js) 안내문 --- */
    'store.pickDept': '학과를 먼저 선택해 주세요.',
    'store.pickSize': '사이즈를 선택해 주세요.',
    'store.soldout': '선택하신 사이즈는 품절입니다. 다른 사이즈를 선택해 주세요.',
    'store.dup': '이미 신청 내역이 있습니다. (신청번호 {code})',
    'store.notFound': '신청 내역을 찾을 수 없습니다.',
    'store.alreadyRented': '이미 대여 중인 건입니다.',
    'store.alreadyReturned': '이미 반납 완료된 건입니다.',
    'store.isCanceled': '취소된 신청입니다.',
    'store.notRented': '아직 대여 처리되지 않은 건입니다. 먼저 대여 완료 처리해 주세요.',
    'store.cantCancelReturned': '이미 반납 완료된 건은 취소할 수 없습니다.',
    'store.nameRequired': '학과명을 입력해 주세요.',
    'store.nameExists': '같은 이름의 학과가 이미 있습니다.',
    'store.deleteUsed': '신청·대여 이력이 {n}건 있어 삭제할 수 없습니다.',
    'store.noRows': '반영할 행이 없습니다.',
    'store.rosterDeptRequired': '학과를 선택해 주세요.',
    'store.rosterNoRequired': '학번을 입력해 주세요.',
    'store.rosterNameRequired': '이름을 입력해 주세요.',
    'store.rosterExists': '이미 명단에 있는 학생입니다.'
  };

  var EN = {
    'doc.title': 'PNU Graduation Gown Rental · UNIVGOODS',
    'doc.desc': 'Pusan National University graduation gown rental with QR-based rent and return (UNIVGOODS · Baksagaunsa)',

    'header.title': 'PNU Gown Rental',
    'header.sub': 'UNIVGOODS · Baksagaunsa Official Agent',
    'header.demo': 'Demo',
    'header.langGroup': 'Language',
    'header.langKo': '한국어',
    'header.langEn': 'English',

    'tab.student': 'Student',
    'tab.staff': 'Staff',
    'tab.admin': 'Admin',

    'student.title': 'Gown Rental Application',
    'student.intro': 'Choose your department and size, and a <b>personal QR code</b> is issued.<br>Show the QR at the gown booth on commencement day.',
    'student.step1': 'Choose your department',
    'student.deptLabel': 'College · Department',
    'student.deptPlaceholder': 'Select your department',
    'student.step2': 'Choose your size',
    'student.sizeHint': 'Pick a department first to see the remaining stock.',
    'student.sizeNote': 'Bachelor’s gown only — there is no degree color to choose.',
    'student.step3': 'Applicant details',
    'student.studentNo': 'Student ID',
    'student.studentNoPh': 'e.g. 202012345',
    'student.name': 'Full name',
    'student.namePh': 'e.g. Hong Gildong',
    'student.phone': 'Phone number (for event-day contact)',
    'student.phonePh': '010-0000-0000',
    'student.agree1': 'I agree to return the gown on commencement day. <em>(Failure to return limits rental in the next semester.)</em>',
    'student.agree2': '<b>[Required]</b> I agree that my department will be notified and that I will reimburse the actual cost if the gown is not returned or is damaged.',
    'student.submit': 'Apply and get my QR code',
    'student.sharedTag': ' (shared stock)',
    'student.sizeRemain': 'Remaining: {n}',
    'student.sizeSold': 'Sold Out',
    'student.stockUnit': ' left',
    'student.soldoutSome': 'Size {size} is sold out. Please choose one of the available sizes: {list}.',
    'student.soldoutNone': 'Size {size} is sold out and no sizes are left. Please contact the on-site team at 1688-0147.',
    'student.soldoutItem': '{z}: {n} left',
    'student.pickDept': 'Please choose your department.',
    'student.pickSize': 'Please choose a size.',
    'student.errStudentNo': 'Please enter your student ID.',
    'student.errName': 'Please enter your name.',
    'student.errPhone': 'Please enter a valid phone number.',
    'student.errAgree1': 'Please check the return agreement.',
    'student.errAgree2': 'Please check the required agreement on late return and damage.',
    'student.doneTitle': 'Your application is complete',
    'student.doneSub': 'Save the QR below. It is scanned at the booth on commencement day.',
    'student.storageLabel': 'Storage No.',
    'student.storageHint': 'Write this number on your ID card and on the storage bag',
    'student.qrSizeLine': '{major} · Size {size}',
    'student.dtName': 'Name',
    'student.dtStudentNo': 'Student ID',
    'student.dtDept': 'Department',
    'student.dtSize': 'Size',
    'student.dtApplied': 'Applied',
    'student.dtStorage': 'Storage No.',
    'student.dtStatus': 'Status',
    'student.saveQr': 'Save QR (PNG)',
    'student.demoRent': '📱 Demo: mark as rented',
    'student.rosterNote': 'Your department, student ID and name must match the graduation roster.',
    'student.rosterExample': 'Test examples: {list}',
    'student.rosterMismatch': 'Your department, student ID, and name do not match the graduation roster. Please check your department or contact 1688-0147.',
    'student.qrHint': 'The QR contains <b>?scan={code}</b>, so a phone camera opens the staff screen right away.',
    'student.savedToast': 'Saved as {name}.',
    'student.appliedToast': 'Applied · {code}',

    'staff.title': 'On-site Staff · QR Rent & Return',
    'staff.intro': '<b>Scan a student’s QR once to rent</b>; <b>scan the same QR again to return</b>.',
    'staff.step1': 'Scan QR',
    'staff.scanStart': '📷 Scan with camera',
    'staff.scanStop': 'Turn camera off',
    'staff.scanFile': 'Choose a QR image',
    'staff.scanHint': 'Fit the QR code inside the frame',
    'staff.manualPh': 'Application No. (e.g. UG-0001) · Student ID · Name · Phone',
    'staff.search': 'Search',
    'staff.hint': 'A student can also open this screen by scanning the QR with a phone camera. <b>Four staff can run a booth with phones alone</b>, with no extra equipment.',
    'staff.listTitle': 'Applications',
    'staff.refresh': 'Refresh',
    'staff.listHint': 'In this demo, tap <b>“Test QR scan”</b> below to check rent → return in ten seconds without a camera.',
    'staff.testScan': 'Test QR scan',
    'staff.empty': 'No applications yet.<br>Apply once on the “Student” tab to try it.',
    'staff.hangerLabel': 'Hanger No. · barcode <span style="font-weight:600;color:#8b98ad">(optional)</span>',
    'staff.hangerPh': 'e.g. GOWN-M-012 — scan or type it',
    'staff.hangerHint': 'You can leave it blank. Staff run the booth with their phones, so no extra equipment is needed.',
    'staff.hangerHang': 'That hanger number is already on loan. Only the note was saved.',
    'staff.rentBtn': 'Complete rental',
    'staff.rentHint': 'Tap after handing the gown to the student. The rental time is recorded.',
    'staff.returnBtn': 'Complete return',
    'staff.returnHintOn': 'Returning restores stock for size {size} automatically.',
    'staff.returnHintOff': 'Current setting: returned gowns go to care and are not added back to stock.',
    'staff.alreadyReturned': 'This gown has already been returned.',
    'staff.returnedLine': 'Returned at {time} · it cannot be processed twice.',
    'staff.canceledMsg': 'This application was canceled.',
    'staff.canceledHint': 'Please contact the on-site team.',
    'staff.nextStudent': 'Scan the next student',
    'staff.keepNote': 'Stored under this number with the ID card and belongings · easy to find at return',
    'staff.sizeLabel': 'SIZE',
    'staff.tlApplied': 'Application',
    'staff.tlRent': 'Rental',
    'staff.tlRentWait': 'Rental (pending)',
    'staff.tlReturn': 'Return',
    'staff.tlReturnWait': 'Return (pending)',
    'staff.remainLine': '{major} · {size} · <b>{n} left</b> · Phone {phone}',
    'staff.remainHanger': ' · Hanger <b>{hanger}</b>',
    'staff.rentDone': '✅ <b>Rental complete</b> — processed at {time}.',
    'staff.rentDoneHanger': ' Hanger {hanger} recorded.',
    'staff.rentDoneHint': ' Scan the same QR again to return it.',
    'staff.returnDone': '✅ <b>Return complete</b> — processed at {time}.',
    'staff.returnRestocked': ' Stock restored to {n} for size {size}.',
    'staff.rentToast': 'Rented · {code}',
    'staff.returnToast': 'Returned · {code}',
    'staff.unknownQr': 'This QR is not registered.',
    'staff.unknownQrRead': 'Read: {code}',
    'staff.unknownQrHint': 'Check the application number again or ask an administrator.',
    'staff.notFound': 'No application found.',
    'staff.notFoundHint': 'Search again with the application number (UG-0001), student ID, name or phone number.',
    'staff.enterQuery': 'Enter an application number or a name.',
    'staff.listRefreshed': 'List refreshed.',
    'staff.cameraUnsupported': 'This browser cannot open the camera. Use a QR image or search by application number.',
    'staff.cameraOpening': 'Opening the camera…',
    'staff.cameraDenied': 'Camera permission was denied. Allow the camera in your browser’s address bar.',
    'staff.cameraError': 'The camera could not be opened. (It works on HTTPS or localhost.)',
    'staff.noCameraInApp': 'The in-app screen cannot open the camera. Use a QR image or search by application number.',
    'staff.imgNoQr': 'No QR code was found in the image. Try again in better light.',
    'staff.imgFail': 'The image could not be opened.',
    'staff.scanTestOk': '{name} · {code}',

    'admin.banner': '<b>About this demo</b> — applications, rentals and stock are stored <b>only in this browser (localStorage)</b> and are not shared with other devices. For the 900-student event it switches to a <b>shared real-time database</b>, so staff at several booths can work at the same time.',
    'admin.statTotal': 'Applications',
    'admin.statReady': 'Unclaimed',
    'admin.statRented': 'On loan (unreturned)',
    'admin.statReturned': 'Returned',
    'admin.statStock': 'Total stock',
    'admin.statRemaining': 'Remaining',
    'admin.unitCount': '',
    'admin.unitGown': ' gowns',
    'admin.stockTitle': 'Stock by department',
    'admin.csvDown': 'Download CSV',
    'admin.csvApply': 'Apply CSV',
    'admin.reset': 'Reset',
    'admin.stockHint': 'Changes are <b>saved immediately</b>. Use this table for 2027 quantities or new departments.',
    'admin.thCollege': 'College',
    'admin.thDept': 'Department / stock group',
    'admin.thInUse': 'In use',
    'admin.thStockAria': 'stock',
    'admin.deleteTitle': 'Delete department',
    'admin.deleteAria': 'Delete {name}',
    'admin.tableHint': 'Scroll the table sideways →',
    'admin.addSummary': '＋ Add a department (stock group)',
    'admin.lblCollege': 'College',
    'admin.phCollege': 'e.g. College of Engineering',
    'admin.lblName': 'Department name',
    'admin.phName': 'e.g. School of Mechanical Engineering',
    'admin.lblMajor': 'Names shown on the application screen (comma-separated)',
    'admin.phMajor': 'Leave blank to use the department name',
    'admin.addBtn': 'Add department',
    'admin.appsTitle': 'Applications · rentals · returns',
    'admin.appsCsv': 'CSV for settlement',
    'admin.filterAllDepts': 'All departments',
    'admin.filterAllStatus': 'All statuses',
    'admin.onlyUnreturned': 'Unreturned only',
    'admin.searchPh': 'Name · Student ID · Application No.',
    'admin.thCode': 'App. No.',
    'admin.thStorage': 'Storage No.',
    'admin.thDept': 'Department',
    'admin.thStudentNo': 'Student ID',
    'admin.thName': 'Name',
    'admin.thSize': 'Size',
    'admin.thStatus': 'Status',
    'admin.thApplied': 'Applied',
    'admin.thRented': 'Rented',
    'admin.thReturned': 'Returned',
    'admin.settings': 'Settings',
    'admin.restockLabel': 'Restock automatically on return <em>(off: returned gowns go to care and are not added back to stock)</em>',
    'admin.resetData': 'Reset data',
    'admin.resetAllBtn': 'Reset all applications and stock',
    'admin.shareTag': 'shared by {n} majors',
    'admin.stockLeftInline': '{n} left',
    'admin.usedUnit': '{n}',
    'admin.footSum': 'Total · {n} departments',
    'admin.footTotal': 'Total stock {n}',
    'admin.footRemain': '{n} remaining',
    'admin.emptyFilter': 'No applications match this filter.',
    'admin.emptyAll': 'No applications yet. Try one on the “Student” tab.',
    'admin.cancelBtn': 'Cancel',
    'admin.appsCount': 'Showing {shown} of {total} · on loan {rented}',
    'admin.csvStockFile': 'gown_stock_{date}.csv',
    'admin.csvAppsFile': 'gown_settlement_{date}.csv',
    'admin.toastCsvSaved': 'Stock CSV downloaded.',
    'admin.toastCsvEmpty': 'The CSV has no data.',
    'admin.toastCsvFormat': 'The CSV format is wrong. (Columns for college, department, S, M, L, XL are needed.)',
    'admin.toastCsvApplied': 'CSV applied — {added} added · {updated} updated',
    'admin.toastDeleted': 'Department deleted.',
    'admin.toastAdded': 'Department added.',
    'admin.toastStockReset': 'Stock restored to the original quantities.',
    'admin.toastResetAll': 'Demo data reset.',
    'admin.toastNoAppsCsv': 'There are no applications to download.',
    'admin.toastAppsCsv': 'Settlement CSV with {n} rows downloaded.',
    'admin.toastRestockOn': 'Restock on return: on',
    'admin.toastRestockOff': 'Restock on return: off (returned gowns go to care)',
    'admin.confirmDelete': 'Delete the department “{name}”?\nDepartments with application or rental records cannot be deleted.',
    'admin.confirmDeleteOk': 'Delete',
    'admin.confirmCancel': 'Cancel application {code}? Its stock will be restored.',
    'admin.confirmCancelOk': 'Cancel it',
    'admin.toastCanceled': 'Application {code} canceled.',
    'admin.confirmStockReset': 'Restore stock to the original quantities (16 departments · 455 gowns)?\nApplications are kept.',
    'admin.confirmStockResetOk': 'Restore',
    'admin.confirmResetAll': 'Erase every application, rental and stock change and return to the first state?\nThis cannot be undone.',
    'admin.confirmResetAllOk': 'Reset',

    'admin.rosterTitle': 'Graduation roster',
    'admin.rosterToggle': 'Verify against the roster — apply only when department, ID and name match',
    'admin.rosterHint': 'The real student list from the spreadsheet is not in the code. Only fictional demo entries are included now — before the event, upload the roster CSV from each department. (Columns: department, student ID, name)',
    'admin.rosterSampleTag': 'Test examples (sample)',
    'admin.rosterOffWarn': 'Verification is off, so anyone can apply.',
    'admin.rosterCsvDown': 'Download roster CSV',
    'admin.rosterCsvUp': 'Upload roster CSV',
    'admin.rosterClear': 'Delete the whole roster',
    'admin.rosterSearchPh': 'Search department · ID · name',
    'admin.rosterEmpty': 'No one is on the roster yet. Upload a CSV or add students below.',
    'admin.rosterThDept': 'Department',
    'admin.rosterThNo': 'Student ID',
    'admin.rosterThName': 'Name',
    'admin.rosterLblDept': 'Department',
    'admin.rosterLblNo': 'Student ID',
    'admin.rosterLblName': 'Name',
    'admin.rosterAdd': 'Add to roster',
    'admin.rosterCountLine': 'Showing {shown} of {total}',
    'admin.rosterDeleteAria': 'Remove {name} ({no}) from the roster',
    'admin.rosterCsvFile': 'graduation_roster_{date}.csv',
    'admin.confirmRosterClear': 'Delete the whole graduation roster?\nIf it is empty, nobody can apply even with verification on.',
    'admin.confirmRosterClearOk': 'Delete all',
    'admin.confirmRosterDelete': 'Remove {name} ({no}) from the roster?\nThat student will no longer be able to apply.',
    'admin.confirmRosterDeleteOk': 'Remove',
    'admin.toastRosterAdded': 'Added to the roster.',
    'admin.toastRosterDeleted': 'Removed from the roster.',
    'admin.toastRosterImported': 'Roster CSV applied — {added} added · {skipped} skipped',
    'admin.toastRosterCleared': 'The graduation roster is now empty.',
    'admin.toastRosterCsvEmpty': 'The CSV has no roster entries.',
    'admin.toastRosterCsvFormat': 'The CSV format is wrong. (Columns for department, student ID, name are needed.)',
    'admin.toastRosterCheckOn': 'Roster verification: on',
    'admin.toastRosterCheckOff': 'Roster verification: off (anyone can apply)',

    'footer.line1': 'UNIVGOODS · Baksagaunsa (Official Agent, Busan·Ulsan·Gyeongnam) · Tel. 1688-0147',
    'footer.line2': 'Demo data: 2026 gown workbook, care quantities (16 departments · 455 gowns) · no student personal data',

    'status.ready': 'Unclaimed',
    'status.rented': 'Rented',
    'status.returned': 'Returned',
    'status.canceled': 'Canceled',

    'common.cancel': 'Cancel',
    'common.ok': 'OK',

    'app.scanNotFound': 'The QR was read, but no matching application was found.',

    'qr.aria': 'Gown application QR code',
    'qr.imgTitle': 'PNU Graduation Gown · Size {size}',
    'qr.brand': 'UNIVGOODS · Baksagaunsa',
    'qr.file': 'PNU_Gown_QR_{code}.png',

    'store.pickDept': 'Please choose a department first.',
    'store.pickSize': 'Please choose a size.',
    'store.soldout': 'This size is sold out. Please choose another size.',
    'store.dup': 'You already have an application. (Application No. {code})',
    'store.notFound': 'No application found.',
    'store.alreadyRented': 'This gown is already rented.',
    'store.alreadyReturned': 'This gown has already been returned.',
    'store.isCanceled': 'This application was canceled.',
    'store.notRented': 'This gown has not been rented yet. Complete the rental first.',
    'store.cantCancelReturned': 'A returned gown cannot be canceled.',
    'store.nameRequired': 'Please enter a department name.',
    'store.nameExists': 'A department with the same name already exists.',
    'store.deleteUsed': 'It cannot be deleted because {n} application/rental records exist.',
    'store.noRows': 'There are no rows to apply.',
    'store.rosterDeptRequired': 'Please choose a department.',
    'store.rosterNoRequired': 'Please enter a student ID.',
    'store.rosterNameRequired': 'Please enter a name.',
    'store.rosterExists': 'This student is already on the roster.'
  };

  /* 부산대 공식 영문 학부·학과명 (PNU 영문 홈페이지 / Exchange Fact Sheet 기준) */
  var COLLEGE_EN = {
    '자연과학대학': 'College of Natural Sciences',
    '공과대학': 'College of Engineering',
    '예술대학': 'College of Arts',
    '나노과학기술대학': 'College of Nanoscience and Nanotechnology',
    '생명자원과학대학': 'College of Natural Resources and Life Sciences',
    '인문대학': 'College of Humanities'
  };

  var DEPT_EN = {
    '통계학과': 'Department of Statistics',
    '전기전자공학부 전기공학전공': 'School of Electrical and Electronics Engineering, Electrical Engineering Major',
    '전자공학전공': 'School of Electrical and Electronics Engineering, Electronic Engineering Major',
    '재료공학부': 'School of Materials Science and Engineering',
    '예술문화영상학과': 'Department of Art Culture and Image',
    '디자인학과': 'Department of Design',
    '나노메카트로닉스공학과': 'Department of Nanomechatronics Engineering',
    '나노에너지공학과': 'Department of Nanoenergy Engineering',
    '광메카트로닉스공학과': 'Department of Optics and Mechatronics Engineering',
    '나노융합기술학과': 'Department of Nanofusion Technology',
    '인지메카트로닉스공학과': 'Department of Cogno-Mechatronics Engineering',
    '식물생명과학과': 'Department of Plant Bioscience',
    '식품공학과': 'Department of Food Science and Technology',
    'IT 응용공학과': 'Department of Applied IT and Engineering',
    '바이오환경에너지학과': 'Department of Bioenvironmental Energy',
    '식품자원경제학과': 'Department of Food and Resource Economics',
    '원예생명과학과': 'Department of Horticultural Bioscience',
    '원예생명과학과(재직자)': 'Department of Horticultural Bioscience (working students)',
    '고고학과': 'Department of Archaeology',
    '불어불문학과': 'Department of French Language and Literature',
    '국어국문학': 'Department of Korean Language and Literature'
  };

  var POOL_EN = {
    '통계학과': 'Department of Statistics',
    '전기전자공학부 전기공학전공': 'School of Electrical and Electronics Engineering · Electrical Engineering Major',
    '전자공학전공': 'School of Electrical and Electronics Engineering · Electronic Engineering Major',
    '재료공학부': 'School of Materials Science and Engineering',
    '예술문화영상학과': 'Department of Art Culture and Image',
    '디자인학과': 'Department of Design',
    '나노과학기술대학 (5개 전공 공용)': 'College of Nanoscience and Nanotechnology (5 majors share one stock)',
    '식물생명과학과': 'Department of Plant Bioscience',
    '식품공학과': 'Department of Food Science and Technology',
    'IT 응용공학과': 'Department of Applied IT and Engineering',
    '바이오환경에너지학과': 'Department of Bioenvironmental Energy',
    '식품자원경제학과': 'Department of Food and Resource Economics',
    '원예생명과학과 (재직자 포함)': 'Department of Horticultural Bioscience (incl. working students)',
    '고고학과': 'Department of Archaeology',
    '불어불문학과': 'Department of French Language and Literature',
    '국어국문학': 'Department of Korean Language and Literature'
  };

  /* 공유 재고 안내 — 저장된 데이터에 영문 메모가 없어도 표시되도록 id로도 잡아 둔다 */
  var POOL_NOTE_EN = {
    H: 'The five majors of the College of Nanoscience and Nanotechnology share one stock of gowns.',
    N: 'Horticultural Bioscience and Horticultural Bioscience (working students) share one stock of gowns.'
  };

  var STATUS_EN = {
    '미수령': 'Unclaimed',
    '대여중': 'Rented',
    '반납완료': 'Returned',
    '취소': 'Canceled'
  };

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ------------------------------ 조회 ------------------------------ */
  function t(key, vars) {
    var table = lang === 'en' ? EN : KO;
    var s = table[key];
    if (s == null) s = KO[key];
    if (s == null) return key;
    if (vars) {
      s = String(s).replace(/\{(\w+)\}/g, function (m, k) {
        return vars[k] == null ? m : String(vars[k]);
      });
    }
    return s;
  }

  function isEn() { return lang === 'en'; }
  function getLang() { return lang; }

  function college(name) {
    if (!isEn() || !name) return name || '';
    return COLLEGE_EN[name] || name;
  }

  function dept(name) {
    if (!isEn() || !name) return name || '';
    return DEPT_EN[name] || name;
  }

  function poolName(name) {
    if (!isEn() || !name) return name || '';
    return POOL_EN[name] || DEPT_EN[name] || name;
  }

  function poolNote(pool) {
    if (!pool) return '';
    if (!isEn()) return pool.note || '';
    return POOL_NOTE_EN[pool.id] || pool.noteEn || '';
  }

  function status(name) {
    if (!isEn() || !name) return name || '';
    return STATUS_EN[name] || name;
  }

  function term(value) {
    var s = String(value || '');
    if (!isEn()) return s;
    var m = s.match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*학위수여식/);
    if (m) {
      var mm = MONTHS[Number(m[2]) - 1] || m[2] + '월';
      return mm + ' ' + m[1] + ' Commencement';
    }
    return s;
  }

  /* --------------------------- 화면 반영 --------------------------- */
  function apply(root) {
    var doc = root || document;
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n-html]'), function (el) {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n-ph]'), function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
    var title = doc.querySelector('title');
    if (title) title.textContent = t('doc.title');
    var desc = doc.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('doc.desc'));
    if (doc.documentElement) doc.documentElement.setAttribute('lang', isEn() ? 'en' : 'ko');
  }

  function paintSwitch() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setLang(next) {
    if (next !== 'ko' && next !== 'en') return;
    if (next === lang) { paintSwitch(); return; }
    lang = next;
    try { global.localStorage && global.localStorage.setItem(STORE_KEY, lang); } catch (e) {}
    apply();
    paintSwitch();
    document.dispatchEvent(new CustomEvent('ug:langChanged', { detail: { lang: lang } }));
  }

  function init() {
    apply();
    paintSwitch();
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-lang]') : null;
      if (!btn) return;
      setLang(btn.getAttribute('data-lang'));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.I18N = {
    t: t,
    apply: apply,
    setLang: setLang,
    getLang: getLang,
    isEn: isEn,
    college: college,
    dept: dept,
    poolName: poolName,
    poolNote: poolNote,
    status: status,
    term: term,
    enCollege: function (name) { return COLLEGE_EN[name] || ''; },
    enDept: function (name) { return DEPT_EN[name] || ''; },
    enPool: function (name) { return POOL_EN[name] || DEPT_EN[name] || ''; }
  };
  global.T = t;
})(window);
