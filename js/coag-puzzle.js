// ============================================================================
// ミニゲーム4：🩸 血液凝固カスケード・ブロック（8列ワイド盤面・患者の容態3レベル・厳密5個セット消去！）
// - 落ちてくる7種類のブロック：
//     ①プロトロンビン ②カルシウムイオン ③トロンボプラスチン ④様々な凝固因子 ⑤血小板因子
//     ⑥フィブリノーゲン ⑦血球
// - STEP 1：①〜⑤の5つが「各1個ずつ計5個セット」で隣どうしにつながる → ⚡トロンビン が完成！
//           （※同じブロックが複数重なっていても、余分な重複ブロックは残ります！）
// - STEP 2：⚡トロンビン と ⑥フィブリノーゲン が隣どうしになる（1対1） → 🕸️フィブリン 完成！
//           （隣接する ⑦血球 もフィブリン網に絡め取って 🩸血ぺい化！）
// - 患者の容態に合わせた3段階レベル（軽傷／中等症／重症：制限時間・落下速度・血球出現頻度が変化！）
// - 3種類の結末・個別評価：
//     ✅ 止血成功（CLEAR）／ 💔 失血性ショック（時間切れ）／ ⚠️ 血栓形成（上まで詰まる）
// ============================================================================
(function () {
  'use strict';

  const COLS = 8;
  const ROWS = 9;
  const THROMBIN_ID = 7;
  const THROMBIN_MAT_IDS = [0, 1, 2, 3, 4];

  // 7種類の落下ブロック ＋ 合成ブロック（トロンビン）
  const BLOCK_META = [
    { id: 0, key: 'prothrombin', line1: 'プロト',   line2: 'ロンビン',   full: 'プロトロンビン',     role: 'thrombinMat', color: '#8b5cf6', border: '#4c1d95', text: '#ffffff' },
    { id: 1, key: 'ca',          line1: 'Ca²⁺',     line2: 'イオン',     full: 'カルシウムイオン',   role: 'thrombinMat', color: '#0ea5e9', border: '#0c4a6e', text: '#ffffff' },
    { id: 2, key: 'thrombo',     line1: 'トロンボ', line2: 'プラスチン', full: 'トロンボプラスチン', role: 'thrombinMat', color: '#f97316', border: '#7c2d12', text: '#ffffff' },
    { id: 3, key: 'factor',      line1: '様々な',   line2: '凝固因子',   full: '様々な凝固因子',     role: 'thrombinMat', color: '#ec4899', border: '#831843', text: '#ffffff' },
    { id: 4, key: 'platelet',    line1: '血小板',   line2: '因子',       full: '血小板因子',         role: 'thrombinMat', color: '#facc15', border: '#854d0e', text: '#422006' },
    { id: 5, key: 'fibrinogen',  line1: 'フィブリ', line2: 'ノーゲン',   full: 'フィブリノーゲン',   role: 'fibrinogen',  color: '#10b981', border: '#064e3b', text: '#ffffff' },
    { id: 6, key: 'bloodcell',   line1: '🔴',       line2: '血球',       full: '血球',               role: 'bloodcell',   color: '#e11d48', border: '#881337', text: '#ffffff' },
    { id: 7, key: 'thrombin',    line1: '⚡酵素',   line2: 'トロンビン', full: 'トロンビン（酵素）', role: 'thrombin',    color: '#fde047', border: '#6d28d9', text: '#3b0764' }
  ];

  // 患者の容態に合わせた3段階レベル（時間制限・落下速度・血球出現頻度が変化！）
  const COURSES = [
    {
      id: 'mild',
      badge: '★☆☆ やさしい',
      name: '🩹 軽傷（すり傷・浅い切り傷）',
      targetFibrin: 3,
      duration: 120,
      fallSec: 0.96,
      minFallSec: 0.56,
      rbcMult: 0.75,
      rewardMult: 1.0,
      desc: '目標フィブリン 3個 ／ 120秒 ／ 落下ゆっくり・血球少なめ'
    },
    {
      id: 'moderate',
      badge: '★★☆ 標準',
      name: '🩸 中等症（深い裂傷・静脈出血）',
      targetFibrin: 4,
      duration: 105,
      fallSec: 0.74,
      minFallSec: 0.42,
      rbcMult: 1.45,
      rewardMult: 1.35,
      desc: '目標フィブリン 4個 ／ 105秒 ／ 落下速め・血球多め（HM 1.35倍）'
    },
    {
      id: 'severe',
      badge: '★★★ 上級',
      name: '🚨 重症（大出血・緊急オペ！）',
      targetFibrin: 5,
      duration: 95,
      fallSec: 0.56,
      minFallSec: 0.32,
      rbcMult: 2.2,
      rewardMult: 1.75,
      desc: '目標フィブリン 5個 ／ 95秒 ／ 落下高速・血球高頻度（HM 1.75倍）'
    }
  ];

  let selectedCourseId = 'mild';
  let game = null;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCourse() {
    return COURSES.find(function (c) { return c.id === selectedCourseId; }) || COURSES[0];
  }

  function selectCourse(id) {
    selectedCourseId = id;
    if (window.playTone) window.playTone('tap');
    open();
  }

  function stop() {
    if (game) {
      game.running = false;
      if (game.rafId) cancelAnimationFrame(game.rafId);
      if (game.keyHandler) window.removeEventListener('keydown', game.keyHandler);
      game = null;
    }
  }

  function isActive() {
    return !!game;
  }

  // ==================== 導入ガイド＆患者の容態3レベル選択 ====================
  function open() {
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) {
      window.FujimiApp.stopOtherModes('coag');
    }
    stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone('tap');
      window.FujimiAudio.playSceneBgm('lobby');
    }

    const state = window.FujimiApp ? window.FujimiApp.state : {};
    const bestScore = state.coagBestScore || 0;
    const bestFibrin = state.coagBestClots || 0;

    const fallingChips = BLOCK_META.slice(0, 7).map(function (b) {
      const tag = b.role === 'thrombinMat' ? '★5因子' : (b.role === 'fibrinogen' ? 'STEP2' : '血ぺい化');
      return '<span class="coag-chip" style="background:' + b.color + ';color:' + b.text + ';border-color:' + b.border + ';">'
        + esc(b.full) + ' <small style="opacity:0.86;">[' + tag + ']</small></span>';
    }).join('');

    const courseHtml = COURSES.map(function (c) {
      const sel = c.id === selectedCourseId;
      return '<button type="button" class="coag-course-btn ' + (sel ? 'is-selected' : '') + '" onclick="FujimiCoagPuzzle.selectCourse(\'' + c.id + '\')">'
        + '<div class="coag-course-badge">' + c.badge + '</div>'
        + '<div style="font-size:14px;font-weight:900;color:var(--ink);margin-top:2px;">' + c.name + '</div>'
        + '<div style="font-size:11px;font-weight:800;color:var(--ink-soft);margin-top:4px;line-height:1.4;">' + c.desc + '</div>'
        + '</button>';
    }).join('');

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--coral-dark);">🧩 5因子セット合体 → ⚡トロンビン → 🕸️フィブリン合成パズル（8列ワイド）</div>'
      + '<div style="font-size:20px;font-weight:900;color:var(--ink);">🩸 血液凝固カスケード・ブロック</div>'
      + '</div>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'

      + '<div class="sensei-bar">'
      + '<div>' + window.FujimiArt.getFujijikaHTML('normal', 72) + '</div>'
      + '<div style="flex:1;">'
      + '<div class="speech-speaker">🩺 ふじじか先生（止血オペレーション説明）</div>'
      + '<div style="font-size:13px;font-weight:800;color:var(--ink);">患者さんの容態を選んで止血に挑もう！5つの因子を<strong>各1個ずつ計5個セット</strong>で隣どうしにつなげて<strong>⚡トロンビン</strong>を作り、<strong>フィブリノーゲン</strong>と合わせて<strong>フィブリン</strong>を完成させよう！</div>'
      + '</div></div>'

      + '<div class="coag-guide-box">'
      + '<div style="font-size:13px;font-weight:900;color:var(--oak-dark);margin-bottom:8px;">🔬 反応ルール（5個セット限定・重複ブロックは残ります！）</div>'
      + '<div class="coag-recipe-steps">'
      + '<div class="coag-step-card">'
      + '<strong>STEP 1：⚡ トロンビン完成！</strong><br>'
      + '<span style="font-size:11.5px;">🟣プロトロンビン・🔵カルシウムイオン・🟠トロンボプラスチン・🩷<strong>様々な凝固因子</strong>・🟡血小板因子の<strong>5種が1個ずつ隣どうし</strong>になると <strong>⚡トロンビン</strong> に合体！（同じものが重なっていても5個セット分だけ消費されます）</span>'
      + '</div>'
      + '<div class="coag-step-card is-goal">'
      + '<strong>STEP 2：🕸️ フィブリン完成！</strong><br>'
      + '<span style="font-size:11.5px;"><strong>⚡トロンビン</strong> と <strong>🟢フィブリノーゲン</strong> が隣どうしになると <strong>🕸️フィブリン</strong> が完成！（隣接する <strong>🔴血球</strong> も網に絡め取って血ぺい化＆盤面クリア！）</span>'
      + '</div>'
      + '<div class="coag-step-card is-warn">'
      + '<strong>⚠️ 2種類の失敗に注意！</strong><br>'
      + '<span style="font-size:11.5px;">⏱ 時間切れ → <strong>💔 失血性ショック</strong><br>🧱 天井まで詰まる → <strong>⚠️ 血栓形成</strong><br>（重症ほど落下高速＆血球が多く流れてくるよ！）</span>'
      + '</div>'
      + '</div>'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--oak-dark);margin:10px 0 5px;">落ちてくる7種類のブロック：</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + fallingChips + '</div>'
      + '</div>'

      + '<div style="margin-top:12px;">'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:6px;">🏥 患者の容態（難易度）を選ぶ：</div>'
      + '<div class="coag-course-grid is-3col">' + courseHtml + '</div>'
      + '</div>'

      + '<div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:16px;">'
      + '<button class="btn btn-coral btn-lg" onclick="FujimiCoagPuzzle.startGame()">🩸 止血ミッション開始！</button>'
      + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'
      + (bestScore > 0 ? '<div style="text-align:center;font-size:12px;font-weight:900;color:var(--oak-dark);margin-top:8px;">🏆 自己ベスト：' + bestScore.toLocaleString() + ' pt（最高フィブリン ' + bestFibrin + '個）</div>' : '')
      + '</div>';
  }

  // ==================== 盤面・スマート抽選・厳密5個セット探索 ====================
  function createEmptyBoard() {
    const b = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) row.push(null);
      b.push(row);
    }
    return b;
  }

  function countBoardTypes() {
    const cnt = [0, 0, 0, 0, 0, 0, 0, 0];
    if (!game) return cnt;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (game.board[r][c] !== null) cnt[game.board[r][c].type] += 1;
      }
    }
    if (game.active) cnt[game.active.type] += 1;
    if (game.holdType !== null) cnt[game.holdType] += 1;
    if (game.queue) {
      game.queue.forEach(function (t) { cnt[t] += 1; });
    }
    return cnt;
  }

  // 7種類すべてランダムに出現（患者の容態に応じて血球の出現頻度がアップ！）
  function pickNextFallingType() {
    const cnt = countBoardTypes();
    const hasThrombin = cnt[THROMBIN_ID] > 0;
    const rbcMult = (game && game.course) ? game.course.rbcMult : 1.0;
    const weights = [];

    for (let id = 0; id < 7; id++) {
      if (id <= 4) {
        if (cnt[id] === 0) weights.push(2.9);
        else if (cnt[id] === 1) weights.push(1.3);
        else weights.push(0.55);
      } else if (id === 5) {
        if (hasThrombin && cnt[5] === 0) weights.push(3.5);
        else if (cnt[5] === 0) weights.push(1.7);
        else if (cnt[5] === 1) weights.push(1.05);
        else weights.push(0.48);
      } else {
        // 血球：容態（軽傷→中等症→重症）に応じて出現頻度が上がる！
        const baseRbc = cnt[6] <= 2 ? 1.15 : (cnt[6] <= 5 ? 0.8 : 0.45);
        weights.push(baseRbc * rbcMult);
      }
    }

    let sum = 0;
    for (let i = 0; i < weights.length; i++) sum += weights[i];
    let r = Math.random() * sum;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  function refillQueue() {
    while (game.queue.length < 3) {
      game.queue.push(pickNextFallingType());
    }
  }

  function canPlace(c, r) {
    if (c < 0 || c >= COLS || r >= ROWS) return false;
    if (r >= 0 && game.board[r][c] !== null) return false;
    return true;
  }

  function spawnBlock(forcedType) {
    if (!game || !game.running) return;
    refillQueue();
    const type = (forcedType !== undefined && forcedType !== null) ? forcedType : game.queue.shift();
    refillQueue();

    // 8列盤面の中央列 c=3（塞がっていれば c=4）から出現。両方塞がっていれば血栓形成！
    let spawnC = 3;
    if (!canPlace(3, 0)) {
      if (canPlace(4, 0)) {
        spawnC = 4;
      } else {
        finishGame('thrombus');
        return;
      }
    }
    game.active = { c: spawnC, r: 0, type: type };
    game.fallAcc = 0;
    if (forcedType === undefined) game.holdUsed = false;
    updateSideHUD();
  }

  function applyGravity() {
    let moved = false;
    for (let c = 0; c < COLS; c++) {
      let writeR = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (game.board[r][c] !== null) {
          if (r !== writeR) {
            game.board[writeR][c] = game.board[r][c];
            game.board[r][c] = null;
            moved = true;
          }
          writeR -= 1;
        }
      }
    }
    return moved;
  }

  // ★ 厳密5個セット探索：5種（0..4）各1個ずつ計5セルだけで上下左右に連結する部分集合を探索！
  //   重複ブロックは絶対に巻き込まず、そのまま盤面に残します。
  function findExactFiveSet() {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let bestSet = null;
    let bestScore = -99999;
    const seen = {};

    function scoreSet(cells) {
      let adjFib = 0;
      let rowSum = 0;
      let touchesLast = 0;
      cells.forEach(function (pos) {
        rowSum += pos[0];
        if (game.lastDropped && game.lastDropped.r === pos[0] && game.lastDropped.c === pos[1]) touchesLast = 1;
        for (let d = 0; d < 4; d++) {
          const nr = pos[0] + dirs[d][0], nc = pos[1] + dirs[d][1];
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && game.board[nr][nc] && game.board[nr][nc].type === 5) {
            adjFib += 1;
          }
        }
      });
      return adjFib * 500 + touchesLast * 80 + rowSum;
    }

    function expand(cells, usedMask) {
      if (cells.length === 5) {
        const sc = scoreSet(cells);
        if (sc > bestScore) {
          bestScore = sc;
          bestSet = cells.slice();
        }
        return;
      }
      const cands = [];
      const candMap = {};
      for (let i = 0; i < cells.length; i++) {
        const cr = cells[i][0], cc = cells[i][1];
        for (let d = 0; d < 4; d++) {
          const nr = cr + dirs[d][0], nc = cc + dirs[d][1];
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
          const nb = game.board[nr][nc];
          if (!nb || nb.type > 4) continue;
          if ((usedMask & (1 << nb.type)) !== 0) continue;
          const k = nr * COLS + nc;
          if (!candMap[k]) {
            candMap[k] = true;
            cands.push([nr, nc, nb.type]);
          }
        }
      }
      for (let i = 0; i < cands.length; i++) {
        const nxt = cells.concat([[cands[i][0], cands[i][1]]]);
        const key = nxt.map(function (p) { return p[0] * COLS + p[1]; }).sort(function (a, b) { return a - b; }).join(',');
        if (seen[key]) continue;
        seen[key] = true;
        expand(nxt, usedMask | (1 << cands[i][2]));
      }
    }

    // 必ず1個含まれる type===0（プロトロンビン）を起点にして全5個セットを漏れなく高速探索
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = game.board[r][c];
        if (cell && cell.type === 0) {
          const startKey = String(r * COLS + c);
          seen[startKey] = true;
          expand([[r, c]], 1);
        }
      }
    }
    return bestSet;
  }

  // 盤面上の「異種5因子つながり」進捗グループ（視覚ガイド用：同種同士はリンクしない！）
  function findDistinctFactorGroups() {
    const visited = [];
    for (let r = 0; r < ROWS; r++) visited.push(new Array(COLS).fill(false));
    const groups = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = game.board[r][c];
        if (!cell || cell.type > 4 || visited[r][c]) continue;
        const q = [[r, c]];
        visited[r][c] = true;
        const cells = [];
        const typesSet = {};
        while (q.length > 0) {
          const cur = q.shift();
          const cr = cur[0], cc = cur[1];
          const curType = game.board[cr][cc].type;
          cells.push([cr, cc, curType]);
          typesSet[curType] = true;
          for (let d = 0; d < 4; d++) {
            const nr = cr + dirs[d][0], nc = cc + dirs[d][1];
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !visited[nr][nc]) {
              const nb = game.board[nr][nc];
              // 異なる因子同士がつながっている場合のみグループ追跡（同種重複は別扱い！）
              if (nb && nb.type <= 4 && nb.type !== curType) {
                visited[nr][nc] = true;
                q.push([nr, nc]);
              }
            }
          }
        }
        const distinctCount = Object.keys(typesSet).length;
        groups.push({ cells: cells, typesSet: typesSet, distinctCount: distinctCount });
      }
    }
    return groups;
  }

  function spawnCellBurst(c, r, color, count) {
    if (!game) return;
    const cx = (c + 0.5) * game.cellW;
    const cy = (r + 0.5) * game.cellH;
    const n = count || 10;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      const v = 45 + Math.random() * 115;
      game.particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        r: 2.8 + Math.random() * 3.2,
        color: color,
        life: 0.48
      });
    }
  }

  // ==================== 反応解決ステップ ====================
  function resolveStep() {
    if (!game || !game.running) return;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    // 1. STEP 2 チェック：⚡トロンビン と 🟢フィブリノーゲン が隣り合っているか（1対1で1フィブリン！）
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = game.board[r][c];
        if (!cell || cell.type !== THROMBIN_ID) continue;

        let fibTarget = null;
        for (let d = 0; d < 4; d++) {
          const nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && game.board[nr][nc] && game.board[nr][nc].type === 5) {
            fibTarget = [nr, nc];
            break;
          }
        }

        if (fibTarget) {
          game.chainCount += 1;
          if (game.chainCount > game.maxChain) game.maxChain = game.chainCount;
          const reacted = [[r, c], fibTarget];
          const originX = (c + 0.5) * game.cellW;
          const originY = (r + 0.5) * game.cellH;

          // トロンビン1個＋フィブリノーゲン1個を消費してフィブリン1個完成！
          reacted.forEach(function (pos) {
            spawnCellBurst(pos[1], pos[0], '#34d399', 14);
            game.board[pos[0]][pos[1]] = null;
          });

          game.fibrinCount += 1;
          game.score += 1200 * game.chainCount;

          // フィブリン網で隣接する🔴血球（最大2個）を絡め取って🩸血ぺい化！
          // （直接隣接が0個のときのみ、周囲2マス以内の最も近い血球を1個だけ絡め取る）
          const caughtCells = [];
          const bcSeen = {};
          reacted.forEach(function (pos) {
            for (let d = 0; d < 4; d++) {
              const nr = pos[0] + dirs[d][0], nc = pos[1] + dirs[d][1];
              const k = nr + ',' + nc;
              if (caughtCells.length < 2 && nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !bcSeen[k] && game.board[nr][nc] && game.board[nr][nc].type === 6) {
                bcSeen[k] = true;
                caughtCells.push([nr, nc]);
              }
            }
          });
          if (caughtCells.length === 0) {
            let bestBC = null;
            let bestDist = 3.2;
            for (let br = 0; br < ROWS; br++) {
              for (let bc = 0; bc < COLS; bc++) {
                if (game.board[br][bc] && game.board[br][bc].type === 6) {
                  const dist = Math.hypot(br - r, bc - c);
                  if (dist < bestDist) {
                    bestDist = dist;
                    bestBC = [br, bc];
                  }
                }
              }
            }
            if (bestBC) caughtCells.push(bestBC);
          }

          caughtCells.forEach(function (pos) {
            const bx = (pos[1] + 0.5) * game.cellW;
            const by = (pos[0] + 0.5) * game.cellH;
            game.webLines.push({ x1: originX, y1: originY, x2: bx, y2: by, life: 0.55 });
            spawnCellBurst(pos[1], pos[0], '#fb7185', 10);
            game.board[pos[0]][pos[1]] = null;
            game.clotsCaught += 1;
            game.score += 250;
          });

          const msgClot = caughtCells.length > 0 ? (' ＋ 🔴血球' + caughtCells.length + '個を絡め取り血ぺい化！') : '';
          game.flashMsg = '🕸️ フィブリン完成!!（' + game.fibrinCount + ' / ' + game.targetFibrin + '個）' + msgClot;
          game.flashTimer = 2.8;
          game.pops.push({
            x: game.w / 2,
            y: Math.max(52, originY - 12),
            text: '🕸️ フィブリン完成 (' + game.fibrinCount + '/' + game.targetFibrin + ')!!',
            color: '#6ee7b7',
            life: 1.5
          });
          triggerWoundSealAction(game.fibrinCount, game.targetFibrin);
          if (window.playTone) window.playTone(game.fibrinCount >= game.targetFibrin ? 'coagSeal' : 'coagWeave');

          applyGravity();
          updateSideHUD();

          if (game.fibrinCount >= game.targetFibrin) {
            game.pendingClear = true;
            game.resolveTimer = 0.90;
          } else {
            game.resolveTimer = 0.34;
          }
          return;
        }
      }
    }

    if (game.pendingClear) {
      finishGame('clear');
      return;
    }

    // 2. STEP 1 チェック：厳密5個セット（5種各1個ずつが上下左右に連結）→ ⚡トロンビン完成！
    const fiveSet = findExactFiveSet();
    if (fiveSet && fiveSet.length === 5) {
      game.chainCount += 1;
      if (game.chainCount > game.maxChain) game.maxChain = game.chainCount;

      // ⚡トロンビンの生成位置：フィブリノーゲンに隣接するセルがあれば最優先！
      let anchor = fiveSet[0];
      let bestScore = -9999;
      fiveSet.forEach(function (pos) {
        const pr = pos[0], pc = pos[1];
        let adjFib = false;
        for (let d = 0; d < 4; d++) {
          const nr = pr + dirs[d][0], nc = pc + dirs[d][1];
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && game.board[nr][nc] && game.board[nr][nc].type === 5) {
            adjFib = true;
          }
        }
        const sc = (adjFib ? 1000 : 0) + pr * 10 - Math.abs(pc - 3.5);
        if (sc > bestScore) {
          bestScore = sc;
          anchor = pos;
        }
      });

      // 厳密にこの5個だけを消費（隣にある同種重複ブロックは一切消さない！）
      fiveSet.forEach(function (pos) {
        const cell = game.board[pos[0]][pos[1]];
        const col = cell ? BLOCK_META[cell.type].color : '#fde047';
        spawnCellBurst(pos[1], pos[0], col, 10);
        game.board[pos[0]][pos[1]] = null;
      });

      game.board[anchor[0]][anchor[1]] = { type: THROMBIN_ID };
      spawnCellBurst(anchor[1], anchor[0], '#fde047', 16);
      game.thrombinMade += 1;
      const pts = 700 * game.chainCount;
      game.score += pts;

      game.flashMsg = '⚡ 5個セットがそろい「トロンビン」完成!! 隣に🟢フィブリノーゲンを置こう！';
      game.flashTimer = 3.0;
      game.pops.push({
        x: Math.max(84, Math.min(game.w - 84, (anchor[1] + 0.5) * game.cellW)),
        y: Math.max(46, (anchor[0] + 0.5) * game.cellH - 10),
        text: '⚡ トロンビン完成!! +' + pts,
        color: '#fde047',
        life: 1.4
      });
      if (window.playTone) window.playTone('crit');

      applyGravity();
      updateSideHUD();
      game.resolveTimer = 0.38;
      return;
    }

    // 連鎖終了 → 次のブロックを落とす
    game.resolving = false;
    spawnBlock();
  }

  function lockActiveBlock() {
    if (!game || !game.active) return;
    const ac = game.active;
    if (ac.r >= 0 && ac.r < ROWS && ac.c >= 0 && ac.c < COLS) {
      game.board[ac.r][ac.c] = { type: ac.type };
      game.lastDropped = { r: ac.r, c: ac.c };
    }
    game.active = null;
    if (window.playTone) window.playTone('pip');
    applyGravity();
    game.chainCount = 0;
    game.resolving = true;
    game.resolveTimer = 0.12;
    updateSideHUD();
  }

  function move(dc) {
    if (!game || !game.running || !game.active || game.resolving) return;
    if (canPlace(game.active.c + dc, game.active.r)) {
      game.active.c += dc;
      if (window.playTone) window.playTone('pip');
    }
  }

  function softDrop() {
    if (!game || !game.running || !game.active || game.resolving) return;
    if (canPlace(game.active.c, game.active.r + 1)) {
      game.active.r += 1;
      game.fallAcc = 0;
    } else {
      lockActiveBlock();
    }
  }

  function hardDrop() {
    if (!game || !game.running || !game.active || game.resolving) return;
    while (canPlace(game.active.c, game.active.r + 1)) {
      game.active.r += 1;
    }
    lockActiveBlock();
  }

  function holdBlock() {
    if (!game || !game.running || !game.active || game.resolving || game.holdUsed) return;
    const curType = game.active.type;
    const prevHold = game.holdType;
    game.holdType = curType;
    game.holdUsed = true;
    if (window.playTone) window.playTone('tap');
    if (prevHold !== null) {
      game.active = { c: game.active.c, r: 0, type: prevHold };
      if (!canPlace(game.active.c, 0)) game.active.c = canPlace(3, 0) ? 3 : 4;
      game.fallAcc = 0;
      updateSideHUD();
    } else {
      spawnBlock();
      game.holdUsed = true;
      updateSideHUD();
    }
  }

  // ==================== 右パネル（NEXT・キープ・5因子進捗ガイド） ====================
  function updateSideHUD() {
    if (!game) return;
    const slot = document.getElementById('coagRecipePanel');
    if (!slot) return;

    const renderMini = function (typeId) {
      if (typeId === null || typeId === undefined) {
        return '<span class="coag-next-cell" style="background:#f1f5f9;color:#94a3b8;border-color:#cbd5e1;border-style:dashed;">空き</span>';
      }
      const bm = BLOCK_META[typeId];
      return '<span class="coag-next-cell" style="background:' + bm.color + ';color:' + bm.text + ';border-color:' + bm.border + ';">' + esc(bm.full) + '</span>';
    };

    const groups = findDistinctFactorGroups();
    let bestGroup = null;
    groups.forEach(function (gr) {
      if (!bestGroup || gr.distinctCount > bestGroup.distinctCount) bestGroup = gr;
    });
    const bestSet = bestGroup ? bestGroup.typesSet : {};
    const bestCnt = bestGroup ? bestGroup.distinctCount : 0;

    let thrombinOnBoard = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (game.board[r][c] && game.board[r][c].type === THROMBIN_ID) thrombinOnBoard += 1;
      }
    }

    const matRows = THROMBIN_MAT_IDS.map(function (id) {
      const bm = BLOCK_META[id];
      const has = !!bestSet[id];
      return '<div class="coag-mat-pill ' + (has ? 'has-it' : '') + '" style="border-color:' + bm.color + ';">'
        + '<span class="coag-dot" style="background:' + bm.color + ';"></span>'
        + '<span>' + esc(bm.full) + '</span>'
        + '<strong>' + (has ? '✓' : '未') + '</strong>'
        + '</div>';
    }).join('');

    const goalDots = [];
    for (let i = 0; i < game.targetFibrin; i++) {
      const done = i < game.fibrinCount;
      goalDots.push('<span class="coag-goal-dot ' + (done ? 'is-done' : '') + '">' + (done ? '🕸️' : (i + 1)) + '</span>');
    }

    slot.innerHTML = ''
      + '<div class="coag-next-grid">'
      + '<div class="coag-next-box">'
      + '<div style="font-size:10.5px;font-weight:900;color:var(--oak-dark);margin-bottom:4px;">NEXT（次のブロック）</div>'
      + '<div style="display:flex;flex-direction:column;gap:4px;align-items:center;">'
      + renderMini(game.queue[0])
      + renderMini(game.queue[1])
      + '</div></div>'
      + '<div class="coag-next-box">'
      + '<div style="font-size:10.5px;font-weight:900;color:var(--oak-dark);margin-bottom:4px;">🔁 キープ (HOLD)</div>'
      + '<div style="display:flex;flex-direction:column;gap:5px;align-items:center;">'
      + renderMini(game.holdType)
      + '<button type="button" class="btn btn-cream btn-sm" style="padding:3px 9px;font-size:11px;" ' + (game.holdUsed ? 'disabled' : 'onclick="FujimiCoagPuzzle.holdBlock()"') + '>交換 (C)</button>'
      + '</div></div>'
      + '</div>'

      + '<div class="coag-stage-panel">'
      + '<div class="coag-stage-title">🎯 止血クリア目標：フィブリン（' + game.fibrinCount + ' / ' + game.targetFibrin + ' 個）</div>'
      + '<div class="coag-goal-row">' + goalDots.join('') + '</div>'

      + '<div class="coag-stage-title" style="margin-top:9px;">STEP 1：5種1セットを隣どうし → ⚡トロンビン（最大 ' + bestCnt + '/5）</div>'
      + '<div class="coag-mat-grid">' + matRows + '</div>'

      + '<div class="coag-stage-title" style="margin-top:9px;">STEP 2：⚡トロンビン ＋ 🟢フィブリノーゲン → 🕸️フィブリン</div>'
      + '<div class="coag-step2-box ' + (thrombinOnBoard > 0 ? 'is-ready' : '') + '">'
      + (thrombinOnBoard > 0
        ? '⚡ 盤面にトロンビンが <strong>' + thrombinOnBoard + '個</strong> あるよ！隣に <strong>🟢フィブリノーゲン</strong> を落とそう！'
        : '※同じ因子が重なってもまとめ消し不可！5種1セットずつきれいに組もう！')
      + '</div>'
      + '<div style="font-size:11px;font-weight:800;color:var(--ink-soft);margin-top:7px;">🔴 血球はフィブリン完成時に隣接分を絡め取り血ぺい化（累計 ' + game.clotsCaught + ' 個）！上まで積もると <strong>⚠️血栓</strong> になるよ！</div>'
      + '</div>';
  }

  // ==================== ゲーム開始＆8列ワイドCanvas描画 ====================
  function startGame() {
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) {
      window.FujimiApp.stopOtherModes('coag');
    }
    stop();
    const course = getCourse();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone('fanfare');
      window.FujimiAudio.playSceneBgm('patrol');
    }

    const eff = window.FujimiAvatar ? window.FujimiAvatar.getCombinedBonuses() : {};
    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header" style="margin-bottom:8px;">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--coral-dark);">' + esc(course.badge) + ' ／ ' + esc(course.name) + '</div>'
      + '<div style="font-size:18px;font-weight:900;color:var(--ink);">🩸 血液凝固カスケード・ブロック</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button class="btn btn-cream btn-sm" onclick="FujimiCoagPuzzle.open()">📖 容態・ルール</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div>'
      + '</div>'

      + '<div class="coag-hud-bar">'
      + '<span>🩸 失血性ショックまで：<strong id="coagTime" style="color:var(--coral-dark);">' + course.duration.toFixed(1) + '秒</strong></span>'
      + '<span>🕸️ フィブリン：<strong id="coagFibrin" style="color:#047857;">0 / ' + course.targetFibrin + '</strong></span>'
      + '<span>⚡ トロンビン：<strong id="coagThrombin" style="color:#7c3aed;">0</strong></span>'
      + '<span>⭐ <strong id="coagScore" style="color:var(--oak-dark);">0</strong> pt</span>'
      + '</div>'
      + '<div class="hp-track" style="margin:6px 0 6px;height:10px;"><div class="hp-fill-timer" id="coagBloodFill" style="width:100%;"></div></div>'

      // リアルタイム傷口＆血管止血モニター（容態別に演出が変化！）
      + '<div class="coag-wound-wrap is-' + course.id + '" id="coagWoundWrap">'
      + '<canvas id="coagWoundCanvas" aria-label="傷口の止血アクションモニター"></canvas>'
      + '</div>'

      + '<div id="coagFlashBar" class="coag-flash-bar">5因子（プロトロ・Ca²⁺・トロンボP・様々な凝固因子・血小板因子）を1個ずつ隣どうしにつなげよう！</div>'

      + '<div class="coag-play-layout">'
      + '<div class="coag-board-col">'
      + '<canvas id="coagCanvas"></canvas>'
      + '<div class="coag-pad-row is-4col">'
      + '<button type="button" class="btn btn-sky coag-pad-btn" onpointerdown="event.preventDefault();FujimiCoagPuzzle.move(-1)" onclick="return false;">◀ ひだり</button>'
      + '<button type="button" class="btn btn-amber coag-pad-btn" onpointerdown="event.preventDefault();FujimiCoagPuzzle.holdBlock()" onclick="return false;">🔁 キープ</button>'
      + '<button type="button" class="btn btn-sky coag-pad-btn" onpointerdown="event.preventDefault();FujimiCoagPuzzle.move(1)" onclick="return false;">みぎ ▶</button>'
      + '<button type="button" class="btn btn-coral coag-pad-btn" onpointerdown="event.preventDefault();FujimiCoagPuzzle.hardDrop()" onclick="return false;">⬇ 落とす</button>'
      + '</div>'
      + '<div style="font-size:10.8px;font-weight:800;color:var(--ink-soft);margin-top:4px;text-align:center;">操作：←→移動・↓加速・Space落下・Cキープ ／ 盤面左右タップ</div>'
      + '</div>'
      + '<div id="coagRecipePanel" class="coag-recipe-col"></div>'
      + '</div>'
      + '</div>';

    const canvas = document.getElementById('coagCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cellW = 50;
    const cellH = 46;
    const w = COLS * cellW; // 400px ワイド盤面！
    const h = ROWS * cellH; // 414px
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const woundCanvas = document.getElementById('coagWoundCanvas');
    let woundCtx = null;
    if (woundCanvas) {
      woundCanvas.width = Math.round(780 * dpr);
      woundCanvas.height = Math.round(114 * dpr);
      woundCtx = woundCanvas.getContext('2d');
      if (woundCtx) woundCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    game = {
      canvas: canvas,
      ctx: ctx,
      woundCanvas: woundCanvas,
      woundCtx: woundCtx,
      wound: createWoundState(course),
      cellW: cellW,
      cellH: cellH,
      w: w,
      h: h,
      course: course,
      targetFibrin: course.targetFibrin,
      maxTime: course.duration,
      timeLeft: course.duration,
      lastVitalAlertSec: 11,
      baseFallSec: course.fallSec,
      minFallSec: course.minFallSec || 0.36,
      running: true,
      score: 0,
      fibrinCount: 0,
      thrombinMade: 0,
      clotsCaught: 0,
      chainCount: 0,
      maxChain: 0,
      pendingClear: false,
      lastDropped: null,
      board: createEmptyBoard(),
      active: null,
      queue: [],
      holdType: null,
      holdUsed: false,
      fallAcc: 0,
      resolving: false,
      resolveTimer: 0,
      flashMsg: '',
      flashTimer: 0,
      particles: [],
      webLines: [],
      pops: [],
      coinMult: eff.coinMult || 1,
      lastTs: performance.now(),
      rafId: null,
      keyHandler: null
    };

    // iPad タッチ・スワイプ操作
    let touchStartX = 0, touchStartY = 0;
    canvas.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches[0]) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    canvas.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0] || !game) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) {
        const rect = canvas.getBoundingClientRect();
        const tapX = e.changedTouches[0].clientX - rect.left;
        move(tapX < rect.width / 2 ? -1 : 1);
      } else if (Math.abs(dx) > Math.abs(dy)) {
        move(dx > 0 ? 1 : -1);
      } else if (dy > 32) {
        hardDrop();
      }
    }, { passive: true });

    game.keyHandler = function (e) {
      if (!game || !game.running) return;
      if (document.querySelector('.modal-backdrop.open')) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); softDrop(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hardDrop(); }
      else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') { e.preventDefault(); holdBlock(); }
    };
    window.addEventListener('keydown', game.keyHandler);

    refillQueue();
    spawnBlock();
    game.rafId = requestAnimationFrame(loop);
  }

  // ==================== リアルタイム傷口＆血管止血モニター（容態別3演出） ====================
  function createWoundState(course) {
    const id = course ? course.id : 'mild';
    const rbcList = [];
    const rbcCount = id === 'severe' ? 18 : (id === 'moderate' ? 14 : 10);
    for (let i = 0; i < rbcCount; i++) {
      rbcList.push({
        x: Math.random() * 780,
        y: 62 + Math.random() * 34,
        vx: (id === 'severe' ? 135 : (id === 'moderate' ? 92 : 56)) + Math.random() * 34,
        r: 5.5 + Math.random() * 2.5
      });
    }
    // 血ぺい内に絡め取られる血球の固定シード位置
    const plugCells = [];
    for (let i = 0; i < 16; i++) {
      plugCells.push({
        ox: (Math.random() - 0.5) * 0.84,
        oy: (Math.random() - 0.5) * 14,
        r: 4.5 + Math.random() * 2.2
      });
    }
    return {
      level: id,
      displayRatio: 0,
      targetRatio: 0,
      sealFlash: 0,
      shockR: 0,
      bandageDrop: 0,
      bleedAcc: 0,
      pulsePhase: 0,
      ecgPhase: 0,
      droplets: [],
      sparks: [],
      rbcList: rbcList,
      plugCells: plugCells,
      toastText: '',
      toastLife: 0
    };
  }

  function triggerWoundSealAction(fibrinCount, targetFibrin) {
    if (!game || !game.wound) return;
    const w = game.wound;
    const ratio = Math.min(1, fibrinCount / Math.max(1, targetFibrin));
    w.targetRatio = ratio;
    w.sealFlash = 1.0;
    w.shockR = 10;
    const pct = Math.round(ratio * 100);
    const wx = w.level === 'mild' ? 430 : 350;
    const wy = 50;
    const sparkCount = ratio >= 1 ? 26 : 16;
    for (let i = 0; i < sparkCount; i++) {
      const a = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.35;
      const spd = 45 + Math.random() * 115;
      w.sparks.push({
        x: wx + (Math.random() - 0.5) * 56,
        y: wy + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 18,
        r: 2.4 + Math.random() * 2.8,
        color: i % 2 === 0 ? '#6ee7b7' : '#fde047',
        life: 0.65 + Math.random() * 0.35
      });
    }

    if (ratio >= 1) {
      w.toastText = w.level === 'mild'
        ? '🩹 傷口完全封鎖！ばんそうこうで保護完了!!'
        : (w.level === 'moderate' ? '✨ 裂傷を完全止血！ガーゼ保護＆バイタル安定!!' : '👑 緊急止血 100%!! 大出血を完全に食い止めた!!');
      const wrap = document.getElementById('coagWoundWrap');
      if (wrap) wrap.classList.add('is-sealed');
    } else {
      w.toastText = w.level === 'mild'
        ? ('🕸️ フィブリン繊維が傷口を閉じていく！（止血 ' + pct + '%）')
        : (w.level === 'moderate' ? ('🕸️ フィブリン網が裂傷を縫合！（止血 ' + pct + '%）') : ('⚡ 緊急フィブリンネット展開！動脈出血を抑制（' + pct + '%）'));
    }
    w.toastLife = 2.4;
  }

  function updateAndDrawWound(dt, ts, highDanger, vitalAlert) {
    if (!game || !game.woundCtx || !game.wound) return;
    const ctx = game.woundCtx;
    const w = game.wound;
    const W = 780;
    const H = 114;
    const lv = w.level;
    const isMild = lv === 'mild';
    const isMod = lv === 'moderate';
    const isSev = lv === 'severe';

    // 止血進捗を滑らかにアニメーション追従
    w.displayRatio += (w.targetRatio - w.displayRatio) * Math.min(1, dt * 6.5);
    if (Math.abs(w.targetRatio - w.displayRatio) < 0.004) w.displayRatio = w.targetRatio;
    const prog = w.displayRatio;
    const openRatio = Math.max(0, 1 - prog);
    const isSealed = w.targetRatio >= 1 && prog >= 0.94;

    if (w.sealFlash > 0) w.sealFlash = Math.max(0, w.sealFlash - dt * 1.45);
    if (w.shockR > 0) {
      w.shockR += dt * 210;
      if (w.shockR > 150) w.shockR = 0;
    }
    if (isSealed) {
      w.bandageDrop = Math.min(1, w.bandageDrop + dt * 3.8);
    }
    if (w.toastLife > 0) w.toastLife = Math.max(0, w.toastLife - dt);

    // 容態別の心拍BPM（止血が進むほど落ち着く！）
    const bpm = isSev ? Math.round(146 - prog * 70) : (isMod ? Math.round(108 - prog * 34) : Math.round(80 - prog * 10));
    w.pulsePhase = (w.pulsePhase + dt * (bpm / 60)) % 1;
    w.ecgPhase += dt * (bpm / 60);
    const systole = Math.exp(-Math.pow((w.pulsePhase - 0.12) / 0.07, 2));

    // 傷口の中心＆幅（容態ごとに傷口の大きさが大きく違う！）
    const wx = isMild ? 430 : 355;
    const baseGap = isSev ? 196 : (isMod ? 142 : 94);
    const currentOpenW = baseGap * openRatio;

    // 血管内の赤血球アニメーション
    for (let i = 0; i < w.rbcList.length; i++) {
      const rb = w.rbcList[i];
      const flowBoost = isSev ? (1 + systole * 0.85) : 1;
      const slowByClot = highDanger ? 0.55 : 1;
      rb.x += rb.vx * flowBoost * slowByClot * dt;
      if (rb.x > W + 16) {
        rb.x = -16;
        rb.y = 62 + Math.random() * 34;
      }
    }

    // 出血ドロップレット生成（止血が進むほど減少し、100%でピタッと止まる！）
    if (openRatio > 0.03) {
      const rate = isSev ? (18 * openRatio * (0.45 + systole * 1.6)) : (isMod ? (10 * openRatio) : (4.5 * openRatio));
      w.bleedAcc += rate * dt;
      while (w.bleedAcc >= 1) {
        w.bleedAcc -= 1;
        const spread = Math.max(10, currentOpenW * 0.42);
        const speedY = isSev ? (115 + systole * 95 + Math.random() * 45) : (isMod ? (78 + Math.random() * 36) : (42 + Math.random() * 22));
        w.droplets.push({
          x: wx + (Math.random() - 0.5) * spread,
          y: 52,
          vx: (Math.random() - 0.5) * (isSev ? 90 : (isMod ? 58 : 28)),
          vy: -speedY,
          r: isSev ? (3.5 + Math.random() * 2.4) : (isMod ? (3.0 + Math.random() * 1.8) : (2.4 + Math.random() * 1.3)),
          life: 0.72
        });
      }
    }
    for (let i = w.droplets.length - 1; i >= 0; i--) {
      const d = w.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += (isSev ? 220 : 165) * dt;
      d.life -= dt;
      if (d.life <= 0 || d.y > 58) w.droplets.splice(i, 1);
    }
    for (let i = w.sparks.length - 1; i >= 0; i--) {
      const sp = w.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 90 * dt;
      sp.life -= dt;
      if (sp.life <= 0) w.sparks.splice(i, 1);
    }

    // ==================== 描画 ====================
    ctx.clearRect(0, 0, W, H);

    // 1. 組織・背景レイヤー（容態別ムード！）
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (isSev) {
      bgGrad.addColorStop(0, isSealed ? '#064e3b' : '#1e1b2e');
      bgGrad.addColorStop(0.45, isSealed ? '#065f46' : '#3b0a18');
      bgGrad.addColorStop(1, '#1a0a0f');
    } else if (isMod) {
      bgGrad.addColorStop(0, isSealed ? '#ecfdf5' : '#fff1f2');
      bgGrad.addColorStop(0.46, isSealed ? '#d1fae5' : '#ffe4e6');
      bgGrad.addColorStop(1, '#fecdd3');
    } else {
      bgGrad.addColorStop(0, isSealed ? '#f0fdf4' : '#fff7ed');
      bgGrad.addColorStop(0.46, isSealed ? '#dcfce7' : '#ffedd5');
      bgGrad.addColorStop(1, '#fde2e4');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 重症モード：左右端の緊急オペ室アラート点滅（止血完了で安心エメラルドに！）
    if (isSev) {
      const alertA = isSealed ? 0.28 : (0.14 + Math.sin(ts * 0.012) * 0.12);
      ctx.fillStyle = isSealed ? ('rgba(16, 185, 129, ' + alertA.toFixed(2) + ')') : ('rgba(239, 68, 68, ' + alertA.toFixed(2) + ')');
      ctx.fillRect(0, 0, 10, H);
      ctx.fillRect(W - 10, 0, 10, H);
    }

    // 2. 血管断面（内腔＋泳ぐ赤血球）
    const lumTop = 55;
    const lumH = 44;
    const lumGrad = ctx.createLinearGradient(0, lumTop, 0, lumTop + lumH);
    lumGrad.addColorStop(0, isSev ? '#b91c1c' : '#dc2626');
    lumGrad.addColorStop(0.5, isSev ? '#ef4444' : '#f43f5e');
    lumGrad.addColorStop(1, isSev ? '#7f1d1d' : '#991b1b');
    ctx.fillStyle = lumGrad;
    ctx.fillRect(0, lumTop, W, lumH);

    // 血管内の泳ぐ赤血球
    w.rbcList.forEach(function (rb) {
      ctx.save();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse ? ctx.ellipse(rb.x, rb.y, rb.r * 1.25, rb.r * 0.78, 0, 0, Math.PI * 2) : ctx.arc(rb.x, rb.y, rb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.ellipse ? ctx.ellipse(rb.x, rb.y, rb.r * 0.55, rb.r * 0.34, 0, 0, Math.PI * 2) : ctx.arc(rb.x, rb.y, rb.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 血栓危険サイン（パズル盤面が天井近くまで詰まったときに血管内に暗赤色の塊が出現！）
    if (highDanger && !isSealed) {
      ctx.save();
      ctx.fillStyle = 'rgba(88, 28, 135, 0.55)';
      ctx.beginPath();
      ctx.arc(wx - baseGap * 0.65, lumTop + 26, 13, 0, Math.PI * 2);
      ctx.arc(wx - baseGap * 0.65 + 14, lumTop + 30, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. 上下の血管壁（上壁は傷口部分だけパックリ開いている！）
    const wallH = isSev ? 11 : (isMod ? 9 : 7);
    const gapL = wx - baseGap / 2;
    const gapR = wx + baseGap / 2;
    ctx.fillStyle = isSev ? '#fda4af' : '#f9a8d4';
    ctx.strokeStyle = isSev ? '#881337' : '#be185d';
    ctx.lineWidth = 2;
    // 上壁 左側
    ctx.fillRect(0, lumTop - wallH, gapL, wallH);
    ctx.strokeRect(-2, lumTop - wallH, gapL + 2, wallH);
    // 上壁 右側
    ctx.fillRect(gapR, lumTop - wallH, W - gapR, wallH);
    ctx.strokeRect(gapR, lumTop - wallH, W - gapR + 2, wallH);
    // 下壁 全体
    ctx.fillRect(0, lumTop + lumH, W, wallH);
    ctx.strokeRect(-2, lumTop + lumH, W + 4, wallH);

    // 4. 出血ドロップレット（まだ塞がっていない中央部から噴き出す！）
    w.droplets.forEach(function (d) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, d.life * 2);
      ctx.fillStyle = isSev ? '#ff1e42' : '#e11d48';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 5. フィブリン網＆絡め取った赤血球（血ぺい栓）が傷口を両側からグイグイ塞いでいく！！
    if (prog > 0.01) {
      const sideCover = (baseGap / 2) * prog;
      const openHalf = (baseGap / 2) * (1 - prog);

      // フィブリンに絡め取られた血ぺいベース（両端から中央へ伸びて合体！）
      ctx.save();
      ctx.fillStyle = 'rgba(190, 18, 60, 0.78)';
      if (prog >= 0.99) {
        drawRoundedRect(ctx, gapL - 4, lumTop - wallH - 3, baseGap + 8, wallH + 14, 7);
        ctx.fill();
      } else {
        drawRoundedRect(ctx, gapL - 3, lumTop - wallH - 2, sideCover + 5, wallH + 12, 6);
        ctx.fill();
        drawRoundedRect(ctx, gapR - sideCover - 2, lumTop - wallH - 2, sideCover + 5, wallH + 12, 6);
        ctx.fill();
      }

      // 血ぺいに絡まった赤血球たち
      const showPlugs = Math.floor(prog * w.plugCells.length);
      for (let i = 0; i < showPlugs; i++) {
        const pc = w.plugCells[i];
        const px = wx + pc.ox * baseGap;
        const distCenter = Math.abs(px - wx);
        if (distCenter >= openHalf * 0.85 || prog >= 0.95) {
          const py = lumTop - 1 + pc.oy * 0.5;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(px, py, pc.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9f1239';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      // 編み込まれるフィブリン繊維メッシュ（層が増えるほど密に輝く！）
      const layers = Math.max(2, Math.ceil(prog * (isSev ? 14 : (isMod ? 11 : 8))));
      ctx.strokeStyle = isSev ? '#fef08a' : '#ecfdf5';
      ctx.lineWidth = isSev ? 2.2 : 1.9;
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = w.sealFlash > 0.1 ? 10 : 3;
      for (let i = 0; i < layers; i++) {
        const frac = i / Math.max(1, layers - 1);
        const yA = lumTop - wallH - 2 + (i % 3) * 5;
        const yB = lumTop + 8 - (i % 3) * 4;
        // 左側フィブリン繊維
        const lx1 = gapL - 4 + frac * Math.max(6, sideCover - 4);
        const lx2 = Math.min(wx - openHalf + 4, lx1 + 26);
        ctx.beginPath(); ctx.moveTo(lx1, yA); ctx.lineTo(lx2, yB); ctx.stroke();
        // 右側フィブリン繊維
        const rx1 = gapR + 4 - frac * Math.max(6, sideCover - 4);
        const rx2 = Math.max(wx + openHalf - 4, rx1 - 26);
        ctx.beginPath(); ctx.moveTo(rx1, yA); ctx.lineTo(rx2, yB); ctx.stroke();
      }
      // 100%封鎖時は中央をまたぐ横繊維で完全に縫合！
      if (prog >= 0.9) {
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 2.4;
        for (let k = 0; k < 4; k++) {
          const yy = lumTop - wallH + k * 4.5;
          ctx.beginPath(); ctx.moveTo(gapL - 6, yy); ctx.lineTo(gapR + 6, yy); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 6. 止血完了時のレベル別フィニッシュ演出！！
    if (isSealed && w.bandageDrop > 0.02) {
      const dropY = -28 + w.bandageDrop * 28;
      ctx.save();
      ctx.translate(0, dropY);
      if (isMild) {
        // 🩹 軽傷：かわいい絆創膏（ばんそうこう）がポンッと貼られる！
        drawRoundedRect(ctx, wx - 56, 26, 112, 24, 12);
        ctx.fillStyle = '#fed7aa';
        ctx.fill();
        ctx.strokeStyle = '#c2410c';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawRoundedRect(ctx, wx - 22, 29, 44, 18, 4);
        ctx.fillStyle = '#fff7ed';
        ctx.fill();
        ctx.strokeStyle = '#fdba74';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // 絆創膏の通気孔ドット
        ctx.fillStyle = '#ea580c';
        [-42, -34, 34, 42].forEach(function (dx) {
          ctx.beginPath(); ctx.arc(wx + dx, 34, 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(wx + dx, 42, 1.5, 0, Math.PI * 2); ctx.fill();
        });
      } else if (isMod) {
        // 🩹 中等症：白い医療用ガーゼ＆クロス固定テープ！
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(wx - 88, 32, 176, 11);
        drawRoundedRect(ctx, wx - 54, 22, 108, 30, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#10b981';
        ctx.font = '900 11px "Hiragino Maru Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✚ 医療ガーゼ止血完了', wx, 37);
      } else {
        // 👑 重症：エメラルド緊急オペ完全封鎖シールド！
        drawRoundedRect(ctx, wx - 104, 21, 208, 28, 14);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px "Hiragino Maru Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✨ EMERGENCY CLEAR：完全止血!!', wx, 35);
      }
      ctx.restore();
    }

    // 7. 止血フラッシュ衝撃波＆キラキラ粒子
    if (w.shockR > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - w.shockR / 150) * 0.85;
      ctx.strokeStyle = isSev ? '#fde047' : '#34d399';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(wx, lumTop - 2, w.shockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    w.sparks.forEach(function (sp) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, sp.life * 2);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 8. 左上ステータスボックス（容態名＆リアルタイム止血率ゲージ）
    ctx.save();
    drawRoundedRect(ctx, 14, 10, 182, 42, 10);
    ctx.fillStyle = isSev ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 253, 248, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isSealed ? '#10b981' : (isSev ? '#ef4444' : '#f43f5e');
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const pct = Math.round(prog * 100);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 10.5px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.fillStyle = isSev ? '#fecaca' : '#9f1239';
    const titleStr = isSev ? '🚨 重症：動脈大出血' : (isMod ? '🩸 中等症：静脈裂傷' : '🩹 軽傷：毛細血管の傷');
    ctx.fillText(titleStr, 23, 23);

    // 止血バー
    drawRoundedRect(ctx, 23, 33, 114, 10, 5);
    ctx.fillStyle = isSev ? '#334155' : '#e2e8f0';
    ctx.fill();
    if (prog > 0) {
      drawRoundedRect(ctx, 23, 33, Math.max(8, 114 * prog), 10, 5);
      ctx.fillStyle = isSealed ? '#10b981' : '#f59e0b';
      ctx.fill();
    }
    ctx.font = '900 10.5px sans-serif';
    ctx.fillStyle = isSealed ? '#10b981' : (isSev ? '#fde047' : '#b45309');
    ctx.fillText('止血 ' + pct + '%', 142, 38);
    ctx.restore();

    // 9. 右側モニター（中等症・重症はリアルタイム心電図ECG波形！軽傷は傷口ステータス！）
    const isVitalDrop = !!vitalAlert && !isSealed;
    const alertBlink = Math.sin(ts * 0.016) > 0;
    if (isVitalDrop) {
      ctx.save();
      ctx.strokeStyle = alertBlink ? 'rgba(220, 38, 38, 0.85)' : 'rgba(239, 68, 68, 0.25)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
      ctx.restore();
    }

    if (isMod || isSev) {
      const mx = 568, my = 10, mw = 196, mh = 94;
      ctx.save();
      drawRoundedRect(ctx, mx, my, mw, mh, 10);
      ctx.fillStyle = isVitalDrop && alertBlink ? '#2b0910' : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = isSealed ? '#10b981' : (isVitalDrop ? '#ef4444' : (isSev ? '#ef4444' : '#38bdf8'));
      ctx.lineWidth = isVitalDrop ? 2.6 : 2;
      ctx.stroke();

      // グリッド
      ctx.strokeStyle = isVitalDrop ? 'rgba(248, 113, 113, 0.20)' : 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = mx + 24; gx < mx + mw; gx += 24) {
        ctx.beginPath(); ctx.moveTo(gx, my + 20); ctx.lineTo(gx, my + mh - 6); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(mx + 6, my + 58); ctx.lineTo(mx + mw - 6, my + 58); ctx.stroke();

      // ヘッダー（心拍数BPM）
      ctx.font = '900 10px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isSealed ? '#34d399' : (isVitalDrop ? '#fca5a5' : (isSev ? '#f87171' : '#7dd3fc'));
      ctx.fillText(isVitalDrop ? '⚠️ VITAL LOW' : (isSev ? 'OR MONITOR' : 'VITAL ECG'), mx + 9, my + 13);
      ctx.textAlign = 'right';
      ctx.font = '900 12px monospace';
      ctx.fillText('♥ ' + (isVitalDrop ? Math.min(182, bpm + 26) : bpm) + ' BPM', mx + mw - 9, my + 13);

      // P-QRS-T 波形トレース
      ctx.strokeStyle = isSealed ? '#34d399' : (isVitalDrop ? '#ff3b5c' : (isSev ? '#fb7185' : '#38bdf8'));
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const baseY = my + 62;
      for (let i = 0; i <= 76; i++) {
        const px = mx + 8 + (i / 76) * (mw - 16);
        const ph = (w.ecgPhase * (isVitalDrop ? 1.85 : 1.4) - (1 - i / 76) * 2.2) % 1;
        const f = ph < 0 ? ph + 1 : ph;
        let dy = 0;
        if (f > 0.12 && f < 0.22) dy = -5 * Math.sin(((f - 0.12) / 0.10) * Math.PI);
        else if (f > 0.28 && f < 0.32) dy = 6;
        else if (f >= 0.32 && f < 0.37) dy = -(isSev || isVitalDrop ? 28 : 22);
        else if (f >= 0.37 && f < 0.42) dy = 11;
        else if (f > 0.52 && f < 0.68) dy = -8 * Math.sin(((f - 0.52) / 0.16) * Math.PI);
        if (i === 0) ctx.moveTo(px, baseY + dy);
        else ctx.lineTo(px, baseY + dy);
      }
      ctx.stroke();

      ctx.font = '900 9.5px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isSealed ? '#6ee7b7' : (isVitalDrop ? '#fde047' : '#cbd5e1');
      ctx.fillText(
        isSealed ? 'バイタル安定・止血完了'
          : (isVitalDrop ? ('🚨 バイタル低下！あと ' + Math.ceil(game.timeLeft) + '秒！')
            : (highDanger ? '⚠️ 血栓形成に警戒！' : 'フィブリンで止血せよ！')),
        mx + mw / 2, my + mh - 11
      );
      ctx.restore();
    } else {
      // 軽傷：右側にわかりやすい傷口ガイドピル（残り10秒未満はバイタル低下アラート！）
      ctx.save();
      drawRoundedRect(ctx, 590, 12, 178, 36, 10);
      ctx.fillStyle = isVitalDrop ? (alertBlink ? '#dc2626' : '#991b1b') : 'rgba(255, 253, 248, 0.92)';
      ctx.fill();
      ctx.strokeStyle = isSealed ? '#10b981' : (isVitalDrop ? '#fde047' : '#f472b6');
      ctx.lineWidth = isVitalDrop ? 2.2 : 1.6;
      ctx.stroke();
      ctx.font = '900 10.5px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isSealed ? '#047857' : (isVitalDrop ? '#fffdf8' : '#be185d');
      ctx.fillText(
        isSealed ? '🩹 ばんそうこう貼付完了！'
          : (isVitalDrop ? ('🚨 バイタル低下！あと ' + Math.ceil(game.timeLeft) + '秒')
            : ('🕸️ あと ' + Math.max(0, game.targetFibrin - game.fibrinCount) + ' 個で傷口封鎖！')),
        679, 30
      );
      ctx.restore();
    }

    // 10. 傷口封鎖アクション時のフローティングトースト（または残り10秒バイタル低下アラート）
    if (w.toastLife > 0 && w.toastText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, w.toastLife * 1.4);
      drawRoundedRect(ctx, wx - 165, 5, 330, 22, 11);
      ctx.fillStyle = isSealed ? 'rgba(6, 95, 70, 0.94)' : 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.strokeStyle = isSealed ? '#6ee7b7' : '#fde047';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = '900 11px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffdf8';
      ctx.fillText(w.toastText, wx, 16);
      ctx.restore();
    } else if (isVitalDrop) {
      ctx.save();
      drawRoundedRect(ctx, wx - 160, 5, 320, 22, 11);
      ctx.fillStyle = alertBlink ? 'rgba(220, 38, 38, 0.94)' : 'rgba(127, 29, 29, 0.90)';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = '900 11px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffdf8';
      ctx.fillText('🚨 バイタル低下中！失血性ショックまであと ' + Math.ceil(game.timeLeft) + ' 秒！', wx, 16);
      ctx.restore();
    }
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

  function drawBlock(ctx, c, r, typeId, alpha, nowTs) {
    const cw = game.cellW;
    const ch = game.cellH;
    const x = c * cw + 2;
    const y = r * ch + 2;
    const bw = cw - 4;
    const bh = ch - 4;
    const bm = BLOCK_META[typeId] || BLOCK_META[0];
    const isThrombin = typeId === THROMBIN_ID;

    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    if (isThrombin) {
      const pulse = 8 + Math.sin(nowTs * 0.01) * 5;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = pulse;
    }

    drawRoundedRect(ctx, x, y, bw, bh, 9);
    ctx.fillStyle = bm.color;
    ctx.fill();
    ctx.lineWidth = isThrombin ? 3 : 2.1;
    ctx.strokeStyle = bm.border;
    ctx.stroke();

    drawRoundedRect(ctx, x + 4, y + 3, bw - 8, 5, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = bm.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const f1 = (bm.id === 1 || bm.id === 6 || isThrombin) ? 11.2 : 9.2;
    const f2 = (bm.id === 2 || isThrombin) ? 8.1 : 8.9;
    ctx.font = '900 ' + f1 + 'px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.fillText(bm.line1, x + bw / 2, y + bh * 0.39);
    ctx.font = '900 ' + f2 + 'px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.fillText(bm.line2, x + bw / 2, y + bh * 0.72);
    ctx.restore();
  }

  function loop(ts) {
    if (!game || !game.running) return;
    const dt = Math.min(0.05, (ts - game.lastTs) / 1000);
    game.lastTs = ts;

    if (!game.pendingClear) {
      game.timeLeft = Math.max(0, game.timeLeft - dt);
    }
    const vitalAlert = !game.pendingClear && game.timeLeft > 0 && game.timeLeft <= 10.0;
    if (vitalAlert) {
      const curSec = Math.ceil(game.timeLeft);
      if (curSec < game.lastVitalAlertSec) {
        game.lastVitalAlertSec = curSec;
        if (window.playTone) window.playTone(curSec <= 3 ? 'vitalAlertUrgent' : 'vitalAlert');
      }
    }
    if (game.flashTimer > 0) game.flashTimer = Math.max(0, game.flashTimer - dt);

    if (game.resolving) {
      game.resolveTimer -= dt;
      if (game.resolveTimer <= 0) {
        resolveStep();
        if (!game || !game.running) return;
      }
    } else if (game.active) {
      const elapsed = game.maxTime - game.timeLeft;
      const fallInterval = Math.max(game.minFallSec, game.baseFallSec - elapsed * 0.0024);
      game.fallAcc += dt;
      if (game.fallAcc >= fallInterval) {
        game.fallAcc = 0;
        if (canPlace(game.active.c, game.active.r + 1)) {
          game.active.r += 1;
        } else {
          lockActiveBlock();
          if (!game || !game.running) return;
        }
      }
    }

    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.webLines.length - 1; i >= 0; i--) {
      game.webLines[i].life -= dt;
      if (game.webLines[i].life <= 0) game.webLines.splice(i, 1);
    }
    for (let i = game.pops.length - 1; i >= 0; i--) {
      game.pops[i].y -= 32 * dt;
      game.pops[i].life -= dt;
      if (game.pops[i].life <= 0) game.pops.splice(i, 1);
    }

    // 盤面描画
    const ctx = game.ctx;
    ctx.clearRect(0, 0, game.w, game.h);
    ctx.fillStyle = '#291519';
    ctx.fillRect(0, 0, game.w, game.h);

    ctx.strokeStyle = 'rgba(255,220,220,0.09)';
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath(); ctx.moveTo(c * game.cellW, 0); ctx.lineTo(c * game.cellW, game.h); ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * game.cellH); ctx.lineTo(game.w, r * game.cellH); ctx.stroke();
    }

    // 血栓危険ライン警告
    let highDanger = false;
    for (let c = 0; c < COLS; c++) {
      if (game.board[1][c] || game.board[2][c]) highDanger = true;
    }
    ctx.fillStyle = highDanger ? ('rgba(239,68,68,' + (0.20 + Math.sin(ts * 0.014) * 0.12).toFixed(2) + ')') : 'rgba(244,63,94,0.14)';
    ctx.fillRect(0, 0, game.w, game.cellH);
    ctx.strokeStyle = highDanger ? '#ef4444' : 'rgba(248,113,113,0.45)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, game.cellH); ctx.lineTo(game.w, game.cellH); ctx.stroke();
    ctx.setLineDash([]);
    if (highDanger) {
      ctx.font = '900 10.5px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fecaca';
      ctx.fillText('⚠️ 血栓危険ライン！上まで詰まると失敗！', game.w / 2, 14);
    }

    // 盤面のブロック描画
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (game.board[r][c]) drawBlock(ctx, c, r, game.board[r][c].type, 1, ts);
      }
    }

    // 異種5因子同士の連結ライン＆進捗ピル（同種重複には線を引かない！）
    const groups = findDistinctFactorGroups();
    groups.forEach(function (gr) {
      if (gr.distinctCount < 2) return;
      const cellTypeMap = {};
      gr.cells.forEach(function (pos) { cellTypeMap[pos[0] + ',' + pos[1]] = pos[2]; });
      ctx.save();
      ctx.strokeStyle = gr.distinctCount >= 4 ? '#fde047' : 'rgba(253, 224, 71, 0.58)';
      ctx.lineWidth = gr.distinctCount >= 4 ? 3.8 : 2.5;
      gr.cells.forEach(function (pos) {
        const pr = pos[0], pc = pos[1], pt = pos[2];
        const x1 = (pc + 0.5) * game.cellW, y1 = (pr + 0.5) * game.cellH;
        const rKey = pr + ',' + (pc + 1);
        if (cellTypeMap[rKey] !== undefined && cellTypeMap[rKey] !== pt) {
          ctx.beginPath(); ctx.moveTo(x1 + 13, y1); ctx.lineTo(x1 + game.cellW - 13, y1); ctx.stroke();
        }
        const dKey = (pr + 1) + ',' + pc;
        if (cellTypeMap[dKey] !== undefined && cellTypeMap[dKey] !== pt) {
          ctx.beginPath(); ctx.moveTo(x1, y1 + 11); ctx.lineTo(x1, y1 + game.cellH - 11); ctx.stroke();
        }
      });
      let topPos = gr.cells[0];
      gr.cells.forEach(function (pos) { if (pos[0] < topPos[0]) topPos = pos; });
      const bx = (topPos[1] + 0.5) * game.cellW;
      const by = Math.max(12, topPos[0] * game.cellH + 3);
      drawRoundedRect(ctx, bx - 17, by - 9, 34, 16, 8);
      ctx.fillStyle = gr.distinctCount >= 4 ? '#d97706' : '#4c1d95';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = '900 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(gr.distinctCount + '/5', bx, by - 0.5);
      ctx.restore();
    });

    // 落下ゴースト＋現在落下中ブロック
    if (game.active) {
      let ghostR = game.active.r;
      while (canPlace(game.active.c, ghostR + 1)) ghostR += 1;
      drawBlock(ctx, game.active.c, ghostR, game.active.type, 0.28, ts);
      drawBlock(ctx, game.active.c, game.active.r, game.active.type, 1, ts);
    }

    // フィブリン網ライン・パーティクル・ポップ文字
    game.webLines.forEach(function (wl) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, wl.life * 2);
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(wl.x1, wl.y1); ctx.lineTo(wl.x2, wl.y2); ctx.stroke();
      ctx.restore();
    });
    for (let i = 0; i < game.particles.length; i++) {
      const p = game.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < game.pops.length; i++) {
      const p = game.pops[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.font = '900 14.5px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    // リアルタイム傷口＆血管止血モニター更新・描画
    updateAndDrawWound(dt, ts, highDanger, vitalAlert);

    // HUD数値更新
    const tEl = document.getElementById('coagTime');
    const bFill = document.getElementById('coagBloodFill');
    const fibEl = document.getElementById('coagFibrin');
    const thrEl = document.getElementById('coagThrombin');
    const scEl = document.getElementById('coagScore');
    const fEl = document.getElementById('coagFlashBar');
    const wWrap = document.getElementById('coagWoundWrap');
    if (wWrap) wWrap.classList.toggle('is-vital-alert', vitalAlert);
    if (tEl) {
      tEl.textContent = game.timeLeft.toFixed(1) + '秒';
      tEl.classList.toggle('is-urgent', vitalAlert);
    }
    if (bFill) {
      bFill.style.width = Math.min(100, (game.timeLeft / game.maxTime) * 100) + '%';
      bFill.classList.toggle('is-urgent', game.timeLeft <= 25);
    }
    if (fibEl) fibEl.textContent = game.fibrinCount + ' / ' + game.targetFibrin;
    if (thrEl) thrEl.textContent = String(game.thrombinMade);
    if (scEl) scEl.textContent = game.score.toLocaleString();
    if (fEl && game.flashTimer > 0 && game.flashMsg) {
      fEl.textContent = game.flashMsg;
      fEl.className = 'coag-flash-bar is-active';
    } else if (fEl && vitalAlert) {
      fEl.textContent = '🚨 バイタル低下アラート！残り ' + game.timeLeft.toFixed(1) + '秒で失血性ショック！急いでフィブリンを完成させよう！';
      fEl.className = 'coag-flash-bar is-vital-alert';
    } else if (fEl) {
      fEl.textContent = '5因子（プロトロ・Ca²⁺・トロンボP・様々な凝固因子・血小板因子）を1個ずつ隣どうしにつなげよう！';
      fEl.className = 'coag-flash-bar';
    }

    if (game.timeLeft <= 0 && !game.pendingClear) {
      finishGame('shock');
      return;
    }
    game.rafId = requestAnimationFrame(loop);
  }

  // ==================== 3種類の結末と個別評価 ====================
  function finishGame(reason) {
    if (!game) return;
    const isClear = reason === 'clear';
    const isThrombus = reason === 'thrombus';
    const timeBonus = isClear ? Math.round(game.timeLeft * 35) : 0;
    const finalScore = game.score + timeBonus;
    const fibrin = game.fibrinCount;
    const target = game.targetFibrin;
    const thrombinMade = game.thrombinMade;
    const clotsCaught = game.clotsCaught;
    const remainSec = game.timeLeft;
    const course = game.course;
    const coinMult = (game.coinMult || 1) * (course.rewardMult || 1);
    stop();

    const state = window.FujimiApp.state;
    let rank, rankLabel, outcomeHeroCls, outcomeKicker, outcomeTitle, outcomeLead, medBoxHtml, mood, baseCoin;

    if (isClear) {
      rank = remainSec >= course.duration * 0.42 ? 'S' : (remainSec >= course.duration * 0.18 ? 'A' : 'B');
      rankLabel = rank;
      outcomeHeroCls = 'coag-res-clear';
      outcomeKicker = '🎉 HEMOSTASIS COMPLETE — ' + course.name + ' 止血成功!!';
      outcomeTitle = '失血性ショックを阻止し、止血に成功！';
      outcomeLead = '残り ' + remainSec.toFixed(1) + '秒を残して目標のフィブリン ' + fibrin + '個を完成！（残り時間ボーナス +' + timeBonus.toLocaleString() + ' pt）';
      mood = 'celebrate';
      baseCoin = rank === 'S' ? 170 : (rank === 'A' ? 130 : 95);
      medBoxHtml = '🩸 <strong>止血成功のメカニズム復習：</strong><br>'
        + '① プロトロンビン・Ca²⁺・トロンボプラスチン・<strong>様々な凝固因子</strong>・血小板因子の5つがそろい <strong>トロンビン（酵素）</strong> を合成！<br>'
        + '② トロンビンが <strong>フィブリノーゲン → フィブリン</strong>（繊維状タンパク質）へ変換！<br>'
        + '③ フィブリンの網が血球をからめとって <strong>血ぺい</strong> を形成して止血！治癒後は <strong>プラスミン（線溶）</strong> が不要なフィブリンを分解します。';
    } else if (isThrombus) {
      rank = 'C';
      rankLabel = '血栓';
      outcomeHeroCls = 'coag-res-thrombus';
      outcomeKicker = '⚠️ THROMBOSIS ALERT — ' + course.name + '（失敗）';
      outcomeTitle = '⚠️ 血栓ができてしまった！';
      outcomeLead = 'ブロックを消しきれずに血管の上端まで詰まり、血流が途絶えてしまいました…（フィブリン ' + fibrin + ' / ' + target + '個）';
      mood = 'worried';
      baseCoin = Math.min(45, 20 + fibrin * 10);
      medBoxHtml = '⚠️ <strong>なぜ「血栓」は危険なのか？（プリントNo.2重要ポイント）</strong><br>'
        + '・血管内に不要な塊（<strong>血栓</strong>）ができて詰まると、その先へ酸素が届かなくなり、<strong>脳梗塞・心筋梗塞・エコノミークラス症候群（肺血栓塞栓症）</strong>を引き起こします！<br>'
        + '・攻略のコツ：同じ因子はまとめて消せないため、8列の広い盤面を活かして「5種1セット」を左右に分けて組み、<strong>🔴血球</strong>のそばでフィブリンを完成させよう！';
    } else {
      rank = 'C';
      rankLabel = '失血';
      outcomeHeroCls = 'coag-res-shock';
      outcomeKicker = '🚨 HEMORRHAGIC SHOCK — ' + course.name + '（失敗）';
      outcomeTitle = '💔 失血性ショックに至ってしまった…';
      outcomeLead = '時間内にフィブリン ' + target + '個を完成できず、出血を止められませんでした…（達成：' + fibrin + ' / ' + target + '個）';
      mood = 'worried';
      baseCoin = Math.min(50, 20 + fibrin * 12);
      medBoxHtml = '🩸 <strong>失血性ショックを防ぐための攻略ポイント：</strong><br>'
        + '・ヒトの血液総量は体重の約 <strong>1/13（成人で約4〜5L）</strong>。大量出血が続くと血圧が急低下して<strong>失血性ショック</strong>に陥ります！<br>'
        + '・攻略のコツ：右側の <strong>5因子チェックリスト（✓/未）</strong> を見ながら、足りない因子を隣にどんどん ⬇落とす（Spaceキー）でスピード合成しよう！';
    }

    const coinGain = Math.round(baseCoin * coinMult);
    state.coins = (state.coins || 0) + coinGain;
    const isNew = isClear && finalScore > (state.coagBestScore || 0);
    if (isNew) state.coagBestScore = finalScore;
    if (fibrin > (state.coagBestClots || 0)) state.coagBestClots = fibrin;

    const logOutcome = isClear ? ('止血クリア(' + course.badge + ')・フィブリン' + fibrin + '個') : (isThrombus ? ('失敗：血栓形成(' + course.badge + '・' + fibrin + '/' + target + ')') : ('失敗：失血性ショック(' + course.badge + '・' + fibrin + '/' + target + ')'));
    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'coag',
        title: '🩸 血液凝固カスケード・ブロック',
        detail: logOutcome + '・' + finalScore.toLocaleString() + ' pt',
        rank: rank,
        coins: coinGain
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone(isClear ? 'fanfare' : 'ng');

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="result-hero">'
      + '<div class="coag-res-banner ' + outcomeHeroCls + '">'
      + '<div style="font-size:11px;font-weight:900;letter-spacing:0.08em;opacity:0.92;">' + esc(outcomeKicker) + '</div>'
      + '<h2 style="margin:4px 0 3px;font-size:21px;font-weight:900;">' + outcomeTitle + '</h2>'
      + '<div style="font-size:12.5px;font-weight:800;opacity:0.94;">' + outcomeLead + '</div>'
      + '</div>'

      + '<div style="margin-top:10px;display:flex;justify-content:center;">' + window.FujimiArt.getFujijikaHTML(mood, 118) + '</div>'
      + '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
      + '<span class="rank-badge rank-' + rank + '" style="min-width:56px;height:52px;padding:0 10px;font-size:' + (rankLabel.length > 1 ? '17px' : '26px') + ';">' + rankLabel + '</span>'
      + '<span class="result-score" style="margin:0;">' + finalScore.toLocaleString() + ' <span style="font-size:16px;">pt</span></span>'
      + '</div>'
      + (isNew ? '<div><span class="combo-pill">🏆 止血クリア自己ベスト更新！</span></div>' : '')
      + '<div style="font-size:13.5px;font-weight:900;color:var(--ink);margin-top:6px;">'
      + '🕸️ フィブリン：<strong>' + fibrin + ' / ' + target + ' 個</strong> ／ ⚡ トロンビン：<strong>' + thrombinMade + ' 回</strong> ／ 🩸 血球絡め取り：<strong>' + clotsCaught + ' 個</strong>'
      + '</div>'
      + '<div class="memo-box" style="max-width:560px;margin:12px auto;text-align:left;">' + medBoxHtml + '</div>'
      + '<div style="margin:12px 0;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
      + '<span class="coin-pill">🪙 獲得コイン：+' + coinGain + ' HM</span>'
      + '<span class="coin-pill" style="background:var(--mint-light);border-color:var(--mint);color:var(--mint-dark);">🩺 所持：' + state.coins + ' HM</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px;">'
      + '<button class="btn btn-coral btn-lg" onclick="FujimiCoagPuzzle.startGame()">🔄 もう一度挑戦する！</button>'
      + '<button class="btn btn-sky" onclick="FujimiCoagPuzzle.open()">🏥 患者の容態を選び直す</button>'
      + '<button class="btn btn-cream" onclick="goLobby()">病院ロビーへ戻る</button>'
      + '</div>'
      + '</div></div>';
  }

  window.FujimiCoagPuzzle = {
    open: open,
    start: open,
    startGame: startGame,
    stop: stop,
    isActive: isActive,
    selectCourse: selectCourse,
    move: move,
    softDrop: softDrop,
    hardDrop: hardDrop,
    holdBlock: holdBlock,
    rotate: holdBlock
  };
})();
