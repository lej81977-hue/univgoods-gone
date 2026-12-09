/* =========================================================================
 * student.js — ① 학생 신청 화면
 *   학과 선택 → 사이즈별 잔여 확인(품절 차단) → 정보 입력 → 재고 즉시 차감
 *   → 개인 QR코드 발급(PNG 저장)
 * ========================================================================= */
(function (global) {
  'use strict';

  var S = global.Store, U = global.UI, QR = global.QR;
  var SIZES = S.SIZES;
  var cur = { poolId: '', size: '' };
  var lastApp = null;

  function el(id) { return document.getElementById(id); }

  /* ---------- 학과 목록 ---------- */
  function buildDeptOptions() {
    var sel = el('stuDept');
    var pools = S.getPools();
    var byCollege = {};
    var order = [];
    pools.forEach(function (p) {
      if (!byCollege[p.college]) { byCollege[p.college] = []; order.push(p.college); }
      byCollege[p.college].push(p);
    });
    var html = '<option value="">학과를 선택해 주세요</option>';
    order.forEach(function (col) {
      html += '<optgroup label="' + U.esc(col) + '">';
      byCollege[col].forEach(function (p) {
        p.majors.forEach(function (m) {
          var label = m + (p.majors.length > 1 ? ' (재고 공유)' : '');
          html += '<option value="' + U.esc(p.id) + '::' + U.esc(m) + '">' + U.esc(label) + '</option>';
        });
      });
      html += '</optgroup>';
    });
    sel.innerHTML = html;
  }

  /* ---------- 재고 패널 ---------- */
  function renderStock() {
    var panel = el('stuStock');
    var note = el('stuPoolNote');
    if (!cur.poolId) { panel.hidden = true; note.hidden = true; return; }
    var pool = S.getPool(cur.poolId);
    var rem = S.remainingAll(pool.id);
    panel.hidden = false;
    panel.innerHTML = SIZES.map(function (z) {
      var stock = Number(pool.stock[z] || 0);
      var left = rem[z];
      var ratio = stock ? Math.round((left / stock) * 100) : 0;
      var cls = left === 0 ? 'is-zero' : (left <= Math.max(1, Math.ceil(stock * 0.15)) ? 'is-low' : '');
      return '<div class="stock-cell ' + cls + '">' +
        '<div class="sz">' + z + '</div>' +
        '<div class="num">' + left + '<small>벌</small></div>' +
        '<div class="bar"><i style="width:' + ratio + '%"></i></div>' +
        '</div>';
    }).join('');
    if (pool.note) { note.hidden = false; note.textContent = 'ℹ️ ' + pool.note; }
    else { note.hidden = true; }
  }

  /* ---------- 사이즈 버튼 ---------- */
  function renderSizes() {
    var box = el('stuSizes');
    if (!cur.poolId) {
      box.innerHTML = '<p class="hint">학과를 먼저 선택하면 남은 수량이 표시됩니다.</p>';
      return;
    }
    var pool = S.getPool(cur.poolId);
    var rem = S.remainingAll(pool.id);
    box.innerHTML = SIZES.map(function (z) {
      var left = rem[z];
      var sold = left <= 0;
      var sel = cur.size === z;
      return '<button type="button" class="size-btn' + (sel ? ' is-selected' : '') + (sold ? ' is-soldout' : '') + '"' +
        ' data-size="' + z + '" aria-pressed="' + sel + '" aria-disabled="' + sold + '">' +
        '<div class="s-name">' + z + '</div>' +
        '<div class="s-left">' + (sold ? '잔여 0' : '잔여 ' + left + '벌') + '</div>' +
        '</button>';
    }).join('');
  }

  function soldOutMessage(size) {
    var rem = S.remainingAll(cur.poolId);
    var avail = SIZES.filter(function (z) { return rem[z] > 0; })
      .map(function (z) { return z + ' ' + rem[z] + '벌'; });
    if (!avail.length) {
      return '선택하신 사이즈(' + size + ')는 품절입니다. 현재 남은 사이즈가 없습니다. 현장 운영팀(1688-0147)에 문의해 주세요.';
    }
    return '선택하신 사이즈(' + size + ')는 품절입니다. 현재 남은 사이즈(' + avail.join(', ') + ') 중에서 선택해 주세요.';
  }

  function onSizeClick(e) {
    var btn = e.target.closest('.size-btn');
    if (!btn) return;
    var size = btn.dataset.size;
    var alertBox = el('stuSoldout');
    if (btn.classList.contains('is-soldout')) {
      cur.size = '';
      alertBox.hidden = false;
      alertBox.className = 'alert alert-warn';
      alertBox.textContent = soldOutMessage(size);
      renderSizes();
      return;
    }
    cur.size = size;
    alertBox.hidden = true;
    renderSizes();
    clearError('stuSizes');
  }

  /* ---------- 검증 ---------- */
  function setError(id, msg) {
    var input = el(id);
    if (input) input.classList.add('is-invalid');
    var box = document.querySelector('.field-error[data-for="' + id + '"]');
    if (box) { box.textContent = msg; box.classList.add('is-show'); }
  }
  function clearError(id) {
    var input = el(id);
    if (input) input.classList.remove('is-invalid');
    var box = document.querySelector('.field-error[data-for="' + id + '"]');
    if (box) { box.textContent = ''; box.classList.remove('is-show'); }
  }
  function clearAllErrors() {
    ['stuNo', 'stuName', 'stuPhone', 'stuAgree', 'stuAgree2'].forEach(clearError);
  }

  /* ---------- 결과 카드 ---------- */
  function renderResult(app) {
    var box = el('stuResult');
    var url = QR.scanUrl(app.code);
    box.hidden = false;
    box.innerHTML =
      '<div class="result-head">' +
        '<div class="ok-icon">✓</div>' +
        '<h3>신청이 완료되었습니다</h3>' +
        '<p>아래 QR을 저장해 두세요. 학위수여식 당일 부스에서 스캔합니다.</p>' +
      '</div>' +
      '<div class="keep-no">' +
        '<span class="kn-label">보관 순번</span>' +
        '<span class="kn-value">' + U.esc(app.storageNo || '-') + '</span>' +
        '<span class="kn-hint">신분증·보관물품 지퍼백에 이 번호를 적어 주세요</span>' +
      '</div>' +
      '<div class="qr-box" id="qrBox">' +
        '<div class="qr-code">' + U.esc(app.code) + '</div>' +
        '<div class="qr-sub">' + U.esc(app.major) + ' · ' + U.esc(app.size) + ' 사이즈</div>' +
      '</div>' +
      '<dl class="info-list">' +
        '<dt>이름</dt><dd>' + U.esc(app.name) + '</dd>' +
        '<dt>학번</dt><dd>' + U.esc(app.studentNo) + '</dd>' +
        '<dt>학과</dt><dd>' + U.esc(app.major) + '</dd>' +
        '<dt>사이즈</dt><dd>' + U.esc(app.size) + '</dd>' +
        '<dt>신청 시각</dt><dd>' + U.fmtDate(app.createdAt) + '</dd>' +
        '<dt>보관 순번</dt><dd>' + U.esc(app.storageNo || '-') + '</dd>' +
        '<dt>상태</dt><dd>' + U.statusBadge(app.status) + '</dd>' +
      '</dl>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary" id="qrSave">QR 저장 (PNG)</button>' +
        '<button class="btn btn-ghost" id="qrDemoRent">📱 대여 처리 데모</button>' +
      '</div>' +
      '<p class="hint">QR에는 <b>?scan=' + U.esc(app.code) + '</b> 주소가 들어 있어, 휴대폰 카메라로 찍으면 스태프 화면이 바로 열립니다.</p>';

    var canvas = QR.makeCanvas(url, 260);
    var qrBox = el('qrBox');
    qrBox.insertBefore(canvas, qrBox.firstChild.nextSibling);

    el('qrSave').addEventListener('click', function () {
      var name = QR.downloadPng(app, url);
      U.toast(name + ' 파일로 저장했습니다.', 'ok');
    });
    el('qrDemoRent').addEventListener('click', function () {
      document.dispatchEvent(new CustomEvent('ug:simulateScan', { detail: { code: app.code } }));
    });

    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- 신청 ---------- */
  function submit() {
    clearAllErrors();
    var alertBox = el('stuSoldout');

    var major = '';
    var selVal = el('stuDept').value;
    if (selVal) major = selVal.split('::')[1] || '';
    var studentNo = el('stuNo').value.replace(/[^0-9]/g, '');
    var name = el('stuName').value.trim();
    var phone = el('stuPhone').value.replace(/[^0-9]/g, '');
    var agree = el('stuAgree').checked;
    var agree2 = el('stuAgree2').checked;

    var bad = false;
    if (!cur.poolId) { U.toast('학과를 선택해 주세요.'); bad = true; }
    if (!cur.size) {
      alertBox.hidden = false;
      alertBox.className = 'alert alert-warn';
      alertBox.textContent = '사이즈를 선택해 주세요.';
      bad = true;
    }
    if (studentNo.length < 4 || studentNo.length > 12) { setError('stuNo', '학번을 정확히 입력해 주세요.'); bad = true; }
    if (name.length < 2) { setError('stuName', '이름을 입력해 주세요.'); bad = true; }
    if (phone.length < 9) { setError('stuPhone', '연락처를 정확히 입력해 주세요.'); bad = true; }
    if (!agree) { setError('stuAgree', '반납 동의에 체크해 주세요.'); bad = true; }
    if (!agree2) { setError('stuAgree2', '미반납·파손 시 학과 통보 및 실비 변상 동의(필수)에 체크해 주세요.'); bad = true; }
    if (bad) return;

    var res = S.createApplication({
      poolId: cur.poolId, major: major, studentNo: studentNo, name: name, phone: phone, size: cur.size
    });

    if (!res.ok) {
      if (res.message.indexOf('품절') > -1) {
        alertBox.hidden = false;
        alertBox.className = 'alert alert-warn';
        alertBox.textContent = soldOutMessage(cur.size);
        renderStock(); renderSizes();
      } else {
        U.toast(res.message, 'error');
      }
      return;
    }

    lastApp = res.app;
    alertBox.hidden = true;
    renderResult(res.app);

    // 폼 초기화 (결과는 유지)
    el('stuNo').value = '';
    el('stuName').value = '';
    el('stuPhone').value = '';
    el('stuAgree').checked = false;
    el('stuAgree2').checked = false;
    cur.size = '';

    renderStock();
    renderSizes();
    document.dispatchEvent(new CustomEvent('ug:dataChanged'));
    U.toast('신청 완료 · ' + res.app.code, 'ok');
  }

  /* ---------- 초기화 ---------- */
  function refresh() {
    buildDeptOptions();
    renderStock();
    renderSizes();
  }

  function init() {
    buildDeptOptions();
    renderSizes();

    el('stuDept').addEventListener('change', function () {
      var v = this.value;
      cur.poolId = v ? v.split('::')[0] : '';
      cur.size = '';
      el('stuSoldout').hidden = true;
      renderStock();
      renderSizes();
    });
    el('stuSizes').addEventListener('click', onSizeClick);
    el('stuSubmit').addEventListener('click', submit);
    ['stuNo', 'stuName', 'stuPhone'].forEach(function (id) {
      el(id).addEventListener('input', function () { clearError(id); });
    });
    el('stuAgree').addEventListener('change', function () { clearError('stuAgree'); });
    el('stuAgree2').addEventListener('change', function () { clearError('stuAgree2'); });
  }

  global.StudentView = { init: init, refresh: refresh, renderStock: renderStock, renderSizes: renderSizes };
})(window);
