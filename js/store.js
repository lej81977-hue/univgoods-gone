/* =========================================================================
 * store.js — 데모용 상태 저장소 (localStorage)
 * -------------------------------------------------------------------------
 *  재고 모델
 *    보유수량(stock)   : 학과별로 보유한 학위복 벌 수 (관리자가 수정)
 *    잔여수량(remaining) = 보유수량 − 아직 반납되지 않은 신청 건수
 *      → 신청하는 순간 잔여가 줄고(= 즉시 차감), 반납하면 다시 늘어납니다.
 *      → '반납 시 재고 자동 복구' 설정을 끄면 반납해도 잔여로 돌아오지 않고
 *        케어(세탁·수선) 대기로 빠집니다.
 *  ※ 본행사(900명)에서는 이 파일의 저장 계층만 실시간 공유 DB(Firebase/Supabase 등)로
 *    교체하면 화면 코드는 그대로 사용할 수 있도록 async 형태로 감싸 두었습니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  var KEY = 'ug_gown_demo_v1';
  var SIZES = ['S', 'M', 'L', 'XL'];
  var ST = { READY: '미수령', RENTED: '대여중', RETURNED: '반납완료', CANCELED: '취소' };

  var state = load();

  /* ---------- 저장 / 불러오기 ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function seed() {
    return {
      ver: 1,
      term: '2027년 2월 학위수여식',
      pools: clone(global.UG_SEED.pools),
      apps: [],
      seq: 0,
      counters: {},
      settings: { restockOnReturn: true },
      createdAt: new Date().toISOString()
    };
  }

  /** 학과별 보관 순번 카운터를 신청 내역과 맞춘다 (기존 저장분 마이그레이션 포함) */
  function ensureCounters(s) {
    s.counters = s.counters || {};
    var per = {};
    s.apps.slice().sort(function (a, b) { return a.seq - b.seq; }).forEach(function (a) {
      var p = null;
      for (var i = 0; i < s.pools.length; i++) if (s.pools[i].id === a.poolId) { p = s.pools[i]; break; }
      var abbr = (p && p.abbr) || String(a.poolName || '보관').replace(/\s/g, '').slice(0, 2);
      per[a.poolId] = (per[a.poolId] || 0) + 1;
      if (!a.storageNo) a.storageNo = abbr + '-' + String(per[a.poolId]).padStart(3, '0');
    });
    Object.keys(per).forEach(function (k) {
      s.counters[k] = Math.max(Number(s.counters[k] || 0), per[k]);
    });
    return s;
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return seed();
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.pools) || !s.pools.length) return seed();
      s.apps = Array.isArray(s.apps) ? s.apps : [];
      s.settings = s.settings || { restockOnReturn: true };
      if (typeof s.settings.restockOnReturn !== 'boolean') s.settings.restockOnReturn = true;
      s.seq = typeof s.seq === 'number' ? s.seq : s.apps.length;
      return ensureCounters(s);
    } catch (e) {
      return seed();
    }
  }

  function persist() {
    try { global.localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn('저장 실패', e); }
  }

  /* ---------- 조회 ---------- */
  function getState() { return state; }
  function getTerm() { return state.term || '2027년 2월 학위수여식'; }
  function getPools() { return state.pools; }
  function getPool(id) {
    for (var i = 0; i < state.pools.length; i++) if (state.pools[i].id === id) return state.pools[i];
    return null;
  }

  function getApps() {
    return state.apps.slice().sort(function (a, b) { return b.seq - a.seq; });
  }

  function findApp(code) {
    if (!code) return null;
    var q = String(code).trim().toUpperCase();
    for (var i = 0; i < state.apps.length; i++) {
      var a = state.apps[i];
      if (String(a.code).toUpperCase() === q) return a;
      if (String(a.code).replace(/-/g, '').toUpperCase() === q.replace(/-/g, '')) return a;
    }
    return null;
  }

  /** 신청번호·학번·이름·연락처 어느 것으로든 한 건 찾기 (스태프 수동 조회용) */
  function findAppAny(query) {
    var raw = String(query == null ? '' : query).trim();
    if (!raw) return null;
    var byCode = findApp(raw);
    if (byCode) return byCode;
    var digits = raw.replace(/[^0-9]/g, '');
    var name = raw.replace(/\s/g, '');
    for (var i = 0; i < state.apps.length; i++) {
      var a = state.apps[i];
      if (digits && (String(a.studentNo) === digits || String(a.phone || '').replace(/[^0-9]/g, '') === digits)) return a;
      if (name && String(a.name).replace(/\s/g, '') === name) return a;
    }
    return null;
  }

  /** 해당 재고그룹·사이즈의 사용 중(미반납) 건수 */
  function usedCount(poolId, size) {
    var n = 0;
    for (var i = 0; i < state.apps.length; i++) {
      var a = state.apps[i];
      if (a.poolId === poolId && a.size === size && !a.stockReleased) n++;
    }
    return n;
  }

  /** 잔여수량 = 보유 − 미반납 */
  function remaining(poolId, size) {
    var p = getPool(poolId);
    if (!p) return 0;
    var stock = Number(p.stock[size] || 0);
    return Math.max(0, stock - usedCount(poolId, size));
  }

  function remainingAll(poolId) {
    var out = {};
    SIZES.forEach(function (s) { out[s] = remaining(poolId, s); });
    return out;
  }

  /** 같은 학번이 같은 재고그룹에 아직 살아있는 신청을 갖고 있는지 */
  function findDuplicate(poolId, studentNo) {
    var no = String(studentNo || '').replace(/[^0-9]/g, '');
    for (var i = 0; i < state.apps.length; i++) {
      var a = state.apps[i];
      if (a.poolId === poolId && String(a.studentNo) === no && a.status !== ST.CANCELED) return a;
    }
    return null;
  }

  /* ---------- 신청 ---------- */
  function pad4(n) { return String(n).padStart(4, '0'); }

  function createApplication(input) {
    var pool = getPool(input.poolId);
    if (!pool) return { ok: false, message: '학과를 먼저 선택해 주세요.' };
    if (SIZES.indexOf(input.size) === -1) return { ok: false, message: '사이즈를 선택해 주세요.' };
    if (remaining(input.poolId, input.size) <= 0) {
      return { ok: false, message: '선택하신 사이즈는 품절입니다. 다른 사이즈를 선택해 주세요.' };
    }
    var dup = findDuplicate(input.poolId, input.studentNo);
    if (dup) {
      return { ok: false, message: '이미 신청 내역이 있습니다. (신청번호 ' + dup.code + ')' };
    }

    state.seq += 1;
    // 학과별 보관 순번 (예: 통계-001) — 신분증·보관물품 지퍼백에 적는 번호
    var abbr = pool.abbr || String(pool.name).replace(/\s/g, '').slice(0, 2);
    state.counters[pool.id] = Number(state.counters[pool.id] || 0) + 1;
    var storageNo = abbr + '-' + String(state.counters[pool.id]).padStart(3, '0');
    var app = {
      id: 'app_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      code: 'UG-' + pad4(state.seq),
      seq: state.seq,
      storageNo: storageNo,
      poolId: pool.id,
      poolName: pool.name,
      college: pool.college,
      major: input.major || pool.majors[0],
      studentNo: String(input.studentNo || '').replace(/[^0-9]/g, ''),
      name: String(input.name || '').trim(),
      phone: String(input.phone || '').trim(),
      size: input.size,
      status: ST.READY,
      createdAt: new Date().toISOString(),
      rentedAt: null,
      returnedAt: null,
      returnedBy: null,
      hanger: null,
      stockReleased: false
    };
    state.apps.push(app);
    persist();
    return { ok: true, app: app };
  }

  /* ---------- 대여 / 반납 ---------- */
  function rentApp(code) {
    var app = findApp(code);
    if (!app) return { ok: false, message: '신청 내역을 찾을 수 없습니다.' };
    if (app.status === ST.RENTED) return { ok: false, message: '이미 대여 중인 건입니다.', app: app };
    if (app.status === ST.RETURNED) return { ok: false, message: '이미 반납 완료된 건입니다.', app: app };
    if (app.status === ST.CANCELED) return { ok: false, message: '취소된 신청입니다.', app: app };

    app.status = ST.RENTED;
    app.rentedAt = new Date().toISOString();
    persist();
    return { ok: true, app: app };
  }

  function returnApp(code, staffName) {
    var app = findApp(code);
    if (!app) return { ok: false, message: '신청 내역을 찾을 수 없습니다.' };
    if (app.status === ST.RETURNED) return { ok: false, message: '이미 반납 완료된 건입니다.', app: app };
    if (app.status !== ST.RENTED) return { ok: false, message: '아직 대여 처리되지 않은 건입니다. 먼저 대여 완료 처리해 주세요.', app: app };

    app.status = ST.RETURNED;
    app.returnedAt = new Date().toISOString();
    app.returnedBy = staffName || '현장 스태프';
    app.stockReleased = !!state.settings.restockOnReturn;
    persist();
    return { ok: true, app: app, restocked: app.stockReleased };
  }

  function cancelApp(code) {
    var app = findApp(code);
    if (!app) return { ok: false, message: '신청 내역을 찾을 수 없습니다.' };
    if (app.status === ST.RETURNED) return { ok: false, message: '이미 반납 완료된 건은 취소할 수 없습니다.' };
    app.status = ST.CANCELED;
    app.stockReleased = true;
    app.canceledAt = new Date().toISOString();
    persist();
    return { ok: true, app: app };
  }

  /* ---------- 옷걸이(바코드) 연결 — 무인 키오스크 ---------- */
  function attachHanger(code, hangerCode) {
    var app = findApp(code);
    if (!app) return null;
    app.hanger = String(hangerCode || '').toUpperCase();
    persist();
    return app;
  }

  /** 해당 옷걸이를 지금 들고 있는(대여중) 신청 건 */
  function findAppByHanger(hangerCode) {
    var h = String(hangerCode || '').trim().toUpperCase();
    if (!h) return null;
    for (var i = 0; i < state.apps.length; i++) {
      var a = state.apps[i];
      if (a.hanger && a.hanger === h && a.status === ST.RENTED) return a;
    }
    return null;
  }

  function hangerBusy(hangerCode) {
    return !!findAppByHanger(hangerCode);
  }

  /* ---------- 재고 관리 ---------- */
  function updateStock(poolId, size, value) {
    var p = getPool(poolId);
    if (!p || SIZES.indexOf(size) === -1) return false;
    var n = Math.max(0, Math.floor(Number(value) || 0));
    p.stock[size] = n;
    persist();
    return true;
  }

  function addPool(input) {
    var name = String(input.name || '').trim();
    if (!name) return { ok: false, message: '학과명을 입력해 주세요.' };
    for (var i = 0; i < state.pools.length; i++) {
      if (state.pools[i].name === name) return { ok: false, message: '같은 이름의 학과가 이미 있습니다.' };
    }
    var pool = {
      id: 'P' + Date.now().toString(36),
      college: String(input.college || '기타').trim() || '기타',
      name: name,
      abbr: String(input.abbr || name.replace(/\s/g, '').slice(0, 2)),
      majors: String(input.major || name).split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      stock: {
        S: Math.max(0, Number(input.S) || 0),
        M: Math.max(0, Number(input.M) || 0),
        L: Math.max(0, Number(input.L) || 0),
        XL: Math.max(0, Number(input.XL) || 0)
      },
      note: ''
    };
    state.pools.push(pool);
    state.counters = state.counters || {};
    state.counters[pool.id] = 0;
    persist();
    return { ok: true, pool: pool };
  }

  function deletePool(poolId) {
    var used = state.apps.filter(function (a) { return a.poolId === poolId && a.status !== ST.CANCELED; });
    if (used.length) return { ok: false, message: '신청·대여 이력이 ' + used.length + '건 있어 삭제할 수 없습니다.' };
    state.pools = state.pools.filter(function (p) { return p.id !== poolId; });
    persist();
    return { ok: true };
  }

  /** CSV 일괄 반영: [{college, name, S, M, L, XL}] / mode: 'merge' | 'replace' */
  function importPools(rows, mode) {
    if (!rows || !rows.length) return { ok: false, message: '반영할 행이 없습니다.' };
    var added = 0, updated = 0;
    if (mode === 'replace') {
      state.pools = [];
    }
    rows.forEach(function (row) {
      var target = null;
      for (var i = 0; i < state.pools.length; i++) {
        if (state.pools[i].name === row.name) { target = state.pools[i]; break; }
      }
      if (target) {
        target.stock.S = Math.max(0, Number(row.S) || 0);
        target.stock.M = Math.max(0, Number(row.M) || 0);
        target.stock.L = Math.max(0, Number(row.L) || 0);
        target.stock.XL = Math.max(0, Number(row.XL) || 0);
        if (row.college) target.college = row.college;
        updated++;
      } else {
        state.pools.push({
          id: 'P' + Math.random().toString(36).slice(2, 8),
          college: row.college || '기타',
          name: row.name,
          abbr: String(row.abbr || row.name.replace(/\s/g, '').slice(0, 2)),
          majors: [row.name],
          stock: {
            S: Math.max(0, Number(row.S) || 0),
            M: Math.max(0, Number(row.M) || 0),
            L: Math.max(0, Number(row.L) || 0),
            XL: Math.max(0, Number(row.XL) || 0)
          },
          note: ''
        });
        added++;
      }
    });
    persist();
    return { ok: true, added: added, updated: updated };
  }

  function setSetting(name, value) {
    state.settings[name] = value;
    persist();
  }

  function resetAll() {
    state = seed();
    persist();
  }

  /* ---------- 집계 ---------- */
  function stats() {
    var s = { total: 0, ready: 0, rented: 0, returned: 0, canceled: 0, holding: 0, stock: 0, remaining: 0 };
    state.apps.forEach(function (a) {
      if (a.status === ST.CANCELED) { s.canceled++; return; }
      s.total++;
      if (a.status === ST.READY) s.ready++;
      else if (a.status === ST.RENTED) { s.rented++; }
      else if (a.status === ST.RETURNED) s.returned++;
    });
    s.holding = s.ready + s.rented; // 아직 반납되지 않아 재고를 잡고 있는 건수
    state.pools.forEach(function (p) {
      SIZES.forEach(function (z) {
        s.stock += Number(p.stock[z] || 0);
        s.remaining += remaining(p.id, z);
      });
    });
    return s;
  }

  global.Store = {
    SIZES: SIZES,
    ST: ST,
    getState: getState,
    getTerm: getTerm,
    getPools: getPools,
    getPool: getPool,
    getApps: getApps,
    findApp: findApp,
    findAppAny: findAppAny,
    usedCount: usedCount,
    remaining: remaining,
    remainingAll: remainingAll,
    createApplication: createApplication,
    rentApp: rentApp,
    returnApp: returnApp,
    cancelApp: cancelApp,
    attachHanger: attachHanger,
    findAppByHanger: findAppByHanger,
    hangerBusy: hangerBusy,
    updateStock: updateStock,
    addPool: addPool,
    deletePool: deletePool,
    importPools: importPools,
    setSetting: setSetting,
    resetAll: resetAll,
    stats: stats
  };
})(window);
