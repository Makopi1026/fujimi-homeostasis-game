// ============================================================================
// Battle RPG（全7科ステージ固有背景・4択／並び替え／数値直接入力＋内蔵電卓・緊急蘇生）
// ============================================================================
(function () {
  'use strict';

  let session = null;
  let keyHandler = null;

  // 全7科それぞれの固有演出・特殊効果プロファイル
  const DEPT_GIMMICKS = {
    1: {
      icon: '💧',
      name: '浸透圧ウェーブ＆体液循環',
      short: '体液バランス度',
      hint: '3問正解ごとに鎖骨下静脈合流（攻撃+30 ＆ バイタル減少時は❤️+1回復）',
      tone: 'deptFx1',
      accent: '#0284c7',
      verb: '浸透圧ウェーブ'
    },
    2: {
      icon: '🕸️',
      name: 'フィブリン拘束ネット',
      short: '凝固カスケード網',
      hint: '3連続正解ごとにフィブリン防御バリア（🩹+1・上限2）を獲得！',
      tone: 'deptFx2',
      accent: '#c95550',
      verb: 'フィブリン網展開'
    },
    3: {
      icon: '💓',
      name: '洞房結節ECGパルス',
      short: '心拍出力 BPM',
      hint: '正解で心拍出力UP！100 BPM以上で「心室収縮ブースト（攻撃+25%）」発動！',
      tone: 'deptFx3',
      accent: '#e11d48',
      verb: '洞房結節パルス'
    },
    4: {
      icon: '🚀',
      name: '動脈血・静脈血ツインターボ',
      short: '全身循環ルート',
      hint: '1問ごとに全身の臓器を踏破！3臓器通過ごとに循環ボーナス +6 HM！',
      tone: 'deptFx4',
      accent: '#7c3aed',
      verb: 'ツインターボ血流'
    },
    5: {
      icon: '🫧',
      name: 'O₂オキシヘモグロビン・スプラッシュ',
      short: '酸素飽和度 SpO₂',
      hint: 'SpO₂ 95%以上で「酸素フル供給」発動（攻撃+20% ＆ 毎回+3 HM）！',
      tone: 'deptFx5',
      accent: '#059669',
      verb: 'O₂スプラッシュ'
    },
    6: {
      icon: '✨',
      name: 'ネフロン浄化シャワー',
      short: '原尿ろ過量（目標180L）',
      hint: '1問正解で原尿+15Lろ過！45Lごと（3問ごと）に腎浄化ボーナス +8 HM！',
      tone: 'deptFx6',
      accent: '#d97706',
      verb: 'ネフロン浄化'
    },
    7: {
      icon: '💎',
      name: 'クリアランス結晶バースト【ポイント2倍】',
      short: 'イヌリン濃縮倍率（最大120倍）',
      hint: '難関計算ステージ限定！獲得ポイント＆HMが常時2倍（×2.0）＆クリア報酬も2倍！',
      tone: 'deptFx7',
      accent: '#0f766e',
      verb: 'クリアランス結晶×2倍',
      doublePoints: true
    }
  };

  // 第4科：全身循環12臓器チェックポイント
  const CIRC_STOPS = [
    '右心室', '肺動脈', '肺胞毛細血管', '肺静脈',
    '左心房', '左心室', '大動脈', '腸・肝門脈',
    '肝臓', '腎動脈', '腎臓', '大静脈→右心房'
  ];

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function calcRank(score, total) {
    const r = total > 0 ? score / total : 0;
    if (r >= 0.9) return 'S';
    if (r >= 0.75) return 'A';
    if (r >= 0.55) return 'B';
    return 'C';
  }

  function normalizeAnswer(str) {
    return String(str == null ? '' : str)
      .replace(/[０-９Ａ-Ｚａ-ｚ]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      })
      .replace(/[．。]/g, '.')
      .replace(/[％]/g, '%')
      .replace(/[，,]/g, '')
      .replace(/\s+/g, '')
      .trim()
      .toLowerCase();
  }

  function checkInputMatch(rawInput, q) {
    const norm = normalizeAnswer(rawInput);
    if (!norm) return false;
    const accepts = Array.isArray(q.accept) ? q.accept : [String(q.answer || '')];
    for (let i = 0; i < accepts.length; i++) {
      const target = normalizeAnswer(accepts[i]);
      if (norm === target) return true;
      if (q.inputMode === 'number') {
        const uNum = parseFloat(norm);
        const tNum = parseFloat(target);
        if (!isNaN(uNum) && !isNaN(tNum) && Math.abs(uNum - tNum) < 1e-6) {
          // Ensure user didn't type arbitrary junk text after digits other than the expected unit
          const stripped = norm.replace(/^[+-]?\d+(\.\d+)?/, '');
          const unitNorm = normalizeAnswer(q.unit || '');
          if (stripped === '' || stripped === unitNorm) return true;
        }
      }
    }
    return false;
  }

  function getPartnerEffect() {
    const partner = window.FujimiApp ? window.FujimiApp.getPartnerCard() : null;
    const eff = window.FujimiAvatar
      ? window.FujimiAvatar.getCombinedBonuses()
      : ((partner && partner.effect) ? partner.effect : {});
    return {
      card: partner,
      eff: eff
    };
  }

  function buildSafeHint(q) {
    if (q.hintText) {
      return 'ふじじかヒント（' + q.tag + '）：' + q.hintText;
    }
    if (q.type === 'order') {
      return 'ヒント：最初は「' + q.items[0].slice(0, 18) + '…」から始まる流れを探してみよう！';
    }
    if (q.type === 'input') {
      const unitMsg = q.unit ? ('（単位は「' + q.unit + '」だよ）') : '';
      return 'ふじじかヒント（' + q.tag + '）：単位換算と公式を落ち着いて確認しよう！' + unitMsg;
    }
    let text = q.explain || '';
    if (q.choices && q.choices[q.answer]) {
      const ans = q.choices[q.answer];
      const core = ans.split(/[（(／・]/)[0].trim();
      if (core.length >= 2 && core.length <= 14) {
        text = text.split(core).join('【〇〇】');
      }
    }
    return 'ふじじかヒント（' + q.tag + '）：' + text.slice(0, 72) + (text.length > 72 ? '…' : '');
  }

  function getExcelChoiceQuestions(filterFn) {
    if (!Array.isArray(window.EXCEL_CARDS)) return [];
    return window.EXCEL_CARDS.filter(function (c) {
      if (c.format !== '単語・語句' || !Array.isArray(c.distractors) || c.distractors.length < 3) return false;
      return filterFn ? filterFn(c) : true;
    }).map(function (c) {
      return {
        id: c.id,
        dept: c.dept,
        diff: c.diff || (c.examLevel ? 3 : (c.essential ? 1 : 2)),
        type: 'choice',
        tag: (c.examLevel ? '入試 ' : '') + c.printLabel,
        q: c.q,
        choices: [c.a, c.distractors[0], c.distractors[1], c.distractors[2]],
        answer: 0,
        explain: c.explain || ('正解は【' + c.a + '】です。')
      };
    });
  }

  function clearSessionTimers() {
    if (session && session.timerId) {
      clearInterval(session.timerId);
      session.timerId = null;
    }
    if (session && session.autoNextId) {
      clearTimeout(session.autoNextId);
      session.autoNextId = null;
    }
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function cleanup() {
    clearSessionTimers();
    session = null;
  }

  function isActive() {
    return !!session;
  }

  function startDepartment(deptId) {
    const dept = window.DEPARTMENTS.find(function (d) { return d.id === deptId; });
    if (!dept) return;
    const all = window.QUESTIONS.filter(function (q) { return q.dept === deptId; });
    if (all.length === 0) return;

    // 各科20問プールから1回12問をスマート選出（要再診 → 未習得 → 既習の順で優先し、毎回新鮮に！）
    const DEPT_RUN_SIZE = 12;
    let list = all;
    if (all.length > DEPT_RUN_SIZE) {
      const state = (window.FujimiApp && window.FujimiApp.state) ? window.FujimiApp.state : { wrongIds: [], solvedQIds: {} };
      const wrongSet = {};
      (state.wrongIds || []).forEach(function (id) { wrongSet[id] = true; });
      const solvedMap = state.solvedQIds || {};

      const wrongPool = shuffle(all.filter(function (q) { return !!wrongSet[q.id]; }));
      const unsolvedPool = shuffle(all.filter(function (q) { return !wrongSet[q.id] && !solvedMap[q.id]; }));
      const solvedPool = shuffle(all.filter(function (q) { return !wrongSet[q.id] && !!solvedMap[q.id]; }));

      const picked = wrongPool.concat(unsolvedPool).concat(solvedPool).slice(0, DEPT_RUN_SIZE);
      // 選んだ12問を基礎(1)→標準(2)→応用入試(3)の順に並べ替えてテンポよく出題！
      const d1 = shuffle(picked.filter(function (q) { return (q.diff || 1) === 1; }));
      const d2 = shuffle(picked.filter(function (q) { return (q.diff || 1) === 2; }));
      const d3 = shuffle(picked.filter(function (q) { return (q.diff || 1) >= 3; }));
      list = d1.concat(d2).concat(d3);
    }

    if (window.playTone) window.playTone('tap');
    startSession({
      mode: 'dept',
      deptId: deptId,
      stageBg: dept.stageBg || '',
      bossKey: deptId,
      bgmScene: 'battle',
      title: dept.name,
      subtitle: dept.no + ' ／ ' + dept.subtitle,
      questions: list,
      skills: { fifty: 2, hint: 2, heal: 1 }
    });
  }

  function startReview() {
    const state = window.FujimiApp.state;
    const excelMap = {};
    getExcelChoiceQuestions().forEach(function (q) { excelMap[q.id] = q; });
    const list = [];
    state.wrongIds.forEach(function (id) {
      const found = window.QUESTIONS.find(function (q) { return q.id === id; }) || excelMap[id];
      if (found) list.push(found);
    });
    if (list.length === 0) return;
    if (window.playTone) window.playTone('tap');
    startSession({
      mode: 'review',
      deptId: null,
      stageBg: '',
      bossKey: 'review',
      bgmScene: 'battle',
      title: '🩹 要再診カルテ（弱点克服）',
      subtitle: '正解するとカルテから完治します！',
      questions: shuffle(list),
      skills: { fifty: 2, hint: 2, heal: 1 }
    });
  }

  function startExam() {
    // 7科すべてから均等＋ランダムで全15問（入力・計算問題も含まれる！）
    const perDept = [];
    for (let d = 1; d <= 7; d++) {
      const pool = shuffle(window.QUESTIONS.filter(function (q) { return q.dept === d; }));
      if (pool[0]) perDept.push(pool[0]);
      if (pool[1]) perDept.push(pool[1]);
    }
    const usedIds = {};
    perDept.forEach(function (q) { usedIds[q.id] = true; });
    const extras = shuffle(window.QUESTIONS.filter(function (q) { return !usedIds[q.id]; }));
    const list = shuffle(perDept.concat(extras.slice(0, Math.max(0, 15 - perDept.length)))).slice(0, 15);
    if (window.playTone) window.playTone('fanfare');
    startSession({
      mode: 'exam',
      deptId: null,
      stageBg: '',
      bossKey: 'exam',
      bgmScene: 'boss',
      title: '🎓 総合臨床試験（全7科15問）',
      subtitle: '最終ボス「ホメオスタシス崩壊体 Ω」を撃破せよ！（80%以上で合格）',
      questions: list,
      skills: { fifty: 1, hint: 2, heal: 1 }
    });
  }

  function startSession(cfg) {
    clearSessionTimers();
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) {
      window.FujimiApp.stopOtherModes('battle');
    }
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm(cfg.bgmScene || 'battle');

    const pInfo = getPartnerEffect();
    const eff = pInfo.eff;
    const totalQ = cfg.questions.length;
    const baseMaxHearts = 5 + (eff.extraMaxHeart || 0);

    session = {
      mode: cfg.mode,
      deptId: cfg.deptId,
      isDoublePointDept: cfg.mode === 'dept' && cfg.deptId === 7,
      deptCoinMult: (cfg.mode === 'dept' && cfg.deptId === 7) ? 2 : 1,
      stageBg: cfg.stageBg || '',
      bossKey: cfg.bossKey,
      bgmScene: cfg.bgmScene || 'battle',
      title: cfg.title,
      subtitle: cfg.subtitle,
      questions: cfg.questions,
      idx: 0,
      score: 0,
      battlePoints: 0,
      answeredCount: 0,
      combo: 0,
      maxCombo: 0,
      coinsEarned: 0,
      hearts: baseMaxHearts,
      maxHearts: baseMaxHearts,
      tookDamage: false,
      shieldLeft: eff.shieldCount || 0,
      reviveUsed: false,
      inRevive: false,
      reviveQ: null,
      failedOut: false,
      bossPhase2: false,
      enemyMaxHp: Math.max(100, totalQ * 100),
      enemyHp: Math.max(100, totalQ * 100),
      skills: {
        fifty: (cfg.skills.fifty || 0) + (eff.extraFifty || 0),
        hint: (cfg.skills.hint || 0) + (eff.extraHint || 0),
        heal: (cfg.skills.heal || 0) + (eff.extraHeal || 0)
      },
      deptState: {
        correctHits: 0,
        healsUsed: 0,
        bpm: 72,
        spo2: 88,
        filtrateL: 0,
        inulinX: 0
      },
      timerId: null,
      autoNextId: null,
      finished: false,
      current: null,
      lastEffect: null
    };

    prepareQuestionState();
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    keyHandler = function (e) {
      if (!session || session.finished) return;
      if (document.querySelector('.modal-backdrop.open')) return;
      const tag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

      if (session.inRevive && session.reviveQ) {
        if (!session.reviveQ.answered && !isTyping && ['1', '2', '3', '4'].indexOf(e.key) !== -1) {
          answerRevive(parseInt(e.key, 10) - 1);
        }
        return;
      }
      const cur = session.current;
      if (!cur) return;
      if (!cur.answered && cur.q.type === 'choice' && !isTyping && ['1', '2', '3', '4'].indexOf(e.key) !== -1) {
        const idx = parseInt(e.key, 10) - 1;
        if (cur.eliminated.indexOf(idx) === -1) answerChoice(idx);
      } else if (cur.answered && !isTyping && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        nextQuestion();
      }
    };
    window.addEventListener('keydown', keyHandler);
  }

  function prepareQuestionState() {
    if (!session) return;
    const q = session.questions[session.idx];
    if (!q) return;

    const labId = 'q_' + session.idx + '_' + q.id;
    if (window.FujimiLabs) window.FujimiLabs.resetLabState(labId);

    if (q.type === 'order') {
      const pool = shuffle(q.items.map(function (text, origIdx) { return { text: text, origIdx: origIdx }; }));
      session.current = {
        q: q,
        labId: labId,
        answered: false,
        correct: false,
        pool: pool,
        picked: [],
        hintShown: false,
        eliminated: []
      };
    } else if (q.type === 'input') {
      session.current = {
        q: q,
        labId: labId,
        answered: false,
        correct: false,
        inputVal: '',
        calcOpen: false,
        calcExpr: '',
        calcResult: '',
        hintShown: false,
        eliminated: []
      };
    } else {
      const shuffledChoices = shuffle(q.choices.map(function (text, origIdx) {
        return { text: text, isCorrect: origIdx === q.answer };
      }));
      session.current = {
        q: q,
        labId: labId,
        answered: false,
        correct: false,
        choices: shuffledChoices,
        pickedIdx: -1,
        hintShown: false,
        eliminated: []
      };
    }
  }

  function triggerCodeBlueRevive() {
    session.inRevive = true;
    session.reviveUsed = true;
    if (window.playTone) window.playTone('bossWarn');

    const pool = getExcelChoiceQuestions(function (c) { return c.essential && c.diff === 1; });
    const fallbackPool = window.QUESTIONS.filter(function (q) { return q.type === 'choice' && !q.visual; });
    const list = pool.length > 0 ? pool : fallbackPool;
    const q = list[Math.floor(Math.random() * list.length)];
    const choices = shuffle(q.choices.map(function (text, idx) {
      return { text: text, isCorrect: idx === q.answer };
    }));
    session.reviveQ = { q: q, choices: choices, answered: false, correct: false, picked: -1 };
    renderQuizView();
  }

  function answerRevive(choiceIdx) {
    if (!session || !session.inRevive || !session.reviveQ || session.reviveQ.answered) return;
    const rq = session.reviveQ;
    const chosen = rq.choices[choiceIdx];
    if (!chosen) return;
    rq.answered = true;
    rq.picked = choiceIdx;
    rq.correct = chosen.isCorrect;

    if (chosen.isCorrect) {
      session.hearts = 2;
      if (window.playTone) window.playTone('heal');
    } else {
      session.failedOut = true;
      if (window.playTone) window.playTone('ng');
    }
    renderQuizView();
  }

  function finishReviveStep() {
    if (!session || !session.reviveQ) return;
    const ok = session.reviveQ.correct;
    session.inRevive = false;
    session.reviveQ = null;
    if (!ok) {
      finishSession();
      return;
    }
    if (session.idx + 1 >= session.questions.length) {
      finishSession();
      return;
    }
    session.idx += 1;
    session.lastEffect = null;
    prepareQuestionState();
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== 数値・語句直接入力 ＆ 内蔵かんたん電卓 ====================
  function updateInputVal(val) {
    if (!session || !session.current || session.current.answered) return;
    session.current.inputVal = val;
  }

  function submitInput() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    const field = document.getElementById('battleInputField');
    const raw = field ? field.value : cur.inputVal;
    if (!String(raw || '').trim()) {
      if (window.playTone) window.playTone('ng');
      if (field) field.focus();
      return;
    }
    cur.inputVal = raw;
    const isCorrect = checkInputMatch(raw, cur.q);
    cur.answered = true;
    cur.correct = isCorrect;
    recordAnswerOutcome(isCorrect, cur.q);
    renderQuizView();
  }

  function toggleCalc() {
    if (!session || !session.current) return;
    if (window.playTone) window.playTone('tap');
    const field = document.getElementById('battleInputField');
    if (field) session.current.inputVal = field.value;
    session.current.calcOpen = !session.current.calcOpen;
    renderQuizView();
  }

  function safeEvalArithmetic(expr) {
    const cleaned = String(expr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
    if (!cleaned || !/^[0-9+\-*/().]+$/.test(cleaned)) return 'エラー';
    try {
      const fn = new Function('return (' + cleaned + ')');
      const val = fn();
      if (typeof val !== 'number' || !isFinite(val)) return 'エラー';
      return String(Math.round(val * 10000) / 10000);
    } catch (_) {
      return 'エラー';
    }
  }

  function calcPress(token) {
    if (!session || !session.current) return;
    const cur = session.current;
    if (window.playTone) window.playTone('pip');
    if (token === 'C') {
      cur.calcExpr = '';
      cur.calcResult = '';
    } else if (token === 'BS') {
      cur.calcExpr = cur.calcExpr.slice(0, -1);
    } else if (token === '=') {
      const res = safeEvalArithmetic(cur.calcExpr);
      cur.calcResult = res;
      if (res !== 'エラー') cur.calcExpr = res;
    } else {
      if (cur.calcExpr.length < 28) cur.calcExpr += token;
    }
    const disp = document.getElementById('miniCalcExpr');
    const resEl = document.getElementById('miniCalcRes');
    if (disp) disp.textContent = cur.calcExpr || '0';
    if (resEl) resEl.textContent = cur.calcResult ? ('= ' + cur.calcResult) : '';
  }

  function copyCalcToInput() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    const val = cur.calcResult && cur.calcResult !== 'エラー'
      ? cur.calcResult
      : safeEvalArithmetic(cur.calcExpr);
    if (!val || val === 'エラー') return;
    if (window.playTone) window.playTone('ok');
    cur.inputVal = val;
    const field = document.getElementById('battleInputField');
    if (field) {
      field.value = val;
      field.focus();
    }
  }

  function diffBadgeHtml(diff) {
    if (diff === 3) return '<span class="q-pill diff-pill-3">★★★ 応用・じっくり</span>';
    if (diff === 2) return '<span class="q-pill diff-pill-2">★★☆ 標準</span>';
    return '<span class="q-pill diff-pill-1">★☆☆ 基礎</span>';
  }

  // 各科固有の「解答時ビジュアル演出」オーバーレイを生成
  function renderDeptArenaFx(deptId, effect, boss) {
    if (!effect) return '';
    if (effect.kind !== 'enemy') {
      const skillTxt = (boss && boss.skillName) ? ('👾 ' + esc(boss.name) + ' の「' + esc(boss.skillName) + '」!') : '💥 ボスの反撃！';
      return '<div class="dept-fx-layer fx-boss-counter">'
        + '<div class="fx-counter-wave"></div>'
        + '<div class="fx-caption is-ng">' + skillTxt + '</div>'
        + '</div>';
    }

    const d = Number(deptId) || 1;
    const g = DEPT_GIMMICKS[d] || DEPT_GIMMICKS[1];
    const capText = g.icon + ' ' + g.verb + (effect.perkTag ? (' — ' + effect.perkTag) : '!!');
    let body = '';

    if (d === 1) {
      // 第1科：浸透圧ウェーブ＆体液3種（血しょう・組織液・リンパ液）オーブ収束
      body = '<div class="fx-ripple r1"></div><div class="fx-ripple r2"></div><div class="fx-ripple r3"></div>'
        + '<span class="fx-orb o1">🩸 血しょう</span>'
        + '<span class="fx-orb o2">💧 組織液</span>'
        + '<span class="fx-orb o3">🫧 リンパ液</span>';
    } else if (d === 2) {
      // 第2科：フィブリン黄金ネット拘束＆血小板スパーク
      body = '<svg class="fx-fibrin-svg" viewBox="0 0 320 140" preserveAspectRatio="none">'
        + '<g stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round" opacity="0.9">'
        + '<line x1="150" y1="8" x2="310" y2="128"/><line x1="185" y1="6" x2="315" y2="85"/>'
        + '<line x1="155" y1="55" x2="295" y2="135"/><line x1="312" y1="12" x2="160" y2="132"/>'
        + '<line x1="275" y1="6" x2="148" y2="95"/><line x1="315" y1="52" x2="200" y2="136"/>'
        + '</g>'
        + '<g fill="#ef4444" opacity="0.88">'
        + '<circle cx="222" cy="54" r="5"/><circle cx="256" cy="78" r="5.5"/><circle cx="235" cy="96" r="4.5"/><circle cx="272" cy="48" r="4.5"/>'
        + '</g></svg>'
        + '<span class="fx-badge-pop is-gold">🕸️ フィブリン網ロック！</span>';
    } else if (d === 3) {
      // 第3科：洞房結節ECGパルス波形＆ドクン拍動リング
      body = '<svg class="fx-ecg-svg" viewBox="0 0 400 90" preserveAspectRatio="none">'
        + '<polyline class="fx-ecg-line" fill="none" stroke="#f43f5e" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" '
        + 'points="0,52 70,52 92,46 108,52 126,52 138,62 152,10 168,78 182,52 214,52 232,38 252,52 290,52 304,60 318,14 334,74 348,52 400,52"/>'
        + '</svg>'
        + '<div class="fx-heart-ring"></div>';
    } else if (d === 4) {
      // 第4科：動脈血（鮮紅）＆静脈血（青）ツインターボ血流ストリーム
      body = '<svg class="fx-circ-svg" viewBox="0 0 400 130" preserveAspectRatio="none">'
        + '<path class="fx-stream-art" d="M 10,36 C 120,10 240,68 388,34" fill="none" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>'
        + '<path class="fx-stream-ven" d="M 10,94 C 130,118 250,58 388,92" fill="none" stroke="#2563eb" stroke-width="6" stroke-linecap="round"/>'
        + '</svg>'
        + '<span class="fx-speed-tag s1">🔴 動脈血</span><span class="fx-speed-tag s2">🔵 静脈血</span>';
    } else if (d === 5) {
      // 第5科：O₂オキシヘモグロビン酸素泡スプラッシュ＆清浄波
      body = '<div class="fx-o2-flash"></div>'
        + '<span class="fx-o2-bubble b1">O₂</span><span class="fx-o2-bubble b2">O₂</span>'
        + '<span class="fx-o2-bubble b3">HbO₂</span><span class="fx-o2-bubble b4">O₂</span>'
        + '<span class="fx-o2-bubble b5">O₂</span><span class="fx-o2-bubble b6">🫧</span>';
    } else if (d === 6) {
      // 第6科：ネフロン浄化シャワー＆ろ過フィルター閃光
      body = '<div class="fx-neph-sieve"></div>'
        + '<span class="fx-drop d1">💧</span><span class="fx-drop d2">✨</span>'
        + '<span class="fx-drop d3">💧</span><span class="fx-drop d4">💎</span>'
        + '<span class="fx-drop d5">💧</span><span class="fx-drop d6">✨</span>';
    } else if (d === 7) {
      // 第7科：クリアランス結晶バースト ×2倍ゴールデンオーラ！
      body = '<div class="fx-x2-aura"></div>'
        + '<span class="fx-x2-shard sh1">×2.0</span>'
        + '<span class="fx-x2-shard sh2">💎</span>'
        + '<span class="fx-x2-shard sh3">120倍</span>'
        + '<span class="fx-x2-shard sh4">🪙×2</span>'
        + '<span class="fx-x2-shard sh5">✨</span>';
    }

    return '<div class="dept-fx-layer fx-dept-' + d + '">'
      + body
      + '<div class="fx-caption is-d' + d + '">' + esc(capText) + '</div>'
      + '</div>';
  }

  // 各科バトルアリーナ下部に常設する「科固有ライブ効果バー」
  function renderDeptSpecialtyStrip() {
    if (!session || session.mode !== 'dept' || !session.deptId) return '';
    const d = session.deptId;
    const g = DEPT_GIMMICKS[d];
    const st = session.deptState;
    if (!g || !st) return '';

    let pct = 0;
    let valueText = '';
    let statusPill = '';
    let barCls = 'is-d' + d;

    if (d === 1) {
      pct = Math.min(100, Math.round((st.correctHits / Math.max(1, session.questions.length)) * 100));
      const rem = 3 - (st.correctHits % 3);
      valueText = '💧 体液バランス度 ' + pct + '%';
      statusPill = 'あと' + rem + '問正解で鎖骨下静脈合流（+30dmg' + (st.healsUsed < 2 ? '＆❤️回復' : '') + '）';
    } else if (d === 2) {
      const mod = session.combo % 3;
      pct = Math.round(((mod === 0 && session.combo > 0) ? 3 : mod) / 3 * 100);
      const dots = [1, 2, 3].map(function (n) {
        return (mod >= n || (mod === 0 && session.combo > 0)) ? '●' : '○';
      }).join(' ');
      valueText = '🕸️ フィブリン網チャージ：' + dots;
      statusPill = session.shieldLeft >= 2
        ? '🩹 防御バリア最大（×' + session.shieldLeft + '）'
        : ('あと' + (3 - mod) + '連続正解で防御バリア+1');
    } else if (d === 3) {
      pct = Math.min(100, Math.max(8, Math.round(((st.bpm - 65) / 75) * 100)));
      const boost = st.bpm >= 100;
      valueText = '💓 心拍出力：' + st.bpm + ' BPM';
      statusPill = boost ? '⚡ 心室収縮ブースト発動中（攻撃+25%！）' : '100 BPM到達で攻撃+25%！';
    } else if (d === 4) {
      const idx = Math.min(CIRC_STOPS.length - 1, st.correctHits);
      pct = Math.min(100, Math.round((st.correctHits / CIRC_STOPS.length) * 100));
      const curStop = st.correctHits === 0 ? '出発：右心室' : ('通過：' + CIRC_STOPS[Math.min(st.correctHits - 1, CIRC_STOPS.length - 1)]);
      const rem = 3 - (st.correctHits % 3);
      valueText = '🚀 ' + curStop + '（' + st.correctHits + '/12臓器）';
      statusPill = 'あと' + rem + '臓器で循環ボーナス +6 HM！';
    } else if (d === 5) {
      pct = Math.min(100, Math.max(0, Math.round(((st.spo2 - 80) / 20) * 100)));
      const fullO2 = st.spo2 >= 95;
      valueText = '🫧 酸素飽和度 SpO₂：' + st.spo2 + '%';
      statusPill = fullO2 ? '✨ 酸素フル供給中（攻撃+20%＆+3HM！）' : '95%以上で攻撃+20%＆+3HM！';
    } else if (d === 6) {
      pct = Math.min(100, Math.round((st.filtrateL / 180) * 100));
      const remL = 45 - (st.filtrateL % 45);
      valueText = '✨ 原尿ろ過量：' + st.filtrateL + ' / 180 L';
      statusPill = st.filtrateL >= 180 ? '🏆 1日分180Lろ過達成！！' : ('あと' + remL + 'Lで浄化ボーナス +8 HM！');
    } else if (d === 7) {
      pct = Math.min(100, Math.round((st.inulinX / 120) * 100));
      const dmgPct = st.inulinX >= 110 ? 45 : (st.inulinX >= 80 ? 30 : (st.inulinX >= 40 ? 15 : 0));
      valueText = '💎 イヌリン濃縮率：×' + st.inulinX + '倍 / 120倍';
      statusPill = '🔥 ポイント＆HM 常時2倍!!' + (dmgPct > 0 ? (' ＋ 攻撃+' + dmgPct + '%') : '（×40倍で攻撃UP!）');
    }

    return '<div class="dept-spec-strip ' + barCls + '">'
      + '<div class="dept-spec-top">'
      + '<span class="dept-spec-val">' + esc(valueText) + '</span>'
      + '<span class="dept-spec-pill">' + esc(statusPill) + '</span>'
      + '</div>'
      + '<div class="dept-spec-track"><div class="dept-spec-fill ' + barCls + '" style="width:' + pct + '%;"></div></div>'
      + '</div>';
  }

  function renderQuizView() {
    if (!session || !session.current) return;
    const app = document.getElementById('app');
    if (!app) return;

    // Emergency Code-Blue Revive Screen
    if (session.inRevive && session.reviveQ) {
      const rq = session.reviveQ;
      const letters = ['A', 'B', 'C', 'D'];
      const choicesHtml = rq.choices.map(function (c, i) {
        let cls = 'choice-btn';
        let mark = '';
        if (rq.answered) {
          if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
          else if (rq.picked === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
          else cls += ' dimmed';
        }
        return '<button class="' + cls + '" ' + (rq.answered ? 'disabled' : 'onclick="FujimiBattle.answerRevive(' + i + ')"') + '>'
          + '<span class="choice-letter">' + letters[i] + '</span>'
          + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
      }).join('');

      app.innerHTML = ''
        + '<div class="chart-card code-blue-card pop-in">'
        + '<div class="code-blue-banner">🚨 CODE BLUE — 緊急蘇生（AED）チャレンジ！ 🚨</div>'
        + '<div class="sensei-bar" style="border-color:var(--coral);background:#fff5f5;">'
        + '<div>' + window.FujimiArt.getFujijikaHTML(rq.answered ? (rq.correct ? 'happy' : 'worried') : 'worried', 78) + '</div>'
        + '<div style="flex:1;">'
        + '<div class="speech-speaker">🩺 ふじじか先生（緊急指令）</div>'
        + '<div style="font-size:13.5px;font-weight:900;color:var(--coral-dark);">'
        + (rq.answered
          ? (rq.correct ? '奇跡の蘇生成功！！バイタル ❤️×2 で実習に復帰しよう！' : 'バイタル回復ならず…いったんカルテを見直して再挑戦しよう！')
          : '患者バイタルが 0 になってしまった！この緊急救命クイズに正解すれば ❤️×2 で奇跡の復活ができるよ！（1バトル1回限り）')
        + '</div></div></div>'
        + '<h2 class="q-text">' + esc(rq.q.q) + '</h2>'
        + '<div class="stack-sm">' + choicesHtml + '</div>'
        + (rq.answered
          ? '<div class="explain-box ' + (rq.correct ? 'ok' : 'ng') + '">'
            + '<div class="explain-head">' + (rq.correct ? '⚡ 蘇生成功！バイタル ❤️×2 回復！' : '💔 救命失敗… 治療を一時中断します') + '</div>'
            + '<div class="explain-body">' + esc(rq.q.explain) + '</div>'
            + (window.FujimiWrongReasons
              ? window.FujimiWrongReasons.renderBreakdownHTML(rq.choices.map(function (c, i) {
                  return { label: letters[i], text: c.text, isCorrect: c.isCorrect, isPicked: rq.picked === i };
                }), { qId: rq.q.id, compact: true })
              : '')
            + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
            + '<button class="btn ' + (rq.correct ? 'btn-mint' : 'btn-coral') + ' btn-lg" onclick="FujimiBattle.finishReviveStep()">'
            + (rq.correct ? 'バトルへ復帰する！ →' : '結果を確認する →') + '</button>'
            + '</div></div>'
          : '')
        + '</div>';
      return;
    }

    const cur = session.current;
    const q = cur.q;
    const boss = window.BOSS_PROFILES[session.bossKey] || window.BOSS_PROFILES[1];
    const pInfo = getPartnerEffect();
    const feverMin = pInfo.eff.feverThreshold || 3;
    const isFever = session.combo >= feverMin;
    const isPinch = session.hearts <= 2;

    const progressPct = Math.round(((session.idx + (cur.answered ? 1 : 0)) / session.questions.length) * 100);

    let senseiMood = isPinch ? 'worried' : 'normal';
    let senseiMsg = isPinch
      ? '⚠️ バイタル低下中！緊急回復やヒントスキルも使って慎重に診断しよう！'
      : (q.type === 'input'
        ? 'じっくり考えてOK！必要なら内蔵の「🧮 かんたん計算電卓」も使ってみてね！'
        : 'カルテをよく読んで、もっとも適切な答えを選んでみよう！');

    if (cur.answered) {
      if (cur.correct) {
        senseiMood = isFever ? 'celebrate' : 'happy';
        senseiMsg = isFever
          ? '🔥 ホメオスタシスFEVER！恒常性フル稼働でクリティカル＆報酬アップ！'
          : '✨ ナイス診断！ボスに強烈な恒常性アタックがヒットしたよ！';
      } else {
        senseiMood = 'worried';
        senseiMsg = session.lastEffect && session.lastEffect.shielded
          ? '🩹 防御バリアが発動！バイタルを守り切ったよ！解説を押さえよう！'
          : 'ドンマイ！今の解説を要再診カルテに記録したよ。次で挽回しよう！';
      }
    } else if (isFever) {
      senseiMood = 'happy';
      senseiMsg = '🔥 ' + session.combo + '連続正解中！このままホメオスタシスFEVERでボスを撃破しよう！';
    }

    let heartsHtml = '';
    for (let h = 0; h < session.maxHearts; h++) {
      heartsHtml += '<span class="heart-icon ' + (h < session.hearts ? 'alive' : 'lost') + '">❤️</span>';
    }

    const enemyHpPct = Math.max(0, Math.round((session.enemyHp / session.enemyMaxHp) * 100));
    let dmgPopHtml = '';
    let bossHitCls = '';
    let slashFxHtml = '';
    let deptFxHtml = '';
    let arenaFlashCls = '';
    if (cur.answered && session.lastEffect) {
      const fxDeptId = session.lastEffect.fxDept || session.deptId || q.dept || 1;
      deptFxHtml = renderDeptArenaFx(fxDeptId, session.lastEffect, boss);
      if (session.lastEffect.kind === 'enemy') {
        dmgPopHtml = '<div class="damage-pop ' + ((isFever || session.isDoublePointDept) ? 'is-crit' : '') + '">' + esc(session.lastEffect.text) + '</div>';
        bossHitCls = 'shake-hit boss-flash';
        slashFxHtml = '<div class="slash-fx ' + ((isFever || session.isDoublePointDept) ? 'crit-fx' : '') + '"></div>';
        arenaFlashCls = 'arena-fx-d' + fxDeptId;
      } else if (session.lastEffect.shielded) {
        dmgPopHtml = '<div class="damage-pop shield-pop">' + esc(session.lastEffect.text) + '</div>';
      } else {
        dmgPopHtml = '<div class="damage-pop ally-dmg">' + esc(session.lastEffect.text) + '</div>';
        arenaFlashCls = 'arena-hit-red';
      }
    }

    const comboHtml = session.combo >= 2
      ? '<span class="combo-pill">🔥 ' + session.combo + ' COMBO</span>'
        + (isFever ? '<span class="fever-banner">⚡ ホメオスタシスFEVER</span>' : '')
      : '';

    const partnerIsMaster = !!(pInfo.card && window.FujimiAvatar && window.FujimiAvatar.isMasterCard(pInfo.card.id));
    const partnerChipHtml = pInfo.card
      ? '<div class="partner-mini-chip' + (partnerIsMaster ? ' is-master-pill' : '') + '" title="' + esc(pInfo.card.skillName + '：' + (window.FujimiAvatar ? window.FujimiAvatar.getMasterSkillDesc(pInfo.card, partnerIsMaster, 'partner') : pInfo.card.skillDesc)) + '">'
        + '<span class="partner-mini-art">' + window.FujimiArt.getCardArtHTML(pInfo.card, 28, '', partnerIsMaster) + '</span>'
        + '<span>' + (partnerIsMaster ? '👑 ✨' + esc(pInfo.card.name) + '【極】' : ('🤝 ' + esc(pInfo.card.name))) + '：' + esc(pInfo.card.skillName) + '</span>'
        + '</div>'
      : '';

    const myAvatarMood = cur.answered ? (cur.correct ? 'sparkle' : 'worried') : (isPinch ? 'worried' : null);
    const myAvatarHtml = window.FujimiAvatar
      ? '<div class="battle-avatar-wrap">' + window.FujimiAvatar.render(76, { moodOverride: myAvatarMood }) + '</div>'
      : '';

    const arenaLeft = '<div class="battle-side">'
      + '<div class="battle-player-row">' + myAvatarHtml + '<div style="flex:1;min-width:0;">'
      + '<div style="font-size:12px;font-weight:900;color:' + (isPinch ? 'var(--coral-dark)' : 'var(--oak-dark)') + ';">'
      + (isPinch ? '🚨 バイタル危険！' : '🩺 あなた（実習生）')
      + (session.shieldLeft > 0 ? ' <span class="shield-badge">🩹×' + session.shieldLeft + '</span>' : '')
      + '</div>'
      + '<div class="hearts-row ' + (isPinch ? 'vital-pulse' : '') + '">' + heartsHtml + '</div>'
      + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">獲得：🪙 +' + session.coinsEarned + ' HM'
      + (session.isDoublePointDept ? ' <span class="dept7-mini-x2">×2倍!</span>' : '') + '</div>'
      + '</div></div>'
      + partnerChipHtml
      + '</div>';

    const arenaRight = '<div class="battle-side">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">'
      + '<div style="flex:1;">'
      + '<div style="font-size:13px;font-weight:900;color:var(--ink);">👾 ' + esc(boss.name) + (session.bossPhase2 ? ' <span class="rage-tag">本気!</span>' : '') + '</div>'
      + '<div class="hp-track"><div class="hp-fill-enemy" style="width:' + enemyHpPct + '%;"></div></div>'
      + '<div style="font-size:11px;font-weight:800;color:var(--ink-soft);margin-top:2px;">HP ' + session.enemyHp + ' / ' + session.enemyMaxHp + '</div>'
      + '</div>'
      + '<div class="boss-portrait-wrap ' + bossHitCls + '">' + window.FujimiArt.getBossHTML(session.bossKey, 84) + '</div>'
      + '</div></div>';

    // Stage-specific world background on battle arena
    const stageBgStyle = session.stageBg
      ? ' style="background-image:linear-gradient(135deg,rgba(255,252,245,0.72),rgba(255,248,236,0.68)),url(\'' + session.stageBg + '\');background-size:cover;background-position:center;"'
      : '';

    const can5050 = !cur.answered && q.type === 'choice' && session.skills.fifty > 0 && cur.eliminated.length === 0;
    const canHint = !cur.answered && session.skills.hint > 0 && !cur.hintShown;
    const canHeal = !cur.answered && session.skills.heal > 0 && session.hearts < session.maxHearts;

    const skillBarHtml = '<div class="skill-bar">'
      + '<span style="font-size:11.5px;font-weight:900;color:var(--oak-dark);">⚡ 臨床スキル：</span>'
      + '<button class="skill-btn" onclick="FujimiBattle.useSkill5050()" ' + (can5050 ? '' : 'disabled') + '>🔬 50:50スキャン (残' + session.skills.fifty + ')</button>'
      + '<button class="skill-btn" onclick="FujimiBattle.useSkillHint()" ' + (canHint ? '' : 'disabled') + '>💡 ふじじかヒント (残' + session.skills.hint + ')</button>'
      + '<button class="skill-btn" onclick="FujimiBattle.useSkillHeal()" ' + (canHeal ? '' : 'disabled') + '>💉 緊急回復 (残' + session.skills.heal + ')</button>'
      + '</div>';

    const hintHtml = cur.hintShown ? '<div class="hint-banner">💡 ' + esc(buildSafeHint(q)) + '</div>' : '';

    // Question Interaction Area (Choice / Order / Direct Input)
    let interactionHtml = '';
    if (q.type === 'order') {
      const pickedRows = cur.picked.map(function (poolIdx, pos) {
        const item = cur.pool[poolIdx];
        let cls = 'order-picked';
        if (cur.answered) cls += (item.origIdx === pos) ? ' is-right' : ' is-wrong';
        const attr = cur.answered ? 'disabled' : 'onclick="FujimiBattle.removeOrderItem(' + pos + ')"';
        return '<button class="' + cls + '" ' + attr + '>'
          + '<span class="order-num">' + (pos + 1) + '</span>'
          + '<span style="flex:1;">' + esc(item.text) + '</span>'
          + (cur.answered ? '' : '<span style="font-size:11px;color:var(--ink-soft);">戻す</span>')
          + '</button>';
      }).join('');

      const poolButtons = cur.pool.map(function (item, poolIdx) {
        const used = cur.picked.indexOf(poolIdx) !== -1;
        const attr = (used || cur.answered) ? 'disabled' : 'onclick="FujimiBattle.pickOrderItem(' + poolIdx + ')"';
        return '<button class="order-chip ' + (used ? 'used' : '') + '" ' + attr + '>' + esc(item.text) + '</button>';
      }).join('');

      const canSubmit = !cur.answered && cur.picked.length === q.items.length;
      interactionHtml = '<div class="stack-md">'
        + '<div class="order-slot-box">'
        + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:8px;">📋 並べた順番（' + cur.picked.length + ' / ' + q.items.length + ' ステップ）</div>'
        + (pickedRows ? '<div class="stack-sm">' + pickedRows + '</div>' : '<div style="font-size:12.5px;font-weight:800;color:var(--ink-soft);padding:6px 2px;">下のカードから順番にタップして並べてね！</div>')
        + '</div>'
        + '<div class="stack-sm">' + poolButtons + '</div>'
        + (!cur.answered
          ? '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">'
            + '<button class="btn btn-cream btn-sm" onclick="FujimiBattle.resetOrderItems()" ' + (cur.picked.length === 0 ? 'disabled' : '') + '>やり直す</button>'
            + '<button class="btn btn-coral" onclick="FujimiBattle.submitOrder()" ' + (canSubmit ? '' : 'disabled') + '>この順番で決定！</button>'
            + '</div>'
          : '')
        + '</div>';
    } else if (q.type === 'input') {
      const isNum = q.inputMode === 'number';
      const calcButtons = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '(', ')'];
      const calcHtml = (isNum && !cur.answered)
        ? '<div style="margin-top:10px;">'
          + '<button type="button" class="btn btn-cream btn-sm" onclick="FujimiBattle.toggleCalc()">'
          + (cur.calcOpen ? '🧮 電卓を閉じる' : '🧮 かんたん計算電卓を開く（iPadOK）') + '</button>'
          + (cur.calcOpen
            ? '<div class="mini-calc">'
              + '<div class="mini-calc-display">'
              + '<span id="miniCalcExpr">' + esc(cur.calcExpr || '0') + '</span>'
              + '<span id="miniCalcRes" style="color:var(--mint-dark);margin-left:8px;">' + (cur.calcResult ? ('= ' + esc(cur.calcResult)) : '') + '</span>'
              + '</div>'
              + '<div class="mini-calc-grid">'
              + calcButtons.map(function (b) {
                return '<button type="button" class="mini-calc-btn" onclick="FujimiBattle.calcPress(\'' + b + '\')">' + b + '</button>';
              }).join('')
              + '<button type="button" class="mini-calc-btn is-op" onclick="FujimiBattle.calcPress(\'+\')">+</button>'
              + '<button type="button" class="mini-calc-btn is-op" onclick="FujimiBattle.calcPress(\'BS\')">⌫</button>'
              + '<button type="button" class="mini-calc-btn is-clear" onclick="FujimiBattle.calcPress(\'C\')">C</button>'
              + '<button type="button" class="mini-calc-btn is-eq" onclick="FujimiBattle.calcPress(\'=\')">=</button>'
              + '</div>'
              + '<div style="display:flex;justify-content:flex-end;margin-top:6px;">'
              + '<button type="button" class="btn btn-mint btn-sm" onclick="FujimiBattle.copyCalcToInput()">⬆️ 計算結果を解答欄にコピー</button>'
              + '</div></div>'
            : '')
          + '</div>'
        : '';

      interactionHtml = '<div class="input-answer-box' + (cur.answered ? (cur.correct ? ' is-right' : ' is-wrong') : '') + '">'
        + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:8px;">'
        + (isNum ? '✏️ 数値直接入力（じっくり計算してOK！）' : '✏️ 記述・語句直接入力（漢字・ひらがな・カタカナ対応）')
        + '</div>'
        + '<div class="input-answer-row">'
        + '<input id="battleInputField" class="battle-text-input" type="text" '
        + (isNum ? 'inputmode="decimal" ' : '')
        + 'autocomplete="off" spellcheck="false" '
        + 'placeholder="' + esc(q.placeholder || 'ここに答えを入力…') + '" '
        + 'value="' + esc(cur.inputVal || '') + '" '
        + (cur.answered ? 'disabled ' : 'oninput="FujimiBattle.updateInputVal(this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();FujimiBattle.submitInput();}" ')
        + '>'
        + (q.unit ? '<span class="input-unit-badge">' + esc(q.unit) + '</span>' : '')
        + (!cur.answered
          ? '<button type="button" class="btn btn-coral" onclick="FujimiBattle.submitInput()">回答を決定！</button>'
          : '<span style="font-size:22px;">' + (cur.correct ? '⭕' : '❌') + '</span>')
        + '</div>'
        + calcHtml
        + '</div>';
    } else {
      const letters = ['A', 'B', 'C', 'D'];
      const choiceButtons = cur.choices.map(function (c, i) {
        let cls = 'choice-btn';
        let mark = '';
        const isElim = cur.eliminated.indexOf(i) !== -1;
        if (cur.answered) {
          if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
          else if (cur.pickedIdx === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
          else cls += ' dimmed';
        } else if (isElim) {
          cls += ' eliminated';
        }
        const attr = (cur.answered || isElim) ? 'disabled' : 'onclick="FujimiBattle.answerChoice(' + i + ')"';
        return '<button class="' + cls + '" ' + attr + '>'
          + '<span class="choice-letter">' + letters[i] + '</span>'
          + '<span class="choice-text">' + esc(c.text) + '</span>'
          + mark
          + '</button>';
      }).join('');
      interactionHtml = '<div class="stack-sm">' + choiceButtons + '</div>';
    }

    let explainHtml = '';
    if (cur.answered) {
      let extraCorrectHtml = '';
      if (q.type === 'order' && !cur.correct) {
        extraCorrectHtml = '<div style="margin-top:8px;padding:9px 11px;background:rgba(255,255,255,0.75);border-radius:10px;font-size:12.5px;">'
          + '<strong>✅ 正しい順番：</strong><br>'
          + q.items.map(function (t, idx) { return (idx + 1) + '. ' + esc(t); }).join('<br>')
          + '</div>';
      } else if (q.type === 'input' && !cur.correct) {
        const ansSample = (Array.isArray(q.accept) && q.accept[0]) ? q.accept[0] : '';
        extraCorrectHtml = '<div style="margin-top:8px;padding:9px 11px;background:rgba(255,255,255,0.85);border-radius:10px;font-size:13px;">'
          + '<strong>✅ 正解：</strong> <span style="color:var(--mint-dark);font-weight:900;font-size:15px;">' + esc(ansSample) + (q.unit && ansSample.indexOf(q.unit) === -1 ? (' ' + esc(q.unit)) : '') + '</span>'
          + '</div>';
      }
      const needRevive = session.hearts <= 0 && !session.reviveUsed;
      const isDead = session.hearts <= 0 && session.reviveUsed;
      const isLast = session.idx + 1 >= session.questions.length;
      const nextLabel = needRevive
        ? '🚨 緊急蘇生チャレンジへ！ →'
        : (isDead ? '治療結果を見る →' : (isLast ? '実習結果を見る →' : '次の問題へ →'));

      const coinLabelSuffix = session.isDoublePointDept
        ? '（🔥 第7科ポイント2倍!!）'
        : (((q.diff || 1) >= 3 || q.type === 'input') ? '（難問ボーナス！）' : '');
      const coinBadge = (cur.correct && cur.lastCoinGain)
        ? ' <span class="q-pill" style="' + (session.isDoublePointDept ? 'background:linear-gradient(90deg,#fef08a,#fed7aa);color:#9a3412;border-color:#f59e0b;box-shadow:0 2px 6px rgba(245,158,11,0.3);' : 'background:#fef3c7;color:#92400e;border-color:#f59e0b;') + 'margin-left:6px;">🪙 +' + cur.lastCoinGain + ' HM' + coinLabelSuffix + '</span>'
        : '';
      const perkNoticeHtml = (session.lastEffect && session.lastEffect.perkMsg)
        ? '<div class="dept-perk-toast">' + esc(session.lastEffect.perkMsg) + '</div>'
        : '';

      const wrongBreakdownHtml = (q.type === 'choice' && Array.isArray(cur.choices) && window.FujimiWrongReasons)
        ? window.FujimiWrongReasons.renderBreakdownHTML(cur.choices.map(function (c, i) {
            return { label: ['A', 'B', 'C', 'D'][i] || '', text: c.text, isCorrect: c.isCorrect, isPicked: cur.pickedIdx === i };
          }), { qId: q.id })
        : '';

      explainHtml = '<div class="explain-box ' + (cur.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">' + (cur.correct ? '⭕ 正解！お見事！' : '❌ おしい！ここを押さえよう') + coinBadge + '</div>'
        + perkNoticeHtml
        + '<div class="explain-body">' + esc(q.explain) + extraCorrectHtml + '</div>'
        + wrongBreakdownHtml
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiBattle.nextQuestion()">' + nextLabel + '</button>'
        + '</div></div>';
    }

    const counterLabel = '第 ' + (session.idx + 1) + ' / ' + session.questions.length + ' 問';
    const doubleBannerHtml = session.isDoublePointDept
      ? '<div class="dept7-x2-banner">'
        + '<span class="dept7-x2-chip">🔥 POINT ×2</span>'
        + '<span><strong>第7科限定・ポイント＆HM 2倍ボーナス発動中！！</strong>（1問正解ごとの報酬も、クリア報酬もすべて<strong>2倍</strong>！）</span>'
        + '</div>'
      : '';
    const deptSpecialtyHtml = renderDeptSpecialtyStrip();

    app.innerHTML = ''
      + '<div class="chart-card' + (session.isDoublePointDept ? ' is-dept7-card' : '') + '">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);">' + esc(session.title) + '</div>'
      + '<div style="font-size:14.5px;font-weight:900;color:var(--ink);">' + counterLabel + ' ' + comboHtml + '</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + q.dept + ')">📖 プリントNo.' + q.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div>'
      + '</div>'

      + doubleBannerHtml
      + '<div class="progress-track"><div class="progress-fill" style="width:' + progressPct + '%;"></div></div>'

      + '<div class="battle-arena ' + (session.stageBg ? 'battle-arena-stage ' : 'battle-arena-clinic ') + (isFever ? 'fever-mode ' : '') + (isPinch ? 'pinch-mode ' : '') + (session.isDoublePointDept ? 'dept7-arena-glow ' : '') + arenaFlashCls + '"' + stageBgStyle + '>'
      + deptFxHtml
      + slashFxHtml
      + dmgPopHtml
      + '<div class="battle-grid">'
      + arenaLeft
      + '<div class="vs-medallion">VS</div>'
      + arenaRight
      + '</div>'
      + deptSpecialtyHtml
      + '</div>'

      + '<div class="sensei-bar">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(senseiMood, 68) + '</div>'
      + '<div style="flex:1;">'
      + '<div class="speech-speaker">🩺 ふじじか先生</div>'
      + '<div style="font-size:13px;font-weight:800;color:var(--ink);">' + esc(senseiMsg) + '</div>'
      + '</div>'
      + '</div>'

      + skillBarHtml
      + hintHtml

      + '<div class="q-badge-row">'
      + '<span class="q-pill">🏷 ' + esc(q.tag) + '</span>'
      + '<span class="q-pill" style="background:var(--sky-light);color:var(--sky-dark);border-color:#b7daf0;">プリント No.' + q.dept + '</span>'
      + diffBadgeHtml(q.diff || 1)
      + (q.type === 'input' ? '<span class="q-pill" style="background:#fef3c7;color:#92400e;border-color:#f59e0b;">✏️ 直接入力</span>' : '')
      + ((q.diff || 1) >= 3 || q.type === 'input' ? '<span class="q-pill" style="background:#fff7ed;color:#c2410c;border-color:#fdba74;">🪙 難問HMアップ</span>' : '')
      + (session.isDoublePointDept ? '<span class="q-pill" style="background:linear-gradient(90deg,#fef08a,#fed7aa);color:#9a3412;border-color:#f59e0b;">🔥 第7科 ポイント＆HM 2倍!!</span>' : '')
      + '</div>'
      + '<h2 class="q-text">' + esc(q.q) + '</h2>'
      + (q.visual && window.FujimiLabs ? window.FujimiLabs.renderVisual(q.visual, cur.labId, cur.answered) : '')
      + interactionHtml
      + explainHtml
      + '</div>';
  }

  function recordAnswerOutcome(isCorrect, q) {
    const state = window.FujimiApp.state;
    const pInfo = getPartnerEffect();
    const eff = pInfo.eff;
    const feverMin = eff.feverThreshold || 3;
    const fxDept = (session.mode === 'dept' && session.deptId) ? session.deptId : (q.dept || 1);
    const gimmick = DEPT_GIMMICKS[fxDept] || DEPT_GIMMICKS[1];
    const st = session.deptState;

    session.answeredCount += 1;
    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(q.dept, isCorrect);

    if (isCorrect) {
      session.score += 1;
      session.combo += 1;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
      state.totalCorrect += 1;
      state.wrongIds = state.wrongIds.filter(function (id) { return id !== q.id; });
      if (!state.solvedQIds || typeof state.solvedQIds !== 'object') state.solvedQIds = {};
      if (q && q.id) state.solvedQIds[q.id] = 1;
      if (st) st.correctHits += 1;

      const isFever = session.combo >= feverMin;
      let dmg = 100 + Math.min(session.combo - 1, 5) * 20;
      if (q.type === 'input') dmg += 25;
      if (eff.firstStrikeDmg && session.idx < 2) dmg = Math.round(dmg * (1 + eff.firstStrikeDmg));
      if (eff.dmgMult) dmg = Math.round(dmg * eff.dmgMult);
      if (isFever && eff.critDmgMult) dmg = Math.round(dmg * eff.critDmgMult);

      // 各科固有の特殊効果＆ゲージ更新（mode === 'dept' 時）
      let extraDeptCoins = 0;
      let perkMsg = '';
      let perkTag = '';
      if (session.mode === 'dept' && st) {
        if (fxDept === 1) {
          if (st.correctHits % 3 === 0) {
            dmg += 30;
            if (session.hearts < session.maxHearts && st.healsUsed < 2) {
              session.hearts += 1;
              st.healsUsed += 1;
              perkTag = '鎖骨下静脈合流！❤️+1回復';
              perkMsg = '💧 【第1科 特殊効果】体液循環・鎖骨下静脈合流が発動！追加ダメージ +30 ＆ バイタル ❤️+1 自動回復！';
            } else {
              perkTag = '体液バランス完璧！+30dmg';
              perkMsg = '💧 【第1科 特殊効果】体液バランス完璧！浸透圧ブーストで追加ダメージ +30！';
            }
          }
        } else if (fxDept === 2) {
          if (session.combo > 0 && session.combo % 3 === 0) {
            if (session.shieldLeft < 2) {
              session.shieldLeft += 1;
              perkTag = 'フィブリン防御バリア+1！';
              perkMsg = '🕸️ 【第2科 特殊効果】3連続正解で強固なフィブリン網が完成！防御バリア（🩹+1）を獲得！';
            } else {
              dmg += 35;
              perkTag = '血ぺい完全拘束！+35dmg';
              perkMsg = '🕸️ 【第2科 特殊効果】フィブリン網がフル展開！ボス拘束で追加ダメージ +35！';
            }
          }
        } else if (fxDept === 3) {
          st.bpm = Math.min(148, st.bpm + 8);
          if (st.bpm >= 100) {
            dmg = Math.round(dmg * 1.25);
            perkTag = st.bpm + 'BPM 収縮ブースト！';
            perkMsg = '💓 【第3科 特殊効果】洞房結節フルドライブ（' + st.bpm + ' BPM）！心室収縮ブーストで攻撃ダメージ +25%！';
          }
        } else if (fxDept === 4) {
          const stopName = CIRC_STOPS[Math.min(st.correctHits - 1, CIRC_STOPS.length - 1)];
          if (st.correctHits % 3 === 0) {
            extraDeptCoins += 6;
            perkTag = stopName + '突破 +6HM！';
            perkMsg = '🚀 【第4科 特殊効果】全身循環チェックポイント「' + stopName + '」を突破！循環ボーナス +6 HM！';
          } else {
            perkTag = stopName + '通過！';
          }
        } else if (fxDept === 5) {
          st.spo2 = Math.min(100, st.spo2 + 3);
          if (st.spo2 >= 95) {
            dmg = Math.round(dmg * 1.2);
            extraDeptCoins += 3;
            perkTag = 'SpO₂ ' + st.spo2 + '% 酸素フル供給！';
            perkMsg = '🫧 【第5科 特殊効果】オキシヘモグロビン満タン（SpO₂ ' + st.spo2 + '%）！攻撃 +20% ＆ 酸素ボーナス +3 HM！';
          }
        } else if (fxDept === 6) {
          st.filtrateL = Math.min(180, st.filtrateL + 15);
          if (st.filtrateL % 45 === 0) {
            extraDeptCoins += 8;
            perkTag = '原尿' + st.filtrateL + 'L浄化 +8HM！';
            perkMsg = '✨ 【第6科 特殊効果】ネフロンろ過量 ' + st.filtrateL + ' L 達成！腎浄化ボーナス +8 HM！';
          } else {
            perkTag = '原尿ろ過 ' + st.filtrateL + 'L！';
          }
        } else if (fxDept === 7) {
          st.inulinX = Math.min(120, st.inulinX + 10);
          const dmgBoost = st.inulinX >= 110 ? 1.45 : (st.inulinX >= 80 ? 1.30 : (st.inulinX >= 40 ? 1.15 : 1.0));
          if (dmgBoost > 1) dmg = Math.round(dmg * dmgBoost);
          perkTag = '×' + st.inulinX + '倍＆ポイント2倍!!';
          perkMsg = '💎 【第7科 特殊効果】イヌリン濃縮 ×' + st.inulinX + '倍 ＆ 第7科限定「獲得ポイント＆HM 2倍ボーナス」適用！！'
            + (dmgBoost > 1 ? ('（さらに濃縮攻撃 +' + Math.round((dmgBoost - 1) * 100) + '%！）') : '');
        }
      }

      session.enemyHp = Math.max(0, session.enemyHp - dmg);

      if (!session.bossPhase2 && session.mode === 'dept' && session.enemyHp > 0 && (session.enemyHp / session.enemyMaxHp) <= 0.35) {
        session.bossPhase2 = true;
        if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('boss');
      }

      const feverMult = eff.feverCoinMult || 2;
      const diffLv = q.diff || 1;
      let baseCoin = diffLv >= 3 ? 20 : (diffLv === 2 ? 14 : 10);
      if (q.type === 'input') baseCoin += 6;
      else if (q.type === 'order') baseCoin += 3;
      let coinGain = Math.round((isFever ? baseCoin * feverMult : baseCoin) + (eff.bonusCoinPerHit || 0) + extraDeptCoins);
      if (eff.coinMult) coinGain = Math.round(coinGain * eff.coinMult);
      // 第7科は獲得HM＆バトルポイントを常時2倍！！
      if (session.deptCoinMult > 1) {
        coinGain = Math.round(coinGain * session.deptCoinMult);
      }
      session.coinsEarned += coinGain;
      session.battlePoints = (session.battlePoints || 0) + dmg * (session.deptCoinMult || 1);
      state.coins = (state.coins || 0) + coinGain;
      if (session.current) session.current.lastCoinGain = coinGain;

      const dmgPrefix = session.isDoublePointDept
        ? '💎 ×2倍! -'
        : (isFever ? '🔥 CRIT! -' : (gimmick.icon + ' -'));
      session.lastEffect = {
        kind: 'enemy',
        fxDept: fxDept,
        perkTag: perkTag,
        perkMsg: perkMsg,
        isDouble: session.isDoublePointDept,
        text: dmgPrefix + dmg
      };
      if (window.playTone) window.playTone(gimmick.tone || (isFever ? 'crit' : 'ok'));
    } else {
      session.combo = 0;
      if (session.mode === 'dept' && st) {
        if (fxDept === 3) st.bpm = Math.max(68, st.bpm - 6);
        if (fxDept === 5) st.spo2 = Math.max(82, st.spo2 - 3);
      }
      if (state.wrongIds.indexOf(q.id) === -1) state.wrongIds.push(q.id);
      if (session.shieldLeft > 0) {
        session.shieldLeft -= 1;
        session.lastEffect = { kind: 'ally', fxDept: fxDept, shielded: true, text: '🩹 防御バリアでガード！' };
        if (window.playTone) window.playTone('shield');
      } else {
        session.tookDamage = true;
        session.hearts = Math.max(0, session.hearts - 1);
        session.lastEffect = { kind: 'ally', fxDept: fxDept, text: '💥 ♥ -1' };
        if (window.playTone) window.playTone(session.hearts <= 2 ? 'heartbeat' : 'ng');
      }
    }
    window.FujimiApp.saveState();
  }

  function answerChoice(idx) {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    const chosen = cur.choices[idx];
    if (!chosen) return;

    cur.answered = true;
    cur.pickedIdx = idx;
    cur.correct = chosen.isCorrect;

    recordAnswerOutcome(chosen.isCorrect, cur.q);
    renderQuizView();
  }

  function pickOrderItem(poolIdx) {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (cur.picked.indexOf(poolIdx) !== -1) return;
    if (window.playTone) window.playTone('tap');
    cur.picked.push(poolIdx);
    renderQuizView();
  }

  function removeOrderItem(pickedPos) {
    if (!session || !session.current || session.current.answered) return;
    if (window.playTone) window.playTone('tap');
    session.current.picked.splice(pickedPos, 1);
    renderQuizView();
  }

  function resetOrderItems() {
    if (!session || !session.current || session.current.answered) return;
    if (window.playTone) window.playTone('tap');
    session.current.picked = [];
    renderQuizView();
  }

  function submitOrder() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (cur.picked.length !== cur.q.items.length) return;
    const isCorrect = cur.picked.every(function (poolIdx, pos) { return cur.pool[poolIdx].origIdx === pos; });
    cur.answered = true;
    cur.correct = isCorrect;
    recordAnswerOutcome(isCorrect, cur.q);
    renderQuizView();
  }

  function useSkill5050() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (cur.q.type !== 'choice' || session.skills.fifty <= 0 || cur.eliminated.length > 0) return;
    const wrongIndices = [];
    for (let i = 0; i < cur.choices.length; i++) {
      if (!cur.choices[i].isCorrect) wrongIndices.push(i);
    }
    cur.eliminated = shuffle(wrongIndices).slice(0, 2);
    session.skills.fifty -= 1;
    if (window.playTone) window.playTone('tap');
    renderQuizView();
  }

  function useSkillHint() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (session.skills.hint <= 0 || cur.hintShown) return;
    const field = document.getElementById('battleInputField');
    if (field) cur.inputVal = field.value;
    cur.hintShown = true;
    session.skills.hint -= 1;
    if (window.playTone) window.playTone('tap');
    renderQuizView();
  }

  function useSkillHeal() {
    if (!session || !session.current || session.current.answered) return;
    if (session.skills.heal <= 0 || session.hearts >= session.maxHearts) return;
    const field = document.getElementById('battleInputField');
    if (field) session.current.inputVal = field.value;
    session.hearts = Math.min(session.maxHearts, session.hearts + 1);
    session.skills.heal -= 1;
    if (window.playTone) window.playTone('heal');
    renderQuizView();
  }

  function nextQuestion() {
    if (!session) return;
    if (session.autoNextId) {
      clearTimeout(session.autoNextId);
      session.autoNextId = null;
    }
    if (window.playTone) window.playTone('tap');

    if (session.hearts <= 0) {
      if (!session.reviveUsed) {
        triggerCodeBlueRevive();
        return;
      }
      session.failedOut = true;
      finishSession();
      return;
    }

    if (session.idx + 1 >= session.questions.length) {
      finishSession();
      return;
    }
    session.idx += 1;
    session.lastEffect = null;
    prepareQuestionState();
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function finishSession() {
    if (!session || session.finished) return;
    session.finished = true;
    clearSessionTimers();

    const state = window.FujimiApp.state;
    const total = session.questions.length;
    const rank = session.failedOut ? 'C' : calcRank(session.score, total);
    let bonusCoins = 0;

    if (!session.failedOut) {
      if (session.mode === 'dept' && session.deptId) {
        const prev = state.deptBest[session.deptId];
        if (!prev || session.score >= prev.score) {
          state.deptBest[session.deptId] = { score: session.score, total: total, rank: rank };
        }
        bonusCoins = rank === 'S' ? 110 : (rank === 'A' ? 65 : 25);
      } else if (session.mode === 'exam') {
        const prev = state.examBest;
        if (!prev || session.score >= prev.score) {
          state.examBest = { score: session.score, total: total, rank: rank };
        }
        bonusCoins = rank === 'S' ? 180 : (rank === 'A' ? 105 : 40);
      } else {
        bonusCoins = 35;
      }

      if (!session.tookDamage) {
        const perfBase = 40;
        session.perfectBonus = perfBase * (session.deptCoinMult || 1);
        bonusCoins += perfBase;
      }
    } else {
      bonusCoins = 10;
    }

    // 第7科はクリア＆ノーダメージ報酬も2倍！！
    if (session.deptCoinMult > 1) {
      bonusCoins = Math.round(bonusCoins * session.deptCoinMult);
    }

    session.bonusCoins = bonusCoins;
    session.coinsEarned += bonusCoins;
    state.coins = (state.coins || 0) + bonusCoins;
    if (window.FujimiApp && window.FujimiApp.logActivity) {
      const x2Tag = session.isDoublePointDept ? '・🔥ポイント2倍' : '';
      const logDetail = session.score + ' / ' + total + ' 問正解（最大' + session.maxCombo + 'コンボ' + x2Tag + '）' + (session.failedOut ? '・中断' : '');
      window.FujimiApp.logActivity({
        cat: session.mode,
        title: session.title,
        detail: logDetail,
        rank: rank,
        coins: session.coinsEarned
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone(session.failedOut ? 'ng' : 'fanfare');
    renderResultView(rank, total);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderResultView(rank, total) {
    if (!session) return;
    const state = window.FujimiApp.state;
    const mood = session.failedOut
      ? 'worried'
      : ((rank === 'S' || rank === 'A') ? 'celebrate' : 'happy');

    let headline = '実習おつかれさま！';
    if (session.failedOut) {
      headline = '💔 バイタル低下により治療中断… 再挑戦しよう！';
    } else if (rank === 'S') {
      headline = '🏆 完璧な臨床診断！ボス完全撃破 ＆ ランク S！';
    } else if (rank === 'A') {
      headline = '✨ 素晴らしい成績！ランク A 獲得！';
    } else if (rank === 'B') {
      headline = '🩺 合格ライン達成！あと一歩でAランク！';
    } else {
      headline = '📖 まずはハンドブックと要再診カルテで復習しよう！';
    }

    let retryAttr = 'goLobby()';
    if (session.mode === 'dept') retryAttr = 'FujimiBattle.startDepartment(' + session.deptId + ')';
    else if (session.mode === 'exam') retryAttr = 'FujimiBattle.startExam()';
    else if (session.mode === 'review' && state.wrongIds.length > 0) retryAttr = 'FujimiBattle.startReview()';

    const clinicUnlockedNow = window.FujimiApp && window.FujimiApp.isClinicUnlocked && window.FujimiApp.isClinicUnlocked();
    const showClinicBanner = session.mode === 'dept' && !session.failedOut && rank !== 'C' && clinicUnlockedNow && (session.deptId === 7 || Object.keys(state.deptBest || {}).length >= 5);

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="result-hero">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(mood, 136) + '</div>'
      + '<div style="font-size:13px;font-weight:900;color:var(--oak-dark);margin-top:6px;">' + esc(session.title) + '</div>'
      + '<h2 style="margin:6px 0;font-size:21px;font-weight:900;color:var(--ink);">' + esc(headline) + '</h2>'
      + '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
      + '<span class="rank-badge rank-' + rank + '" style="width:54px;height:54px;font-size:28px;">' + rank + '</span>'
      + '<span class="result-score" style="margin:0;">' + session.score + ' / ' + total + '</span>'
      + '</div>'
      + '<div style="font-size:13.5px;font-weight:800;color:var(--ink-soft);">最大コンボ：' + session.maxCombo + ' ／ 残りバイタル：❤️×' + session.hearts + '</div>'
      + (session.isDoublePointDept ? '<div style="margin-top:8px;"><span class="dept7-result-x2">🔥 第7科「ポイント＆HM 2倍ボーナス（×2.0）」適用済み！！</span></div>' : '')
      + (session.perfectBonus ? '<div style="margin-top:8px;"><span class="combo-pill">💎 ノーダメージ完全治癒ボーナス +' + session.perfectBonus + ' HM!</span></div>' : '')
      + (showClinicBanner
        ? '<div class="explain-box ok" style="margin:12px auto 4px;max-width:540px;text-align:center;">'
          + '<div class="explain-head" style="justify-content:center;">🔓 特別コンテンツ解放！！</div>'
          + '<div class="explain-body">これまでの実習成果が認められ、<strong>「🩺 ふじじか先生と行く！本番臨床実習！」</strong>に挑戦できます！</div>'
          + '<div style="margin-top:10px;"><button class="btn btn-coral" onclick="FujimiApp.enterClinic()">🩺 さっそく実習に参加する →</button></div>'
          + '</div>'
        : '')
      + '<div style="margin:14px 0;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
      + '<span class="coin-pill">🪙 獲得コイン：+' + session.coinsEarned + ' HM（ボーナス +' + (session.bonusCoins || 0) + '）</span>'
      + '<span class="coin-pill" style="background:var(--mint-light);border-color:var(--mint);color:var(--mint-dark);">🩺 現在の所持：' + state.coins + ' HM</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">'
      + '<button class="btn btn-coral btn-lg" onclick="' + retryAttr + '">もう一度挑戦する</button>'
      + '<button class="btn btn-amber btn-lg" onclick="FujimiGacha.open()">🎰 ガチャを回す</button>'
      + (state.wrongIds.length > 0 ? '<button class="btn btn-sky" onclick="FujimiBattle.startReview()">🩹 要再診カルテ（' + state.wrongIds.length + '問）</button>' : '')
      + '<button class="btn btn-cream" onclick="goLobby()">病院ロビーへ戻る</button>'
      + '</div>'
      + '</div>'
      + '</div>';
  }

  window.FujimiBattle = {
    startDepartment: startDepartment,
    startReview: startReview,
    startExam: startExam,
    answerChoice: answerChoice,
    pickOrderItem: pickOrderItem,
    removeOrderItem: removeOrderItem,
    resetOrderItems: resetOrderItems,
    submitOrder: submitOrder,
    updateInputVal: updateInputVal,
    submitInput: submitInput,
    toggleCalc: toggleCalc,
    calcPress: calcPress,
    copyCalcToInput: copyCalcToInput,
    useSkill5050: useSkill5050,
    useSkillHint: useSkillHint,
    useSkillHeal: useSkillHeal,
    nextQuestion: nextQuestion,
    answerRevive: answerRevive,
    finishReviveStep: finishReviveStep,
    rerender: renderQuizView,
    cleanup: cleanup,
    isActive: isActive,
    isPlaying: function () { return !!(session && !session.finished); },
    getExcelChoiceQuestions: getExcelChoiceQuestions,
    getDeptGimmicks: function () { return DEPT_GIMMICKS; }
  };
})();
