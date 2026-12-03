// ============================================================================
// ホメオスタシス・カード道場（全165問：Essential / Master / 入試 / ○× / 記述カード）
// ＋ 🥋 瓦割りエンドレス連続コンボ（10問ごとに難問瓦出現・コンボ報酬・自己ベスト記録保存！）
// ＋ 全7科（プリントNo.1〜No.7）正七角形 習熟度レーダーチャート
// ============================================================================
(function () {
  'use strict';

  let dojo = null;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(arr) {
    const c = arr.slice();
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = c[i]; c[i] = c[j]; c[j] = t;
    }
    return c;
  }

  function stop() {
    if (dojo && dojo.keyHandler) {
      window.removeEventListener('keydown', dojo.keyHandler);
    }
    dojo = null;
  }

  // ==================== 瓦割りモード：段位・瓦種別・コンボ報酬 ====================
  function getKawaraTier(tileNum) {
    if (tileNum % 10 === 0) {
      if (tileNum >= 30) {
        return { isHard: true, kind: 'diamond', name: '💎 金剛の伝説瓦（超難問！）', badge: '💎 ' + tileNum + '枚目・伝説難問瓦' };
      }
      if (tileNum >= 20) {
        return { isHard: true, kind: 'gold', name: '👑 黄金の極み瓦（超難問！）', badge: '👑 ' + tileNum + '枚目・黄金難問瓦' };
      }
      return { isHard: true, kind: 'iron', name: '🔥 黒鉄の鬼瓦（難問チャレンジ！）', badge: '🔥 ' + tileNum + '枚目・黒鉄難問瓦' };
    }
    return { isHard: false, kind: 'clay', name: '🥋 いぶし銀の瓦', badge: '第 ' + tileNum + ' 枚目' };
  }

  function getKawaraTileReward(tileNum) {
    if (tileNum % 10 === 0) {
      if (tileNum >= 40) return 70;
      if (tileNum >= 30) return 60;
      if (tileNum >= 20) return 45;
      return 30;
    }
    if (tileNum >= 30) return 14;
    if (tileNum >= 20) return 12;
    if (tileNum >= 10) return 10;
    if (tileNum >= 5) return 8;
    return 6;
  }

  function getKawaraMilestoneBonus(streak) {
    if (streak >= 50) return 350;
    if (streak >= 40) return 260;
    if (streak >= 30) return 190;
    if (streak >= 20) return 125;
    if (streak >= 15) return 80;
    if (streak >= 10) return 55;
    if (streak >= 5) return 25;
    if (streak >= 3) return 10;
    return 0;
  }

  function getKawaraBeltTitle(streak) {
    if (streak >= 50) return '👑 伝説のホメオスタシス拳聖';
    if (streak >= 30) return '🔥 免許皆伝・金剛瓦師範';
    if (streak >= 20) return '⚫ 黒帯の黄金瓦師範代';
    if (streak >= 10) return '🟤 茶帯の黒鉄瓦割り手';
    if (streak >= 5)  return '🟢 緑帯の恒常性門下生';
    return '🥋 白帯の見習い実習生';
  }

  function buildKawaraPools() {
    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    const coreQs = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
    const normal = [];
    const hard = [];

    cards.forEach(function (c) {
      if (c.format !== '単語・語句' || !Array.isArray(c.distractors) || c.distractors.length < 3) return;
      const item = {
        id: c.id,
        dept: c.dept || 1,
        printLabel: c.printLabel || ('No.' + (c.dept || 1)),
        q: c.q,
        a: c.a,
        distractors: c.distractors.slice(0, 3),
        explain: c.explain || '重要な基本事項をしっかり押さえよう！',
        essential: !!c.essential,
        examLevel: !!c.examLevel,
        diff: c.diff || (c.examLevel ? 3 : (c.essential ? 1 : 2)),
        visual: null
      };
      if (item.examLevel || item.diff >= 3) hard.push(item);
      else normal.push(item);
    });

    coreQs.forEach(function (q) {
      if (q.type !== 'choice' || !Array.isArray(q.choices) || q.choices.length < 4) return;
      const diff = q.diff || 1;
      if (diff < 3 && q.visual) return;
      const ans = q.choices[q.answer];
      const dist = q.choices.filter(function (_, idx) { return idx !== q.answer; }).slice(0, 3);
      const item = {
        id: q.id,
        dept: q.dept || 1,
        printLabel: 'プリント No.' + (q.dept || 1) + (q.tag ? ('・' + q.tag) : ''),
        q: q.q,
        a: ans,
        distractors: dist,
        explain: q.explain || '',
        essential: diff === 1,
        examLevel: diff >= 3,
        diff: diff,
        visual: q.visual || null
      };
      if (diff >= 3) hard.push(item);
      else normal.push(item);
    });

    return { normal: normal, hard: hard };
  }

  function drawNextKawaraItem() {
    const tileNum = dojo.streak + 1;
    const isHard = tileNum % 10 === 0;
    const lastId = dojo.currentItem ? dojo.currentItem.id : null;
    if (isHard) {
      if (dojo.hardQueue.length === 0) dojo.hardQueue = shuffle(dojo.hardPool);
      if (dojo.hardQueue.length > 1 && dojo.hardQueue[0].id === lastId) {
        dojo.hardQueue.push(dojo.hardQueue.shift());
      }
      return dojo.hardQueue.shift();
    }
    if (dojo.normalQueue.length === 0) dojo.normalQueue = shuffle(dojo.normalPool);
    if (dojo.normalQueue.length > 1 && dojo.normalQueue[0].id === lastId) {
      dojo.normalQueue.push(dojo.normalQueue.shift());
    }
    return dojo.normalQueue.shift();
  }

  function renderKawaraTileSVG(tier, stateMode) {
    // stateMode: 'ready' | 'broken' | 'fail'
    const palettes = {
      clay:    { top: '#94a3b8', mid: '#475569', bot: '#1e293b', rim: '#cbd5e1', crack: '#fde047' },
      iron:    { top: '#475569', mid: '#1e1b4b', bot: '#09090b', rim: '#f97316', crack: '#fb923c' },
      gold:    { top: '#fef08a', mid: '#d97706', bot: '#78350f', rim: '#fef9c3', crack: '#ffffff' },
      diamond: { top: '#a5f3fc', mid: '#0284c7', bot: '#0f172a', rim: '#e0f2fe', crack: '#ffffff' }
    };
    const p = palettes[tier.kind] || palettes.clay;
    const isBroken = stateMode === 'broken';
    const isFail = stateMode === 'fail';

    if (isBroken) {
      return '<svg viewBox="0 0 220 92" class="kawara-svg is-broken" xmlns="http://www.w3.org/2000/svg">'
        // 衝撃波
        + '<circle cx="110" cy="48" r="28" fill="none" stroke="' + p.crack + '" stroke-width="4" class="kawara-shock"/>'
        // 飛び散る破片
        + '<polygon points="104,34 112,24 116,36" fill="' + p.top + '" class="kawara-shard-u"/>'
        + '<polygon points="94,46 102,42 98,52" fill="' + p.rim + '" class="kawara-shard-l"/>'
        + '<polygon points="124,44 132,48 122,53" fill="' + p.rim + '" class="kawara-shard-r"/>'
        // 木台
        + '<rect x="18" y="64" width="26" height="22" rx="4" fill="#b4834b" stroke="#6f4e29" stroke-width="2"/>'
        + '<rect x="176" y="64" width="26" height="22" rx="4" fill="#b4834b" stroke="#6f4e29" stroke-width="2"/>'
        // 左半分（割れて左へ傾く）
        + '<g class="kawara-half-l">'
        + '<path d="M26 42 L106 42 L100 54 L108 66 L26 66 Z" fill="' + p.mid + '" stroke="' + p.rim + '" stroke-width="2.2"/>'
        + '<path d="M26 42 L106 42 L103 48 L26 48 Z" fill="' + p.top + '" opacity="0.72"/>'
        + '</g>'
        // 右半分（割れて右へ傾く）
        + '<g class="kawara-half-r">'
        + '<path d="M114 42 L194 42 L194 66 L112 66 L118 54 Z" fill="' + p.mid + '" stroke="' + p.rim + '" stroke-width="2.2"/>'
        + '<path d="M114 42 L194 42 L194 48 L116 48 Z" fill="' + p.top + '" opacity="0.72"/>'
        + '</g>'
        + '</svg>';
    }

    return '<svg viewBox="0 0 220 92" class="kawara-svg ' + (isFail ? 'is-fail' : (tier.isHard ? 'is-hard-ready' : '')) + '" xmlns="http://www.w3.org/2000/svg">'
      // 木台
      + '<rect x="18" y="64" width="26" height="22" rx="4" fill="#b4834b" stroke="#6f4e29" stroke-width="2"/>'
      + '<rect x="176" y="64" width="26" height="22" rx="4" fill="#b4834b" stroke="#6f4e29" stroke-width="2"/>'
      // 下積み影瓦（2枚目演出）
      + '<rect x="30" y="54" width="160" height="12" rx="4" fill="' + p.bot + '" stroke="' + p.rim + '" stroke-width="1.4" opacity="0.75"/>'
      // メイン瓦
      + '<rect x="26" y="34" width="168" height="24" rx="5" fill="' + p.mid + '" stroke="' + p.rim + '" stroke-width="2.4"/>'
      + '<rect x="28" y="35" width="164" height="7" rx="3" fill="' + p.top + '" opacity="0.7"/>'
      + (tier.isHard
        ? '<text x="110" y="50" text-anchor="middle" font-size="11" font-weight="900" fill="' + (tier.kind === 'gold' ? '#78350f' : '#fef08a') + '">'
          + (tier.kind === 'diamond' ? '💎 伝説難問瓦' : (tier.kind === 'gold' ? '👑 黄金難問瓦' : '🔥 黒鉄難問瓦')) + '</text>'
        : '<text x="110" y="50" text-anchor="middle" font-size="10.5" font-weight="900" fill="#f8fafc">第 ' + (dojo ? (dojo.streak + 1) : 1) + ' 枚目の瓦</text>')
      + (isFail ? '<text x="110" y="24" text-anchor="middle" font-size="12" font-weight="900" fill="#dc2626">💥 弾かれた…！</text>' : '')
      + '</svg>';
  }

  function openMenu() {
    if (window.playTone) window.playTone('tap');
    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    const essCount = cards.filter(function (c) { return c.essential && c.format === '単語・語句'; }).length;
    const mstCount = cards.filter(function (c) { return c.format === '単語・語句'; }).length;
    const examCount = cards.filter(function (c) { return c.examLevel && c.format === '単語・語句'; }).length;
    const oxCount = cards.filter(function (c) { return c.format === '○×'; }).length;
    const descCount = cards.filter(function (c) { return c.format === '記述'; }).length;
    const bestKawara = (window.FujimiApp && window.FujimiApp.state) ? (window.FujimiApp.state.dojoKawaraBest || 0) : 0;

    const body = document.getElementById('customModalBody');
    if (!body) return;
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📚 ホメオスタシス・ランダム道場（学習カード全' + cards.length + '問）</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="sensei-bar">'
      + '<div>' + window.FujimiArt.getFujijikaHTML('normal', 68) + '</div>'
      + '<div style="flex:1;"><div class="speech-speaker">🩺 ふじじか先生</div>'
      + '<div style="font-size:13px;font-weight:800;">体内環境プリントNo.1〜No.7の厳選カード全' + cards.length + '問を収録！定番の10問特訓に加えて、連続コンボ記録を残せる<strong>「🥋 瓦割りモード」</strong>にも挑戦しよう！</div></div>'
      + '</div>'

      // 瓦割りエンドレス連続コンボ（フルワイド特別カード）
      + '<div class="kawara-menu-banner">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">'
      + '<div>'
      + '<span class="kawara-menu-kicker">🥋 ENDLESS COMBO CHALLENGE — 記録保存＆コンボ報酬</span>'
      + '<h3 style="margin:3px 0 4px;font-size:18px;font-weight:900;color:#fffdf8;">🥋 瓦割りエンドレス連続コンボ</h3>'
      + '<p style="margin:0;font-size:12.5px;font-weight:800;color:#fde68a;line-height:1.5;">1問正解ごとに瓦を1枚ブチ割るサドンデス連続挑戦！<strong>10問ごと（10・20・30枚目…）に難問瓦が出現</strong>し、連続コンボ数に応じて獲得 HM もどんどんアップ！</p>'
      + '</div>'
      + '<div style="text-align:right;min-width:158px;">'
      + '<div class="kawara-best-chip">🏆 自己ベスト：<strong>' + bestKawara + ' 連続</strong></div>'
      + '<div style="font-size:10.5px;font-weight:800;color:#e2e8f0;margin:3px 0 8px;">' + esc(getKawaraBeltTitle(bestKawara)) + '</div>'
      + '<button class="btn btn-amber" style="width:100%;" onclick="FujimiDojo.start(\'kawara\')">🥋 瓦割りに挑む！</button>'
      + '</div>'
      + '</div>'
      + '</div>'

      + '<div class="dojo-menu-grid">'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--mint-dark);">定期テスト必須</span>'
      + '<h3>📗 Essential 基礎4択（10問）</h3>'
      + '<p>必須用語プール（' + essCount + '問）からランダム出題！まずはここを固めよう。</p>'
      + '<button class="btn btn-mint" onclick="FujimiDojo.start(\'essential\')">Essential特訓開始</button>'
      + '</div>'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--sky-dark);">全7プリント網羅</span>'
      + '<h3>📘 Master 全範囲4択（10問）</h3>'
      + '<p>全' + mstCount + '問から出題！PVループ・酸素解離・イヌリンまで完全網羅。</p>'
      + '<button class="btn btn-sky" onclick="FujimiDojo.start(\'master\')">Master特訓開始</button>'
      + '</div>'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--coral-dark);">スピード判定</span>'
      + '<h3>⚡ ○× 恒常性トリアージ（10問）</h3>'
      + '<p>「肺動脈＝静脈血」などのひっかけを見抜く○×問題（全' + oxCount + '問）！</p>'
      + '<button class="btn btn-coral" onclick="FujimiDojo.start(\'ox\')">○×特訓開始</button>'
      + '</div>'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--amber-dark);">高難度・記述</span>'
      + '<h3>🔥 入試レベル4択 ＆ 記述カード</h3>'
      + '<p>入試4択（' + examCount + '問・1問+16 HM！）や、記述フラッシュカード（' + descCount + '問）に挑戦！</p>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-amber btn-sm" style="flex:1;" onclick="FujimiDojo.start(\'exam\')">入試4択</button>'
      + '<button class="btn btn-cream btn-sm" style="flex:1;" onclick="FujimiDojo.start(\'desc\')">記述カード</button>'
      + '</div>'
      + '</div>'
      + '</div>';
    document.getElementById('customModal').classList.add('open');
  }

  function start(mode) {
    if (window.FujimiHours && window.FujimiHours.checkAndBlockIfClosed()) return;
    if (window.closeCustomModal) window.closeCustomModal();
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) window.FujimiApp.stopOtherModes('dojo');
    stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone(mode === 'kawara' ? 'crit' : 'tap');
      window.FujimiAudio.playSceneBgm(mode === 'kawara' ? 'boss' : 'battle');
    }

    if (mode === 'kawara') {
      const pools = buildKawaraPools();
      const prevBest = (window.FujimiApp && window.FujimiApp.state) ? (window.FujimiApp.state.dojoKawaraBest || 0) : 0;
      dojo = {
        mode: 'kawara',
        title: '🥋 瓦割りエンドレス連続コンボ',
        normalPool: pools.normal,
        hardPool: pools.hard,
        normalQueue: shuffle(pools.normal),
        hardQueue: shuffle(pools.hard),
        currentItem: null,
        streak: 0,
        hardCleared: 0,
        prevBest: prevBest,
        isNewRecord: false,
        coinsEarned: 0,
        milestoneBonus: 0,
        recordBonus: 0,
        lastCoinGain: 0,
        answered: false,
        correct: false,
        pickedChoice: -1,
        choices: [],
        finished: false,
        endedByRetire: false,
        keyHandler: null
      };

      dojo.keyHandler = function (e) {
        if (!dojo || dojo.mode !== 'kawara' || dojo.finished) return;
        if (document.querySelector('.modal-backdrop.open')) return;
        if (!dojo.answered && ['1', '2', '3', '4'].indexOf(e.key) !== -1) {
          e.preventDefault();
          answerChoice(parseInt(e.key, 10) - 1);
        } else if (dojo.answered && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          next();
        }
      };
      window.addEventListener('keydown', dojo.keyHandler);

      prepareKawaraCurrent();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    let pool = [];
    let title = '';
    if (mode === 'essential') {
      title = '📗 Essential 基礎4択道場（10問）';
      pool = cards.filter(function (c) { return c.essential && c.format === '単語・語句' && c.distractors.length >= 3; });
    } else if (mode === 'master') {
      title = '📘 Master 全範囲4択道場（10問）';
      pool = cards.filter(function (c) { return c.format === '単語・語句' && c.distractors.length >= 3; });
    } else if (mode === 'exam') {
      title = '🔥 入試レベル挑戦道場（10問）';
      pool = cards.filter(function (c) { return c.examLevel && c.format === '単語・語句' && c.distractors.length >= 3; });
    } else if (mode === 'ox') {
      title = '⚡ ○× 恒常性トリアージ（10問）';
      pool = cards.filter(function (c) { return c.format === '○×'; });
    } else {
      title = '🃏 記述フラッシュカード道場（10問）';
      pool = cards.filter(function (c) { return c.format === '記述'; });
    }

    const picked = shuffle(pool).slice(0, 10);
    if (picked.length === 0) return;

    dojo = {
      mode: mode,
      title: title,
      items: picked,
      idx: 0,
      score: 0,
      coinsEarned: 0,
      lastCoinGain: 0,
      answered: false,
      flipped: false,
      correct: false,
      pickedChoice: -1,
      choices: [],
      finished: false,
      keyHandler: null
    };
    prepareCurrent();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function prepareKawaraCurrent() {
    if (!dojo || dojo.mode !== 'kawara') return;
    const item = drawNextKawaraItem();
    dojo.currentItem = item;
    dojo.answered = false;
    dojo.correct = false;
    dojo.pickedChoice = -1;
    dojo.lastCoinGain = 0;
    dojo.choices = shuffle([
      { text: item.a, isCorrect: true },
      { text: item.distractors[0], isCorrect: false },
      { text: item.distractors[1], isCorrect: false },
      { text: item.distractors[2], isCorrect: false }
    ]);
  }

  function prepareCurrent() {
    if (!dojo) return;
    const item = dojo.items[dojo.idx];
    dojo.answered = false;
    dojo.flipped = false;
    dojo.correct = false;
    dojo.pickedChoice = -1;
    dojo.lastCoinGain = 0;
    if (dojo.mode === 'ox') {
      const ansIsO = item.a.indexOf('○') !== -1 || item.a.indexOf('◯') !== -1;
      dojo.choices = [
        { text: '⭕ 正しい（○）', isCorrect: ansIsO },
        { text: '❌ まちがい（×）', isCorrect: !ansIsO }
      ];
    } else if (dojo.mode === 'desc') {
      dojo.choices = [];
    } else {
      dojo.choices = shuffle([
        { text: item.a, isCorrect: true },
        { text: item.distractors[0], isCorrect: false },
        { text: item.distractors[1], isCorrect: false },
        { text: item.distractors[2], isCorrect: false }
      ]);
    }
  }

  function answerChoice(idx) {
    if (!dojo || dojo.answered || dojo.finished) return;
    const chosen = dojo.choices[idx];
    if (!chosen) return;
    const state = window.FujimiApp.state;

    // 瓦割りモードの回答処理
    if (dojo.mode === 'kawara') {
      const item = dojo.currentItem;
      const tileNum = dojo.streak + 1;
      const tier = getKawaraTier(tileNum);
      dojo.answered = true;
      dojo.pickedChoice = idx;
      dojo.correct = chosen.isCorrect;

      state.totalAnswered += 1;
      window.FujimiApp.recordDeptStat(item.dept, chosen.isCorrect);

      if (chosen.isCorrect) {
        const gain = getKawaraTileReward(tileNum);
        dojo.streak += 1;
        if (tier.isHard) dojo.hardCleared += 1;
        dojo.coinsEarned += gain;
        dojo.lastCoinGain = gain;
        state.totalCorrect += 1;
        state.coins = (state.coins || 0) + gain;
        state.wrongIds = state.wrongIds.filter(function (id) { return id !== item.id; });

        if (dojo.streak > (state.dojoKawaraBest || 0)) {
          state.dojoKawaraBest = dojo.streak;
          dojo.isNewRecord = true;
        }
        if (window.playTone) window.playTone(tier.isHard ? 'kawaraHardBreak' : 'kawaraBreak');
      } else {
        if (state.wrongIds.indexOf(item.id) === -1) {
          state.wrongIds.push(item.id);
        }
        if (window.playTone) window.playTone('kawaraFail');
      }
      window.FujimiApp.saveState();
      render();
      return;
    }

    // 通常の10問道場コース
    const item = dojo.items[dojo.idx];
    dojo.answered = true;
    dojo.pickedChoice = idx;
    dojo.correct = chosen.isCorrect;

    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(item.dept, chosen.isCorrect);

    if (chosen.isCorrect) {
      const gain = (item.examLevel || (item.diff || 1) >= 3) ? 16 : ((item.diff || 1) === 2 ? 11 : 8);
      dojo.score += 1;
      dojo.coinsEarned += gain;
      dojo.lastCoinGain = gain;
      state.totalCorrect += 1;
      state.coins = (state.coins || 0) + gain;
      state.wrongIds = state.wrongIds.filter(function (id) { return id !== item.id; });
      if (window.playTone) window.playTone('ok');
    } else {
      if (item.format === '単語・語句' && state.wrongIds.indexOf(item.id) === -1) {
        state.wrongIds.push(item.id);
      }
      if (window.playTone) window.playTone('ng');
    }
    window.FujimiApp.saveState();
    render();
  }

  function finishKawara(byRetire) {
    if (!dojo || dojo.mode !== 'kawara' || dojo.finished) return;
    dojo.finished = true;
    dojo.endedByRetire = !!byRetire;
    if (dojo.keyHandler) {
      window.removeEventListener('keydown', dojo.keyHandler);
      dojo.keyHandler = null;
    }

    const state = window.FujimiApp.state;
    const streak = dojo.streak;
    if (streak > (state.dojoKawaraBest || 0)) {
      state.dojoKawaraBest = streak;
      dojo.isNewRecord = true;
    }
    const mBonus = getKawaraMilestoneBonus(streak);
    const rBonus = (dojo.isNewRecord && streak >= 3) ? 25 : 0;
    const totalExtra = mBonus + rBonus;
    dojo.milestoneBonus = mBonus;
    dojo.recordBonus = rBonus;
    dojo.coinsEarned += totalExtra;
    if (totalExtra > 0) {
      state.coins = (state.coins || 0) + totalExtra;
    }

    const kRank = streak >= 20 ? 'S' : (streak >= 10 ? 'A' : (streak >= 5 ? 'B' : 'C'));
    const belt = getKawaraBeltTitle(streak);
    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'dojo',
        title: '🥋 瓦割り連続コンボ',
        detail: streak + '枚連続（難問瓦' + dojo.hardCleared + '枚撃破・' + belt + '）',
        rank: kRank,
        coins: dojo.coinsEarned
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone(streak >= 10 ? 'fanfare' : 'ok');
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('lobby');
    render();
  }

  function retireKawara() {
    if (!dojo || dojo.mode !== 'kawara' || dojo.finished || dojo.streak <= 0) return;
    finishKawara(true);
  }

  function flipCard() {
    if (!dojo || dojo.mode !== 'desc') return;
    dojo.flipped = true;
    if (window.playTone) window.playTone('tap');
    render();
  }

  function gradeDesc(understood) {
    if (!dojo || dojo.answered) return;
    const item = dojo.items[dojo.idx];
    dojo.answered = true;
    dojo.correct = !!understood;
    const state = window.FujimiApp.state;
    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(item.dept, !!understood);
    if (understood) {
      const gain = (item.examLevel || (item.diff || 1) >= 3) ? 14 : 10;
      dojo.score += 1;
      dojo.coinsEarned += gain;
      state.totalCorrect += 1;
      state.coins = (state.coins || 0) + gain;
      if (window.playTone) window.playTone('ok');
    } else {
      if (window.playTone) window.playTone('tap');
    }
    window.FujimiApp.saveState();
    next();
  }

  function next() {
    if (!dojo) return;
    if (dojo.mode === 'kawara') {
      if (!dojo.answered) return;
      if (!dojo.correct) {
        finishKawara(false);
        return;
      }
      prepareKawaraCurrent();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (dojo.idx + 1 >= dojo.items.length) {
      dojo.finished = true;
      const highBonus = dojo.mode === 'exam' ? 55 : ((dojo.mode === 'master' || dojo.mode === 'desc') ? 42 : 35);
      const bonus = dojo.score >= 8 ? highBonus : 15;
      dojo.coinsEarned += bonus;
      window.FujimiApp.addCoins(bonus);
      const dRank = dojo.score >= 9 ? 'S' : (dojo.score >= 7 ? 'A' : (dojo.score >= 5 ? 'B' : 'C'));
      if (window.FujimiApp && window.FujimiApp.logActivity) {
        window.FujimiApp.logActivity({
          cat: 'dojo',
          title: dojo.title,
          detail: dojo.score + ' / ' + dojo.items.length + ' 問正解',
          rank: dRank,
          coins: dojo.coinsEarned
        });
      }
      if (window.playTone) window.playTone('fanfare');
      render();
      return;
    }
    dojo.idx += 1;
    prepareCurrent();
    render();
  }

  function renderKawaraView(app) {
    const state = window.FujimiApp.state;

    // 結果発表画面
    if (dojo.finished) {
      const streak = dojo.streak;
      const rank = streak >= 20 ? 'S' : (streak >= 10 ? 'A' : (streak >= 5 ? 'B' : 'C'));
      const belt = getKawaraBeltTitle(streak);
      const best = state.dojoKawaraBest || streak;
      const nextGoal = streak < 5 ? 5 : (streak < 10 ? 10 : (streak < 20 ? 20 : (streak < 30 ? 30 : 50)));
      const nextBonus = getKawaraMilestoneBonus(nextGoal);

      app.innerHTML = ''
        + '<div class="chart-card pop-in result-hero">'
        + '<div class="kawara-res-hero">'
        + '<div style="font-size:12px;font-weight:900;letter-spacing:0.12em;color:#fde68a;">🥋 瓦割りエンドレス道場 — ' + (dojo.endedByRetire ? '記録確定！' : '挑戦終了！') + '</div>'
        + '<div class="kawara-res-big">' + streak + ' <span>枚連続撃破!!</span></div>'
        + '<div style="font-size:15px;font-weight:900;color:#fffdf8;">称号：' + esc(belt) + '</div>'
        + '</div>'
        + '<div style="margin-top:10px;display:flex;justify-content:center;">' + window.FujimiArt.getFujijikaHTML(streak >= 10 ? 'celebrate' : 'happy', 118) + '</div>'
        + '<div style="display:inline-flex;align-items:center;gap:12px;margin:6px 0;">'
        + '<span class="rank-badge rank-' + rank + '" style="width:52px;height:52px;font-size:26px;">' + rank + '</span>'
        + '<div style="text-align:left;font-size:13px;font-weight:900;color:var(--ink);">'
        + '<div>🏆 歴代最高記録：<strong>' + best + ' 枚連続</strong></div>'
        + '<div>🔥 撃破した難問瓦（10の倍数）：<strong>' + dojo.hardCleared + ' 枚</strong></div>'
        + '</div>'
        + '</div>'
        + (dojo.isNewRecord && streak > 0 ? '<div style="margin:6px 0;"><span class="combo-pill">🎉 自己ベスト更新!!' + (dojo.recordBonus > 0 ? ('（+' + dojo.recordBonus + ' HM）') : '') + '</span></div>' : '')
        + '<div style="margin:10px 0;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">'
        + '<span class="coin-pill">🪙 合計獲得：+' + dojo.coinsEarned + ' HM'
        + (dojo.milestoneBonus > 0 ? ('（コンボ到達ボーナス +' + dojo.milestoneBonus + ' 込）') : '') + '</span>'
        + '<span class="coin-pill" style="background:var(--mint-light);border-color:var(--mint);color:var(--mint-dark);">🩺 所持：' + state.coins + ' HM</span>'
        + '</div>'
        + '<div class="memo-box" style="max-width:520px;margin:10px auto;text-align:left;">'
        + '🎯 <strong>コンボ報酬ガイド：</strong>5枚で+25、10枚（黒鉄難問瓦）突破で単発+30＆到達+55、20枚（黄金難問瓦）で単発+45＆到達+125、30枚（金剛難問瓦）で単発+60＆到達+190 HM！'
        + (streak < 50 ? ('<br>次は <strong>' + nextGoal + ' 連続</strong>（到達ボーナス +' + nextBonus + ' HM）を目指そう！') : '<br>👑 50連続拳聖の境地！お見事です！')
        + '</div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.start(\'kawara\')">🥋 もう1回 瓦割り！</button>'
        + '<button class="btn btn-amber" onclick="FujimiGacha.open()">🎰 ガチャを回す</button>'
        + '<button class="btn btn-sky" onclick="FujimiDojo.openMenu()">道場メニュー</button>'
        + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ</button>'
        + '</div></div>';
      return;
    }

    // プレイ画面
    const item = dojo.currentItem;
    const displayTileNum = dojo.answered && dojo.correct ? dojo.streak : (dojo.streak + 1);
    const tier = getKawaraTier(displayTileNum);
    const tileReward = getKawaraTileReward(displayTileNum);
    const best = Math.max(state.dojoKawaraBest || 0, dojo.streak);
    const posInTen = ((displayTileNum - 1) % 10) + 1; // 1..10
    const remainToHard = 10 - posInTen;
    const tileVisualState = dojo.answered ? (dojo.correct ? 'broken' : 'fail') : 'ready';

    // 10枚ごとの進捗ドット（10個目が難問瓦マーク！）
    let stepDots = '';
    for (let i = 1; i <= 10; i++) {
      const done = (dojo.answered && dojo.correct) ? (i <= posInTen) : (i < posInTen);
      const isNow = i === posInTen && !(dojo.answered && dojo.correct);
      const isBossDot = i === 10;
      const cls = done ? 'is-done' : (isNow ? 'is-now' : '');
      stepDots += '<span class="kawara-dot ' + cls + (isBossDot ? ' is-hard-dot' : '') + '">'
        + (isBossDot ? '🔥' : (done ? '✓' : i)) + '</span>';
    }

    const letters = ['A', 'B', 'C', 'D'];
    const btns = dojo.choices.map(function (c, i) {
      let cls = 'choice-btn';
      let mark = '';
      if (dojo.answered) {
        if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
        else if (dojo.pickedChoice === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
        else cls += ' dimmed';
      }
      return '<button class="' + cls + '" ' + (dojo.answered ? 'disabled' : 'onclick="FujimiDojo.answerChoice(' + i + ')"') + '>'
        + '<span class="choice-letter">' + letters[i] + '</span>'
        + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
    }).join('');

    const kawaraWrongHtml = (dojo.answered && Array.isArray(dojo.choices) && window.FujimiWrongReasons)
      ? window.FujimiWrongReasons.renderBreakdownHTML(dojo.choices.map(function (c, i) {
          return { label: letters[i] || '', text: c.text, isCorrect: c.isCorrect, isPicked: dojo.pickedChoice === i };
        }), { qId: item.id })
      : '';

    const explainHtml = dojo.answered
      ? '<div class="explain-box ' + (dojo.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">'
        + (dojo.correct
          ? ((tier.isHard ? '🔥 難問瓦ブチ割り!! ' : '💥 パキーン!! ') + dojo.streak + ' 枚連続撃破！ <span class="q-pill" style="background:#fef3c7;color:#92400e;border-color:#f59e0b;margin-left:6px;">🪙 +' + dojo.lastCoinGain + ' HM' + (tier.isHard ? '（難問瓦ボーナス！）' : '') + '</span>')
          : '💥 拳が弾かれた…！正解は【' + esc(item.a) + '】')
        + '</div>'
        + '<div class="explain-body">' + esc(item.explain) + '</div>'
        + kawaraWrongHtml
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.next()">'
        + (dojo.correct ? ('次の瓦（第' + (dojo.streak + 1) + '枚目）へ！ →') : '🥋 記録と報酬を確認する →')
        + '</button>'
        + '</div></div>'
      : '';

    const visualHtml = (item.visual && window.FujimiLabs)
      ? window.FujimiLabs.renderVisual(item.visual, 'kw_' + displayTileNum + '_' + item.id, dojo.answered)
      : '';

    app.innerHTML = ''
      + '<div class="chart-card ' + (tier.isHard ? 'kawara-card-hard' : '') + '">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--coral-dark);">🥋 ホメオスタシス瓦割り道場（10問ごとに難問瓦出現！）</div>'
      + '<div style="font-size:16px;font-weight:900;color:var(--ink);">' + esc(tier.badge) + ' ／ ' + esc(getKawaraBeltTitle(dojo.streak)) + '</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + (dojo.streak > 0 && !dojo.answered
        ? '<button class="btn btn-amber btn-sm" onclick="FujimiDojo.retireKawara()">🏁 記録確定して終了</button>'
        : '')
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + item.dept + ')">📖 No.' + item.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div></div>'

      // 瓦割りステージパネル
      + '<div class="kawara-stage is-' + tier.kind + '">'
      + '<div class="kawara-stat-col">'
      + '<div class="kawara-streak-num">🔥 <strong>' + dojo.streak + '</strong> <span>連続</span></div>'
      + '<div class="kawara-best-line">🏆 最高記録：<strong>' + best + ' 枚</strong>' + (dojo.isNewRecord ? ' <span class="kawara-new-tag">NEW!</span>' : '') + '</div>'
      + '<div class="kawara-coin-line">🪙 今回獲得：<strong>+' + dojo.coinsEarned + ' HM</strong></div>'
      + '</div>'

      + '<div class="kawara-tile-col">'
      + renderKawaraTileSVG(tier, tileVisualState)
      + '<div class="kawara-tile-caption">'
      + (tier.isHard
        ? ('<strong>' + esc(tier.name) + '</strong> — 撃破で <strong>+' + tileReward + ' HM!!</strong>')
        : ('撃破報酬 <strong>+' + tileReward + ' HM</strong> ／ 次の難問瓦まであと <strong>' + remainToHard + '</strong> 枚'))
      + '</div>'
      + '</div>'
      + '</div>'

      // 10枚サイクル・難問カウントバー
      + '<div class="kawara-ten-bar">'
      + '<span style="font-size:11px;font-weight:900;color:var(--oak-dark);white-space:nowrap;">難問瓦まで：</span>'
      + '<div class="kawara-dots-row">' + stepDots + '</div>'
      + '</div>'

      + '<div class="q-badge-row">'
      + '<span class="q-pill">🏷 ' + esc(item.printLabel) + '</span>'
      + (tier.isHard
        ? '<span class="q-pill" style="background:#dc2626;color:#fff;border-color:#991b1b;">🔥 10問目・難問瓦チャレンジ（+' + tileReward + ' HM）</span>'
        : '<span class="q-pill" style="background:#fef3c7;color:#92400e;border-color:#f59e0b;">🪙 この瓦：+' + tileReward + ' HM</span>')
      + '</div>'
      + '<h2 class="q-text">' + esc(item.q) + '</h2>'
      + visualHtml
      + '<div class="stack-sm">' + btns + '</div>'
      + explainHtml
      + '</div>';
  }

  function render() {
    const app = document.getElementById('app');
    if (!app || !dojo) return;

    if (dojo.mode === 'kawara') {
      renderKawaraView(app);
      return;
    }

    if (dojo.finished) {
      const rank = dojo.score >= 9 ? 'S' : (dojo.score >= 7 ? 'A' : (dojo.score >= 5 ? 'B' : 'C'));
      app.innerHTML = ''
        + '<div class="chart-card pop-in result-hero">'
        + '<div>' + window.FujimiArt.getFujijikaHTML(rank === 'S' || rank === 'A' ? 'celebrate' : 'happy', 132) + '</div>'
        + '<div style="font-size:13px;font-weight:900;color:var(--oak-dark);margin-top:6px;">' + esc(dojo.title) + '</div>'
        + '<h2 style="margin:6px 0;font-size:21px;font-weight:900;">ランダム道場 特訓完了！</h2>'
        + '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
        + '<span class="rank-badge rank-' + rank + '" style="width:52px;height:52px;font-size:26px;">' + rank + '</span>'
        + '<span class="result-score" style="margin:0;">' + dojo.score + ' / ' + dojo.items.length + '</span>'
        + '</div>'
        + '<div style="margin:12px 0;"><span class="coin-pill">🪙 獲得コイン +' + dojo.coinsEarned + ' HM</span></div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.start(\'' + dojo.mode + '\')">もう10問チャレンジ！</button>'
        + '<button class="btn btn-amber" onclick="FujimiDojo.start(\'kawara\')">🥋 瓦割りに挑む！</button>'
        + '<button class="btn btn-sky" onclick="FujimiDojo.openMenu()">別コースを選ぶ</button>'
        + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ戻る</button>'
        + '</div></div>';
      return;
    }

    const item = dojo.items[dojo.idx];
    const pct = Math.round(((dojo.idx + (dojo.answered ? 1 : 0)) / dojo.items.length) * 100);

    let interactionHtml = '';
    if (dojo.mode === 'desc') {
      interactionHtml = !dojo.flipped
        ? '<div class="flashcard-front">'
          + '<div style="font-size:13px;font-weight:800;color:var(--ink-soft);margin-bottom:12px;">頭の中で答えを組み立てたら、カードをめくって確認しよう！</div>'
          + '<button class="btn btn-amber btn-lg" onclick="FujimiDojo.flipCard()">🃏 解答をめくる</button>'
          + '</div>'
        : '<div class="flashcard-back pop-in">'
          + '<div style="font-size:12px;font-weight:900;color:var(--mint-dark);margin-bottom:4px;">✅ 模範解答</div>'
          + '<div style="font-size:15.5px;font-weight:900;color:var(--ink);margin-bottom:10px;">' + esc(item.a) + '</div>'
          + (item.explain ? '<div style="font-size:12.5px;font-weight:700;color:var(--ink-soft);margin-bottom:14px;">📝 ' + esc(item.explain) + '</div>' : '')
          + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
          + '<button class="btn btn-mint btn-lg" onclick="FujimiDojo.gradeDesc(true)">⭕ ばっちり説明できた！</button>'
          + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.gradeDesc(false)">📖 もう一度復習したい</button>'
          + '</div></div>';
    } else {
      const letters = dojo.mode === 'ox' ? ['○', '×'] : ['A', 'B', 'C', 'D'];
      const btns = dojo.choices.map(function (c, i) {
        let cls = 'choice-btn';
        let mark = '';
        if (dojo.answered) {
          if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
          else if (dojo.pickedChoice === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
          else cls += ' dimmed';
        }
        return '<button class="' + cls + '" ' + (dojo.answered ? 'disabled' : 'onclick="FujimiDojo.answerChoice(' + i + ')"') + '>'
          + '<span class="choice-letter">' + letters[i] + '</span>'
          + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
      }).join('');
      interactionHtml = '<div class="stack-sm">' + btns + '</div>';
    }

    const dojoCoinPill = (dojo.correct && dojo.lastCoinGain)
      ? ' <span class="q-pill" style="background:#fef3c7;color:#92400e;border-color:#f59e0b;margin-left:6px;">🪙 +' + dojo.lastCoinGain + ' HM' + ((item.examLevel || (item.diff || 1) >= 3) ? '（難問ボーナス！）' : '') + '</span>'
      : '';
    const dojoWrongHtml = (dojo.answered && dojo.mode !== 'desc' && dojo.mode !== 'ox' && Array.isArray(dojo.choices) && window.FujimiWrongReasons)
      ? window.FujimiWrongReasons.renderBreakdownHTML(dojo.choices.map(function (c, i) {
          return { label: ['A', 'B', 'C', 'D'][i] || '', text: c.text, isCorrect: c.isCorrect, isPicked: dojo.pickedChoice === i };
        }), { qId: item.id })
      : '';
    const explainHtml = dojo.answered && dojo.mode !== 'desc'
      ? '<div class="explain-box ' + (dojo.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">' + (dojo.correct ? '⭕ 正解！' : '❌ おしい！正解は【' + esc(item.a) + '】') + dojoCoinPill + '</div>'
        + '<div class="explain-body">' + esc(item.explain || '重要な基本事項をしっかり押さえよう！') + '</div>'
        + dojoWrongHtml
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.next()">' + (dojo.idx + 1 >= dojo.items.length ? '結果を見る →' : '次のカードへ →') + '</button>'
        + '</div></div>'
      : '';

    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);">' + esc(dojo.title) + '</div>'
      + '<div style="font-size:15px;font-weight:900;color:var(--ink);">カード ' + (dojo.idx + 1) + ' / ' + dojo.items.length + '（正解 ' + dojo.score + '）</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + item.dept + ')">📖 No.' + item.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div></div>'
      + '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>'
      + '<div class="q-badge-row">'
      + '<span class="q-pill">🏷 ' + esc(item.printLabel) + '</span>'
      + (item.essential ? '<span class="q-pill" style="background:var(--mint-light);color:var(--mint-dark);border-color:#a7e0cb;">Essential</span>' : '')
      + (item.examLevel ? '<span class="q-pill" style="background:var(--coral-light);color:var(--coral-dark);border-color:#f2b4b0;">🔥 入試レベル</span>' : '')
      + '</div>'
      + '<h2 class="q-text">' + esc(item.q) + '</h2>'
      + interactionHtml
      + explainHtml
      + '</div>';
  }

  // 全7科（No.1〜No.7）正七角形 習熟度レーダーチャート
  function openAnalytics() {
    if (window.playTone) window.playTone('tap');
    const state = window.FujimiApp.state;
    const stats = state.deptStats || {};
    const N = 7;
    const labels = ['No.1 体液', 'No.2 凝固', 'No.3 心臓', 'No.4 循環', 'No.5 酸素', 'No.6 腎臓', 'No.7 計算'];
    const scores = [];
    for (let d = 1; d <= N; d++) {
      const st = stats[d];
      const best = state.deptBest[d];
      let pct = 0;
      if (st && st.answered > 0) pct = Math.round((st.correct / st.answered) * 100);
      else if (best && best.total > 0) pct = Math.round((best.score / best.total) * 100);
      scores.push(pct);
    }

    const cx = 165, cy = 148, R = 92;
    const pt = function (i, ratio) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / N;
      return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
    };
    const polyStr = function (ratios) {
      return ratios.map(function (r, i) { const p = pt(i, r); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    };
    const dataPoly = polyStr(scores.map(function (s) { return Math.max(0.08, s / 100); }));
    const ring = function (v) { return [v, v, v, v, v, v, v]; };

    let axes = '';
    for (let i = 0; i < N; i++) {
      const p = pt(i, 1);
      const lp = pt(i, 1.28);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#decab0" stroke-width="1.4"/>';
      axes += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="900" fill="#462e18">' + labels[i] + ' (' + scores[i] + '%)</text>';
    }

    const svg = '<svg width="100%" viewBox="0 0 330 296" style="max-width:360px;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">'
      + '<polygon points="' + polyStr(ring(1)) + '" fill="#fffaf0" stroke="#d9be97" stroke-width="1.6"/>'
      + '<polygon points="' + polyStr(ring(0.75)) + '" fill="none" stroke="#e8d8c0" stroke-width="1"/>'
      + '<polygon points="' + polyStr(ring(0.5)) + '" fill="none" stroke="#e8d8c0" stroke-width="1"/>'
      + '<polygon points="' + polyStr(ring(0.25)) + '" fill="none" stroke="#e8d8c0" stroke-width="1"/>'
      + axes
      + '<polygon points="' + dataPoly + '" fill="rgba(238, 130, 124, 0.36)" stroke="#c95550" stroke-width="3" stroke-linejoin="round"/>'
      + scores.map(function (s, i) {
        const p = pt(i, Math.max(0.08, s / 100));
        return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.5" fill="#c95550" stroke="#fff" stroke-width="1.8"/>';
      }).join('')
      + '</svg>';

    let weakestIdx = 0;
    for (let i = 1; i < N; i++) if (scores[i] < scores[weakestIdx]) weakestIdx = i;
    const weakDept = window.DEPARTMENTS[weakestIdx];

    const body = document.getElementById('customModalBody');
    if (!body) return;
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📊 ホメオスタシス 7科習熟度カルテ</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + svg
      + '<div class="memo-box" style="margin-top:10px;">🩺 <strong>ふじじか先生の分析：</strong>'
      + 'いま一番伸びしろがあるのは <strong>' + esc(weakDept.name) + '（' + scores[weakestIdx] + '%）</strong> だよ！重点的に実習してSランクを狙おう！'
      + '<div style="margin-top:8px;"><button class="btn btn-coral btn-sm" onclick="closeCustomModal();FujimiApp.enterDept(' + weakDept.id + ')">' + esc(weakDept.name) + 'へ出動！ →</button></div>'
      + '</div>';
    document.getElementById('customModal').classList.add('open');
  }

  window.FujimiDojo = {
    openMenu: openMenu,
    start: start,
    stop: stop,
    answerChoice: answerChoice,
    flipCard: flipCard,
    gradeDesc: gradeDesc,
    next: next,
    retireKawara: retireKawara,
    openAnalytics: openAnalytics,
    isActive: function () { return !!(dojo && !dojo.finished); }
  };
})();
