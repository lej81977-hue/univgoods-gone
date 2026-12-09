/* =========================================================================
 * app.js — 화면 전환, QR 스캔 진입(?scan=), 화면 간 데이터 동기화
 * ========================================================================= */
(function (global) {
  'use strict';

  var U = global.UI;
  var I = global.I18N;

  function T(k, v) { return I ? I.t(k, v) : k; }

  function setTermPill() {
    var pill = document.getElementById('termPill');
    if (pill) pill.textContent = I ? I.term(global.Store.getTerm()) : global.Store.getTerm();
  }

  function showView(name) {
    var tabs = U.$$('.tab');
    tabs.forEach(function (t) {
      var on = t.dataset.view === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    U.$$('.view').forEach(function (v) {
      v.classList.toggle('is-active', v.id === 'view-' + name);
    });

    if (name === 'staff') global.StaffView.onShow();
    else global.StaffView.onHide();

    if (name === 'admin') global.AdminView.refresh();
    global.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  }

  function syncAll() {
    global.StudentView.renderStock();
    global.StudentView.renderSizes();
    global.StaffView.renderList();
    global.AdminView.refresh();
  }

  function init() {
    setTermPill();

    global.StudentView.init();
    global.StaffView.init();
    global.AdminView.init();

    U.$$('.tab').forEach(function (t) {
      t.addEventListener('click', function () { showView(t.dataset.view); });
    });

    // 학생 화면의 "대여 처리 데모" → 스태프 화면에서 해당 QR을 스캔한 것처럼
    document.addEventListener('ug:simulateScan', function (e) {
      showView('staff');
      global.StaffView.openCode(e.detail.code);
    });

    // 어느 화면에서든 데이터가 바뀌면 다른 화면도 갱신
    document.addEventListener('ug:dataChanged', syncAll);

    // 한국어 / English 전환 — 고정 문구는 i18n이 바꾸고, 화면별 내용은 여기서 다시 그린다
    document.addEventListener('ug:langChanged', function () {
      setTermPill();
      global.StudentView.relabel();
      global.StaffView.relabel();
      global.AdminView.relabel();
    });

    // 휴대폰 카메라로 QR을 찍고 들어온 경우: ?scan=UG-0001
    var params = new URLSearchParams(global.location.search);
    var scan = params.get('scan');
    if (scan) {
      showView('staff');
      var ok = global.StaffView.openCode(scan);
      if (!ok) U.toast(T('app.scanNotFound'), 'error');
      try {
        global.history.replaceState(null, '', global.location.pathname + global.location.hash);
      } catch (e) { /* file:// 에서는 무시 */ }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
