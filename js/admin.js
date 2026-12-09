/* =========================================================================
 * admin.js — ③ 관리자 (수량 수정 · 현황 · 정산)
 *   · 학과별 보유 수량 직접 수정 / 학과 추가·삭제 / CSV 일괄 반영
 *   · 전체 신청·대여·반납 대시보드 + 학과·상태·미반납 필터
 *   · 정산용 CSV(엑셀에서 바로 열림) 다운로드
 *   · 화면 문구는 한국어/영어(i18n.js)로 전환됩니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  var S = global.Store, U = global.UI, ST = S.ST, SIZES = S.SIZES, I = global.I18N;

  function el(id) { return document.getElementById(id); }
  function T(k, v) { return I ? I.t(k, v) : k; }
  function en() { return !!(I && I.isEn()); }

  /* ---------------- 요약 카드 ---------------- */
  function renderStats() {
    var s = S.stats();
    var data = [
      { k: T('admin.statTotal'), v: s.total, u: T('admin.unitCount'), accent: true },
      { k: T('admin.statReady'), v: s.ready, u: T('admin.unitCount') },
      { k: T('admin.statRented'), v: s.rented, u: T('admin.unitCount') },
      { k: T('admin.statReturned'), v: s.returned, u: T('admin.unitCount') },
      { k: T('admin.statStock'), v: s.stock, u: T('admin.unitGown') },
      { k: T('admin.statRemaining'), v: s.remaining, u: T('admin.unitGown') }
    ];
    el('adminStats').innerHTML = data.map(function (d) {
      return '<div class="stat' + (d.accent ? ' is-accent' : '') + '">' +
        '<div class="k">' + U.esc(d.k) + '</div>' +
        '<div class="v">' + d.v + '<small>' + U.esc(d.u) + '</small></div>' +
        '</div>';
    }).join('');
  }

  /* ---------------- 재고 표 ---------------- */
  function renderStock() {
    var pools = S.getPools();
    var cnt = document.getElementById('stockCount');
    if (cnt) cnt.textContent = pools.length;
    var body = el('stockBody');
    body.innerHTML = pools.map(function (p) {
      var used = SIZES.reduce(function (sum, z) { return sum + S.usedCount(p.id, z); }, 0);
      var cells = SIZES.map(function (z) {
        var left = S.remaining(p.id, z);
        return '<td class="sz-cell">' +
          '<input type="number" min="0" step="1" value="' + Number(p.stock[z] || 0) + '"' +
          ' data-pool="' + U.esc(p.id) + '" data-size="' + z + '" aria-label="' + U.esc(I.poolName(p.name) + ' ' + z + ' ' + T('admin.thStockAria')) + '">' +
          '<div class="sz-left' + (left === 0 ? ' zero' : '') + '" data-left="' + U.esc(p.id) + '-' + z + '">' + U.esc(T('admin.stockLeftInline', { n: left })) + '</div>' +
          '</td>';
      }).join('');
      return '<tr data-row="' + U.esc(p.id) + '">' +
        '<td class="col-college">' + U.esc(I.college(p.college)) + '</td>' +
        '<td class="col-name">' + U.esc(I.poolName(p.name)) +
          (p.majors.length > 1 ? '<span class="share-tag">' + U.esc(T('admin.shareTag', { n: p.majors.length })) + '</span>' : '') +
        '</td>' +
        cells +
        '<td class="used">' + U.esc(T('admin.usedUnit', { n: used })) + '</td>' +
        '<td><button class="del-btn" data-del="' + U.esc(p.id) + '" title="' + U.esc(T('admin.deleteTitle')) + '" aria-label="' + U.esc(T('admin.deleteAria', { name: I.poolName(p.name) })) + '">✕</button></td>' +
        '</tr>';
    }).join('');
    renderStockFoot();
  }

  function renderStockFoot() {
    var totals = { S: 0, M: 0, L: 0, XL: 0 };
    var used = 0;
    S.getPools().forEach(function (p) {
      SIZES.forEach(function (z) {
        totals[z] += Number(p.stock[z] || 0);
        used += S.usedCount(p.id, z);
      });
    });
    var total = SIZES.reduce(function (a, z) { return a + totals[z]; }, 0);
    el('stockFoot').innerHTML =
      '<tr>' +
        '<td colspan="2">' + U.esc(T('admin.footSum', { n: S.getPools().length })) + '</td>' +
        SIZES.map(function (z) { return '<td class="num">' + totals[z] + '</td>'; }).join('') +
        '<td class="num">' + U.esc(T('admin.usedUnit', { n: used })) + '</td><td></td>' +
      '</tr>' +
      '<tr><td colspan="2">' + U.esc(T('admin.footTotal', { n: total })) + '</td><td colspan="6" class="num">' + U.esc(T('admin.footRemain', { n: total - used })) + '</td></tr>';
  }

  function refreshStockNumbers() {
    S.getPools().forEach(function (p) {
      SIZES.forEach(function (z) {
        var cell = document.querySelector('[data-left="' + p.id + '-' + z + '"]');
        if (!cell) return;
        var left = S.remaining(p.id, z);
        cell.textContent = T('admin.stockLeftInline', { n: left });
        cell.classList.toggle('zero', left === 0);
      });
      var row = document.querySelector('tr[data-row="' + p.id + '"] .used');
      if (row) row.textContent = T('admin.usedUnit', { n: SIZES.reduce(function (sum, z) { return sum + S.usedCount(p.id, z); }, 0) });
    });
    renderStockFoot();
    renderStats();
  }

  function onStockInput(e) {
    var input = e.target;
    if (!input || input.tagName !== 'INPUT' || !input.dataset.pool) return;
    S.updateStock(input.dataset.pool, input.dataset.size, input.value);
    refreshStockNumbers();
    document.dispatchEvent(new CustomEvent('ug:dataChanged'));
  }

  function onStockClick(e) {
    var btn = e.target.closest('[data-del]');
    if (!btn) return;
    var id = btn.getAttribute('data-del');
    var pool = S.getPool(id);
    if (!pool) return;
    U.confirm(T('admin.confirmDelete', { name: I.poolName(pool.name) }), { danger: true, okText: T('admin.confirmDeleteOk') })
      .then(function (yes) {
        if (!yes) return;
        var res = S.deletePool(id);
        if (!res.ok) { U.toast(res.message, 'error'); return; }
        renderStock();
        renderStats();
        renderFilters();
        document.dispatchEvent(new CustomEvent('ug:dataChanged'));
        U.toast(T('admin.toastDeleted'));
      });
  }

  /* ---------------- 학과 추가 ---------------- */
  function onAddPool(e) {
    e.preventDefault();
    var f = e.target;
    var res = S.addPool({
      college: f.college.value,
      name: f.name.value,
      major: f.major.value,
      S: f.S.value, M: f.M.value, L: f.L.value, XL: f.XL.value
    });
    if (!res.ok) { U.toast(res.message, 'error'); return; }
    f.reset();
    renderStock();
    renderStats();
    renderFilters();
    document.dispatchEvent(new CustomEvent('ug:dataChanged'));
    U.toast(T('admin.toastAdded'), 'ok');
  }

  /* ---------------- 재고 CSV ---------------- */
  function downloadStockCsv() {
    var rows = [en()
      ? ['College', 'Department', 'S', 'M', 'L', 'XL', 'Left S', 'Left M', 'Left L', 'Left XL']
      : ['학부', '학과', 'S', 'M', 'L', 'XL', '잔여S', '잔여M', '잔여L', '잔여XL']];
    S.getPools().forEach(function (p) {
      var rem = S.remainingAll(p.id);
      rows.push([I.college(p.college), I.poolName(p.name), p.stock.S, p.stock.M, p.stock.L, p.stock.XL, rem.S, rem.M, rem.L, rem.XL]);
    });
    U.downloadCsv(T('admin.csvStockFile', { date: U.today() }), rows);
    U.toast(T('admin.toastCsvSaved'), 'ok');
  }

  function onStockCsvFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var rows = U.parseCsv(reader.result);
      if (rows.length < 2) { U.toast(T('admin.toastCsvEmpty'), 'error'); return; }
      var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
      function idx(names) {
        for (var i = 0; i < names.length; i++) {
          var k = head.indexOf(names[i].toLowerCase());
          if (k > -1) return k;
        }
        return -1;
      }
      var iCollege = idx(['학부', '단과대학', 'college']);
      var iName = idx(['학과', '학과명', '재고그룹', 'name', 'department']);
      var iS = idx(['s', '보유s']), iM = idx(['m', '보유m']), iL = idx(['l', '보유l']), iXL = idx(['xl', '보유xl']);
      if (iName < 0 || iS < 0 || iM < 0 || iL < 0 || iXL < 0) {
        U.toast(T('admin.toastCsvFormat'), 'error');
        return;
      }
      var parsed = [];
      for (var r = 1; r < rows.length; r++) {
        var row = rows[r];
        var name = String(row[iName] || '').trim();
        if (!name) continue;
        parsed.push({
          college: iCollege > -1 ? String(row[iCollege] || '').trim() : '',
          name: name,
          S: row[iS], M: row[iM], L: row[iL], XL: row[iXL]
        });
      }
      var res = S.importPools(parsed, 'merge');
      if (!res.ok) { U.toast(res.message, 'error'); return; }
      renderStock(); renderStats(); renderFilters();
      document.dispatchEvent(new CustomEvent('ug:dataChanged'));
      U.toast(T('admin.toastCsvApplied', { added: res.added, updated: res.updated }), 'ok');
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------------- 필터 ---------------- */
  function renderFilters() {
    var sel = el('fDept');
    var prev = sel.value;
    var pools = S.getPools();
    sel.innerHTML = '<option value="">' + U.esc(T('admin.filterAllDepts')) + '</option>' + pools.map(function (p) {
      return '<option value="' + U.esc(p.id) + '">' + U.esc(I.poolName(p.name)) + '</option>';
    }).join('');
    if (prev && pools.some(function (p) { return p.id === prev; })) sel.value = prev;
  }

  function filteredApps() {
    var dept = el('fDept').value;
    var status = el('fStatus').value;
    var onlyUnreturned = el('fUnreturned').checked;
    var q = el('fSearch').value.trim().replace(/\s/g, '');
    return S.getApps().filter(function (a) {
      if (dept && a.poolId !== dept) return false;
      if (status && a.status !== status) return false;
      if (onlyUnreturned && a.status !== ST.RENTED) return false;
      if (q) {
        var hay = (a.name + a.code + a.studentNo + (a.phone || '')).replace(/[\s-]/g, '');
        if (hay.indexOf(q.replace(/-/g, '')) === -1) return false;
      }
      return true;
    });
  }

  /* ---------------- 신청 표 ---------------- */
  function renderApps() {
    var apps = filteredApps();
    var total = S.getApps().length;
    var body = el('appsBody');
    if (!apps.length) {
      body.innerHTML = '<tr><td colspan="11"><div class="empty-box">' +
        U.esc(total ? T('admin.emptyFilter') : T('admin.emptyAll')) +
        '</div></td></tr>';
    } else {
      body.innerHTML = apps.map(function (a) {
        var canCancel = a.status !== ST.RETURNED && a.status !== ST.CANCELED;
        return '<tr>' +
          '<td class="t-code">' + U.esc(a.code) + '</td>' +
          '<td class="t-keep">' + U.esc(a.storageNo || '-') + '</td>' +
          '<td class="t-major">' + U.esc(I.dept(a.major)) + '</td>' +
          '<td>' + U.esc(a.studentNo) + '</td>' +
          '<td>' + U.esc(a.name) + '</td>' +
          '<td>' + U.esc(a.size) + '</td>' +
          '<td>' + U.statusBadge(a.status) + '</td>' +
          '<td class="t-time">' + U.fmtDate(a.createdAt) + '</td>' +
          '<td class="t-time">' + U.fmtDate(a.rentedAt) + '</td>' +
          '<td class="t-time">' + U.fmtDate(a.returnedAt) + '</td>' +
          '<td>' + (canCancel ? '<button class="t-cancel" data-cancel="' + U.esc(a.code) + '">' + U.esc(T('admin.cancelBtn')) + '</button>' : '') + '</td>' +
        '</tr>';
      }).join('');
    }
    el('appsCount').textContent = T('admin.appsCount', {
      shown: apps.length, total: total, rented: S.stats().rented
    });
  }

  function onAppsClick(e) {
    var btn = e.target.closest('[data-cancel]');
    if (!btn) return;
    var code = btn.getAttribute('data-cancel');
    U.confirm(T('admin.confirmCancel', { code: code }), { danger: true, okText: T('admin.confirmCancelOk') })
      .then(function (yes) {
        if (!yes) return;
        var res = S.cancelApp(code);
        if (!res.ok) { U.toast(res.message, 'error'); return; }
        renderApps(); renderStats(); refreshStockNumbers();
        document.dispatchEvent(new CustomEvent('ug:dataChanged'));
        U.toast(T('admin.toastCanceled', { code: code }));
      });
  }

  function downloadAppsCsv() {
    var apps = filteredApps();
    if (!apps.length) { U.toast(T('admin.toastNoAppsCsv'), 'error'); return; }
    var rows = [en()
      ? ['App. No.', 'Storage No.', 'College', 'Department', 'Stock group', 'Student ID', 'Name', 'Phone', 'Size', 'Hanger', 'Status', 'Applied', 'Rented', 'Returned', 'Processed by']
      : ['신청번호', '보관순번', '학부', '신청학과', '재고그룹', '학번', '이름', '연락처', '사이즈', '옷걸이', '상태', '신청일시', '대여일시', '반납일시', '반납처리자']];
    apps.forEach(function (a) {
      rows.push([
        a.code, a.storageNo || '', I.college(a.college), I.dept(a.major), I.poolName(a.poolName),
        a.studentNo, a.name, U.fmtPhone(a.phone), a.size, a.hanger || '',
        I.status(a.status), U.fmtDate(a.createdAt), U.fmtDate(a.rentedAt), U.fmtDate(a.returnedAt), a.returnedBy || ''
      ]);
    });
    U.downloadCsv(T('admin.csvAppsFile', { date: U.today() }), rows);
    U.toast(T('admin.toastAppsCsv', { n: apps.length }), 'ok');
  }

  /* ---------------- 졸업자 명단 관리 ---------------- */
  function nn(s) { return String(s == null ? '' : s).replace(/\s/g, '').toLowerCase(); }

  function rosterDeptOptions() {
    var sel = el('rosterDept');
    if (!sel) return;
    var prev = sel.value;
    var byCollege = {}, order = [];
    S.getPools().forEach(function (p) {
      if (!byCollege[p.college]) { byCollege[p.college] = []; order.push(p.college); }
      byCollege[p.college].push(p);
    });
    var html = '';
    order.forEach(function (col) {
      html += '<optgroup label="' + U.esc(I.college(col)) + '">';
      byCollege[col].forEach(function (p) {
        p.majors.forEach(function (m) {
          html += '<option value="' + U.esc(m) + '">' + U.esc(I.dept(m)) + '</option>';
        });
      });
      html += '</optgroup>';
    });
    sel.innerHTML = html;
    if (prev) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === prev) { sel.value = prev; break; }
      }
    }
  }

  function rosterSampleText() {
    return S.sampleRoster().slice(0, 3).map(function (r) {
      var d = I.dept(r.dept);
      if (en()) d = d.replace(/^Department of /, '');
      return d + ' ' + r.studentNo + ' ' + r.name;
    }).join(' · ');
  }

  function renderRoster() {
    var all = S.getRoster();
    var search = el('rosterSearch');
    var q = search ? nn(search.value) : '';
    var list = all.filter(function (r) {
      if (!q) return true;
      return nn(r.dept + r.studentNo + r.name).indexOf(q) > -1 || nn(I.dept(r.dept)).indexOf(q) > -1;
    });
    el('rosterCount').textContent = all.length;
    var on = !!S.getState().settings.rosterCheck;
    el('setRoster').checked = on;
    el('rosterOffWarn').hidden = on;
    var sampleEl = el('rosterSampleList');
    if (sampleEl) sampleEl.textContent = rosterSampleText();
    var body = el('rosterBody');
    if (!list.length) {
      body.innerHTML = '<tr><td colspan="4"><div class="empty-box">' +
        U.esc(all.length ? T('admin.emptyFilter') : T('admin.rosterEmpty')) + '</div></td></tr>';
    } else {
      body.innerHTML = list.map(function (r) {
        return '<tr>' +
          '<td>' + U.esc(I.dept(r.dept)) + '</td>' +
          '<td>' + U.esc(r.studentNo) + '</td>' +
          '<td class="t-roster-name">' + U.esc(r.name) + '</td>' +
          '<td><button class="del-btn" data-roster-del="' + U.esc(r.id) + '" aria-label="' + U.esc(T('admin.rosterDeleteAria', { name: r.name, no: r.studentNo })) + '">✕</button></td>' +
        '</tr>';
      }).join('');
    }
    el('rosterCountLine').textContent = T('admin.rosterCountLine', { shown: list.length, total: all.length });
  }

  function onRosterAdd(e) {
    e.preventDefault();
    var f = e.target;
    var res = S.addRoster({ dept: f.dept.value, studentNo: f.studentNo.value, name: f.name.value });
    if (!res.ok) { U.toast(res.message, 'error'); return; }
    f.studentNo.value = '';
    f.name.value = '';
    renderRoster();
    U.toast(T('admin.toastRosterAdded'), 'ok');
  }

  function onRosterClick(e) {
    var btn = e.target.closest('[data-roster-del]');
    if (!btn) return;
    var id = btn.getAttribute('data-roster-del');
    var entry = S.getRoster().filter(function (r) { return r.id === id; })[0];
    if (!entry) return;
    U.confirm(T('admin.confirmRosterDelete', { name: entry.name, no: entry.studentNo }), { danger: true, okText: T('admin.confirmRosterDeleteOk') })
      .then(function (yes) {
        if (!yes) return;
        S.removeRoster(id);
        renderRoster();
        U.toast(T('admin.toastRosterDeleted'));
      });
  }

  function downloadRosterCsv() {
    var rows = [en()
      ? ['Department', 'Student ID', 'Name']
      : ['학과', '학번', '이름']];
    S.getRoster().forEach(function (r) {
      rows.push([I.dept(r.dept), r.studentNo, r.name]);
    });
    U.downloadCsv(T('admin.rosterCsvFile', { date: U.today() }), rows);
    U.toast(T('admin.toastCsvSaved'), 'ok');
  }

  function onRosterCsvFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var rows = U.parseCsv(reader.result);
      if (rows.length < 2) { U.toast(T('admin.toastRosterCsvEmpty'), 'error'); return; }
      var head = rows[0].map(function (h) { return nn(h); });
      function idx(names) {
        for (var i = 0; i < names.length; i++) {
          var k = head.indexOf(nn(names[i]));
          if (k > -1) return k;
        }
        return -1;
      }
      var iDept = idx(['학과', '학과명', '부서', 'dept', 'department']);
      var iNo = idx(['학번', '학생번호', 'studentno', 'studentid', 'id']);
      var iName = idx(['이름', '성명', 'name']);
      if (iDept < 0 || iNo < 0 || iName < 0) {
        U.toast(T('admin.toastRosterCsvFormat'), 'error');
        return;
      }
      var parsed = [];
      for (var r = 1; r < rows.length; r++) {
        var row = rows[r];
        var name = String(row[iName] || '').trim();
        var no = String(row[iNo] || '').trim();
        if (!name || !no) continue;
        parsed.push({ dept: String(row[iDept] || '').trim(), studentNo: no, name: name });
      }
      var res = S.importRoster(parsed, 'merge');
      if (!res.ok) { U.toast(res.message, 'error'); return; }
      renderRoster();
      U.toast(T('admin.toastRosterImported', { added: res.added, skipped: res.skipped }), 'ok');
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------------- 설정 ---------------- */
  function renderSettings() {
    el('setRestock').checked = !!S.getState().settings.restockOnReturn;
  }

  function init() {
    el('stockBody').addEventListener('change', onStockInput);
    el('stockBody').addEventListener('click', onStockClick);
    el('addPoolForm').addEventListener('submit', onAddPool);
    el('stockCsvDown').addEventListener('click', downloadStockCsv);
    el('stockCsvUp').addEventListener('change', function () {
      if (this.files && this.files[0]) onStockCsvFile(this.files[0]);
      this.value = '';
    });
    el('stockReset').addEventListener('click', function () {
      U.confirm(T('admin.confirmStockReset'), { okText: T('admin.confirmStockResetOk') })
        .then(function (yes) {
          if (!yes) return;
          var pools = global.UG_SEED.pools;
          pools.forEach(function (p) {
            var cur = S.getPool(p.id);
            if (cur) SIZES.forEach(function (z) { S.updateStock(p.id, z, p.stock[z]); });
            else S.addPool({ college: p.college, name: p.name, major: p.majors.join(','), S: p.stock.S, M: p.stock.M, L: p.stock.L, XL: p.stock.XL });
          });
          renderStock(); renderStats(); renderFilters();
          document.dispatchEvent(new CustomEvent('ug:dataChanged'));
          U.toast(T('admin.toastStockReset'), 'ok');
        });
    });

    ['fDept', 'fStatus', 'fUnreturned', 'fSearch'].forEach(function (id) {
      el(id).addEventListener('input', renderApps);
      el(id).addEventListener('change', renderApps);
    });
    el('appsBody').addEventListener('click', onAppsClick);
    el('appsCsvDown').addEventListener('click', downloadAppsCsv);

    // 졸업자 명단 관리
    el('rosterAddForm').addEventListener('submit', onRosterAdd);
    el('rosterBody').addEventListener('click', onRosterClick);
    el('rosterCsvDown').addEventListener('click', downloadRosterCsv);
    el('rosterCsvUp').addEventListener('change', function () {
      if (this.files && this.files[0]) onRosterCsvFile(this.files[0]);
      this.value = '';
    });
    el('rosterClear').addEventListener('click', function () {
      U.confirm(T('admin.confirmRosterClear'), { danger: true, okText: T('admin.confirmRosterClearOk') })
        .then(function (yes) {
          if (!yes) return;
          S.clearRoster();
          renderRoster();
          if (global.StudentView) global.StudentView.relabel();
          U.toast(T('admin.toastRosterCleared'));
        });
    });
    el('setRoster').addEventListener('change', function () {
      S.setSetting('rosterCheck', this.checked);
      renderRoster();
      if (global.StudentView) global.StudentView.relabel();
      U.toast(this.checked ? T('admin.toastRosterCheckOn') : T('admin.toastRosterCheckOff'));
    });
    el('rosterSearch').addEventListener('input', renderRoster);

    el('setRestock').addEventListener('change', function () {
      S.setSetting('restockOnReturn', this.checked);
      U.toast(this.checked ? T('admin.toastRestockOn') : T('admin.toastRestockOff'));
    });
    el('resetAll').addEventListener('click', function () {
      U.confirm(T('admin.confirmResetAll'), { danger: true, okText: T('admin.confirmResetAllOk') })
        .then(function (yes) {
          if (!yes) return;
          S.resetAll();
          renderAll();
          document.dispatchEvent(new CustomEvent('ug:dataChanged'));
          U.toast(T('admin.toastResetAll'), 'ok');
        });
    });

    renderAll();
  }

  function renderAll() {
    renderStats();
    renderStock();
    renderFilters();
    renderApps();
    renderSettings();
    rosterDeptOptions();
    renderRoster();
  }

  global.AdminView = {
    init: init,
    refresh: function () { renderStats(); renderFilters(); renderApps(); renderRoster(); },
    refreshStock: renderStock,
    renderAll: renderAll,
    relabel: renderAll
  };
})(window);
