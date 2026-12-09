/* =========================================================================
 * staff.js — ② 현장 스태프 화면 (QR 대여 · 반납)
 *   · 카메라 스캔: BarcodeDetector(지원 기기) → 없으면 jsQR(내장 라이브러리)
 *   · QR 이미지 파일 스캔 / 신청번호·학번·이름 수동 조회 / 테스트 스캔 버튼
 *   · 하나의 QR로 2회 처리: 미수령 →(1회차) 대여중 →(2회차) 반납완료
 *     3회차 이상은 "이미 반납 완료된 건입니다" 안내
 * ========================================================================= */
(function (global) {
  'use strict';

  var S = global.Store, U = global.UI, ST = S.ST;

  var stream = null, scanTimer = null, detector = null, scanning = false;
  var video, canvas, ctx, current = null;

  function el(id) { return document.getElementById(id); }

  /* ---------------- 카드 렌더 ---------------- */
  function stateIcon(st) {
    if (st === ST.RENTED) return '대여중';
    if (st === ST.RETURNED) return '반납완료';
    if (st === ST.CANCELED) return '취소';
    return '미수령';
  }

  function renderCard(app, notice) {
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
          '<span class="label">옷걸이 번호 · 바코드 <span style="font-weight:600;color:#8b98ad">(선택)</span></span>' +
          '<input id="hangerMemo" type="text" autocomplete="off" placeholder="예: GOWN-M-012 — 스캐너로 찍거나 직접 입력" value="' + U.esc(app.hanger || '') + '">' +
          '<span class="hint" style="margin-top:6px">비워 두어도 됩니다. 스태프 휴대폰만으로 운영하므로 별도 장비·비용이 없습니다.</span>' +
        '</label>' +
        '<button class="btn btn-primary btn-lg btn-block" id="actRent">대여 완료 처리</button>' +
        '<p class="hint center">학생에게 학위복을 건넨 뒤 눌러 주세요. 대여 시각이 기록됩니다.</p>';
    } else if (app.status === ST.RENTED) {
      action =
        '<button class="btn btn-primary btn-lg btn-block" id="actReturn">반납 완료 처리</button>' +
        '<p class="hint center">' +
        (S.getState().settings.restockOnReturn
          ? '반납하면 ' + U.esc(app.size) + ' 사이즈 재고가 자동으로 복구됩니다.'
          : '현재 설정: 반납해도 재고에 더하지 않고 케어 대기로 분리됩니다.') +
        '</p>';
    } else if (app.status === ST.RETURNED) {
      action =
        '<div class="alert alert-warn"><b>이미 반납 완료된 건입니다.</b><br>' +
        '반납 시각 ' + U.fmtDate(app.returnedAt) + ' · 중복 처리는 되지 않습니다.</div>' +
        '<button class="btn btn-ghost btn-block" id="actClear" style="margin-top:10px">다음 학생 스캔</button>';
    } else if (app.status === ST.CANCELED) {
      action =
        '<div class="alert alert-error"><b>취소된 신청입니다.</b> 현장 운영팀에 문의해 주세요.</div>' +
        '<button class="btn btn-ghost btn-block" id="actClear" style="margin-top:10px">다음 학생 스캔</button>';
    }

    box.innerHTML =
      '<div class="card staff-card">' +
        (notice ? '<div class="alert alert-ok" style="margin:0 0 12px">' + notice + '</div>' : '') +
        '<div class="keep-banner">' +
          '<div class="kb-label">보관 순번</div>' +
          '<div class="kb-value">' + U.esc(app.storageNo || '-') + '</div>' +
          '<div class="kb-note">신분증·보관물품 지퍼백에 이 번호로 보관 · 반납 시 바로 찾기</div>' +
        '</div>' +
        '<div class="top">' +
          '<div class="who">' + U.esc(app.name) + ' <small>' + U.esc(app.code) + ' · ' + U.esc(app.major) + ' · 학번 ' + U.esc(app.studentNo) + '</small>' +
            '<div style="margin-top:7px">' + U.statusBadge(app.status) + '</div>' +
          '</div>' +
          '<div class="size-pill"><b>' + U.esc(app.size) + '</b><span>SIZE</span></div>' +
        '</div>' +
        '<div class="timeline">' +
          '<div class="tl-item done"><span class="tl-dot"></span><span class="tl-label">신청 접수</span><span class="tl-time">' + U.fmtDate(app.createdAt) + '</span></div>' +
          '<div class="tl-item ' + (app.rentedAt ? 'done' : '') + '"><span class="tl-dot"></span><span class="tl-label">대여' + (app.rentedAt ? '' : ' (대기)') + '</span><span class="tl-time">' + U.fmtDate(app.rentedAt) + '</span></div>' +
          '<div class="tl-item ' + (app.returnedAt ? 'ret' : '') + '"><span class="tl-dot"></span><span class="tl-label">반납' + (app.returnedAt ? '' : ' (대기)') + '</span><span class="tl-time">' + U.fmtDate(app.returnedAt) + '</span></div>' +
        '</div>' +
        '<p class="hint" style="margin:0 0 12px">' + U.esc(app.major) + ' · ' + U.esc(app.size) + ' 현재 잔여 <b>' + left + '벌</b> · 연락처 ' + U.esc(U.fmtPhone(app.phone)) + (app.hanger ? ' · 옷걸이 <b>' + U.esc(app.hanger) + '</b>' : '') + '</p>' +
        action +
      '</div>';

    var rentBtn = el('actRent');
    if (rentBtn) rentBtn.addEventListener('click', function () {
      var memoInput = el('hangerMemo');
      var memo = memoInput ? memoInput.value.trim().toUpperCase() : '';
      var r = S.rentApp(app.code);
      if (!r.ok) { U.toast(r.message, 'error'); renderCard(S.findApp(app.code), '<b>' + U.esc(r.message) + '</b>'); return; }
      if (memo) {
        if (S.hangerBusy(memo)) U.toast('같은 옷걸이 번호가 이미 대여 중입니다. 메모만 기록했습니다.', 'error');
        S.attachHanger(app.code, memo);
        r.app.hanger = memo;
      }
      U.toast('대여 완료 · ' + app.code, 'ok');
      renderCard(r.app, '✅ <b>대여 완료</b> — ' + U.fmtTime(r.app.rentedAt) + ' 대여 처리했습니다.' +
        (memo ? ' 옷걸이 ' + U.esc(memo) + ' 기록.' : '') +
        ' 같은 QR을 다시 스캔하면 반납입니다.');
      renderList();
    });

    var returnBtn = el('actReturn');
    if (returnBtn) returnBtn.addEventListener('click', function () {
      var r = S.returnApp(app.code);
      if (!r.ok) { U.toast(r.message, 'error'); renderCard(S.findApp(app.code), '<b>' + U.esc(r.message) + '</b>'); return; }
      U.toast('반납 완료 · ' + app.code, 'ok');
      renderCard(r.app, '✅ <b>반납 완료</b> — ' + U.fmtTime(r.app.returnedAt) + ' 처리했습니다.' +
        (r.restocked ? ' 재고 ' + U.esc(app.size) + ' ' + (left + 1) + '벌로 복구되었습니다.' : ''));
      renderList();
      document.dispatchEvent(new CustomEvent('ug:dataChanged'));
    });

    var clearBtn = el('actClear');
    if (clearBtn) clearBtn.addEventListener('click', function () { clearResult(); });

    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
        '<div class="card"><div class="alert alert-error"><b>등록되지 않은 QR입니다.</b><br>' +
        '읽은 내용: ' + U.esc(code.slice(0, 60)) + '<br>신청번호를 다시 확인하거나 관리자에게 문의해 주세요.</div></div>';
      U.toast('등록되지 않은 QR입니다.', 'error');
      return false;
    }
    stopCamera();
    current = app;
    renderCard(app);
    renderList();
    U.toast(app.name + ' · ' + app.code, 'ok');
    return true;
  }

  function lookup(query) {
    var app = S.findAppAny(query);
    if (!app) {
      el('staffResult').innerHTML =
        '<div class="card"><div class="alert alert-error"><b>신청 내역을 찾을 수 없습니다.</b><br>' +
        '신청번호(UG-0001)·학번·이름·연락처 중 하나로 다시 조회해 주세요.</div></div>';
      U.toast('신청 내역을 찾을 수 없습니다.', 'error');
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
      U.toast('이 브라우저에서는 카메라를 열 수 없습니다. QR 이미지 선택 또는 신청번호 조회를 사용해 주세요.', 'error');
      return;
    }
    setScanUI(true);
    el('scanHint').textContent = '카메라를 여는 중…';
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(function (s) {
        stream = s;
        video.srcObject = s;
        video.setAttribute('playsinline', '');
        return video.play();
      })
      .then(function () {
        scanning = true;
        el('scanHint').textContent = 'QR코드를 사각형 안에 맞춰 주세요';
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
          ? '카메라 권한이 거부되었습니다. 브라우저 주소창의 카메라 권한을 허용해 주세요.'
          : '카메라를 열 수 없습니다. (HTTPS 또는 localhost에서 동작)';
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
        else U.toast('이미지에서 QR을 읽지 못했습니다. 밝은 곳에서 다시 찍어 주세요.', 'error');
      };
      img.onerror = function () { U.toast('이미지를 열 수 없습니다.', 'error'); };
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
      box.innerHTML = '<div class="empty-box">아직 신청이 없습니다.<br>‘학생 신청’ 탭에서 한 건 신청해 보세요.</div>';
      return;
    }
    box.innerHTML = apps.slice(0, 30).map(function (a) {
      return '<div class="mini-item">' +
        '<div class="mi-main">' +
          '<div class="mi-name">' + U.esc(a.name) + ' <span class="mi-size">' + U.esc(a.size) + '</span>' +
            (a.storageNo ? ' <span class="mi-keep">' + U.esc(a.storageNo) + '</span>' : '') + '</div>' +
          '<div class="mi-sub">' + U.esc(a.code) + ' · ' + U.esc(a.major) + ' · ' + U.fmtDate(a.createdAt) + '</div>' +
        '</div>' +
        U.statusBadge(a.status) +
        '<button class="btn btn-sm btn-ghost" data-test-scan="' + U.esc(a.code) + '">QR 스캔 테스트</button>' +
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
      if (!q) { U.toast('신청번호 또는 이름을 입력해 주세요.'); return; }
      lookup(q);
      el('scanInput').value = '';
    });
    el('staffList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-test-scan]');
      if (!btn) return;
      handleScanText(btn.getAttribute('data-test-scan'));
    });
    el('staffRefresh').addEventListener('click', function () { renderList(); U.toast('목록을 새로고침했습니다.'); });

    if (global.UG_NO_CAMERA) {
      el('scanStart').hidden = true;
      var hint = el('scanHint');
      if (hint) hint.textContent = '앱 화면에서는 카메라를 직접 열 수 없습니다. QR 이미지 선택 또는 신청번호 조회를 사용해 주세요.';
    }

    renderList();
  }

  global.StaffView = {
    init: init,
    onShow: function () { renderList(); },
    onHide: stopCamera,
    openCode: function (code) { return handleScanText(code); },
    renderList: renderList
  };
})(window);
