/* =========================================================================
 * admin.js — ③ 관리자 (수량 수정 · 현황 · 정산)
 *   · 학과별 보유 수량 직접 수정 / 학과 추가·삭제 / CSV 일괄 반영
 *   · 전체 신청·대여·반납 대시보드 + 학과·상태·미반납 필터
 *   · 정산용 CSV(엑셀에서 바로 열림) 다운로드
 * ========================================================================= */
(function (global) {
  'use strict';

  var S = global.Store, U = global.UI, ST = S.ST, SIZES = S.SIZES;

  function el(id) { return document.getElementById(id); }

  /* ---------------- 요약 카드 ---------------- */
  function renderStats() {
    var s = S.stats();
    var data = [
      { k: '전체 신청', v: s.total, u: '건', accent: true },
      { k: '미수령', v: s.ready, u: '건' },
      { k: '대여중 (미반납)', v: s.rented, u: '건' },
      { k: '반납완료', v: s.returned, u: '건' },
      { k: '총 보유', v: s.stock, u: '벌' },
      { k: '총 잔여', v: s.remaining, u: '벌' }
    ];
    el('adminStats').innerHTML = data.map(function (d) {
      return '<div class="stat' + (d.accent ? ' is-accent' : '') + '">' +
        '<div class="k">' + d.k + '</div>' +
        '<div class="v">' + d.v + '<small>' + d.u + '</small></div>' +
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
          ' data-pool="' + U.esc(p.id) + '" data-size="' + z + '" aria-label="' + U.esc(p.name) + ' ' + z + ' 보유수량">' +
          '<div class="sz-left' + (left === 0 ? ' zero' : '') + '" data-left="' + U.esc(p.id) + '-' + z + '">잔여 ' + left + '</div>' +
          '</td>';
      }).join('');
      return '<tr data-row="' + U.esc(p.id) + '">' +
        '<td class="col-college">' + U.esc(p.college) + '</td>' +
        '<td class="col-name">' + U.esc(p.name) +
          (p.majors.length > 1 ? '<span class="share-tag">' + p.majors.length + '개 학과 공유</span>' : '') +
        '</td>' +
        cells +
        '<td class="used">' + used + '벌</td>' +
        '<td><button class="del-btn" data-del="' + U.esc(p.id) + '" title="학과 삭제" aria-label="' + U.esc(p.name) + ' 삭제">✕</button></td>' +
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
        '<td colspan="2">합계 · ' + S.getPools().length + '개 학과</td>' +
        SIZES.map(function (z) { return '<td class="num">' + totals[z] + '</td>'; }).join('') +
        '<td class="num">' + used + '벌</td><td></td>' +
      '</tr>' +
      '<tr><td colspan="2">총 보유 ' + total + '벌</td><td colspan="6" class="num">잔여 ' + (total - used) + '벌</td></tr>';
  }

  function refreshStockNumbers() {
    S.getPools().forEach(function (p) {
      SIZES.forEach(function (z) {
        var cell = document.querySelector('[data-left="' + p.id + '-' + z + '"]');
        if (!cell) return;
        var left = S.remaining(p.id, z);
        cell.textContent = '잔여 ' + left;
        cell.classList.toggle('zero', left === 0);
      });
      var row = document.querySelector('tr[data-row="' + p.id + '"] .used');
      if (row) row.textContent = SIZES.reduce(function (sum, z) { return sum + S.usedCount(p.id, z); }, 0) + '벌';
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
    U.confirm('「' + pool.name + '」 학과를 삭제할까요?\n신청·대여 이력이 있는 학과는 삭제되지 않습니다.', { danger: true, okText: '삭제' })
      .then(function (yes) {
        if (!yes) return;
        var res = S.deletePool(id);
        if (!res.ok) { U.toast(res.message, 'error'); return; }
        renderStock();
        renderStats();
        renderFilters();
        document.dispatchEvent(new CustomEvent('ug:dataChanged'));
        U.toast('학과를 삭제했습니다.');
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
    U.toast('학과를 추가했습니다.', 'ok');
  }

  /* ---------------- 재고 CSV ---------------- */
  function downloadStockCsv() {
    var rows = [['학부', '학과', 'S', 'M', 'L', 'XL', '잔여S', '잔여M', '잔여L', '잔여XL']];
    S.getPools().forEach(function (p) {
      var rem = S.remainingAll(p.id);
      rows.push([p.college, p.name, p.stock.S, p.stock.M, p.stock.L, p.stock.XL, rem.S, rem.M, rem.L, rem.XL]);
    });
    U.downloadCsv('학위복_보유수량_' + U.today() + '.csv', rows);
    U.toast('보유수량 CSV를 내려받았습니다.', 'ok');
  }

  function onStockCsvFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var rows = U.parseCsv(reader.result);
      if (rows.length < 2) { U.toast('CSV에 데이터가 없습니다.', 'error'); return; }
      var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
      function idx(names) {
        for (var i = 0; i < names.length; i++) {
          var k = head.indexOf(names[i].toLowerCase());
          if (k > -1) return k;
        }
        return -1;
      }
      var iCollege = idx(['학부', '단과대학', 'college']);
      var iName = idx(['학과', '학과명', '재고그룹', 'name']);
      var iS = idx(['s', '보유s']), iM = idx(['m', '보유m']), iL = idx(['l', '보유l']), iXL = idx(['xl', '보유xl']);
      if (iName < 0 || iS < 0 || iM < 0 || iL < 0 || iXL < 0) {
        U.toast('CSV 형식이 맞지 않습니다. (학부, 학과, S, M, L, XL 열 필요)', 'error');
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
      U.toast('CSV 반영 완료 — 추가 ' + res.added + '개 · 갱신 ' + res.updated + '개', 'ok');
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------------- 필터 ---------------- */
  function renderFilters() {
    var sel = el('fDept');
    var prev = sel.value;
    var pools = S.getPools();
    sel.innerHTML = '<option value="">전체 학과</option>' + pools.map(function (p) {
      return '<option value="' + U.esc(p.id) + '">' + U.esc(p.name) + '</option>';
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
        (total ? '조건에 맞는 신청이 없습니다.' : '아직 신청이 없습니다. ‘학생 신청’ 탭에서 테스트해 보세요.') +
        '</div></td></tr>';
    } else {
      body.innerHTML = apps.map(function (a) {
        var canCancel = a.status !== ST.RETURNED && a.status !== ST.CANCELED;
        return '<tr>' +
          '<td class="t-code">' + U.esc(a.code) + '</td>' +
          '<td class="t-keep">' + U.esc(a.storageNo || '-') + '</td>' +
          '<td class="t-major">' + U.esc(a.major) + '</td>' +
          '<td>' + U.esc(a.studentNo) + '</td>' +
          '<td>' + U.esc(a.name) + '</td>' +
          '<td>' + U.esc(a.size) + '</td>' +
          '<td>' + U.statusBadge(a.status) + '</td>' +
          '<td class="t-time">' + U.fmtDate(a.createdAt) + '</td>' +
          '<td class="t-time">' + U.fmtDate(a.rentedAt) + '</td>' +
          '<td class="t-time">' + U.fmtDate(a.returnedAt) + '</td>' +
          '<td>' + (canCancel ? '<button class="t-cancel" data-cancel="' + U.esc(a.code) + '">취소</button>' : '') + '</td>' +
        '</tr>';
      }).join('');
    }
    el('appsCount').textContent = '표시 ' + apps.length + '건 / 전체 ' + total + '건 · 미반납(대여중) ' + S.stats().rented + '건';
  }

  function onAppsClick(e) {
    var btn = e.target.closest('[data-cancel]');
    if (!btn) return;
    var code = btn.getAttribute('data-cancel');
    U.confirm(code + ' 신청을 취소할까요? 재고가 복구됩니다.', { danger: true, okText: '취소 처리' })
      .then(function (yes) {
        if (!yes) return;
        var res = S.cancelApp(code);
        if (!res.ok) { U.toast(res.message, 'error'); return; }
        renderApps(); renderStats(); refreshStockNumbers();
        document.dispatchEvent(new CustomEvent('ug:dataChanged'));
        U.toast(code + ' 신청을 취소했습니다.');
      });
  }

  function downloadAppsCsv() {
    var apps = filteredApps();
    if (!apps.length) { U.toast('내려받을 신청 내역이 없습니다.', 'error'); return; }
    var rows = [['신청번호', '보관순번', '학부', '신청학과', '재고그룹', '학번', '이름', '연락처', '사이즈', '옷걸이', '상태', '신청일시', '대여일시', '반납일시', '반납처리자']];
    apps.forEach(function (a) {
      rows.push([
        a.code, a.storageNo || '', a.college, a.major, a.poolName, a.studentNo, a.name, U.fmtPhone(a.phone), a.size, a.hanger || '',
        a.status, U.fmtDate(a.createdAt), U.fmtDate(a.rentedAt), U.fmtDate(a.returnedAt), a.returnedBy || ''
      ]);
    });
    U.downloadCsv('학위복_정산_' + U.today() + '.csv', rows);
    U.toast(apps.length + '건 정산 CSV를 내려받았습니다.', 'ok');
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
      U.confirm('보유 수량을 엑셀 원본(16개 학과 · 455벌)으로 되돌릴까요?\n신청 내역은 그대로 유지됩니다.', { okText: '되돌리기' })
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
          U.toast('보유 수량을 원본으로 되돌렸습니다.', 'ok');
        });
    });

    ['fDept', 'fStatus', 'fUnreturned', 'fSearch'].forEach(function (id) {
      el(id).addEventListener('input', renderApps);
      el(id).addEventListener('change', renderApps);
    });
    el('appsBody').addEventListener('click', onAppsClick);
    el('appsCsvDown').addEventListener('click', downloadAppsCsv);

    el('setRestock').addEventListener('change', function () {
      S.setSetting('restockOnReturn', this.checked);
      U.toast(this.checked ? '반납 시 재고 자동 복구: 켜짐' : '반납 시 재고 자동 복구: 꺼짐 (케어 대기로 분리)');
    });
    el('resetAll').addEventListener('click', function () {
      U.confirm('모든 신청·대여 기록과 수정한 재고를 지우고 처음 상태로 되돌릴까요?\n이 작업은 되돌릴 수 없습니다.', { danger: true, okText: '초기화' })
        .then(function (yes) {
          if (!yes) return;
          S.resetAll();
          renderAll();
          document.dispatchEvent(new CustomEvent('ug:dataChanged'));
          U.toast('데모 데이터를 초기화했습니다.', 'ok');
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
  }

  global.AdminView = {
    init: init,
    refresh: function () { renderStats(); renderFilters(); renderApps(); },
    refreshStock: renderStock,
    renderAll: renderAll
  };
})(window);
