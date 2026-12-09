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

  /** 화면에 보이는 안내문은 현재 언어로 (store는 값을 한국어로 보관한다) */
  function L(k, vars) { return global.I18N ? global.I18N.t(k, vars) : k; }

  /* ---------- 졸업자 명단 (데모용 가상 인원만 기본 포함 · 실제 명단은 절대 코드에 넣지 않는다) ---------- */
  var SEED_ROSTER = [
    { id: 'seed-01', dept: '통계학과', studentNo: '202012345', name: '홍길동', sample: true },
    { id: 'seed-02', dept: '통계학과', studentNo: '202012346', name: 'KIM MINHO', sample: true },
    { id: 'seed-03', dept: '디자인학과', studentNo: '202100001', name: '이영희', sample: true },
    { id: 'seed-04', dept: '전자공학전공', studentNo: '201900123', name: '박서준', sample: true },
    { id: 'seed-05', dept: '재료공학부', studentNo: '202011111', name: '최민지', sample: true },
    { id: 'seed-06', dept: '국어국문학', studentNo: '202022222', name: '정하늘', sample: true },
    { id: 'seed-07', dept: '나노메카트로닉스공학과', studentNo: '201912345', name: '이샘플', sample: true },
    { id: 'seed-08', dept: '원예생명과학과(재직자)', studentNo: '202133333', name: '김철수', sample: true }
  ];

  /** 공백·대소문자 무시 비교용 */
  function normText(v) { return String(v == null ? '' : v).replace(/\s/g, '').toLowerCase(); }
  function normNo(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }

  var state = load();

  /* ---------- 저장 / 불러오기 ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function seed() {
    return {
      ver: 2,
      term: '2027년 2월 학위수여식',
      pools: clone(global.UG_SEED.pools),
      apps: [],
      seq: 0,
      counters: {},
      roster: clone(SEED_ROSTER),
      settings: { restockOnReturn: true, rosterCheck: true },
      createdAt: new Date().toISOString()
    };
  }

  /** 졸업자 명단 항목 보정 (id 부여 · 기존 저장분 마이그레이션) */
  function ensureRoster(s) {
    if (!Array.isArray(s.roster)) s.roster = clone(SEED_ROSTER);
    s.roster = s.roster.filter(function (r) { return r && r.studentNo && r.name; }).map(function (r, i) {
      if (!r.id) r.id = 'r_' + Date.now().toString(36) + '_' + i;
      r.dept = String(r.dept || '');
      r.studentNo = normNo(r.studentNo);
      r.name = String(r.name || '').trim();
      return r;
    });
    return s;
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
      s.settings = s.settings || { restockOnReturn: true, rosterCheck: true };
      if (typeof s.settings.restockOnReturn !== 'boolean') s.settings.restockOnReturn = true;
      if (typeof s.settings.rosterCheck !== 'boolean') s.settings.rosterCheck = true;
      s.seq = typeof s.seq === 'number' ? s.seq : s.apps.length;
      ensureCounters(s);
      return ensureRoster(s);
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

  /* ---------- 졸업자 명단 (대조 검증) ---------- */
  function getRoster() { return (state.roster || []).slice(); }

  /** 명단의 학과가 선택한 학과(또는 재고그룹·공유 학과)와 같은지 — 한글·영문 표기 모두 허용 */
  function rosterDeptMatch(entry, pool, major) {
    var d = normText(entry.dept);
    if (!d) return false;
    var names = [major];
    if (pool) {
      names.push(pool.name);
      names = names.concat(pool.majors);
    }
    for (var i = 0; i < names.length; i++) {
      var n = names[i];
      if (!n) continue;
      if (normText(n) === d) return true;
      if (global.I18N) {
        if (normText(global.I18N.enDept(n)) === d) return true;
        if (normText(global.I18N.enPool(n)) === d) return true;
      }
    }
    if (pool && global.I18N && normText(global.I18N.enPool(pool.name)) === d) return true;
    return false;
  }

  /** 학과·학번·이름이 모두 명단과 일치할 때만 통과 (공백·대소문자 무시) */
  function verifyRoster(poolId, major, studentNo, name) {
    if (!state.settings.rosterCheck) return { ok: true, skipped: true };
    var pool = getPool(poolId);
    var no = normNo(studentNo), nm = normText(name);
    var list = state.roster || [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (normNo(r.studentNo) !== no) continue;
      if (normText(r.name) !== nm) continue;
      if (rosterDeptMatch(r, pool, major)) return { ok: true, entry: r };
    }
    return { ok: false, code: 'roster', message: L('student.rosterMismatch') };
  }

  function addRoster(input) {
    var dept = String(input.dept || '').trim();
    var no = normNo(input.studentNo);
    var name = String(input.name || '').trim();
    if (!dept) return { ok: false, message: L('store.rosterDeptRequired') };
    if (no.length < 4) return { ok: false, message: L('store.rosterNoRequired') };
    if (!name) return { ok: false, message: L('store.rosterNameRequired') };
    var exists = (state.roster || []).some(function (r) {
      return normNo(r.studentNo) === no && normText(r.name) === normText(name);
    });
    if (exists) return { ok: false, message: L('store.rosterExists') };
    var entry = {
      id: 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      dept: dept, studentNo: no, name: name, sample: false
    };
    state.roster.push(entry);
    persist();
    return { ok: true, entry: entry };
  }

  function removeRoster(id) {
    var before = (state.roster || []).length;
    state.roster = (state.roster || []).filter(function (r) { return r.id !== id; });
    persist();
    return state.roster.length !== before;
  }

  /** CSV 일괄 반영: [{dept, studentNo, name}] / mode: 'merge' | 'replace' */
  function importRoster(rows, mode) {
    if (!rows || !rows.length) return { ok: false, message: L('store.noRows') };
    if (mode === 'replace') state.roster = [];
    var added = 0, skipped = 0;
    rows.forEach(function (row) {
      var res = addRoster({ dept: row.dept, studentNo: row.studentNo, name: row.name });
      if (res.ok) added++; else skipped++;
    });
    persist();
    return { ok: true, added: added, skipped: skipped };
  }

  function clearRoster() {
    state.roster = [];
    persist();
  }

  /** 화면에 보여 줄 테스트용 예시 (기본 샘플만) */
  function sampleRoster() {
    return (state.roster || []).filter(function (r) { return r.sample; });
  }

  /* ---------- 신청 ---------- */
  function pad4(n) { return String(n).padStart(4, '0'); }

  function createApplication(input) {
    var pool = getPool(input.poolId);
    if (!pool) return { ok: false, message: L('store.pickDept') };
    if (SIZES.indexOf(input.size) === -1) return { ok: false, message: L('store.pickSize') };
    if (remaining(input.poolId, input.size) <= 0) {
      return { ok: false, message: L('store.soldout') };
    }
    // 졸업자 명단 대조 — 불일치면 재고에 손대지 않고 차단
    var chk = verifyRoster(input.poolId, input.major, input.studentNo, input.name);
    if (!chk.ok) {
      return { ok: false, code: 'roster', message: chk.message };
    }
    var dup = findDuplicate(input.poolId, input.studentNo);
    if (dup) {
      return { ok: false, message: L('store.dup', { code: dup.code }) };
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
    if (!app) return { ok: false, message: L('store.notFound') };
    if (app.status === ST.RENTED) return { ok: false, message: L('store.alreadyRented'), app: app };
    if (app.status === ST.RETURNED) return { ok: false, message: L('store.alreadyReturned'), app: app };
    if (app.status === ST.CANCELED) return { ok: false, message: L('store.isCanceled'), app: app };

    app.status = ST.RENTED;
    app.rentedAt = new Date().toISOString();
    persist();
    return { ok: true, app: app };
  }

  function returnApp(code, staffName) {
    var app = findApp(code);
    if (!app) return { ok: false, message: L('store.notFound') };
    if (app.status === ST.RETURNED) return { ok: false, message: L('store.alreadyReturned'), app: app };
    if (app.status !== ST.RENTED) return { ok: false, message: L('store.notRented'), app: app };

    app.status = ST.RETURNED;
    app.returnedAt = new Date().toISOString();
    app.returnedBy = staffName || '현장 스태프';
    app.stockReleased = !!state.settings.restockOnReturn;
    persist();
    return { ok: true, app: app, restocked: app.stockReleased };
  }

  function cancelApp(code) {
    var app = findApp(code);
    if (!app) return { ok: false, message: L('store.notFound') };
    if (app.status === ST.RETURNED) return { ok: false, message: L('store.cantCancelReturned') };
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
    if (!name) return { ok: false, message: L('store.nameRequired') };
    for (var i = 0; i < state.pools.length; i++) {
      if (state.pools[i].name === name) return { ok: false, message: L('store.nameExists') };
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
    if (used.length) return { ok: false, message: L('store.deleteUsed', { n: used.length }) };
    state.pools = state.pools.filter(function (p) { return p.id !== poolId; });
    persist();
    return { ok: true };
  }

  /** CSV 일괄 반영: [{college, name, S, M, L, XL}] / mode: 'merge' | 'replace' */
  function importPools(rows, mode) {
    if (!rows || !rows.length) return { ok: false, message: L('store.noRows') };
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
    getRoster: getRoster,
    verifyRoster: verifyRoster,
    addRoster: addRoster,
    removeRoster: removeRoster,
    importRoster: importRoster,
    clearRoster: clearRoster,
    sampleRoster: sampleRoster,
    setSetting: setSetting,
    resetAll: resetAll,
    stats: stats
  };
})(window);
