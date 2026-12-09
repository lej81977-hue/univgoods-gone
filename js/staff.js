/* =========================================================================
 * staff.js — ② 현장 스태프 화면 (QR 대여 · 반납)
 *   · 카메라 스캔: BarcodeDetector(지원 기기) → 없으면 jsQR(내장 라이브러리)
 *   · QR 이미지 파일 스캔 / 신청번호·학번·이름 수동 조회 / 테스트 스캔 버튼
 *   · 하나의 QR로 2회 처리: 미수령 →(1회차) 대여중 →(2회차) 반납완료
 *     3회차 이상은 "이미 반납 완료된 건입니다" 안내
 *   · 화면 문구는 한국어/영어(i18n.js)로 전환됩니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  var S = global.Store, U = global.UI, ST = S.ST, I = global.I18N;

  var stream = null, scanTimer = null, detector = null, scanning = false;
  var video, canvas, ctx, current = null;

  function el(id) { return document.getElementById(id); }
  function T(k, v) { return I ? I.t(k, v) : k; }
  function deptName(name) { return I ? I.dept(name) : name; }

  /* ---------------- 카드 렌더 ---------------- */
  function renderCard(app, notice, opts) {
    var o = opts || {};
    var box = el('staffResult');
    if (!app) {
      box.innerHTML = '';
      return;
    }
    var pool = S.getPool(app.poolId);
    var left = pool ? S.remaining(pool.id, app.size) : 0;
    var action = '';

    if (app.status === ST.READY) {
      action =
        '<label class="field" style="margin-bottom:10px;text-align:left">' +
          '<span class="label">' + T('staff.hangerLabel') + '</span>' +
          '<input id="hangerMemo" type="text" autocomplete="off" placeholder="' + U.esc(T('staff.hangerPh')) + '" value="' + U.esc(app.hanger || '') + '">' +
          '<span class="hint" style="margin-top:6px">' + U.esc(T('staff.hangerHint')) + '</span>' +
        '</label>' +
        '<button class="btn btn-primary btn-lg btn-block" id="actRent">' + U.esc(T('staff.rentBtn')) + '</button>' +
        '<p class="hint center">' + U.esc(T('staff.rentHint')) + '</p>';
    } else if (app.status === ST.RENTED) {
      action =
        '<button class="btn btn-primary btn-lg btn-block" id="actReturn">' + U.esc(T('staff.returnBtn')) + '</button>' +
        '<p class="hint center">' +
        (S.getState().settings.restockOnReturn
          ? U.esc(T('staff.returnHintOn', { size: app.size }))
          : U.esc(T('staff.returnHintOff'))) +
        '</p>';
    } else if (app.status === ST.RETURNED) {
      action =
        '<div class="alert alert-warn"><b>' + U.esc(T('staff.alreadyReturned')) + '</b><br>' +
        U.esc(T('staff.returnedLine', { time: U.fmtDate(app.returnedAt) })) + '</div>' +
        '<button class="btn btn-ghost btn-block" id="actClear" style="margin-top:10px">' + U.esc(T('staff.nextStudent')) + '</button>';
    } else if (app.status === ST.CANCELED) {
      action =
        '<div class="alert alert-error"><b>' + U.esc(T('staff.canceledMsg')) + '</b> ' + U.esc(T('staff.canceledHint')) + '</div>' +
        '<button class="btn btn-ghost btn-block" id="actClear" style="margin-top:10px">' + U.esc(T('staff.nextStudent')) + '</button>';
    }

    box.innerHTML =
      '<div class="card staff-card">' +
        (notice ? '<div class="alert alert-ok" style="margin:0 0 12px">' + notice + '</div>' : '') +
        '<div class="keep-banner">' +
          '<div class="kb-label">' + U.esc(T('student.storageLabel')) + '</div>' +
          '<div class="kb-value">' + U.esc(app.storageNo || '-') + '</div>' +
          '<div class="kb-note">' + U.esc(T('staff.keepNote')) + '</div>' +
        '</div>' +
        '<div class="top">' +
          '<div class="who">' + U.esc(app.name) + ' <small>' + U.esc(app.code) + ' · ' + U.esc(deptName(app.major)) + ' · ' + U.esc(T('student.studentNo')) + ' ' + U.esc(app.studentNo) + '</small>' +
            '<div style="margin-top:7px">' + U.statusBadge(app.status) + '</div>' +
          '</div>' +
          '<div class="size-pill"><b>' + U.esc(app.size) + '</b><span>' + U.esc(T('staff.sizeLabel')) + '</span></div>' +
        '</div>' +
        '<div class="timeline">' +
          '<div class="tl-item done"><span class="tl-dot"></span><span class="tl-label">' + U.esc(T('staff.tlApplied')) + '</span><span class="tl-time">' + U.fmtDate(app.createdAt) + '</span></div>' +
          '<div class="tl-item ' + (app.rentedAt ? 'done' : '') + '"><span class="tl-dot"></span><span class="tl-label">' + U.esc(app.rentedAt ? T('staff.tlRent') : T('staff.tlRentWait')) + '</span><span class="tl-time">' + U.fmtDate(app.rentedAt) + '</span></div>' +
          '<div class="tl-item ' + (app.returnedAt ? 'ret' : '') + '"><span class="tl-dot"></span><span class="tl-label">' + U.esc(app.returnedAt ? T('staff.tlReturn') : T('staff.tlReturnWait')) + '</span><span class="tl-time">' + U.fmtDate(app.returnedAt) + '</span></div>' +
        '</div>' +
        '<p class="hint" style="margin:0 0 12px">' + T('staff.remainLine', {
          major: U.esc(deptName(app.major)), size: U.esc(app.size), n: left, phone: U.esc(U.fmtPhone(app.phone))
        }) + (app.hanger ? T('staff.remainHanger', { hanger: U.esc(app.hanger) }) : '') + '</p>' +
        action +
      '</div>';

    var rentBtn = el('actRent');
    if (rentBtn) rentBtn.addEventListener('click', function () {
      var memoInput = el('hangerMemo');
      var memo = memoInput ? memoInput.value.trim().toUpperCase() : '';
      var r = S.rentApp(app.code);
      if (!r.ok) { U.toast(r.message, 'error'); renderCard(S.findApp(app.code), '<b>' + U.esc(r.message) + '</b>', { silent: true }); return; }
      if (memo) {
        if (S.hangerBusy(memo)) U.toast(T('staff.hangerHang'), 'error');
        S.attachHanger(app.code, memo);
        r.app.hanger = memo;
      }
      U.toast(T('staff.rentToast', { code: app.code }), 'ok');
      renderCard(r.app, T('staff.rentDone', { time: U.fmtTime(r.app.rentedAt) }) +
        (memo ? T('staff.rentDoneHanger', { hanger: U.esc(memo) }) : '') +
        T('staff.rentDoneHint'));
      renderList();
    });

    var returnBtn = el('actReturn');
    if (returnBtn) returnBtn.addEventListener('click', function () {
      var r = S.returnApp(app.code);
      if (!r.ok) { U.toast(r.message, 'error'); renderCard(S.findApp(app.code), '<b>' + U.esc(r.message) + '</b>', { silent: true }); return; }
      U.toast(T('staff.returnToast', { code: app.code }), 'ok');
      renderCard(r.app, T('staff.returnDone', { time: U.fmtTime(r.app.returnedAt) }) +
        (r.restocked ? T('staff.returnRestocked', { size: U.esc(app.size), n: left + 1 }) : ''));
      renderList();
      document.dispatchEvent(new CustomEvent('ug:dataChanged'));
    });

    var clearBtn = el('actClear');
    if (clearBtn) clearBtn.addEventListener('click', function () { clearResult(); });

    if (!o.silent) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearResult() {
    current = null;
    el('staffResult').innerHTML = '';
  }

  /* ---------------- 스캔 텍스트 처리 ---------------- */
  function extractCode(text) {
    var t = String(text || '').trim();
    var m = t.match(/[?&]scan=([^&#\s]+)/i);
    if (m) return decodeURIComponent(m[1]);
    return t;
  }

  function handleScanText(text) {
    var code = extractCode(text);
    var app = S.findApp(code);
    if (!app) {
      el('staffResult').innerHTML =
        '<div class="card"><div class="alert alert-error"><b>' + U.esc(T('staff.unknownQr')) + '</b><br>' +
        U.esc(T('staff.unknownQrRead', { code: code.slice(0, 60) })) + '<br>' + U.esc(T('staff.unknownQrHint')) + '</div></div>';
      U.toast(T('staff.unknownQr'), 'error');
      return false;
    }
    stopCamera();
    current = app;
    renderCard(app);
    renderList();
    U.toast(T('staff.scanTestOk', { name: app.name, code: app.code }), 'ok');
    return true;
  }

  function lookup(query) {
    var app = S.findAppAny(query);
    if (!app) {
      el('staffResult').innerHTML =
        '<div class="card"><div class="alert alert-error"><b>' + U.esc(T('staff.notFound')) + '</b><br>' +
        U.esc(T('staff.notFoundHint')) + '</div></div>';
      U.toast(T('staff.notFound'), 'error');
      return;
    }
    stopCamera();
    current = app;
    renderCard(app);
  }

  /* ---------------- 카메라 ---------------- */
  function setScanUI(on) {
    el('scanStart').hidden = on;
    el('scanStop').hidden = !on;
    el('scanVideoWrap').hidden = !on;
  }

  function decodeFrame() {
    if (!scanning || !video || video.readyState < 2) return;
    var w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) return;
    var scale = Math.min(1, 720 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    var res = global.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
    if (res && res.data) handleScanText(res.data);
  }

  function detectFrame() {
    if (!scanning) return;
    detector.detect(video).then(function (codes) {
      if (codes && codes.length && scanning) {
        handleScanText(codes[0].rawValue);
        return;
      }
      scanTimer = setTimeout(detectFrame, 220);
    }).catch(function () { jsQRLoop(); });
  }

  function jsQRLoop() {
    if (!scanning) return;
    try { decodeFrame(); } catch (e) { /* 프레임 스킵 */ }
    scanTimer = setTimeout(jsQRLoop, 220);
  }

  function startCamera() {
    if (scanning) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      U.toast(T('staff.cameraUnsupported'), 'error');
      return;
    }
    setScanUI(true);
    el('scanHint').textContent = T('staff.cameraOpening');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(function (s) {
        stream = s;
        video.srcObject = s;
        video.setAttribute('playsinline', '');
        return video.play();
      })
      .then(function () {
        scanning = true;
        el('scanHint').textContent = T('staff.scanHint');
        var supports = 'BarcodeDetector' in global;
        if (supports) {
          try {
            detector = new global.BarcodeDetector({ formats: ['qr_code'] });
            detectFrame();
            return;
          } catch (e) { detector = null; }
        }
        jsQRLoop();
      })
      .catch(function (err) {
        scanning = false;
        setScanUI(false);
        var msg = (err && err.name === 'NotAllowedError')
          ? T('staff.cameraDenied')
          : T('staff.cameraError');
        U.toast(msg, 'error');
        el('scanHint').textContent = msg;
        if (err && err.name !== 'NotAllowedError') el('scanVideoWrap').hidden = false;
      });
  }

  function stopCamera() {
    scanning = false;
    clearTimeout(scanTimer);
    scanTimer = null;
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
    }
    setScanUI(false);
    if (video) { try { video.pause(); video.srcObject = null; } catch (e) {} }
  }

  /* ---------------- QR 이미지 파일 ---------------- */
  function scanImageFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        var scale = Math.min(1, 1400 / Math.max(img.width, img.height));
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        var cc = c.getContext('2d');
        cc.drawImage(img, 0, 0, c.width, c.height);
        var data = cc.getImageData(0, 0, c.width, c.height);
        var res = global.jsQR(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' });
        if (res && res.data) handleScanText(res.data);
        else U.toast(T('staff.imgNoQr'), 'error');
      };
      img.onerror = function () { U.toast(T('staff.imgFail'), 'error'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------------- 신청 목록 ---------------- */
  function renderList() {
    var apps = S.getApps();
    var box = el('staffList');
    el('staffCount').textContent = apps.length;
    if (!apps.length) {
      box.innerHTML = '<div class="empty-box">' + T('staff.empty') + '</div>';
      return;
    }
    box.innerHTML = apps.slice(0, 30).map(function (a) {
      return '<div class="mini-item">' +
        '<div class="mi-main">' +
          '<div class="mi-name">' + U.esc(a.name) + ' <span class="mi-size">' + U.esc(a.size) + '</span>' +
            (a.storageNo ? ' <span class="mi-keep">' + U.esc(a.storageNo) + '</span>' : '') + '</div>' +
          '<div class="mi-sub">' + U.esc(a.code) + ' · ' + U.esc(deptName(a.major)) + ' · ' + U.fmtDate(a.createdAt) + '</div>' +
        '</div>' +
        U.statusBadge(a.status) +
        '<button class="btn btn-sm btn-ghost" data-test-scan="' + U.esc(a.code) + '">' + U.esc(T('staff.testScan')) + '</button>' +
        '</div>';
    }).join('');
  }

  function init() {
    video = el('scanVideo');
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });

    el('scanStart').addEventListener('click', startCamera);
    el('scanStop').addEventListener('click', stopCamera);
    el('scanFile').addEventListener('change', function () {
      if (this.files && this.files[0]) scanImageFile(this.files[0]);
      this.value = '';
    });
    el('scanManual').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = el('scanInput').value.trim();
      if (!q) { U.toast(T('staff.enterQuery')); return; }
      lookup(q);
      el('scanInput').value = '';
    });
    el('staffList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-test-scan]');
      if (!btn) return;
      handleScanText(btn.getAttribute('data-test-scan'));
    });
    el('staffRefresh').addEventListener('click', function () { renderList(); U.toast(T('staff.listRefreshed')); });

    if (global.UG_NO_CAMERA) {
      el('scanStart').hidden = true;
      var hint = el('scanHint');
      if (hint) hint.textContent = T('staff.noCameraInApp');
    }

    renderList();
  }

  global.StaffView = {
    init: init,
    onShow: function () { renderList(); },
    onHide: stopCamera,
    relabel: function () {
      renderList();
      if (current) renderCard(current, '', { silent: true });
    },
    openCode: function (code) { return handleScanText(code); },
    renderList: renderList
  };
})(window);
