/* =========================================================================
 * ui.js — 공통 UI 헬퍼 (DOM 선택, 날짜 포맷, 토스트, 안전한 HTML 삽입)
 * ========================================================================= */
(function (global) {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function fmtTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function fmtPhone(v) {
    var d = String(v || '').replace(/[^0-9]/g, '');
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return v || '';
  }

  function toast(message, kind) {
    var box = $('#toast');
    if (!box) return;
    box.textContent = message;
    box.className = 'toast is-show' + (kind ? ' toast-' + kind : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { box.className = 'toast'; }, 2600);
  }

  var badgeMap = {
    '미수령': 'badge-ready',
    '대여중': 'badge-rented',
    '반납완료': 'badge-returned',
    '취소': 'badge-canceled'
  };

  function statusBadge(status) {
    var label = global.I18N ? global.I18N.status(status) : status;
    return '<span class="badge ' + (badgeMap[status] || 'badge-ready') + '">' + esc(label) + '</span>';
  }

  /** CSV 저장 (엑셀 한글 깨짐 방지 BOM 포함) */
  function downloadCsv(filename, rows) {
    var csv = '\ufeff' + rows.map(function (row) {
      return row.map(function (cell) {
        var v = cell == null ? '' : String(cell);
        return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /** 아주 단순한 CSV 파서 (따옴표·BOM 처리) */
  function parseCsv(text) {
    var t = String(text || '').replace(/^\ufeff/, '');
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (inQ) {
        if (ch === '"') {
          if (t[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (ch === '\r') { /* skip */ }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }

  /** 확인 창 (미니앱에서는 브라우저 confirm이 동작하지 않으므로 화면 안에서 처리) */
  function confirmDialog(message, opts) {
    var o = opts || {};
    var T = global.I18N ? global.I18N.t : function (k) { return k; };
    return new Promise(function (resolve) {
      var wrap = document.createElement('div');
      wrap.className = 'modal';
      wrap.innerHTML =
        '<div class="modal-card" role="alertdialog" aria-modal="true">' +
          '<p class="modal-msg">' + String(message).replace(/\n/g, '<br>') + '</p>' +
          '<div class="modal-actions">' +
            '<button class="btn btn-ghost" data-act="no">' + esc(o.cancelText || T('common.cancel')) + '</button>' +
            '<button class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-act="yes">' + esc(o.okText || T('common.ok')) + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(wrap);
      function done(v) {
        wrap.remove();
        document.removeEventListener('keydown', onKey);
        resolve(v);
      }
      function onKey(e) {
        if (e.key === 'Escape') done(false);
        if (e.key === 'Enter') done(true);
      }
      wrap.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act]');
        if (b) done(b.dataset.act === 'yes');
        else if (e.target === wrap) done(false);
      });
      document.addEventListener('keydown', onKey);
      setTimeout(function () { var b = wrap.querySelector('[data-act="yes"]'); if (b) b.focus(); }, 30);
    });
  }

  global.UI = {
    $: $, $$: $$, esc: esc, fmtDate: fmtDate, fmtTime: fmtTime, fmtPhone: fmtPhone,
    toast: toast, statusBadge: statusBadge, downloadCsv: downloadCsv, parseCsv: parseCsv, today: today,
    confirm: confirmDialog
  };
})(window);
