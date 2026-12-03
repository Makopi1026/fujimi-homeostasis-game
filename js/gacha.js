// ============================================================================
// 2タブ対応ガチャ：🩺 看護・医療ギア（全24種） ＆ 🫀 体内環境パートナー（全12種）
// - 1回スカウト (100 HM) / 5連スカウト (450 HM・R以上確定) / カプセル演出 / 提供割合
// - 同じアイテムを10個集めると「👑 特別仕様【極】」へ進化＆以後の排出対象から自動除外！
// ============================================================================
(function () {
  'use strict';

  const MAX_STACK = 10;

  let activeTab = 'gear';
  let lastResults = [];
  let isAnimating = false;
  let animRarity = 'N';
  let animIsMaster = false;
  let showRates = false;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPool(kind) {
    return kind === 'gear' ? (window.DOCTOR_GEARS || []) : (window.GACHA_CARDS || []);
  }

  function getOwnedMap(kind) {
    const state = window.FujimiApp.state;
    if (kind === 'gear') {
      if (!state.gears) state.gears = {};
      return state.gears;
    }
    if (!state.cards) state.cards = {};
    return state.cards;
  }

  function getAvailablePool(pool, ownedMap) {
    return pool.filter(function (item) {
      return (ownedMap[item.id] || 0) < MAX_STACK;
    });
  }

  function getRemainingSlots(pool, ownedMap) {
    let rem = 0;
    pool.forEach(function (item) {
      const cnt = Math.min(MAX_STACK, ownedMap[item.id] || 0);
      rem += (MAX_STACK - cnt);
    });
    return rem;
  }

  function pickWeighted(pool, ownedMap, minRarity) {
    const avail = getAvailablePool(pool, ownedMap);
    if (avail.length === 0) return null;
    const rareAvail = minRarity
      ? avail.filter(function (c) { return c.rarity !== 'N'; })
      : avail;
    const allowed = rareAvail.length > 0 ? rareAvail : avail;

    let totalWeight = 0;
    for (let i = 0; i < allowed.length; i++) totalWeight += allowed[i].weight;
    let r = Math.random() * totalWeight;
    for (let i = 0; i < allowed.length; i++) {
      r -= allowed[i].weight;
      if (r <= 0) return allowed[i];
    }
    return allowed[0];
  }

  function rarityRank(r) {
    return r === 'SSR' ? 4 : (r === 'SR' ? 3 : (r === 'R' ? 2 : 1));
  }

  function calcRatesText(pool, ownedMap) {
    const avail = getAvailablePool(pool, ownedMap);
    const maxedCount = pool.length - avail.length;
    if (avail.length === 0) {
      return {
        normal: '全アイテム 特別仕様（10/10）コンプリート済み！',
        guar: '排出対象の残りはありません',
        maxedCount: maxedCount
      };
    }
    const sums = { N: 0, R: 0, SR: 0, SSR: 0 };
    let total = 0;
    let rareTotal = 0;
    avail.forEach(function (item) {
      sums[item.rarity] = (sums[item.rarity] || 0) + item.weight;
      total += item.weight;
      if (item.rarity !== 'N') rareTotal += item.weight;
    });
    const pct = function (a, b) { return b > 0 ? ((a / b) * 100).toFixed(1) + '%' : '0.0%'; };
    return {
      normal: 'SSR ' + pct(sums.SSR, total) + ' ／ SR ' + pct(sums.SR, total) + ' ／ R ' + pct(sums.R, total) + ' ／ N ' + pct(sums.N, total),
      guar:   rareTotal > 0
        ? ('SSR ' + pct(sums.SSR, rareTotal) + ' ／ SR ' + pct(sums.SR, rareTotal) + ' ／ R ' + pct(sums.R, rareTotal))
        : ('（R以上はすべて10個達成済 → 残りN枠 100%）'),
      maxedCount: maxedCount
    };
  }

  function open(tab) {
    if (window.playTone) window.playTone('tap');
    if (tab === 'gear' || tab === 'partner') activeTab = tab;
    isAnimating = false;
    render();
    const body = document.getElementById('customModalBody');
    if (body) body.scrollTop = 0;
    const modal = document.getElementById('customModal');
    if (modal) modal.classList.add('open');
  }

  function switchTab(tab) {
    if (isAnimating) return;
    if (window.playTone) window.playTone('tap');
    activeTab = tab;
    lastResults = [];
    render();
  }

  function toggleRates() {
    if (window.playTone) window.playTone('tap');
    showRates = !showRates;
    render();
  }

  function draw(count) {
    if (isAnimating) return;
    const state = window.FujimiApp.state;
    const kind = activeTab;
    const pool = getPool(kind);
    const ownedMap = getOwnedMap(kind);
    const remainingSlots = getRemainingSlots(pool, ownedMap);
    const cost = count === 5 ? 450 : 100;

    if (pool.length === 0 || remainingSlots < count || (state.coins || 0) < cost) {
      if (window.playTone) window.playTone('ng');
      return;
    }

    state.coins -= cost;
    const results = [];
    let highest = 'N';
    let anyUpgraded = false;

    for (let i = 0; i < count; i++) {
      const guaranteeRare = (count === 5 && i === 4);
      const picked = pickWeighted(pool, ownedMap, guaranteeRare);
      if (!picked) break;

      const prevCount = Math.min(MAX_STACK, ownedMap[picked.id] || 0);
      const isNew = prevCount === 0;
      const newCount = Math.min(MAX_STACK, prevCount + 1);
      const justUpgraded = (prevCount < MAX_STACK && newCount >= MAX_STACK);
      ownedMap[picked.id] = newCount;

      if (kind === 'partner' && !state.partnerId) {
        state.partnerId = picked.id;
      }
      if (justUpgraded) anyUpgraded = true;
      results.push({
        item: picked,
        isNew: isNew,
        kind: kind,
        newCount: newCount,
        justUpgraded: justUpgraded
      });
      if (rarityRank(picked.rarity) > rarityRank(highest)) highest = picked.rarity;
    }

    lastResults = results;
    animRarity = highest;
    animIsMaster = anyUpgraded;
    isAnimating = true;
    window.FujimiApp.saveState();

    const playedJingle = (window.FujimiAudio && window.FujimiAudio.playGachaJingle)
      ? window.FujimiAudio.playGachaJingle()
      : false;
    if (!playedJingle && window.playTone) window.playTone('gachaSpin');
    render();

    setTimeout(function () {
      isAnimating = false;
      if (anyUpgraded && window.playTone) {
        window.playTone('gachaSSR');
      } else if (!playedJingle && window.playTone) {
        if (highest === 'SSR') window.playTone('gachaSSR');
        else if (highest === 'SR') window.playTone('fanfare');
        else window.playTone('gacha');
      }
      render();
      if (window.FujimiApp && window.FujimiApp.isLobby()) {
        window.FujimiApp.renderLobby();
      }
    }, anyUpgraded ? 1150 : (playedJingle ? 950 : 640));
  }

  function equipPartner(cardId) {
    const state = window.FujimiApp.state;
    if (!state.cards[cardId]) return;
    state.partnerId = (state.partnerId === cardId) ? null : cardId;
    window.FujimiApp.saveState();
    if (window.playTone) window.playTone('ok');
    render();
    if (window.FujimiApp && window.FujimiApp.isLobby()) window.FujimiApp.renderLobby();
  }

  function equipGearFromGacha(gearId) {
    const g = window.FujimiAvatar ? window.FujimiAvatar.getGearById(gearId) : null;
    const state = window.FujimiApp.state;
    if (!g || !state.gears || !state.gears[gearId]) return;
    if (!state.equipped) state.equipped = window.FujimiAvatar.getDefaultEquipped();
    state.equipped[g.slot] = (state.equipped[g.slot] === gearId) ? null : gearId;
    window.FujimiApp.saveState();
    if (window.playTone) window.playTone('ok');
    render();
    if (window.FujimiApp && window.FujimiApp.isLobby()) window.FujimiApp.renderLobby();
  }

  function renderItemArt(item, kind, size, isMaster) {
    if (kind === 'gear') {
      return window.FujimiAvatar.renderGearIconSVG(item, size, isMaster);
    }
    return window.FujimiArt.getCardArtHTML(item, size, '', isMaster);
  }

  function getSlotLabel(slotKey) {
    const m = (window.FujimiAvatar && window.FujimiAvatar.SLOT_META) || [];
    const found = m.find(function (s) { return s.key === slotKey; });
    return found ? (found.icon + ' ' + found.label) : '';
  }

  function displayName(item, isMaster) {
    return window.FujimiAvatar ? window.FujimiAvatar.getMasterDisplayName(item, isMaster) : item.name;
  }

  function displaySkill(item, isMaster, kind) {
    return window.FujimiAvatar ? window.FujimiAvatar.getMasterSkillDesc(item, isMaster, kind) : item.skillDesc;
  }

  function render() {
    const body = document.getElementById('customModalBody');
    if (!body) return;
    const state = window.FujimiApp.state;
    const isGear = activeTab === 'gear';
    const pool = getPool(activeTab);
    const ownedMap = getOwnedMap(activeTab);
    const remainingSlots = getRemainingSlots(pool, ownedMap);
    const allMaxed = remainingSlots === 0;
    const can1 = (state.coins || 0) >= 100 && !isAnimating && remainingSlots >= 1;
    const can5 = (state.coins || 0) >= 450 && !isAnimating && remainingSlots >= 5;
    const rates = calcRatesText(pool, ownedMap);

    const upgradedResults = !isAnimating
      ? lastResults.filter(function (r) { return r.justUpgraded; })
      : [];

    const upgradeBannerHtml = upgradedResults.length > 0
      ? '<div class="master-upgrade-banner pop-in">'
        + '<div class="master-upgrade-kicker">🌟 10個達成！特別仕様へワンランクアップ!! 🌟</div>'
        + upgradedResults.map(function (res) {
            return '<div class="master-upgrade-item">'
              + '<div class="master-upgrade-art">' + renderItemArt(res.item, res.kind, 72, true) + '</div>'
              + '<div class="master-upgrade-info">'
              + '<div class="master-upgrade-name">' + esc(displayName(res.item, true)) + ' <span class="master-badge">👑 特別仕様 ★MAX</span></div>'
              + '<div class="master-upgrade-skill">⚡ ' + esc(displaySkill(res.item, true, res.kind)) + '</div>'
              + '<div class="master-upgrade-note">🔒 10個コンプリート達成！このアイテムは今後のガチャからは排出されなくなります！</div>'
              + '</div>'
              + '</div>';
          }).join('')
        + '</div>'
      : '';

    let stageInner = '';
    if (isAnimating) {
      stageInner = '<div class="capsule-anim-box ' + (animIsMaster ? 'aura-MASTER' : ('aura-' + animRarity)) + '">'
        + '<div class="capsule-orb">' + (animIsMaster ? '👑' : (animRarity === 'SSR' ? '🌈' : (animRarity === 'SR' ? '⚡' : (isGear ? '🩺' : '🫀')))) + '</div>'
        + '<div style="font-size:15px;font-weight:900;color:var(--oak-dark);margin-top:8px;">'
        + (animIsMaster
          ? '✨ 10個達成！特別仕様へランクアップ中…！！'
          : (isGear ? 'ホメオスタシス医療装備を取り出し中…！' : '体内環境パートナーをスカウト中…！'))
        + '</div>'
        + '</div>';
    } else if (lastResults.length === 1) {
      const res = lastResults[0];
      const item = res.item;
      const isMaster = res.newCount >= MAX_STACK;
      const isEq = res.kind === 'gear'
        ? (state.equipped && state.equipped[item.slot] === item.id)
        : (state.partnerId === item.id);
      const eqBtn = res.kind === 'gear'
        ? '<button class="btn btn-sm ' + (isEq ? 'btn-mint' : 'btn-sky') + '" onclick="FujimiGacha.equipGearFromGacha(\'' + item.id + '\')">'
          + (isEq ? '✓ アバターに装備中' : '🩺 いま装備する！') + '</button>'
          + ' <button class="btn btn-sm btn-cream" onclick="FujimiAvatar.openWardrobe(\'' + item.slot + '\')">🧑‍⚕️ アバターを見る</button>'
        : '<button class="btn btn-sm ' + (isEq ? 'btn-mint' : 'btn-sky') + '" onclick="FujimiGacha.equipPartner(\'' + item.id + '\')">'
          + (isEq ? '✓ パートナー同行中' : '🤝 パートナーにセットする') + '</button>';

      stageInner = upgradeBannerHtml
        + '<div class="gacha-reveal rarity-' + item.rarity + (isMaster ? ' is-master-upgraded' : '') + '">'
        + '<div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">'
        + '<span class="rarity-tag r-' + item.rarity + '">' + item.rarity + '</span>'
        + (res.kind === 'gear' ? '<span style="font-size:11px;font-weight:900;color:var(--oak-dark);">' + getSlotLabel(item.slot) + '</span>' : '')
        + (isMaster
          ? '<span class="master-badge">👑 特別仕様 ★MAX</span>'
          : (res.isNew
            ? '<span style="font-size:11.5px;font-weight:900;color:#d97706;">✨ NEW! (1/' + MAX_STACK + ')</span>'
            : '<span style="font-size:11px;font-weight:800;color:var(--ink-soft);">所持 ×' + res.newCount + ' / ' + MAX_STACK + '</span>'))
        + '</div>'
        + '<div class="gacha-art-frame">' + renderItemArt(item, res.kind, 114, isMaster) + '</div>'
        + '<div style="font-size:18px;font-weight:900;color:var(--ink);margin-top:6px;">' + esc(displayName(item, isMaster)) + '</div>'
        + '<div style="font-size:12px;font-weight:800;color:var(--oak-dark);">' + esc(res.kind === 'gear' ? item.desc : item.role) + '</div>'
        + '<div class="skill-pill-box' + (isMaster ? ' is-master-skill' : '') + '">⚡ ' + esc(res.kind === 'gear' ? ('装備効果：' + displaySkill(item, isMaster, 'gear')) : ('パートナースキル【' + item.skillName + '】：' + displaySkill(item, isMaster, 'partner'))) + '</div>'
        + (res.kind === 'partner' ? '<div style="font-size:12px;font-weight:700;color:var(--ink);background:rgba(255,255,255,0.82);border-radius:10px;padding:7px 10px;margin-top:6px;">📝 ' + esc(item.tip) + '</div>' : '')
        + '<div style="margin-top:10px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">' + eqBtn + '</div>'
        + '</div>';
    } else if (lastResults.length > 1) {
      stageInner = upgradeBannerHtml
        + '<div class="gacha-multi-grid">'
        + lastResults.map(function (res) {
          const item = res.item;
          const isMaster = res.newCount >= MAX_STACK;
          return '<div class="gacha-multi-item rarity-' + item.rarity + (isMaster ? ' is-master-upgraded' : '') + '">'
            + '<div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:2px;">'
            + '<span class="rarity-tag r-' + item.rarity + '">' + item.rarity + '</span>'
            + (res.justUpgraded
              ? '<span class="master-badge-xs">👑極</span>'
              : (res.isNew
                ? '<span style="font-size:10px;font-weight:900;color:#d97706;">NEW</span>'
                : '<span style="font-size:9.5px;font-weight:900;color:var(--ink-soft);">' + res.newCount + '/' + MAX_STACK + '</span>'))
            + '</div>'
            + '<div>' + renderItemArt(item, res.kind, 66, isMaster) + '</div>'
            + '<div style="font-size:11px;font-weight:900;color:var(--ink);line-height:1.25;">' + esc(displayName(item, isMaster)) + '</div>'
            + '</div>';
        }).join('')
        + '</div>'
        + (isGear ? '<div style="margin-top:10px;"><button class="btn btn-sky btn-sm" onclick="FujimiAvatar.openWardrobe()">🧑‍⚕️ マイアバター装備室で着せ替える →</button></div>' : '');
    }

    const gridHtml = pool.map(function (item) {
      const count = Math.min(MAX_STACK, ownedMap[item.id] || 0);
      const owned = count > 0;
      const isMaster = count >= MAX_STACK;
      const pct = Math.min(100, Math.round((count / MAX_STACK) * 100));
      const isEq = isGear
        ? (state.equipped && state.equipped[item.slot] === item.id)
        : (state.partnerId === item.id);
      const btnHtml = isGear
        ? '<button class="btn btn-sm ' + (isEq ? 'btn-mint' : 'btn-cream') + '" style="width:100%;margin-top:auto;" onclick="FujimiGacha.equipGearFromGacha(\'' + item.id + '\')">'
          + (isEq ? '✓ 装備中（外す）' : '🩺 装備する') + '</button>'
        : '<button class="btn btn-sm ' + (isEq ? 'btn-mint' : 'btn-cream') + '" style="width:100%;margin-top:auto;" onclick="FujimiGacha.equipPartner(\'' + item.id + '\')">'
          + (isEq ? '✓ 同行中（外す）' : '🤝 パートナーにする') + '</button>';

      return '<div class="cell-card ' + (owned ? ('owned-rarity-' + item.rarity) : 'locked') + (isMaster ? ' is-master-upgraded' : '') + (isEq ? ' is-equipped' : '') + '">'
        + '<div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:4px;">'
        + '<span class="rarity-tag r-' + item.rarity + '">' + item.rarity + '</span>'
        + (isMaster
          ? '<span class="master-badge">👑 特別仕様</span>'
          : '<span style="font-size:10px;font-weight:900;color:var(--ink-soft);">' + (owned ? ('×' + count + ' / ' + MAX_STACK) : '未収集') + '</span>')
        + '</div>'
        + (owned ? '<div class="card-thumb-wrap">' + renderItemArt(item, activeTab, 68, isMaster) + '</div>' : '<div class="card-locked-orb">？</div>')
        + '<div style="font-size:12px;font-weight:900;color:var(--ink);">' + (owned ? esc(displayName(item, isMaster)) : '？？？') + '</div>'
        + (owned
          ? '<div class="stack-bar-wrap"><div class="stack-bar-fill ' + (isMaster ? 'is-max' : '') + '" style="width:' + pct + '%;"></div></div>'
            + (isMaster ? '<div style="font-size:9.8px;font-weight:900;color:#b45309;">🔒 10個達成・ガチャ排出対象外</div>' : '')
            + (isGear ? '<div style="font-size:10px;font-weight:800;color:var(--oak-dark);">' + getSlotLabel(item.slot) + '</div>' : '')
            + '<div class="card-skill-tag ' + (isMaster ? 'is-master-skill' : '') + '">⚡ ' + esc(isGear ? displaySkill(item, isMaster, 'gear') : item.skillName) + '</div>'
            + (!isGear ? '<div style="font-size:10.5px;font-weight:700;color:var(--ink-soft);line-height:1.35;">' + esc(displaySkill(item, isMaster, 'partner')) + '</div>' : '')
            + (!isGear ? '<div style="font-size:10px;font-weight:700;color:var(--oak-dark);background:#fffaf0;border-radius:8px;padding:4px 6px;width:100%;">' + esc(item.tip) + '</div>' : '<div style="font-size:10px;font-weight:700;color:var(--ink-soft);line-height:1.35;">' + esc(item.desc) + '</div>')
            + btnHtml
          : '<div style="font-size:10.5px;font-weight:700;color:var(--ink-soft);line-height:1.4;">ガチャでゲットして解放！</div>')
        + '</div>';
    }).join('');

    const gearTotal = Object.keys(state.gears || {}).length;
    const cardTotal = Object.keys(state.cards || {}).length;
    const gearMaxed = (window.DOCTOR_GEARS || []).filter(function (g) { return ((state.gears && state.gears[g.id]) || 0) >= MAX_STACK; }).length;
    const cardMaxed = (window.GACHA_CARDS || []).filter(function (c) { return ((state.cards && state.cards[c.id]) || 0) >= MAX_STACK; }).length;

    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">🎰 ホメオスタシス装備 ＆ 体内パートナーガチャ</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="gacha-tabs">'
      + '<button class="gacha-tab-btn ' + (isGear ? 'active' : '') + '" onclick="FujimiGacha.switchTab(\'gear\')">🩺 循環・腎臓医療ギア（' + gearTotal + '/' + (window.DOCTOR_GEARS || []).length + (gearMaxed ? ('・👑極' + gearMaxed) : '') + '）</button>'
      + '<button class="gacha-tab-btn ' + (!isGear ? 'active' : '') + '" onclick="FujimiGacha.switchTab(\'partner\')">🫀 体内環境パートナー（' + cardTotal + '/' + (window.GACHA_CARDS || []).length + (cardMaxed ? ('・👑極' + cardMaxed) : '') + '）</button>'
      + '</div>'
      + '<div class="gacha-stage">'
      + '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">'
      + '<span class="coin-pill">🪙 所持メダル：' + (state.coins || 0) + ' HM</span>'
      + '<button class="btn btn-cream btn-sm" onclick="FujimiAvatar.openWardrobe()">🧑‍⚕️ マイアバター装備室</button>'
      + '<button class="btn btn-cream btn-sm" onclick="FujimiGacha.toggleRates()">📊 提供割合' + (showRates ? '▲' : '▼') + '</button>'
      + '</div>'
      + (showRates
        ? '<div class="rate-box">'
          + '<div><strong>通常枠（現在の残りプール）：</strong>' + rates.normal + '</div>'
          + '<div><strong>5連の5枠目（R以上確定）：</strong>' + rates.guar + '</div>'
          + '<div style="color:var(--mint-dark);margin-top:3px;">👑 同じアイテムを<strong>10個</strong>集めると<strong>特別仕様【極】</strong>へランクアップし、以後は排出対象外になります！（現在 除外済：' + rates.maxedCount + '種）</div>'
          + '</div>'
        : '')
      + '<div style="font-size:12.5px;font-weight:800;color:var(--ink);margin-bottom:10px;">'
      + (isGear
        ? 'パルスオキシメーター・血圧計・遠心チューブ・フィブリン止血キット・腎クリアランス計算タブなど全24種！<strong>10個</strong>で<strong>👑 特別仕様【極】</strong>に進化＆排出対象外になるよ！'
        : '赤血球・フィブリン網・洞房結節・ミオグロビン・ネフロン職人など全12種をスカウト！<strong>10個</strong>で<strong>👑 特別仕様【極】</strong>へ進化＆排出対象外になるよ！')
      + '</div>'
      + (allMaxed
        ? '<div class="explain-box ok" style="margin:6px auto;max-width:480px;font-weight:900;">👑 おめでとう！このガチャの全アイテムが「特別仕様（10/10）」コンプリート達成です！</div>'
        : '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
          + '<button class="btn btn-amber btn-lg" onclick="FujimiGacha.draw(1)" ' + (can1 ? '' : 'disabled') + '>✨ 1回引く（100 HM）</button>'
          + '<button class="btn btn-coral btn-lg" onclick="FujimiGacha.draw(5)" ' + (can5 ? '' : 'disabled') + '>🌟 5連ガチャ（450 HM・R以上確定）</button>'
          + '</div>'
          + (remainingSlots > 0 && remainingSlots < 5 ? '<div style="font-size:11.5px;font-weight:900;color:var(--mint-dark);margin-top:6px;">🎯 全コンプリートまであと ' + remainingSlots + ' 回！1回ガチャで仕上げよう！</div>' : '')
          + (!can1 && !isAnimating && remainingSlots >= 1 ? '<div style="font-size:11.5px;font-weight:800;color:var(--coral-dark);margin-top:6px;">メダルが足りません！各科バトルや4大ミニゲーム・臨床実習で集めよう！</div>' : ''))
      + stageInner
      + '</div>'
      + '<div style="font-size:14px;font-weight:900;color:var(--oak-dark);margin-bottom:10px;">'
      + (isGear ? '🩺 循環・腎臓医療ギアコレクション（10個で👑特別仕様へ進化！）' : '🫀 体内環境パートナー図鑑（10個で👑特別仕様へ進化！）')
      + '</div>'
      + '<div class="card-grid">' + gridHtml + '</div>';
  }

  window.FujimiGacha = {
    MAX_STACK: MAX_STACK,
    open: open,
    switchTab: switchTab,
    toggleRates: toggleRates,
    draw: draw,
    equipPartner: equipPartner,
    equipGearFromGacha: equipGearFromGacha
  };
})();
