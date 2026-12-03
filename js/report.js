// ============================================================================
// 富士見中高附属病院 学習状況（修了証データ）自動送信モジュール
// - Google スプレッドシート ＋ Google Apps Script（GAS）Webアプリ連携対応
// - 生徒がプレイするたびに最新の修了証データを自動送信し、
//   19:30 営業終了時（またはページ離脱時）にも最終スナップショットを送信。
// - Google 側の毎日 19:30 トリガーと連動し、生徒が19:30前に端末を閉じていても
//   19:30 に管理者へ1日分の学習状況レポートが自動配信されます。
// ============================================================================
(function () {
  'use strict';

  // ★ 管理者設定：Google Apps Script をデプロイして発行された「ウェブアプリのURL」を貼り付けてください
  //   例: 'https://script.google.com/macros/s/AKfycbxxxxxxxxxxxx/exec'
  //   ※ 空文字 '' のままでもゲーム自体はエラーなく通常どおり動作します（ローカル保存のみ）。
  const REPORT_CONFIG = {
    endpointUrl: 'https://script.google.com/macros/s/AKfycbzMyO5BnxNAHkFC-QviU9Wmbcaj7UcIFrMxycdF7IEC5Hr1THgXbndax7Vpp8VC0QJc/exec',
    sharedToken: 'fujimi-homeostasis-2026',
    appName: '富士見中高附属病院 ホメオスタシス実習'
  };

  const LAST_SENT_KEY = 'fujimi_hm_report_last_sent_at';
  const PENDING_KEY = 'fujimi_hm_report_pending_v1';
  const MIN_AUTO_INTERVAL_MS = 12 * 1000; // 連続送信の簡易スロットル（手動・登録・19:30終了は即時）

  let lastAutoSentPerf = 0;
  let hasUnsentChanges = false;
  let lastTriggerTitle = '';
  let lastTriggerDetail = '';

  function getEndpointUrl() {
    return String(REPORT_CONFIG.endpointUrl || '').trim();
  }

  function isConfigured() {
    const u = getEndpointUrl();
    return /^https?:\/\/.+/.test(u);
  }

  function getJstNowInfo() {
    let epochMs = Date.now();
    if (window.FujimiHours && window.FujimiHours.getStatus) {
      const st = window.FujimiHours.getStatus();
      if (st && typeof st.epochMs === 'number' && isFinite(st.epochMs)) {
        epochMs = st.epochMs;
      }
    }
    const jst = new Date(epochMs + 9 * 60 * 60 * 1000);
    const pad = function (n) { return n < 10 ? '0' + n : String(n); };
    const yyyy = jst.getUTCFullYear();
    const mm = pad(jst.getUTCMonth() + 1);
    const dd = pad(jst.getUTCDate());
    const hh = pad(jst.getUTCHours());
    const mi = pad(jst.getUTCMinutes());
    const ss = pad(jst.getUTCSeconds());
    return {
      dateJst: yyyy + '-' + mm + '-' + dd,
      timeJst: hh + ':' + mi + ':' + ss,
      timestampJst: yyyy + '-' + mm + '-' + dd + ' ' + hh + ':' + mi + ':' + ss
    };
  }

  function buildCertificatePayload(trigger, extra) {
    const app = window.FujimiApp;
    if (!app || !app.state) return null;
    const state = app.state;
    const summary = app.getSummaryStats ? app.getSummaryStats() : {
      clearedDepts: 0, accuracy: 0, totalAnswered: 0, totalCorrect: 0,
      collectedCards: 0, totalCards: 0, collectedGears: 0, totalGears: 0,
      clinicCleared: 0, clinicTotal: 6, totalSessions: 0, studyDaysCount: 0, counts: {}
    };
    const title = app.getInternTitle ? app.getInternTitle() : '';
    const nowJst = getJstNowInfo();
    const ex = extra || {};

    const depts = {};
    const deptsArr = Array.isArray(window.DEPARTMENTS) ? window.DEPARTMENTS : [];
    for (let i = 1; i <= 7; i++) {
      const best = state.deptBest && state.deptBest[i];
      const st = state.deptStats && state.deptStats[i];
      const acc = (st && st.answered > 0) ? Math.round((st.correct / st.answered) * 100) : 0;
      const poolLen = (window.QUESTIONS || []).filter(function (q) { return q.dept === i; }).length;
      const solvedLen = (window.QUESTIONS || []).filter(function (q) {
        return q.dept === i && state.solvedQIds && state.solvedQIds[q.id];
      }).length;
      depts['dept' + i] = best ? (best.score + '/' + best.total + '(' + best.rank + ')') : '未';
      depts['dept' + i + 'Acc'] = (st && st.answered > 0) ? (acc + '%') : '-';
      depts['dept' + i + 'Solved'] = solvedLen + '/' + poolLen;
    }

    const totalPool = (window.QUESTIONS || []).length;
    const totalSolvedQ = (window.QUESTIONS || []).filter(function (q) {
      return state.solvedQIds && state.solvedQIds[q.id];
    }).length;

    const latestLog = (Array.isArray(state.history) && state.history[0]) ? state.history[0] : null;
    const examText = state.examBest
      ? (state.examBest.score + '/' + state.examBest.total + '(' + state.examBest.rank + ')')
      : '未受験';

    return {
      token: REPORT_CONFIG.sharedToken,
      appName: REPORT_CONFIG.appName,
      trigger: trigger || 'activity',
      dateJst: nowJst.dateJst,
      timeJst: nowJst.timeJst,
      timestampJst: nowJst.timestampJst,

      // 生徒プロフィール
      studentId: state.studentId || '',
      grade: state.internGrade || '',
      classNum: state.internClassNum || '',
      attendNo: state.internAttendNo || '',
      classLabel: state.internClass || '',
      characterName: state.internName || '',

      // 修了証サマリー
      internTitle: title,
      studyDaysCount: summary.studyDaysCount || 0,
      totalSessions: summary.totalSessions || 0,
      totalAnswered: summary.totalAnswered || 0,
      totalCorrect: summary.totalCorrect || 0,
      accuracy: summary.accuracy || 0,
      clearedDepts: summary.clearedDepts || 0,
      totalDepts: deptsArr.length || 7,
      solvedQuestionsCount: totalSolvedQ,
      totalQuestionsPool: totalPool,

      // 7科到達状況
      dept1: depts.dept1, dept2: depts.dept2, dept3: depts.dept3,
      dept4: depts.dept4, dept5: depts.dept5, dept6: depts.dept6, dept7: depts.dept7,
      dept1Solved: depts.dept1Solved, dept2Solved: depts.dept2Solved, dept3Solved: depts.dept3Solved,
      dept4Solved: depts.dept4Solved, dept5Solved: depts.dept5Solved, dept6Solved: depts.dept6Solved, dept7Solved: depts.dept7Solved,

      // 試験・臨床・ミニゲーム・道場
      examResult: examText,
      clinicCleared: (summary.clinicCleared || 0) + '/' + (summary.clinicTotal || 6),
      patrolBestScore: state.patrolBestScore || 0,
      raceBestScore: state.raceBestScore || 0,
      raceBestLaps: state.raceBestLaps || 0,
      kidneyBestScore: state.kidneyBestScore || 0,
      coagBestScore: state.coagBestScore || 0,
      coagBestClots: state.coagBestClots || 0,
      dojoSessions: (summary.counts && summary.counts.dojo) ? summary.counts.dojo : 0,
      dojoKawaraBest: state.dojoKawaraBest || 0,
      collectedCards: (summary.collectedCards || 0) + '/' + (summary.totalCards || 0),
      collectedGears: (summary.collectedGears || 0) + '/' + (summary.totalGears || 0),
      coins: state.coins || 0,

      // 直近アクティビティ
      lastActivityTitle: ex.lastTitle || (latestLog ? latestLog.title : '') || lastTriggerTitle,
      lastActivityDetail: ex.lastDetail || (latestLog ? latestLog.detail : '') || lastTriggerDetail
    };
  }

  function savePendingSnapshot(payload) {
    try {
      if (window.localStorage && payload) {
        window.localStorage.setItem(PENDING_KEY, JSON.stringify(payload));
      }
    } catch (e) {}
  }

  function markSentSuccess(timestampJst) {
    hasUnsentChanges = false;
    try {
      if (window.localStorage) {
        window.localStorage.setItem(LAST_SENT_KEY, timestampJst || getJstNowInfo().timestampJst);
        window.localStorage.removeItem(PENDING_KEY);
      }
    } catch (e) {}
  }

  function getLastSentAt() {
    try {
      return (window.localStorage && window.localStorage.getItem(LAST_SENT_KEY)) || '';
    } catch (e) {
      return '';
    }
  }

  function sendNow(trigger, opts) {
    const o = opts || {};
    if (o.lastTitle) lastTriggerTitle = o.lastTitle;
    if (o.lastDetail) lastTriggerDetail = o.lastDetail;

    const app = window.FujimiApp;
    if (!app || !app.state) return Promise.resolve({ sent: false, reason: 'no_app' });
    // プロフィール未登録の初期アクセスでは無駄な空レコードを送らない
    if (!String(app.state.internName || '').trim() && !o.allowAnonymous) {
      return Promise.resolve({ sent: false, reason: 'no_profile' });
    }

    const payload = buildCertificatePayload(trigger, o);
    if (!payload) return Promise.resolve({ sent: false, reason: 'no_payload' });

    hasUnsentChanges = true;
    savePendingSnapshot(payload);

    if (!isConfigured()) {
      return Promise.resolve({ sent: false, reason: 'not_configured', payload: payload });
    }

    const force = !!o.force || trigger === 'manual' || trigger === 'closing_1930' || trigger === 'register' || trigger === 'profile_update';
    const nowPerf = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (!force && (nowPerf - lastAutoSentPerf) < MIN_AUTO_INTERVAL_MS) {
      return Promise.resolve({ sent: false, reason: 'throttled', payload: payload });
    }
    lastAutoSentPerf = nowPerf;

    const url = getEndpointUrl();
    const bodyText = JSON.stringify(payload);

    // ページ離脱時は sendBeacon を優先（ブラウザを閉じても送信完遂しやすい）
    if (o.useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([bodyText], { type: 'text/plain;charset=utf-8' });
        const queued = navigator.sendBeacon(url, blob);
        if (queued) {
          markSentSuccess(payload.timestampJst);
          return Promise.resolve({ sent: true, via: 'beacon', payload: payload });
        }
      } catch (e) {}
    }

    if (typeof fetch !== 'function') {
      return Promise.resolve({ sent: false, reason: 'no_fetch', payload: payload });
    }

    // GAS Web App へ CORS プリフライト無しで確実に POST する黄金設定（text/plain + no-cors）
    return fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: bodyText,
      keepalive: true
    }).then(function () {
      markSentSuccess(payload.timestampJst);
      return { sent: true, via: 'fetch', payload: payload };
    }).catch(function (err) {
      return { sent: false, reason: 'network_error', error: String(err || ''), payload: payload };
    });
  }

  function flushIfDirty(reason) {
    if (!hasUnsentChanges || !isConfigured()) return;
    sendNow(reason || 'pagehide', { force: true, useBeacon: true });
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pagehide', function () { flushIfDirty('pagehide'); });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) flushIfDirty('hidden');
    });
  }

  window.FujimiReport = {
    isConfigured: isConfigured,
    getEndpointUrl: getEndpointUrl,
    getLastSentAt: getLastSentAt,
    buildCertificatePayload: buildCertificatePayload,
    sendNow: sendNow,
    // テスト用ヘルパー
    _setConfigForTest: function (url, token) {
      REPORT_CONFIG.endpointUrl = url || '';
      if (typeof token === 'string') REPORT_CONFIG.sharedToken = token;
    }
  };
})();
