// ============================================================================
// Interactive Visual Diagrams & Simulators inside Battle Quizzes
// - Body Fluids / Lymph Flow / Coagulation Cascade / Serum vs Plasma
// - Kinki Univ. Left Ventricle PV-Loop / Gunma Univ. Circulation Diagram
// - Interactive O2 Dissociation Curve / Fetus & Myoglobin Comparison
// - Nephron Filtration-Reabsorption / Osmosis RBC / Inulin Table / Kochi Univ. Graph
// ★ 解答前（isAnswered=false）は答えに直結する語句・数値・強調を【？】マスクし、
//   解答後（isAnswered=true）に完全な「✅ 解答図解」へ自動で切り替わります。
// ============================================================================
(function () {
  'use strict';

  const labStates = {};

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLabState(labId, defaults) {
    if (!labStates[labId]) labStates[labId] = Object.assign({}, defaults);
    return labStates[labId];
  }

  function resetLabState(labId) {
    delete labStates[labId];
  }

  function refreshQuiz() {
    if (window.FujimiBattle && typeof window.FujimiBattle.rerender === 'function') {
      window.FujimiBattle.rerender();
    }
  }

  function setExploreO2(labId, val) {
    const st = getLabState(labId, { o2: 30, co2: 60 });
    st.o2 = Number(val);
    refreshQuiz();
  }

  function setExploreCO2(labId, val) {
    const st = getLabState(labId, { o2: 30, co2: 60 });
    st.co2 = Number(val);
    if (window.playTone) window.playTone('tap');
    refreshQuiz();
  }

  // Smooth Sigmoid O2 Dissociation Curve Approximation (CO2=40 -> P50~25, CO2=60 -> P50~32)
  function hbPct(o2, co2) {
    if (o2 <= 0) return 0;
    const p50 = co2 <= 40 ? 25 : 32;
    const n = 2.75;
    const raw = (Math.pow(o2, n) / (Math.pow(o2, n) + Math.pow(p50, n))) * 97.5;
    return Math.min(98, Math.max(0, Math.round(raw)));
  }

  function renderVisual(v, labId, isAnswered) {
    if (!v) return '';
    const id = labId || 'vis_default';
    const rev = !!isAnswered;

    // 1. Body Fluids 3-Type Diagram
    if (v.type === 'bodyFluids') {
      return '<div class="visual-box">'
        + '<div class="visual-caption">' + (rev ? '✅ 解答図解：3種類の体液（血液・組織液・リンパ液）' : '💧 脊椎動物の3種類の体液（空欄【 ？ 】の液体は？）') + '</div>'
        + '<svg width="100%" viewBox="0 0 420 132" style="max-width:430px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="6" y="8" width="408" height="116" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        // Capillary (right)
        + '<rect x="292" y="20" width="106" height="92" rx="14" fill="#fde2e4" stroke="#d95b6a" stroke-width="2.2"/>'
        + '<text x="345" y="42" text-anchor="middle" font-size="12" font-weight="900" fill="#a63d5c">毛細血管（血液）</text>'
        + '<circle cx="322" cy="70" r="9" fill="#e54d58"/><circle cx="348" cy="84" r="9" fill="#e54d58"/><circle cx="372" cy="64" r="8" fill="#f7c96b"/>'
        + '<text x="345" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="#7c2d3a">血しょう＋血球</text>'
        // Tissue fluid (center)
        + '<rect x="148" y="20" width="118" height="92" rx="14" fill="' + (rev ? '#fef3c7' : '#fef5df') + '" stroke="' + (rev ? '#d97706' : '#d9a13b') + '" stroke-width="' + (rev ? '2.6' : '2.2') + '"' + (rev ? '' : ' stroke-dasharray="5,3"') + '/>'
        + '<text x="207" y="42" text-anchor="middle" font-size="12" font-weight="900" fill="#9a630a">' + (rev ? '組織液' : '組織のあいだ') + '</text>'
        + '<circle cx="176" cy="72" r="12" fill="#f9d8a7" stroke="#b9834b" stroke-width="1.8"/><circle cx="176" cy="72" r="4" fill="#b9834b"/>'
        + '<circle cx="234" cy="74" r="12" fill="#f9d8a7" stroke="#b9834b" stroke-width="1.8"/><circle cx="234" cy="74" r="4" fill="#b9834b"/>'
        + '<text x="207" y="104" text-anchor="middle" font-size="10" font-weight="900" fill="' + (rev ? '#b45309' : '#c2410c') + '">' + (rev ? '細胞を浸し物質交換' : '細胞を浸す液体＝【 ？ 】') + '</text>'
        // Lymph (left)
        + '<rect x="20" y="20" width="102" height="92" rx="14" fill="#e3f7ef" stroke="#4aa988" stroke-width="2.2"/>'
        + '<text x="71" y="42" text-anchor="middle" font-size="12" font-weight="900" fill="#2d8368">リンパ管</text>'
        + '<circle cx="56" cy="74" r="9" fill="#9be0c8" stroke="#2d8368" stroke-width="1.8"/>'
        + '<circle cx="86" cy="72" r="9" fill="#9be0c8" stroke="#2d8368" stroke-width="1.8"/>'
        + '<text x="71" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="#2d8368">リンパ液・リンパ球</text>'
        // Arrows
        + '<path d="M290 54 L268 54" stroke="#c95550" stroke-width="3.2"/>'
        + '<path d="M268 78 L290 78" stroke="#2e719c" stroke-width="3.2"/>'
        + '<polygon points="292,78 284,73 284,83" fill="#2e719c"/>'
        + '<polygon points="266,54 274,49 274,59" fill="#c95550"/>'
        + '<path d="M146 66 L124 66" stroke="#2d8368" stroke-width="3.2"/>'
        + '<polygon points="122,66 130,61 130,71" fill="#2d8368"/>'
        + '</svg></div>';
    }

    // 2. Lymph Flow Ratio Diagram
    if (v.type === 'lymphFlow') {
      return '<div class="visual-box">'
        + '<div class="visual-caption">' + (rev ? '✅ 解答図解：リンパ液は左右の鎖骨下静脈で血液と合流！' : '💚 リンパ液の流れ（右リンパ本幹 約1/4 ＆ 胸管 約3/4）') + '</div>'
        + '<svg width="100%" viewBox="0 0 380 124" style="max-width:390px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="372" height="116" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<rect x="18" y="18" width="150" height="88" rx="12" fill="#fef5df" stroke="#e6a83a" stroke-width="2"/>'
        + '<text x="93" y="40" text-anchor="middle" font-size="11.5" font-weight="900" fill="#a66f12">からだの右（右上半身）</text>'
        + '<text x="93" y="64" text-anchor="middle" font-size="18" font-weight="900" fill="#b45309">約 1/4</text>'
        + '<text x="93" y="88" text-anchor="middle" font-size="10.2" font-weight="900" fill="' + (rev ? '#b45309' : '#6f5d4d') + '">' + (rev ? '右リンパ本幹 → 右鎖骨下静脈' : '右リンパ本幹 → 右の【？】') + '</text>'
        + '<rect x="184" y="18" width="178" height="88" rx="12" fill="#e3f7ef" stroke="#4aa988" stroke-width="2"/>'
        + '<text x="273" y="40" text-anchor="middle" font-size="11.5" font-weight="900" fill="#2d8368">左上半身 ＋ 下半身すべて</text>'
        + '<text x="273" y="64" text-anchor="middle" font-size="18" font-weight="900" fill="#0f766e">約 3/4（右の約3倍）</text>'
        + '<text x="273" y="88" text-anchor="middle" font-size="10.2" font-weight="900" fill="' + (rev ? '#0f766e' : '#2d8368') + '">' + (rev ? '胸管 → 左鎖骨下静脈 → 上大静脈' : '胸管 → 左の【？】 → 上大静脈') + '</text>'
        + '</svg></div>';
    }

    // 3. Coagulation Cascade Flow（解答前は問われる因子を【？】マスク！解答後に完全図解を開示！）
    if (v.type === 'coagFlow') {
      const step = v.step || 1;
      if (!rev) {
        const cap = step === 1
          ? '🩸 血液凝固の出発点（空欄【 ？ 】に入る有形成分は？）'
          : '🩸 トロンビン生成の反応（空欄 ①・②・③ に入る3因子の組み合わせは？）';
        const box1Text = step === 1 ? '【 ？ 】 → 血小板因子' : '① 【 ？ 】（血小板から）';
        const box2Text = step === 1 ? '傷口 → トロンボプラスチン' : '② 【 ？ 】（傷口から）';
        const box3Text = step === 1 ? '血しょう中 Ca²⁺ 他' : '③ 【 ？ 】（血しょう中）';
        const b1Dash = ' stroke-dasharray="5,3"';
        const b2Dash = step === 2 ? ' stroke-dasharray="5,3"' : '';
        const b3Dash = step === 2 ? ' stroke-dasharray="5,3"' : '';
        return '<div class="visual-box">'
          + '<div class="visual-caption">' + cap + '</div>'
          + '<svg width="100%" viewBox="0 0 420 120" style="max-width:430px;" xmlns="http://www.w3.org/2000/svg">'
          + '<rect x="4" y="4" width="412" height="112" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
          + '<rect x="12" y="15" width="128" height="27" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2.2"' + b1Dash + '/>'
          + '<text x="76" y="32" text-anchor="middle" font-size="10.2" font-weight="900" fill="#b45309">' + box1Text + '</text>'
          + '<rect x="12" y="47" width="128" height="27" rx="8" fill="' + (step === 2 ? '#fee2e2' : '#f8fafc') + '" stroke="' + (step === 2 ? '#dc2626' : '#cbd5e1') + '" stroke-width="' + (step === 2 ? '2.2' : '1.6') + '"' + b2Dash + '/>'
          + '<text x="76" y="64" text-anchor="middle" font-size="9.8" font-weight="900" fill="' + (step === 2 ? '#b91c1c' : '#64748b') + '">' + box2Text + '</text>'
          + '<rect x="12" y="79" width="128" height="27" rx="8" fill="' + (step === 2 ? '#e0f2fe' : '#f8fafc') + '" stroke="' + (step === 2 ? '#0284c7' : '#cbd5e1') + '" stroke-width="' + (step === 2 ? '2.2' : '1.6') + '"' + b3Dash + '/>'
          + '<text x="76" y="96" text-anchor="middle" font-size="10" font-weight="900" fill="' + (step === 2 ? '#0369a1' : '#64748b') + '">' + box3Text + '</text>'
          // Step 1 -> Thrombin
          + '<path d="M142 60 L164 60" stroke="#7c3aed" stroke-width="3.2"/>'
          + '<polygon points="168,60 160,55 160,65" fill="#7c3aed"/>'
          + '<rect x="170" y="18" width="112" height="84" rx="12" fill="#f3ecfd" stroke="#7c3aed" stroke-width="2"/>'
          + '<text x="226" y="38" text-anchor="middle" font-size="10.5" font-weight="800" fill="#5b21b6">プロトロンビン</text>'
          + '<text x="226" y="57" text-anchor="middle" font-size="11.5" font-weight="900" fill="#7c3aed">↓ 活性化</text>'
          + '<rect x="180" y="66" width="92" height="26" rx="8" fill="#7c3aed"/>'
          + '<text x="226" y="83" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">' + (step === 2 ? 'トロンビン(酵素)' : '酵素が生成') + '</text>'
          // Step 2 -> Next cascade (muted to avoid spoiling Q3/Q4)
          + '<path d="M284 60 L304 60" stroke="#94a3b8" stroke-width="3"/>'
          + '<polygon points="308,60 300,55 300,65" fill="#94a3b8"/>'
          + '<rect x="310" y="24" width="96" height="72" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.8" stroke-dasharray="4,3"/>'
          + '<text x="358" y="54" text-anchor="middle" font-size="10.5" font-weight="900" fill="#64748b">次の反応へ</text>'
          + '<text x="358" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="#94a3b8">→ 止血完了</text>'
          + '</svg></div>';
      }

      return '<div class="visual-box">'
        + '<div class="visual-caption">✅ 解答図解：血液凝固カスケード（傷口 → トロンビン → フィブリン → 血ぺい）</div>'
        + '<svg width="100%" viewBox="0 0 438 120" style="max-width:440px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="430" height="112" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<rect x="12" y="16" width="134" height="26" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>'
        + '<text x="79" y="33" text-anchor="middle" font-size="10.2" font-weight="900" fill="#92400e">血小板 → 血小板因子</text>'
        + '<rect x="12" y="48" width="134" height="26" rx="8" fill="#fde8e6" stroke="#c95550" stroke-width="2"/>'
        + '<text x="79" y="65" text-anchor="middle" font-size="9.4" font-weight="900" fill="#991b1b">傷口 → トロンボプラスチン</text>'
        + '<rect x="12" y="80" width="134" height="26" rx="8" fill="#e5f3fc" stroke="#2e719c" stroke-width="2"/>'
        + '<text x="79" y="97" text-anchor="middle" font-size="10.2" font-weight="900" fill="#1e40af">血しょう中 Ca²⁺ 他</text>'
        // Step 1 -> Thrombin
        + '<path d="M148 60 L170 60" stroke="#7c3aed" stroke-width="3.2"/>'
        + '<polygon points="174,60 166,55 166,65" fill="#7c3aed"/>'
        + '<rect x="176" y="18" width="112" height="84" rx="12" fill="#f3ecfd" stroke="#7c3aed" stroke-width="2"/>'
        + '<text x="232" y="38" text-anchor="middle" font-size="10.5" font-weight="800" fill="#5b21b6">プロトロンビン</text>'
        + '<text x="232" y="57" text-anchor="middle" font-size="12" font-weight="900" fill="#7c3aed">↓ 活性化</text>'
        + '<rect x="186" y="66" width="92" height="26" rx="8" fill="#7c3aed"/>'
        + '<text x="232" y="83" text-anchor="middle" font-size="11.2" font-weight="900" fill="#fff">トロンビン(酵素)</text>'
        // Step 2 -> Fibrin
        + '<path d="M290 60 L312 60" stroke="#16a34a" stroke-width="3.2"/>'
        + '<polygon points="316,60 308,55 308,65" fill="#16a34a"/>'
        + '<rect x="318" y="18" width="108" height="84" rx="12" fill="#e3f7ef" stroke="#2d8368" stroke-width="2"/>'
        + '<text x="372" y="38" text-anchor="middle" font-size="10" font-weight="800" fill="#166534">フィブリノーゲン</text>'
        + '<text x="372" y="55" text-anchor="middle" font-size="11" font-weight="900" fill="#15803d">↓ 繊維化</text>'
        + '<text x="372" y="73" text-anchor="middle" font-size="11.5" font-weight="900" fill="#166534">フィブリン(網)</text>'
        + '<text x="372" y="92" text-anchor="middle" font-size="10.5" font-weight="900" fill="#c95550">＋血球 → 血ぺい</text>'
        + '</svg></div>';
    }

    // 4. Serum vs Plasma Test Tubes（解答前は名称や成分差を【？】マスク！）
    if (v.type === 'serumVsPlasma') {
      const mode = v.mode || 'names';
      const leftTop = (!rev && mode === 'names') ? '上澄み：【 ？ 】' : '上澄み：血清';
      const leftSub = !rev ? (mode === 'diff' ? '（凝固に関する成分は？）' : '（残った黄色の液体）') : '（凝固因子なし）';
      const leftBot = (!rev && mode === 'names') ? '沈殿：【 ？ 】' : '沈殿：血ぺい';
      const rightTop = '上澄み：血しょう';
      const rightSub = !rev ? (mode === 'diff' ? '（凝固に関する成分は？）' : '（抗凝固剤で凝固防止）') : '（フィブリノーゲン有）';
      const cap = rev
        ? '✅ 解答図解：そのまま放置（血清＋血ぺい） vs 抗凝固剤＋遠心分離（血しょう）'
        : (mode === 'diff'
          ? '🧪 試験管比較：上澄みの「血清」と「血しょう」の違いは？'
          : '🧪 試験管観察：放置して凝固させた左の試験管の上澄みと沈殿は何？');

      return '<div class="visual-box">'
        + '<div class="visual-caption">' + cap + '</div>'
        + '<svg width="100%" viewBox="0 0 380 128" style="max-width:390px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="372" height="120" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        // Left: Clotted
        + '<rect x="38" y="22" width="28" height="84" rx="14" fill="#fef08a" stroke="#4a372c" stroke-width="2.4"/>'
        + '<path d="M38 66 L66 66 L66 92 A14 14 0 0 1 38 92 Z" fill="#c93640" stroke="#4a372c" stroke-width="2"/>'
        + '<text x="128" y="34" text-anchor="middle" font-size="11" font-weight="900" fill="#92400e">放置（凝固）</text>'
        + '<text x="128" y="55" text-anchor="middle" font-size="11.5" font-weight="900" fill="' + (!rev && mode === 'names' ? '#c2410c' : '#b45309') + '">' + leftTop + '</text>'
        + '<text x="128" y="73" text-anchor="middle" font-size="9.5" font-weight="800" fill="' + (!rev && mode === 'diff' ? '#c2410c' : '#6f5d4d') + '">' + leftSub + '</text>'
        + '<text x="128" y="96" text-anchor="middle" font-size="11.5" font-weight="900" fill="' + (!rev && mode === 'names' ? '#c2410c' : '#b91c1c') + '">' + leftBot + '</text>'
        // Divider
        + '<line x1="192" y1="18" x2="192" y2="110" stroke="#e4d4be" stroke-width="2" stroke-dasharray="4,4"/>'
        // Right: Centrifuged
        + '<rect x="214" y="22" width="28" height="84" rx="14" fill="#fde68a" stroke="#4a372c" stroke-width="2.4"/>'
        + '<rect x="214" y="64" width="28" height="6" fill="#d1fae5" stroke="#4a372c" stroke-width="1.4"/>'
        + '<path d="M214 70 L242 70 L242 92 A14 14 0 0 1 214 92 Z" fill="#dc2626" stroke="#4a372c" stroke-width="2"/>'
        + '<text x="308" y="34" text-anchor="middle" font-size="11" font-weight="900" fill="#2e719c">抗凝固剤＋遠心</text>'
        + '<text x="308" y="55" text-anchor="middle" font-size="11.5" font-weight="900" fill="#b45309">' + rightTop + '</text>'
        + '<text x="308" y="73" text-anchor="middle" font-size="9.5" font-weight="800" fill="' + (!rev && mode === 'diff' ? '#c2410c' : '#6f5d4d') + '">' + rightSub + '</text>'
        + '<text x="308" y="96" text-anchor="middle" font-size="10.5" font-weight="900" fill="#b91c1c">下層：白血球・血小板・赤血球</text>'
        + '</svg></div>';
    }

    // 5. Kinki Univ. Left Ventricle PV-Loop（CDを問う問題は解答前ハイライトしない！）
    if (v.type === 'pvLoop') {
      const hi = v.highlight || '';
      const hiBC = hi === 'BC';
      const hiCD = hi === 'CD' && rev;
      const hiAB = hi === 'AB' && rev;
      const hiDA = hi === 'DA' && rev;
      return '<div class="visual-box">'
        + '<div class="visual-caption">' + (rev ? '✅ 解答図解：' : '') + '🫀 近畿大学 医学部：左心室の内圧と容積の周期変化（PVループ）</div>'
        + '<svg width="100%" viewBox="0 0 380 216" style="max-width:390px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="372" height="208" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        // Axes
        + '<line x1="68" y1="172" x2="340" y2="172" stroke="#4a372c" stroke-width="2.2"/>'
        + '<line x1="68" y1="172" x2="68" y2="22" stroke="#4a372c" stroke-width="2.2"/>'
        + '<line x1="153" y1="172" x2="153" y2="178" stroke="#4a372c" stroke-width="1.8"/>'
        + '<line x1="238" y1="172" x2="238" y2="178" stroke="#4a372c" stroke-width="1.8"/>'
        + '<line x1="323" y1="172" x2="323" y2="178" stroke="#4a372c" stroke-width="1.8"/>'
        + '<text x="68" y="191" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4a372c">0</text>'
        + '<text x="153" y="191" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4a372c">50</text>'
        + '<text x="238" y="191" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4a372c">100</text>'
        + '<text x="323" y="191" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4a372c">150</text>'
        + '<text x="200" y="206" text-anchor="middle" font-size="11" font-weight="900" fill="#4a372c">左心室の容積 (mL)</text>'
        + '<line x1="62" y1="104" x2="68" y2="104" stroke="#4a372c" stroke-width="1.8"/>'
        + '<line x1="62" y1="37" x2="68" y2="37" stroke="#4a372c" stroke-width="1.8"/>'
        + '<text x="58" y="175" text-anchor="end" font-size="10.5" font-weight="800" fill="#4a372c">0</text>'
        + '<text x="58" y="108" text-anchor="end" font-size="10.5" font-weight="800" fill="#4a372c">75</text>'
        + '<text x="58" y="41" text-anchor="end" font-size="10.5" font-weight="800" fill="#4a372c">150</text>'
        + '<text x="20" y="100" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a372c" transform="rotate(-90 20 100)">左心室の内圧 (mmHg)</text>'
        // Dashed volume guides for 70mL (x=187) and 140mL (x=306)
        + '<line x1="187" y1="172" x2="187" y2="164" stroke="#c95550" stroke-width="1.8" stroke-dasharray="3,2"/>'
        + '<line x1="306" y1="172" x2="306" y2="162" stroke="#c95550" stroke-width="1.8" stroke-dasharray="3,2"/>'
        + '<text x="187" y="185" text-anchor="middle" font-size="10" font-weight="900" fill="#c95550">70</text>'
        + '<text x="306" y="185" text-anchor="middle" font-size="10" font-weight="900" fill="#c95550">140</text>'
        // PV Loop
        + '<path d="M187 164 L306 162" fill="none" stroke="' + (hiAB ? '#dc2626' : '#4a372c') + '" stroke-width="' + (hiAB ? '4.5' : '2.8') + '"/>'
        + '<path d="M306 162 L306 96" fill="none" stroke="' + (hiBC ? '#dc2626' : '#4a372c') + '" stroke-width="' + (hiBC ? '4.5' : '2.8') + '"/>'
        + '<path d="M306 96 C294 42, 224 38, 187 64" fill="none" stroke="' + (hiCD ? '#dc2626' : '#4a372c') + '" stroke-width="' + (hiCD ? '4.5' : '2.8') + '"/>'
        + '<path d="M187 64 L187 164" fill="none" stroke="' + (hiDA ? '#dc2626' : '#4a372c') + '" stroke-width="' + (hiDA ? '4.5' : '2.8') + '"/>'
        // Direction arrows
        + '<polygon points="252,163 242,158 242,168" fill="#4a372c"/>'
        + '<polygon points="306,124 301,134 311,134" fill="' + (hiBC ? '#dc2626' : '#4a372c') + '"/>'
        + '<polygon points="244,49 254,44 254,54" fill="' + (hiCD ? '#dc2626' : '#4a372c') + '"/>'
        + '<polygon points="187,120 182,110 192,110" fill="#4a372c"/>'
        // Vertex labels
        + '<circle cx="187" cy="164" r="4" fill="#2e719c"/><text x="175" y="166" text-anchor="end" font-size="12" font-weight="900" fill="#2e719c">A</text>'
        + '<circle cx="306" cy="162" r="4" fill="#2e719c"/><text x="315" y="166" font-size="12" font-weight="900" fill="#2e719c">B</text>'
        + '<circle cx="306" cy="96" r="4" fill="#c95550"/><text x="315" y="99" font-size="12" font-weight="900" fill="#c95550">C</text>'
        + '<circle cx="187" cy="64" r="4" fill="#c95550"/><text x="175" y="68" text-anchor="end" font-size="12" font-weight="900" fill="#c95550">D</text>'
        + (hi === 'vol' && rev ? '<line x1="187" y1="142" x2="306" y2="142" stroke="#d97706" stroke-width="3"/><text x="246" y="135" text-anchor="middle" font-size="11" font-weight="900" fill="#b45309">1回拍出量 ＝ 140 − 70 ＝ 70 mL</text>' : '')
        + '</svg></div>';
    }

    // 6. Gunma Univ. Mammalian Circulation Diagram
    if (v.type === 'gunmaCirc') {
      return '<div class="visual-box">'
        + '<div class="visual-caption">🔄 群馬大学 理工学部：哺乳類の血液循環模式図（左：静脈系／右：動脈系）</div>'
        + '<svg width="100%" viewBox="0 0 400 248" style="max-width:410px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="392" height="240" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<path d="M66 24 L66 226" stroke="#4b89c9" stroke-width="4" fill="none"/>'
        + '<path d="M334 24 L334 226" stroke="#e56372" stroke-width="4" fill="none"/>'
        + '<line x1="66" y1="24" x2="334" y2="24" stroke="#6f5d4d" stroke-width="2.6"/>'
        + '<rect x="158" y="13" width="84" height="22" rx="6" fill="#fef3c7" stroke="#8c5f32" stroke-width="1.8"/>'
        + '<text x="200" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#4a372c">脳</text>'
        + '<path d="M158 58 L108 58 L108 86 L158 86" fill="none" stroke="#4b89c9" stroke-width="3"/>'
        + '<path d="M242 58 L292 58 L292 86 L242 86" fill="none" stroke="#e56372" stroke-width="3"/>'
        + '<rect x="158" y="47" width="84" height="22" rx="6" fill="#fceaf0" stroke="#c95550" stroke-width="1.8"/>'
        + '<text x="200" y="62" text-anchor="middle" font-size="11" font-weight="900" fill="#a63d5c">肺（ウ）</text>'
        + '<text x="128" y="53" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1d4ed8">A ↑</text>'
        + '<text x="272" y="53" text-anchor="middle" font-size="11.5" font-weight="900" fill="#be123c">B ↓</text>'
        + '<line x1="66" y1="98" x2="158" y2="98" stroke="#4b89c9" stroke-width="3.2"/>'
        + '<line x1="242" y1="98" x2="334" y2="98" stroke="#e56372" stroke-width="3.2"/>'
        + '<rect x="158" y="81" width="84" height="28" rx="8" fill="#fde2e4" stroke="#b91c1c" stroke-width="2.2"/>'
        + '<text x="200" y="99" text-anchor="middle" font-size="12" font-weight="900" fill="#991b1b">心臓</text>'
        + '<text x="126" y="112" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1d4ed8">D →</text>'
        + '<text x="274" y="112" text-anchor="middle" font-size="11.5" font-weight="900" fill="#be123c">E →</text>'
        + '<line x1="66" y1="134" x2="158" y2="134" stroke="#4b89c9" stroke-width="3"/>'
        + '<line x1="242" y1="134" x2="334" y2="134" stroke="#e56372" stroke-width="3"/>'
        + '<rect x="158" y="123" width="84" height="22" rx="6" fill="#fed7aa" stroke="#b45309" stroke-width="1.8"/>'
        + '<text x="200" y="138" text-anchor="middle" font-size="11" font-weight="900" fill="#7c2d12">肝臓（エ）</text>'
        + '<text x="126" y="130" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1d4ed8">← F</text>'
        + '<text x="274" y="130" text-anchor="middle" font-size="11.5" font-weight="900" fill="#be123c">← H</text>'
        + '<line x1="200" y1="163" x2="200" y2="145" stroke="#7c3aed" stroke-width="3.6"/>'
        + '<polygon points="200,145 195,152 205,152" fill="#7c3aed"/>'
        + '<text x="220" y="159" font-size="11.5" font-weight="900" fill="#6d28d9">G ↑</text>'
        + '<line x1="242" y1="170" x2="334" y2="170" stroke="#e56372" stroke-width="2.8"/>'
        + '<rect x="158" y="160" width="84" height="20" rx="6" fill="#fef5df" stroke="#8c5f32" stroke-width="1.8"/>'
        + '<text x="200" y="174" text-anchor="middle" font-size="11" font-weight="900" fill="#4a372c">小腸</text>'
        + '<line x1="66" y1="198" x2="158" y2="198" stroke="#4b89c9" stroke-width="3"/>'
        + '<line x1="242" y1="198" x2="334" y2="198" stroke="#e56372" stroke-width="3"/>'
        + '<rect x="158" y="187" width="84" height="22" rx="6" fill="#e3f7ef" stroke="#2d8368" stroke-width="1.8"/>'
        + '<text x="200" y="202" text-anchor="middle" font-size="11" font-weight="900" fill="#166534">腎臓</text>'
        + '<text x="126" y="194" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1d4ed8">← I</text>'
        + '<text x="274" y="194" text-anchor="middle" font-size="11.5" font-weight="900" fill="#be123c">← J</text>'
        + '<line x1="66" y1="226" x2="334" y2="226" stroke="#6f5d4d" stroke-width="2.6"/>'
        + '<rect x="150" y="216" width="100" height="20" rx="6" fill="#f3efe8" stroke="#8c5f32" stroke-width="1.6"/>'
        + '<text x="200" y="230" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a372c">からだの各部</text>'
        + '<text x="44" y="160" text-anchor="middle" font-size="11" font-weight="900" fill="#1d4ed8">↑</text>'
        + '<text x="356" y="160" text-anchor="middle" font-size="11" font-weight="900" fill="#be123c">↓</text>'
        + '<text x="356" y="56" text-anchor="middle" font-size="11" font-weight="900" fill="#be123c">↑</text>'
        + '<text x="46" y="56" text-anchor="middle" font-size="10.5" font-weight="900" fill="#1d4ed8">C ↓</text>'
        + '</svg></div>';
    }

    // 7. Interactive / Print / Azabu Oxygen Dissociation Curve（読み取り問題では解答前に数値ラベルを隠す！）
    if (v.type === 'o2Curve') {
      const mode = v.mode || 'print';
      const px = function (o2) { return 58 + o2 * 2.6; };
      const py = function (pct) { return 174 - pct * 1.48; };
      const pts40 = [[0,0],[10,16],[20,42],[30,68],[40,82],[50,88],[60,91],[80,94],[100,95]];
      const pts60 = [[0,0],[10,8],[20,22],[30,45],[40,68],[50,80],[60,86],[80,91],[100,93]];
      const toPath = function (pts) {
        return pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + px(p[0]).toFixed(1) + ' ' + py(p[1]).toFixed(1); }).join(' ');
      };

      let grid = '';
      for (let g = 0; g <= 100; g += 20) {
        grid += '<line x1="' + px(g) + '" y1="26" x2="' + px(g) + '" y2="174" stroke="#e8dfd2" stroke-width="1"/>';
        grid += '<text x="' + px(g) + '" y="189" text-anchor="middle" font-size="10" font-weight="800" fill="#4a372c">' + g + '</text>';
        grid += '<line x1="58" y1="' + py(g) + '" x2="318" y2="' + py(g) + '" stroke="#e8dfd2" stroke-width="1"/>';
        grid += '<text x="50" y="' + (py(g) + 3.5) + '" text-anchor="end" font-size="10" font-weight="800" fill="#4a372c">' + g + '</text>';
      }
      // 10刻みの細い補助目盛り（生徒が自力で95や45を読みやすくするため！）
      for (let g = 10; g < 100; g += 20) {
        grid += '<line x1="' + px(g) + '" y1="26" x2="' + px(g) + '" y2="174" stroke="#f3ece0" stroke-width="0.8"/>';
        grid += '<line x1="58" y1="' + py(g) + '" x2="318" y2="' + py(g) + '" stroke="#f3ece0" stroke-width="0.8"/>';
      }

      let extraSvg = '';
      let controlsHtml = '';

      if (mode === 'explore') {
        const st = getLabState(id, { o2: 30, co2: 60 });
        const yVal = hbPct(st.o2, st.co2);
        const cx = px(st.o2), cy = py(yVal);
        controlsHtml = '<div class="lab-controls">'
          + '<label style="font-size:11.5px;font-weight:900;color:var(--oak-dark);">O₂濃度: ' + st.o2 + '</label>'
          + '<input type="range" min="0" max="100" step="10" value="' + st.o2 + '" style="max-width:130px;" oninput="FujimiLabs.setExploreO2(\'' + esc(id) + '\', this.value)"/>'
          + '<button type="button" class="btn btn-sm ' + (st.co2 === 40 ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiLabs.setExploreCO2(\'' + esc(id) + '\', 40)">肺(CO₂ 40)</button>'
          + '<button type="button" class="btn btn-sm ' + (st.co2 === 60 ? 'btn-sky' : 'btn-cream') + '" onclick="FujimiLabs.setExploreCO2(\'' + esc(id) + '\', 60)">組織(CO₂ 60)</button>'
          + '</div>';
        extraSvg = '<line x1="' + cx + '" y1="174" x2="' + cx + '" y2="' + cy + '" stroke="#d97706" stroke-width="1.8" stroke-dasharray="4,3"/>'
          + '<line x1="58" y1="' + cy + '" x2="' + cx + '" y2="' + cy + '" stroke="#d97706" stroke-width="1.8" stroke-dasharray="4,3"/>'
          + '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="#f59e0b" stroke="#fff" stroke-width="2"/>'
          + '<text x="' + Math.min(280, Math.max(92, cx)) + '" y="' + Math.max(40, cy - 10) + '" text-anchor="middle" font-size="11" font-weight="900" fill="#b45309">HbO₂ 約' + yVal + '%</text>';
      } else if (mode === 'azabu') {
        const x100 = px(100), yA = py(95), x30 = px(30), yB = py(68), yC = py(45);
        extraSvg = '<line x1="58" y1="' + yA + '" x2="345" y2="' + yA + '" stroke="#c95550" stroke-width="1.5" stroke-dasharray="4,3"/>'
          + '<line x1="58" y1="' + yB + '" x2="' + x30 + '" y2="' + yB + '" stroke="#9ca3af" stroke-width="1.2" stroke-dasharray="3,3"/>'
          + '<line x1="58" y1="' + yC + '" x2="345" y2="' + yC + '" stroke="#2e719c" stroke-width="1.5" stroke-dasharray="4,3"/>'
          + '<line x1="' + x30 + '" y1="174" x2="' + x30 + '" y2="' + yB + '" stroke="#2e719c" stroke-width="1.5" stroke-dasharray="4,3"/>'
          + '<circle cx="' + x100 + '" cy="' + yA + '" r="5" fill="#c95550"/>'
          + '<circle cx="' + x30 + '" cy="' + yB + '" r="4" fill="#6b7280"/>'
          + '<circle cx="' + x30 + '" cy="' + yC + '" r="5" fill="#2e719c"/>'
          + '<text x="' + (x30 - 18) + '" y="' + (yB - 4) + '" font-size="10.5" font-weight="900" fill="#4b5563">(b)</text>'
          + '<text x="352" y="' + (yA + 4) + '" font-size="11" font-weight="900" fill="#c95550">(a) 肺胞</text>'
          + '<text x="352" y="' + (yC + 4) + '" font-size="11" font-weight="900" fill="#2e719c">(c) 組織</text>'
          + (rev
            ? '<line x1="336" y1="' + yA + '" x2="336" y2="' + yC + '" stroke="#16a34a" stroke-width="3.2"/>'
              + '<text x="342" y="' + ((yA + yC) / 2 + 4) + '" font-size="10.5" font-weight="900" fill="#15803d">解離(a−c)</text>'
            : '');
      } else {
        // v.showPoints（h5_04 グラフ読み取り問題）は解答前に数値ラベルを隠して自力で目盛りを読ませる！
        const revealReadout = rev || !!v.showBar;
        const x100 = px(100), y95 = py(95), x30 = px(30), y45 = py(45);
        if (revealReadout) {
          extraSvg = '<line x1="58" y1="' + y95 + '" x2="' + x100 + '" y2="' + y95 + '" stroke="#c95550" stroke-width="1.8" stroke-dasharray="5,3"/>'
            + '<line x1="58" y1="' + y45 + '" x2="' + x30 + '" y2="' + y45 + '" stroke="#2e719c" stroke-width="1.8" stroke-dasharray="5,3"/>'
            + '<line x1="' + x30 + '" y1="174" x2="' + x30 + '" y2="' + y45 + '" stroke="#2e719c" stroke-width="1.8" stroke-dasharray="5,3"/>'
            + '<circle cx="' + x100 + '" cy="' + y95 + '" r="5.5" fill="#c95550" stroke="#fff" stroke-width="1.8"/>'
            + '<circle cx="' + x30 + '" cy="' + y45 + '" r="5.5" fill="#2e719c" stroke="#fff" stroke-width="1.8"/>'
            + '<text x="325" y="' + (y95 + 4) + '" font-size="10.5" font-weight="900" fill="#c95550">肺 95%</text>'
            + '<text x="' + (x30 + 8) + '" y="' + (y45 + 14) + '" font-size="10.5" font-weight="900" fill="#2e719c">組織 45%</text>';
        } else {
          // 解答前は横軸30と100の位置だけ軽く目印をつけ、縦軸の数値は自力で読む！
          extraSvg = '<line x1="' + x30 + '" y1="174" x2="' + x30 + '" y2="168" stroke="#2e719c" stroke-width="2.2"/>'
            + '<text x="' + x30 + '" y="189" text-anchor="middle" font-size="9.5" font-weight="900" fill="#2e719c">30</text>';
        }
        if (v.showBar) {
          extraSvg += '<rect x="332" y="' + y95 + '" width="22" height="' + (174 - y95) + '" fill="#f89c8a" stroke="#4a372c" stroke-width="1.4"/>'
            + '<rect x="360" y="' + y95 + '" width="22" height="' + (y45 - y95) + '" fill="#6ec47b" stroke="#4a372c" stroke-width="1.4"/>'
            + '<rect x="360" y="' + y45 + '" width="22" height="' + (174 - y45) + '" fill="#f89c8a" stroke="#4a372c" stroke-width="1.4"/>'
            + '<text x="343" y="188" text-anchor="middle" font-size="9.5" font-weight="900" fill="#c95550">肺</text>'
            + '<text x="371" y="188" text-anchor="middle" font-size="9.5" font-weight="900" fill="#15803d">組織</text>';
        }
      }

      return '<div class="visual-box lab-interactive">'
        + '<div class="visual-caption">' + (rev && v.showPoints ? '✅ 解答図解：' : '') + '📈 酸素解離曲線（赤：肺のCO₂濃度 40 ／ 青：組織のCO₂濃度 60）</div>'
        + controlsHtml
        + '<svg width="100%" viewBox="0 0 400 206" style="max-width:410px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="392" height="198" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<rect x="58" y="26" width="260" height="148" fill="#fefcf6" stroke="#4a372c" stroke-width="1.8"/>'
        + grid
        + '<path d="' + toPath(pts40) + '" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>'
        + '<path d="' + toPath(pts60) + '" fill="none" stroke="#2563eb" stroke-width="3.2" stroke-linecap="round"/>'
        + '<text x="165" y="54" font-size="10.5" font-weight="900" fill="#dc2626">CO₂濃度 40 (肺)</text>'
        + '<text x="218" y="102" font-size="10.5" font-weight="900" fill="#2563eb">CO₂濃度 60 (組織)</text>'
        + extraSvg
        + '<text x="188" y="201" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a372c">O₂ 濃度（相対値）</text>'
        + '<text x="18" y="102" text-anchor="middle" font-size="10" font-weight="900" fill="#4a372c" transform="rotate(-90 18 102)">酸素ヘモグロビンの割合 (%)</text>'
        + '</svg></div>';
    }

    // 8. Fetus vs Mother / Myoglobin vs Hemoglobin Comparison
    if (v.type === 'o2Compare') {
      const isMb = v.kind === 'myoglobin';
      const title = isMb ? '💪 ミオグロビン（Mb・筋肉） vs ヘモグロビン（Hb・血液）' : '🤱 胎児（HbF） vs 母体（HbA）の酸素解離曲線';
      const topLabel = isMb ? 'ミオグロビン (Mb)' : '胎児 (HbF)';
      const botLabel = isMb ? 'ヘモグロビン (Hb)' : '母体 (HbA)';
      const topPath = isMb
        ? 'M60 156 Q72 44 128 36 T310 30'
        : 'M60 156 Q102 126 128 74 T310 32';
      const botPath = 'M60 156 Q118 140 154 88 T310 38';
      return '<div class="visual-box">'
        + '<div class="visual-caption">' + title + '</div>'
        + '<svg width="100%" viewBox="0 0 360 184" style="max-width:370px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="352" height="176" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<rect x="60" y="24" width="250" height="132" fill="#fffaf0" stroke="#4a372c" stroke-width="1.8"/>'
        + '<path d="' + topPath + '" fill="none" stroke="#ea580c" stroke-width="3.6" stroke-linecap="round"/>'
        + '<path d="' + botPath + '" fill="none" stroke="#b91c1c" stroke-width="3.2" stroke-linecap="round"/>'
        + '<line x1="120" y1="156" x2="120" y2="' + (isMb ? '44' : '82') + '" stroke="#2563eb" stroke-width="2" stroke-dasharray="4,3"/>'
        + '<polygon points="120,' + (isMb ? '44' : '82') + ' 115,' + (isMb ? '54' : '92') + ' 125,' + (isMb ? '54' : '92') + '" fill="#2563eb"/>'
        + '<text x="150" y="54" font-size="11.5" font-weight="900" fill="#ea580c">' + topLabel + '</text>'
        + '<text x="202" y="114" font-size="11.5" font-weight="900" fill="#b91c1c">' + botLabel + '</text>'
        + '<text x="185" y="172" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a372c">O₂ 分圧 (mmHg) →</text>'
        + '<text x="24" y="92" text-anchor="middle" font-size="10" font-weight="900" fill="#4a372c" transform="rotate(-90 24 92)">酸素結合割合 (%)</text>'
        + '</svg></div>';
    }

    // 9. Nephron Structure / Filtration / Reabsorption（モード別に解答前マスク！）
    if (v.type === 'nephron') {
      const mode = v.mode || 'structure';
      const lblTop1 = rev ? '①ろ過(糸球体)' : (mode === 'filter' ? '①ろ過（場所＝？）' : (mode === 'structure' ? 'ア（毛細血管の塊）' : '①ろ過(糸球体)'));
      const lblBowman = rev ? 'ボーマンのう' : (mode === 'filter' ? '【 ？ 】へこし出す' : (mode === 'structure' ? 'イ（袋状）' : 'ボーマンのう'));
      const lblReab2 = rev ? '②再吸収(細尿管→毛細血管)' : (mode === 'reabsorb' ? '②再吸収（？100%回収）' : '②再吸収');
      const lblReab3 = rev ? '③水再吸収' : (mode === 'reabsorb' ? '③【 ？ 】再吸収' : '③最終調節');
      const lblTubule = rev ? '細尿管（原尿 約180L/日）' : (mode === 'structure' ? 'ウ（長い管）' : '細尿管（原尿）');
      const lblCollect = rev ? '集合管→尿(約1.5L)' : '集合管→尿';
      const cap = rev
        ? '✅ 解答図解：ネフロン（腎単位）のろ過と再吸収のしくみ'
        : (mode === 'filter'
          ? '🫘 腎臓のしくみ（STEP 1：空欄【 ？ 】のろ過ルートは？）'
          : (mode === 'reabsorb'
            ? '🫘 腎臓のしくみ（STEP 2：細尿管と集合管で再吸収される物質は？）'
            : '🫘 腎臓の基本構造（ア・イ・ウの組み合わせは？）'));

      return '<div class="visual-box">'
        + '<div class="visual-caption">' + cap + '</div>'
        + '<svg width="100%" viewBox="0 0 420 144" style="max-width:430px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="412" height="136" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        // Blood vessel top
        + '<path d="M16 36 L68 36 C78 36, 78 68, 96 68 C114 68, 114 36, 126 36 L396 36" fill="none" stroke="#f28b96" stroke-width="18" stroke-linecap="round"/>'
        + '<path d="M295 36 L396 36" fill="none" stroke="#7eb3e0" stroke-width="18" stroke-linecap="round"/>'
        // Bowman's capsule + Tubule
        + '<path d="M68 62 C68 90, 124 90, 124 62" fill="none" stroke="#e6a83a" stroke-width="12" stroke-linecap="round"/>'
        + '<path d="M96 86 L96 106 L396 106" fill="none" stroke="#f5d487" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>'
        // Arrows
        + '<path d="M96 58 L96 78" stroke="#c95550" stroke-width="3"/><polygon points="96,81 91,73 101,73" fill="#c95550"/>'
        + '<path d="M200 94 L200 50" stroke="#2d8368" stroke-width="3"/><polygon points="200,47 195,55 205,55" fill="#2d8368"/>'
        + '<path d="M250 94 L250 50" stroke="#2d8368" stroke-width="3"/><polygon points="250,47 245,55 255,55" fill="#2d8368"/>'
        + '<path d="M332 94 L332 50" stroke="#2e719c" stroke-width="3"/><polygon points="332,47 327,55 337,55" fill="#2e719c"/>'
        // Labels
        + '<text x="30" y="22" font-size="10" font-weight="900" fill="#a63d5c">腎動脈</text>'
        + '<text x="116" y="22" text-anchor="middle" font-size="10.2" font-weight="900" fill="#b91c1c">' + lblTop1 + '</text>'
        + '<text x="56" y="108" text-anchor="middle" font-size="9.5" font-weight="900" fill="#a66f12">' + lblBowman + '</text>'
        + '<text x="225" y="76" text-anchor="middle" font-size="10.2" font-weight="900" fill="#166534">' + lblReab2 + '</text>'
        + '<text x="336" y="76" text-anchor="middle" font-size="10" font-weight="900" fill="#1d4ed8">' + lblReab3 + '</text>'
        + '<text x="225" y="130" text-anchor="middle" font-size="10.5" font-weight="900" fill="#92400e">' + lblTubule + '</text>'
        + '<text x="366" y="130" text-anchor="middle" font-size="10.2" font-weight="900" fill="#b45309">' + lblCollect + '</text>'
        + '<text x="372" y="22" text-anchor="middle" font-size="10.2" font-weight="900" fill="#1d4ed8">腎静脈</text>'
        + '</svg></div>';
    }

    // 10. Osmosis & RBC Changes（解答前は4条件の結果を【？】マスク！解答後に赤血球変化を開示！）
    if (v.type === 'osmosis') {
      if (!rev) {
        const card = function (x, title, bg, stroke, fg) {
          return '<rect x="' + x + '" y="14" width="88" height="80" rx="10" fill="' + bg + '" stroke="' + stroke + '" stroke-width="1.8" stroke-dasharray="4,3"/>'
            + '<text x="' + (x + 44) + '" y="30" text-anchor="middle" font-size="10.5" font-weight="900" fill="' + fg + '">' + title + '</text>'
            + '<circle cx="' + (x + 44) + '" cy="56" r="14" fill="#fff" stroke="' + stroke + '" stroke-width="2"/>'
            + '<text x="' + (x + 44) + '" y="61" text-anchor="middle" font-size="15" font-weight="900" fill="' + fg + '">？</text>'
            + '<text x="' + (x + 44) + '" y="85" text-anchor="middle" font-size="9.2" font-weight="800" fill="' + fg + '">赤血球はどうなる？</text>';
        };
        return '<div class="visual-box">'
          + '<div class="visual-caption">🔬 細胞膜の半透性と赤血球（それぞれの液に入れるとどう変化する？）</div>'
          + '<svg width="100%" viewBox="0 0 400 108" style="max-width:410px;" xmlns="http://www.w3.org/2000/svg">'
          + '<rect x="4" y="4" width="392" height="100" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
          + card(14, '高張液', '#e5f3fc', '#5ea3d0', '#1e40af')
          + card(110, '等張液', '#e3f7ef', '#4aa988', '#166534')
          + card(206, '低張液', '#fef5df', '#e6a83a', '#92400e')
          + card(302, '極端な低張液', '#fde8e6', '#c95550', '#991b1b')
          + '</svg></div>';
      }

      return '<div class="visual-box">'
        + '<div class="visual-caption">✅ 解答図解：細胞膜の半透性と赤血球の変化（水だけが同じ濃さになるよう移動）</div>'
        + '<svg width="100%" viewBox="0 0 400 108" style="max-width:410px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="392" height="100" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<rect x="14" y="14" width="88" height="80" rx="10" fill="#e5f3fc" stroke="#5ea3d0" stroke-width="1.6"/>'
        + '<text x="58" y="29" text-anchor="middle" font-size="10.5" font-weight="900" fill="#1e40af">高張液</text>'
        + '<path d="M40 54 Q46 44 58 48 Q68 42 74 54 Q66 64 56 60 Q44 64 40 54 Z" fill="#e55a64" stroke="#7f1d1d" stroke-width="2"/>'
        + '<text x="58" y="84" text-anchor="middle" font-size="10" font-weight="900" fill="#1e40af">水が出る→収縮</text>'
        + '<rect x="110" y="14" width="88" height="80" rx="10" fill="#e3f7ef" stroke="#4aa988" stroke-width="1.6"/>'
        + '<text x="154" y="29" text-anchor="middle" font-size="10.5" font-weight="900" fill="#166534">等張液</text>'
        + '<ellipse cx="154" cy="54" rx="18" ry="12" fill="#e55a64" stroke="#7f1d1d" stroke-width="2"/><ellipse cx="154" cy="54" rx="7" ry="4" fill="#b91c1c"/>'
        + '<text x="154" y="84" text-anchor="middle" font-size="10" font-weight="900" fill="#166534">変化なし</text>'
        + '<rect x="206" y="14" width="88" height="80" rx="10" fill="#fef5df" stroke="#e6a83a" stroke-width="1.6"/>'
        + '<text x="250" y="29" text-anchor="middle" font-size="10.5" font-weight="900" fill="#92400e">低張液</text>'
        + '<circle cx="250" cy="54" r="16" fill="#f0717a" stroke="#7f1d1d" stroke-width="2"/>'
        + '<text x="250" y="84" text-anchor="middle" font-size="10" font-weight="900" fill="#92400e">水が入る→膨張</text>'
        + '<rect x="302" y="14" width="88" height="80" rx="10" fill="#fde8e6" stroke="#c95550" stroke-width="1.6"/>'
        + '<text x="346" y="29" text-anchor="middle" font-size="10.5" font-weight="900" fill="#991b1b">極端な低張液</text>'
        + '<circle cx="346" cy="54" r="17" fill="#fca5a5" stroke="#b91c1c" stroke-width="2.2" stroke-dasharray="4,3"/>'
        + '<text x="346" y="84" text-anchor="middle" font-size="10" font-weight="900" fill="#b91c1c">破裂（溶血）</text>'
        + '</svg></div>';
    }

    // 11. Inulin / Plasma / Filtrate / Urine Table (Print No.7)
    if (v.type === 'inulinTable') {
      const hi = v.highlight || '';
      const row = function (key, name, p, f, u) {
        const cls = hi === key ? ' style="background:#fef3c7;font-weight:900;"' : '';
        return '<tr' + cls + '><td><strong>' + name + '</strong></td><td>' + p + '</td><td>' + f + '</td><td>' + u + '</td></tr>';
      };
      return '<div class="visual-box">'
        + '<div class="visual-caption">📊 血しょう・原尿・尿の各成分濃度（mg/mL）※1日の尿量：1.5 L</div>'
        + '<table class="hb-table" style="margin:4px auto;max-width:440px;font-size:12px;text-align:center;">'
        + '<tr><th>成分</th><th>血しょう<br>(mg/mL)</th><th>原尿<br>(mg/mL)</th><th>尿<br>(mg/mL)</th></tr>'
        + row('protein', 'タンパク質', '72', '0', '0')
        + row('glucose', 'グルコース', '1.2', '1.2', '0')
        + row('na', 'ナトリウム', '3', '3', '3.4')
        + row('ca', 'カルシウム', '0.08', '0.08', '0.14')
        + row('urea', '尿素', '0.3', '0.3', '20')
        + row('crea', 'クレアチニン', '0.01', '0.01', '0.75')
        + row('inulin', 'イヌリン', '0.1', '0.1', '12')
        + '</table>'
        + '<div style="font-size:11px;font-weight:800;color:var(--oak-dark);margin-top:4px;">💡 便利な変換：1 mg/mL ＝ 1 g/L（数字そのまま！）</div>'
        + '</div>';
    }

    // 12. Kochi Univ. Glucose Transport Graph（q2/q3 の読み取り点線は解答後に開示！）
    if (v.type === 'kochiGraph') {
      const mode = v.mode || 'identify';
      const gx = function (b) { return 66 + b * 25; };
      const gy = function (t) { return 174 - t * 0.15; };
      let grid = '';
      for (let b = 0; b <= 10; b += 2) {
        grid += '<line x1="' + gx(b) + '" y1="24" x2="' + gx(b) + '" y2="174" stroke="#e5ddd0" stroke-width="1" stroke-dasharray="3,3"/>';
        grid += '<text x="' + gx(b) + '" y="189" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4a372c">' + b + '</text>';
      }
      for (let t = 0; t <= 1000; t += 200) {
        grid += '<line x1="66" y1="' + gy(t) + '" x2="316" y2="' + gy(t) + '" stroke="#e5ddd0" stroke-width="1" stroke-dasharray="3,3"/>';
        grid += '<text x="58" y="' + (gy(t) + 3.5) + '" text-anchor="end" font-size="10" font-weight="800" fill="#4a372c">' + t + '</text>';
      }
      const pathA = 'M' + gx(0) + ' ' + gy(0) + ' L' + gx(9) + ' ' + gy(900);
      const pathC = 'M' + gx(0) + ' ' + gy(0) + ' L' + gx(2) + ' ' + gy(200) + ' Q' + gx(2.8) + ' ' + gy(295) + ' ' + gx(3.8) + ' ' + gy(300) + ' L' + gx(9.5) + ' ' + gy(300);
      const pathB = 'M' + gx(0) + ' ' + gy(0) + ' L' + gx(2.2) + ' ' + gy(0) + ' Q' + gx(3) + ' ' + gy(10) + ' ' + gx(4) + ' ' + gy(100) + ' L' + gx(9) + ' ' + gy(600);

      let mark = '';
      if (rev && mode === 'q2') {
        mark = '<line x1="' + gx(4) + '" y1="174" x2="' + gx(4) + '" y2="' + gy(100) + '" stroke="#d97706" stroke-width="2" stroke-dasharray="4,2"/>'
          + '<line x1="66" y1="' + gy(100) + '" x2="' + gx(4) + '" y2="' + gy(100) + '" stroke="#d97706" stroke-width="2" stroke-dasharray="4,2"/>'
          + '<circle cx="' + gx(4) + '" cy="' + gy(100) + '" r="5" fill="#d97706" stroke="#fff" stroke-width="1.8"/>'
          + '<text x="58" y="' + (gy(100) + 3.5) + '" text-anchor="end" font-size="9.5" font-weight="900" fill="#b45309">100</text>';
      } else if (rev && mode === 'q3') {
        mark = '<line x1="' + gx(4) + '" y1="174" x2="' + gx(4) + '" y2="' + gy(400) + '" stroke="#dc2626" stroke-width="2" stroke-dasharray="4,2"/>'
          + '<line x1="66" y1="' + gy(400) + '" x2="' + gx(4) + '" y2="' + gy(400) + '" stroke="#dc2626" stroke-width="2" stroke-dasharray="4,2"/>'
          + '<circle cx="' + gx(4) + '" cy="' + gy(400) + '" r="5" fill="#dc2626" stroke="#fff" stroke-width="1.8"/>';
      }

      return '<div class="visual-box">'
        + '<div class="visual-caption">' + (rev && mode !== 'identify' ? '✅ 解答図解：' : '') + '📈 高知大学 入試：血糖量とグルコース輸送量（mg/分）</div>'
        + '<svg width="100%" viewBox="0 0 360 208" style="max-width:370px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="4" y="4" width="352" height="200" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
        + '<rect x="66" y="24" width="250" height="150" fill="#fefcf6" stroke="#4a372c" stroke-width="1.8"/>'
        + grid
        + '<path d="' + pathA + '" fill="none" stroke="#c95550" stroke-width="3"/>'
        + '<path d="' + pathB + '" fill="none" stroke="#d97706" stroke-width="3"/>'
        + '<path d="' + pathC + '" fill="none" stroke="#2e719c" stroke-width="3"/>'
        + mark
        + '<text x="' + (gx(9) + 6) + '" y="' + (gy(900) + 4) + '" font-size="13" font-weight="900" fill="#c95550">a</text>'
        + '<text x="' + (gx(9) + 6) + '" y="' + (gy(600) + 4) + '" font-size="13" font-weight="900" fill="#d97706">b</text>'
        + '<text x="' + (gx(9.5) + 5) + '" y="' + (gy(300) + 4) + '" font-size="13" font-weight="900" fill="#2e719c">c</text>'
        + '<text x="190" y="202" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a372c">血糖量 (mg/mL)</text>'
        + '<text x="18" y="100" text-anchor="middle" font-size="10" font-weight="900" fill="#4a372c" transform="rotate(-90 18 100)">グルコース輸送量 (mg/分)</text>'
        + '</svg></div>';
    }

    return '';
  }

  window.FujimiLabs = {
    renderVisual: renderVisual,
    resetLabState: resetLabState,
    setExploreO2: setExploreO2,
    setExploreCO2: setExploreCO2
  };
})();
