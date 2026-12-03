// ============================================================================
// 実習生マイアバター（ふじじか先生風・絵本タッチSVGレイヤー合成）＆ ホメオスタシス医療装備24種
// ============================================================================
(function () {
  'use strict';

  const SLOT_META = [
    { key: 'head', label: 'あたま', icon: '👒' },
    { key: 'coat', label: 'いしょう', icon: '🥼' },
    { key: 'neck', label: 'くび・むね', icon: '🩺' },
    { key: 'hand', label: 'ての道具', icon: '🩸' },
    { key: 'aura', label: 'オーラ', icon: '✨' }
  ];

  const EAR_COLORS = [
    { id: 'pink',     name: 'コーラルピンク', fill: '#eb7f95', light: '#f6a8b7' },
    { id: 'mint',     name: 'ミントグリーン', fill: '#64c2a3', light: '#9be0c8' },
    { id: 'sky',      name: 'スカイブルー',   fill: '#6aaae0', light: '#9ed0f5' },
    { id: 'honey',    name: 'ハニーゴールド', fill: '#e8b048', light: '#f7d282' },
    { id: 'lavender', name: 'ラベンダー',     fill: '#a68cd6', light: '#cbb8ee' }
  ];

  const FACE_MOODS = [
    { id: 'smile',   name: 'にっこり' },
    { id: 'sparkle', name: 'きらきら' },
    { id: 'focus',   name: 'きりっ' }
  ];

  // 全24種類のホメオスタシス看護・医療ギア（各アイテムに見た目＋実用ボーナス付き）
  const DOCTOR_GEARS = [
    // --- あたま（5種） ---
    {
      id: 'eq_head_cap', slot: 'head', rarity: 'N', weight: 16, starter: false,
      name: 'ナースキャップ', desc: '清潔な白のナースキャップ。富士見病院看護実習のあこがれ！',
      skillDesc: '正解ごとの獲得コイン +3 HM',
      effect: { bonusCoinPerHit: 3 }
    },
    {
      id: 'eq_head_loupe', slot: 'head', rarity: 'R', weight: 11,
      name: '循環器ヘッドルーペ', desc: '微細な毛細血管や糸球体の構造も見逃さない精密ルーペ！',
      skillDesc: 'バトル攻撃ダメージ +10%',
      effect: { dmgMultAdd: 0.10 }
    },
    {
      id: 'eq_head_o2visor', slot: 'head', rarity: 'R', weight: 10,
      name: '酸素パルス・バイザー', desc: '動脈血酸素飽和度と解離曲線を視界に映し出す近未来バイザー！',
      skillDesc: 'ふじじかヒント回数 +1',
      effect: { extraHint: 1 }
    },
    {
      id: 'eq_head_surg', slot: 'head', rarity: 'SR', weight: 6,
      name: 'サージカルキャップ＆マスク', desc: '心臓血管オペ室の完全防備セット！安定した処置をサポート。',
      skillDesc: '不正解時のバイタル減少を1回無効化',
      effect: { shieldCount: 1 }
    },
    {
      id: 'eq_head_crown', slot: 'head', rarity: 'SSR', weight: 2,
      name: '名誉ホメオスタシス王冠', desc: '体内環境を極めた実習生の証。赤青の血管宝石が輝く黄金王冠！',
      skillDesc: 'バイタル上限 +1 ＆ 全ダメージ +15%',
      effect: { extraMaxHeart: 1, dmgMultAdd: 0.15 }
    },

    // --- いしょう（5種） ---
    {
      id: 'eq_coat_intern', slot: 'coat', rarity: 'N', weight: 14, starter: true,
      name: '実習生の白衣（赤ネクタイ）', desc: 'ふじじか先生とおそろいの真っ白な白衣と赤いネクタイ！',
      skillDesc: '正解ごとの獲得コイン +2 HM',
      effect: { bonusCoinPerHit: 2 }
    },
    {
      id: 'eq_coat_scrub_crimson', slot: 'coat', rarity: 'R', weight: 11,
      name: '循環器クリムゾン・スクラブ', desc: '鮮紅色の動脈血をイメージした動きやすい循環器チーム専用スクラブ。',
      skillDesc: '循環レース正解ボーナス +1秒',
      effect: { erExtraSec: 1 }
    },
    {
      id: 'eq_coat_scrub_aqua', slot: 'coat', rarity: 'R', weight: 10,
      name: '腎臓アクア・スクラブ', desc: '清らかなろ過と体液バランスを象徴するアクアブルーの腎臓内科スクラブ。',
      skillDesc: '緊急回復スキル回数 +1',
      effect: { extraHeal: 1 }
    },
    {
      id: 'eq_coat_chief', slot: 'coat', rarity: 'SR', weight: 6,
      name: '主任指導医の金ボタン白衣', desc: '襟元にゴールドラインが入った威厳あるロング白衣！',
      skillDesc: 'フィーバー攻撃 +20% ＆ 獲得コイン +15%',
      effect: { critDmgAdd: 0.20, coinMultAdd: 0.15 }
    },
    {
      id: 'eq_coat_royal', slot: 'coat', rarity: 'SSR', weight: 2,
      name: 'ホメオスタシス星屑マント白衣', desc: '心臓・腎臓・血流の星紋章がきらめく伝説のドクターコート！',
      skillDesc: '全ダメージ +20% ＆ コイン +25% ＆ ノヴァ蓄積UP',
      effect: { dmgMultAdd: 0.20, coinMultAdd: 0.25, patrolBurstAdd: 0.35 }
    },

    // --- くび・むね（5種） ---
    {
      id: 'eq_neck_steth', slot: 'neck', rarity: 'N', weight: 14, starter: true,
      name: 'クラシック聴診器', desc: '「ドックン」と響く房室弁・半月弁の心音を聞き分ける相棒。',
      skillDesc: 'バトル攻撃ダメージ +5%',
      effect: { dmgMultAdd: 0.05 }
    },
    {
      id: 'eq_neck_badge', slot: 'neck', rarity: 'R', weight: 11,
      name: '富士見中高附属病院・実習生IDカード', desc: '顔写真入りのネームストラップ。循環器・腎臓検査室も自由に出入り！',
      skillDesc: '50:50スキャン回数 +1',
      effect: { extraFifty: 1 }
    },
    {
      id: 'eq_neck_oximeter', slot: 'neck', rarity: 'R', weight: 10,
      name: 'パルスオキシメーター(SpO₂計)', desc: '指先をはさむだけで酸素ヘモグロビンの割合を測れる優れもの！',
      skillDesc: '正解ごとの獲得コイン +5 HM',
      effect: { bonusCoinPerHit: 5 }
    },
    {
      id: 'eq_neck_gold', slot: 'neck', rarity: 'SR', weight: 6,
      name: '黄金のダブル聴診器', desc: '熟練の循環器専門医だけが持つゴールド仕上げの逸品！',
      skillDesc: '2コンボからFEVER発動 ＆ ダメージ +12%',
      effect: { feverThreshold: 2, dmgMultAdd: 0.12 }
    },
    {
      id: 'eq_neck_crystal', slot: 'neck', rarity: 'SSR', weight: 2,
      name: '刺激伝導クリスタル聴診器', desc: '洞房結節のリズムと共鳴して虹色に輝く結晶チェストピース！',
      skillDesc: '防御バリア +1 ＆ ヒント +1 ＆ コイン +20%',
      effect: { shieldCount: 1, extraHint: 1, coinMultAdd: 0.20 }
    },

    // --- ての道具（6種） ---
    {
      id: 'eq_hand_clip', slot: 'hand', rarity: 'N', weight: 15, starter: true,
      name: '木製カルテバインダー', desc: '温かみのあるオーク材のカルテ。ふじじか先生とおそろい！',
      skillDesc: '正解ごとの獲得コイン +2 HM',
      effect: { bonusCoinPerHit: 2 }
    },
    {
      id: 'eq_hand_bp', slot: 'hand', rarity: 'N', weight: 15,
      name: 'デジタル血圧計', desc: '左心室から送り出される最高血圧・最低血圧を素早く測定！',
      skillDesc: '血管パトロール移動速度 +12%',
      effect: { patrolSpeedAdd: 0.12 }
    },
    {
      id: 'eq_hand_spitz', slot: 'hand', rarity: 'R', weight: 11,
      name: '採血スピッツ＆遠心チューブ', desc: '血しょう55%と血球45%を鮮やかに分ける検査室の定番チューブ！',
      skillDesc: 'バトル攻撃ダメージ +12%',
      effect: { dmgMultAdd: 0.12 }
    },
    {
      id: 'eq_hand_fibrin', slot: 'hand', rarity: 'R', weight: 10,
      name: 'フィブリン止血キット', desc: 'Ca²⁺とトロンビンの力で傷口を素早くガードする救急止血セット！',
      skillDesc: 'パトロールスコア +15% ＆ コイン +3 HM',
      effect: { patrolScoreAdd: 0.15, bonusCoinPerHit: 3 }
    },
    {
      id: 'eq_hand_calc', slot: 'hand', rarity: 'SR', weight: 6,
      name: '腎クリアランス計算タブレット', desc: 'イヌリン濃縮率・原尿量・再吸収率を一瞬で解析する特注タブレット！',
      skillDesc: '50:50スキャン +1 ＆ フィーバー攻撃 +20%',
      effect: { extraFifty: 1, critDmgAdd: 0.20 }
    },
    {
      id: 'eq_hand_aed', slot: 'hand', rarity: 'SSR', weight: 2,
      name: '救命AED＆酸素ボンベロッド', desc: '心室細動の除細動と高濃度酸素吸入を同時にこなす究極の医療ツール！',
      skillDesc: '全ダメージ +18% ＆ パトロール初期武器Lv+1 ＆ 循環レース +1秒',
      effect: { dmgMultAdd: 0.18, patrolLvBonus: 1, erExtraSec: 1 }
    },

    // --- 背景オーラ（3種） ---
    {
      id: 'eq_aura_sun', slot: 'aura', rarity: 'R', weight: 10,
      name: '陽だまりの木漏れ日', desc: '富士見中高附属病院のアトリウムに差し込む、穏やかな恒常性の光。',
      skillDesc: '正解ごとの獲得コイン +5 HM',
      effect: { bonusCoinPerHit: 5 }
    },
    {
      id: 'eq_aura_circ', slot: 'aura', rarity: 'SR', weight: 6,
      name: '循環する赤青血流リング', desc: '鮮紅色の動脈血と暗赤色の静脈血が∞の軌道を描いて守護する！',
      skillDesc: 'フィーバー攻撃 +20% ＆ パトロールスコア +15%',
      effect: { critDmgAdd: 0.20, patrolScoreAdd: 0.15 }
    },
    {
      id: 'eq_aura_rainbow', slot: 'aura', rarity: 'SSR', weight: 2,
      name: 'ホメオスタシス七色平衡オーラ', desc: '体液・循環・呼吸・腎臓すべてが完全調和した証！まばゆい虹の輝き。',
      skillDesc: 'バイタル上限 +1 ＆ コイン +20% ＆ 全ダメージ +15%',
      effect: { extraMaxHeart: 1, coinMultAdd: 0.20, dmgMultAdd: 0.15 }
    }
  ];

  const MAX_STACK = 10;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getGearById(id) {
    return DOCTOR_GEARS.find(function (g) { return g.id === id; }) || null;
  }

  function getGearCount(gearId) {
    const state = window.FujimiApp ? window.FujimiApp.state : null;
    return Math.min(MAX_STACK, (state && state.gears && state.gears[gearId]) ? Number(state.gears[gearId]) : 0);
  }

  function getCardCount(cardId) {
    const state = window.FujimiApp ? window.FujimiApp.state : null;
    return Math.min(MAX_STACK, (state && state.cards && state.cards[cardId]) ? Number(state.cards[cardId]) : 0);
  }

  function isMasterGear(gearId) {
    return getGearCount(gearId) >= MAX_STACK;
  }

  function isMasterCard(cardId) {
    return getCardCount(cardId) >= MAX_STACK;
  }

  function getMasterDisplayName(item, isMaster) {
    return isMaster ? ('✨ ' + item.name + '【極】') : item.name;
  }

  function getMasterSkillDesc(item, isMaster, kind) {
    if (!isMaster) return item.skillDesc;
    if (kind === 'partner') {
      return item.skillDesc + ' ＋ 👑特別仕様（固有効果UP ＆ 正解コイン+3 HM）';
    }
    return item.skillDesc + ' ＋ 👑特別仕様（固有効果UP ＆ 攻撃+5%・コイン+2 HM）';
  }

  function getDefaultEquipped() {
    return {
      head: null,
      coat: 'eq_coat_intern',
      neck: 'eq_neck_steth',
      hand: 'eq_hand_clip',
      aura: null
    };
  }

  function getDefaultGearsOwned() {
    return {
      eq_coat_intern: 1,
      eq_neck_steth: 1,
      eq_hand_clip: 1
    };
  }

  function getEquippedGears() {
    const state = window.FujimiApp ? window.FujimiApp.state : null;
    const eq = (state && state.equipped) ? state.equipped : getDefaultEquipped();
    const out = {};
    SLOT_META.forEach(function (s) {
      out[s.key] = eq[s.key] ? getGearById(eq[s.key]) : null;
    });
    return out;
  }

  // パートナー + 装備5部位の合算パッシブ効果（10個達成「👑 特別仕様」の強化を反映！）
  function getCombinedBonuses() {
    const partner = window.FujimiApp ? window.FujimiApp.getPartnerCard() : null;
    const pe = (partner && partner.effect) ? partner.effect : {};
    const partnerMaster = !!(partner && isMasterCard(partner.id));
    const eq = getEquippedGears();

    const total = {
      dmgMult: pe.dmgMult || 1.0,
      firstStrikeDmg: pe.firstStrikeDmg || 0,
      critDmgMult: pe.critDmgMult || 1.0,
      coinMult: pe.coinMult || 1.0,
      feverCoinMult: pe.feverCoinMult || 2.0,
      bonusCoinPerHit: pe.bonusCoinPerHit || 0,
      extraMaxHeart: pe.extraMaxHeart || 0,
      shieldCount: pe.shieldCount || 0,
      extraFifty: pe.extraFifty || 0,
      extraHint: pe.extraHint || 0,
      extraHeal: pe.extraHeal || 0,
      feverThreshold: pe.feverThreshold || 3,
      erExtraSec: pe.erExtraSec || 0,
      patrolStartLv: pe.patrolStartLv || 1,
      patrolScoreMult: pe.patrolScoreMult || 1.0,
      patrolSpeedMult: pe.patrolSpeedMult || 1.0,
      patrolBurstRate: pe.patrolBurstRate || 1.0
    };

    if (partnerMaster) {
      total.bonusCoinPerHit += 3;
      if (pe.firstStrikeDmg) total.firstStrikeDmg += 0.15;
      if (pe.shieldCount) total.shieldCount += 1;
      if (pe.bonusCoinPerHit) total.bonusCoinPerHit += 4;
      if (pe.dmgMult) total.dmgMult += 0.15;
      if (pe.extraHint) total.extraHint += 1;
      if (pe.feverThreshold) total.dmgMult += 0.15;
      if (pe.erExtraSec) total.erExtraSec += 1;
      if (pe.patrolScoreMult) total.patrolScoreMult += 0.15;
      if (pe.patrolSpeedMult) total.patrolSpeedMult += 0.10;
      if (pe.extraFifty) total.extraFifty += 1;
      if (pe.feverCoinMult) total.feverCoinMult += 0.5;
      if (pe.critDmgMult) total.critDmgMult += 0.25;
      if (pe.patrolBurstRate) total.patrolBurstRate += 0.30;
      if (pe.coinMult) total.coinMult += 0.15;
    }

    Object.keys(eq).forEach(function (slotKey) {
      const g = eq[slotKey];
      if (!g || !g.effect) return;
      const e = g.effect;
      const isM = isMasterGear(g.id);
      if (e.dmgMultAdd) total.dmgMult += e.dmgMultAdd + (isM ? 0.08 : 0);
      if (e.critDmgAdd) total.critDmgMult += e.critDmgAdd + (isM ? 0.15 : 0);
      if (e.coinMultAdd) total.coinMult += e.coinMultAdd + (isM ? 0.10 : 0);
      if (e.bonusCoinPerHit) total.bonusCoinPerHit += e.bonusCoinPerHit + (isM ? 3 : 0);
      if (e.extraMaxHeart) {
        total.extraMaxHeart += e.extraMaxHeart;
        if (isM) total.dmgMult += 0.10;
      }
      if (e.shieldCount) total.shieldCount += e.shieldCount + (isM ? 1 : 0);
      if (e.extraFifty) total.extraFifty += e.extraFifty + (isM ? 1 : 0);
      if (e.extraHint) total.extraHint += e.extraHint + (isM ? 1 : 0);
      if (e.extraHeal) total.extraHeal += e.extraHeal + (isM ? 1 : 0);
      if (e.feverThreshold && e.feverThreshold < total.feverThreshold) total.feverThreshold = e.feverThreshold;
      if (e.erExtraSec) total.erExtraSec += e.erExtraSec + (isM ? 1 : 0);
      if (e.patrolLvBonus) {
        total.patrolStartLv = Math.min(4, total.patrolStartLv + e.patrolLvBonus);
        if (isM) total.patrolScoreMult += 0.15;
      }
      if (e.patrolScoreAdd) total.patrolScoreMult += e.patrolScoreAdd + (isM ? 0.10 : 0);
      if (e.patrolSpeedAdd) total.patrolSpeedMult += e.patrolSpeedAdd + (isM ? 0.08 : 0);
      if (e.patrolBurstAdd) total.patrolBurstRate += e.patrolBurstAdd + (isM ? 0.20 : 0);

      if (isM) {
        total.dmgMult += 0.05;
        total.bonusCoinPerHit += 2;
      }
    });

    total.extraMaxHeart = Math.min(3, total.extraMaxHeart);
    total.shieldCount = Math.min(4, total.shieldCount);
    return total;
  }

  // 単体ギアのアイコンSVG（全24種・10個達成時は黄金特別仕様！）
  function renderGearIconSVG(gear, size, masterOverride) {
    const s = size || 72;
    const isMaster = typeof masterOverride === 'boolean' ? masterOverride : isMasterGear(gear.id);
    const ink = '#4a372c';
    const id = gear.id;
    let bg = '#fff7e6';
    if (gear.rarity === 'R') bg = '#eaf5fd';
    if (gear.rarity === 'SR') bg = '#f3ecfd';
    if (gear.rarity === 'SSR') bg = '#fff6d1';
    if (isMaster) bg = '#fff4c2';

    let body = '';
    if (id === 'eq_head_cap') {
      body = '<path d="M24 68 L34 36 L70 28 L106 36 L116 68 Q70 76 24 68 Z" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
        + '<path d="M28 60 Q70 67 112 60" fill="none" stroke="#ee827c" stroke-width="3"/>'
        + '<path d="M70 40 L70 54 M63 47 L77 47" stroke="#e56d67" stroke-width="4.5" stroke-linecap="round"/>';
    } else if (id === 'eq_head_loupe') {
      body = '<path d="M26 54 Q70 36 114 54" fill="none" stroke="#3b5166" stroke-width="6" stroke-linecap="round"/>'
        + '<rect x="34" y="48" width="28" height="20" rx="8" fill="#8fd3ee" stroke="' + ink + '" stroke-width="3"/>'
        + '<rect x="78" y="48" width="28" height="20" rx="8" fill="#8fd3ee" stroke="' + ink + '" stroke-width="3"/>'
        + '<line x1="62" y1="58" x2="78" y2="58" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="48" cy="64" r="8" fill="#ef4444" stroke="' + ink + '" stroke-width="2.5"/>'
        + '<circle cx="92" cy="64" r="8" fill="#3b82f6" stroke="' + ink + '" stroke-width="2.5"/>';
    } else if (id === 'eq_head_o2visor') {
      body = '<path d="M24 58 Q70 32 116 58 L110 82 Q70 90 30 82 Z" fill="#38bdf8" opacity="0.82" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<path d="M36 66 Q55 58 70 72 T104 60" fill="none" stroke="#fffdf8" stroke-width="3.2" stroke-linecap="round"/>'
        + '<text x="70" y="54" text-anchor="middle" font-size="14" font-weight="900" fill="#fffdf8">O₂ 98%</text>';
    } else if (id === 'eq_head_surg') {
      body = '<path d="M28 54 Q70 20 112 54 L108 66 Q70 60 32 66 Z" fill="#6cc8ad" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<rect x="36" y="72" width="68" height="32" rx="10" fill="#e6fbf3" stroke="' + ink + '" stroke-width="3"/>'
        + '<line x1="44" y1="84" x2="96" y2="84" stroke="#8ad4be" stroke-width="2.5"/>'
        + '<line x1="44" y1="92" x2="96" y2="92" stroke="#8ad4be" stroke-width="2.5"/>';
    } else if (id === 'eq_head_crown') {
      body = '<path d="M24 84 L32 34 L54 54 L70 26 L86 54 L108 34 L116 84 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="3.4" stroke-linejoin="round"/>'
        + '<rect x="24" y="76" width="92" height="14" rx="5" fill="#e6a83a" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="54" cy="64" r="6" fill="#ef4444" stroke="' + ink + '" stroke-width="2"/>'
        + '<circle cx="86" cy="64" r="6" fill="#3b82f6" stroke="' + ink + '" stroke-width="2"/>'
        + '<circle cx="70" cy="56" r="8" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.2"/>'
        + '<path d="M70 51 L70 61 M65 56 L75 56" stroke="#e56d67" stroke-width="3" stroke-linecap="round"/>';
    } else if (id === 'eq_coat_intern') {
      body = '<path d="M36 30 L56 26 L70 50 L84 26 L104 30 L114 106 L26 106 Z" fill="#ffffff" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
        + '<polygon points="65,34 75,34 78,66 70,76 62,66" fill="#d9534f" stroke="' + ink + '" stroke-width="2"/>'
        + '<rect x="38" y="74" width="18" height="16" rx="4" fill="#fcf7ee" stroke="' + ink + '" stroke-width="2.2"/>'
        + '<rect x="84" y="74" width="18" height="16" rx="4" fill="#fcf7ee" stroke="' + ink + '" stroke-width="2.2"/>';
    } else if (id === 'eq_coat_scrub_crimson') {
      body = '<path d="M34 32 L56 28 L70 48 L84 28 L106 32 L114 66 L98 70 L98 106 L42 106 L42 70 L26 66 Z" fill="#d85468" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
        + '<path d="M56 28 L70 52 L84 28" fill="#ffe4e8" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<path d="M74 74 C74 68 82 68 84 73 C86 68 94 68 94 74 C94 82 84 88 84 88 C84 88 74 82 74 74 Z" fill="#fffdf8"/>';
    } else if (id === 'eq_coat_scrub_aqua') {
      body = '<path d="M34 32 L56 28 L70 48 L84 28 L106 32 L114 66 L98 70 L98 106 L42 106 L42 70 L26 66 Z" fill="#2ea89c" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
        + '<path d="M56 28 L70 52 L84 28" fill="#dffaf6" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<path d="M54 68 Q62 79 54 88 Q46 79 54 68 Z" fill="#fffdf8"/>';
    } else if (id === 'eq_coat_chief') {
      body = '<path d="M34 28 L56 24 L70 52 L84 24 L106 28 L116 108 L24 108 Z" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
        + '<path d="M54 24 L70 56 L86 24" fill="none" stroke="#e6a83a" stroke-width="4"/>'
        + '<polygon points="66,34 74,34 76,60 70,68 64,60" fill="#2563eb" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="62" cy="76" r="4" fill="#f5c542" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="78" cy="76" r="4" fill="#f5c542" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="62" cy="92" r="4" fill="#f5c542" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="78" cy="92" r="4" fill="#f5c542" stroke="' + ink + '" stroke-width="1.8"/>';
    } else if (id === 'eq_coat_royal') {
      body = '<path d="M22 46 Q18 96 34 110 L106 110 Q122 96 118 46 Z" fill="#6366f1" stroke="' + ink + '" stroke-width="3"/>'
        + '<path d="M38 30 L58 26 L70 52 L82 26 L102 30 L108 106 L32 106 Z" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<path d="M56 26 L70 56 L84 26" fill="none" stroke="#f5c542" stroke-width="4.5"/>'
        + '<path d="M70 64 L74 72 L83 73 L76 79 L78 88 L70 83 L62 88 L64 79 L57 73 L66 72 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2"/>';
    } else if (id === 'eq_neck_steth' || id === 'eq_neck_gold' || id === 'eq_neck_crystal') {
      const tube = id === 'eq_neck_gold' ? '#e6a83a' : (id === 'eq_neck_crystal' ? '#6366f1' : '#5c6f7e');
      const chest = id === 'eq_neck_crystal' ? '#fde047' : (id === 'eq_neck_gold' ? '#f5c542' : '#cbd5e1');
      body = '<path d="M40 30 Q36 86 70 86 Q104 86 100 30" fill="none" stroke="' + tube + '" stroke-width="8" stroke-linecap="round"/>'
        + '<path d="M70 86 L70 98 Q88 104 94 90" fill="none" stroke="' + tube + '" stroke-width="6" stroke-linecap="round"/>'
        + '<circle cx="40" cy="28" r="6" fill="' + ink + '"/><circle cx="100" cy="28" r="6" fill="' + ink + '"/>'
        + '<circle cx="94" cy="86" r="14" fill="' + chest + '" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="94" cy="86" r="6" fill="#fff"/>';
    } else if (id === 'eq_neck_badge') {
      body = '<path d="M46 22 L70 54 L94 22" fill="none" stroke="#5ea3d0" stroke-width="6" stroke-linecap="round"/>'
        + '<rect x="38" y="54" width="64" height="46" rx="8" fill="#fffdf8" stroke="' + ink + '" stroke-width="3"/>'
        + '<rect x="46" y="64" width="18" height="22" rx="4" fill="#fde4cf" stroke="' + ink + '" stroke-width="2"/>'
        + '<line x1="70" y1="70" x2="94" y2="70" stroke="#5ea3d0" stroke-width="4" stroke-linecap="round"/>'
        + '<line x1="70" y1="80" x2="88" y2="80" stroke="#c89a60" stroke-width="3" stroke-linecap="round"/>';
    } else if (id === 'eq_neck_oximeter') {
      body = '<path d="M54 22 L70 52 L86 22" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>'
        + '<rect x="40" y="50" width="60" height="54" rx="14" fill="#1e293b" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<rect x="48" y="58" width="44" height="26" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>'
        + '<text x="70" y="76" text-anchor="middle" font-size="14" font-weight="900" fill="#38bdf8">99%</text>'
        + '<circle cx="70" cy="94" r="5" fill="#22c55e"/>';
    } else if (id === 'eq_hand_clip') {
      body = '<rect x="38" y="28" width="64" height="84" rx="10" fill="#b9834b" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<rect x="46" y="40" width="48" height="64" rx="4" fill="#fffdf8" stroke="' + ink + '" stroke-width="2"/>'
        + '<rect x="54" y="20" width="32" height="16" rx="4" fill="#cbd5e1" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<line x1="54" y1="56" x2="86" y2="56" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>'
        + '<line x1="54" y1="68" x2="86" y2="68" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>'
        + '<line x1="54" y1="80" x2="76" y2="80" stroke="#ee827c" stroke-width="3.5" stroke-linecap="round"/>';
    } else if (id === 'eq_hand_bp') {
      body = '<rect x="28" y="42" width="54" height="62" rx="10" fill="#f1f5f9" stroke="' + ink + '" stroke-width="3"/>'
        + '<rect x="36" y="50" width="38" height="28" rx="5" fill="#d1fae5" stroke="' + ink + '" stroke-width="2"/>'
        + '<text x="55" y="69" text-anchor="middle" font-size="12" font-weight="900" fill="#065f46">118/74</text>'
        + '<rect x="88" y="50" width="24" height="44" rx="8" fill="#3b82f6" stroke="' + ink + '" stroke-width="2.8"/>'
        + '<path d="M82 88 Q90 106 100 94" fill="none" stroke="' + ink + '" stroke-width="3"/>';
    } else if (id === 'eq_hand_spitz') {
      body = '<g transform="rotate(-18 70 70)">'
        + '<rect x="54" y="24" width="32" height="90" rx="16" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<path d="M56 76 L84 76 L84 98 Q84 112 70 112 Q56 112 56 98 Z" fill="#dc2626"/>'
        + '<rect x="56" y="44" width="28" height="32" fill="#fde68a"/>'
        + '<rect x="50" y="18" width="40" height="14" rx="5" fill="#7c3aed" stroke="' + ink + '" stroke-width="2.8"/>'
        + '</g>';
    } else if (id === 'eq_hand_fibrin') {
      body = '<rect x="28" y="40" width="84" height="66" rx="12" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<path d="M56 40 L56 30 Q70 24 84 30 L84 40" fill="none" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<path d="M40 58 L100 88 M40 88 L100 58 M70 50 L70 96" stroke="#eab308" stroke-width="3.5" stroke-linecap="round"/>'
        + '<circle cx="56" cy="74" r="9" fill="#ef4444" stroke="' + ink + '" stroke-width="2"/>'
        + '<circle cx="84" cy="70" r="8" fill="#ef4444" stroke="' + ink + '" stroke-width="2"/>';
    } else if (id === 'eq_hand_calc') {
      body = '<rect x="34" y="24" width="72" height="92" rx="12" fill="#0f766e" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<rect x="44" y="34" width="52" height="24" rx="5" fill="#ccfbf1" stroke="' + ink + '" stroke-width="2"/>'
        + '<text x="70" y="51" text-anchor="middle" font-size="13" font-weight="900" fill="#0f766e">180 L</text>'
        + '<circle cx="52" cy="74" r="6" fill="#fef3c7"/><circle cx="70" cy="74" r="6" fill="#fef3c7"/><circle cx="88" cy="74" r="6" fill="#fde68a"/>'
        + '<circle cx="52" cy="94" r="6" fill="#fef3c7"/><circle cx="70" cy="94" r="6" fill="#fef3c7"/><circle cx="88" cy="94" r="6" fill="#fb923c"/>';
    } else if (id === 'eq_hand_aed') {
      body = '<rect x="24" y="42" width="52" height="62" rx="12" fill="#e56d67" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<polygon points="52,54 41,74 50,74 46,90 61,68 52,68" fill="#fde047" stroke="' + ink + '" stroke-width="2"/>'
        + '<rect x="86" y="36" width="26" height="68" rx="13" fill="#38bdf8" stroke="' + ink + '" stroke-width="3"/>'
        + '<rect x="93" y="26" width="12" height="12" rx="3" fill="#f5c542" stroke="' + ink + '" stroke-width="2.2"/>'
        + '<text x="99" y="76" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">O₂</text>';
    } else if (id === 'eq_aura_sun') {
      body = '<circle cx="70" cy="70" r="34" fill="#fde68a" opacity="0.75"/>'
        + '<circle cx="70" cy="70" r="22" fill="#fbbf24" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<path d="M70 20 L70 34 M70 106 L70 120 M20 70 L34 70 M106 70 L120 70 M35 35 L45 45 M95 95 L105 105 M105 35 L95 45 M45 95 L35 105" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/>';
    } else if (id === 'eq_aura_circ') {
      body = '<path d="M36 70 C36 42 70 42 70 70 C70 98 104 98 104 70" fill="none" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>'
        + '<path d="M104 70 C104 42 70 42 70 70 C70 98 36 98 36 70" fill="none" stroke="#3b82f6" stroke-width="7" stroke-linecap="round" stroke-dasharray="10,6"/>'
        + '<circle cx="36" cy="70" r="7" fill="#ef4444" stroke="' + ink + '" stroke-width="2"/>'
        + '<circle cx="104" cy="70" r="7" fill="#3b82f6" stroke="' + ink + '" stroke-width="2"/>';
    } else if (id === 'eq_aura_rainbow') {
      body = '<circle cx="70" cy="70" r="46" fill="none" stroke="#f43f5e" stroke-width="5" opacity="0.65"/>'
        + '<circle cx="70" cy="70" r="38" fill="none" stroke="#f59e0b" stroke-width="5" opacity="0.7"/>'
        + '<circle cx="70" cy="70" r="30" fill="none" stroke="#10b981" stroke-width="5" opacity="0.7"/>'
        + '<circle cx="70" cy="70" r="22" fill="none" stroke="#3b82f6" stroke-width="5" opacity="0.7"/>'
        + '<path d="M70 46 L75 62 L92 64 L79 74 L83 90 L70 81 L57 90 L61 74 L48 64 L65 62 Z" fill="#fde047" stroke="' + ink + '" stroke-width="2.2"/>';
    }

    const masterDeco = isMaster
      ? '<rect x="3" y="3" width="134" height="134" rx="16" fill="none" stroke="#eab308" stroke-width="5"/>'
        + '<rect x="8" y="8" width="124" height="124" rx="12" fill="none" stroke="#f472b6" stroke-width="2" stroke-dasharray="6,4" opacity="0.75"/>'
        + '<path d="M20 18 L23 25 L30 27 L23 29 L20 36 L17 29 L10 27 L17 25 Z" fill="#f59e0b"/>'
        + '<path d="M120 104 L122 110 L128 112 L122 114 L120 120 L118 114 L112 112 L118 110 Z" fill="#ec4899"/>'
        + '<path d="M104 16 L108 26 L114 20 L118 26 L122 16 L120 30 L106 30 Z" fill="#f5c542" stroke="#713f12" stroke-width="1.6" stroke-linejoin="round"/>'
      : '';

    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 140 140" class="art-card-svg' + (isMaster ? ' art-master-svg' : '') + '" xmlns="http://www.w3.org/2000/svg">'
      + '<rect x="0" y="0" width="140" height="140" rx="18" fill="' + bg + '"/>'
      + (isMaster ? '<circle cx="70" cy="70" r="54" fill="#fef08a" opacity="0.45"/>' : '')
      + body
      + masterDeco
      + '</svg>';
  }

  // ふじじか先生風・着せ替え実習生アバター描画（全5部位リアルタイム反映）
  function renderAvatarSVG(size, opts) {
    const s = size || 136;
    const state = window.FujimiApp ? window.FujimiApp.state : {};
    const eq = (opts && opts.equipped) ? opts.equipped : (state.equipped || getDefaultEquipped());
    const style = (opts && opts.style) ? opts.style : (state.avatarStyle || { ear: 'pink', face: 'smile' });
    const earObj = EAR_COLORS.find(function (c) { return c.id === style.ear; }) || EAR_COLORS[0];
    const mood = (opts && opts.moodOverride) || style.face || 'smile';
    const ink = '#4a372c';

    // 1. Background Aura Layer
    let auraLayer = '<circle cx="90" cy="98" r="76" fill="#fffaf0"/>';
    if (eq.aura === 'eq_aura_sun') {
      auraLayer = '<circle cx="90" cy="96" r="82" fill="#fef3c7"/>'
        + '<circle cx="90" cy="96" r="66" fill="#fde68a" opacity="0.55"/>'
        + '<circle cx="30" cy="40" r="10" fill="#fffbeb" opacity="0.8"/>'
        + '<circle cx="152" cy="44" r="7" fill="#fffbeb" opacity="0.7"/>';
    } else if (eq.aura === 'eq_aura_circ') {
      auraLayer = '<circle cx="90" cy="96" r="82" fill="#f0f7ff"/>'
        + '<circle cx="90" cy="96" r="74" fill="none" stroke="#ef4444" stroke-width="3.4" stroke-dasharray="14,10" opacity="0.72"/>'
        + '<circle cx="90" cy="96" r="66" fill="none" stroke="#3b82f6" stroke-width="3.2" stroke-dasharray="12,10" opacity="0.72"/>'
        + '<circle cx="24" cy="64" r="6" fill="#ef4444"/><circle cx="156" cy="128" r="6" fill="#3b82f6"/>';
    } else if (eq.aura === 'eq_aura_rainbow') {
      auraLayer = '<circle cx="90" cy="96" r="83" fill="#fffbeb"/>'
        + '<circle cx="90" cy="96" r="78" fill="none" stroke="#f43f5e" stroke-width="4" opacity="0.45"/>'
        + '<circle cx="90" cy="96" r="72" fill="none" stroke="#f59e0b" stroke-width="4" opacity="0.45"/>'
        + '<circle cx="90" cy="96" r="66" fill="none" stroke="#10b981" stroke-width="4" opacity="0.45"/>'
        + '<circle cx="90" cy="96" r="60" fill="none" stroke="#3b82f6" stroke-width="4" opacity="0.45"/>'
        + '<path d="M22 44 L25 36 L28 44 L36 47 L28 50 L25 58 L22 50 L14 47 Z" fill="#f5c542"/>'
        + '<path d="M156 38 L158 31 L160 38 L167 40 L160 42 L158 49 L156 42 L149 40 Z" fill="#ec4899"/>';
    }

    // 2. Back Cape (Royal Coat)
    let backLayer = '';
    if (eq.coat === 'eq_coat_royal') {
      backLayer = '<path d="M46 116 Q32 152 44 168 L136 168 Q148 152 134 116 Z" fill="#6366f1" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="48" cy="148" r="3" fill="#fde047"/><circle cx="132" cy="150" r="3" fill="#fde047"/>';
    }

    // 3. Body & Coat Layer
    let coatFill = '#ffffff';
    let tieColor = '#d9534f';
    let coatExtra = '<line x1="90" y1="138" x2="90" y2="162" stroke="' + ink + '" stroke-width="2.2"/>'
      + '<rect x="64" y="142" width="14" height="11" rx="3" fill="#fcf7ee" stroke="' + ink + '" stroke-width="2"/>'
      + '<rect x="102" y="142" width="14" height="11" rx="3" fill="#fcf7ee" stroke="' + ink + '" stroke-width="2"/>';
    let showTie = true;

    if (eq.coat === 'eq_coat_scrub_crimson') {
      coatFill = '#d85468';
      showTie = false;
      coatExtra = '<path d="M78 114 L90 132 L102 114" fill="#ffe4e8" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<rect x="100" y="138" width="14" height="12" rx="3" fill="#f28495" stroke="' + ink + '" stroke-width="2"/>';
    } else if (eq.coat === 'eq_coat_scrub_aqua') {
      coatFill = '#2ea89c';
      showTie = false;
      coatExtra = '<path d="M78 114 L90 132 L102 114" fill="#dffaf6" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<path d="M107 139 Q112 146 107 151 Q102 146 107 139 Z" fill="#fff"/>';
    } else if (eq.coat === 'eq_coat_chief') {
      coatFill = '#fffdf8';
      tieColor = '#2563eb';
      coatExtra = '<path d="M74 114 L90 138 L106 114" fill="none" stroke="#e6a83a" stroke-width="3.2"/>'
        + '<circle cx="82" cy="146" r="3" fill="#f5c542" stroke="' + ink + '" stroke-width="1.5"/>'
        + '<circle cx="98" cy="146" r="3" fill="#f5c542" stroke="' + ink + '" stroke-width="1.5"/>'
        + '<circle cx="82" cy="156" r="3" fill="#f5c542" stroke="' + ink + '" stroke-width="1.5"/>'
        + '<circle cx="98" cy="156" r="3" fill="#f5c542" stroke="' + ink + '" stroke-width="1.5"/>';
    } else if (eq.coat === 'eq_coat_royal') {
      coatFill = '#fffdf8';
      tieColor = '#e6a83a';
      coatExtra = '<path d="M74 114 L90 140 L106 114" fill="none" stroke="#f5c542" stroke-width="3.6"/>'
        + '<path d="M90 144 L93 150 L99 151 L94 155 L96 161 L90 158 L84 161 L86 155 L81 151 L87 150 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="1.6"/>';
    }

    const bodyLayer = ''
      + '<ellipse cx="75" cy="166" rx="12" ry="7.5" fill="#8c5f32" stroke="' + ink + '" stroke-width="2.8"/>'
      + '<ellipse cx="105" cy="166" rx="12" ry="7.5" fill="#8c5f32" stroke="' + ink + '" stroke-width="2.8"/>'
      + '<path d="M56 116 Q52 144 60 162 L120 162 Q128 144 124 116 Z" fill="' + coatFill + '" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
      + (showTie
        ? '<polygon points="78,114 90,136 102,114" fill="#f8efe2" stroke="' + ink + '" stroke-width="2.2"/>'
          + '<polygon points="87,118 93,118 95,135 90,142 85,135" fill="' + tieColor + '" stroke="' + ink + '" stroke-width="1.8"/>'
        : '')
      + coatExtra;

    // 4. Neck Gear Layer
    let neckLayer = '';
    if (eq.neck === 'eq_neck_badge') {
      neckLayer = '<path d="M74 114 L90 134 L106 114" fill="none" stroke="#5ea3d0" stroke-width="3"/>'
        + '<rect x="81" y="132" width="18" height="14" rx="3" fill="#fffdf8" stroke="' + ink + '" stroke-width="2"/>'
        + '<line x1="85" y1="138" x2="95" y2="138" stroke="#5ea3d0" stroke-width="2.2"/>';
    } else if (eq.neck === 'eq_neck_oximeter') {
      neckLayer = '<path d="M74 114 L90 134 L106 114" fill="none" stroke="#ef4444" stroke-width="3"/>'
        + '<rect x="81" y="130" width="18" height="16" rx="4" fill="#1e293b" stroke="' + ink + '" stroke-width="2"/>'
        + '<rect x="84" y="133" width="12" height="7" rx="2" fill="#38bdf8"/>';
    } else if (eq.neck) {
      const tube = eq.neck === 'eq_neck_gold' ? '#e6a83a'
        : (eq.neck === 'eq_neck_crystal' ? '#6366f1' : '#5c6f7e');
      const chest = eq.neck === 'eq_neck_crystal' ? '#fde047'
        : (eq.neck === 'eq_neck_gold' ? '#f5c542' : '#cbd5e1');
      neckLayer = '<path d="M71 116 Q68 134 80 137" fill="none" stroke="' + tube + '" stroke-width="3.4" stroke-linecap="round"/>'
        + '<path d="M109 116 Q112 132 102 137" fill="none" stroke="' + tube + '" stroke-width="3.4" stroke-linecap="round"/>'
        + '<circle cx="102" cy="139" r="5.5" fill="' + chest + '" stroke="' + ink + '" stroke-width="2"/>';
    }

    // 5. F-Ears + Head + Mood
    let eyesMouth = ''
      + '<circle cx="77" cy="86" r="4" fill="' + ink + '"/><circle cx="78.4" cy="84.6" r="1.3" fill="#fff"/>'
      + '<circle cx="103" cy="86" r="4" fill="' + ink + '"/><circle cx="104.4" cy="84.6" r="1.3" fill="#fff"/>'
      + '<ellipse cx="90" cy="91" rx="5.2" ry="3.4" fill="#6b4428"/>'
      + '<path d="M83 98 Q90 104 97 98" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
    if (mood === 'sparkle' || mood === 'happy') {
      eyesMouth = ''
        + '<path d="M71 87 Q77 80 83 87" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>'
        + '<path d="M97 87 Q103 80 109 87" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>'
        + '<ellipse cx="90" cy="91" rx="5.2" ry="3.4" fill="#6b4428"/>'
        + '<path d="M82 97 Q90 107 98 97 Z" fill="#e56d67" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (mood === 'focus') {
      eyesMouth = ''
        + '<path d="M71 79 L83 82 M109 79 L97 82" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        + '<circle cx="77" cy="87" r="3.8" fill="' + ink + '"/><circle cx="78.2" cy="85.8" r="1.2" fill="#fff"/>'
        + '<circle cx="103" cy="87" r="3.8" fill="' + ink + '"/><circle cx="104.2" cy="85.8" r="1.2" fill="#fff"/>'
        + '<ellipse cx="90" cy="92" rx="5" ry="3.2" fill="#6b4428"/>'
        + '<path d="M84 99 Q90 102 96 99" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
    } else if (mood === 'worried') {
      eyesMouth = ''
        + '<path d="M71 80 L82 82 M109 80 L98 82" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/>'
        + '<circle cx="77" cy="88" r="3.6" fill="' + ink + '"/>'
        + '<circle cx="103" cy="88" r="3.6" fill="' + ink + '"/>'
        + '<ellipse cx="90" cy="92" rx="5" ry="3.2" fill="#6b4428"/>'
        + '<path d="M83 101 Q90 97 97 101" fill="none" stroke="' + ink + '" stroke-width="2.5" stroke-linecap="round"/>'
        + '<path d="M124 72 Q130 82 124 88 Q118 82 124 72 Z" fill="#77b7e0" stroke="#2e719c" stroke-width="1.6"/>';
    }

    const headLayer = ''
      + '<path d="M72 56 L62 24 L32 34 L36 45 L53 39 L55 47 L42 52 L46 62 L59 58 L61 64 Z" fill="' + earObj.fill + '" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
      + '<path d="M108 56 L118 24 L148 34 L144 45 L127 39 L125 47 L138 52 L134 62 L121 58 L119 64 Z" fill="' + earObj.fill + '" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
      + '<ellipse cx="90" cy="86" rx="39" ry="34" fill="#fde7d3" stroke="' + ink + '" stroke-width="3.4"/>'
      + '<ellipse cx="64" cy="94" rx="7" ry="4.5" fill="#f59ea5" opacity="0.72"/>'
      + '<ellipse cx="116" cy="94" rx="7" ry="4.5" fill="#f59ea5" opacity="0.72"/>'
      + eyesMouth;

    // 6. Head Gear Layer
    let headGearLayer = '';
    if (eq.head === 'eq_head_cap') {
      headGearLayer = '<path d="M68 58 L73 40 L90 36 L107 40 L112 58 Q90 63 68 58 Z" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.6" stroke-linejoin="round"/>'
        + '<path d="M90 43 L90 53 M85 48 L95 48" stroke="#e56d67" stroke-width="3.2" stroke-linecap="round"/>';
    } else if (eq.head === 'eq_head_loupe') {
      headGearLayer = '<rect x="65" y="77" width="21" height="16" rx="6" fill="rgba(143,211,238,0.45)" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<rect x="94" y="77" width="21" height="16" rx="6" fill="rgba(143,211,238,0.45)" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<line x1="86" y1="84" x2="94" y2="84" stroke="' + ink + '" stroke-width="2.4"/>';
    } else if (eq.head === 'eq_head_o2visor') {
      headGearLayer = '<path d="M55 74 Q90 64 125 74 L121 91 Q90 96 59 91 Z" fill="rgba(56,189,248,0.42)" stroke="#0284c7" stroke-width="2.5"/>';
    } else if (eq.head === 'eq_head_surg') {
      headGearLayer = '<path d="M56 68 Q90 42 124 68 Q90 62 56 68 Z" fill="#6cc8ad" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<rect x="70" y="92" width="40" height="20" rx="7" fill="#e6fbf3" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<line x1="76" y1="100" x2="104" y2="100" stroke="#8ad4be" stroke-width="2"/>'
        + '<line x1="76" y1="106" x2="104" y2="106" stroke="#8ad4be" stroke-width="2"/>';
    } else if (eq.head === 'eq_head_crown') {
      headGearLayer = '<path d="M70 58 L74 34 L83 45 L90 30 L97 45 L106 34 L110 58 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2.6" stroke-linejoin="round"/>'
        + '<circle cx="80" cy="51" r="2.8" fill="#ef4444"/><circle cx="100" cy="51" r="2.8" fill="#3b82f6"/>'
        + '<circle cx="90" cy="48" r="4.2" fill="#fffdf8" stroke="' + ink + '" stroke-width="1.4"/>';
    }

    // 7. Arms & Held Tool Layer
    let handLayer = '<ellipse cx="52" cy="134" rx="9" ry="7" fill="#fde7d3" stroke="' + ink + '" stroke-width="2.8"/>'
      + '<ellipse cx="128" cy="134" rx="9" ry="7" fill="#fde7d3" stroke="' + ink + '" stroke-width="2.8"/>';

    if (eq.hand === 'eq_hand_clip') {
      handLayer += '<g transform="rotate(-10 42 132)">'
        + '<rect x="26" y="112" width="26" height="34" rx="4" fill="#9c6b3b" stroke="' + ink + '" stroke-width="2.5"/>'
        + '<rect x="30" y="117" width="18" height="25" rx="2" fill="#fffdf8"/>'
        + '<rect x="33" y="109" width="12" height="5" rx="2" fill="#cbd5e1" stroke="' + ink + '" stroke-width="1.6"/>'
        + '<line x1="33" y1="124" x2="45" y2="124" stroke="#94a3b8" stroke-width="1.8"/>'
        + '<line x1="33" y1="130" x2="45" y2="130" stroke="#94a3b8" stroke-width="1.8"/>'
        + '<line x1="33" y1="136" x2="41" y2="136" stroke="#ee827c" stroke-width="2"/>'
        + '</g>';
    } else if (eq.hand === 'eq_hand_bp') {
      handLayer += '<rect x="122" y="114" width="24" height="28" rx="5" fill="#f1f5f9" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<rect x="126" y="118" width="16" height="12" rx="2" fill="#a7f3d0" stroke="' + ink + '" stroke-width="1.5"/>'
        + '<rect x="148" y="118" width="10" height="20" rx="4" fill="#3b82f6" stroke="' + ink + '" stroke-width="2"/>';
    } else if (eq.hand === 'eq_hand_spitz') {
      handLayer += '<g transform="rotate(-22 138 128)">'
        + '<rect x="131" y="104" width="14" height="40" rx="7" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<rect x="133" y="114" width="10" height="14" fill="#fde68a"/>'
        + '<path d="M133 128 L143 128 L143 137 Q143 142 138 142 Q133 142 133 137 Z" fill="#dc2626"/>'
        + '<rect x="129" y="100" width="18" height="7" rx="3" fill="#7c3aed" stroke="' + ink + '" stroke-width="2"/>'
        + '</g>';
    } else if (eq.hand === 'eq_hand_fibrin') {
      handLayer += '<rect x="22" y="118" width="30" height="26" rx="6" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<path d="M27 125 L47 137 M27 137 L47 125" stroke="#eab308" stroke-width="2.4"/>'
        + '<circle cx="37" cy="131" r="4.5" fill="#ef4444"/>';
    } else if (eq.hand === 'eq_hand_calc') {
      handLayer += '<rect x="24" y="114" width="28" height="34" rx="5" fill="#0f766e" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<rect x="28" y="118" width="20" height="10" rx="2" fill="#ccfbf1"/>'
        + '<circle cx="32" cy="135" r="2.2" fill="#fde68a"/><circle cx="38" cy="135" r="2.2" fill="#fde68a"/><circle cx="44" cy="135" r="2.2" fill="#fb923c"/>'
        + '<circle cx="32" cy="142" r="2.2" fill="#fde68a"/><circle cx="38" cy="142" r="2.2" fill="#fde68a"/><circle cx="44" cy="142" r="2.2" fill="#fb923c"/>';
    } else if (eq.hand === 'eq_hand_aed') {
      handLayer += '<rect x="22" y="122" width="26" height="28" rx="6" fill="#e56d67" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<polygon points="36,127 31,137 35,137 33,145 41,134 36,134" fill="#fde047"/>'
        + '<rect x="132" y="106" width="16" height="38" rx="8" fill="#38bdf8" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<rect x="136" y="100" width="8" height="7" rx="2" fill="#f5c542" stroke="' + ink + '" stroke-width="1.8"/>';
    }

    const masterEquippedCount = SLOT_META.filter(function (slot) {
      return eq[slot.key] && isMasterGear(eq[slot.key]);
    }).length;
    const masterSparkleLayer = masterEquippedCount > 0
      ? '<circle cx="90" cy="96" r="81" fill="none" stroke="#eab308" stroke-width="3.2" stroke-dasharray="10,6" opacity="0.82"/>'
        + '<path d="M26 30 L29 22 L32 30 L40 33 L32 36 L29 44 L26 36 L18 33 Z" fill="#f59e0b"/>'
        + '<path d="M154 32 L156 26 L158 32 L164 34 L158 36 L156 42 L154 36 L148 34 Z" fill="#ec4899"/>'
        + (masterEquippedCount >= 2 ? '<path d="M24 150 L26 144 L28 150 L34 152 L28 154 L26 160 L24 154 L18 152 Z" fill="#38bdf8"/>' : '')
        + (masterEquippedCount >= 3 ? '<path d="M156 148 L158 142 L160 148 L166 150 L160 152 L158 158 L156 152 L150 150 Z" fill="#a855f7"/>' : '')
      : '';

    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 180 186" class="avatar-svg" xmlns="http://www.w3.org/2000/svg">'
      + auraLayer
      + backLayer
      + bodyLayer
      + neckLayer
      + headLayer
      + headGearLayer
      + handLayer
      + masterSparkleLayer
      + '</svg>';
  }

  // ==================== マイアバター＆装備更衣室モーダル ====================
  let activeSlot = 'head';

  function openWardrobe(slotKey) {
    if (window.playTone) window.playTone('tap');
    if (slotKey) activeSlot = slotKey;
    renderWardrobe();
    const modal = document.getElementById('customModal');
    if (modal) modal.classList.add('open');
  }

  function switchSlot(slotKey) {
    if (window.playTone) window.playTone('tap');
    activeSlot = slotKey;
    renderWardrobe();
  }

  function equipGear(gearId) {
    const g = getGearById(gearId);
    const state = window.FujimiApp.state;
    if (!g || !state.gears[gearId]) return;
    if (!state.equipped) state.equipped = getDefaultEquipped();
    state.equipped[g.slot] = (state.equipped[g.slot] === gearId) ? null : gearId;
    window.FujimiApp.saveState();
    if (window.playTone) window.playTone('ok');
    renderWardrobe();
    if (window.FujimiApp.isLobby()) window.FujimiApp.renderLobby();
  }

  function setEarColor(earId) {
    const state = window.FujimiApp.state;
    if (!state.avatarStyle) state.avatarStyle = { ear: 'pink', face: 'smile' };
    state.avatarStyle.ear = earId;
    window.FujimiApp.saveState();
    if (window.playTone) window.playTone('tap');
    renderWardrobe();
    if (window.FujimiApp.isLobby()) window.FujimiApp.renderLobby();
  }

  function setFaceMood(faceId) {
    const state = window.FujimiApp.state;
    if (!state.avatarStyle) state.avatarStyle = { ear: 'pink', face: 'smile' };
    state.avatarStyle.face = faceId;
    window.FujimiApp.saveState();
    if (window.playTone) window.playTone('tap');
    renderWardrobe();
    if (window.FujimiApp.isLobby()) window.FujimiApp.renderLobby();
  }

  function renderWardrobe() {
    const body = document.getElementById('customModalBody');
    if (!body) return;
    const state = window.FujimiApp.state;
    const eq = state.equipped || getDefaultEquipped();
    const style = state.avatarStyle || { ear: 'pink', face: 'smile' };
    const bonuses = getCombinedBonuses();
    const ownedTotal = Object.keys(state.gears || {}).length;

    const slotTabsHtml = SLOT_META.map(function (s) {
      return '<button class="hb-tab ' + (activeSlot === s.key ? 'active' : '') + '" onclick="FujimiAvatar.switchSlot(\'' + s.key + '\')">'
        + s.icon + ' ' + s.label + '</button>';
    }).join('');

    const slotItems = DOCTOR_GEARS.filter(function (g) { return g.slot === activeSlot; });
    const itemsGridHtml = slotItems.map(function (g) {
      const count = getGearCount(g.id);
      const owned = count > 0;
      const isMaster = count >= MAX_STACK;
      const isEq = eq[g.slot] === g.id;
      const pct = Math.min(100, Math.round((count / MAX_STACK) * 100));
      return '<div class="cell-card ' + (owned ? ('owned-rarity-' + g.rarity) : 'locked') + (isMaster ? ' is-master-upgraded' : '') + (isEq ? ' is-equipped' : '') + '">'
        + '<div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:4px;">'
        + '<span class="rarity-tag r-' + g.rarity + '">' + g.rarity + '</span>'
        + (isMaster
          ? '<span class="master-badge">👑 特別仕様</span>'
          : '<span style="font-size:10.5px;font-weight:900;color:var(--ink-soft);">' + (owned ? ('×' + count + ' / ' + MAX_STACK) : '未入手') + '</span>')
        + '</div>'
        + (owned
          ? renderGearIconSVG(g, 68, isMaster)
          : '<div class="card-locked-orb">？</div>')
        + '<div style="font-size:12.5px;font-weight:900;color:var(--ink);">' + (owned ? esc(getMasterDisplayName(g, isMaster)) : '？？？') + '</div>'
        + (owned
          ? '<div class="stack-bar-wrap"><div class="stack-bar-fill ' + (isMaster ? 'is-max' : '') + '" style="width:' + pct + '%;"></div></div>'
            + '<div class="card-skill-tag ' + (isMaster ? 'is-master-skill' : '') + '">⚡ ' + esc(getMasterSkillDesc(g, isMaster, 'gear')) + '</div>'
            + '<div style="font-size:10.5px;font-weight:700;color:var(--ink-soft);line-height:1.35;">' + esc(g.desc) + '</div>'
            + '<button class="btn btn-sm ' + (isEq ? 'btn-mint' : 'btn-sky') + '" style="width:100%;margin-top:auto;" onclick="FujimiAvatar.equipGear(\'' + g.id + '\')">'
            + (isEq ? '✓ 装備中（外す）' : '🩺 装備する') + '</button>'
          : '<div style="font-size:10.5px;font-weight:700;color:var(--ink-soft);">看護・医療ギアガチャでゲット！</div>')
        + '</div>';
    }).join('');

    const earDotsHtml = EAR_COLORS.map(function (c) {
      const sel = style.ear === c.id;
      return '<button class="ear-swatch ' + (sel ? 'active' : '') + '" style="background:' + c.fill + ';" title="' + c.name + '" onclick="FujimiAvatar.setEarColor(\'' + c.id + '\')"></button>';
    }).join('');

    const moodBtnsHtml = FACE_MOODS.map(function (m) {
      return '<button class="btn btn-sm ' + (style.face === m.id ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiAvatar.setFaceMood(\'' + m.id + '\')">' + m.name + '</button>';
    }).join('');

    const bonusPills = [
      '⚔️ 攻撃 ×' + bonuses.dmgMult.toFixed(2),
      '🪙 コイン ×' + bonuses.coinMult.toFixed(2) + (bonuses.bonusCoinPerHit ? (' (+' + bonuses.bonusCoinPerHit + ')') : ''),
      '❤️ 最大バイタル ' + (5 + bonuses.extraMaxHeart),
      bonuses.shieldCount > 0 ? ('🩹 バリア ×' + bonuses.shieldCount) : null,
      bonuses.extraHint > 0 ? ('💡 ヒント +' + bonuses.extraHint) : null,
      bonuses.extraFifty > 0 ? ('🔬 50:50 +' + bonuses.extraFifty) : null,
      bonuses.extraHeal > 0 ? ('💉 回復 +' + bonuses.extraHeal) : null,
      bonuses.erExtraSec > 0 ? ('⏱ レース +' + bonuses.erExtraSec + '秒') : null,
      bonuses.patrolStartLv > 1 ? ('🛡️ パトロール初期Lv.' + bonuses.patrolStartLv) : null
    ].filter(Boolean).map(function (txt) {
      return '<span class="q-pill" style="background:#fff;border-color:var(--oak-light);color:var(--oak-dark);">' + esc(txt) + '</span>';
    }).join('');

    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">🧑‍⚕️ マイアバター＆ホメオスタシス装備室（' + ownedTotal + ' / ' + DOCTOR_GEARS.length + ' 種）</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="wardrobe-top">'
      + '<div class="wardrobe-preview">'
      + '<div class="avatar-medallion">' + renderAvatarSVG(152) + '</div>'
      + '<div style="font-size:12.5px;font-weight:900;color:var(--oak-dark);margin-top:6px;">' + esc(state.internName || 'あなた（実習生）') + '</div>'
      + '</div>'
      + '<div class="wardrobe-controls">'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:5px;">🎀 「F」の耳カラー</div>'
      + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">' + earDotsHtml + '</div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:5px;">😊 表情スタイル</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' + moodBtnsHtml + '</div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:5px;">⚡ 現在の合計スキル効果（装備＋同行パートナー）</div>'
      + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;">' + bonusPills + '</div>'
      + '<button class="btn btn-amber btn-sm" onclick="FujimiGacha.open(\'gear\')">🎰 看護・医療ギアガチャで道具を集める！</button>'
      + '</div>'
      + '</div>'
      + '<div class="hb-tabs" style="margin-top:14px;">' + slotTabsHtml + '</div>'
      + '<div class="card-grid">' + itemsGridHtml + '</div>';
  }

  window.DOCTOR_GEARS = DOCTOR_GEARS;
  window.FujimiAvatar = {
    MAX_STACK: MAX_STACK,
    SLOT_META: SLOT_META,
    EAR_COLORS: EAR_COLORS,
    getGearById: getGearById,
    getGearCount: getGearCount,
    getCardCount: getCardCount,
    isMasterGear: isMasterGear,
    isMasterCard: isMasterCard,
    getMasterDisplayName: getMasterDisplayName,
    getMasterSkillDesc: getMasterSkillDesc,
    getDefaultEquipped: getDefaultEquipped,
    getDefaultGearsOwned: getDefaultGearsOwned,
    getEquippedGears: getEquippedGears,
    getCombinedBonuses: getCombinedBonuses,
    render: renderAvatarSVG,
    renderGearIconSVG: renderGearIconSVG,
    openWardrobe: openWardrobe,
    switchSlot: switchSlot,
    equipGear: equipGear,
    setEarColor: setEarColor,
    setFaceMood: setFaceMood
  };
})();
