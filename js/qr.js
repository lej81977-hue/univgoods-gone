/* =========================================================================
 * qr.js — 외부 CDN 없이 동작하는 QR 생성/저장
 *   · 생성: vendor/qrcode.js (Kazuhiko Arase, MIT) — 저장소에 내장
 *   · 저장: canvas → PNG (신청번호·학과·사이즈 라벨 포함)
 * ========================================================================= */
(function (global) {
  'use strict';

  /** QR 텍스트(URL)로 캔버스 생성 */
  function makeCanvas(text, pixelSize) {
    var qr = global.qrcode(0, 'M');
    qr.addData(text);
    qr.make();

    var count = qr.getModuleCount();
    var quiet = 4;                        // 여백 모듈(스캐너 인식률)
    var total = count + quiet * 2;
    var target = pixelSize || 280;
    var scale = Math.max(2, Math.floor(target / total));
    var px = total * scale;

    var canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#0b2046';
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    canvas.style.width = '100%';
    canvas.style.maxWidth = px + 'px';
    canvas.style.height = 'auto';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '학위복 신청 QR코드');
    return canvas;
  }

  /** QR + 라벨이 함께 있는 PNG 파일 저장 */
  function downloadPng(app, url) {
    var base = makeCanvas(url, 640);
    var pad = 40;
    var labelH = 150;
    var out = document.createElement('canvas');
    out.width = base.width + pad * 2;
    out.height = base.height + pad * 2 + labelH;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(base, pad, pad);

    ctx.fillStyle = '#0b2046';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    ctx.fillText('부산대학교 학위복 ' + app.size + ' 사이즈', out.width / 2, base.height + pad + 56);
    ctx.font = 'bold 34px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    ctx.fillStyle = '#1b4f9c';
    ctx.fillText(app.code + ' · ' + app.name, out.width / 2, base.height + pad + 106);
    ctx.font = '26px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    ctx.fillStyle = '#5b6b85';
    ctx.fillText('유니브굿즈 · 박사가운사', out.width / 2, base.height + pad + 144);

    var a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = '학위복_QR_' + app.code + '.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return a.download;
  }

  /** QR에 넣을 URL — ?scan=신청번호 */
  function scanUrl(code) {
    var loc = global.location;
    var base = loc.origin + loc.pathname;
    if (loc.protocol === 'file:') base = loc.href.split('?')[0].split('#')[0];
    return base + '?scan=' + encodeURIComponent(code);
  }

  global.QR = { makeCanvas: makeCanvas, downloadPng: downloadPng, scanUrl: scanUrl };
})(window);
