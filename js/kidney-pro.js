// ============================================================================
// ミニゲーム3：🫘 腎臓・仕分けの達人
// - のんびり血流リズム × ネフロン実景仕分けアクション！
// - STEP 1（第1ステージ：糸球体 → ボーマンのう【ろ過・2択】）：
//     毛細血管を流れてきた物質がボーマンのうの真上にぴったり来たタイミングで操作！
//     ・ろ過される物質 → フィルターを通って下（ボーマンのう）へ落ちる！
//     ・ろ過されない物質（血球・タンパク質）→ 血管に残って左へ通過！
// - STEP 2・3（第2ステージ＆クライマックス：細尿管 → 毛細血管【再吸収・3分類】）：
//     細尿管を流れてきた物質がベストタイミングで操作！
//     ・すべて再吸収（100％：グルコース・アミノ酸）→ まるごと上の毛細血管へ吸い上がる！
//     ・一部〜大部分を再吸収（水・Na⁺・Ca²⁺・尿素）→ 上（毛細血管）と下（尿）へ分裂！
//     ・まったく再吸収されない（0％：イヌリン）→ そのまま下の尿レーンへ排出！
// ============================================================================
(function () {
  'use strict';

  // 3つのテンポコース（デフォルトは「🐢 のんびり」・全60物質／約1分40秒〜2分15秒）
  const COURSES = [
    { id: 'easy',   name: '🐢 のんびり', sub: 'おすすめ・じっくり読める', bpm: 84,  climaxBpm: 92,  mult: 1.0, estLabel: '約2分15秒' },
    { id: 'normal', name: '💧 ふつう',   sub: '心地よい血流リズム',     bpm: 96,  climaxBpm: 106, mult: 1.2, estLabel: '約1分58秒' },
    { id: 'hard',   name: '⚡ 達人',     sub: '高速ネフロン勝負！',     bpm: 112, climaxBpm: 122, mult: 1.5, estLabel: '約1分41秒' }
  ];

  // ステージ構成定数（全60物質・3拍子水流リズム）
  const BEATS_PER_NOTE = 3;
  const P1_COUNT = 18;            // STEP 1：糸球体ろ過（2択）ビート 6〜57
  const PHASE2_SWITCH_BEAT = 60;  // STEP 1→2 切替ブレイク
  const P2_COUNT = 24;            // STEP 2：細尿管再吸収（3分類）ビート 63〜132
  const CLIMAX_START_BEAT = 135;  // STEP 2→3 クライマックス切替ブレイク
  const P3_COUNT = 18;            // STEP 3：総仕上げクライマックス（得点×1.5）ビート 138〜189
  const TOTAL_NOTES = P1_COUNT + P2_COUNT + P3_COUNT; // 60物質
  const END_BEAT = 194;

  // 10コンボ・30コンボ・50コンボ達成時の⚡アタックチャンス設定
  const ATTACK_MILESTONES = [
    {
      combo: 10,
      tier: 1,
      badge: '⚡ 10コンボ',
      title: '⚡ 10コンボ達成！アタックチャンス！！',
      sub: '腎臓・尿生成【基礎クイズ】正解で大ボーナス獲得！',
      basePts: 1000,
      gaugeGain: 8,
      coinBonus: 20,
      accent: '#0284c7'
    },
    {
      combo: 30,
      tier: 2,
      badge: '🔥 30コンボ',
      title: '🔥 30コンボ達成！スーパーアタックチャンス！！',
      sub: '腎臓・尿生成【応用クイズ】正解で特大ボーナス獲得！',
      basePts: 2000,
      gaugeGain: 12,
      coinBonus: 35,
      accent: '#d97706'
    },
    {
      combo: 50,
      tier: 3,
      badge: '👑 50コンボ',
      title: '👑 50コンボ達成！ファイナルアタックチャンス！！',
      sub: '腎臓・尿生成【計算・入試チャレンジ】正解で伝説ボーナス！！',
      basePts: 3500,
      gaugeGain: 15,
      coinBonus: 50,
      accent: '#b91c1c'
    }
  ];

  // 登場物質データ（全11種：科学的・授業プリントNo.6/7に100%一意に一致）
  const SUBSTANCES = [
    // --- ろ過されない物質（血球・高分子タンパク質） ---
    {
      id: 'rbc', name: '赤血球', short: '赤血球', sub: '血球（約7〜8μm）', icon: '🔴', color: '#ef4444',
      filter: false, reabsorb: null,
      filterNote: '赤血球は大きすぎて糸球体を通れず、ろ過されずに毛細血管に残ります！',
      reabsorbNote: ''
    },
    {
      id: 'wbc', name: '白血球', short: '白血球', sub: '最大の血球成分', icon: '⚪', color: '#64748b',
      filter: false, reabsorb: null,
      filterNote: '白血球は最大の血球！もちろん糸球体でろ過されず毛細血管に残ります！',
      reabsorbNote: ''
    },
    {
      id: 'platelet', name: '血小板', short: '血小板', sub: '止血する血球成分', icon: '🩹', color: '#ec4899',
      filter: false, reabsorb: null,
      filterNote: '血小板も有形成分（血球）なので糸球体でろ過されず毛細血管に残ります！',
      reabsorbNote: ''
    },
    {
      id: 'protein', name: 'タンパク質', short: 'タンパク質', sub: '高分子（アルブミン等）', icon: '🧬', color: '#8b5cf6',
      filter: false, reabsorb: null,
      filterNote: 'タンパク質は分子が大きすぎて糸球体を通過できず、原尿には含まれません！',
      reabsorbNote: ''
    },

    // --- ろ過され、「すべて再吸収（ほぼ100％）」される物質（健康なヒト） ---
    {
      id: 'glucose', name: 'グルコース', short: 'グルコース', sub: 'エネルギー源（健康なヒト）', icon: '🍬', color: '#10b981',
      filter: true, reabsorb: 'all',
      filterNote: 'グルコースは分子が小さいため、糸球体からボーマンのうへすべてろ過されます！',
      reabsorbNote: '健康なヒトでは、原尿中のグルコースは細尿管から毛細血管へ【すべて再吸収（ほぼ100％）】されます！'
    },
    {
      id: 'amino', name: 'アミノ酸', short: 'アミノ酸', sub: 'タンパク質の材料（健康なヒト）', icon: '🧩', color: '#059669',
      filter: true, reabsorb: 'all',
      filterNote: 'アミノ酸は低分子なので、糸球体からボーマンのうへろ過されます！',
      reabsorbNote: '健康なヒトでは、アミノ酸も細尿管から毛細血管へ【すべて再吸収（ほぼ100％）】されます！'
    },

    // --- ろ過され、「一部〜大部分を再吸収」される物質（残りは尿へ排出） ---
    {
      id: 'water', name: '水', short: '水', sub: '原尿180L→約99％再吸収', icon: '💧', color: '#0ea5e9',
      filter: true, reabsorb: 'partial',
      filterNote: '水は糸球体からボーマンのうへ1日約170〜180Lも原尿としてろ過されます！',
      reabsorbNote: '水は細尿管・集合管で【大部分（約99％）が毛細血管へ再吸収】され、残り約1％（約1.5L）が尿へ！'
    },
    {
      id: 'sodium', name: 'ナトリウムイオン（Na⁺）', short: 'Na⁺', sub: '無機塩類（浸透圧の維持）', icon: '🧂', color: '#0284c7',
      filter: true, reabsorb: 'partial',
      filterNote: 'Na⁺などの無機塩類は小さく、血しょうと同じ濃度でボーマンのうへろ過されます！',
      reabsorbNote: 'Na⁺は体の塩分バランスに応じて【大部分（一部〜大部分）が再吸収】され、余剰分は尿へ排出されます！'
    },
    {
      id: 'calcium', name: 'カルシウムイオン（Ca²⁺）', short: 'Ca²⁺', sub: '無機塩類（プリントNo.7表）', icon: '🦴', color: '#3b82f6',
      filter: true, reabsorb: 'partial',
      filterNote: 'Ca²⁺も低分子イオンなので、糸球体からボーマンのうへろ過されます！',
      reabsorbNote: 'Ca²⁺（0.08→0.14mg/mL）は濃縮率がイヌリン(120倍)より小さく、【一部〜大部分が再吸収】されます！'
    },
    {
      id: 'urea', name: '尿素', short: '尿素', sub: '窒素老廃物（濃縮率≒67倍）', icon: '🧪', color: '#d97706',
      filter: true, reabsorb: 'partial',
      filterNote: '尿素は分子が小さいため、糸球体からボーマンのうへそのままろ過されます！',
      reabsorbNote: '超重要！尿素は老廃物で半分以上が濃縮排出されますが、細尿管で【一部（約44％）が毛細血管へ再吸収】されます！（0％ではありません！）'
    },

    // --- ろ過され、「まったく再吸収されない（0％）」物質 ---
    {
      id: 'inulin', name: 'イヌリン', short: 'イヌリン', sub: 'キク科の糖類（濃縮率120倍）', icon: '🌼', color: '#dc2626',
      filter: true, reabsorb: 'none',
      filterNote: 'イヌリンは糸球体からボーマンのうへすべてろ過されます！',
      reabsorbNote: 'イヌリンはすべてろ過されたあと【まったく再吸収されない（0％）】！全量が尿へ排出されるため原尿量計算の基準に！'
    }
  ];

  // 穏やかで透き通る水滴・マリンバ伴奏（3拍子×4小節＝12拍ループ・周波数Hz、0は休符）
  const MELODY_GENTLE = [
    523.3, 0, 659.3,
    784.0, 0, 659.3,
    587.3, 0, 659.3,
    784.0, 0, 0
  ];
  const MELODY_CLIMAX = [
    659.3, 784.0, 880.0,
    1046.5, 0, 880.0,
    784.0, 880.0, 784.0,
    1046.5, 0, 784.0
  ];

  const VISIBLE_BEATS = 7.5;     // 判定ポイントの右側に約2.5小節分のんびり表示
  const PERFECT_WINDOW = 0.44;   // ✨ PERFECT の判定幅（±0.44拍）
  const GOOD_WINDOW = 1.15;      // ⭕ GOOD の判定幅（±1.15拍・3拍間隔で重複ゼロ＆押しやすい）
  const MISS_AFTER = 0.85;       // 通過後この拍を過ぎたら見逃し

  // 念のためのフォールバック腎臓・尿生成クイズ（通常は data-core.js / data-cards.js から28問以上を自動読込）
  const FALLBACK_ATTACK_QS = [
    {
      id: 'fb_k1', dept: 6, tier: 1, tag: '腎臓・尿生成（基礎）',
      q: '糸球体からボーマンのうへ血圧によって血しょうの小さな成分がこし出されてできる液体を何という？',
      choices: ['原尿', 'リンパ液', '組織液', '血しょう'],
      answerIdx: 0,
      explain: '糸球体からボーマンのうへろ過された液体が「原尿」（1日約180L）です！'
    },
    {
      id: 'fb_k2', dept: 6, tier: 2, tag: '腎臓・尿生成（応用）',
      q: '健康なヒトの腎臓における「尿素」のふるまいとして正しいものはどれ？',
      choices: ['すべてろ過された後、約44％が細尿管で再吸収され、残りが尿へ排出される', '大きすぎて糸球体でろ過されない', 'まったく再吸収されず（0％）全量が尿へ出る', 'グルコースと同様に100％すべて再吸収される'],
      answerIdx: 0,
      explain: '尿素は老廃物ですが、細尿管で約44％（一部）が再吸収されます！0％なのはイヌリンです。'
    },
    {
      id: 'fb_k3', dept: 7, tier: 3, tag: '尿生成・計算（難問）',
      q: 'イヌリンの血しょう濃度が 0.1 mg/mL、尿中濃度が 12 mg/mL、1日の尿量が 1.5 L のとき、1日の原尿量は何 L か？',
      choices: ['180 L', '120 L', '18 L', '150 L'],
      answerIdx: 0,
      explain: 'イヌリンの濃縮率は 12 ÷ 0.1 ＝ 120倍！原尿量 ＝ 尿量 1.5 L × 120 ＝ 180 L です。'
    }
  ];

  // QUESTIONSのうち図なしテキスト単体で成立する腎臓・尿生成4択問題の許可リスト（視覚図が必須の h7_05 / h7_10 は除外）
  const SELF_CONTAINED_VISUAL_QIDS = { h6_02: true, h6_03: true, h6_05: true, h6_08: true, h6_09: true };

  let selectedCourseId = 'easy';
  let beatAudioOn = true;
  let kp = null;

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

  function getSub(id) {
    return SUBSTANCES.find(function (s) { return s.id === id; }) || SUBSTANCES[0];
  }

  function getCourse(id) {
    return COURSES.find(function (c) { return c.id === id; }) || COURSES[0];
  }

  function computeRemainingSeconds(beat, course) {
    const b = Math.max(0, Math.min(END_BEAT, beat));
    if (b < CLIMAX_START_BEAT) {
      const normalRem = CLIMAX_START_BEAT - b;
      const climaxRem = END_BEAT - CLIMAX_START_BEAT;
      return Math.ceil((normalRem / course.bpm) * 60 + (climaxRem / course.climaxBpm) * 60);
    }
    return Math.ceil(((END_BEAT - b) / course.climaxBpm) * 60);
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function removeAttackOverlay() {
    const ov = document.getElementById('kpAttackOverlay');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  // 腎臓（第6科）＆尿生成・計算（第7科）の4択アタックチャンス問題プールを3段階（基礎/応用/難問）で構築
  function buildAttackPools() {
    const pools = { 1: [], 2: [], 3: [] };
    const seen = {};

    const pushNormalized = function (item) {
      if (!item || !item.id || seen[item.id]) return;
      if (!item.choices || item.choices.length < 4 || item.answerIdx < 0) return;
      seen[item.id] = true;
      const t = item.tier === 3 ? 3 : (item.tier === 2 ? 2 : 1);
      pools[t].push(item);
    };

    if (Array.isArray(window.QUESTIONS)) {
      window.QUESTIONS.forEach(function (q) {
        if (!q || (q.dept !== 6 && q.dept !== 7)) return;
        if (q.type !== 'choice' || !Array.isArray(q.choices) || q.choices.length < 4) return;
        if (q.visual && !SELF_CONTAINED_VISUAL_QIDS[q.id]) return;

        const indexed = q.choices.map(function (c, i) { return { text: c, ok: i === q.answer }; });
        const sh = shuffle(indexed);
        const ansIdx = sh.findIndex(function (x) { return x.ok; });
        const tier = q.diff >= 3 ? 3 : (q.diff === 2 ? 2 : 1);
        pushNormalized({
          id: 'q_' + q.id,
          dept: q.dept,
          tier: tier,
          tag: q.dept === 6 ? '腎臓と体液調節' : '尿生成・濃縮率・計算',
          q: q.q,
          choices: sh.map(function (x) { return x.text; }),
          answerIdx: ansIdx,
          explain: q.explain || ''
        });
      });
    }

    if (Array.isArray(window.EXCEL_CARDS)) {
      window.EXCEL_CARDS.forEach(function (c) {
        if (!c || (c.dept !== 6 && c.dept !== 7)) return;
        if (!Array.isArray(c.distractors) || c.distractors.length < 3 || !c.a) return;

        const opts = [c.a].concat(shuffle(c.distractors).slice(0, 3));
        const sh = shuffle(opts);
        const ansIdx = sh.indexOf(c.a);
        const tier = (c.diff >= 3 || c.examLevel) ? 3 : (c.diff === 2 ? 2 : 1);
        pushNormalized({
          id: 'c_' + c.id,
          dept: c.dept,
          tier: tier,
          tag: c.examLevel ? '腎臓・尿生成【入試＆計算レベル】' : (c.dept === 6 ? '腎臓と体液調節' : '尿生成・濃縮率'),
          q: c.q,
          choices: sh,
          answerIdx: ansIdx,
          explain: c.explain || ''
        });
      });
    }

    // 万一外部データが未読込でも安全にフォールバック
    FALLBACK_ATTACK_QS.forEach(function (fb) {
      if (pools[fb.tier].length === 0) {
        const indexed = fb.choices.map(function (c, i) { return { text: c, ok: i === fb.answerIdx }; });
        const sh = shuffle(indexed);
        pushNormalized({
          id: fb.id,
          dept: fb.dept,
          tier: fb.tier,
          tag: fb.tag,
          q: fb.q,
          choices: sh.map(function (x) { return x.text; }),
          answerIdx: sh.findIndex(function (x) { return x.ok; }),
          explain: fb.explain
        });
      }
    });

    return pools;
  }

  function pickAttackQuestion(tier) {
    if (!kp) return null;
    const pools = kp.attackPools || buildAttackPools();
    const order = tier === 3 ? [3, 2, 1] : (tier === 2 ? [2, 3, 1] : [1, 2, 3]);
    for (let o = 0; o < order.length; o++) {
      const list = (pools[order[o]] || []).filter(function (q) { return !kp.usedAttackIds[q.id]; });
      if (list.length > 0) {
        const picked = list[Math.floor(Math.random() * list.length)];
        kp.usedAttackIds[picked.id] = true;
        return picked;
      }
    }
    const fb = FALLBACK_ATTACK_QS[0];
    return fb;
  }

  // 全60ノーツ構成（STEP 1:糸球体ろ過18問 → 切替ブレイク → STEP 2:細尿管再吸収24問 → STEP 3:総仕上げ18問）
  function buildChart() {
    const notes = [];
    let idx = 0;

    const arrangeNoAdjacent = function (ids) {
      const list = shuffle(ids);
      for (let i = 1; i < list.length; i++) {
        if (list[i] === list[i - 1]) {
          for (let j = i + 1; j < list.length; j++) {
            if (list[j] !== list[i - 1]) {
              const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
              break;
            }
          }
        }
      }
      return list;
    };

    // 第1ステージ（糸球体 → ボーマンのう ろ過：2択）：ビート 6〜57（18問・ろ過されない9 / される9）
    const p1Ids = arrangeNoAdjacent([
      'rbc', 'rbc', 'protein', 'protein', 'protein', 'wbc', 'wbc', 'platelet', 'platelet',
      'glucose', 'glucose', 'amino', 'water', 'water', 'sodium', 'calcium', 'urea', 'inulin'
    ]);
    p1Ids.forEach(function (id, i) {
      notes.push({
        idx: idx++,
        beat: 6 + i * BEATS_PER_NOTE,
        phase: 1,
        mode: 'filter',
        sub: getSub(id),
        status: 'pending', // 'pending' | 'perfect' | 'good' | 'miss'
        hitBeat: 0
      });
    });

    // 第2ステージ（細尿管 → 毛細血管 再吸収：3分類）：ビート 63〜132（24問）
    const p2Ids = arrangeNoAdjacent([
      'glucose', 'glucose', 'glucose', 'amino', 'amino', 'amino',
      'water', 'water', 'water', 'sodium', 'sodium', 'sodium', 'calcium', 'calcium',
      'urea', 'urea', 'urea', 'urea',
      'inulin', 'inulin', 'inulin', 'inulin', 'inulin', 'inulin'
    ]);
    p2Ids.forEach(function (id, i) {
      notes.push({
        idx: idx++,
        beat: 63 + i * BEATS_PER_NOTE,
        phase: 2,
        mode: 'reabsorb',
        sub: getSub(id),
        status: 'pending',
        hitBeat: 0
      });
    });

    // 第3ステージ（ネフロン総仕上げクライマックス：3分類・得点1.5倍）：ビート 138〜189（18問）
    const p3Ids = arrangeNoAdjacent([
      'glucose', 'glucose', 'amino', 'amino',
      'water', 'water', 'sodium', 'sodium', 'calcium',
      'urea', 'urea', 'urea', 'urea',
      'inulin', 'inulin', 'inulin', 'inulin', 'inulin'
    ]);
    p3Ids.forEach(function (id, i) {
      notes.push({
        idx: idx++,
        beat: 138 + i * BEATS_PER_NOTE,
        phase: 3,
        mode: 'reabsorb',
        sub: getSub(id),
        status: 'pending',
        hitBeat: 0
      });
    });

    return notes;
  }

  function stop() {
    removeAttackOverlay();
    if (kp) {
      kp.running = false;
      if (kp.rafId) cancelAnimationFrame(kp.rafId);
      if (kp.keyHandler) window.removeEventListener('keydown', kp.keyHandler);
      if (kp.resizeHandler) window.removeEventListener('resize', kp.resizeHandler);
      kp = null;
    }
  }

  function isActive() {
    return !!kp;
  }

  function selectCourse(courseId) {
    selectedCourseId = courseId;
    if (window.playTone) window.playTone('tap');
    open();
  }

  function toggleBeatSound() {
    beatAudioOn = !beatAudioOn;
    const btn = document.getElementById('kpBeatToggle');
    if (btn) btn.textContent = beatAudioOn ? '🔊 リズム音：ON' : '🔇 リズム音：OFF';
    if (beatAudioOn && window.playTone) window.playTone('nephronTap');
  }

  // 事前レクチャー＆テンポ選択画面
  function open() {
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) {
      window.FujimiApp.stopOtherModes('kidney');
    }
    stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone('tap');
      window.FujimiAudio.playSceneBgm('lobby');
    }

    const state = window.FujimiApp ? window.FujimiApp.state : {};
    const best = state.kidneyBestScore || 0;

    const courseBtns = COURSES.map(function (c) {
      const sel = c.id === selectedCourseId;
      return '<button type="button" class="neph-course-btn ' + (sel ? 'is-selected' : '') + '" onclick="FujimiKidneyPro.selectCourse(\'' + c.id + '\')">'
        + '<div class="neph-course-name">' + c.name + '</div>'
        + '<div class="neph-course-sub">' + c.sub + '</div>'
        + '<div class="neph-course-bpm">BPM ' + c.bpm + ' ／ ⏱ ' + c.estLabel + ' ／ ×' + c.mult.toFixed(1) + '</div>'
        + '</button>';
    }).join('');

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="neph-hero">'
      + '<div class="neph-hero-kicker">FUJIMI NEPHRON RHYTHM LAB — 全' + TOTAL_NOTES + '物質・ロング版・アタックチャンス搭載</div>'
      + '<h2 class="neph-hero-title">🫘 腎臓・仕分けの達人</h2>'
      + '<p class="neph-hero-sub">毛細血管からボーマンのうへ「ろ過」、細尿管から毛細血管へ「再吸収」！コンボをつないで⚡アタックチャンスを狙え！</p>'
      + '</div>'

      + '<div class="sensei-bar" style="margin-top:12px;">'
      + '<div>' + window.FujimiArt.getFujijikaHTML('happy', 70) + '</div>'
      + '<div style="flex:1;">'
      + '<div class="speech-speaker">🩺 ふじじか先生（事前レクチャー）</div>'
      + '<div style="font-size:13px;font-weight:800;color:var(--ink);">たっぷり遊べる<strong>全' + TOTAL_NOTES + '物質（約1分40秒〜2分15秒）</strong>にパワーアップ！さらに<strong>10コンボ・30コンボ・50コンボ</strong>到達で、腎臓・尿生成クイズの<strong>⚡アタックチャンス</strong>が発動して大逆転ポイント＆HMをGETできるよ！</div>'
      + '</div>'
      + '</div>'

      + '<div class="neph-attack-preview">'
      + '<div class="neph-attack-preview-head">⚡ コンボ達成ボーナス：アタックチャンス（タイマー停止でじっくり回答・不正解でもコンボ継続！）</div>'
      + '<div class="neph-attack-preview-grid">'
      + '<div class="neph-ap-card is-t1"><strong>⚡ 10コンボ</strong><span>基礎クイズ正解で<br><b>+1,000 pt</b> ＆ <b>+20 HM</b></span></div>'
      + '<div class="neph-ap-card is-t2"><strong>🔥 30コンボ</strong><span>応用クイズ正解で<br><b>+2,000 pt</b> ＆ <b>+35 HM</b></span></div>'
      + '<div class="neph-ap-card is-t3"><strong>👑 50コンボ</strong><span>計算・入試問題正解で<br><b>+3,500 pt</b> ＆ <b>+50 HM</b></span></div>'
      + '</div>'
      + '</div>'

      + '<div class="kidney-lecture-grid">'
      + '<div class="kidney-lec-card is-filter">'
      + '<div class="kidney-lec-head">STEP 1：毛細血管（糸球体）→ ボーマンのう【ろ過・2択】</div>'
      + '<div class="kidney-lec-row is-no">'
      + '<strong>🚫 ろ過されない（大きすぎて通らず毛細血管に残る）</strong><br>'
      + '🔴 赤血球 ／ ⚪ 白血球 ／ 🩹 血小板 ／ 🧬 タンパク質'
      + '</div>'
      + '<div class="kidney-lec-row is-yes">'
      + '<strong>💧 ろ過される（フィルターを通ってボーマンのうへ！）</strong><br>'
      + '🍬 グルコース ／ 🧩 アミノ酸 ／ 💧 水 ／ 🧂 Na⁺ ／ 🦴 Ca²⁺ ／ 🧪 尿素 ／ 🌼 イヌリン'
      + '</div>'
      + '</div>'

      + '<div class="kidney-lec-card is-reabsorb">'
      + '<div class="kidney-lec-head">STEP 2：細尿管・集合管 → 毛細血管【再吸収・3分類】</div>'
      + '<div class="kidney-lec-row is-yes">'
      + '<strong>💯 すべて再吸収（ほぼ100％・毛細血管へ回収）</strong><br>'
      + '🍬 グルコース ／ 🧩 アミノ酸（健康なヒト）'
      + '</div>'
      + '<div class="kidney-lec-row is-partial">'
      + '<strong>♻️ 一部〜大部分を再吸収（毛細血管へ回収＋残りは尿へ）</strong><br>'
      + '💧 水（約99％再吸収） ／ 🧂 Na⁺ ／ 🦴 Ca²⁺ ／ <strong>🧪 尿素（約44％再吸収・半分以上は尿へ！）</strong>'
      + '</div>'
      + '<div class="kidney-lec-row is-no">'
      + '<strong>🚫 まったく再吸収されない（0％・そのまま全量が尿へ）</strong><br>'
      + '🌼 <strong>イヌリン</strong>（原尿量計算の基準物質！）'
      + '</div>'
      + '</div>'
      + '</div>'

      + '<div class="memo-box" style="margin-top:10px;">'
      + '⚠️ <strong>超重要ポイント：</strong>尿素は老廃物なので「再吸収されない」と誤解しがちですが、実際には<strong>一部（約44％）が毛細血管へ再吸収</strong>されます！<strong>まったく再吸収されない（0％）</strong>のは<strong>イヌリン</strong>だけです。<br>'
      + '💧 <strong>ステージ構成（全' + TOTAL_NOTES + '物質）：</strong>STEP 1 糸球体ろ過(' + P1_COUNT + '問) → 切替予告 → STEP 2 細尿管再吸収(' + P2_COUNT + '問) → STEP 3 ✨総仕上げ(' + P3_COUNT + '問・得点1.5倍)！浄化ゲージ70％以上でクリア！'
      + '</div>'

      + '<div style="margin-top:12px;">'
      + '<div style="font-size:12.5px;font-weight:900;color:var(--oak-dark);margin-bottom:6px;text-align:center;">🎚 血流の速さ（テンポ）をえらぼう！</div>'
      + '<div class="neph-course-grid">' + courseBtns + '</div>'
      + '</div>'

      + '<div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:16px;">'
      + '<button class="btn btn-coral btn-lg" onclick="FujimiKidneyPro.startGame()">🫘 ネフロン仕分けをスタート！</button>'
      + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'
      + (best > 0 ? '<div style="text-align:center;font-size:12px;font-weight:900;color:var(--oak-dark);margin-top:8px;">🏆 現在の自己ベスト：' + best.toLocaleString() + ' pt</div>' : '')
      + '</div>';
  }

  function startGame() {
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) {
      window.FujimiApp.stopOtherModes('kidney');
    }
    stop();

    // 血流パルス＆水滴リズムと重ならないようMP3を一時停止してWeb Audio同期リズムに切替
    if (window.FujimiAudio) {
      window.FujimiAudio.stopBgm();
      window.FujimiAudio.playTone('nephronFilter');
    }

    const course = getCourse(selectedCourseId);
    const eff = window.FujimiAvatar ? window.FujimiAvatar.getCombinedBonuses() : {};
    const initTimeText = formatSec(computeRemainingSeconds(0, course));

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:#0f766e;">🫘 ネフロン血流リズム仕分け（' + esc(course.name) + ' ／ 全' + TOTAL_NOTES + '物質）</div>'
      + '<div style="font-size:19px;font-weight:900;color:var(--ink);">🫘 腎臓・仕分けの達人</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button id="kpBeatToggle" class="btn btn-cream btn-sm" onclick="FujimiKidneyPro.toggleBeatSound()">' + (beatAudioOn ? '🔊 リズム音：ON' : '🔇 リズム音：OFF') + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="FujimiKidneyPro.open()">📖 レクチャーへ</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div>'
      + '</div>'

      // ネフロン浄化ゲージ＆スコア＆アタックチャンス進捗HUD
      + '<div class="neph-hud-bar">'
      + '<div class="neph-hud-top">'
      + '<span id="kpPhaseBadge" class="q-pill" style="background:#0284c7;color:#fff;border-color:#7dd3fc;">STEP 1：糸球体 → ボーマンのう（ろ過）</span>'
      + '<span class="neph-time-pill">⏱ 残り <strong id="kpTimeLeft">' + initTimeText + '</strong></span>'
      + '<span>🧪 <strong id="kpNoteProg" style="color:#0369a1;">0 / ' + TOTAL_NOTES + '</strong></span>'
      + '<span>⭐ <strong id="kpScore" style="color:#b45309;">0</strong> pt</span>'
      + '<span>✨ <strong id="kpCombo" style="color:#0f766e;">0</strong> 連続</span>'
      + '<span style="font-size:11.5px;color:var(--ink-soft);">PERFECT:<strong id="kpPerfCnt" style="color:#0284c7;">0</strong> GOOD:<strong id="kpGoodCnt" style="color:#059669;">0</strong> MISS:<strong id="kpMissCnt" style="color:#dc2626;">0</strong></span>'
      + '</div>'
      + '<div class="neph-attack-strip">'
      + '<div class="neph-attack-chips" id="kpAttackChips">'
      + '<span class="neph-ac-chip is-next" data-ms="10">⚡ 10コンボ</span>'
      + '<span class="neph-ac-chip" data-ms="30">🔥 30コンボ</span>'
      + '<span class="neph-ac-chip" data-ms="50">👑 50コンボ</span>'
      + '</div>'
      + '<span id="kpAttackNextText" class="neph-attack-next">⚡ 次のアタックチャンスまで あと <strong>10</strong> 連続！</span>'
      + '</div>'
      + '<div class="neph-gauge-wrap">'
      + '<span class="neph-gauge-label">💧 浄化ゲージ</span>'
      + '<div class="neph-gauge-track">'
      + '<div id="kpGaugeFill" class="neph-gauge-fill" style="width:10%;"></div>'
      + '<div class="neph-gauge-norma" title="クリア目標70％"><span>クリア70%</span></div>'
      + '</div>'
      + '<span id="kpGaugePct" class="neph-gauge-pct">10%</span>'
      + '</div>'
      + '</div>'

      // ネフロン実景キャンバス（毛細血管→ボーマンのう ／ 細尿管→毛細血管）
      + '<div class="neph-stage-wrap">'
      + '<canvas id="kpCanvas"></canvas>'
      + '</div>'

      // ゲート案内＆つぎに来る物質カード
      + '<div id="kpGateBanner" class="kidney-gate-banner is-filter">💧 【糸球体 → ボーマンのう】毛細血管を流れる物質がボーマンのうの真上に来たら仕分けよう！</div>'
      + '<div id="kpCurrentCard" class="kidney-item-card neph-next-card"></div>'

      // 仕分けボタン（2択 ↔ 3分類）
      + '<div class="kidney-btn-row" id="kpBtnRow"></div>'

      // 判定＆科学的解説フィードバック
      + '<div id="kpFeedback" class="kidney-feedback">💧 血流リズムに合わせて仕分けよう！10・30・50コンボで⚡アタックチャンス発動！</div>'
      + '</div>';

    const canvas = document.getElementById('kpCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // 背景のゆったり流れる赤血球シルエット
    const rbcBg = [];
    for (let i = 0; i < 14; i++) {
      rbcBg.push({ x: Math.random() * 680, oy: (Math.random() - 0.5) * 34, r: 8 + Math.random() * 5, spd: 0.75 + Math.random() * 0.45 });
    }

    kp = {
      canvas: canvas,
      ctx: ctx,
      w: 640,
      h: 244,
      running: true,
      paused: false,
      course: course,
      notes: buildChart(),
      beat: 0,
      lastIntBeat: -1,
      endBeat: END_BEAT,
      activeMode: 'filter',  // 'filter' | 'reabsorb'
      activePhase: 1,        // 1=糸球体ろ過 | 2=細尿管再吸収 | 3=総仕上げクライマックス
      score: 0,
      combo: 0,
      maxCombo: 0,
      perfCount: 0,
      goodCount: 0,
      missCount: 0,
      gauge: 10,
      gateFlash: 0,
      gateFlashColor: '#0ea5e9',
      beatPulse: 0,
      rbcBg: rbcBg,
      animItems: [],         // ろ過でボーマンのうへ落ちる / 血管通過 / 毛細血管へ再吸収 / 上下分裂 / 尿へ排出のアニメーション粒子！
      droplets: [],          // 水滴・キラキラパーティクル
      pops: [],              // PERFECT / GOOD / MISS テキストポップ
      coinMult: eff.coinMult || 1,
      lastTs: performance.now(),
      lastRenderedTargetIdx: -2,
      lastTimeText: initTimeText,
      resumeRibbonUntil: -1,
      // 10・30・50コンボ アタックチャンス管理
      attackPools: buildAttackPools(),
      usedAttackIds: {},
      attackDone: {},        // { 10: 'ok'|'ng'|'active', 30: ..., 50: ... }
      activeAttack: null,
      attackTotal: 0,
      attackCorrect: 0,
      attackBonusPts: 0,
      attackCoins: 0,
      rafId: null,
      keyHandler: null,
      resizeHandler: null
    };

    const resize = function () {
      if (!kp || !kp.canvas) return;
      const rect = kp.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      kp.w = Math.max(300, Math.floor(rect.width));
      kp.h = 244;
      kp.canvas.width = kp.w * dpr;
      kp.canvas.height = kp.h * dpr;
      kp.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    kp.resizeHandler = resize;
    window.addEventListener('resize', resize);

    kp.keyHandler = function (e) {
      if (!kp || !kp.running) return;
      if (document.querySelector('.modal-backdrop.open')) return;
      const k = e.key;

      // アタックチャンス出題中は1〜4で回答、回答後はEnter/Spaceで再開！
      if (kp.paused && kp.activeAttack) {
        if (!kp.activeAttack.answered) {
          if (k === '1' || k === '2' || k === '3' || k === '4') {
            e.preventDefault();
            answerAttackChance(Number(k) - 1);
          }
        } else if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          resumeAfterAttack();
        }
        return;
      }

      if (kp.paused) return;

      if (kp.activeMode === 'filter') {
        if (k === 'ArrowLeft' || k === '1' || k === 'f' || k === 'F' || k === 'a' || k === 'A') { e.preventDefault(); choose('no'); }
        else if (k === 'ArrowRight' || k === '2' || k === 'j' || k === 'J' || k === 'd' || k === 'D') { e.preventDefault(); choose('yes'); }
      } else {
        if (k === 'ArrowLeft' || k === '1' || k === 'd' || k === 'D' || k === 'a' || k === 'A') { e.preventDefault(); choose('all'); }
        else if (k === 'ArrowDown' || k === '2' || k === 'f' || k === 'F' || k === 'j' || k === 'J' || k === 's' || k === 'S') { e.preventDefault(); choose('partial'); }
        else if (k === 'ArrowRight' || k === '3' || k === 'k' || k === 'K') { e.preventDefault(); choose('none'); }
      }
    };
    window.addEventListener('keydown', kp.keyHandler);

    renderModeButtons('filter', 1);
    updateNextCardUI(true);
    updateHudDOM();
    kp.rafId = requestAnimationFrame(loop);
  }

  function renderModeButtons(mode, phase) {
    if (!kp) return;
    kp.activeMode = mode;
    kp.activePhase = phase;

    const badge = document.getElementById('kpPhaseBadge');
    if (badge) {
      if (phase === 1) {
        badge.textContent = 'STEP 1：糸球体 → ボーマンのう（ろ過）';
        badge.style.background = '#0284c7';
        badge.style.borderColor = '#7dd3fc';
      } else if (phase === 2) {
        badge.textContent = 'STEP 2：細尿管 → 毛細血管（再吸収3分類）';
        badge.style.background = '#0f766e';
        badge.style.borderColor = '#5eead4';
      } else {
        badge.textContent = '✨ STEP 3：ネフロン総仕上げ（得点 ×1.5）';
        badge.style.background = '#0d9488';
        badge.style.borderColor = '#fde047';
      }
    }

    const banner = document.getElementById('kpGateBanner');
    if (banner) {
      if (mode === 'filter') {
        banner.className = 'kidney-gate-banner is-filter';
        banner.innerHTML = '💧 【糸球体 → ボーマンのう】ボーマンのうの真上に来たら <strong>ろ過される？ されない？</strong> を選択！';
      } else if (phase === 3) {
        banner.className = 'kidney-gate-banner is-climax';
        banner.innerHTML = '✨ 【総仕上げ・1.5倍】細尿管から毛細血管へ <strong>どの程度再吸収される？</strong>（尿素＝一部／イヌリン＝0％）';
      } else {
        banner.className = 'kidney-gate-banner is-reabsorb';
        banner.innerHTML = '♻️ 【細尿管 → 毛細血管】再吸収ゲートのタイミングで <strong>どの程度再吸収される？</strong> を選択！';
      }
    }

    const btnRow = document.getElementById('kpBtnRow');
    if (!btnRow) return;

    const makeBtn = function (cls, keyArg, title, sub, shortcut) {
      return '<button type="button" class="kidney-sort-btn neph-action-btn ' + cls + '" '
        + 'onpointerdown="event.preventDefault();FujimiKidneyPro.choose(\'' + keyArg + '\')" '
        + 'onclick="return false;">'
        + '<div class="neph-btn-title">' + title + '</div>'
        + '<div class="neph-btn-sub">' + sub + '</div>'
        + '<span class="neph-key-hint">' + shortcut + '</span>'
        + '</button>';
    };

    if (mode === 'filter') {
      btnRow.className = 'kidney-btn-row';
      btnRow.innerHTML = ''
        + makeBtn('is-left', 'no', '🚫 ろ過されない', '大きすぎて通らず毛細血管に残る', '1 / ← / F')
        + makeBtn('is-right', 'yes', '💧 ろ過される', 'ボーマンのう（原尿）へこし出す！', '2 / → / J');
    } else {
      btnRow.className = 'kidney-btn-row is-3col';
      btnRow.innerHTML = ''
        + makeBtn('is-all', 'all', '💯 すべて再吸収', 'ほぼ100％を毛細血管へ回収', '1 / ← / D')
        + makeBtn('is-partial', 'partial', '♻️ 一部〜大部分を再吸収', '毛細血管へ回収＋残りは尿へ', '2 / ↓ / F・J')
        + makeBtn('is-none', 'none', '🚫 まったく再吸収されない', '0％・そのまま全量を尿へ排出！', '3 / → / K');
    }
  }

  function findNextPendingNote() {
    if (!kp) return null;
    for (let i = 0; i < kp.notes.length; i++) {
      if (kp.notes[i].status === 'pending') return kp.notes[i];
    }
    return null;
  }

  function updateNextCardUI(force) {
    if (!kp) return;
    const nxt = findNextPendingNote();
    const targetIdx = nxt ? nxt.idx : -1;
    if (!force && kp.lastRenderedTargetIdx === targetIdx) return;
    kp.lastRenderedTargetIdx = targetIdx;

    const card = document.getElementById('kpCurrentCard');
    if (!card) return;
    if (!nxt) {
      card.innerHTML = '<div style="font-size:15px;font-weight:900;color:#0f766e;">✨ 全' + kp.notes.length + '物質のネフロン仕分け完了まもなく！おつかれさま！</div>';
      return;
    }
    const s = nxt.sub;
    const modeChip = nxt.mode === 'filter'
      ? '<span class="q-pill" style="background:#e0f2fe;color:#0369a1;border-color:#7dd3fc;">💧 糸球体ろ過</span>'
      : '<span class="q-pill" style="background:#d1fae5;color:#047857;border-color:#6ee7b7;">♻️ 細尿管再吸収</span>';

    card.innerHTML = ''
      + '<span class="kidney-item-icon" style="background:' + s.color + '22;border-color:' + s.color + ';">' + s.icon + '</span>'
      + '<div style="text-align:left;flex:1;">'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
      + '<span style="font-size:11px;font-weight:900;color:#0f766e;">流れてくる物質（#' + (nxt.idx + 1) + ' / ' + kp.notes.length + '）</span>'
      + modeChip
      + '</div>'
      + '<div style="font-size:20px;font-weight:900;color:var(--ink);line-height:1.25;margin-top:2px;">' + esc(s.name) + '</div>'
      + '<div style="font-size:12px;font-weight:800;color:var(--ink-soft);">' + esc(s.sub) + '</div>'
      + '</div>';
  }

  function spawnDroplets(x, y, color, count) {
    if (!kp) return;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 45 + Math.random() * 95;
      kp.droplets.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 3 + Math.random() * 3.5,
        color: i % 2 === 0 ? color : '#ffffff',
        life: 0.55 + Math.random() * 0.25
      });
    }
  }

  // ネフロン生理学に沿った物質の移動アニメーション生成！
  function spawnNephronAnimation(kind, s, startX, isFilter) {
    if (!kp) return;
    const capY_f = 68;     // STEP 1 毛細血管中心Y
    const bowY_f = 166;    // STEP 1 ボーマンのう内Y
    const capY_r = 62;     // STEP 2 上段・毛細血管中心Y
    const tubY_r = 168;    // STEP 2 下段・細尿管中心Y

    if (isFilter) {
      if (kind === 'yes') {
        // 💧 ろ過される：毛細血管 → 下へ落ちてボーマンのうへ → 左（細尿管）へ流れる！
        kp.animItems.push({
          icon: s.icon, color: '#0ea5e9', badge: '原尿へ',
          p0x: startX, p0y: capY_f,
          p1x: startX, p1y: bowY_f,
          p2x: -36,    p2y: bowY_f + 16,
          t: 0, dur: 0.85
        });
      } else {
        // 🚫 ろ過されない：フィルターでポンッと弾かれ、毛細血管の中をそのまま左へ通過！
        kp.animItems.push({
          icon: s.icon, color: '#ef4444', badge: '血管へ',
          p0x: startX,        p0y: capY_f,
          p1x: startX - 45,   p1y: capY_f - 18,
          p2x: -36,           p2y: capY_f,
          t: 0, dur: 0.72
        });
      }
    } else {
      if (kind === 'all') {
        // 💯 すべて再吸収：細尿管 → まるごと上段の毛細血管へ吸い上がり、左（腎静脈）へ回収！
        kp.animItems.push({
          icon: s.icon, color: '#10b981', badge: '100%回収',
          p0x: startX,      p0y: tubY_r,
          p1x: startX - 18, p1y: capY_r,
          p2x: -36,         p2y: capY_r,
          t: 0, dur: 0.85
        });
      } else if (kind === 'partial') {
        // ♻️ 一部〜大部分を再吸収：2つに分裂！上＝毛細血管へ回収、下＝細尿管のまま尿へ！
        kp.animItems.push({
          icon: s.icon, color: '#10b981', badge: '再吸収',
          p0x: startX,      p0y: tubY_r,
          p1x: startX - 16, p1y: capY_r,
          p2x: -36,         p2y: capY_r,
          t: 0, dur: 0.88, scale: 0.86
        });
        kp.animItems.push({
          icon: s.icon, color: '#f59e0b', badge: '残り尿へ',
          p0x: startX,      p0y: tubY_r,
          p1x: startX - 48, p1y: tubY_r + 8,
          p2x: -36,         p2y: tubY_r,
          t: 0, dur: 0.88, scale: 0.82
        });
      } else {
        // 🚫 まったく再吸収されない（0%：イヌリン）：上へ1ミリも動かず、そのまま下の尿レーンへ排出！
        kp.animItems.push({
          icon: s.icon, color: '#ef4444', badge: '0%・尿へ',
          p0x: startX,      p0y: tubY_r,
          p1x: startX - 55, p1y: tubY_r,
          p2x: -36,         p2y: tubY_r,
          t: 0, dur: 0.78
        });
      }
    }
  }

  function choose(choiceKey) {
    if (!kp || !kp.running || kp.paused) return;

    const targetX = kp.w * 0.24;
    const isFilterMode = kp.activeMode === 'filter';
    const gateY = isFilterMode ? 68 : 168;

    kp.gateFlash = 1.0;
    kp.gateFlashColor = (choiceKey === 'yes') ? '#0ea5e9'
      : ((choiceKey === 'all') ? '#10b981' : (choiceKey === 'partial' ? '#f59e0b' : '#ef4444'));

    // 判定範囲内（±GOOD_WINDOW）で最も近い未処理ノーツを探す
    let bestNote = null;
    let bestAbs = 999;
    for (let i = 0; i < kp.notes.length; i++) {
      const n = kp.notes[i];
      if (n.status !== 'pending') continue;
      if (n.mode !== kp.activeMode) continue;
      const d = Math.abs(n.beat - kp.beat);
      if (d <= GOOD_WINDOW && d < bestAbs) {
        bestAbs = d;
        bestNote = n;
      }
    }

    const fb = document.getElementById('kpFeedback');

    // 範囲外の空押し：ペナルティなし！
    if (!bestNote) {
      if (window.playTone) window.playTone('nephronTap');
      kp.pops.push({ x: targetX, y: gateY - 36, text: '💧 もう少し近づけて！', color: '#0284c7', life: 0.55 });
      return;
    }

    const s = bestNote.sub;
    const isFilter = bestNote.mode === 'filter';
    const expected = isFilter ? (s.filter ? 'yes' : 'no') : s.reabsorb;
    const correctClass = choiceKey === expected;
    const noteText = isFilter ? s.filterNote : s.reabsorbNote;
    const phaseMult = bestNote.phase === 3 ? 1.5 : 1.0;

    if (window.FujimiApp) {
      window.FujimiApp.state.totalAnswered += 1;
      window.FujimiApp.recordDeptStat(isFilter ? 6 : 7, correctClass);
    }

    let triggeredMilestone = null;

    if (correctClass) {
      const isPerfect = bestAbs <= PERFECT_WINDOW;
      bestNote.status = isPerfect ? 'perfect' : 'good';
      bestNote.hitBeat = kp.beat;
      if (isPerfect) kp.perfCount += 1;
      else kp.goodCount += 1;
      kp.combo += 1;
      if (kp.combo > kp.maxCombo) kp.maxCombo = kp.combo;
      if (window.FujimiApp) window.FujimiApp.state.totalCorrect += 1;

      const basePts = isPerfect ? 220 : 140;
      const comboBonus = Math.min(kp.combo, 50) * 14;
      const pts = Math.round((basePts + comboBonus) * phaseMult * kp.course.mult);
      kp.score += pts;
      kp.gauge = Math.min(100, kp.gauge + (isPerfect ? 2.4 : 1.6));

      // ネフロン実景アニメーション再生！
      spawnNephronAnimation(choiceKey, s, targetX, isFilter);
      spawnDroplets(targetX, isFilter ? 104 : 118, kp.gateFlashColor, isPerfect ? 14 : 8);

      const actionWord = isFilter
        ? (choiceKey === 'yes' ? 'ろ過' : '血管キープ')
        : (choiceKey === 'all' ? '100%再吸収' : (choiceKey === 'partial' ? '一部再吸収' : '0%排出'));

      kp.pops.push({
        x: targetX + 18,
        y: 116,
        text: (isPerfect ? '✨ ' : '⭕ ') + actionWord + ' +' + pts,
        color: isPerfect ? '#0284c7' : '#059669',
        life: 0.95
      });

      if (fb) {
        fb.className = 'kidney-feedback is-ok';
        fb.textContent = (isPerfect ? '✨ PERFECT（ベストタイミング）！ ' : '⭕ GOOD（ナイス仕分け）！ ') + noteText;
      }
      if (window.playTone) {
        const tone = isFilter
          ? (choiceKey === 'yes' ? 'nephronFilter' : 'nephronKeep')
          : (choiceKey === 'none' ? 'nephronPass' : 'nephronReabsorb');
        window.playTone(tone);
      }

      // 10コンボ・30コンボ・50コンボ達成で⚡アタックチャンス発動チェック！
      for (let mIdx = 0; mIdx < ATTACK_MILESTONES.length; mIdx++) {
        const ms = ATTACK_MILESTONES[mIdx];
        if (kp.combo === ms.combo && !kp.attackDone[ms.combo]) {
          triggeredMilestone = ms;
          break;
        }
      }
    } else {
      bestNote.status = 'miss';
      bestNote.hitBeat = kp.beat;
      kp.missCount += 1;
      kp.combo = 0;
      kp.gauge = Math.max(0, kp.gauge - 2.2);

      kp.pops.push({
        x: targetX + 16,
        y: gateY - 36,
        text: '❌ MISS（分類ちがい）',
        color: '#dc2626',
        life: 1.0
      });
      if (fb) {
        fb.className = 'kidney-feedback is-ng';
        fb.textContent = '❌ 惜しい！ ' + noteText;
      }
      if (window.playTone) window.playTone('nephronMiss');
    }

    updateNextCardUI(true);
    updateHudDOM();

    if (triggeredMilestone) {
      triggerAttackChance(triggeredMilestone);
    }
  }

  // ==================== 10・30・50コンボ ⚡アタックチャンス ====================
  function triggerAttackChance(milestone) {
    if (!kp || !kp.running) return;
    const qObj = pickAttackQuestion(milestone.tier);
    if (!qObj) return;

    kp.paused = true;
    kp.attackDone[milestone.combo] = 'active';
    kp.activeAttack = {
      milestone: milestone,
      qObj: qObj,
      answered: false,
      correct: false,
      chosenIdx: -1,
      bonusPts: 0,
      hmGain: 0
    };

    kp.pops.push({
      x: kp.w * 0.5,
      y: 110,
      text: milestone.badge + ' ⚡アタックチャンス！！',
      color: milestone.accent,
      life: 1.4
    });

    if (window.playTone) {
      window.playTone(milestone.tier >= 2 ? 'fanfare' : 'crit');
    }

    updateHudDOM();
    renderAttackOverlay();
  }

  function renderAttackOverlay() {
    if (!kp || !kp.activeAttack) return;
    const aq = kp.activeAttack;
    const ms = aq.milestone;
    const qObj = aq.qObj;
    const previewPts = Math.round(ms.basePts * kp.course.mult);
    const previewHm = Math.round(ms.coinBonus * kp.coinMult);

    let ov = document.getElementById('kpAttackOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'kpAttackOverlay';
      ov.className = 'neph-attack-backdrop open';
      document.body.appendChild(ov);
    } else {
      ov.className = 'neph-attack-backdrop open';
    }

    const choiceLabels = ['1', '2', '3', '4'];
    const choicesHtml = qObj.choices.map(function (txt, idx) {
      let cls = 'neph-ac-choice';
      if (aq.answered) {
        if (idx === qObj.answerIdx) cls += ' is-correct';
        else if (idx === aq.chosenIdx) cls += ' is-wrong';
        else cls += ' is-dim';
      }
      return '<button type="button" class="' + cls + '" '
        + (aq.answered ? 'disabled ' : 'onclick="FujimiKidneyPro.answerAttackChance(' + idx + ')" ')
        + '>'
        + '<span class="neph-ac-num">' + choiceLabels[idx] + '</span>'
        + '<span class="neph-ac-txt">' + esc(txt) + '</span>'
        + '</button>';
    }).join('');

    let resultHtml = '';
    if (aq.answered) {
      const acWrongHtml = window.FujimiWrongReasons
        ? window.FujimiWrongReasons.renderBreakdownHTML(qObj.choices.map(function (txt, idx) {
            return { label: choiceLabels[idx] || '', text: txt, isCorrect: idx === qObj.answerIdx, isPicked: idx === aq.chosenIdx };
          }), { qId: qObj.id, compact: true })
        : '';
      if (aq.correct) {
        resultHtml = ''
          + '<div class="neph-ac-result is-ok">'
          + '<div class="neph-ac-res-title">🎉 大正解！アタックチャンス成功！！</div>'
          + '<div class="neph-ac-res-rewards">'
          + '<span class="q-pill" style="background:#fef08a;color:#92400e;border-color:#f59e0b;">⭐ +' + aq.bonusPts.toLocaleString() + ' pt</span>'
          + '<span class="q-pill" style="background:#dcfce7;color:#15803d;border-color:#22c55e;">💧 浄化ゲージ +' + ms.gaugeGain + '%</span>'
          + '<span class="q-pill" style="background:#fff7ed;color:#c2410c;border-color:#fb923c;">🪙 +' + aq.hmGain + ' HM</span>'
          + '</div>'
          + (qObj.explain ? '<div class="neph-ac-explain">🔬 <strong>解説：</strong>' + esc(qObj.explain) + '</div>' : '')
          + acWrongHtml
          + '</div>';
      } else {
        resultHtml = ''
          + '<div class="neph-ac-result is-ng">'
          + '<div class="neph-ac-res-title">💦 惜しい！でもコンボはそのまま継続中！</div>'
          + '<div style="font-size:12.5px;font-weight:900;color:#991b1b;margin-top:4px;">正解：' + esc(qObj.choices[qObj.answerIdx]) + '</div>'
          + (qObj.explain ? '<div class="neph-ac-explain">🔬 <strong>解説：</strong>' + esc(qObj.explain) + '</div>' : '')
          + acWrongHtml
          + '</div>';
      }
      resultHtml += '<div style="text-align:center;margin-top:14px;">'
        + '<button type="button" id="kpAttackResumeBtn" class="btn btn-coral btn-lg" onclick="FujimiKidneyPro.resumeAfterAttack()">▶ 仕分けを再開する！（Enter / Space）</button>'
        + '</div>';
    }

    const fujijikaMood = aq.answered ? (aq.correct ? 'celebrate' : 'worried') : 'happy';
    const tierCls = 'is-tier-' + ms.tier;

    ov.innerHTML = ''
      + '<div class="neph-attack-card ' + tierCls + '">'
      + '<div class="neph-attack-banner">'
      + '<div class="neph-attack-kicker">⚡ ATTACK CHANCE — 血流タイマー一時停止中</div>'
      + '<div class="neph-attack-title">' + esc(ms.title) + '</div>'
      + '<div class="neph-attack-sub">' + esc(ms.sub) + '</div>'
      + '</div>'
      + '<div class="neph-attack-meta">'
      + '<div>' + (window.FujimiArt ? window.FujimiArt.getFujijikaHTML(fujijikaMood, 64) : '🩺') + '</div>'
      + '<div style="flex:1;">'
      + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">'
      + '<span class="q-pill" style="background:#e0f2fe;color:#0369a1;border-color:#7dd3fc;">🫘 ' + esc(qObj.tag) + '</span>'
      + '<span class="q-pill" style="background:#fef9c3;color:#92400e;border-color:#facc15;">正解で +' + previewPts.toLocaleString() + ' pt ／ 浄化+' + ms.gaugeGain + '% ／ +' + previewHm + ' HM</span>'
      + '</div>'
      + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">※ 不正解でもコンボ＆ゲージは減りません！安心して挑戦しよう（キーボード 1〜4 対応）</div>'
      + '</div>'
      + '</div>'
      + '<div class="neph-attack-q">' + esc(qObj.q) + '</div>'
      + '<div class="neph-attack-choices">' + choicesHtml + '</div>'
      + resultHtml
      + '</div>';
  }

  function answerAttackChance(choiceIdx) {
    if (!kp || !kp.activeAttack || kp.activeAttack.answered) return;
    const aq = kp.activeAttack;
    const ms = aq.milestone;
    const qObj = aq.qObj;
    const isOk = choiceIdx === qObj.answerIdx;

    aq.answered = true;
    aq.chosenIdx = choiceIdx;
    aq.correct = isOk;

    kp.attackTotal += 1;
    kp.attackDone[ms.combo] = isOk ? 'ok' : 'ng';

    if (window.FujimiApp) {
      window.FujimiApp.state.totalAnswered += 1;
      window.FujimiApp.recordDeptStat(qObj.dept || 6, isOk);
    }

    if (isOk) {
      const bonusPts = Math.round(ms.basePts * kp.course.mult);
      const hmGain = Math.round(ms.coinBonus * kp.coinMult);
      aq.bonusPts = bonusPts;
      aq.hmGain = hmGain;

      kp.attackCorrect += 1;
      kp.attackBonusPts += bonusPts;
      kp.attackCoins += hmGain;
      kp.score += bonusPts;
      kp.gauge = Math.min(100, kp.gauge + ms.gaugeGain);

      if (window.FujimiApp) {
        window.FujimiApp.state.totalCorrect += 1;
        window.FujimiApp.state.coins = (window.FujimiApp.state.coins || 0) + hmGain;
        window.FujimiApp.saveState();
      }
      if (window.playTone) window.playTone('fanfare');

      const fb = document.getElementById('kpFeedback');
      if (fb) {
        fb.className = 'kidney-feedback is-ok';
        fb.textContent = '⚡ ' + ms.combo + 'コンボ・アタックチャンス大成功！ +' + bonusPts.toLocaleString() + ' pt ＆ +' + hmGain + ' HM 獲得！';
      }
    } else {
      if (window.playTone) window.playTone('ng');
      const fb = document.getElementById('kpFeedback');
      if (fb) {
        fb.className = 'kidney-feedback';
        fb.textContent = '💧 アタックチャンス惜しい！コンボはそのまま継続中！次のチャンスを目指そう！';
      }
    }

    updateHudDOM();
    renderAttackOverlay();
  }

  function resumeAfterAttack() {
    if (!kp || !kp.activeAttack) return;
    removeAttackOverlay();

    // 再開直後に不意打ちミスにならないよう、次の未処理ノーツまで最低2.6拍の余裕を確保！
    const nxt = findNextPendingNote();
    if (nxt && (nxt.beat - kp.beat) < 2.6) {
      kp.beat = Math.max(0, nxt.beat - 2.6);
      kp.lastIntBeat = Math.floor(kp.beat);
    }

    kp.resumeRibbonUntil = kp.beat + 1.8;
    kp.activeAttack = null;
    kp.paused = false;
    kp.lastTs = performance.now();

    if (window.playTone) window.playTone('nephronFilter');
    updateHudDOM();
  }

  function updateHudDOM() {
    if (!kp) return;
    const done = kp.perfCount + kp.goodCount + kp.missCount;
    const elProg = document.getElementById('kpNoteProg');
    const elScore = document.getElementById('kpScore');
    const elCombo = document.getElementById('kpCombo');
    const elP = document.getElementById('kpPerfCnt');
    const elG = document.getElementById('kpGoodCnt');
    const elM = document.getElementById('kpMissCnt');
    const elGauge = document.getElementById('kpGaugeFill');
    const elPct = document.getElementById('kpGaugePct');
    const elTime = document.getElementById('kpTimeLeft');

    if (elProg) elProg.textContent = done + ' / ' + kp.notes.length;
    if (elScore) elScore.textContent = kp.score.toLocaleString();
    if (elCombo) elCombo.textContent = String(kp.combo);
    if (elP) elP.textContent = String(kp.perfCount);
    if (elG) elG.textContent = String(kp.goodCount);
    if (elM) elM.textContent = String(kp.missCount);
    if (elGauge) {
      elGauge.style.width = Math.round(kp.gauge) + '%';
      elGauge.className = 'neph-gauge-fill' + (kp.gauge >= 70 ? ' is-clear' : '');
    }
    if (elPct) elPct.textContent = Math.round(kp.gauge) + '%';
    if (elTime) {
      const tStr = formatSec(computeRemainingSeconds(kp.beat, kp.course));
      kp.lastTimeText = tStr;
      elTime.textContent = tStr;
    }

    // 10・30・50コンボ アタックチャンス進捗チップ更新
    let nextMs = null;
    for (let i = 0; i < ATTACK_MILESTONES.length; i++) {
      const ms = ATTACK_MILESTONES[i];
      if (!kp.attackDone[ms.combo]) {
        nextMs = ms;
        break;
      }
    }
    const chipsWrap = document.getElementById('kpAttackChips');
    if (chipsWrap) {
      const html = ATTACK_MILESTONES.map(function (ms) {
        const st = kp.attackDone[ms.combo];
        let cls = 'neph-ac-chip';
        let label = ms.badge;
        if (st === 'ok') {
          cls = 'neph-ac-chip is-ok';
          label = '✅ ' + ms.combo + 'コンボ達成';
        } else if (st === 'ng') {
          cls = 'neph-ac-chip is-done';
          label = '💧 ' + ms.combo + 'コンボ挑戦済';
        } else if (st === 'active') {
          cls = 'neph-ac-chip is-active';
          label = '⚡ ' + ms.combo + 'コンボ出題中！';
        } else if (nextMs && nextMs.combo === ms.combo) {
          cls = 'neph-ac-chip is-next';
        }
        return '<span class="' + cls + '" data-ms="' + ms.combo + '">' + label + '</span>';
      }).join('');
      if (kp.lastChipsHtml !== html) {
        kp.lastChipsHtml = html;
        chipsWrap.innerHTML = html;
      }
    }
    const nextEl = document.getElementById('kpAttackNextText');
    if (nextEl) {
      if (kp.paused && kp.activeAttack) {
        nextEl.innerHTML = '⚡ <strong>' + kp.activeAttack.milestone.combo + 'コンボ・アタックチャンス出題中！</strong>';
      } else if (nextMs) {
        const rem = Math.max(1, nextMs.combo - kp.combo);
        nextEl.innerHTML = '⚡ 次のアタック（' + nextMs.combo + 'コンボ）まで あと <strong>' + rem + '</strong> 連続！';
      } else {
        nextEl.innerHTML = '👑 <strong>全アタックチャンス（10・30・50コンボ）制覇！！</strong>';
      }
    }
  }

  function triggerBeatSound(intBeat) {
    if (!kp || !beatAudioOn || !window.FujimiAudio) return;
    if (intBeat < 0 || intBeat >= kp.endBeat - 1) return;
    const beatInBar = intBeat % BEATS_PER_NOTE;
    if (beatInBar === 0) window.FujimiAudio.playTone('pulseBeat1');
    else if (beatInBar === 2) window.FujimiAudio.playTone('pulseBeat3');
    else window.FujimiAudio.playTone('pulseBeat2');

    if (intBeat >= 3 && window.FujimiAudio.playNephronNote) {
      const seq = intBeat >= CLIMAX_START_BEAT ? MELODY_CLIMAX : MELODY_GENTLE;
      const freq = seq[(intBeat - 3) % seq.length];
      if (freq > 0) {
        window.FujimiAudio.playNephronNote(freq, intBeat >= CLIMAX_START_BEAT ? 0.05 : 0.038, 0.28);
      }
    }
  }

  function loop(ts) {
    if (!kp || !kp.running) return;
    const dt = Math.min(0.05, (ts - kp.lastTs) / 1000);
    kp.lastTs = ts;

    // アタックチャンス出題中は血流・ビート・タイマーを完全に一時停止！
    if (kp.paused) {
      drawCanvas();
      kp.rafId = requestAnimationFrame(loop);
      return;
    }

    const curBpm = kp.beat >= CLIMAX_START_BEAT ? kp.course.climaxBpm : kp.course.bpm;
    kp.beat += (dt * curBpm) / 60;

    // 残り時間表示の更新（変化時のみDOM更新）
    const remText = formatSec(computeRemainingSeconds(kp.beat, kp.course));
    if (remText !== kp.lastTimeText) {
      kp.lastTimeText = remText;
      const elTime = document.getElementById('kpTimeLeft');
      if (elTime) elTime.textContent = remText;
    }

    const intBeat = Math.floor(kp.beat);
    if (intBeat > kp.lastIntBeat) {
      kp.lastIntBeat = intBeat;
      kp.beatPulse = 1.0;
      triggerBeatSound(intBeat);
    }

    // ステージ切替（6拍ブレイク中にスムーズに遷移）
    if (kp.beat >= CLIMAX_START_BEAT && kp.activePhase !== 3) {
      renderModeButtons('reabsorb', 3);
      kp.pops.push({ x: kp.w * 0.54, y: 118, text: '✨ 総仕上げクライマックス（得点1.5倍！）', color: '#0f766e', life: 1.5 });
      if (window.playTone) window.playTone('fanfare');
    } else if (kp.beat >= (PHASE2_SWITCH_BEAT - 0.8) && kp.beat < CLIMAX_START_BEAT && kp.activePhase !== 2) {
      renderModeButtons('reabsorb', 2);
      kp.pops.push({ x: kp.w * 0.54, y: 118, text: '♻️ 細尿管 → 毛細血管（再吸収3分類）へ！', color: '#0f766e', life: 1.6 });
      if (window.playTone) window.playTone('crit');
    }

    // 見逃しチェック
    let missedAny = false;
    for (let i = 0; i < kp.notes.length; i++) {
      const n = kp.notes[i];
      if (n.status === 'pending' && (kp.beat - n.beat) > MISS_AFTER) {
        n.status = 'miss';
        kp.missCount += 1;
        kp.combo = 0;
        kp.gauge = Math.max(0, kp.gauge - 2.0);
        missedAny = true;
        if (window.FujimiApp) {
          window.FujimiApp.state.totalAnswered += 1;
          window.FujimiApp.recordDeptStat(n.mode === 'filter' ? 6 : 7, false);
        }
        kp.pops.push({ x: kp.w * 0.24, y: 118, text: '💨 通り過ぎた…', color: '#64748b', life: 0.85 });
        const fb = document.getElementById('kpFeedback');
        if (fb) {
          fb.className = 'kidney-feedback is-ng';
          fb.textContent = '💨 通り過ぎてしまった！ ' + (n.mode === 'filter' ? n.sub.filterNote : n.sub.reabsorbNote);
        }
        if (window.playTone) window.playTone('nephronMiss');
      }
    }
    if (missedAny) {
      updateNextCardUI(true);
      updateHudDOM();
    } else {
      updateNextCardUI(false);
    }

    kp.beatPulse = Math.max(0, kp.beatPulse - dt * 3.6);
    kp.gateFlash = Math.max(0, kp.gateFlash - dt * 4.2);

    // 背景の赤血球シルエットをゆっくり左へ流す
    for (let i = 0; i < kp.rbcBg.length; i++) {
      const r = kp.rbcBg[i];
      r.x -= dt * 48 * r.spd;
      if (r.x < -20) r.x = kp.w + 20;
    }

    // 仕分け後アニメーション（2次ベジェ曲線で滑らかに血管・ボーマンのう・尿へ移動！）
    for (let i = kp.animItems.length - 1; i >= 0; i--) {
      const a = kp.animItems[i];
      a.t += dt / a.dur;
      if (a.t >= 1) kp.animItems.splice(i, 1);
    }

    for (let i = kp.droplets.length - 1; i >= 0; i--) {
      const d = kp.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 120 * dt;
      d.life -= dt;
      if (d.life <= 0) kp.droplets.splice(i, 1);
    }

    for (let i = kp.pops.length - 1; i >= 0; i--) {
      kp.pops[i].y -= 24 * dt;
      kp.pops[i].life -= dt;
      if (kp.pops[i].life <= 0) kp.pops.splice(i, 1);
    }

    drawCanvas();

    if (kp.beat >= kp.endBeat) {
      finishGame();
      return;
    }
    kp.rafId = requestAnimationFrame(loop);
  }

  function drawCanvas() {
    const ctx = kp.ctx;
    const w = kp.w;
    const h = kp.h;
    const isFilter = kp.activeMode === 'filter';
    const isClimax = kp.activePhase === 3;
    const targetX = w * 0.24;
    const rightX = w - 22;
    const pxPerBeat = (rightX - targetX) / VISIBLE_BEATS;

    ctx.clearRect(0, 0, w, h);

    // 1. 穏やかな腎臓・組織背景
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isFilter) {
      bgGrad.addColorStop(0, '#fff7f5');
      bgGrad.addColorStop(1, '#fffbeb');
    } else if (isClimax) {
      bgGrad.addColorStop(0, '#ecfdf5');
      bgGrad.addColorStop(0.5, '#f0fdfa');
      bgGrad.addColorStop(1, '#fefce8');
    } else {
      bgGrad.addColorStop(0, '#fef2f2');
      bgGrad.addColorStop(0.45, '#f8fafc');
      bgGrad.addColorStop(1, '#fefce8');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 右上の控えめな3拍・血流パルスドット
    const beatInBar = ((Math.floor(kp.beat) % BEATS_PER_NOTE) + BEATS_PER_NOTE) % BEATS_PER_NOTE;
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.fillText('血流リズム', w - 62, 17);
    for (let b = 0; b < BEATS_PER_NOTE; b++) {
      const bx = w - 48 + b * 16;
      const active = b === beatInBar && kp.beat >= 0;
      ctx.beginPath();
      ctx.arc(bx, 13, active ? 5.5 : 3.8, 0, Math.PI * 2);
      ctx.fillStyle = active ? (isFilter ? '#e11d48' : '#0f766e') : '#cbd5e1';
      ctx.fill();
    }

    if (isFilter) {
      drawFiltrationStage(ctx, w, h, targetX, pxPerBeat);
    } else {
      drawReabsorptionStage(ctx, w, h, targetX, pxPerBeat, isClimax);
    }

    // 3. 流れてくる物質カプセル（未処理ノーツ）
    const laneY = isFilter ? 68 : 168;
    const nextPending = findNextPendingNote();
    for (let i = kp.notes.length - 1; i >= 0; i--) {
      const n = kp.notes[i];
      if (n.status !== 'pending' || n.mode !== kp.activeMode) continue;
      const nx = targetX + (n.beat - kp.beat) * pxPerBeat;
      if (nx < -45 || nx > w + 55) continue;

      const s = n.sub;
      const isTarget = nextPending && nextPending.idx === n.idx;
      const inPerfect = Math.abs(n.beat - kp.beat) <= PERFECT_WINDOW;
      const bob = Math.sin(kp.beat * Math.PI + i) * 2.5;
      const ny = laneY + bob;

      // ターゲット強調光輪
      if (isTarget) {
        ctx.beginPath();
        ctx.arc(nx, ny, inPerfect ? 30 : 27, 0, Math.PI * 2);
        ctx.fillStyle = inPerfect ? 'rgba(56, 189, 248, 0.38)' : 'rgba(255, 255, 255, 0.45)';
        ctx.fill();
      }

      // 物質カプセル
      ctx.beginPath();
      ctx.arc(nx, ny, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = s.color;
      ctx.stroke();

      ctx.font = '21px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.icon, nx, ny + 7.5);

      // 物質名ラベルピル
      ctx.font = '900 11px sans-serif';
      const labelW = Math.max(52, ctx.measureText(s.short).width + 14);
      const pillX = nx - labelW / 2;
      const pillY = ny + 18;
      ctx.fillStyle = isTarget ? '#fef08a' : '#ffffff';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(pillX, pillY, labelW, 18, 9);
      else ctx.rect(pillX, pillY, labelW, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1c1917';
      ctx.fillText(s.short, nx, pillY + 13);
    }

    // 4. 仕分け後アニメーション粒子（ボーマンのう落下／血管通過／毛細血管回収／分裂／尿排出）
    for (let i = 0; i < kp.animItems.length; i++) {
      const a = kp.animItems[i];
      const u = Math.min(1, a.t);
      const inv = 1 - u;
      const ax = inv * inv * a.p0x + 2 * inv * u * a.p1x + u * u * a.p2x;
      const ay = inv * inv * a.p0y + 2 * inv * u * a.p1y + u * u * a.p2y;
      const sc = a.scale || 1;
      ctx.save();
      ctx.globalAlpha = u > 0.78 ? Math.max(0, (1 - u) / 0.22) : 1;
      ctx.beginPath();
      ctx.arc(ax, ay, 19 * sc, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = a.color;
      ctx.stroke();
      ctx.font = Math.round(18 * sc) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(a.icon, ax, ay + 6.5 * sc);
      if (a.badge && u < 0.75) {
        ctx.font = '900 9.5px sans-serif';
        ctx.fillStyle = a.color;
        ctx.fillText(a.badge, ax, ay - 22 * sc);
      }
      ctx.restore();
    }

    // 5. 水滴・キラキラパーティクル
    for (let i = 0; i < kp.droplets.length; i++) {
      const d = kp.droplets[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.life * 1.4);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. 案内リボン（カウントダウン／ステージ切替予告／アタックチャンス再開）
    if (kp.paused && kp.activeAttack) {
      drawBannerRibbon(ctx, w, 120, '⚡ アタックチャンス出題中（一時停止）', '#d97706', '#ffffff');
    } else if (kp.beat < 4.2) {
      const cd = Math.max(1, 3 - Math.floor(kp.beat));
      const msg = kp.beat < 3.0 ? ('💧 血流スタートまで… ' + cd) : '💧 糸球体ろ過スタート！';
      drawBannerRibbon(ctx, w, 120, msg, '#0284c7', '#ffffff');
    } else if (kp.beat >= (PHASE2_SWITCH_BEAT - 1.8) && kp.beat < (PHASE2_SWITCH_BEAT + 2.4)) {
      drawBannerRibbon(ctx, w, 120, '♻️ つぎは細尿管 → 毛細血管【再吸収（3分類）】！', '#0f766e', '#ffffff');
    } else if (kp.beat >= (CLIMAX_START_BEAT - 1.8) && kp.beat < (CLIMAX_START_BEAT + 2.4)) {
      drawBannerRibbon(ctx, w, 120, '✨ ネフロン総仕上げ！（尿素＆イヌリン大登場・得点×1.5）', '#0d9488', '#fef08a');
    } else if (kp.resumeRibbonUntil > 0 && kp.beat < kp.resumeRibbonUntil) {
      drawBannerRibbon(ctx, w, 120, '💧 仕分け再開！コンボをつなごう！', '#0284c7', '#ffffff');
    }

    // 7. 判定ポップアップ
    for (let i = 0; i < kp.pops.length; i++) {
      const p = kp.pops[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.2));
      ctx.font = '900 15.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  // ==================== STEP 1 描画：毛細血管（糸球体）→ ボーマンのう ====================
  function drawFiltrationStage(ctx, w, h, targetX, pxPerBeat) {
    const capTop = 32;
    const capH = 72;
    const capY = capTop + capH / 2; // 68

    // 毛細血管本体（鮮やかなピンク〜赤グラデーション）
    const capGrad = ctx.createLinearGradient(0, capTop, 0, capTop + capH);
    capGrad.addColorStop(0, '#fca5a5');
    capGrad.addColorStop(0.5, '#f87171');
    capGrad.addColorStop(1, '#ef4444');
    ctx.fillStyle = capGrad;
    ctx.fillRect(0, capTop, w, capH);

    // 血管壁（上縁・下縁）
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, capTop - 3, w, 4);
    ctx.fillRect(0, capTop + capH - 1, w, 4);

    // 糸球体のろ過フィルター（ボーマンのうの真上だけ小孔のすき間を描画！）
    ctx.fillStyle = '#bae6fd';
    for (let fx = targetX - 30; fx <= targetX + 26; fx += 12) {
      ctx.fillRect(fx, capTop + capH - 2, 6, 6);
    }

    // 血管内の赤血球シルエット＆拍ライン
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, capTop + 2, w, capH - 4);
    ctx.clip();
    for (let i = 0; i < kp.rbcBg.length; i++) {
      const r = kp.rbcBg[i];
      ctx.fillStyle = 'rgba(185, 28, 28, 0.22)';
      ctx.beginPath();
      ctx.ellipse(r.x, capY + r.oy * 0.7, r.r, r.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawBeatMarkers(ctx, w, targetX, pxPerBeat, capTop, capH, 'rgba(255,255,255,0.42)', 'rgba(255,255,255,0.25)');
    ctx.restore();

    // 血管の名称ラベル
    ctx.font = '900 11px sans-serif';
    ctx.fillStyle = '#991b1b';
    ctx.textAlign = 'left';
    ctx.fillText('← 血管の続きへ（ろ過されない）', 10, 22);
    ctx.textAlign = 'right';
    ctx.fillText('腎動脈から毛細血管（糸球体）←', w - 148, 22);

    // ボーマンのう（C字の受け皿 ＋ 細尿管への出口）
    const bowY = 166;
    // 左へ伸びる原尿の管（細尿管の入口）
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, bowY - 22, targetX, 44);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, bowY - 24, targetX - 32, 3);
    ctx.fillRect(0, bowY + 21, targetX - 18, 3);

    // ボーマンのう本体（U字型カプセルで糸球体の下を包み込む！）
    ctx.beginPath();
    ctx.arc(targetX, bowY - 14, 56, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.lineTo(targetX - 55, capTop + capH + 2);
    ctx.lineTo(targetX - 42, capTop + capH + 2);
    ctx.arc(targetX, bowY - 14, 42, 0.95 * Math.PI, 0.05 * Math.PI, true);
    ctx.lineTo(targetX + 55, capTop + capH + 2);
    ctx.closePath();
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();

    // ボーマンのう内側のやさしい原尿ブルー
    ctx.beginPath();
    ctx.arc(targetX, bowY - 14, 40, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.fill();

    // ボーマンのう＆原尿ラベル
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#92400e';
    ctx.fillText('ボーマンのう', targetX, bowY + 34);
    ctx.font = '900 11px sans-serif';
    ctx.fillStyle = '#0369a1';
    ctx.fillText('↓ ろ過（原尿）', targetX, capTop + capH + 20);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#92400e';
    ctx.fillText('← 原尿（細尿管へ）', 10, bowY + 4);

    // 糸球体上の判定ターゲットリング（ボーマンのうの真上！）
    drawTargetRing(ctx, targetX, capY, '#0ea5e9');
  }

  // ==================== STEP 2・3 描画：細尿管 → 周囲の毛細血管 ====================
  function drawReabsorptionStage(ctx, w, h, targetX, pxPerBeat, isClimax) {
    // 上段：周囲の毛細血管（赤→青へグラデーション・腎静脈へ回収）
    const capTop = 30;
    const capH = 62;
    const capY = capTop + capH / 2; // 61
    const capGrad = ctx.createLinearGradient(w, 0, 0, 0);
    capGrad.addColorStop(0, '#f87171');
    capGrad.addColorStop(0.55, '#a78bfa');
    capGrad.addColorStop(1, '#60a5fa');
    ctx.fillStyle = capGrad;
    ctx.fillRect(0, capTop, w, capH);
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(0, capTop - 3, w, 3.5);
    ctx.fillRect(0, capTop + capH - 1, w, 3.5);

    // 上段血管のゆったり流れる赤血球シルエット
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, capTop + 2, w, capH - 4);
    ctx.clip();
    for (let i = 0; i < kp.rbcBg.length; i++) {
      const r = kp.rbcBg[i];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(r.x, capY + r.oy * 0.55, r.r, r.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.font = '900 11.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e3a8a';
    ctx.fillText('← 腎静脈へ（毛細血管に再吸収・回収！）', 10, 21);

    // 中間：細尿管 → 毛細血管の再吸収ゲート（上向き矢印群）
    const arrowAlpha = 0.45 + kp.beatPulse * 0.45;
    ctx.save();
    ctx.fillStyle = 'rgba(16, 185, 129, ' + arrowAlpha + ')';
    for (let ox = -18; ox <= 18; ox += 18) {
      const ax = targetX + ox;
      ctx.beginPath();
      ctx.moveTo(ax, 98);
      ctx.lineTo(ax - 7, 110);
      ctx.lineTo(ax - 3, 110);
      ctx.lineTo(ax - 3, 126);
      ctx.lineTo(ax + 3, 126);
      ctx.lineTo(ax + 3, 110);
      ctx.lineTo(ax + 7, 110);
      ctx.closePath();
      ctx.fill();
    }
    ctx.font = '900 11.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#047857';
    ctx.fillText('▲ 再吸収ゲート（ベストタイミングで仕分け！）', targetX + 34, 116);
    ctx.restore();

    // 下段：細尿管 → 集合管（クリーム黄色の管・原尿が右→左へ流れる）
    const tubTop = 132;
    const tubH = 74;
    const tubY = tubTop + tubH / 2; // 169
    const tubGrad = ctx.createLinearGradient(0, tubTop, 0, tubTop + tubH);
    tubGrad.addColorStop(0, isClimax ? '#fef08a' : '#fef3c7');
    tubGrad.addColorStop(1, isClimax ? '#fde047' : '#fcd34d');
    ctx.fillStyle = tubGrad;
    ctx.fillRect(0, tubTop, w, tubH);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, tubTop - 2, w, 3.5);
    ctx.fillRect(0, tubTop + tubH - 1, w, 3.5);

    // 細尿管内の拍ライン＆水流
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, tubTop + 2, w, tubH - 4);
    ctx.clip();
    drawBeatMarkers(ctx, w, targetX, pxPerBeat, tubTop, tubH, 'rgba(180, 83, 9, 0.34)', 'rgba(180, 83, 9, 0.22)');
    ctx.restore();

    // 下段ラベル
    ctx.font = '900 11.5px sans-serif';
    ctx.fillStyle = '#92400e';
    ctx.textAlign = 'left';
    ctx.fillText('← 集合管・腎うへ（尿として排出）', 10, h - 14);
    ctx.textAlign = 'right';
    ctx.fillText('原尿が細尿管を流れてくる ←', w - 12, h - 14);

    // 細尿管上の判定ターゲットリング
    drawTargetRing(ctx, targetX, tubY, '#10b981');
  }

  function drawBeatMarkers(ctx, w, targetX, pxPerBeat, topY, bandH, barColor, dotColor) {
    const midY = topY + bandH / 2;
    const firstBeat = Math.floor(kp.beat - 2);
    const lastBeat = Math.ceil(kp.beat + VISIBLE_BEATS + 1);
    for (let b = firstBeat; b <= lastBeat; b++) {
      if (b < 0) continue;
      const bx = targetX + (b - kp.beat) * pxPerBeat;
      if (bx < -20 || bx > w + 20) continue;
      if (b % BEATS_PER_NOTE === 0) {
        ctx.strokeStyle = barColor;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(bx, topY + 4);
        ctx.lineTo(bx, topY + bandH - 4);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(bx, midY, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawTargetRing(ctx, x, y, accentColor) {
    // 脈動リング
    ctx.beginPath();
    ctx.arc(x, y, 28 + kp.beatPulse * 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.45 + kp.beatPulse * 0.45) + ')';
    ctx.lineWidth = 3;
    ctx.stroke();

    // ヒット閃光リング
    if (kp.gateFlash > 0) {
      ctx.save();
      ctx.globalAlpha = kp.gateFlash;
      ctx.beginPath();
      ctx.arc(x, y, 30 + (1 - kp.gateFlash) * 24, 0, Math.PI * 2);
      ctx.strokeStyle = kp.gateFlashColor;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }

    // ターゲット枠本体（清潔な白＋アクセントリング）
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = accentColor;
    ctx.stroke();
  }

  function drawBannerRibbon(ctx, w, y, text, bg, fg) {
    ctx.save();
    ctx.font = '900 13px sans-serif';
    const tw = Math.min(w - 24, ctx.measureText(text).width + 28);
    const x = (w - tw) / 2;
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y - 14, tw, 28, 14);
    else ctx.rect(x, y - 14, tw, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, y + 4.5);
    ctx.restore();
  }

  function finishGame() {
    if (!kp) return;
    const finalScore = kp.score;
    const perf = kp.perfCount;
    const good = kp.goodCount;
    const miss = kp.missCount;
    const total = kp.notes.length;
    const hits = perf + good;
    const maxCombo = kp.maxCombo;
    const gauge = Math.round(kp.gauge);
    const cleared = gauge >= 70;
    const course = kp.course;
    const coinMult = kp.coinMult || 1;
    const attackTotal = kp.attackTotal || 0;
    const attackCorrect = kp.attackCorrect || 0;
    const attackBonusPts = kp.attackBonusPts || 0;
    const attackCoins = kp.attackCoins || 0;
    stop();

    const state = window.FujimiApp.state;
    const acc = total > 0 ? Math.round((hits / total) * 100) : 0;
    const rank = (cleared && acc >= 90 && perf >= 32) ? 'S'
      : ((cleared && acc >= 75) ? 'A' : ((acc >= 55 || gauge >= 50) ? 'B' : 'C'));
    // アタックチャンス分のHMは回答時に即時加算済みのため、完走報酬のみ加算（合計を表示＆記録）
    const sortCoinGain = Math.round(Math.min(280, Math.max(40, Math.floor(finalScore / 130) + (cleared ? 45 : 0))) * coinMult);
    const totalCoinGain = sortCoinGain + attackCoins;
    state.coins = (state.coins || 0) + sortCoinGain;
    const isNew = finalScore > (state.kidneyBestScore || 0);
    if (isNew) state.kidneyBestScore = finalScore;

    if (window.FujimiApp && window.FujimiApp.logActivity) {
      const acNote = attackTotal > 0 ? ('／アタック' + attackCorrect + '/' + attackTotal + '問正解') : '';
      window.FujimiApp.logActivity({
        cat: 'kidney',
        title: '🫘 腎臓・仕分けの達人（' + course.name + '）',
        detail: finalScore.toLocaleString() + ' pt（PERFECT ' + perf + '・GOOD ' + good + '・MISS ' + miss + '／浄化' + gauge + '%' + acNote + '）',
        rank: rank,
        coins: totalCoinGain
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone(cleared ? 'fanfare' : 'ok');

    const titleByRank = rank === 'S' ? '👑 伝説の腎臓・仕分けの達人'
      : (rank === 'A' ? '🫘 一級ネフロン・マイスター' : (rank === 'B' ? '💧 腎臓リズム仕分け師' : '🌱 見習いネフロン実習生'));

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="neph-hero" style="margin-bottom:14px;">'
      + '<div class="neph-hero-kicker">' + (cleared ? '🎉 浄化ノルマクリア！！（浄化ゲージ ' + gauge + '％）' : '🫘 仕分け完了！（浄化ゲージ ' + gauge + '％）') + '</div>'
      + '<h2 class="neph-hero-title">称号：<span style="color:#fef08a;">' + titleByRank + '</span></h2>'
      + '</div>'
      + '<div class="result-hero">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(cleared ? 'celebrate' : 'happy', 128) + '</div>'
      + '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
      + '<span class="rank-badge rank-' + rank + '" style="width:52px;height:52px;font-size:26px;">' + rank + '</span>'
      + '<span class="result-score" style="margin:0;">' + finalScore.toLocaleString() + ' <span style="font-size:16px;">pt</span></span>'
      + '</div>'
      + (isNew ? '<div><span class="combo-pill">🏆 自己ベスト更新！</span></div>' : '')
      + '<div class="neph-result-pills">'
      + '<span class="q-pill" style="background:#e0f2fe;color:#0369a1;border-color:#7dd3fc;">✨ PERFECT：' + perf + '</span>'
      + '<span class="q-pill" style="background:#dcfce7;color:#15803d;border-color:#4ade80;">⭕ GOOD：' + good + '</span>'
      + '<span class="q-pill" style="background:#fee2e2;color:#b91c1c;border-color:#f87171;">❌ MISS：' + miss + '</span>'
      + '<span class="q-pill">🔥 最大連続：' + maxCombo + ' / ' + total + '</span>'
      + '<span class="q-pill">🎯 正答率：' + acc + '％</span>'
      + '<span class="q-pill" style="background:#fef9c3;color:#92400e;border-color:#f59e0b;">⚡ アタックチャンス：' + attackCorrect + ' / ' + attackTotal + ' 問正解' + (attackBonusPts > 0 ? '（+' + attackBonusPts.toLocaleString() + 'pt）' : '') + '</span>'
      + '</div>'
      + '<div class="memo-box" style="max-width:580px;margin:12px auto;text-align:left;">'
      + '🔬 <strong>プリントNo.7 4分類まとめ：</strong><br>'
      + '① <strong>大きすぎてろ過されない</strong>：血球（赤血球・白血球・血小板）・タンパク質（毛細血管に残る）<br>'
      + '② <strong>すべて再吸収（ほぼ100％）</strong>：グルコース・アミノ酸（細尿管 → 毛細血管へ全量回収）<br>'
      + '③ <strong>一部〜大部分を再吸収</strong>：水（約99％）・Na⁺・Ca²⁺・<strong>尿素（約44％再吸収・半分以上は濃縮排出！）</strong><br>'
      + '④ <strong>まったく再吸収されない（0％）</strong>：<strong>イヌリン</strong>（全量が尿へ排出 → 原尿量計算の基準！）'
      + '</div>'
      + '<div style="margin:12px 0;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
      + '<span class="coin-pill">🪙 獲得コイン：+' + totalCoinGain + ' HM' + (attackCoins > 0 ? '（うちアタック +' + attackCoins + ' HM）' : '') + '</span>'
      + '<span class="coin-pill" style="background:var(--mint-light);border-color:var(--mint);color:var(--mint-dark);">🩺 所持：' + state.coins + ' HM</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px;">'
      + '<button class="btn btn-coral btn-lg" onclick="FujimiKidneyPro.startGame()">🔄 もう一度仕分ける！</button>'
      + '<button class="btn btn-cream" onclick="FujimiKidneyPro.open()">📖 コース・レクチャーへ</button>'
      + '<button class="btn btn-cream" onclick="goLobby()">病院ロビーへ戻る</button>'
      + '</div>'
      + '</div></div>';
  }

  window.FujimiKidneyPro = {
    open: open,
    start: open,
    startGame: startGame,
    stop: stop,
    isActive: isActive,
    choose: choose,
    selectCourse: selectCourse,
    toggleBeatSound: toggleBeatSound,
    answerAttackChance: answerAttackChance,
    resumeAfterAttack: resumeAfterAttack,
    getConfig: function () {
      return {
        totalNotes: TOTAL_NOTES,
        p1Count: P1_COUNT,
        p2Count: P2_COUNT,
        p3Count: P3_COUNT,
        beatsPerNote: BEATS_PER_NOTE,
        endBeat: END_BEAT,
        milestones: ATTACK_MILESTONES.map(function (m) { return m.combo; })
      };
    }
  };
})();
