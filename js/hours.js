// ============================================================================
// 富士見中高附属病院 利用時間制限モジュール（毎日 6:00〜19:30 日本標準時 JST）
// - 端末時計の変更による回避を防ぐため、優先順位：
//   1. 同一オリジンサーバーの HTTP レスポンス Date ヘッダー（HEAD → GET）
//   2. 外部時刻API（NICT日本標準時 → WorldTimeAPI → TimeAPI）
//   3. 同期後は performance.now() 単調増加クロックで進行＋定期＆復帰時再同期
// - プレイ中に 19:30 を過ぎた場合は途中強制終了せず、そのプレイ終了後に自動で終了画面へ遷移
// ============================================================================
(function () {
  'use strict';

  const HOURS_RESTRICTION_ENABLED = false; // ★ 一時テスト解除中（確認後に true へ戻すと 6:00〜19:30 制限が再開します）
  const OPEN_MINUTES = 6 * 60;         // 06:00 JST（含む）
  const CLOSE_MINUTES = 19 * 60 + 30;  // 19:30 JST（19:30:00以降は時間外）
  const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
  const TRUSTED_LS_KEY = 'fujimi_hm_last_trusted_ms';
  const RESYNC_INTERVAL_MS = 120 * 1000; // 2分ごとにサーバー時刻再同期
  const MIN_VALID_EPOCH_MS = 1700000000000; // 2023-11-14以降

  const CLOSED_MESSAGE = '富士見中高附属病院の営業時間は6:00〜19:30となっています。どんどん力をつけていくために自分でも勉強をして、明日以降の研修や実習でその力を発揮してくださいね';

  let initialized = false;
  let baseTrustedEpochMs = null;
  let basePerfNow = 0;
  let timeSource = 'unknown';      // 'server' | 'api' | 'fallback' | 'tamper'
  let timeSourceLabel = '時刻確認中…';
  let closedActive = false;
  let pendingCloseAfterPlay = false;
  let lastSavedPlayTitle = '';
  let watchdogTimer = null;
  let resyncTimer = null;
  let syncInFlight = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function perfNow() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  function readLastTrustedMs() {
    try {
      const v = Number(localStorage.getItem(TRUSTED_LS_KEY) || 0);
      return isFinite(v) && v >= MIN_VALID_EPOCH_MS ? v : 0;
    } catch (e) {
      return 0;
    }
  }

  function saveLastTrustedMs(ms) {
    if (!isFinite(ms) || ms < MIN_VALID_EPOCH_MS) return;
    try {
      const prev = readLastTrustedMs();
      if (ms > prev) localStorage.setItem(TRUSTED_LS_KEY, String(Math.floor(ms)));
    } catch (e) {}
  }

  // UTCエポックmsから「必ず日本標準時（UTC+9）」の時分秒を算出（端末タイムゾーン設定に依存しない）
  function getJstParts(epochMs) {
    const jst = new Date(epochMs + JST_OFFSET_MS);
    const h = jst.getUTCHours();
    const m = jst.getUTCMinutes();
    const s = jst.getUTCSeconds();
    return {
      year: jst.getUTCFullYear(),
      month: jst.getUTCMonth() + 1,
      day: jst.getUTCDate(),
      hour: h,
      minute: m,
      second: s,
      totalMinutes: h * 60 + m,
      hhmm: (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m,
      hhmmss: (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s
    };
  }

  function isEpochOpenJst(epochMs) {
    if (!isFinite(epochMs) || epochMs < MIN_VALID_EPOCH_MS) return false;
    const p = getJstParts(epochMs);
    return p.totalMinutes >= OPEN_MINUTES && p.totalMinutes < CLOSE_MINUTES;
  }

  function getCurrentEpochMs() {
    if (baseTrustedEpochMs !== null) {
      const elapsed = Math.max(0, perfNow() - basePerfNow);
      return baseTrustedEpochMs + elapsed;
    }
    return Date.now();
  }

  function isClosedPreviewMode() {
    return typeof location !== 'undefined' && /[?&]preview=closed(?:&|$)/.test(location.search || '');
  }

  function isOpenNow() {
    if (isClosedPreviewMode()) return false;
    if (!HOURS_RESTRICTION_ENABLED) return true;
    if (timeSource === 'tamper') return false;
    return isEpochOpenJst(getCurrentEpochMs());
  }

  function isPastClosing() {
    return !isOpenNow();
  }

  function fetchWithTimeout(url, opts, timeoutMs) {
    if (typeof fetch !== 'function') return Promise.reject(new Error('no fetch'));
    const hasAbort = typeof AbortController === 'function';
    const ctrl = hasAbort ? new AbortController() : null;
    const merged = Object.assign({}, opts || {});
    if (ctrl) merged.signal = ctrl.signal;

    let timer = null;
    return new Promise(function (resolve, reject) {
      timer = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        reject(new Error('timeout'));
      }, timeoutMs || 3500);

      fetch(url, merged).then(function (res) {
        clearTimeout(timer);
        resolve(res);
      }, function (err) {
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  // 1. 同一オリジンサーバーの HTTP レスポンス Date ヘッダーから取得（最優先）
  function fetchServerDateHeader() {
    if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) {
      return Promise.reject(new Error('not http'));
    }
    const nonce = String(Date.now()) + '_' + Math.floor(Math.random() * 100000);
    const targetUrl = './manifest.webmanifest?_timecheck=' + nonce;

    const parseDateRes = function (res) {
      if (!res || !res.headers || typeof res.headers.get !== 'function') return null;
      const hdr = res.headers.get('date') || res.headers.get('Date');
      if (!hdr) return null;
      const ms = Date.parse(hdr);
      return (isFinite(ms) && ms >= MIN_VALID_EPOCH_MS) ? ms : null;
    };

    return fetchWithTimeout(targetUrl, { method: 'HEAD', cache: 'no-store' }, 3200)
      .then(function (res) {
        const ms = parseDateRes(res);
        if (ms) return { epochMs: ms, source: 'server', sourceLabel: 'サーバー時刻（HTTP Date）' };
        throw new Error('no date header on HEAD');
      })
      .catch(function () {
        return fetchWithTimeout(targetUrl + '_g', { method: 'GET', cache: 'no-store' }, 3200)
          .then(function (res) {
            const ms = parseDateRes(res);
            if (ms) return { epochMs: ms, source: 'server', sourceLabel: 'サーバー時刻（HTTP Date）' };
            throw new Error('no date header on GET');
          });
      });
  }

  // 2. サーバー Date ヘッダーが取得できない場合の外部時刻APIフォールバック
  function fetchExternalTimeApi() {
    const apis = [
      {
        label: '外部時刻API（NICT日本標準時）',
        url: 'https://ntp-a1.nict.go.jp/cgi-bin/json',
        parse: function (d) {
          if (d && typeof d.st === 'number') return Math.round(d.st * 1000);
          return null;
        }
      },
      {
        label: '外部時刻API（WorldTimeAPI）',
        url: 'https://worldtimeapi.org/api/timezone/Asia/Tokyo',
        parse: function (d) {
          if (d && typeof d.unixtime === 'number') return d.unixtime * 1000;
          if (d && typeof d.datetime === 'string') return Date.parse(d.datetime);
          return null;
        }
      },
      {
        label: '外部時刻API（TimeAPI）',
        url: 'https://timeapi.io/api/time/current/zone?timeZone=Asia/Tokyo',
        parse: function (d) {
          if (d && typeof d.dateTime === 'string') {
            const iso = /[zZ]|[+-]\d\d:\d\d$/.test(d.dateTime) ? d.dateTime : (d.dateTime + '+09:00');
            return Date.parse(iso);
          }
          return null;
        }
      }
    ];

    let idx = 0;
    function tryNext() {
      if (idx >= apis.length) return Promise.reject(new Error('all external time APIs failed'));
      const api = apis[idx++];
      return fetchWithTimeout(api.url, { method: 'GET', cache: 'no-store' }, 3200)
        .then(function (res) {
          if (!res || !res.ok) throw new Error('http ' + (res && res.status));
          return res.json();
        })
        .then(function (data) {
          const ms = api.parse(data);
          if (isFinite(ms) && ms >= MIN_VALID_EPOCH_MS) {
            return { epochMs: ms, source: 'api', sourceLabel: api.label };
          }
          throw new Error('invalid payload');
        })
        .catch(tryNext);
    }
    return tryNext();
  }

  function applyTrustedTime(epochMs, source, label) {
    baseTrustedEpochMs = epochMs;
    basePerfNow = perfNow();
    timeSource = source;
    timeSourceLabel = label;
    if (source === 'server' || source === 'api') {
      saveLastTrustedMs(epochMs);
    }
  }

  function syncTime() {
    if (syncInFlight) return syncInFlight;
    syncInFlight = fetchServerDateHeader()
      .catch(function () { return fetchExternalTimeApi(); })
      .then(function (res) {
        applyTrustedTime(res.epochMs, res.source, res.sourceLabel);
        syncInFlight = null;
        evaluateState();
        return { open: isOpenNow(), epochMs: res.epochMs, source: res.source };
      })
      .catch(function () {
        syncInFlight = null;
        // サーバー・外部APIのどちらも取得できない場合（オフライン等）
        // すでに一度取得済みなら単調クロックを継続。初回取得失敗時は過去取得時刻より巻き戻っていないか検証！
        if (baseTrustedEpochMs === null) {
          const nowLocal = Date.now();
          const lastSaved = readLastTrustedMs();
          if (lastSaved > 0 && nowLocal < lastSaved - 60000) {
            // 端末時計が過去の信頼時刻より大きく巻き戻されている
            timeSource = 'tamper';
            timeSourceLabel = '時刻の整合性を確認できませんでした（オンライン接続が必要です）';
            baseTrustedEpochMs = lastSaved;
            basePerfNow = perfNow();
          } else {
            applyTrustedTime(nowLocal, 'fallback', 'オフライン時・端末時刻（要オンライン確認）');
          }
        }
        evaluateState();
        return { open: isOpenNow(), epochMs: getCurrentEpochMs(), source: timeSource };
      });
    return syncInFlight;
  }

  // いまゲーム（診療科バトル・ミニゲーム・臨床実習・道場）をプレイ中かどうかを判定
  function isCurrentlyPlaying() {
    if (window.FujimiBattle && window.FujimiBattle.isPlaying && window.FujimiBattle.isPlaying()) return true;
    if (window.FujimiPatrol && window.FujimiPatrol.isActive && window.FujimiPatrol.isActive()) return true;
    if (window.FujimiRace && window.FujimiRace.isActive && window.FujimiRace.isActive()) return true;
    if (window.FujimiKidneyPro && window.FujimiKidneyPro.isActive && window.FujimiKidneyPro.isActive()) return true;
    if (window.FujimiCoagPuzzle && window.FujimiCoagPuzzle.isActive && window.FujimiCoagPuzzle.isActive()) return true;
    if (window.FujimiClinic && window.FujimiClinic.isActive && window.FujimiClinic.isActive()) return true;
    if (window.FujimiDojo && window.FujimiDojo.isActive && window.FujimiDojo.isActive()) return true;
    return false;
  }

  function removeClosingNotice() {
    const el = document.getElementById('hoursClosingNotice');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function showClosingNotice() {
    if (closedActive) return;
    let el = document.getElementById('hoursClosingNotice');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hoursClosingNotice';
      el.className = 'hours-closing-notice';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    const p = getJstParts(getCurrentEpochMs());
    el.innerHTML = '🌙 <strong>営業終了時刻（19:30）を過ぎました</strong>（現在 ' + p.hhmm + ' JST）— 今のプレイが終了すると自動的に本日の終了画面へ切り替わります（記録は保存されます）';
  }

  function stopAllGameActivity() {
    try { if (window.FujimiApp && window.FujimiApp.stopOtherModes) window.FujimiApp.stopOtherModes('none'); } catch (e) {}
    try { if (window.FujimiAudio && window.FujimiAudio.stopBgm) window.FujimiAudio.stopBgm(); } catch (e) {}
    try { if (window.closeOpeningMovie) window.closeOpeningMovie(false); } catch (e) {}
    try { if (window.closeHandbook) window.closeHandbook(); } catch (e) {}
    try { if (window.closeCustomModal) window.closeCustomModal(); } catch (e) {}
    removeClosingNotice();
  }

  function renderClosedScreen(opts) {
    const o = opts || {};
    if (o.lastPlayTitle) lastSavedPlayTitle = o.lastPlayTitle;
    const wasAlreadyClosed = closedActive;
    closedActive = true;
    pendingCloseAfterPlay = false;

    stopAllGameActivity();

    if (document.body) {
      document.body.classList.remove('hours-checking');
      document.body.classList.add('is-hours-closed');
    }

    const isPreview = isClosedPreviewMode();
    if (!isPreview && !wasAlreadyClosed && window.FujimiReport && window.FujimiReport.sendNow) {
      window.FujimiReport.sendNow('closing_1930', { force: true, lastTitle: lastSavedPlayTitle || '営業終了（19:30）' });
    }
    const p = getJstParts(getCurrentEpochMs());
    const displayClock = isPreview ? '20:00' : p.hhmm;
    let screen = document.getElementById('hoursClosedScreen');
    if (!screen) {
      screen = document.createElement('div');
      screen.id = 'hoursClosedScreen';
      screen.className = 'hours-closed-screen';
      screen.setAttribute('role', 'dialog');
      screen.setAttribute('aria-modal', 'true');
      screen.setAttribute('aria-label', '富士見中高附属病院 営業時間のご案内');
      document.body.appendChild(screen);
    }

    const reportSyncedNote = (!isPreview && window.FujimiReport && window.FujimiReport.isConfigured && window.FujimiReport.isConfigured())
      ? '（本日の学習状況データも先生へ自動送信されました）'
      : '';
    const savedBannerHtml = lastSavedPlayTitle
      ? '<div class="hours-saved-banner">✨ さきほどの「<strong>' + esc(lastSavedPlayTitle) + '</strong>」のプレイ記録はしっかり保存されました！おつかれさまでした。' + reportSyncedNote + '</div>'
      : '';
    const tamperNoteHtml = (!isPreview && timeSource === 'tamper')
      ? '<div class="hours-tamper-note">⚠️ 端末の時刻とサーバー時刻の整合性を確認できませんでした。インターネットに接続した状態で「営業時間を再確認する」を押してください。</div>'
      : '';
    const previewBannerHtml = isPreview
      ? '<div class="hours-saved-banner">👀 <strong>営業時間外プレビュー表示中</strong>（20:00 JST 想定）— 確認が終わったら下のボタンで通常画面に戻れます。</div>'
      : '';

    screen.innerHTML = ''
      + '<div class="hours-closed-card pop-in">'
      + '<div class="hours-night-header">'
      + '<span class="hours-night-pill">🌙 富士見中高附属病院 看護実習 — 営業時間外のご案内</span>'
      + '<h1 class="hours-closed-title">ただいま本日の診療時間外です</h1>'
      + '<div class="hours-clock-row">'
      + '<span class="hours-clock-badge">🕒 現在の日本標準時：<strong id="hoursClosedClock">' + displayClock + '</strong>（JST）</span>'
      + '<span class="hours-hours-badge">🏥 利用可能時間：毎日 <strong>6:00〜19:30</strong></span>'
      + '</div>'
      + '</div>'

      + previewBannerHtml
      + savedBannerHtml
      + tamperNoteHtml

      + '<div class="hours-message-stage">'
      + '<img class="hours-side-illust is-sensei" src="assets/images/fujijika_sleepy.jpg" alt="白衣で眠そうなふじじか先生" loading="eager"/>'
      + '<div class="hours-message-box">'
      + '<div class="hours-message-speaker">🩺 ふじじか先生より</div>'
      + '<p class="hours-message-text">' + esc(CLOSED_MESSAGE) + '</p>'
      + '</div>'
      + '<img class="hours-side-illust is-intern" src="assets/images/intern_night_study.jpg" alt="夜に自室で勉強する実習生キャラクター" loading="eager"/>'
      + '</div>'

      + '<div class="hours-closed-footer">'
      + (isPreview
        ? '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">'
          + '<button type="button" class="btn btn-coral" onclick="FujimiHours.exitPreview()">🔙 通常画面へ戻る（プレビュー終了）</button>'
          + '<button type="button" class="btn btn-sky" onclick="FujimiHours.recheckNow()">🔄 営業時間を再確認する</button>'
          + '</div>'
        : '<button type="button" class="btn btn-sky" onclick="FujimiHours.recheckNow()">🔄 営業時間を再確認する</button>')
      + '<div class="hours-source-note">時刻確認元：' + esc(isPreview ? '時間外プレビュー（実稼働時はサーバーHTTP Date／外部時刻API）' : timeSourceLabel) + '</div>'
      + '</div>'
      + '</div>';
  }

  function hideClosedScreen() {
    closedActive = false;
    pendingCloseAfterPlay = false;
    lastSavedPlayTitle = '';
    if (document.body) {
      document.body.classList.remove('is-hours-closed');
      document.body.classList.remove('hours-checking');
    }
    const screen = document.getElementById('hoursClosedScreen');
    if (screen && screen.parentNode) screen.parentNode.removeChild(screen);
    removeClosingNotice();
  }

  function evaluateState() {
    if (isOpenNow()) {
      pendingCloseAfterPlay = false;
      removeClosingNotice();
      if (closedActive) {
        hideClosedScreen();
        if (window.FujimiApp && window.FujimiApp.renderLobby) {
          window.FujimiApp.renderLobby();
        }
      }
      return true;
    }

    // 時間外（19:30〜翌5:59 JST）
    if (closedActive) {
      const clk = document.getElementById('hoursClosedClock');
      if (clk && !isClosedPreviewMode()) clk.textContent = getJstParts(getCurrentEpochMs()).hhmm;
      return false;
    }

    if (isCurrentlyPlaying()) {
      // プレイ中に19:30を過ぎた：強制中断せず、終了後に切り替える予約フラグを立てる
      pendingCloseAfterPlay = true;
      showClosingNotice();
      return false;
    }

    // プレイ中でない（ロビー・起動直後・モーダル閲覧中）→ 即座に営業終了画面へ！
    renderClosedScreen({ fromPlayEnd: false });
    return false;
  }

  function startWatchdogs() {
    if (watchdogTimer) clearInterval(watchdogTimer);
    if (resyncTimer) clearInterval(resyncTimer);

    watchdogTimer = setInterval(function () {
      evaluateState();
    }, 1000);

    resyncTimer = setInterval(function () {
      syncTime();
    }, RESYNC_INTERVAL_MS);

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) syncTime();
      });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('focus', function () { syncTime(); });
      window.addEventListener('pageshow', function () { syncTime(); });
    }
  }

  // アプリ起動時の初回チェック（ゲーム画面表示前に完了させる）
  function init() {
    if (initialized) {
      return Promise.resolve({ open: isOpenNow(), epochMs: getCurrentEpochMs(), source: timeSource });
    }
    initialized = true;

    if (document.body) document.body.classList.add('hours-checking');

    return syncTime().then(function (res) {
      if (document.body) document.body.classList.remove('hours-checking');
      startWatchdogs();
      if (!res.open) {
        renderClosedScreen({ fromPlayEnd: false });
      }
      return res;
    });
  }

  // プレイ終了時（logActivity直後）に呼ばれ、時間外なら自動で終了画面へ遷移！
  function notifyPlayEnded(playTitle) {
    if (!isOpenNow() || pendingCloseAfterPlay) {
      // サーバー時刻が19:30を過ぎていれば即座に終了画面へ切替（記録は保存済み！）
      if (!isOpenNow()) {
        setTimeout(function () {
          renderClosedScreen({ fromPlayEnd: true, lastPlayTitle: playTitle || '' });
        }, 0);
        return true;
      }
    }
    return false;
  }

  // 新規プレイ開始・ロビー遷移時のガード
  function checkAndBlockIfClosed() {
    if (!isOpenNow()) {
      renderClosedScreen({ fromPlayEnd: false });
      return true;
    }
    return false;
  }

  function recheckNow() {
    const btn = document.querySelector('#hoursClosedScreen .btn-sky');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '🔄 サーバー時刻を確認中…';
    }
    syncTime().then(function (res) {
      if (res.open) {
        hideClosedScreen();
        if (window.FujimiApp && window.FujimiApp.startIfDeferred) {
          window.FujimiApp.startIfDeferred();
        } else if (window.FujimiApp && window.FujimiApp.renderLobby) {
          window.FujimiApp.renderLobby();
        }
      } else {
        renderClosedScreen({ fromPlayEnd: false });
      }
    });
  }

  function exitPreview() {
    if (typeof location === 'undefined') return;
    const cleanUrl = location.pathname + (location.hash || '');
    location.replace(cleanUrl);
  }

  window.FujimiHours = {
    init: init,
    syncTime: syncTime,
    isRestrictionEnabled: function () { return HOURS_RESTRICTION_ENABLED; },
    isOpenNow: isOpenNow,
    isPastClosing: isPastClosing,
    isClosedActive: function () { return closedActive; },
    isPendingClose: function () { return pendingCloseAfterPlay; },
    isCurrentlyPlaying: isCurrentlyPlaying,
    notifyPlayEnded: notifyPlayEnded,
    checkAndBlockIfClosed: checkAndBlockIfClosed,
    recheckNow: recheckNow,
    exitPreview: exitPreview,
    getStatus: function () {
      const ms = getCurrentEpochMs();
      return {
        open: isOpenNow(),
        jst: getJstParts(ms),
        epochMs: ms,
        source: timeSource,
        sourceLabel: timeSourceLabel,
        closedActive: closedActive,
        pendingCloseAfterPlay: pendingCloseAfterPlay
      };
    },
    _isEpochOpenJst: isEpochOpenJst,
    _getJstParts: getJstParts
  };
})();
