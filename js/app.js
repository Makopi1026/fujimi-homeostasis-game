// ============================================================================
// Main Application Shell: 富士見中高附属病院 看護実習 〜ホメオスタシスの不思議なしくみ〜
// - 専用 STORAGE_KEY / BACKUP_KEY / 引き継ぎコード FUJIMI_HM1-（免疫ゲームと完全分離！）
// - 全7科ボスバトル・4大ミニゲーム・ランダム道場・本番臨床実習・実習記録・修了証・OP動画
// ============================================================================
(function () {
  'use strict';

  const STORAGE_KEY = 'fujimi_homeostasis_fujijika_v1';
  const BACKUP_KEY = 'fujimi_homeostasis_fujijika_v1_backup';
  const CODE_PREFIX = 'FUJIMI_HM1-';
  let currentView = 'lobby';

  const state = {
    schemaVersion: 1,
    lastSavedAt: null,
    deptBest: {},
    deptStats: {},
    wrongIds: [],
    solvedQIds: {},
    totalAnswered: 0,
    totalCorrect: 0,
    examBest: null,
    studentId: '',
    internGrade: '',
    internClassNum: '',
    internAttendNo: '',
    internName: '',
    internClass: '',
    coins: 200,
    cards: {},
    partnerId: null,
    gears: { eq_coat_intern: 1, eq_neck_steth: 1, eq_hand_clip: 1 },
    equipped: { head: null, coat: 'eq_coat_intern', neck: 'eq_neck_steth', hand: 'eq_hand_clip', aura: null },
    avatarStyle: { ear: 'pink', face: 'smile' },
    patrolBestScore: 0,
    raceBestScore: 0,
    raceBestLaps: 0,
    kidneyBestScore: 0,
    coagBestScore: 0,
    coagBestClots: 0,
    dojoKawaraBest: 0,
    clinicBest: {},
    history: [],
    studyDays: [],
    playCounts: {}
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeState() {
    if (!Array.isArray(state.wrongIds)) state.wrongIds = [];
    if (!state.solvedQIds || typeof state.solvedQIds !== 'object') state.solvedQIds = {};
    if (!state.deptBest || typeof state.deptBest !== 'object') state.deptBest = {};
    if (!state.deptStats || typeof state.deptStats !== 'object') state.deptStats = {};
    if (!state.cards || typeof state.cards !== 'object') state.cards = {};
    if (!state.gears || typeof state.gears !== 'object') state.gears = window.FujimiAvatar.getDefaultGearsOwned();
    state.gears.eq_coat_intern = state.gears.eq_coat_intern || 1;
    state.gears.eq_neck_steth = state.gears.eq_neck_steth || 1;
    state.gears.eq_hand_clip = state.gears.eq_hand_clip || 1;
    if (!state.equipped || typeof state.equipped !== 'object') state.equipped = window.FujimiAvatar.getDefaultEquipped();
    if (!state.avatarStyle || typeof state.avatarStyle !== 'object') state.avatarStyle = { ear: 'pink', face: 'smile' };
    if (!Array.isArray(state.history)) state.history = [];
    if (!Array.isArray(state.studyDays)) state.studyDays = [];
    if (!state.playCounts || typeof state.playCounts !== 'object') state.playCounts = {};
    if (!state.clinicBest || typeof state.clinicBest !== 'object') state.clinicBest = {};
    if (typeof state.studentId !== 'string' || !state.studentId.trim()) {
      state.studentId = 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    }
    if (typeof state.internGrade !== 'string') state.internGrade = '';
    if (typeof state.internClassNum !== 'string') state.internClassNum = '';
    if (typeof state.internAttendNo !== 'string') state.internAttendNo = '';
    if (typeof state.internName !== 'string') state.internName = '';
    if (typeof state.internClass !== 'string') state.internClass = '';
    if (state.internGrade && state.internClassNum && !state.internClass) {
      state.internClass = formatClassLabel(state.internGrade, state.internClassNum, state.internAttendNo);
    }
    if (typeof state.dojoKawaraBest !== 'number' || isNaN(state.dojoKawaraBest) || state.dojoKawaraBest < 0) state.dojoKawaraBest = 0;
    if (typeof state.coins !== 'number' || isNaN(state.coins) || state.coins < 0) state.coins = 200;
    state.schemaVersion = 1;

    const validQIds = {};
    (window.QUESTIONS || []).forEach(function (q) { validQIds[q.id] = true; });
    (window.EXCEL_CARDS || []).forEach(function (c) { validQIds[c.id] = true; });
    state.wrongIds = state.wrongIds.filter(function (id, idx, arr) {
      return !!validQIds[id] && arr.indexOf(id) === idx;
    });
    Object.keys(state.solvedQIds).forEach(function (id) {
      if (!validQIds[id]) delete state.solvedQIds[id];
    });

    const validCardIds = {};
    (window.GACHA_CARDS || []).forEach(function (c) { validCardIds[c.id] = true; });
    if (state.partnerId && (!validCardIds[state.partnerId] || !state.cards[state.partnerId])) {
      state.partnerId = null;
    }
    const validGearIds = {};
    (window.DOCTOR_GEARS || []).forEach(function (g) { validGearIds[g.id] = true; });
    Object.keys(state.equipped).forEach(function (slot) {
      const gid = state.equipped[slot];
      if (gid && (!validGearIds[gid] || !state.gears[gid])) {
        state.equipped[slot] = null;
      }
    });
    Object.keys(state.gears).forEach(function (gid) {
      if (state.gears[gid] > 10) state.gears[gid] = 10;
    });
    Object.keys(state.cards).forEach(function (cid) {
      if (state.cards[cid] > 10) state.cards[cid] = 10;
    });
  }

  function loadState() {
    let loaded = false;
    try {
      if (window.localStorage) {
        const candidates = [window.localStorage.getItem(STORAGE_KEY), window.localStorage.getItem(BACKUP_KEY)];
        for (let i = 0; i < candidates.length; i++) {
          if (!candidates[i]) continue;
          try {
            const parsed = JSON.parse(candidates[i]);
            if (parsed && typeof parsed === 'object') {
              Object.assign(state, parsed);
              loaded = true;
              break;
            }
          } catch (parseErr) {}
        }
      }
    } catch (e) {}
    sanitizeState();
    if (loaded) saveState();
    updateTopCoinDisplay();
  }

  function saveState() {
    updateTopCoinDisplay();
    state.lastSavedAt = new Date().toISOString();
    try {
      if (window.localStorage) {
        const serialized = JSON.stringify(state);
        window.localStorage.setItem(STORAGE_KEY, serialized);
        window.localStorage.setItem(BACKUP_KEY, serialized);
      }
    } catch (e) {}
  }

  function encodeSaveCode() {
    const snapshot = Object.assign({}, state, {
      history: Array.isArray(state.history) ? state.history.slice(0, 40) : []
    });
    const json = JSON.stringify(snapshot);
    const utf8 = unescape(encodeURIComponent(json));
    return CODE_PREFIX + btoa(utf8);
  }

  function decodeSaveCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith(CODE_PREFIX)) return null;
    const b64 = trimmed.slice(CODE_PREFIX.length).replace(/\s+/g, '');
    const utf8 = atob(b64);
    const json = decodeURIComponent(escape(utf8));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.coins !== 'number') return null;
    return parsed;
  }

  function formatSavedTime(iso) {
    if (!iso) return '未保存';
    try {
      const d = new Date(iso);
      const pad = function (n) { return n < 10 ? '0' + n : String(n); };
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (e) {
      return '自動保存済';
    }
  }

  function addCoins(n) {
    state.coins = (state.coins || 0) + n;
    saveState();
  }

  function recordDeptStat(deptId, isCorrect) {
    const d = Number(deptId) || 1;
    if (!state.deptStats[d]) state.deptStats[d] = { answered: 0, correct: 0 };
    state.deptStats[d].answered += 1;
    if (isCorrect) state.deptStats[d].correct += 1;
    markStudyToday();
  }

  function markStudyToday() {
    try {
      const now = new Date();
      const pad = function (n) { return n < 10 ? '0' + n : String(n); };
      const dayKey = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
      if (!Array.isArray(state.studyDays)) state.studyDays = [];
      if (state.studyDays.indexOf(dayKey) === -1) state.studyDays.push(dayKey);
    } catch (e) {}
  }

  function logActivity(entry) {
    if (!entry) return;
    markStudyToday();
    if (!Array.isArray(state.history)) state.history = [];
    if (!state.playCounts || typeof state.playCounts !== 'object') state.playCounts = {};
    const cat = entry.cat || 'other';
    state.playCounts[cat] = (state.playCounts[cat] || 0) + 1;
    state.history.unshift({
      at: new Date().toISOString(),
      cat: cat,
      title: entry.title || '実習',
      detail: entry.detail || '',
      rank: entry.rank || '',
      coins: entry.coins || 0
    });
    if (state.history.length > 100) state.history.length = 100;
    saveState();
    if (window.FujimiReport && window.FujimiReport.sendNow) {
      window.FujimiReport.sendNow('activity', { lastTitle: entry.title || '', lastDetail: entry.detail || '' });
    }
    if (window.FujimiHours && window.FujimiHours.notifyPlayEnded) {
      window.FujimiHours.notifyPlayEnded(entry.title || '');
    }
  }

  function getSummaryStats() {
    const clearedDepts = window.DEPARTMENTS.filter(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank !== 'C';
    }).length;
    const accuracy = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
    const collectedCards = Object.keys(state.cards || {}).length;
    const totalCards = (window.GACHA_CARDS || []).length;
    const collectedGears = Object.keys(state.gears || {}).length;
    const totalGears = (window.DOCTOR_GEARS || []).length;
    const clinicTotal = (window.FujimiClinic && window.FujimiClinic.CASES) ? window.FujimiClinic.CASES.length : 6;
    const clinicCleared = Object.keys(state.clinicBest || {}).length;
    const counts = state.playCounts || {};
    let countedSessions = 0;
    Object.keys(counts).forEach(function (k) { countedSessions += (Number(counts[k]) || 0); });
    const historyLen = Array.isArray(state.history) ? state.history.length : 0;
    let totalSessions = Math.max(countedSessions, historyLen);
    if (totalSessions === 0) {
      totalSessions = Object.keys(state.deptBest || {}).length
        + (state.examBest ? 1 : 0)
        + (state.patrolBestScore > 0 ? 1 : 0)
        + (state.raceBestScore > 0 ? 1 : 0)
        + (state.kidneyBestScore > 0 ? 1 : 0)
        + (state.coagBestScore > 0 ? 1 : 0)
        + clinicCleared;
    }
    const rawDays = Array.isArray(state.studyDays) ? state.studyDays.length : 0;
    const studyDaysCount = rawDays > 0 ? rawDays : ((state.totalAnswered > 0 || totalSessions > 0) ? 1 : 0);

    return {
      clearedDepts: clearedDepts,
      totalAnswered: state.totalAnswered || 0,
      totalCorrect: state.totalCorrect || 0,
      accuracy: accuracy,
      collectedCards: collectedCards,
      totalCards: totalCards,
      collectedGears: collectedGears,
      totalGears: totalGears,
      clinicCleared: clinicCleared,
      clinicTotal: clinicTotal,
      totalSessions: totalSessions,
      studyDaysCount: studyDaysCount,
      counts: counts
    };
  }

  function updateTopCoinDisplay() {
    const el = document.getElementById('topCoinVal');
    if (el) el.textContent = String(state.coins || 0);
  }

  function getPartnerCard() {
    if (!state.partnerId || !state.cards[state.partnerId]) return null;
    return window.GACHA_CARDS.find(function (c) { return c.id === state.partnerId; }) || null;
  }

  // 第7科クリア、または全7科のうち5科以上クリアで本番臨床実習オープン！
  function isClinicUnlocked() {
    const cleared7 = !!(state.deptBest && state.deptBest[7] && state.deptBest[7].rank !== 'C');
    const clearedCount = window.DEPARTMENTS.filter(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank !== 'C';
    }).length;
    return cleared7 || clearedCount >= 5;
  }

  function getInternTitle() {
    const clearedCount = window.DEPARTMENTS.filter(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank !== 'C';
    }).length;
    const allS = window.DEPARTMENTS.every(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank === 'S';
    });
    const examPassed = state.examBest && (state.examBest.score / state.examBest.total) >= 0.8;
    if (allS && examPassed) return '名誉ホメオスタシス・マスター';
    if (clearedCount >= 7 && examPassed) return '認定・体内環境専門医';
    if (clearedCount >= 5) return '主任・循環腎臓実習生';
    if (clearedCount >= 2) return '白衣の恒常性実習生';
    return '新米・看護実習生';
  }

  function stopOtherModes(except) {
    if (except !== 'battle' && window.FujimiBattle) window.FujimiBattle.cleanup();
    if (except !== 'patrol' && window.FujimiPatrol) window.FujimiPatrol.stop();
    if (except !== 'race' && window.FujimiRace) window.FujimiRace.stop();
    if (except !== 'kidney' && window.FujimiKidneyPro) window.FujimiKidneyPro.stop();
    if (except !== 'coag' && window.FujimiCoagPuzzle) window.FujimiCoagPuzzle.stop();
    if (except !== 'clinic' && window.FujimiClinic) window.FujimiClinic.cleanup();
    if (except !== 'dojo' && window.FujimiDojo && window.FujimiDojo.stop) window.FujimiDojo.stop();
  }

  function goLobby() {
    if (window.playTone) window.playTone('tap');
    stopOtherModes();
    if (window.FujimiHours && window.FujimiHours.checkAndBlockIfClosed()) return;
    currentView = 'lobby';
    renderLobby();
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('lobby');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderLobby() {
    updateTopCoinDisplay();
    const summary = getSummaryStats();
    const clearedDepts = summary.clearedDepts;
    const accuracy = summary.accuracy;
    const reviewCount = state.wrongIds.length;
    const collectedCount = summary.collectedCards;
    const gearCount = summary.collectedGears;
    const partner = getPartnerCard();
    const excelCount = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS.length : 0;
    const totalPoolCount = window.QUESTIONS.length + excelCount;

    let greeting = 'ようこそ、富士見中高附属病院へ！案内役の「ふじじか先生」だよ。全7プリントのボス戦に加え、血液循環レース・腎臓・仕分けの達人・血液凝固カスケードブロック・血管パトロールで「ホメオスタシス」を楽しくマスターしよう！';
    let mood = 'normal';
    if (clearedDepts === 7) {
      greeting = '全7科の実習クリアおめでとう！！総合臨床試験・本番臨床実習・4大ミニゲームのハイスコア更新にも挑戦してみよう！';
      mood = 'celebrate';
    } else if (reviewCount > 0) {
      greeting = '実習おつかれさま！「要再診カルテ」に ' + reviewCount + ' 問あるよ。ガチャで体内環境パートナーや医療ギアを揃えるとバトルが有利になるよ！';
      mood = 'happy';
    }

    const deptGimmicks = (window.FujimiBattle && window.FujimiBattle.getDeptGimmicks) ? window.FujimiBattle.getDeptGimmicks() : {};
    const deptCardsHtml = window.DEPARTMENTS.map(function (d) {
      const best = state.deptBest[d.id];
      const count = window.QUESTIONS.filter(function (q) { return q.dept === d.id; }).length;
      const solvedCount = window.QUESTIONS.filter(function (q) { return q.dept === d.id && state.solvedQIds && state.solvedQIds[q.id]; }).length;
      const inputCount = window.QUESTIONS.filter(function (q) { return q.dept === d.id && q.type === 'input'; }).length;
      const boss = window.BOSS_PROFILES[d.id];
      const gim = deptGimmicks[d.id];
      const isDoubleDept = d.id === 7;
      const rankHtml = best
        ? '<span class="rank-badge rank-' + best.rank + '">' + best.rank + '</span>'
        : '<span class="rank-badge rank-none">未実習</span>';
      const scoreText = best
        ? ('最高 ' + best.score + '/' + best.total + '問 ・ 習得 ' + solvedCount + '/' + count + '問')
        : ('全' + count + '問（毎回12問出題' + (inputCount > 0 ? '・入力あり' : '') + '）');

      return '<button class="dept-card' + (isDoubleDept ? ' dept-card-x2' : '') + '" onclick="FujimiApp.enterDept(' + d.id + ')">'
        + (isDoubleDept ? '<div class="dept7-lobby-ribbon">🔥 ポイント＆HM 2倍ステージ！！（難関計算ボーナス）</div>' : '')
        + '<div class="dept-top">'
        + '<div class="dept-boss-thumb" style="background:' + d.bg + ';">' + window.FujimiArt.getBossHTML(d.id, 58) + '</div>'
        + '<div class="dept-meta">'
        + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">'
        + '<span class="dept-no" style="background:' + d.bg + ';color:' + d.color + ';">' + esc(d.no) + '</span>'
        + '<span class="dept-organ-mini">' + window.FujimiArt.getOrganSVG(d.organ, 18) + '</span>'
        + (isDoubleDept ? '<span class="dept7-x2-pill">🔥 報酬×2倍</span>' : '')
        + '</div>'
        + '<h3 class="dept-name">' + esc(d.name) + '</h3>'
        + '<div class="dept-sub">' + esc(d.subtitle) + '</div>'
        + '</div>'
        + rankHtml
        + '</div>'
        + '<p class="dept-desc">' + esc(d.desc) + '</p>'
        + (gim ? '<div class="dept-gimmick-chip' + (isDoubleDept ? ' is-x2' : '') + '">' + gim.icon + ' 特殊演出：<strong>' + esc(gim.name) + '</strong></div>' : '')
        + '<div class="dept-footer">'
        + '<span>👾 VS ' + esc(boss.name) + ' ／ ' + scoreText + '</span>'
        + '<span style="color:' + (isDoubleDept ? '#b45309' : d.color) + ';font-weight:900;">' + (isDoubleDept ? '🔥 2倍で出動 →' : '出動する →') + '</span>'
        + '</div>'
        + '</button>';
    }).join('');

    const examBestText = state.examBest
      ? ('最高記録：' + state.examBest.score + ' / ' + state.examBest.total + ' 問（ランク ' + state.examBest.rank + '）')
      : '全7科からランダム15問（計算入力あり）！最終ボス「ホメオスタシス崩壊体 Ω」に挑め！';

    const partnerIsMaster = !!(partner && window.FujimiAvatar && window.FujimiAvatar.isMasterCard(partner.id));
    const partnerBannerHtml = partner
      ? '<div class="partner-lobby-pill' + (partnerIsMaster ? ' is-master-pill' : '') + '" onclick="FujimiGacha.open(\'partner\')">'
        + '<span class="partner-mini-art">' + window.FujimiArt.getCardArtHTML(partner, 34, '', partnerIsMaster) + '</span>'
        + '<div><div style="font-size:11px;font-weight:900;color:var(--mint-dark);">' + (partnerIsMaster ? '👑 特別仕様パートナー' : '🤝 同行パートナー') + '</div>'
        + '<div style="font-size:12.5px;font-weight:900;color:var(--ink);">' + esc(partnerIsMaster ? ('✨ ' + partner.name + '【極】') : partner.name) + '（' + esc(partner.skillName) + '）</div></div>'
        + '</div>'
      : '<button class="partner-lobby-pill empty" onclick="FujimiGacha.open(\'partner\')">✨ ガチャで体内環境パートナーを編成しよう！ →</button>';

    const profileReady = hasCompleteProfile();
    const profileLabel = profileReady
      ? ((state.internClass ? state.internClass + '・' : '') + state.internName)
      : '未登録（クリックして登録）';
    const profilePillHtml = '<button type="button" class="profile-id-pill' + (profileReady ? '' : ' is-unset') + '" onclick="openProfileModal({ required: false })" title="学年・組・実習生名を変更">'
      + '🪪 ' + esc(profileLabel) + ' <span style="opacity:0.75;">✏️</span>'
      + '</button>';
    const avatarDisplayName = (state.internName && state.internName.trim()) ? state.internName.trim() : 'あなた';

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<section class="hero-card hero-atrium pop-in">'
      + '<div class="hero-scrim"></div>'
      + '<div class="hero-grid">'
      + '<div>'
      + '<div class="hero-tag">🏥 生物基礎 体内環境と恒常性RPG ／ 全' + totalPoolCount + '問収録・4大ミニゲーム＆全7科 ／ '
      + ((window.FujimiHours && window.FujimiHours.isRestrictionEnabled && !window.FujimiHours.isRestrictionEnabled())
        ? '⚠️ 営業時間制限 一時解除中（確認用）'
        : '🕒 営業時間 6:00〜19:30')
      + '</div>'
      + '<h1 class="hero-title">富士見中高附属病院<br>看護実習 〜ホメオスタシスの不思議なしくみ〜</h1>'
      + '<p class="hero-sub">体液・血液凝固・血管と心臓・循環・酸素解離曲線・腎臓とクリアランス計算まで、ふじじか先生と一緒に完全攻略しよう！</p>'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">'
      + profilePillHtml
      + '<button id="lobbyBgmPill" class="bgm-pill" onclick="toggleBgm(event)">▶ タップしてBGMを再生 ♪</button>'
      + '<button class="bgm-pill op-replay-pill" onclick="openOpeningMovie(true)" title="オープニングムービーを再生">🎬 OPムービー</button>'
      + partnerBannerHtml
      + '</div>'
      + '<div class="speech-bubble">'
      + '<div class="speech-speaker">🩺 ふじじか先生</div>'
      + '<div>' + esc(greeting) + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="mascot-stage hero-duo-stage">'
      + '<button class="my-avatar-btn" onclick="FujimiAvatar.openWardrobe()" title="クリックしてアバターをきせかえる">'
      + '<div class="avatar-medallion avatar-medallion-sm">' + window.FujimiAvatar.render(108) + '</div>'
      + '<div class="mascot-nameplate my-nameplate">🧑‍⚕️ ' + esc(avatarDisplayName) + '（装備 ' + gearCount + '/' + window.DOCTOR_GEARS.length + '）</div>'
      + '</button>'
      + '<div style="display:flex;flex-direction:column;align-items:center;">'
      + '<div class="mascot-medallion mascot-float">' + window.FujimiArt.getFujijikaHTML(mood, 122) + '</div>'
      + '<div class="mascot-nameplate">ふじじか先生</div>'
      + '</div>'
      + '</div>'
      + '</div>'
      + '</section>'

      + '<section class="stats-row">'
      + '<div class="stat-box"><div class="stat-label">実習生ランク</div><div class="stat-val" style="font-size:13.5px;">' + esc(getInternTitle()) + '</div></div>'
      + '<div class="stat-box"><div class="stat-label">クリア診療科</div><div class="stat-val">' + clearedDepts + ' / 7 科</div></div>'
      + '<div class="stat-box clickable-stat stat-log-box" onclick="openPlayLog(\'all\')"><div class="stat-label">📋 実習記録（累計正解）</div><div class="stat-val" style="color:var(--mint-dark);">' + state.totalCorrect + ' 問 <span style="font-size:11.5px;color:var(--ink-soft);">(' + accuracy + '%) →</span></div></div>'
      + '<div class="stat-box clickable-stat" onclick="FujimiDojo.openAnalytics()"><div class="stat-label">📊 7科習熟度カルテ</div><div class="stat-val" style="color:var(--coral-dark);font-size:14px;">7軸レーダー →</div></div>'
      + '</section>'

      + '<div class="section-head">'
      + '<h2 class="section-title">🎮 ホメオスタシス・ミニゲーム ＆ ランダム道場</h2>'
      + '</div>'
      + '<section class="game-arcade-grid arcade-5grid">'

      + '<div class="arcade-card arcade-patrol">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--sky-dark);">🕹 縦長STG・難易度段階UP</span>'
      + '<h3>🩸 血管パトロール防衛戦</h3>'
      + '<p>老廃物・暴走血栓・Ωボスを撃退！進化クイズが基礎→標準→入試と少しずつレベルUP！<br><strong>最高：' + (state.patrolBestScore || 0).toLocaleString() + ' pt</strong></p>'
      + '</div>'
      + '<button class="btn btn-sky" onclick="FujimiApp.enterPatrol()">パトロール出動！</button>'
      + '</div>'

      + '<div class="arcade-card arcade-race">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--coral-dark);">🏎️ リアルタイム人体循環マップ</span>'
      + '<h3>🫀 血液循環レース</h3>'
      + '<p>巡った血管が光る<strong>人体循環マップ</strong>を高速走行！全身5問のあとは<strong>肺循環7連スプリント</strong>！肝門脈・腎臓レアルートも！<br><strong>最高：' + (state.raceBestScore || 0).toLocaleString() + ' pt（' + (state.raceBestLaps || 0) + '周）</strong></p>'
      + '</div>'
      + '<button class="btn btn-coral" onclick="FujimiApp.enterRace()">レース出走！</button>'
      + '</div>'

      + '<div class="arcade-card arcade-kidney">'
      + '<div>'
      + '<span class="arcade-badge" style="color:#0f766e;">🫘 ネフロン血流リズム仕分け</span>'
      + '<h3>🫘 腎臓・仕分けの達人</h3>'
      + '<p>全60物質・ロング版！<strong>ろ過＆再吸収3分類</strong>をリズム仕分け！<strong>10・30・50コンボで⚡アタックチャンス</strong>出題！<br><strong>最高：' + (state.kidneyBestScore || 0).toLocaleString() + ' pt</strong></p>'
      + '</div>'
      + '<button class="btn btn-amber" onclick="FujimiApp.enterKidney()">仕分けをはじめる！</button>'
      + '</div>'

      + '<div class="arcade-card arcade-coag">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--rose-dark);">🧩 5因子合体→トロンビン→フィブリン</span>'
      + '<h3>🩸 血液凝固ブロック</h3>'
      + '<p>5つの凝固因子を隣どうしにして<strong>⚡トロンビン</strong>を作り、<strong>フィブリノーゲン</strong>と合わせて<strong>フィブリン</strong>を完成させよう！<br><strong>最高：' + (state.coagBestScore || 0).toLocaleString() + ' pt（フィブリン' + (state.coagBestClots || 0) + '）</strong></p>'
      + '</div>'
      + '<button class="btn btn-rose" onclick="FujimiApp.enterCoag()">止血ミッション！</button>'
      + '</div>'

      + '<div class="arcade-card arcade-dojo">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--mint-dark);">📚 全' + excelCount + '問＋🥋瓦割り</span>'
      + '<h3>🃏 ランダム道場</h3>'
      + '<p>基礎・全範囲・入試・○×・記述に加え、<strong>10問ごとに難問が出る「🥋 瓦割り連続コンボ」</strong>搭載！<br><strong>瓦割り最高：' + (state.dojoKawaraBest || 0) + ' 連続</strong></p>'
      + '</div>'
      + '<button class="btn btn-mint" onclick="FujimiApp.enterDojo()">ランダム道場をひらく</button>'
      + '</div>'
      + '</section>'

      + '<div class="section-head">'
      + '<h2 class="section-title">⚔️ プリントNo.1〜No.7 診療科ボスバトル（各科20問プール・毎回12問出題＆じっくり直接入力対応）</h2>'
      + '</div>'
      + '<section class="dept-grid">' + deptCardsHtml + '</section>'

      + '<div class="section-head">'
      + '<h2 class="section-title">🏥 修了者向け・特別臨床シミュレーション</h2>'
      + '</div>'
      + (isClinicUnlocked()
        ? '<section class="clinic-feature-banner">'
          + '<div style="position:relative;z-index:2;">'
          + '<span class="clinic-feature-badge">🔓 OPEN!! リアルタイム心電図モニター ＆ 電子カルテ体験</span>'
          + '<h3>🩺 ふじじか先生と行く！本番臨床実習！（全' + summary.clinicTotal + '症例）</h3>'
          + '<p>鉄欠乏性貧血・エコノミークラス症候群・完全房室ブロック・心室中隔欠損・一酸化炭素中毒・糖尿病性腎症の6患者を<strong>①問診 → ②検査 → ③鑑別診断 → ④治療</strong>で救おう！</p>'
          + '</div>'
          + '<div class="clinic-feature-side">'
          + '<span class="clinic-ecg-mini-pill">♥ ECG LIVE ／ クリア ' + summary.clinicCleared + ' / ' + summary.clinicTotal + ' 症例</span>'
          + '<button class="btn btn-coral btn-lg" onclick="FujimiApp.enterClinic()">🩺 実習に参加する →</button>'
          + '</div>'
          + '</section>'
        : '<section class="clinic-feature-banner is-locked">'
          + '<div style="position:relative;z-index:2;">'
          + '<span class="clinic-feature-badge locked-badge">🔒 第7科クリア または 5科以上クリアでオープン！</span>'
          + '<h3>🔒 ふじじか先生と行く！本番臨床実習！（全' + summary.clinicTotal + '症例）</h3>'
          + '<p><strong>第7科：腎機能クリアランス計算室</strong>をクリアするか、<strong>全7科のうち5科以上をランクB以上</strong>でクリアすると解放！リアルタイムECGモニターで6人の患者を救おう！</p>'
          + '</div>'
          + '<div class="clinic-feature-side">'
          + '<span class="clinic-ecg-mini-pill locked-pill">🔒 現在：' + clearedDepts + ' / 5 科クリア</span>'
          + '<button class="btn btn-cream" disabled>🔒 実習に参加する</button>'
          + '</div>'
          + '</section>')

      + '<div class="section-head">'
      + '<h2 class="section-title">🩺 総合トレーニング ＆ 実習記録</h2>'
      + '</div>'
      + '<section class="special-grid">'
      + '<div class="special-card">'
      + '<div><h3>🩹 要再診カルテ（弱点復習）</h3><p>' + (reviewCount > 0 ? ('間違えた ' + reviewCount + ' 問を集中的に再診します。正解するとカルテから完治します！') : '現在、要再診の問題はありません。素晴らしい調子です！') + '</p></div>'
      + '<button class="btn btn-coral" onclick="FujimiApp.enterReview()" ' + (reviewCount === 0 ? 'disabled' : '') + '>再診をはじめる（' + reviewCount + '問）</button>'
      + '</div>'
      + '<div class="special-card">'
      + '<div><h3>🎓 総合臨床試験（最終ボス戦）</h3><p>' + esc(examBestText) + '</p></div>'
      + '<button class="btn btn-amber" onclick="FujimiApp.enterExam()">総合試験に挑戦する</button>'
      + '</div>'
      + '<div class="special-card">'
      + '<div><h3>📋 実習記録・修了証・引き継ぎ</h3><p>記録：<strong>' + summary.totalSessions + '回（' + summary.studyDaysCount + '日）</strong> ／ 図鑑：<strong>' + collectedCount + '/' + window.GACHA_CARDS.length + '</strong> ／ 保存：<strong>' + esc(formatSavedTime(state.lastSavedAt)) + '</strong></p></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-coral btn-sm" style="flex:1;" onclick="openPlayLog(\'all\')">📋 実習記録</button>'
      + '<button class="btn btn-mint btn-sm" style="flex:1;" onclick="openCertificate()">📜 修了証</button>'
      + '<button class="btn btn-sky btn-sm" style="flex:1;" onclick="openSaveManager()">💾 引き継ぎ</button>'
      + '<button class="btn btn-cream btn-sm" onclick="confirmResetProgress()">初期化</button>'
      + '</div>'
      + '</div>'
      + '</section>';

    if (window.FujimiAudio) window.FujimiAudio.updateAudioUI();
  }

  function formatClassLabel(grade, classNum, attendNo) {
    const g = String(grade || '').trim();
    const c = String(classNum || '').trim();
    const n = String(attendNo || '').trim().replace(/番$/, '');
    const parts = [];
    if (g) parts.push(g);
    if (c) parts.push(c);
    if (n) parts.push(n + '番');
    return parts.join(' ');
  }

  function hasCompleteProfile() {
    const hasName = !!(state.internName && state.internName.trim());
    const hasClass = !!((state.internGrade && state.internClassNum) || (state.internClass && state.internClass.trim()));
    return hasName && hasClass;
  }

  let profileModalLocked = false;
  let profileAfterSaveCb = null;

  function ensureProfileThen(actionFn) {
    if (window.FujimiHours && window.FujimiHours.checkAndBlockIfClosed()) return;
    if (!hasCompleteProfile()) {
      openProfileModal({ required: true, onSaved: actionFn });
      return;
    }
    if (typeof actionFn === 'function') actionFn();
  }

  function openProfileModal(opts) {
    if (window.FujimiHours && window.FujimiHours.isClosedActive && window.FujimiHours.isClosedActive()) return;
    const o = opts || {};
    const isRequired = !!o.required && !hasCompleteProfile();
    profileModalLocked = isRequired;
    profileAfterSaveCb = typeof o.onSaved === 'function' ? o.onSaved : null;

    const grades = ['中1', '中2', '中3', '高1', '高2', '高3'];
    const classes = ['1組', '2組', '3組', '4組', '5組', '6組', '7組', '8組', '9組', '10組', 'A組', 'B組', 'C組', 'D組', 'E組', 'F組'];

    const gradeOptions = '<option value="">選択</option>' + grades.map(function (g) {
      return '<option value="' + g + '"' + (state.internGrade === g ? ' selected' : '') + '>' + g + '</option>';
    }).join('');
    const classOptions = '<option value="">選択</option>' + classes.map(function (c) {
      return '<option value="' + c + '"' + (state.internClassNum === c ? ' selected' : '') + '>' + c + '</option>';
    }).join('');

    const body = document.getElementById('customModalBody');
    if (!body) return;

    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">🪪 富士見中高附属病院 看護実習生 登録</h2>'
      + (!isRequired ? '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>' : '')
      + '</div>'
      + '<div class="profile-modal-hero">'
      + '<div>' + window.FujimiArt.getFujijikaHTML('happy', 78) + '</div>'
      + '<div class="profile-modal-speech">'
      + '<div style="font-size:11.5px;font-weight:900;color:#92400e;margin-bottom:2px;">🩺 ふじじか先生より</div>'
      + (isRequired
        ? 'ようこそ富士見中高附属病院へ！実習を始める前に、<strong>何年何組</strong>と<strong>実習生名</strong>を実習生証に登録しようね！（あとからいつでも変更できるよ）'
        : '実習生証の<strong>学年・組・出席番号・実習生名</strong>を変更できるよ！変更内容は修了証にも自動で反映されるよ。')
      + '</div>'
      + '</div>'
      + '<form id="profileRegForm" onsubmit="submitProfileForm(event)" novalidate>'
      + '<div id="profileErrorBox" class="profile-error-box"></div>'
      + '<div class="profile-form-grid">'
      + '<div class="profile-field">'
      + '<label class="profile-label" for="profGrade">学年 <span class="profile-req-tag">必須</span></label>'
      + '<select id="profGrade" class="profile-select" required>' + gradeOptions + '</select>'
      + '</div>'
      + '<div class="profile-field">'
      + '<label class="profile-label" for="profClassNum">組 <span class="profile-req-tag">必須</span></label>'
      + '<select id="profClassNum" class="profile-select" required>' + classOptions + '</select>'
      + '</div>'
      + '<div class="profile-field">'
      + '<label class="profile-label" for="profAttendNo">出席番号 <span class="profile-opt-tag">任意</span></label>'
      + '<input id="profAttendNo" class="profile-input" type="text" inputmode="numeric" maxlength="4" placeholder="例：15" value="' + esc(state.internAttendNo || '') + '"/>'
      + '</div>'
      + '<div class="profile-field is-full">'
      + '<label class="profile-label" for="profCharName">実習生名 <span class="profile-req-tag">必須</span></label>'
      + '<input id="profCharName" class="profile-input" type="text" maxlength="20" placeholder="例：富士見 花子（ニックネーム可）" value="' + esc(state.internName || '') + '" required/>'
      + '</div>'
      + '</div>'
      + '<div class="profile-note">※ 登録した学年・組・実習生名は修了証と学習状況の記録に使われます。ロビーの「🪪 実習生証」からいつでも変更できます。</div>'
      + '<div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">'
      + (!isRequired ? '<button type="button" class="btn btn-cream" onclick="closeCustomModal()">キャンセル</button>' : '')
      + '<button type="submit" class="btn btn-coral btn-lg">' + (isRequired ? '🪪 登録して実習を始める！ →' : '💾 プロフィールを保存する') + '</button>'
      + '</div>'
      + '</form>';

    const modal = document.getElementById('customModal');
    if (modal) modal.classList.add('open');
    syncPrintBodyClasses();
    const firstEl = !state.internGrade ? document.getElementById('profGrade') : document.getElementById('profCharName');
    if (firstEl && typeof firstEl.focus === 'function') {
      setTimeout(function () { try { firstEl.focus(); } catch (e) {} }, 60);
    }
  }

  function submitProfileForm(ev) {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
    const gEl = document.getElementById('profGrade');
    const cEl = document.getElementById('profClassNum');
    const aEl = document.getElementById('profAttendNo');
    const nEl = document.getElementById('profCharName');
    const errEl = document.getElementById('profileErrorBox');

    const grade = gEl ? String(gEl.value || '').trim() : '';
    const classNum = cEl ? String(cEl.value || '').trim() : '';
    const attendNo = aEl ? String(aEl.value || '').trim().replace(/[０-９]/g, function (s) {
      return String.fromCharCode(s.charCodeAt(0) - 0xFEE0);
    }).replace(/[^0-9A-Za-z]/g, '') : '';
    const charName = nEl ? String(nEl.value || '').trim() : '';

    const errs = [];
    if (!grade) errs.push('学年');
    if (!classNum) errs.push('組');
    if (!charName) errs.push('実習生名');

    if (errs.length > 0) {
      if (window.playTone) window.playTone('ng');
      if (errEl) {
        errEl.textContent = '⚠️ ' + errs.join('・') + ' を入力してください。';
        errEl.classList.add('is-show');
      }
      return false;
    }

    const wasFirst = !hasCompleteProfile();
    state.internGrade = grade;
    state.internClassNum = classNum;
    state.internAttendNo = attendNo;
    state.internClass = formatClassLabel(grade, classNum, attendNo);
    state.internName = charName;
    saveState();

    profileModalLocked = false;
    const cb = profileAfterSaveCb;
    profileAfterSaveCb = null;

    if (window.playTone) window.playTone('ok');
    closeCustomModal();
    if (currentView === 'lobby') renderLobby();

    if (window.FujimiReport && window.FujimiReport.sendNow) {
      window.FujimiReport.sendNow(wasFirst ? 'register' : 'profile_update', { force: true });
    }

    if (typeof cb === 'function') {
      cb();
    }
    return false;
  }

  function enterDept(id) { ensureProfileThen(function () { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startDepartment(id); }); }
  function enterReview() { ensureProfileThen(function () { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startReview(); }); }
  function enterExam() { ensureProfileThen(function () { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startExam(); }); }
  function enterPatrol() { ensureProfileThen(function () { stopOtherModes(); currentView = 'patrol'; window.FujimiPatrol.start(); }); }
  function enterRace() { ensureProfileThen(function () { stopOtherModes(); currentView = 'race'; window.FujimiRace.start(); }); }
  function enterKidney() { ensureProfileThen(function () { stopOtherModes(); currentView = 'kidney'; window.FujimiKidneyPro.open(); }); }
  function enterCoag() { ensureProfileThen(function () { stopOtherModes(); currentView = 'coag'; window.FujimiCoagPuzzle.open(); }); }
  function enterDojo() { ensureProfileThen(function () { window.FujimiDojo.openMenu(); }); }
  function enterClinic() {
    ensureProfileThen(function () {
      if (!isClinicUnlocked()) {
        if (window.playTone) window.playTone('ng');
        return;
      }
      stopOtherModes();
      currentView = 'clinic';
      window.FujimiClinic.openMenu();
    });
  }

  // Pocket Handbook Modal (No.1 - No.7)
  function openHandbook(pageId) {
    if (window.playTone) window.playTone('tap');
    const modal = document.getElementById('handbookModal');
    if (modal) modal.classList.add('open');
    renderHandbookTab(pageId || 1);
  }

  function closeHandbook() {
    const modal = document.getElementById('handbookModal');
    if (modal) modal.classList.remove('open');
  }

  function renderHandbookTab(pageId) {
    const tabsEl = document.getElementById('hbTabs');
    const contentEl = document.getElementById('hbContent');
    if (!tabsEl || !contentEl) return;

    tabsEl.innerHTML = window.HANDBOOK_PAGES.map(function (p) {
      return '<button class="hb-tab ' + (p.id === pageId ? 'active' : '') + '" onclick="renderHandbookTab(' + p.id + ')">'
        + esc(p.label) + '</button>';
    }).join('');

    const page = window.HANDBOOK_PAGES.find(function (p) { return p.id === pageId; }) || window.HANDBOOK_PAGES[0];
    contentEl.innerHTML = '<h3 style="margin:0 0 8px;font-size:16px;color:var(--ink);">' + esc(page.title) + '</h3>' + page.html;
  }

  const LOG_CAT_META = {
    dept:   { label: '診療科',     cls: 'cat-dept' },
    exam:   { label: '総合試験',   cls: 'cat-exam' },
    review: { label: '要再診',     cls: 'cat-review' },
    clinic: { label: '臨床症例',   cls: 'cat-clinic' },
    dojo:   { label: '道場',       cls: 'cat-dojo' },
    patrol: { label: 'パトロール', cls: 'cat-patrol' },
    race:   { label: '循環レース', cls: 'cat-er' },
    kidney: { label: '腎臓・仕分けの達人', cls: 'cat-lab' },
    coag:   { label: '血液凝固',   cls: 'cat-clinic' },
    other:  { label: '実習',       cls: 'cat-dept' }
  };

  function getDeptShortName(d) {
    const parts = String(d.name || '').split('：');
    return parts.length > 1 ? parts[1] : d.name;
  }

  function openPlayLog(filterCat) {
    if (window.playTone) window.playTone('tap');
    const activeFilter = filterCat || 'all';
    const summary = getSummaryStats();
    const counts = summary.counts;
    const allLogs = Array.isArray(state.history) ? state.history : [];

    const filteredLogs = allLogs.filter(function (item) {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'clinical') return item.cat === 'dept' || item.cat === 'exam' || item.cat === 'review' || item.cat === 'clinic';
      if (activeFilter === 'dojo') return item.cat === 'dojo';
      if (activeFilter === 'action') return item.cat === 'patrol' || item.cat === 'race' || item.cat === 'kidney' || item.cat === 'coag';
      return true;
    });

    const deptTilesHtml = window.DEPARTMENTS.map(function (d) {
      const best = state.deptBest[d.id];
      const st = state.deptStats[d.id];
      const stAcc = st && st.answered > 0 ? Math.round((st.correct / st.answered) * 100) + '%' : '-';
      const rankHtml = best
        ? '<span class="rank-badge rank-' + best.rank + ' log-rank-mini">' + best.rank + '</span>'
        : '<span class="rank-badge rank-none log-rank-mini">未</span>';
      const scoreStr = best ? (best.score + '/' + best.total) : '未実習';
      return '<div class="log-dept-card">'
        + '<div class="log-dept-top">'
        + '<span class="log-dept-no" style="background:' + d.bg + ';color:' + d.color + ';">No.' + d.id + '</span>'
        + rankHtml
        + '</div>'
        + '<div class="log-dept-name">' + esc(getDeptShortName(d)) + '</div>'
        + '<div class="log-dept-meta">最高 ' + esc(scoreStr) + ' ／ 正答率 ' + stAcc + '</div>'
        + '</div>';
    }).join('');

    const examBestStr = state.examBest
      ? (state.examBest.score + '/' + state.examBest.total + ' (' + state.examBest.rank + ')')
      : '未受験';

    const modeBadgesHtml = ''
      + '<div class="log-mode-strip">'
      + '<span class="log-mode-pill">🩺 臨床症例：<strong>' + summary.clinicCleared + '/' + summary.clinicTotal + '</strong></span>'
      + '<span class="log-mode-pill">🎓 総合試験：<strong>' + esc(examBestStr) + '</strong></span>'
      + '<span class="log-mode-pill">🩸 パトロール：<strong>' + (state.patrolBestScore || 0).toLocaleString() + 'pt</strong></span>'
      + '<span class="log-mode-pill">🫀 循環レース：<strong>' + (state.raceBestScore || 0).toLocaleString() + 'pt (' + (state.raceBestLaps || 0) + '周)</strong></span>'
      + '<span class="log-mode-pill">🫘 腎臓・仕分けの達人：<strong>' + (state.kidneyBestScore || 0).toLocaleString() + 'pt</strong></span>'
      + '<span class="log-mode-pill">🧩 血液凝固：<strong>' + (state.coagBestScore || 0).toLocaleString() + 'pt (フィブリン' + (state.coagBestClots || 0) + ')</strong></span>'
      + '<span class="log-mode-pill">🃏 道場：<strong>' + (counts.dojo || 0) + '回</strong></span>'
      + '</div>';

    const tabs = [
      { id: 'all', label: 'すべて (' + allLogs.length + ')' },
      { id: 'clinical', label: '診療科・試験' },
      { id: 'dojo', label: 'ランダム道場' },
      { id: 'action', label: '4大ミニゲーム' }
    ];
    const tabsHtml = tabs.map(function (t) {
      return '<button class="hb-tab ' + (activeFilter === t.id ? 'active' : '') + '" onclick="openPlayLog(\'' + t.id + '\')">'
        + esc(t.label) + '</button>';
    }).join('');

    let listHtml = '';
    if (filteredLogs.length === 0) {
      listHtml = '<div class="log-empty">📝 まだプレイ履歴がありません。各科バトルや4大ミニゲーム・道場を完了すると日時つきで自動記録され、修了証にも反映されます！</div>';
    } else {
      listHtml = '<div class="log-list">' + filteredLogs.map(function (item) {
        const meta = LOG_CAT_META[item.cat] || LOG_CAT_META.other;
        const rankHtml = item.rank ? '<span class="rank-badge rank-' + esc(item.rank) + ' log-rank-mini">' + esc(item.rank) + '</span>' : '';
        const coinHtml = item.coins > 0 ? '<span class="log-coin">+' + item.coins + ' HM</span>' : '';
        return '<div class="log-row">'
          + '<div class="log-row-main">'
          + '<div class="log-row-head">'
          + '<span class="log-cat-badge ' + meta.cls + '">' + esc(meta.label) + '</span>'
          + '<span class="log-row-title">' + esc(item.title) + '</span>'
          + '</div>'
          + '<div class="log-row-detail">' + esc(item.detail) + '</div>'
          + '</div>'
          + '<div class="log-row-side">'
          + '<div class="log-row-badges">' + rankHtml + coinHtml + '</div>'
          + '<div class="log-row-time">' + esc(formatSavedTime(item.at)) + '</div>'
          + '</div>'
          + '</div>';
      }).join('') + '</div>';
    }

    const body = document.getElementById('customModalBody');
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📋 ホメオスタシス実習記録（プレイ履歴）</h2>'
      + '<button class="btn btn-cream btn-sm no-print" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="log-summary-grid">'
      + '<div class="log-sum-card"><div class="log-sum-label">🗓 実習日数</div><div class="log-sum-val">' + summary.studyDaysCount + ' 日</div><div class="log-sum-sub">最終保存 ' + esc(formatSavedTime(state.lastSavedAt)) + '</div></div>'
      + '<div class="log-sum-card"><div class="log-sum-label">🏥 実習回数</div><div class="log-sum-val">' + summary.totalSessions + ' 回</div><div class="log-sum-sub">クリア ' + summary.clearedDepts + ' / 7 科</div></div>'
      + '<div class="log-sum-card"><div class="log-sum-label">✅ 累計正解</div><div class="log-sum-val">' + summary.totalCorrect + ' <span style="font-size:12px;">/ ' + summary.totalAnswered + '問</span></div><div class="log-sum-sub">正答率 ' + summary.accuracy + '%</div></div>'
      + '<div class="log-sum-card"><div class="log-sum-label">🎒 コレクション</div><div class="log-sum-val" style="font-size:15px;">図鑑 ' + summary.collectedCards + '/' + summary.totalCards + '</div><div class="log-sum-sub">装備 ' + summary.collectedGears + '/' + summary.totalGears + ' 種</div></div>'
      + '</div>'
      + '<div class="log-section-title">🏥 7診療科 ＆ 4大ミニゲーム到達記録</div>'
      + '<div class="log-dept-grid">' + deptTilesHtml + '</div>'
      + modeBadgesHtml
      + '<div class="log-section-title" style="margin-top:14px;">🕒 プレイ履歴タイムライン（最新100件を自動保存）</div>'
      + '<div class="hb-tabs no-print" style="margin-bottom:10px;">' + tabsHtml + '</div>'
      + listHtml
      + '<div class="no-print" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:16px;">'
      + '<button class="btn btn-cream btn-sm" onclick="event.stopPropagation();FujimiDojo.openAnalytics()">📊 7軸レーダーを見る</button>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
      + '<button class="btn btn-mint" onclick="event.stopPropagation();openCertificate()">📜 この記録で修了証を発行</button>'
      + '<button class="btn btn-sky" onclick="printCertificate()">🖨 印刷 ／ PDF保存</button>'
      + '<button class="btn btn-cream" onclick="closeCustomModal()">とじる</button>'
      + '</div></div>';
    body.scrollTop = 0;
    document.getElementById('customModal').classList.add('open');
    syncPrintBodyClasses();
  }

  function openCertificate() {
    if (window.playTone) window.playTone('tap');
    const summary = getSummaryStats();
    const counts = summary.counts;
    const examText = state.examBest
      ? (state.examBest.score + ' / ' + state.examBest.total + ' 問（' + state.examBest.rank + '）')
      : '未受験';
    const today = new Date();
    const dateStr = today.getFullYear() + '年' + (today.getMonth() + 1) + '月' + today.getDate() + '日';

    const certDeptsHtml = window.DEPARTMENTS.map(function (d) {
      const best = state.deptBest[d.id];
      const rankHtml = best
        ? '<span class="rank-badge rank-' + best.rank + ' cert-rank-mini">' + best.rank + '</span>'
        : '<span class="rank-badge rank-none cert-rank-mini">未</span>';
      const scoreText = best ? (best.score + '/' + best.total) : '―';
      return '<div class="cert-dept-item">'
        + '<div class="cert-dept-head"><span class="cert-dept-no">No.' + d.id + '</span>' + rankHtml + '</div>'
        + '<div class="cert-dept-name">' + esc(getDeptShortName(d)) + '</div>'
        + '<div class="cert-dept-score">最高 ' + esc(scoreText) + '</div>'
        + '</div>';
    }).join('');

    const recentLogs = (Array.isArray(state.history) ? state.history : []).slice(0, 4);
    const recentHtml = recentLogs.length > 0
      ? '<div class="cert-recent-box">'
        + '<div class="cert-subhead">🕒 最近の実習ハイライト（直近' + recentLogs.length + '件）</div>'
        + '<div class="cert-recent-list">'
        + recentLogs.map(function (item) {
            const meta = LOG_CAT_META[item.cat] || LOG_CAT_META.other;
            return '<div class="cert-recent-row">'
              + '<span class="cert-recent-time">' + esc(formatSavedTime(item.at)) + '</span>'
              + '<span class="log-cat-badge ' + meta.cls + ' cert-cat-mini">' + esc(meta.label) + '</span>'
              + '<span class="cert-recent-title">' + esc(item.title) + '</span>'
              + '<span class="cert-recent-detail">' + esc(item.detail) + (item.rank ? ' [' + esc(item.rank) + ']' : '') + '</span>'
              + '</div>';
          }).join('')
        + '</div></div>'
      : '<div class="cert-recent-box cert-recent-empty">※ 各モードを完了すると、直近の実習履歴が自動的にここへ記載されます。</div>';

    const body = document.getElementById('customModalBody');
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📜 ホメオスタシス看護実習 修了証（実習記録概要つき）</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="cert-inputs-row">'
      + '<div class="cert-input-group">'
      + '<label for="internClassInput" style="font-size:12.5px;font-weight:900;color:var(--oak-dark);">クラス・番号（任意）：</label>'
      + '<input id="internClassInput" class="text-input text-input-sm" type="text" maxlength="16" placeholder="例：1年2組 15番" value="' + esc(state.internClass || '') + '" oninput="updateInternClass(this.value)"/>'
      + '</div>'
      + '<div class="cert-input-group">'
      + '<label for="internNameInput" style="font-size:12.5px;font-weight:900;color:var(--oak-dark);">実習生のおなまえ：</label>'
      + '<input id="internNameInput" class="text-input text-input-sm" type="text" maxlength="20" placeholder="例：富士見 花子" value="' + esc(state.internName || '') + '" oninput="updateInternName(this.value)"/>'
      + '</div>'
      + '</div>'
      + '<div class="cert-frame" id="certPrintArea">'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--oak-dark);letter-spacing:0.12em;">富士見中高附属病院 看護実習</div>'
      + '<h3 style="margin:4px 0 8px;font-size:21px;font-weight:900;color:#462e18;letter-spacing:0.08em;">ホメオスタシス実習 修了証</h3>'
      + '<div id="certClassPreview" class="cert-class-line">' + esc(state.internClass || '') + '</div>'
      + '<div class="cert-name-line" id="certNamePreview">' + esc(state.internName || '（おなまえを入力）') + ' 殿</div>'
      + '<p class="cert-lead">'
      + 'あなたは高校生物基礎「体内環境と恒常性」（プリント No.1〜No.7：体液・血液凝固・血管と心臓・体液の循環・酸素解離曲線・腎臓・クリアランス計算）の看護実習に取り組み、その知識を修得したことをここに証します。'
      + '</p>'
      + '<div class="cert-record-panel">'
      + '<div class="cert-subhead">📋 実習記録サマリー</div>'
      + '<div class="cert-stats-grid">'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">実習生称号</span><strong class="cert-stat-v">' + esc(getInternTitle()) + '</strong></div>'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">実習日数 / 回数</span><strong class="cert-stat-v">' + summary.studyDaysCount + '日 / ' + summary.totalSessions + '回</strong></div>'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">累計正解（正答率）</span><strong class="cert-stat-v">' + summary.totalCorrect + '/' + summary.totalAnswered + '問 (' + summary.accuracy + '%)</strong></div>'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">総合臨床試験</span><strong class="cert-stat-v">' + esc(examText) + '</strong></div>'
      + '</div>'
      + '<div class="cert-subhead" style="margin-top:8px;">🏥 7診療科（クリア ' + summary.clearedDepts + ' / 7 科）</div>'
      + '<div class="cert-dept-grid">' + certDeptsHtml + '</div>'
      + '<div class="cert-activity-strip">'
      + '<span>🩺 臨床症例：<strong>' + summary.clinicCleared + '/' + summary.clinicTotal + '</strong></span>'
      + '<span>🩸 パトロール：<strong>' + (state.patrolBestScore || 0) + 'pt</strong></span>'
      + '<span>🫀 循環レース：<strong>' + (state.raceBestScore || 0) + 'pt (' + (state.raceBestLaps || 0) + '周)</strong></span>'
      + '<span>🫘 腎臓・仕分けの達人：<strong>' + (state.kidneyBestScore || 0) + 'pt</strong></span>'
      + '<span>🧩 血液凝固：<strong>' + (state.coagBestScore || 0) + 'pt (フィブリン' + (state.coagBestClots || 0) + ')</strong></span>'
      + '<span>🃏 道場：<strong>' + (counts.dojo || 0) + '回</strong></span>'
      + '<span>🥋 瓦割り最高：<strong>' + (state.dojoKawaraBest || 0) + '枚</strong></span>'
      + '</div>'
      + recentHtml
      + '</div>'
      + '<div class="cert-footer-sign">'
      + '<div class="avatar-medallion avatar-medallion-sm">' + window.FujimiAvatar.render(78, { moodOverride: 'sparkle' }) + '</div>'
      + window.FujimiArt.getFujijikaHTML('celebrate', 78)
      + '<div style="text-align:left;">'
      + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">発行日：' + dateStr + '</div>'
      + '<div style="font-size:14px;font-weight:900;color:#462e18;">富士見中高附属病院 指導医</div>'
      + '<div style="font-size:17px;font-weight:900;color:var(--coral-dark);">ふじじか先生</div>'
      + '</div>'
      + '<div class="cert-stamp"><span>ふじじか</span><span>先生印</span></div>'
      + '</div>'
      + '</div>'
      + (window.FujimiReport && window.FujimiReport.isConfigured && window.FujimiReport.isConfigured()
        ? '<div class="cert-sync-strip no-print">'
          + '<span id="certSyncStatus">☁️ 先生への自動送信：有効（最終送信：' + esc(window.FujimiReport.getLastSentAt() || 'プレイ後に自動送信') + '）</span>'
          + '<button type="button" class="btn btn-sky btn-sm" id="certManualSendBtn" onclick="sendReportManually()">📤 今すぐ先生へ送信</button>'
          + '</div>'
        : '')
      + '<div class="no-print" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
      + '<button class="btn btn-cream btn-sm" onclick="event.stopPropagation();openProfileModal({ required: false, onSaved: openCertificate })">🪪 学年・組・名前を変更</button>'
      + '<button class="btn btn-cream btn-sm" onclick="event.stopPropagation();openPlayLog(\'all\')">📋 詳しい実習記録を見る</button>'
      + '</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
      + '<button class="btn btn-sky" onclick="printCertificate()">🖨 印刷 ／ PDF保存</button>'
      + '<button class="btn btn-cream" onclick="closeCustomModal()">とじる</button>'
      + '</div></div>';
    body.scrollTop = 0;
    document.getElementById('customModal').classList.add('open');
    syncPrintBodyClasses();
  }

  function syncPrintBodyClasses() {
    if (!document.body) return;
    const modal = document.getElementById('customModal');
    const isOpen = !!(modal && modal.classList.contains('open'));
    const hasCert = isOpen && !!document.getElementById('certPrintArea');
    document.body.classList.toggle('is-modal-open', isOpen);
    document.body.classList.toggle('is-cert-open', hasCert);
  }

  function printCertificate() {
    syncPrintBodyClasses();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      try { document.activeElement.blur(); } catch (e) {}
    }
    try { window.scrollTo(0, 0); } catch (e) {}
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () { window.print(); });
    } else {
      window.print();
    }
  }

  function updateInternName(val) {
    state.internName = val;
    saveState();
    const el = document.getElementById('certNamePreview');
    if (el) el.textContent = (val.trim() || '（おなまえを入力）') + ' 殿';
    if (currentView === 'lobby') renderLobby();
  }

  function updateInternClass(val) {
    state.internClass = val;
    saveState();
    const el = document.getElementById('certClassPreview');
    if (el) el.textContent = val.trim();
    if (currentView === 'lobby') renderLobby();
  }

  function sendReportManually() {
    if (!window.FujimiReport || !window.FujimiReport.sendNow) return;
    const btn = document.getElementById('certManualSendBtn');
    const stEl = document.getElementById('certSyncStatus');
    if (btn) { btn.disabled = true; btn.textContent = '送信中…'; }
    window.FujimiReport.sendNow('manual', { force: true }).then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = '📤 今すぐ先生へ送信'; }
      if (res && res.sent) {
        if (window.playTone) window.playTone('ok');
        if (stEl) stEl.textContent = '✅ 先生へ学習状況を送信しました！（' + (window.FujimiReport.getLastSentAt() || 'たった今') + '）';
      } else {
        if (window.playTone) window.playTone('ng');
        if (stEl) stEl.textContent = '⚠️ 送信できませんでした。ネットワーク接続を確認してもう一度お試しください。';
      }
    });
  }

  function openSaveManager(statusMsg, isErr) {
    if (window.playTone) window.playTone('tap');
    const code = encodeSaveCode();
    const body = document.getElementById('customModalBody');
    if (!body) return;

    const statusHtml = statusMsg
      ? '<div class="explain-box ' + (isErr ? 'ng' : 'ok') + '" style="margin:0 0 12px;padding:10px 12px;font-size:13px;font-weight:900;">' + esc(statusMsg) + '</div>'
      : '';

    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">💾 セーブデータ管理 ＆ 引き継ぎコード</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + statusHtml
      + '<div class="memo-box" style="margin-top:0;margin-bottom:14px;">'
      + '📱 <strong>iPadでのデータ保存ポイント（自動保存：' + esc(formatSavedTime(state.lastSavedAt)) + '）</strong><br>'
      + '・このアプリ専用の保存領域（免疫ゲームとは別枠）へ<strong>自動保存</strong>されます。<br>'
      + '・別ブラウザ（Safari ⇔ Chrome）へ移るときやバックアップには、下の引き継ぎコード（<code>FUJIMI_HM1-...</code>）をメモアプリ等へコピーしておくと安心です！'
      + '</div>'
      + '<div class="save-section">'
      + '<h3 style="margin:0 0 6px;font-size:14.5px;font-weight:900;color:var(--oak-dark);">📤 1. 現在のデータをバックアップ（書き出し）</h3>'
      + '<textarea id="saveCodeExport" class="save-textarea" readonly rows="3">' + esc(code) + '</textarea>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:8px;">'
      + '<button class="btn btn-sky btn-sm" onclick="copySaveCode()">📋 セーブコードをコピー</button>'
      + '</div></div>'
      + '<div class="save-section" style="margin-top:14px;">'
      + '<h3 style="margin:0 0 6px;font-size:14.5px;font-weight:900;color:var(--oak-dark);">📥 2. 引き継ぎコードから復元（読み込み）</h3>'
      + '<textarea id="saveCodeImport" class="save-textarea" rows="3" placeholder="ここに FUJIMI_HM1-... から始まる引き継ぎコードを貼り付けてください"></textarea>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">'
      + '<button class="btn btn-coral btn-sm" onclick="applySaveCode()">📥 このコードでデータを復元する</button>'
      + '</div></div>';
    document.getElementById('customModal').classList.add('open');
    syncPrintBodyClasses();
  }

  function copySaveCode() {
    const ta = document.getElementById('saveCodeExport');
    if (!ta) return;
    const val = ta.value;
    const onDone = function () {
      if (window.playTone) window.playTone('ok');
      openSaveManager('✅ セーブコードをコピーしました！メモアプリ等に貼り付けて保管できます。', false);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(onDone).catch(function () {
        ta.focus(); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        onDone();
      });
    } else {
      ta.focus(); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      onDone();
    }
  }

  function applySaveCode() {
    const ta = document.getElementById('saveCodeImport');
    if (!ta) return;
    try {
      const parsed = decodeSaveCode(ta.value);
      if (!parsed) {
        if (window.playTone) window.playTone('ng');
        openSaveManager('❌ 正しい引き継ぎコードではありません（FUJIMI_HM1-... の全文を貼り付けてください）。', true);
        return;
      }
      Object.assign(state, parsed);
      sanitizeState();
      saveState();
      if (window.playTone) window.playTone('fanfare');
      if (currentView === 'lobby') renderLobby();
      openSaveManager('🎉 セーブデータを復元しました！（所持 ' + state.coins + ' HM ／ 累計正解 ' + state.totalCorrect + ' 問）', false);
    } catch (e) {
      if (window.playTone) window.playTone('ng');
      openSaveManager('❌ コードの読み込みに失敗しました。文字が途中で切れていないか確認してください。', true);
    }
  }

  function confirmResetProgress() {
    if (window.playTone) window.playTone('tap');
    const body = document.getElementById('customModalBody');
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">⚠️ 実習記録の初期化</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<p style="font-size:14px;font-weight:800;color:var(--ink);margin:8px 0 18px;">ホメオスタシス実習の記録・各科ランク・ミニゲームハイスコア・図鑑・医療装備をすべてリセットして最初からやり直しますか？（※免疫ゲームのセーブデータには影響しません）</p>'
      + '<div style="display:flex;justify-content:flex-end;gap:10px;">'
      + '<button class="btn btn-cream" onclick="closeCustomModal()">キャンセル</button>'
      + '<button class="btn btn-coral" onclick="doResetProgress()">リセットする</button>'
      + '</div>';
    document.getElementById('customModal').classList.add('open');
    syncPrintBodyClasses();
  }

  function doResetProgress() {
    Object.assign(state, {
      deptBest: {}, deptStats: {}, wrongIds: [], solvedQIds: {}, totalAnswered: 0, totalCorrect: 0,
      examBest: null, internGrade: '', internClassNum: '', internAttendNo: '',
      internName: '', internClass: '', coins: 200, cards: {}, partnerId: null,
      gears: window.FujimiAvatar.getDefaultGearsOwned(),
      equipped: window.FujimiAvatar.getDefaultEquipped(),
      avatarStyle: { ear: 'pink', face: 'smile' },
      patrolBestScore: 0, raceBestScore: 0, raceBestLaps: 0, kidneyBestScore: 0,
      coagBestScore: 0, coagBestClots: 0, dojoKawaraBest: 0,
      clinicBest: {}, history: [], studyDays: [], playCounts: {}
    });
    saveState();
    profileModalLocked = false;
    closeCustomModal(true);
    goLobby();
    if (!hasCompleteProfile()) {
      openProfileModal({ required: true });
    }
  }

  function closeCustomModal(force) {
    const isHoursClosed = !!(window.FujimiHours && window.FujimiHours.isClosedActive && window.FujimiHours.isClosedActive());
    if (profileModalLocked && !force && !isHoursClosed) return;
    if (isHoursClosed || force) profileModalLocked = false;
    const modal = document.getElementById('customModal');
    if (modal) modal.classList.remove('open');
    syncPrintBodyClasses();
  }

  // ==================== Opening Movie Overlay ====================
  let openingActive = false;
  let openingResumeBgm = false;
  let openingUserInteracted = false;
  let openingKeyHandler = null;

  function formatVideoSec(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : String(r));
  }

  function updateOpeningSoundUI(video) {
    const prompt = document.getElementById('openingSoundPrompt');
    const muteBtn = document.getElementById('openingMuteBtn');
    if (!video) return;
    const isMuted = !!video.muted;
    if (prompt) {
      if (isMuted) prompt.classList.remove('hidden');
      else prompt.classList.add('hidden');
    }
    if (muteBtn) {
      muteBtn.textContent = isMuted ? '🔇 音声OFF（タップでON）' : '🔊 音声ON';
    }
  }

  function openOpeningMovie(startUnmuted) {
    const existing = document.getElementById('openingMovieOverlay');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    if (openingKeyHandler) {
      window.removeEventListener('keydown', openingKeyHandler);
      openingKeyHandler = null;
    }

    openingActive = true;
    openingUserInteracted = !!startUnmuted;
    openingResumeBgm = !!startUnmuted;
    if (startUnmuted && window.FujimiAudio) window.FujimiAudio.stopBgm();

    const ov = document.createElement('div');
    ov.id = 'openingMovieOverlay';
    ov.className = 'opening-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'オープニングムービー');
    ov.innerHTML = ''
      + '<div class="opening-shell">'
      + '<div class="opening-top-bar">'
      + '<div class="opening-header">🏥 富士見中高附属病院 看護実習 〜ホメオスタシスの不思議なしくみ〜</div>'
      + '<button type="button" id="openingSoundPrompt" class="opening-sound-prompt' + (startUnmuted ? ' hidden' : '') + '">🔊 タップして音声ON</button>'
      + '</div>'
      + '<div class="opening-stage" id="openingStage">'
      + '<video id="openingVideo" class="opening-video" src="assets/video/opening.mp4?v=4" playsinline webkit-playsinline autoplay ' + (startUnmuted ? '' : 'muted ') + 'preload="auto"></video>'
      + '<div class="opening-progress-track"><div id="openingProgressBar" class="opening-progress-bar"></div></div>'
      + '</div>'
      + '<div class="opening-controls">'
      + '<div class="opening-controls-left">'
      + '<button type="button" class="btn btn-cream btn-sm" id="openingMuteBtn">' + (startUnmuted ? '🔊 音声ON' : '🔇 音声OFF（タップでON）') + '</button>'
      + '<button type="button" class="btn btn-cream btn-sm" id="openingRestartBtn">↺ 最初から</button>'
      + '<span class="opening-time" id="openingTimeLabel">0:00 / 0:20</span>'
      + '</div>'
      + '<button type="button" class="btn btn-coral btn-sm" id="openingSkipBtn">⏭ スキップして実習を始める →</button>'
      + '</div>'
      + '</div>';

    document.body.appendChild(ov);

    const video = document.getElementById('openingVideo');
    const stage = document.getElementById('openingStage');
    const promptBtn = document.getElementById('openingSoundPrompt');
    const muteBtn = document.getElementById('openingMuteBtn');
    const restartBtn = document.getElementById('openingRestartBtn');
    const skipBtn = document.getElementById('openingSkipBtn');
    const progressBar = document.getElementById('openingProgressBar');
    const timeLabel = document.getElementById('openingTimeLabel');

    if (!video) { closeOpeningMovie(false); return; }

    video.muted = !startUnmuted;
    video.volume = 0.85;

    const enableSound = function () {
      openingUserInteracted = true;
      video.muted = false;
      video.volume = 0.85;
      if (video.paused) video.play().catch(function () {});
      updateOpeningSoundUI(video);
    };
    const toggleMute = function () {
      openingUserInteracted = true;
      video.muted = !video.muted;
      if (!video.muted) video.volume = 0.85;
      if (video.paused) video.play().catch(function () {});
      updateOpeningSoundUI(video);
    };

    if (promptBtn) promptBtn.addEventListener('click', function (e) { e.stopPropagation(); enableSound(); });
    if (stage) stage.addEventListener('click', function () {
      if (video.muted) enableSound();
      else if (video.paused) video.play().catch(function () {});
    });
    if (muteBtn) muteBtn.addEventListener('click', toggleMute);
    if (restartBtn) restartBtn.addEventListener('click', function () {
      openingUserInteracted = true;
      try { video.currentTime = 0; } catch (e) {}
      video.muted = false;
      video.volume = 0.85;
      video.play().catch(function () {});
      updateOpeningSoundUI(video);
    });
    if (skipBtn) skipBtn.addEventListener('click', function () { closeOpeningMovie(true); });

    video.addEventListener('timeupdate', function () {
      const dur = (isFinite(video.duration) && video.duration > 0) ? video.duration : 20;
      const pct = Math.max(0, Math.min(100, (video.currentTime / dur) * 100));
      if (progressBar) progressBar.style.width = pct.toFixed(1) + '%';
      if (timeLabel) timeLabel.textContent = formatVideoSec(video.currentTime) + ' / ' + formatVideoSec(dur);
    });
    video.addEventListener('ended', function () { closeOpeningMovie(false); });
    video.addEventListener('error', function () { closeOpeningMovie(false); });

    openingKeyHandler = function (e) { if (e.key === 'Escape') closeOpeningMovie(true); };
    window.addEventListener('keydown', openingKeyHandler);

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        video.muted = true;
        updateOpeningSoundUI(video);
        video.play().catch(function () {});
      });
    }
    updateOpeningSoundUI(video);
  }

  function closeOpeningMovie(fromUserGesture) {
    if (!openingActive) return;
    openingActive = false;
    if (openingKeyHandler) {
      window.removeEventListener('keydown', openingKeyHandler);
      openingKeyHandler = null;
    }

    const ov = document.getElementById('openingMovieOverlay');
    const video = document.getElementById('openingVideo');
    if (video) { try { video.pause(); } catch (e) {} }

    const shouldStartBgm = fromUserGesture || openingResumeBgm || openingUserInteracted;
    openingResumeBgm = false;

    if (ov) {
      ov.classList.add('is-closing');
      setTimeout(function () {
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
      }, 420);
    }

    if (shouldStartBgm && window.FujimiAudio) {
      window.FujimiAudio.unlockOnFirstGesture();
      window.FujimiAudio.playSceneBgm('lobby');
    }

    // 初回アクセス時（未登録）は、OPムービー終了後に学年・組・実習生名登録画面を自動表示！
    const isClosed = !!(window.FujimiHours && window.FujimiHours.isClosedActive && window.FujimiHours.isClosedActive());
    if (!isClosed && !hasCompleteProfile()) {
      setTimeout(function () {
        const stillClosed = !!(window.FujimiHours && window.FujimiHours.isClosedActive && window.FujimiHours.isClosedActive());
        if (!stillClosed && !hasCompleteProfile()) {
          openProfileModal({ required: true });
        }
      }, 260);
    }
  }

  let initialized = false;
  let appStarted = false;

  function startIfDeferred() {
    if (appStarted) return;
    appStarted = true;
    renderLobby();
    openOpeningMovie(false);
  }

  function initApp() {
    if (initialized) return;
    initialized = true;
    try {
      const hbModal = document.getElementById('handbookModal');
      if (hbModal) {
        let hbDownBg = false;
        hbModal.addEventListener('pointerdown', function (e) { hbDownBg = (e.target.id === 'handbookModal'); });
        hbModal.addEventListener('click', function (e) { if (hbDownBg && e.target.id === 'handbookModal') closeHandbook(); hbDownBg = false; });
      }
      const cModal = document.getElementById('customModal');
      if (cModal) {
        let cDownBg = false;
        cModal.addEventListener('pointerdown', function (e) { cDownBg = (e.target.id === 'customModal'); });
        cModal.addEventListener('click', function (e) { if (cDownBg && e.target.id === 'customModal') closeCustomModal(); cDownBg = false; });
      }

      loadState();

      const unlock = function () {
        if (openingActive) return;
        if (window.FujimiHours && window.FujimiHours.isClosedActive && window.FujimiHours.isClosedActive()) return;
        if (window.FujimiAudio) window.FujimiAudio.unlockOnFirstGesture();
      };
      document.addEventListener('pointerdown', unlock, { passive: true });
      document.addEventListener('keydown', unlock, { passive: true });
      window.addEventListener('beforeprint', syncPrintBodyClasses);

      // 営業時間（毎日 6:00〜19:30 JST）をサーバー時刻で確認してから起動！
      if (window.FujimiHours && window.FujimiHours.init) {
        window.FujimiHours.init().then(function (res) {
          if (res && res.open) {
            startIfDeferred();
          }
        });
      } else {
        startIfDeferred();
      }
    } catch (err) {
      const app = document.getElementById('app');
      if (app) app.innerHTML = '<div class="chart-card">初期化エラーが発生しました: ' + esc(err.message) + '</div>';
    }
  }

  window.FujimiApp = {
    state: state,
    saveState: saveState,
    addCoins: addCoins,
    recordDeptStat: recordDeptStat,
    logActivity: logActivity,
    getSummaryStats: getSummaryStats,
    getInternTitle: getInternTitle,
    hasCompleteProfile: hasCompleteProfile,
    openProfileModal: openProfileModal,
    getPartnerCard: getPartnerCard,
    renderLobby: renderLobby,
    startIfDeferred: startIfDeferred,
    isLobby: function () { return currentView === 'lobby'; },
    isClinicUnlocked: isClinicUnlocked,
    stopOtherModes: stopOtherModes,
    enterDept: enterDept,
    enterReview: enterReview,
    enterExam: enterExam,
    enterPatrol: enterPatrol,
    enterRace: enterRace,
    enterKidney: enterKidney,
    enterCoag: enterCoag,
    enterDojo: enterDojo,
    enterClinic: enterClinic
  };

  window.goLobby = goLobby;
  window.openHandbook = openHandbook;
  window.closeHandbook = closeHandbook;
  window.renderHandbookTab = renderHandbookTab;
  window.openPlayLog = openPlayLog;
  window.openCertificate = openCertificate;
  window.printCertificate = printCertificate;
  window.openSaveManager = openSaveManager;
  window.copySaveCode = copySaveCode;
  window.applySaveCode = applySaveCode;
  window.updateInternName = updateInternName;
  window.updateInternClass = updateInternClass;
  window.openProfileModal = openProfileModal;
  window.submitProfileForm = submitProfileForm;
  window.sendReportManually = sendReportManually;
  window.confirmResetProgress = confirmResetProgress;
  window.doResetProgress = doResetProgress;
  window.closeCustomModal = closeCustomModal;
  window.openOpeningMovie = openOpeningMovie;
  window.closeOpeningMovie = closeOpeningMovie;
  window.openGachaModal = function () { if (window.FujimiGacha) window.FujimiGacha.open(); };

  window.addEventListener('DOMContentLoaded', initApp);
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initApp();
  }
})();
