// ============================================================================
// ミニゲーム2：血液循環レース（人体ライブ循環マップ ＋ ハイスピード全身周回 ＋ 肺循環7連スプリント）
// - 左パネルの「人体血液循環図（60fpsライブマップ）」で赤血球レーサーの現在地と
//   これまで巡った血管・臓器ルートをリアルタイム表示！
// - 90秒以内に正しい選択肢で高速ブースト（血流スピード cm/s・集中線・コンボターボ）！
// - 5問解いて全身を巡ったあとは、必ず「右心房⇨右心室⇨肺動脈⇨肺⇨肺静脈⇨左心房⇨左心室」を最速タップ！
// - レアルート「肝門脈⇨肝静脈（2.0倍）」＆スーパーレアルート「腎動脈⇨糸球体⇨ボーマンのう⇨細尿管⇨毛細血管⇨腎静脈（2.5倍）」搭載！
// ============================================================================
(function () {
  'use strict';

  const PULMONARY_FINALE = ['右心房', '右心室', '肺動脈', '肺', '肺静脈', '左心房', '左心室'];
  const BASE_TIME = 90;
  const MAP_W = 320;
  const MAP_H = 458;

  // 肺循環7連スプリントの各ステップ経路（右心房→右心室→肺動脈→肺→肺静脈→左心房→左心室）
  const PULM_SEGMENTS = [
    { pts: [[139, 175, 'ven'], [139, 175, 'ven']], chamber: 'RA', organ: 'heart', pop: '右心房へ到着！' },
    { pts: [[139, 175, 'ven'], [139, 205, 'ven']], chamber: 'RV', organ: 'heart', pop: '右心室から駆出！' },
    { pts: [[139, 205, 'ven'], [86, 205, 'ven'], [86, 148, 'ven']], organ: 'heart', pop: '肺動脈(静脈血)↑' },
    { pts: [[86, 148, 'ven'], [86, 114, 'ven'], [160, 114, 'art']], organ: 'lungs', o2Flash: true, pop: 'O₂充填！動脈血へ！' },
    { pts: [[160, 114, 'art'], [236, 114, 'art'], [236, 148, 'art']], organ: 'lungs', pop: '肺静脈(動脈血)↓' },
    { pts: [[236, 148, 'art'], [236, 175, 'art'], [181, 175, 'art']], chamber: 'LA', organ: 'heart', pop: '左心房へ帰還！' },
    { pts: [[181, 175, 'art'], [181, 205, 'art']], chamber: 'LV', organ: 'heart', pop: '左心室！LAP完走🏁' }
  ];

  // 5種類の循環コース（通常3種＋レアルート2種）＋ 人体循環図上の正確な血管ポリライン
  const ROUTES = [
    {
      id: 'brain',
      shortName: '🧠 脳',
      name: '🧠 脳・頭部サーキット',
      rarity: 'NORMAL',
      mult: 1.0,
      color: '#2563eb',
      glow: '#60a5fa',
      bg: '#eff6ff',
      pathLabel: '左心室 ⇨ 大動脈 ⇨ 頸動脈 ⇨ 脳毛細血管 ⇨ 頸静脈 ⇨ 上大静脈',
      nodes: ['大動脈', '頸動脈', '脳毛細血管', '組織液', '上大静脈'],
      organVisits: [null, null, 'brain', 'brain', null],
      segments: [
        [[181, 205, 'art'], [278, 205, 'art'], [278, 146, 'art']],
        [[278, 146, 'art'], [278, 56, 'art'], [228, 56, 'art']],
        [[228, 56, 'art'], [172, 56, 'art']],
        [[172, 56, 'art'], [148, 56, 'ven'], [112, 56, 'ven']],
        [[112, 56, 'ven'], [42, 56, 'ven'], [42, 124, 'ven']],
        [[42, 124, 'ven'], [42, 175, 'ven'], [139, 175, 'ven']]
      ],
      depts: [3, 4, 1],
      specialQs: [
        {
          q: '左心室から大動脈を通って脳へ向かう血液は、酸素が多く鮮紅色の何血？',
          choices: ['動脈血', '静脈血', 'リンパ液', '原尿'],
          answer: 0,
          explain: '大動脈を通って全身の組織へ酸素を届ける鮮紅色の血液は【動脈血】です！'
        },
        {
          q: '脳の毛細血管は、酸素やグルコースを組織液へ渡しやすくするためどのような壁のつくりになっている？',
          choices: ['一層の細胞からなる非常に薄い壁', '厚くて弾力のある筋肉の壁', '逆流防止の静脈弁がびっしりある壁', '角質層で覆われた硬い壁'],
          answer: 0,
          explain: '毛細血管は【一層の細胞】からなり、物質交換に適した構造をしています。'
        },
        {
          q: '脳から心臓（右心房）へ戻る静脈に備わっている、血液の逆流を防ぐしくみは？',
          choices: ['静脈弁（弁）', '洞房結節', '糸球体', 'フィブリン網'],
          answer: 0,
          explain: '静脈は血圧が低く逆流しやすいため、ところどころに【弁（静脈弁）】があります！'
        }
      ]
    },
    {
      id: 'muscle',
      shortName: '💪 骨格筋',
      name: '💪 骨格筋・酸素デリバリー',
      rarity: 'NORMAL',
      mult: 1.1,
      color: '#dc2626',
      glow: '#f87171',
      bg: '#fef2f2',
      pathLabel: '左心室 ⇨ 大動脈 ⇨ 骨格筋毛細血管（O₂解離！） ⇨ 下大静脈',
      nodes: ['大動脈', '細動脈', '骨格筋', 'O₂解離', '下大静脈'],
      organVisits: [null, null, 'muscle', 'muscle', null],
      segments: [
        [[181, 205, 'art'], [278, 205, 'art'], [278, 295, 'art']],
        [[278, 295, 'art'], [278, 414, 'art'], [228, 414, 'art']],
        [[228, 414, 'art'], [172, 414, 'art']],
        [[172, 414, 'art'], [148, 414, 'ven'], [110, 414, 'ven']],
        [[110, 414, 'ven'], [42, 414, 'ven'], [42, 295, 'ven']],
        [[42, 295, 'ven'], [42, 175, 'ven'], [139, 175, 'ven']]
      ],
      depts: [5, 3, 4],
      specialQs: [
        {
          q: '運動中の骨格筋では CO₂ 濃度が高く温度も上がる。酸素ヘモグロビンはどうなりやすい？',
          choices: ['酸素を解離して組織へ渡しやすい（曲線が下・右へシフト）', '酸素とより強く結合して離さない', 'すべて血小板に変化する', '原尿としてろ過される'],
          answer: 0,
          explain: 'CO₂濃度が高い・高温・低pHの組織では、曲線が下（右）へずれ、酸素を【解離しやすく】なります！'
        },
        {
          q: '骨格筋（赤筋）にあり、ヘモグロビンが放した酸素を受け取って蓄える色素タンパク質は？',
          choices: ['ミオグロビン', 'フィブリノーゲン', 'イヌリン', 'プラスミン'],
          answer: 0,
          explain: '【ミオグロビン】はヘモグロビンより酸素解離曲線が上（左）にあり、筋肉に酸素を貯蔵します！'
        },
        {
          q: '酸素を筋肉へ渡したあと、下大静脈を通って右心房へ戻る暗赤色の血液は？',
          choices: ['静脈血', '動脈血', '血清', 'リンパ液'],
          answer: 0,
          explain: '酸素が少なく二酸化炭素を多く含む暗赤色の血液が【静脈血】です！'
        }
      ]
    },
    {
      id: 'lymph',
      shortName: '💧 リンパ',
      name: '💧 組織液＆リンパ合流ルート',
      rarity: 'NORMAL',
      mult: 1.2,
      color: '#0d9488',
      glow: '#2dd4bf',
      bg: '#f0fdfa',
      pathLabel: '毛細血管 ⇨ 組織液 ⇨ リンパ管（胸管） ⇨ 左鎖骨下静脈 ⇨ 上大静脈',
      nodes: ['毛細血管', '組織液', 'リンパ管', '鎖骨下静脈', '上大静脈'],
      organVisits: ['muscle', 'lymph', 'lymph', 'lymph', null],
      segments: [
        [[181, 205, 'art'], [278, 205, 'art'], [278, 414, 'art'], [172, 414, 'art']],
        [[172, 414, 'art'], [114, 414, 'lymph'], [64, 394, 'lymph']],
        [[64, 394, 'lymph'], [64, 232, 'lymph']],
        [[64, 232, 'lymph'], [64, 82, 'lymph'], [42, 82, 'ven']],
        [[42, 82, 'ven'], [42, 138, 'ven']],
        [[42, 138, 'ven'], [42, 175, 'ven'], [139, 175, 'ven']]
      ],
      depts: [1, 3, 4],
      specialQs: [
        {
          q: '毛細血管からしみ出た血しょうの一部が細胞の間を満たした液体を何という？',
          choices: ['組織液', '血清', '原尿', '血ぺい'],
          answer: 0,
          explain: '毛細血管からしみ出して細胞と物質交換を行う体液が【組織液】です！'
        },
        {
          q: '全身のリンパ管に集まったリンパ液が、血液と再び合流する血管はどこ？',
          choices: ['鎖骨下静脈', '肺動脈', '肝門脈', '腎静脈'],
          answer: 0,
          explain: 'リンパ液は左右の【鎖骨下静脈】で血液に合流し、上大静脈から右心房へ戻ります！'
        },
        {
          q: 'リンパ管や静脈の内部に共通してみられる、体液の逆流を防ぐつくりは？',
          choices: ['弁', '糸球体', 'ボーマンのう', '洞房結節'],
          answer: 0,
          explain: '静脈だけでなく【リンパ管】にも逆流防止の【弁】が備わっています！'
        }
      ]
    },
    {
      id: 'hepatic',
      shortName: '✨ 肝門脈',
      name: '✨ RARE 肝門脈エクスプレス！',
      rarity: 'RARE',
      mult: 2.0,
      color: '#d97706',
      glow: '#fbbf24',
      bg: '#fffbeb',
      pathLabel: '大動脈 ⇨ 小腸 ⇨ ★肝門脈 ⇨ 肝臓 ⇨ ★肝静脈 ⇨ 下大静脈',
      nodes: ['小腸', '★肝門脈', '肝臓', '★肝静脈', '下大静脈'],
      organVisits: ['intestine', 'intestine', 'liver', 'liver', null],
      segments: [
        [[181, 205, 'art'], [278, 205, 'art'], [278, 312, 'art'], [160, 312, 'art']],
        [[160, 312, 'portal'], [160, 286, 'portal']],
        [[160, 286, 'portal'], [160, 260, 'portal']],
        [[160, 260, 'ven'], [84, 260, 'ven']],
        [[84, 260, 'ven'], [42, 260, 'ven'], [42, 214, 'ven']],
        [[42, 214, 'ven'], [42, 175, 'ven'], [139, 175, 'ven']]
      ],
      depts: [4, 1, 2],
      specialQs: [
        {
          q: '【レアルート問題】小腸などの消化管で吸収した栄養分を肝臓へ運ぶ特殊な血管「肝門脈」で、食後に最も濃度が高い物質は？',
          choices: ['グルコース（ブドウ糖）', '酸素（O₂）', '尿素', 'イヌリン'],
          answer: 0,
          explain: '食後の【肝門脈】は小腸から吸収された【グルコース】の濃度が全身で最も高くなります！'
        },
        {
          q: '【レアルート問題】肝門脈を通って肝臓へ入ったあと、肝臓から下大静脈へ出る「肝静脈」で全身の中で最も濃度が高くなる物質は？',
          choices: ['尿素', '酸素（O₂）', '赤血球', 'タンパク質'],
          answer: 0,
          explain: '肝臓で有害なアンモニアが【尿素】に変えられるため、【肝静脈】は尿素濃度が最も高くなります！'
        },
        {
          q: '【レアルート問題】肝臓は体内で血液が固まりすぎないよう、トロンビンの生成と活性を阻害するある物質をつくっている。その物質は？',
          choices: ['ヘパリン', 'ヒルジン', 'プラスミン', 'クエン酸ナトリウム'],
          answer: 0,
          explain: '【ヘパリン】は肝臓でつくられる抗凝固物質で、トロンビンの生成・活性を阻害します！'
        },
        {
          q: '【レアルート問題】肝臓やひ臓の重要なはたらきの1つとして正しいものはどれ？',
          choices: ['寿命（約120日）を終えた老化した赤血球や血小板を破壊する', 'すべての血球を新しく造血する', '原尿を1日180Lろ過する', 'ペースメーカーとして心臓を拍動させる'],
          answer: 0,
          explain: '造血は骨髄、老化した赤血球・血小板の破壊は主に【肝臓・ひ臓】で行われます！'
        }
      ]
    },
    {
      id: 'nephron',
      shortName: '👑 腎臓',
      name: '👑 SUPER RARE ネフロン浄化サーキット！',
      rarity: 'SUPER_RARE',
      mult: 2.5,
      color: '#0f766e',
      glow: '#34d399',
      bg: '#ecfdf5',
      pathLabel: '★腎動脈 ⇨ ★糸球体 ⇨ ★ボーマンのう ⇨ ★細尿管 ⇨ ★毛細血管 ⇨ ★腎静脈',
      nodes: ['腎動脈', '糸球体', 'ボーマンのう', '細尿管', '腎静脈'],
      organVisits: [null, 'kidney', 'kidney', 'kidney', 'kidney'],
      segments: [
        [[181, 205, 'art'], [278, 205, 'art'], [278, 362, 'art'], [230, 362, 'art']],
        [[230, 362, 'art'], [182, 362, 'art']],
        [[182, 362, 'art'], [160, 354, 'portal'], [160, 369, 'portal']],
        [[160, 369, 'portal'], [138, 362, 'ven']],
        [[138, 362, 'ven'], [84, 362, 'ven'], [42, 362, 'ven'], [42, 274, 'ven']],
        [[42, 274, 'ven'], [42, 175, 'ven'], [139, 175, 'ven']]
      ],
      depts: [6, 7, 4],
      specialQs: [
        {
          q: '【スーパーレアルート】腎動脈から分岐した毛細血管のかたまりで、血圧により血しょうの一部をろ過する場所は？',
          choices: ['糸球体', '集合管', '肝門脈', '洞房結節'],
          answer: 0,
          explain: '腎動脈から来た血液は【糸球体】で血圧によりろ過され、ボーマンのうへ原尿がこし出されます！'
        },
        {
          q: '【スーパーレアルート】糸球体とそれを包むボーマンのうを合わせた構造と、さらに細尿管を加えた腎臓の機能単位の正しい組は？',
          choices: ['腎小体 ／ ネフロン', 'ネフロン ／ 腎う', '集合管 ／ 輸尿管', '皮質 ／ 髄質'],
          answer: 0,
          explain: '糸球体＋ボーマンのう＝【腎小体】、腎小体＋細尿管＝【ネフロン】（左右合わせて約200万個）！'
        },
        {
          q: '【スーパーレアルート】ボーマンのうへろ過された原尿が細尿管を流れる際、毛細血管へ100％再吸収される（健康なヒト）物質は？',
          choices: ['グルコース', 'イヌリン', '尿素', 'クレアチニン'],
          answer: 0,
          explain: '健康なヒトでは原尿中の【グルコース】は細尿管で周囲の毛細血管へ【100％再吸収】されます！'
        },
        {
          q: '【スーパーレアルート】ろ過と再吸収を終えて腎臓から出る「腎静脈」の血液の特徴はどれ？',
          choices: ['全身の血管の中で尿素などの老廃物が最も少ない', '尿素濃度が最も高い', '食後のグルコース濃度が最も高い', '動脈血が流れている'],
          answer: 0,
          explain: '腎臓で老廃物が尿へ排出された直後の【腎静脈】は、全身で【尿素が最も少ない】血管です！'
        },
        {
          q: '【スーパーレアルート】尿の濃縮率から原尿量を求める際に用いる「すべてろ過され、まったく再吸収されない」物質は？',
          choices: ['イヌリン', 'グルコース', 'タンパク質', 'ヘモグロビン'],
          answer: 0,
          explain: '【イヌリン】はすべてろ過・再吸収0％のため、「原尿量＝尿量×イヌリン濃縮率」が成り立ちます！'
        }
      ]
    }
  ];

  // レース固有18問に race_01〜race_18 のIDを付与し、間違い選択肢解説を登録
  (function registerRaceSpecialReasons() {
    let seq = 1;
    ROUTES.forEach(function (rt) {
      (rt.specialQs || []).forEach(function (sq) {
        sq.id = 'race_' + (seq < 10 ? '0' + seq : String(seq));
        seq += 1;
        if (window.FujimiWrongReasons && window.FujimiWrongReasons.registerRaceQuestion) {
          window.FujimiWrongReasons.registerRaceQuestion(sq.id, sq.choices, sq.answer);
        }
      });
    });
  })();

  // 人体循環図上のベース血管網（常時背景に描画）
  const BASE_VESSELS = [
    // 右側：動脈系（赤）
    { pts: [[181, 205], [278, 205]], type: 'art', w: 7 },
    { pts: [[278, 56], [278, 414]], type: 'art', w: 7 },
    { pts: [[278, 56], [208, 56]], type: 'art', w: 5.5 },
    { pts: [[278, 260], [204, 260]], type: 'art', w: 4 },
    { pts: [[278, 312], [204, 312]], type: 'art', w: 5 },
    { pts: [[278, 362], [204, 362]], type: 'art', w: 5.5 },
    { pts: [[278, 414], [210, 414]], type: 'art', w: 5.5 },
    // 肺静脈（赤・肺→左心房）
    { pts: [[208, 114], [236, 114], [236, 175], [202, 175]], type: 'art', w: 5.5 },
    // 左側：静脈系（青）
    { pts: [[42, 56], [42, 414]], type: 'ven', w: 7 },
    { pts: [[112, 56], [42, 56]], type: 'ven', w: 5.5 },
    { pts: [[116, 260], [42, 260]], type: 'ven', w: 5.5 },
    { pts: [[116, 362], [42, 362]], type: 'ven', w: 5.5 },
    { pts: [[110, 414], [42, 414]], type: 'ven', w: 5.5 },
    // 肺動脈（青・右心室→肺）
    { pts: [[118, 205], [86, 205], [86, 114], [112, 114]], type: 'ven', w: 5.5 },
    // 上・下大静脈 → 右心房（肺動脈と交差する箇所は後で白フチ描画）
    { pts: [[42, 175], [118, 175]], type: 'ven', w: 6.5, bridge: true },
    // 特殊血管：肝門脈（小腸→肝臓・紫金）
    { pts: [[160, 296], [160, 276]], type: 'portal', w: 6 },
    // リンパ管（胸管→左鎖骨下静脈・緑）
    { pts: [[112, 414], [64, 394], [64, 82], [42, 82]], type: 'lymph', w: 4 }
  ];

  // 常時流れる血流方向ガイド粒子（生理学的方向に流れる）
  const AMBIENT_FLOWS = [
    { pts: [[181, 205], [278, 205], [278, 56], [208, 56]], type: 'art', count: 3 },
    { pts: [[278, 205], [278, 414], [210, 414]], type: 'art', count: 4 },
    { pts: [[112, 56], [42, 56], [42, 175], [118, 175]], type: 'ven', count: 3 },
    { pts: [[110, 414], [42, 414], [42, 175]], type: 'ven', count: 4 },
    { pts: [[118, 205], [86, 205], [86, 114], [112, 114]], type: 'ven', count: 2 },
    { pts: [[208, 114], [236, 114], [236, 175], [202, 175]], type: 'art', count: 2 },
    { pts: [[160, 296], [160, 276]], type: 'portal', count: 1 },
    { pts: [[64, 394], [64, 82], [42, 82]], type: 'lymph', count: 3 }
  ];

  const ORGAN_BOXES = [
    { id: 'brain', label: '🧠 脳・頭部', x: 112, y: 40, w: 96, h: 32, fill: '#fef3c7', stroke: '#d97706', text: '#78350f' },
    { id: 'lungs', label: '🫁 肺 (ガス交換)', x: 112, y: 98, w: 96, h: 32, fill: '#fce7f3', stroke: '#db2777', text: '#831843' },
    { id: 'liver', label: '🟤 肝臓', x: 116, y: 244, w: 88, h: 32, fill: '#ffedd5', stroke: '#c2410c', text: '#7c2d12' },
    { id: 'intestine', label: '🥨 小腸', x: 116, y: 296, w: 88, h: 32, fill: '#fef9c3', stroke: '#a16207', text: '#713f12' },
    { id: 'kidney', label: '🫘 腎臓', x: 116, y: 346, w: 88, h: 32, fill: '#dcfce7', stroke: '#0f766e', text: '#064e3b' },
    { id: 'muscle', label: '💪 骨格筋・全身', x: 110, y: 398, w: 100, h: 32, fill: '#fee2e2', stroke: '#dc2626', text: '#7f1d1d' }
  ];

  let race = null;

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
    if (race) {
      if (race.timerId) clearInterval(race.timerId);
      if (race.autoNextId) clearTimeout(race.autoNextId);
      if (race.countdownId) clearTimeout(race.countdownId);
      if (race.rafId) cancelAnimationFrame(race.rafId);
      if (race.keyHandler) window.removeEventListener('keydown', race.keyHandler);
      race = null;
    }
  }

  function isActive() {
    return !!race;
  }

  function bloodColor(type, bright) {
    if (type === 'art') return bright ? '#ff2a4b' : '#ef4444';
    if (type === 'ven') return bright ? '#2563eb' : '#3b82f6';
    if (type === 'lymph') return bright ? '#10b981' : '#059669';
    if (type === 'portal') return bright ? '#a855f7' : '#9333ea';
    return '#ef4444';
  }

  function baseVesselColor(type) {
    if (type === 'art') return '#f8b4bc';
    if (type === 'ven') return '#b5d2f8';
    if (type === 'lymph') return '#a7e6cf';
    if (type === 'portal') return '#d8b4fe';
    return '#cbd5e1';
  }

  // ポリラインの総長と、比率 t (0..1) における座標・角度・血液型を計算
  function samplePolyline(pts, t) {
    if (!pts || pts.length === 0) return { x: 181, y: 205, angle: 0, type: 'art' };
    if (pts.length === 1) return { x: pts[0][0], y: pts[0][1], angle: 0, type: pts[0][2] || 'art' };
    const clamped = Math.max(0, Math.min(1, t));
    let total = 0;
    const lens = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      const d = Math.hypot(dx, dy);
      lens.push(d);
      total += d;
    }
    if (total <= 0.001) {
      const last = pts[pts.length - 1];
      return { x: last[0], y: last[1], angle: 0, type: last[2] || 'art' };
    }
    let target = clamped * total;
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i] || i === lens.length - 1) {
        const localT = lens[i] > 0.001 ? Math.max(0, Math.min(1, target / lens[i])) : 1;
        const a = pts[i], b = pts[i + 1];
        const x = a[0] + (b[0] - a[0]) * localT;
        const y = a[1] + (b[1] - a[1]) * localT;
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const type = localT < 0.5 ? (a[2] || 'art') : (b[2] || a[2] || 'art');
        return { x: x, y: y, angle: angle, type: type };
      }
      target -= lens[i];
    }
    const end = pts[pts.length - 1];
    return { x: end[0], y: end[1], angle: 0, type: end[2] || 'art' };
  }

  // ポリラインを比率 t まで部分的に描く
  function strokePartialPolyline(ctx, pts, t) {
    if (!pts || pts.length < 2 || t <= 0) return;
    let total = 0;
    const lens = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      lens.push(d);
      total += d;
    }
    if (total <= 0.001) return;
    let remain = Math.min(1, t) * total;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < lens.length; i++) {
      if (remain >= lens[i]) {
        ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        remain -= lens[i];
      } else {
        const r = lens[i] > 0.001 ? remain / lens[i] : 0;
        ctx.lineTo(
          pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r
        );
        break;
      }
    }
    ctx.stroke();
  }

  function strokeFullPolyline(ctx, pts) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawHaloText(ctx, text, x, y, font, fill, align) {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function pickNextRoute(lapNum, visitedRareIds, prevRouteId) {
    const unvisitedRare = ROUTES.filter(function (r) {
      return r.rarity !== 'NORMAL' && visitedRareIds.indexOf(r.id) === -1;
    });
    if (lapNum === 2 && unvisitedRare.length > 0) {
      return unvisitedRare[Math.floor(Math.random() * unvisitedRare.length)];
    }
    const rareChance = lapNum === 1 ? 0.35 : 0.55;
    if (Math.random() < rareChance) {
      const rareList = unvisitedRare.length > 0 ? unvisitedRare : ROUTES.filter(function (r) { return r.rarity !== 'NORMAL'; });
      const filteredRare = rareList.filter(function (r) { return r.id !== prevRouteId; });
      const pool = filteredRare.length > 0 ? filteredRare : rareList;
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const normals = ROUTES.filter(function (r) { return r.rarity === 'NORMAL' && r.id !== prevRouteId; });
    const nPool = normals.length > 0 ? normals : ROUTES.filter(function (r) { return r.rarity === 'NORMAL'; });
    return nPool[Math.floor(Math.random() * nPool.length)];
  }

  function buildLapQuestions(route) {
    const picked = [];
    const usedTexts = {};
    const sp = shuffle(route.specialQs || []);
    for (let i = 0; i < Math.min(3, sp.length); i++) {
      picked.push(sp[i]);
      usedTexts[sp[i].q] = true;
    }
    const corePool = (window.QUESTIONS || []).filter(function (q) {
      return q.type === 'choice' && !q.visual && route.depts.indexOf(q.dept) !== -1;
    });
    const xlPool = window.FujimiBattle
      ? window.FujimiBattle.getExcelChoiceQuestions(function (c) { return route.depts.indexOf(c.dept) !== -1; })
      : [];
    const allCand = shuffle(corePool.concat(xlPool));
    for (let i = 0; i < allCand.length && picked.length < 5; i++) {
      if (!usedTexts[allCand[i].q]) {
        usedTexts[allCand[i].q] = true;
        picked.push(allCand[i]);
      }
    }
    if (picked.length < 5) {
      const anyPool = shuffle((window.QUESTIONS || []).filter(function (q) { return q.type === 'choice' && !q.visual; }));
      for (let i = 0; i < anyPool.length && picked.length < 5; i++) {
        if (!usedTexts[anyPool[i].q]) picked.push(anyPool[i]);
      }
    }
    return picked.slice(0, 5);
  }

  // アニメーション用セグメント移動をキュー投入
  function launchRacerAlong(pts, durMs, isBoost, popText, popColor) {
    if (!race || !pts || pts.length < 2) return;
    // 直前の移動が途中なら確定履歴にコミットしてから次へ
    commitActiveTravel();
    race.travel = {
      pts: pts,
      startMs: performance.now(),
      durMs: Math.max(120, durMs || 340),
      isBoost: !!isBoost,
      colorType: pts[pts.length - 1][2] || pts[0][2] || 'art'
    };
    const endPt = pts[pts.length - 1];
    if (popText) {
      addMapPopup(endPt[0], endPt[1] - 14, popText, popColor || (isBoost ? '#f59e0b' : '#ef4444'));
    }
  }

  function commitActiveTravel() {
    if (!race || !race.travel) return;
    const pts = race.travel.pts;
    const end = pts[pts.length - 1];
    race.racerPos = { x: end[0], y: end[1], type: end[2] || 'art', angle: race.racerPos.angle };
    recordVisitedSegment(pts, race.route ? race.route.id : 'pulm');
    race.currentLapTrail.push({ pts: pts, type: race.travel.colorType });
    race.travel = null;
  }

  function recordVisitedSegment(pts, routeId) {
    if (!race || !pts || pts.length < 2) return;
    const key = pts.map(function (p) { return p[0] + ',' + p[1]; }).join('|');
    if (!race.visitedSegKeys[key]) {
      race.visitedSegKeys[key] = true;
      race.visitedSegments.push({ pts: pts, routeId: routeId, type: pts[pts.length - 1][2] || pts[0][2] || 'art' });
    }
  }

  function markOrganVisited(organId) {
    if (!race || !organId) return;
    race.visitedOrgans[organId] = (race.visitedOrgans[organId] || 0) + 1;
  }

  function addMapPopup(x, y, text, color) {
    if (!race) return;
    race.popups.push({
      x: Math.max(66, Math.min(MAP_W - 66, x)),
      y: Math.max(32, Math.min(MAP_H - 24, y)),
      text: text,
      color: color || '#0f766e',
      born: performance.now(),
      life: 920
    });
  }

  function spawnBurstSparks(x, y, color, count) {
    if (!race) return;
    const n = count || 12;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 3.4;
      race.sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.2 + Math.random() * 2.6,
        color: color,
        born: performance.now(),
        life: 440 + Math.random() * 220
      });
    }
  }

  function triggerShellFx(cls) {
    const shell = document.getElementById('raceShell');
    if (!shell) return;
    shell.classList.remove('fx-boost', 'fx-stall', 'fx-lap');
    void shell.offsetWidth;
    shell.classList.add(cls);
  }

  function getSpeedLabel(spd) {
    if (spd >= 95) return { tag: '🔥 OVERDRIVE!!', cls: 'is-overdrive' };
    if (spd >= 64) return { tag: '⚡ TURBO', cls: 'is-turbo' };
    if (spd <= 30) return { tag: '⚠️ 失速', cls: 'is-stall' };
    return { tag: '💨 巡航中', cls: 'is-cruise' };
  }

  // ==================== 60fps 人体血液循環ライブマップ描画 ====================
  function drawCircMap(ctx, st, nowMs) {
    const t = nowMs * 0.001;
    const spd = st.speed || 42;
    const boostAlpha = st.boostFlashUntil ? Math.max(0, (st.boostFlashUntil - nowMs) / 420) : 0;
    const stallAlpha = st.stallFlashUntil ? Math.max(0, (st.stallFlashUntil - nowMs) / 380) : 0;
    const o2Alpha = st.o2FlashUntil ? Math.max(0, (st.o2FlashUntil - nowMs) / 600) : 0;
    const overdrive = spd >= 90 && !st.isStatic;

    ctx.clearRect(0, 0, MAP_W, MAP_H);

    // 1. 背景グラデーション（レア・オーバードライブ対応）
    const bgGrad = ctx.createLinearGradient(0, 0, 0, MAP_H);
    if (st.route && st.route.rarity === 'SUPER_RARE' && !st.isStatic) {
      bgGrad.addColorStop(0, '#f0fdfa');
      bgGrad.addColorStop(1, '#fefce8');
    } else if (st.route && st.route.rarity === 'RARE' && !st.isStatic) {
      bgGrad.addColorStop(0, '#fffbeb');
      bgGrad.addColorStop(1, '#fff7ed');
    } else {
      bgGrad.addColorStop(0, '#fffdf9');
      bgGrad.addColorStop(1, '#f7f2e7');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // スピード集中線（高速走行中またはブースト時）
    if (!st.isStatic && (boostAlpha > 0.05 || overdrive)) {
      const lineAlpha = Math.max(boostAlpha * 0.34, overdrive ? 0.14 : 0);
      ctx.save();
      ctx.strokeStyle = boostAlpha > 0.1 ? 'rgba(245, 158, 11, ' + lineAlpha.toFixed(3) + ')' : 'rgba(239, 68, 68, ' + lineAlpha.toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 14; i++) {
        const yOff = ((i * 37 + nowMs * (0.38 + spd * 0.005)) % (MAP_H + 60)) - 30;
        const side = i % 2 === 0 ? 4 + (i % 3) * 5 : MAP_W - 6 - (i % 3) * 5;
        ctx.beginPath();
        ctx.moveTo(side, yOff);
        ctx.lineTo(side, yOff + 24 + spd * 0.14);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 人体シルエット（やわらかな医療図解風）
    ctx.save();
    ctx.fillStyle = 'rgba(235, 223, 204, 0.36)';
    ctx.strokeStyle = 'rgba(196, 177, 148, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    // 頭部
    ctx.beginPath();
    ctx.ellipse(160, 56, 56, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 胴体
    ctx.beginPath();
    ctx.moveTo(136, 82);
    ctx.quadraticCurveTo(38, 86, 22, 128);
    ctx.lineTo(18, 424);
    ctx.quadraticCurveTo(18, 438, 36, 438);
    ctx.lineTo(284, 438);
    ctx.quadraticCurveTo(302, 438, 302, 424);
    ctx.lineTo(298, 128);
    ctx.quadraticCurveTo(282, 86, 184, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. 上部凡例バー
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.fillRect(0, 0, MAP_W, 24);
    ctx.strokeStyle = '#e7dac7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(MAP_W, 24);
    ctx.stroke();

    ctx.font = '900 9.5px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textBaseline = 'middle';
    // 左：静脈血
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath(); ctx.arc(15, 12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e40af';
    ctx.fillText('静脈血(青)', 23, 12);
    // 中央：リンパ・門脈
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.arc(108, 12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#047857';
    ctx.fillText('リンパ', 116, 12);
    ctx.fillStyle = '#9333ea';
    ctx.beginPath(); ctx.arc(166, 12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b21a8';
    ctx.fillText('肝門脈', 174, 12);
    // 右：動脈血
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(236, 12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.fillText('動脈血(赤)', 244, 12);

    // 4. ベース血管網（未踏の血管もすべて薄く表示）
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    BASE_VESSELS.forEach(function (v) {
      if (v.bridge) {
        ctx.strokeStyle = '#fffdf8';
        ctx.lineWidth = v.w + 4.5;
        strokeFullPolyline(ctx, v.pts);
      }
      ctx.strokeStyle = baseVesselColor(v.type);
      ctx.lineWidth = v.w;
      strokeFullPolyline(ctx, v.pts);
    });
    ctx.restore();

    // 5. 常時流れる微細な血流ドット（体循環・肺循環の向きを視覚化）
    if (!st.isStatic) {
      const flowSpeed = 0.22 + (spd / 120) * 0.52;
      AMBIENT_FLOWS.forEach(function (af) {
        for (let i = 0; i < af.count; i++) {
          const prog = (t * flowSpeed + i / af.count) % 1;
          const p = samplePolyline(af.pts, prog);
          ctx.fillStyle = af.type === 'art' ? 'rgba(239,68,68,0.52)'
            : (af.type === 'ven' ? 'rgba(37,99,235,0.52)'
              : (af.type === 'lymph' ? 'rgba(16,185,129,0.65)' : 'rgba(147,51,234,0.75)'));
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // 6. これまでに巡った全血管（踏破済みハイライト）
    if (st.visitedSegments && st.visitedSegments.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      st.visitedSegments.forEach(function (seg) {
        ctx.strokeStyle = bloodColor(seg.type, false);
        ctx.globalAlpha = st.isStatic ? 0.88 : 0.42;
        ctx.lineWidth = st.isStatic ? 6.5 : 6;
        strokeFullPolyline(ctx, seg.pts);
        ctx.globalAlpha = 1;
      });
      ctx.restore();
    }

    // 7. 現在周回中ルートの予告ガイド（点線マーチング）
    if (!st.isStatic && st.route) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -(nowMs * (0.04 + spd * 0.0008));
      ctx.lineWidth = 3.2;
      if (st.phase === 'pulmonary') {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
        PULM_SEGMENTS.forEach(function (ps, idx) {
          if (idx >= st.pulmStep) strokeFullPolyline(ctx, ps.pts);
        });
      } else {
        ctx.strokeStyle = st.route.color;
        ctx.globalAlpha = 0.65;
        st.route.segments.forEach(function (pts, idx) {
          if (idx >= st.qIdx) strokeFullPolyline(ctx, pts);
        });
      }
      ctx.restore();
    }

    // 8. 今ラップで通過済みのネオン軌跡（ビビッド発光）
    if (!st.isStatic && st.currentLapTrail && st.currentLapTrail.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      st.currentLapTrail.forEach(function (tr) {
        ctx.shadowColor = bloodColor(tr.type, true);
        ctx.shadowBlur = 9;
        ctx.strokeStyle = bloodColor(tr.type, true);
        ctx.lineWidth = 6.2;
        strokeFullPolyline(ctx, tr.pts);
      });
      ctx.restore();
    }

    // 9. 現在アニメーション移動中のセグメント軌跡 + レーサー座標更新
    let racerX = st.racerPos ? st.racerPos.x : 181;
    let racerY = st.racerPos ? st.racerPos.y : 205;
    let racerType = st.racerPos ? st.racerPos.type : 'art';
    let racerAngle = st.racerPos ? st.racerPos.angle : 0;

    if (!st.isStatic && st.travel) {
      const raw = Math.min(1, (nowMs - st.travel.startMs) / st.travel.durMs);
      // easeOutCubic で初速が一気に飛び出すスピード感！
      const eased = 1 - Math.pow(1 - raw, 3);
      const pos = samplePolyline(st.travel.pts, eased);
      racerX = pos.x;
      racerY = pos.y;
      racerType = pos.type;
      racerAngle = pos.angle;

      // 移動中の輝くトレイル
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = st.travel.isBoost ? '#facc15' : bloodColor(racerType, true);
      ctx.shadowBlur = st.travel.isBoost ? 14 : 8;
      ctx.strokeStyle = bloodColor(racerType, true);
      ctx.lineWidth = st.travel.isBoost ? 7.5 : 6;
      strokePartialPolyline(ctx, st.travel.pts, eased);
      ctx.restore();

      if (raw >= 1) {
        commitActiveTravel();
      }
    }

    // 10. 臓器ノード描画（巡った臓器には光彩＋✓バッジ）
    const activeOrgan = (!st.isStatic && st.phase === 'pulmonary')
      ? (st.pulmStep === 3 ? 'lungs' : 'heart')
      : ((!st.isStatic && st.route && st.route.organVisits) ? st.route.organVisits[st.qIdx] : null);

    ORGAN_BOXES.forEach(function (ob) {
      const visited = !!(st.visitedOrgans && st.visitedOrgans[ob.id]);
      const isActive = activeOrgan === ob.id;
      ctx.save();
      if (isActive) {
        ctx.shadowColor = ob.stroke;
        ctx.shadowBlur = 12;
      } else if (visited) {
        ctx.shadowColor = ob.stroke;
        ctx.shadowBlur = 5;
      }
      drawRoundedRect(ctx, ob.x, ob.y, ob.w, ob.h, 9);
      ctx.fillStyle = ob.fill;
      ctx.fill();
      ctx.lineWidth = isActive ? 3 : (visited ? 2.4 : 1.7);
      ctx.strokeStyle = isActive ? '#f59e0b' : ob.stroke;
      ctx.stroke();
      ctx.restore();

      // 肺のO₂ガス交換フラッシュ
      if (ob.id === 'lungs' && o2Alpha > 0.02) {
        ctx.save();
        drawRoundedRect(ctx, ob.x - 3, ob.y - 3, ob.w + 6, ob.h + 6, 11);
        ctx.strokeStyle = 'rgba(239, 68, 68, ' + o2Alpha.toFixed(3) + ')';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      ctx.font = '900 10.8px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ob.text;
      ctx.fillText(ob.label, ob.x + ob.w / 2, ob.y + ob.h / 2 + 0.5);

      // 訪問済みチェックバッジ
      if (visited) {
        const bx = ob.x + ob.w - 3;
        const by = ob.y + 3;
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.font = '900 9px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText('✓', bx, by + 0.5);
      }
    });

    // 11. 心臓（4部屋：右心房・右心室・左心房・左心室をくっきり表示！）
    const hx = 118, hy = 160, hw = 84, hh = 60;
    const heartPulse = !st.isStatic ? (1 + Math.sin(t * (5 + spd * 0.06)) * (st.phase === 'pulmonary' ? 0.04 : 0.018)) : 1;
    ctx.save();
    ctx.translate(hx + hw / 2, hy + hh / 2);
    ctx.scale(heartPulse, heartPulse);
    ctx.translate(-(hx + hw / 2), -(hy + hh / 2));

    const curChamber = (!st.isStatic && st.phase === 'pulmonary' && PULM_SEGMENTS[st.pulmStep])
      ? PULM_SEGMENTS[st.pulmStep].chamber : null;
    const chambers = [
      { key: 'RA', label: '右心房', x: hx, y: hy, w: hw / 2, h: hh / 2, base: '#dbeafe', lit: '#2563eb', text: '#1e3a8a', doneAt: 1 },
      { key: 'RV', label: '右心室', x: hx, y: hy + hh / 2, w: hw / 2, h: hh / 2, base: '#bfdbfe', lit: '#1d4ed8', text: '#1e3a8a', doneAt: 2 },
      { key: 'LA', label: '左心房', x: hx + hw / 2, y: hy, w: hw / 2, h: hh / 2, base: '#fee2e2', lit: '#ef4444', text: '#7f1d1d', doneAt: 6 },
      { key: 'LV', label: '左心室', x: hx + hw / 2, y: hy + hh / 2, w: hw / 2, h: hh / 2, base: '#fecaca', lit: '#dc2626', text: '#7f1d1d', doneAt: 7 }
    ];

    chambers.forEach(function (ch) {
      const isPulmDone = (!st.isStatic && st.phase === 'pulmonary' && st.pulmStep >= ch.doneAt) || (st.lapsCompleted > 0);
      const isNow = curChamber === ch.key;
      ctx.fillStyle = isNow ? '#fde047' : (isPulmDone ? ch.lit : ch.base);
      ctx.fillRect(ch.x, ch.y, ch.w, ch.h);
      ctx.strokeStyle = isNow ? '#d97706' : '#7f1d1d';
      ctx.lineWidth = isNow ? 2.4 : 1.4;
      ctx.strokeRect(ch.x, ch.y, ch.w, ch.h);

      ctx.font = '900 9.8px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isNow ? '#78350f' : (isPulmDone ? '#ffffff' : ch.text);
      ctx.fillText(ch.label, ch.x + ch.w / 2, ch.y + ch.h / 2 + 0.5);
    });

    // 心臓の外枠＆中隔強調
    drawRoundedRect(ctx, hx, hy, hw, hh, 8);
    ctx.strokeStyle = st.phase === 'pulmonary' ? '#ef4444' : '#991b1b';
    ctx.lineWidth = st.phase === 'pulmonary' ? 3 : 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx + hw / 2, hy);
    ctx.lineTo(hx + hw / 2, hy + hh);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();

    // 12. 血管の要点ラベル（白い縁取り付きで重なりなし）
    drawHaloText(ctx, '上大静脈', 38, 108, '900 9px "Hiragino Maru Gothic ProN", sans-serif', '#1d4ed8', 'center');
    drawHaloText(ctx, '下大静脈', 38, 314, '900 9px "Hiragino Maru Gothic ProN", sans-serif', '#1d4ed8', 'center');
    drawHaloText(ctx, '大動脈', 284, 244, '900 9.5px "Hiragino Maru Gothic ProN", sans-serif', '#b91c1c', 'center');
    drawHaloText(ctx, '肺動脈↑', 84, 146, '900 9px "Hiragino Maru Gothic ProN", sans-serif', '#1d4ed8', 'center');
    drawHaloText(ctx, '肺静脈↓', 236, 146, '900 9px "Hiragino Maru Gothic ProN", sans-serif', '#b91c1c', 'center');
    drawHaloText(ctx, '★肝門脈↑', 124, 286, '900 9.2px "Hiragino Maru Gothic ProN", sans-serif', '#7e22ce', 'center');
    drawHaloText(ctx, '肝静脈', 80, 252, '900 8.5px "Hiragino Maru Gothic ProN", sans-serif', '#1d4ed8', 'center');
    drawHaloText(ctx, '腎動脈', 241, 353, '900 8.5px "Hiragino Maru Gothic ProN", sans-serif', '#b91c1c', 'center');
    drawHaloText(ctx, '腎静脈', 80, 353, '900 8.5px "Hiragino Maru Gothic ProN", sans-serif', '#1d4ed8', 'center');
    if ((st.route && st.route.id === 'lymph') || (st.visitedOrgans && st.visitedOrgans.lymph)) {
      drawHaloText(ctx, '鎖骨下静脈', 84, 82, '900 8.5px "Hiragino Maru Gothic ProN", sans-serif', '#047857', 'left');
      drawHaloText(ctx, '胸管↑', 66, 224, '900 8.5px "Hiragino Maru Gothic ProN", sans-serif', '#047857', 'center');
    }

    // 13. スパーク＆現在地レーサー（赤血球レーサー本体）
    if (!st.isStatic) {
      // スパーク描画
      if (st.sparks && st.sparks.length > 0) {
        const alive = [];
        st.sparks.forEach(function (sp) {
          const age = (nowMs - sp.born) / sp.life;
          if (age < 1) {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.vx *= 0.94;
            sp.vy *= 0.94;
            ctx.save();
            ctx.globalAlpha = 1 - age;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r * (1 - age * 0.4), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            alive.push(sp);
          }
        });
        st.sparks = alive;
      }

      // レーダー波紋（現在地をひと目で把握！）
      const wave = (t * 2.2) % 1;
      ctx.save();
      ctx.strokeStyle = bloodColor(racerType, true);
      ctx.globalAlpha = (1 - wave) * 0.72;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(racerX, racerY, 10 + wave * 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 赤血球レーサー本体（進行方向へ向くスピードオーラ付き）
      ctx.save();
      ctx.translate(racerX, racerY);
      ctx.shadowColor = overdrive ? '#facc15' : bloodColor(racerType, true);
      ctx.shadowBlur = overdrive ? 14 : 9;
      // 外リング
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      // 血液型カラーコア（動脈血＝鮮紅色／静脈血＝青／リンパ＝緑／肝門脈＝紫）
      ctx.fillStyle = bloodColor(racerType, true);
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      // 赤血球の中央くぼみ
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.arc(-1.8, -1.8, 3.1, 0, Math.PI * 2);
      ctx.fill();
      // 小さな進行方向矢印チップ
      ctx.rotate(racerAngle);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(8.5, -3.5);
      ctx.lineTo(8.5, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 現在地ラベルピル（下端に常時表示）
      const locText = st.phase === 'pulmonary'
        ? ('🫀 肺循環スプリント：次は「' + (PULMONARY_FINALE[st.pulmStep] || '完走!') + '」')
        : (st.phase === 'lapClear'
          ? '🏁 LAP ' + st.lap + ' 完走！次周回へ加速中！'
          : ('📍 通過中：' + (st.route ? (st.route.nodes[st.qIdx] || '') : '')));
      ctx.save();
      drawRoundedRect(ctx, 8, MAP_H - 22, MAP_W - 16, 18, 9);
      ctx.fillStyle = st.phase === 'pulmonary' ? 'rgba(185, 28, 28, 0.90)' : 'rgba(15, 23, 42, 0.84)';
      ctx.fill();
      ctx.font = '900 10px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffdf8';
      ctx.fillText(locText, MAP_W / 2, MAP_H - 13);
      ctx.restore();

      // フローティング・ポップアップ（BOOST / O₂充填 / 通過！）
      if (st.popups && st.popups.length > 0) {
        const nextPops = [];
        st.popups.forEach(function (pp) {
          const age = (nowMs - pp.born) / pp.life;
          if (age < 1) {
            const py = pp.y - age * 26;
            ctx.save();
            ctx.globalAlpha = age < 0.7 ? 1 : (1 - (age - 0.7) / 0.3);
            drawHaloText(ctx, pp.text, pp.x, py, '900 11.5px "Hiragino Maru Gothic ProN", sans-serif', pp.color, 'center');
            ctx.restore();
            nextPops.push(pp);
          }
        });
        st.popups = nextPops;
      }

      // 失速フラッシュ
      if (stallAlpha > 0.02) {
        ctx.fillStyle = 'rgba(220, 38, 38, ' + (stallAlpha * 0.16).toFixed(3) + ')';
        ctx.fillRect(0, 0, MAP_W, MAP_H);
      }
    }
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(MAP_W * dpr);
    canvas.height = Math.round(MAP_H * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function animLoop(nowMs) {
    if (!race || race.finished) return;
    // 血流スピードをターゲット値へ滑らかに追従
    const targetSpeed = Math.min(126, 42 + race.combo * 14 + (race.phase === 'pulmonary' ? 18 : 0));
    race.speed += (targetSpeed - race.speed) * 0.08;

    const canvas = document.getElementById('raceMapCanvas');
    if (canvas) {
      if (!race.ctx || race.boundCanvas !== canvas) {
        race.ctx = setupCanvas(canvas);
        race.boundCanvas = canvas;
      }
      if (race.ctx) {
        drawCircMap(race.ctx, race, nowMs);
      }
    }

    // 速度メーター＆肺循環ライブストップウォッチ更新
    const spdValEl = document.getElementById('raceSpeedVal');
    const spdTagEl = document.getElementById('raceSpeedTag');
    const spdFillEl = document.getElementById('raceSpeedFill');
    if (spdValEl) spdValEl.textContent = Math.round(race.speed) + ' cm/s';
    if (spdFillEl) spdFillEl.style.width = Math.min(100, Math.round((race.speed / 128) * 100)) + '%';
    if (spdTagEl) {
      const info = getSpeedLabel(race.speed);
      spdTagEl.textContent = info.tag;
      spdTagEl.className = 'race-speed-tag ' + info.cls;
    }

    const shell = document.getElementById('raceShell');
    if (shell) {
      shell.classList.toggle('is-overdrive', race.speed >= 92);
    }

    if (race.phase === 'pulmonary' && race.pulmStartTs > 0) {
      const swEl = document.getElementById('racePulmStopwatch');
      if (swEl) {
        swEl.textContent = ((nowMs - race.pulmStartTs) / 1000).toFixed(2) + '秒';
      }
    }

    race.rafId = requestAnimationFrame(animLoop);
  }

  // ==================== レース開始＆ライフサイクル ====================
  function start() {
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) {
      window.FujimiApp.stopOtherModes('race');
    }
    stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playSceneBgm('race');
    }

    const eff = window.FujimiAvatar ? window.FujimiAvatar.getCombinedBonuses() : {};
    race = {
      timeLeft: BASE_TIME,
      maxTime: BASE_TIME + 15,
      extraSec: eff.erExtraSec || 0,
      coinMult: eff.coinMult || 1,
      score: 0,
      combo: 0,
      maxCombo: 0,
      speed: 42,
      lap: 1,
      lapsCompleted: 0,
      totalCorrect: 0,
      totalAnswered: 0,
      rareVisited: [],
      visitedRouteIds: {},
      completedRouteIds: {},
      visitedSegments: [],
      visitedSegKeys: {},
      visitedOrgans: { heart: 1 },
      currentLapTrail: [],
      racerPos: { x: 181, y: 205, type: 'art', angle: 0 },
      travel: null,
      popups: [],
      sparks: [],
      boostFlashUntil: 0,
      stallFlashUntil: 0,
      o2FlashUntil: 0,
      bestFinaleSec: null,
      phase: 'countdown', // 'countdown' | 'systemic' | 'pulmonary' | 'lapClear'
      countdownVal: 3,
      route: null,
      prevRouteId: null,
      lapQs: [],
      qIdx: 0,
      curChoices: [],
      answered: false,
      lastOk: false,
      pickedIdx: -1,
      lastFeedMsg: '',
      lastFeedOk: true,
      pulmCards: [],
      pulmStep: 0,
      pulmWrongFlash: '',
      pulmStartTs: 0,
      lastFinaleSec: 0,
      lastLapBonus: 0,
      finished: false,
      timerId: null,
      autoNextId: null,
      countdownId: null,
      rafId: null,
      ctx: null,
      boundCanvas: null,
      keyHandler: null
    };

    setupLap(true);
    mountShell();
    updateHud();
    updateRouteHeader();
    updateTourBadges();
    updateActionPanel();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // 60fps ループ開始
    race.rafId = requestAnimationFrame(animLoop);

    // 3 → 2 → 1 → GO!! テンポの良いカウントダウン
    runCountdownStep(3);

    race.timerId = setInterval(function () {
      if (!race || race.finished) return;
      if (race.phase === 'countdown' || race.phase === 'lapClear') return;
      race.timeLeft = Math.max(0, +(race.timeLeft - 0.1).toFixed(1));
      const tEl = document.getElementById('raceTimeText');
      const bar = document.getElementById('raceTimeFill');
      if (tEl) {
        tEl.textContent = race.timeLeft.toFixed(1) + '秒';
        tEl.classList.toggle('is-urgent', race.timeLeft <= 15);
      }
      if (bar) {
        bar.style.width = Math.min(100, (race.timeLeft / race.maxTime) * 100) + '%';
        bar.classList.toggle('is-urgent', race.timeLeft <= 15);
      }
      if (race.timeLeft <= 0) {
        finishRace();
      }
    }, 100);

    race.keyHandler = function (e) {
      if (!race || race.finished) return;
      if (document.querySelector('.modal-backdrop.open')) return;
      if (race.phase === 'systemic') {
        if (!race.answered && ['1', '2', '3', '4'].indexOf(e.key) !== -1) {
          e.preventDefault();
          answerSystemic(parseInt(e.key, 10) - 1);
        } else if (race.answered && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          skipPause();
        }
      }
    };
    window.addEventListener('keydown', race.keyHandler);
  }

  function runCountdownStep(n) {
    if (!race || race.finished) return;
    race.countdownVal = n;
    updateActionPanel();
    if (n > 0) {
      if (window.playTone) window.playTone('raceCount');
      race.countdownId = setTimeout(function () { runCountdownStep(n - 1); }, 340);
    } else {
      if (window.playTone) window.playTone('raceGo');
      race.speed = 68;
      race.boostFlashUntil = performance.now() + 420;
      triggerShellFx('fx-boost');
      spawnBurstSparks(181, 205, '#f59e0b', 16);
      // 左心室から第1チェックポイントへロケット発進！
      launchRacerAlong(race.route.segments[0], 380, true, '🚀 発進！', '#f59e0b');
      race.countdownId = setTimeout(function () {
        if (!race || race.finished) return;
        race.phase = 'systemic';
        updateRouteHeader();
        updateActionPanel();
      }, 260);
    }
  }

  function setupLap(isInitial) {
    const route = pickNextRoute(race.lap, race.rareVisited, race.prevRouteId);
    race.route = route;
    race.prevRouteId = route.id;
    race.visitedRouteIds[route.id] = (race.visitedRouteIds[route.id] || 0) + 1;
    if (route.rarity !== 'NORMAL' && race.rareVisited.indexOf(route.id) === -1) {
      race.rareVisited.push(route.id);
    }
    race.lapQs = buildLapQuestions(route);
    race.qIdx = 0;
    race.lastFeedMsg = '';
    race.lastFeedExtraHtml = '';
    race.currentLapTrail = [];
    race.racerPos = { x: 181, y: 205, type: 'art', angle: 0 };
    if (!isInitial) {
      race.phase = 'systemic';
      launchRacerAlong(route.segments[0], 360, true, 'LAP ' + race.lap + ' 発進！', route.color);
    }
    prepareSystemicQuestion();
  }

  function prepareSystemicQuestion() {
    const q = race.lapQs[race.qIdx];
    race.answered = false;
    race.pickedIdx = -1;
    race.lastOk = false;
    race.curChoices = shuffle(q.choices.map(function (t, i) {
      return { text: t, isCorrect: i === q.answer };
    }));
    const organId = race.route && race.route.organVisits ? race.route.organVisits[race.qIdx] : null;
    if (organId) markOrganVisited(organId);
  }

  function advanceAfterSystemic() {
    if (!race || race.finished || race.phase !== 'systemic') return;
    if (race.autoNextId) {
      clearTimeout(race.autoNextId);
      race.autoNextId = null;
    }
    if (race.qIdx + 1 >= race.lapQs.length) {
      enterPulmonaryFinale();
    } else {
      race.qIdx += 1;
      prepareSystemicQuestion();
      updateRouteHeader();
      updateTourBadges();
      updateActionPanel();
    }
  }

  function skipPause() {
    if (!race || race.finished || race.phase !== 'systemic' || !race.answered) return;
    if (race.timeLeft <= 0) {
      finishRace();
      return;
    }
    advanceAfterSystemic();
  }

  function enterPulmonaryFinale() {
    race.phase = 'pulmonary';
    race.pulmStep = 0;
    race.pulmWrongFlash = '';
    race.pulmCards = shuffle(PULMONARY_FINALE);
    race.pulmStartTs = performance.now();
    // 最後のセグメント（大静脈→右心房）を駆け抜けて右心房に突入！
    if (race.route && race.route.segments[5]) {
      launchRacerAlong(race.route.segments[5], 320, true, '🫀 右心房へ帰還！', '#2563eb');
    }
    if (window.playTone) window.playTone('crit');
    triggerShellFx('fx-boost');
    updateRouteHeader();
    updateActionPanel();
  }

  function answerSystemic(idx) {
    if (!race || race.finished || race.phase !== 'systemic' || race.answered) return;
    const chosen = race.curChoices[idx];
    if (!chosen) return;
    race.answered = true;
    race.pickedIdx = idx;
    race.lastOk = chosen.isCorrect;
    race.totalAnswered += 1;

    const q = race.lapQs[race.qIdx];
    if (window.FujimiApp) {
      window.FujimiApp.state.totalAnswered += 1;
      if (q.dept) window.FujimiApp.recordDeptStat(q.dept, chosen.isCorrect);
    }

    const nextSegIdx = race.qIdx + 1;
    const nextSeg = race.route && race.route.segments[nextSegIdx] ? race.route.segments[nextSegIdx] : null;
    const nextNodeName = race.route && race.route.nodes[nextSegIdx] ? race.route.nodes[nextSegIdx] : '右心房';

    if (chosen.isCorrect) {
      race.totalCorrect += 1;
      race.combo += 1;
      if (race.combo > race.maxCombo) race.maxCombo = race.combo;
      if (window.FujimiApp) window.FujimiApp.state.totalCorrect += 1;

      const pts = Math.round((160 + race.combo * 32) * race.route.mult);
      race.score += pts;
      const addSec = 3 + race.extraSec;
      race.timeLeft = Math.min(race.maxTime, +(race.timeLeft + addSec).toFixed(1));
      race.speed = Math.min(132, race.speed + 24);
      race.boostFlashUntil = performance.now() + 420;
      race.lastFeedOk = true;
      race.lastFeedMsg = '⚡ BOOST +' + pts + 'pt（+' + addSec + '秒） ' + q.explain;

      if (window.FujimiAudio && window.FujimiAudio.playRaceBoost) {
        window.FujimiAudio.playRaceBoost(race.combo);
      } else if (window.playTone) {
        window.playTone('ok');
      }
      triggerShellFx('fx-boost');

      if (nextSeg) {
        const organNext = race.route.organVisits ? race.route.organVisits[nextSegIdx] : null;
        if (organNext) markOrganVisited(organNext);
        launchRacerAlong(nextSeg, 330, true, '⚡ ' + nextNodeName + ' +' + addSec + 's', '#f59e0b');
        const end = nextSeg[nextSeg.length - 1];
        spawnBurstSparks(end[0], end[1], '#f59e0b', 12);
      }
    } else {
      race.combo = 0;
      race.timeLeft = Math.max(0, +(race.timeLeft - 4).toFixed(1));
      race.speed = 22;
      race.stallFlashUntil = performance.now() + 380;
      race.lastFeedOk = false;
      race.lastFeedMsg = '❌ 失速 -4.0秒：' + q.explain;

      if (window.playTone) window.playTone('raceStall');
      triggerShellFx('fx-stall');

      if (nextSeg) {
        launchRacerAlong(nextSeg, 560, false, '⚠️ 失速 -4秒', '#dc2626');
      }
    }

    const raceWrongHtml = window.FujimiWrongReasons
      ? window.FujimiWrongReasons.renderBreakdownHTML(race.curChoices.map(function (c, i) {
          return { label: String(i + 1), text: c.text, isCorrect: c.isCorrect, isPicked: i === idx };
        }), { qId: q.id, compact: true })
      : '';
    race.lastFeedExtraHtml = raceWrongHtml;

    updateHud();
    updateTourBadges();
    updateActionPanel();

    if (race.timeLeft <= 0) {
      race.autoNextId = setTimeout(function () { finishRace(); }, 520);
      return;
    }
    const delay = chosen.isCorrect ? 420 : 1150;
    race.autoNextId = setTimeout(function () {
      advanceAfterSystemic();
    }, delay);
  }

  function tapPulmonaryPiece(label) {
    if (!race || race.finished || race.phase !== 'pulmonary') return;
    const expected = PULMONARY_FINALE[race.pulmStep];
    if (label === expected) {
      const segInfo = PULM_SEGMENTS[race.pulmStep];
      race.pulmStep += 1;
      race.pulmWrongFlash = '';
      race.speed = Math.min(134, race.speed + 14);
      race.boostFlashUntil = performance.now() + 300;

      if (segInfo) {
        if (segInfo.organ) markOrganVisited(segInfo.organ);
        if (segInfo.o2Flash) race.o2FlashUntil = performance.now() + 620;
        const end = segInfo.pts[segInfo.pts.length - 1];
        launchRacerAlong(segInfo.pts, 210, true, segInfo.pop, segInfo.o2Flash ? '#ef4444' : '#0284c7');
        spawnBurstSparks(end[0], end[1], segInfo.o2Flash ? '#ef4444' : '#38bdf8', segInfo.o2Flash ? 16 : 9);
      }

      if (window.FujimiAudio && window.FujimiAudio.playRaceSprintNote) {
        window.FujimiAudio.playRaceSprintNote(race.pulmStep);
      } else if (window.playTone) {
        window.playTone(race.pulmStep >= PULMONARY_FINALE.length ? 'lap' : 'pip');
      }

      if (race.pulmStep >= PULMONARY_FINALE.length) {
        const elapsedSec = +((performance.now() - race.pulmStartTs) / 1000).toFixed(2);
        race.lastFinaleSec = elapsedSec;
        if (race.bestFinaleSec === null || elapsedSec < race.bestFinaleSec) {
          race.bestFinaleSec = elapsedSec;
        }
        const speedBonus = Math.max(120, Math.round((12 - Math.min(10, elapsedSec)) * 85));
        const lapBonus = Math.round((1000 + speedBonus) * race.route.mult);
        race.score += lapBonus;
        race.lapsCompleted += 1;
        race.combo += 2;
        if (race.combo > race.maxCombo) race.maxCombo = race.combo;
        race.timeLeft = Math.min(race.maxTime, +(race.timeLeft + 10).toFixed(1));
        race.completedRouteIds[race.route.id] = (race.completedRouteIds[race.route.id] || 0) + 1;
        race.completedRouteIds.pulmonary = (race.completedRouteIds.pulmonary || 0) + 1;
        race.phase = 'lapClear';
        race.lastLapBonus = lapBonus;

        triggerShellFx('fx-lap');
        spawnBurstSparks(181, 205, '#facc15', 22);
        updateHud();
        updateRouteHeader();
        updateTourBadges();
        updateActionPanel();

        race.autoNextId = setTimeout(function () {
          if (!race || race.finished) return;
          race.lap += 1;
          setupLap(false);
          updateHud();
          updateRouteHeader();
          updateTourBadges();
          updateActionPanel();
        }, 1250);
        return;
      }

      updateHud();
      updateTourBadges();
      updateActionPanel();
    } else {
      race.pulmWrongFlash = '× 「' + label + '」じゃないよ！次は「' + (race.pulmStep === 0 ? '右心房' : (PULMONARY_FINALE[race.pulmStep - 1] + 'の次')) + '」！（-2秒）';
      race.timeLeft = Math.max(0, +(race.timeLeft - 2).toFixed(1));
      race.combo = 0;
      race.speed = Math.max(26, race.speed - 25);
      race.stallFlashUntil = performance.now() + 320;
      if (window.playTone) window.playTone('raceStall');
      triggerShellFx('fx-stall');
      updateHud();
      updateActionPanel();
      if (race.timeLeft <= 0) finishRace();
    }
  }

  // ==================== DOM マウント＆差分更新（チラつきゼロ！） ====================
  function mountShell() {
    const app = document.getElementById('app');
    if (!app) return;

    app.innerHTML = ''
      + '<div class="chart-card race-shell" id="raceShell">'
      + '<div class="quiz-header" style="margin-bottom:8px;">'
      + '<div>'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--coral-dark);">🏎️ リアルタイム人体循環サーキット ＋ 肺循環7連スプリント</div>'
      + '<div style="font-size:18px;font-weight:900;color:var(--ink);">🫀 血液循環レース</div>'
      + '</div>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'

      // 速度計つきハイスピードHUD
      + '<div class="race-hud-strip" id="raceHud"></div>'
      + '<div class="hp-track" style="margin:6px 0 10px;height:10px;"><div class="hp-fill-timer" id="raceTimeFill" style="width:100%;"></div></div>'

      // 2カラム・レイアウト（左：人体血液循環ライブマップ／右：ルート＆ハイスピード操作）
      + '<div class="race-play-grid">'
      + '<div class="race-map-col">'
      + '<div class="race-map-frame">'
      + '<canvas id="raceMapCanvas" aria-label="人体の血液循環ライブマップ"></canvas>'
      + '</div>'
      + '<div class="race-tour-panel">'
      + '<div class="race-tour-title">🗺️ 今回巡った循環ルート（リアルタイム記録）</div>'
      + '<div class="race-tour-chips" id="raceTourChips"></div>'
      + '</div>'
      + '</div>'

      + '<div class="race-right-col">'
      + '<div class="race-route-card" id="raceRouteHead"></div>'
      + '<div id="raceActionPanel"></div>'
      + '<div class="race-mini-feed" id="raceMiniFeed" style="display:none;"></div>'
      + '</div>'
      + '</div>'
      + '</div>';
  }

  function updateHud() {
    if (!race) return;
    const hud = document.getElementById('raceHud');
    if (!hud) return;
    const spdInfo = getSpeedLabel(race.speed);
    hud.innerHTML = ''
      + '<div class="race-hud-item">🏁 <strong>LAP ' + race.lap + '</strong><span class="race-hud-sub">(' + race.lapsCompleted + '周済)</span></div>'
      + '<div class="race-hud-item">⏱ <strong id="raceTimeText" class="' + (race.timeLeft <= 15 ? 'is-urgent' : '') + '">' + race.timeLeft.toFixed(1) + '秒</strong></div>'
      + '<div class="race-speed-box">'
      + '<span id="raceSpeedTag" class="race-speed-tag ' + spdInfo.cls + '">' + spdInfo.tag + '</span>'
      + '<strong id="raceSpeedVal" class="race-speed-val">' + Math.round(race.speed) + ' cm/s</strong>'
      + '<div class="race-speed-bar"><div id="raceSpeedFill" class="race-speed-fill" style="width:' + Math.min(100, Math.round((race.speed / 128) * 100)) + '%;"></div></div>'
      + '</div>'
      + '<div class="race-hud-item">⭐ <strong style="color:var(--oak-dark);">' + race.score.toLocaleString() + '</strong> pt</div>'
      + '<div class="race-hud-item ' + (race.combo >= 3 ? 'is-hot-combo' : '') + '">🔥 <strong>' + race.combo + '</strong> COMBO</div>';

    const bar = document.getElementById('raceTimeFill');
    if (bar) {
      bar.style.width = Math.min(100, (race.timeLeft / race.maxTime) * 100) + '%';
      bar.classList.toggle('is-urgent', race.timeLeft <= 15);
    }
  }

  function updateRouteHeader() {
    if (!race || !race.route) return;
    const box = document.getElementById('raceRouteHead');
    if (!box) return;
    const r = race.route;
    const isRare = r.rarity !== 'NORMAL';
    box.className = 'race-route-card ' + (isRare ? 'is-rare-banner' : '');

    const rarityBadge = r.rarity === 'SUPER_RARE'
      ? '<span class="race-rare-badge is-super">👑 SUPER RARE ×2.5</span>'
      : (r.rarity === 'RARE' ? '<span class="race-rare-badge is-rare">✨ RARE ×2.0</span>' : '<span class="q-pill">通常 ×' + r.mult.toFixed(1) + '</span>');

    const step = race.phase === 'systemic' || race.phase === 'countdown' ? race.qIdx : 5;
    const nodesHtml = r.nodes.concat(['🫀肺循環7連']).map(function (label, i) {
      const done = i < step || race.phase === 'lapClear';
      const active = i === step && race.phase !== 'lapClear';
      const cls = done ? 'is-done' : (active ? 'is-now' : '');
      return '<span class="race-cp-pill ' + cls + '">' + (done ? '✓' : (active ? '▶' : (i + 1))) + ' ' + esc(label) + '</span>';
    }).join('<span class="race-cp-sep">›</span>');

    box.innerHTML = ''
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px;">'
      + '<span style="font-size:14.5px;font-weight:900;color:' + r.color + ';">' + esc(r.name) + '</span>'
      + rarityBadge
      + '</div>'
      + '<div class="race-cp-strip">' + nodesHtml + '</div>';
  }

  function updateTourBadges() {
    if (!race) return;
    const el = document.getElementById('raceTourChips');
    if (!el) return;
    const list = ROUTES.map(function (r) {
      const doneCnt = race.completedRouteIds[r.id] || 0;
      const inNow = race.route && race.route.id === r.id && race.phase !== 'lapClear';
      const visited = (race.visitedRouteIds[r.id] || 0) > 0;
      const cls = doneCnt > 0 ? 'is-cleared' : (inNow ? 'is-active' : (visited ? 'is-seen' : ''));
      const mark = doneCnt > 0 ? ('✓' + (doneCnt > 1 ? '×' + doneCnt : '')) : (inNow ? '▶' : '');
      return '<span class="race-tour-chip ' + cls + '">' + mark + ' ' + esc(r.shortName) + '</span>';
    });
    const pulmCnt = race.completedRouteIds.pulmonary || 0;
    const pulmCls = pulmCnt > 0 ? 'is-cleared' : (race.phase === 'pulmonary' ? 'is-active' : '');
    list.push('<span class="race-tour-chip ' + pulmCls + '">' + (pulmCnt > 0 ? ('✓' + (pulmCnt > 1 ? '×' + pulmCnt : '')) : (race.phase === 'pulmonary' ? '▶' : '')) + ' 🫀 肺循環</span>');
    el.innerHTML = list.join('');
  }

  function updateActionPanel() {
    if (!race) return;
    const panel = document.getElementById('raceActionPanel');
    const feed = document.getElementById('raceMiniFeed');
    if (!panel) return;

    if (feed) {
      if (race.lastFeedMsg && race.phase === 'systemic') {
        feed.style.display = 'block';
        feed.className = 'race-mini-feed ' + (race.lastFeedOk ? 'is-ok' : 'is-ng');
        feed.innerHTML = '<div>' + esc(race.lastFeedMsg) + '</div>' + (race.lastFeedExtraHtml || '');
      } else {
        feed.style.display = 'none';
      }
    }

    if (race.phase === 'countdown') {
      const val = race.countdownVal;
      const label = val > 0 ? String(val) : 'GO!!';
      const sub = val > 0 ? '左心室から全身へ発進準備…！' : '大動脈へフルスロットル！！';
      panel.innerHTML = ''
        + '<div class="race-countdown-box">'
        + '<div class="race-lights-row">'
        + '<span class="race-light ' + (val <= 3 && val > 0 ? 'is-red' : 'is-go') + '"></span>'
        + '<span class="race-light ' + (val <= 2 && val > 0 ? 'is-amber' : (val === 0 ? 'is-go' : '')) + '"></span>'
        + '<span class="race-light ' + (val <= 1 && val > 0 ? 'is-green' : (val === 0 ? 'is-go' : '')) + '"></span>'
        + '</div>'
        + '<div class="race-countdown-num ' + (val === 0 ? 'is-go' : '') + '">' + label + '</div>'
        + '<div style="font-size:13px;font-weight:900;color:var(--ink-soft);">' + sub + '</div>'
        + '</div>';
      return;
    }

    if (race.phase === 'lapClear') {
      panel.innerHTML = ''
        + '<div class="race-lap-clear race-slide-in">'
        + '<div style="font-size:40px;line-height:1;">🏁</div>'
        + '<h2 style="margin:4px 0;font-size:23px;font-weight:900;color:#b45309;">LAP ' + race.lap + ' 完走!!</h2>'
        + '<div style="font-size:13.5px;font-weight:900;color:var(--ink);">肺循環7パーツ最速タイム：<strong>' + race.lastFinaleSec.toFixed(2) + '秒</strong></div>'
        + '<div style="margin-top:8px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">'
        + '<span class="combo-pill">⭐ +' + (race.lastLapBonus || 1000).toLocaleString() + ' pt</span>'
        + '<span class="coin-pill">⏱ タイム +10.0秒！</span>'
        + '</div>'
        + '<div style="font-size:12px;font-weight:800;color:var(--ink-soft);margin-top:8px;">次の循環ルートへ高速突入中…</div>'
        + '</div>';
      return;
    }

    if (race.phase === 'pulmonary') {
      const slotsHtml = PULMONARY_FINALE.map(function (name, i) {
        const filled = i < race.pulmStep;
        const isCurrent = i === race.pulmStep;
        const cls = filled ? 'pulm-slot is-done' : (isCurrent ? 'pulm-slot is-next' : 'pulm-slot');
        return '<span class="' + cls + '">' + (filled ? esc(name) : (isCurrent ? '？(次)' : (i + 1))) + '</span>'
          + (i < PULMONARY_FINALE.length - 1 ? '<span class="pulm-arrow">⇨</span>' : '');
      }).join('');

      const btnsHtml = race.pulmCards.map(function (label) {
        const usedIdx = PULMONARY_FINALE.indexOf(label);
        const alreadyDone = usedIdx < race.pulmStep;
        return '<button type="button" class="pulm-piece-btn ' + (alreadyDone ? 'is-used' : '') + '" '
          + (alreadyDone
            ? 'disabled'
            : 'onpointerdown="event.preventDefault();FujimiRace.tapPulmonaryPiece(\'' + label + '\')" onclick="return false;"') + '>'
          + esc(label)
          + '</button>';
      }).join('');

      const liveSec = race.pulmStartTs ? ((performance.now() - race.pulmStartTs) / 1000).toFixed(2) : '0.00';
      panel.innerHTML = ''
        + '<div class="pulm-finale-box">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">'
        + '<div class="pulm-finale-head" style="margin:0;text-align:left;">🫀 肺循環7連スプリント！</div>'
        + '<span class="race-stopwatch-pill">⚡ <strong id="racePulmStopwatch">' + liveSec + '秒</strong></span>'
        + '</div>'
        + '<div style="font-size:12px;font-weight:800;color:var(--ink-soft);margin-bottom:8px;">右心房 → 左心室まで最速タップ！左マップの心臓＆肺もリアルタイム連動（完走で <strong>+10秒</strong>）</div>'
        + '<div class="pulm-chain-bar">' + slotsHtml + '</div>'
        + (race.pulmWrongFlash ? '<div class="pulm-wrong-msg">' + esc(race.pulmWrongFlash) + '</div>' : '')
        + '<div class="pulm-piece-grid">' + btnsHtml + '</div>'
        + '</div>';
      return;
    }

    // 体循環クイズ（高速スライドイン）
    const r = race.route;
    const q = race.lapQs[race.qIdx];
    const letters = ['1', '2', '3', '4'];
    const choicesHtml = race.curChoices.map(function (c, i) {
      let cls = 'choice-btn race-choice-btn';
      let mark = '';
      if (race.answered) {
        if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:17px;">⚡</span>'; }
        else if (race.pickedIdx === i) { cls += ' wrong'; mark = '<span style="font-size:17px;">❌</span>'; }
        else cls += ' dimmed';
      }
      return '<button type="button" class="' + cls + '" '
        + (race.answered ? 'disabled' : 'onclick="FujimiRace.answerSystemic(' + i + ')"') + '>'
        + '<span class="choice-letter">' + letters[i] + '</span>'
        + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
    }).join('');

    const wrongSkipBar = (race.answered && !race.lastOk)
      ? '<div style="margin-top:8px;display:flex;justify-content:flex-end;">'
        + '<button type="button" class="btn btn-cream btn-sm" onclick="FujimiRace.skipPause()">すぐ次へ進む ▶</button>'
        + '</div>'
      : '';

    panel.innerHTML = ''
      + '<div class="race-quiz-card ' + (!race.answered ? 'race-slide-in' : '') + '">'
      + '<div class="q-badge-row" style="margin-bottom:6px;">'
      + '<span class="q-pill">CP ' + (race.qIdx + 1) + ' / 5</span>'
      + '<span class="q-pill" style="background:' + r.bg + ';color:' + r.color + ';border-color:' + r.color + ';">📍 ' + esc(r.nodes[race.qIdx] || '') + ' 通過中</span>'
      + (race.combo >= 2 ? '<span class="combo-pill" style="font-size:11px;padding:2px 8px;">⚡ 加速倍率 UP!</span>' : '')
      + '</div>'
      + '<h2 class="q-text" style="font-size:15.5px;margin-bottom:10px;">' + esc(q.q) + '</h2>'
      + '<div class="stack-sm">' + choicesHtml + '</div>'
      + wrongSkipBar
      + '</div>';
  }

  // ==================== 結果発表（踏破した人体循環マップ付き！） ====================
  function finishRace() {
    if (!race || race.finished) return;
    race.finished = true;
    commitActiveTravel();

    const finalScore = race.score;
    const laps = race.lapsCompleted;
    const ok = race.totalCorrect;
    const all = race.totalAnswered;
    const maxCombo = race.maxCombo;
    const bestFinale = race.bestFinaleSec;
    const rareIds = race.rareVisited.slice();
    const coinMult = race.coinMult || 1;
    const visitedSegmentsCopy = race.visitedSegments.slice();
    const visitedOrgansCopy = Object.assign({}, race.visitedOrgans);
    const completedRoutesCopy = Object.assign({}, race.completedRouteIds);
    const visitedRoutesCopy = Object.assign({}, race.visitedRouteIds);
    stop();

    const state = window.FujimiApp.state;
    const coinGain = Math.round(Math.min(260, Math.max(30, Math.floor(finalScore / 55) + laps * 25)) * coinMult);
    state.coins = (state.coins || 0) + coinGain;
    const isNewRecord = finalScore > (state.raceBestScore || 0);
    if (isNewRecord) state.raceBestScore = finalScore;
    if (laps > (state.raceBestLaps || 0)) state.raceBestLaps = laps;

    const rank = (laps >= 3 || finalScore >= 7500) ? 'S'
      : ((laps >= 2 || finalScore >= 4500) ? 'A' : ((laps >= 1 || finalScore >= 2000) ? 'B' : 'C'));

    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'race',
        title: '🫀 血液循環レース',
        detail: finalScore.toLocaleString() + ' pt（' + laps + '周完走・正解' + ok + '/' + all + '）',
        rank: rank,
        coins: coinGain
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone('fanfare');

    const rareNames = rareIds.map(function (id) {
      const f = ROUTES.find(function (r) { return r.id === id; });
      return f ? f.name : id;
    });

    const routeSummaryChips = ROUTES.map(function (r) {
      const cleared = completedRoutesCopy[r.id] || 0;
      const seen = visitedRoutesCopy[r.id] || 0;
      const cls = cleared > 0 ? 'is-cleared' : (seen > 0 ? 'is-seen' : '');
      const label = cleared > 0 ? ('✓ ' + r.shortName + '（' + cleared + '周）') : (seen > 0 ? ('▶ ' + r.shortName + '（走行中）') : r.shortName);
      return '<span class="race-tour-chip ' + cls + '">' + esc(label) + '</span>';
    }).join('');

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="result-hero">'
      + '<div style="font-size:13px;font-weight:900;color:var(--coral-dark);">🏁 血液循環レース 結果発表</div>'
      + '<div class="race-result-layout">'
      + '<div class="race-result-map-col">'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--oak-dark);margin-bottom:5px;">🗺️ あなたが今回巡った人体血液循環マップ</div>'
      + '<div class="race-map-frame" style="max-width:270px;margin:0 auto;">'
      + '<canvas id="raceResultMapCanvas"></canvas>'
      + '</div>'
      + '</div>'
      + '<div class="race-result-info-col">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(rank === 'S' || rank === 'A' ? 'celebrate' : 'happy', 112) + '</div>'
      + '<div style="display:inline-flex;align-items:center;gap:12px;margin:6px 0;">'
      + '<span class="rank-badge rank-' + rank + '" style="width:52px;height:52px;font-size:26px;">' + rank + '</span>'
      + '<span class="result-score" style="margin:0;">' + finalScore.toLocaleString() + ' <span style="font-size:16px;">pt</span></span>'
      + '</div>'
      + (isNewRecord ? '<div style="margin-bottom:6px;"><span class="combo-pill">🏆 自己ベスト更新！</span></div>' : '')
      + '<div style="font-size:13.5px;font-weight:800;color:var(--ink-soft);">完走ラップ：<strong>' + laps + ' 周</strong> ／ 正解：' + ok + ' / ' + all + ' 問 ／ 最大コンボ：' + maxCombo + '</div>'
      + (bestFinale !== null ? '<div style="font-size:12.5px;font-weight:900;color:var(--sky-dark);margin-top:4px;">⚡ 肺循環7パーツ最速タイム：' + bestFinale.toFixed(2) + ' 秒</div>' : '')
      + '<div class="race-tour-chips" style="justify-content:center;margin-top:10px;">' + routeSummaryChips + '</div>'
      + (rareNames.length > 0
        ? '<div class="explain-box ok" style="margin:10px auto;text-align:left;">'
          + '<div class="explain-head">✨ 踏破したレアルート！</div>'
          + '<div class="explain-body">' + rareNames.map(esc).join(' ／ ') + '</div>'
          + '</div>'
        : '')
      + '<div class="memo-box" style="margin:10px auto;text-align:left;">🫀 <strong>お決まり復習：</strong>右心房 ⇨ 右心室 ⇨ 肺動脈(静脈血) ⇨ 肺 ⇨ 肺静脈(動脈血) ⇨ 左心房 ⇨ 左心室！</div>'
      + '<div style="margin:10px 0;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
      + '<span class="coin-pill">🪙 獲得コイン：+' + coinGain + ' HM</span>'
      + '<span class="coin-pill" style="background:var(--mint-light);border-color:var(--mint);color:var(--mint-dark);">🩺 所持：' + state.coins + ' HM</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:12px;">'
      + '<button class="btn btn-coral btn-lg" onclick="FujimiRace.start()">🔄 もう1レース走る！</button>'
      + '<button class="btn btn-amber btn-lg" onclick="FujimiGacha.open()">🎰 ガチャ</button>'
      + '<button class="btn btn-cream" onclick="goLobby()">病院ロビーへ戻る</button>'
      + '</div>'
      + '</div>'
      + '</div>'
      + '</div></div>';

    // 結果画面に最終踏破マップを描画
    const resCanvas = document.getElementById('raceResultMapCanvas');
    if (resCanvas) {
      const ctx = setupCanvas(resCanvas);
      if (ctx) {
        drawCircMap(ctx, {
          isStatic: true,
          lapsCompleted: laps,
          visitedSegments: visitedSegmentsCopy,
          visitedOrgans: visitedOrgansCopy,
          speed: 42
        }, performance.now());
      }
    }
  }

  window.FujimiRace = {
    start: start,
    stop: stop,
    isActive: isActive,
    answerSystemic: answerSystemic,
    tapPulmonaryPiece: tapPulmonaryPiece,
    skipPause: skipPause
  };
})();
