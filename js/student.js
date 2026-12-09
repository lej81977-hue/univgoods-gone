/* =========================================================================
 * student.js — ① 학생 신청 화면
 *   학과 선택 → 사이즈별 잔여 확인(품절 차단) → 정보 입력 → 재고 즉시 차감
 *   → 개인 QR코드 발급(PNG 저장)
 *   · 화면 문구는 한국어/영어(i18n.js)로 전환됩니다. 저장되는 값은 그대로 한국어입니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  var S = global.Store, U = global.UI, QR = global.QR, I = global.I18N;
  var SIZES = S.SIZES;
  var cur = { poolId: '', size: '' };
  var lastApp = null;

  function el(id) { return document.getElementById(id); }
  function T(k, v) { return I ? I.t(k, v) : k; }

  /* ---------- 학과 목록 ---------- */
  function buildDeptOptions() {
    var sel = el('stuDept');
    var prev = sel.value;
    var pools = S.getPools();
    var byCollege = {};
    var order = [];
    pools.forEach(function (p) {
      if (!byCollege[p.college]) { byCollege[p.college] = []; order.push(p.college); }
      byCollege[p.college].push(p);
    });
    var html = '<option value="">' + U.esc(T('student.deptPlaceholder')) + '</option>';
    order.forEach(function (col) {
      html += '<optgroup label="' + U.esc(I.college(col)) + '">';
      byCollege[col].forEach(function (p) {
        p.majors.forEach(function (m) {
          var label = I.dept(m) + (p.majors.length > 1 ? T('student.sharedTag') : '');
          html += '<option value="' + U.esc(p.id) + '::' + U.esc(m) + '">' + U.esc(label) + '</option>';
        });
      });
      html += '</optgroup>';
    });
    sel.innerHTML = html;
    if (prev) {
      var opts = sel.options;
      for (var i = 0; i < opts.length; i++) {
        if (opts[i].value === prev) { sel.value = prev; break; }
      }
    }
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
        '<div class="num">' + left + '<small>' + U.esc(T('student.stockUnit')) + '</small></div>' +
        '<div class="bar"><i style="width:' + ratio + '%"></i></div>' +
        '</div>';
    }).join('');
    var noteText = I.poolNote(pool);
    if (noteText) { note.hidden = false; note.textContent = 'ℹ️ ' + noteText; }
    else { note.hidden = true; }
  }

  /* ---------- 사이즈 버튼 ---------- */
  function renderSizes() {
    var box = el('stuSizes');
    if (!cur.poolId) {
      box.innerHTML = '<p class="hint">' + U.esc(T('student.sizeHint')) + '</p>';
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
        '<div class="s-left">' + U.esc(sold ? T('student.sizeSold') : T('student.sizeRemain', { n: left })) + '</div>' +
        '</button>';
    }).join('');
  }

  function soldOutMessage(size) {
    var rem = S.remainingAll(cur.poolId);
    var avail = SIZES.filter(function (z) { return rem[z] > 0; })
      .map(function (z) { return T('student.soldoutItem', { z: z, n: rem[z] }); });
    if (!avail.length) {
      return T('student.soldoutNone', { size: size });
    }
    return T('student.soldoutSome', { size: size, list: avail.join(', ') });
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

  /* ---------- 졸업자 명단 안내 ---------- */
  function shortDept(name) {
    var s = I.dept(name);
    return I.isEn() ? s.replace(/^Department of /, '') : s;
  }

  function sampleList() {
    if (!S.sampleRoster) return [];
    return S.sampleRoster().slice(0, 2).map(function (r) {
      return shortDept(r.dept) + ' ' + r.studentNo + ' ' + r.name;
    });
  }

  function renderRosterHint() {
    var badge = el('stuRosterSample');
    if (!badge) return;
    var list = sampleList();
    if (!S.getState().settings.rosterCheck || !list.length) {
      badge.hidden = true;
      badge.textContent = '';
      return;
    }
    badge.hidden = false;
    badge.textContent = T('student.rosterExample', { list: list.join(' · ') });
  }

  function showRosterError(msg) {
    var box = el('stuRoster');
    if (!box) return;
    box.hidden = false;
    box.textContent = msg;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function clearRosterError() {
    var box = el('stuRoster');
    if (box) { box.hidden = true; box.textContent = ''; }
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
  function renderResult(app, opts) {
    var o = opts || {};
    var box = el('stuResult');
    var url = QR.scanUrl(app.code);
    box.hidden = false;
    box.innerHTML =
      '<div class="result-head">' +
        '<div class="ok-icon">✓</div>' +
        '<h3>' + U.esc(T('student.doneTitle')) + '</h3>' +
        '<p>' + U.esc(T('student.doneSub')) + '</p>' +
      '</div>' +
      '<div class="keep-no">' +
        '<span class="kn-label">' + U.esc(T('student.storageLabel')) + '</span>' +
        '<span class="kn-value">' + U.esc(app.storageNo || '-') + '</span>' +
        '<span class="kn-hint">' + U.esc(T('student.storageHint')) + '</span>' +
      '</div>' +
      '<div class="qr-box" id="qrBox">' +
        '<div class="qr-code">' + U.esc(app.code) + '</div>' +
        '<div class="qr-sub">' + U.esc(T('student.qrSizeLine', { major: I.dept(app.major), size: app.size })) + '</div>' +
      '</div>' +
      '<dl class="info-list">' +
        '<dt>' + U.esc(T('student.dtName')) + '</dt><dd>' + U.esc(app.name) + '</dd>' +
        '<dt>' + U.esc(T('student.dtStudentNo')) + '</dt><dd>' + U.esc(app.studentNo) + '</dd>' +
        '<dt>' + U.esc(T('student.dtDept')) + '</dt><dd>' + U.esc(I.dept(app.major)) + '</dd>' +
        '<dt>' + U.esc(T('student.dtSize')) + '</dt><dd>' + U.esc(app.size) + '</dd>' +
        '<dt>' + U.esc(T('student.dtApplied')) + '</dt><dd>' + U.fmtDate(app.createdAt) + '</dd>' +
        '<dt>' + U.esc(T('student.dtStorage')) + '</dt><dd>' + U.esc(app.storageNo || '-') + '</dd>' +
        '<dt>' + U.esc(T('student.dtStatus')) + '</dt><dd>' + U.statusBadge(app.status) + '</dd>' +
      '</dl>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary" id="qrSave">' + U.esc(T('student.saveQr')) + '</button>' +
        '<button class="btn btn-ghost" id="qrDemoRent">' + U.esc(T('student.demoRent')) + '</button>' +
      '</div>' +
      '<p class="hint">' + T('student.qrHint', { code: U.esc(app.code) }) + '</p>';

    var canvas = QR.makeCanvas(url, 260);
    var qrBox = el('qrBox');
    qrBox.insertBefore(canvas, qrBox.firstChild.nextSibling);

    el('qrSave').addEventListener('click', function () {
      var name = QR.downloadPng(app, url);
      U.toast(T('student.savedToast', { name: name }), 'ok');
    });
    el('qrDemoRent').addEventListener('click', function () {
      document.dispatchEvent(new CustomEvent('ug:simulateScan', { detail: { code: app.code } }));
    });

    if (!o.silent) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    if (!cur.poolId) { U.toast(T('student.pickDept')); bad = true; }
    if (!cur.size) {
      alertBox.hidden = false;
      alertBox.className = 'alert alert-warn';
      alertBox.textContent = T('student.pickSize');
      bad = true;
    }
    if (studentNo.length < 4 || studentNo.length > 12) { setError('stuNo', T('student.errStudentNo')); bad = true; }
    if (name.length < 2) { setError('stuName', T('student.errName')); bad = true; }
    if (phone.length < 9) { setError('stuPhone', T('student.errPhone')); bad = true; }
    if (!agree) { setError('stuAgree', T('student.errAgree1')); bad = true; }
    if (!agree2) { setError('stuAgree2', T('student.errAgree2')); bad = true; }
    if (bad) return;

    var res = S.createApplication({
      poolId: cur.poolId, major: major, studentNo: studentNo, name: name, phone: phone, size: cur.size
    });

    if (!res.ok) {
      if (res.code === 'roster') {
        clearRosterError();
        showRosterError(res.message);
        return;
      }
      if (S.remaining(cur.poolId, cur.size) <= 0) {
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
    clearRosterError();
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
    U.toast(T('student.appliedToast', { code: res.app.code }), 'ok');
  }

  /* ---------- 초기화 ---------- */
  function refresh() {
    buildDeptOptions();
    renderStock();
    renderSizes();
  }

  /** 언어 전환 — 선택한 학과·열려 있는 결과 카드를 유지한 채 다시 그린다 */
  function relabel() {
    buildDeptOptions();
    renderStock();
    renderSizes();
    renderRosterHint();
    var alertBox = el('stuSoldout');
    if (alertBox && !alertBox.hidden) alertBox.textContent = T('student.pickSize');
    var rBox = el('stuRoster');
    if (rBox && !rBox.hidden) rBox.textContent = T('student.rosterMismatch');
    if (lastApp) renderResult(lastApp, { silent: true });
  }

  function init() {
    buildDeptOptions();
    renderSizes();
    renderRosterHint();

    el('stuDept').addEventListener('change', function () {
      var v = this.value;
      cur.poolId = v ? v.split('::')[0] : '';
      cur.size = '';
      el('stuSoldout').hidden = true;
      clearRosterError();
      renderStock();
      renderSizes();
    });
    el('stuSizes').addEventListener('click', onSizeClick);
    el('stuSubmit').addEventListener('click', submit);
    ['stuNo', 'stuName', 'stuPhone'].forEach(function (id) {
      el(id).addEventListener('input', function () { clearError(id); clearRosterError(); });
    });
    el('stuAgree').addEventListener('change', function () { clearError('stuAgree'); });
    el('stuAgree2').addEventListener('change', function () { clearError('stuAgree2'); });
  }

  global.StudentView = {
    init: init,
    refresh: refresh,
    relabel: relabel,
    renderStock: renderStock,
    renderSizes: renderSizes
  };
})(window);
