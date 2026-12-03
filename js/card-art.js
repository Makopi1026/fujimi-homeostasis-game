// ============================================================================
// Storybook Watercolor-Style Homeostasis Partner Card Artworks (All 12 Cards)
// ============================================================================
(function () {
  'use strict';

  const IMAGE_CARDS = {
    c_fujijika: 'assets/images/cards/c_fujijika.jpg'
  };

  function wrapSvg(id, bg1, bg2, body, size, isMaster) {
    const s = size || 120;
    const gid = 'cg_' + id + '_' + Math.floor(Math.random() * 10000);
    const c1 = isMaster ? '#fff9db' : bg1;
    const c2 = isMaster ? '#fde68a' : bg2;
    const masterDeco = isMaster
      ? '<rect x="3" y="3" width="134" height="134" rx="18" fill="none" stroke="#eab308" stroke-width="5.2"/>'
        + '<rect x="8.5" y="8.5" width="123" height="123" rx="13" fill="none" stroke="#f472b6" stroke-width="2" stroke-dasharray="6,4" opacity="0.8"/>'
        + '<path d="M20 18 L23 25 L30 27 L23 29 L20 36 L17 29 L10 27 L17 25 Z" fill="#f59e0b"/>'
        + '<path d="M120 104 L122 110 L128 112 L122 114 L120 120 L118 114 L112 112 L118 110 Z" fill="#ec4899"/>'
        + '<path d="M103 15 L107 26 L113 19 L118 26 L122 15 L120 30 L105 30 Z" fill="#f5c542" stroke="#713f12" stroke-width="1.7" stroke-linejoin="round"/>'
      : '';
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 140 140" class="art-card-svg' + (isMaster ? ' art-master-svg' : '') + '" xmlns="http://www.w3.org/2000/svg">'
      + '<defs>'
      + '<radialGradient id="' + gid + '" cx="50%" cy="46%" r="54%">'
      + '<stop offset="0%" stop-color="' + c1 + '"/>'
      + '<stop offset="72%" stop-color="' + c2 + '"/>'
      + '<stop offset="100%" stop-color="' + (isMaster ? '#fce7f3' : '#fffdf8') + '"/>'
      + '</radialGradient>'
      + '</defs>'
      + '<rect x="0" y="0" width="140" height="140" rx="20" fill="url(#' + gid + ')"/>'
      + (isMaster ? '<circle cx="70" cy="70" r="56" fill="#fef08a" opacity="0.38"/>' : '')
      + body
      + masterDeco
      + '</svg>';
  }

  function renderCardArtwork(card, size, extraClass, masterOverride) {
    const s = size || 110;
    const isMaster = typeof masterOverride === 'boolean'
      ? masterOverride
      : !!(window.FujimiAvatar && window.FujimiAvatar.isMasterCard && window.FujimiAvatar.isMasterCard(card.id));

    if (IMAGE_CARDS[card.id]) {
      const imgHtml = '<img src="' + IMAGE_CARDS[card.id] + '" alt="' + card.name + '" width="' + s + '" height="' + s + '" class="art-portrait art-card ' + (extraClass || '') + (isMaster ? ' art-master-img' : '') + '" style="width:' + s + 'px;height:' + s + 'px;" loading="lazy"/>';
      if (isMaster && s >= 44) {
        return '<span class="master-card-art-wrap" style="width:' + s + 'px;height:' + s + 'px;">'
          + imgHtml
          + '<span class="master-art-crown" aria-hidden="true">👑</span>'
          + '</span>';
      }
      return imgHtml;
    }

    const ink = '#4a372c';
    const w = function (id, bg1, bg2, body) { return wrapSvg(id, bg1, bg2, body, s, isMaster); };

    if (card.id === 'c_rbc') {
      // Cute Red Blood Cell carrying O2 box
      return w('rbc', '#fff0f1', '#fad0d4',
        '<circle cx="28" cy="34" r="7" fill="#77b7e0" stroke="' + ink + '" stroke-width="2"/><text x="28" y="37" text-anchor="middle" font-size="8" font-weight="900" fill="#fff">O₂</text>'
        + '<ellipse cx="70" cy="76" rx="42" ry="34" fill="#e85864" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<ellipse cx="70" cy="72" rx="22" ry="14" fill="#c93b47" opacity="0.5"/>'
        + '<path d="M46 44 Q70 28 94 44 L90 52 Q70 42 50 52 Z" fill="#b91c1c" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="58" cy="72" r="3.4" fill="' + ink + '"/><circle cx="82" cy="72" r="3.4" fill="' + ink + '"/>'
        + '<ellipse cx="48" cy="80" rx="5.5" ry="3.2" fill="#ffb3bc" opacity="0.8"/>'
        + '<ellipse cx="92" cy="80" rx="5.5" ry="3.2" fill="#ffb3bc" opacity="0.8"/>'
        + '<path d="M64 81 Q70 88 76 81" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        + '<rect x="86" y="88" width="32" height="24" rx="6" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<text x="102" y="104" text-anchor="middle" font-size="11" font-weight="900" fill="#2e719c">O₂</text>');
    }
    if (card.id === 'c_platelet') {
      return w('platelet', '#fff1e6', '#fbd9cc',
        '<path d="M22 96 Q70 76 118 96 M26 110 Q70 90 114 110 M40 80 L56 118 M70 74 L70 118 M100 80 L84 118" stroke="#e6a83a" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
        + '<circle cx="50" cy="76" r="24" fill="#f7a8a3" stroke="' + ink + '" stroke-width="3"/>'
        + '<path d="M30 66 Q50 48 70 66 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="43" cy="76" r="2.8" fill="' + ink + '"/><circle cx="57" cy="76" r="2.8" fill="' + ink + '"/>'
        + '<path d="M46 83 Q50 87 54 83" fill="none" stroke="' + ink + '" stroke-width="2.3" stroke-linecap="round"/>'
        + '<circle cx="92" cy="72" r="22" fill="#f9bcb7" stroke="' + ink + '" stroke-width="3"/>'
        + '<path d="M74 62 Q92 46 110 62 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="85" cy="72" r="2.8" fill="' + ink + '"/><circle cx="99" cy="72" r="2.8" fill="' + ink + '"/>'
        + '<path d="M88 79 Q92 83 96 79" fill="none" stroke="' + ink + '" stroke-width="2.3" stroke-linecap="round"/>'
        + '<rect x="50" y="98" width="40" height="18" rx="7" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<path d="M70 102 L70 112 M65 107 L75 107" stroke="#e56d67" stroke-width="3" stroke-linecap="round"/>');
    }
    if (card.id === 'c_plasma') {
      return w('plasma', '#fffbe6', '#fce8a4',
        '<circle cx="28" cy="40" r="6" fill="#fde047" opacity="0.8"/><circle cx="112" cy="44" r="5" fill="#77b7e0" opacity="0.7"/>'
        + '<path d="M70 18 C70 18 106 58 106 84 C106 105 90 120 70 120 C50 120 34 105 34 84 C34 58 70 18 70 18 Z" fill="#f7d36f" stroke="' + ink + '" stroke-width="3.4" stroke-linejoin="round"/>'
        + '<path d="M52 68 Q46 82 54 96" fill="none" stroke="#fff9db" stroke-width="4" stroke-linecap="round"/>'
        + '<circle cx="60" cy="78" r="3.4" fill="' + ink + '"/><circle cx="80" cy="78" r="3.4" fill="' + ink + '"/>'
        + '<ellipse cx="52" cy="86" rx="5.5" ry="3.2" fill="#f59ea5" opacity="0.7"/>'
        + '<ellipse cx="88" cy="86" rx="5.5" ry="3.2" fill="#f59ea5" opacity="0.7"/>'
        + '<path d="M64 87 Q70 93 76 87" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        + '<rect x="44" y="102" width="52" height="14" rx="7" fill="#fffdf8" stroke="' + ink + '" stroke-width="2"/>'
        + '<text x="70" y="112" text-anchor="middle" font-size="9" font-weight="900" fill="#a66f12">pH 7.4</text>');
    }
    if (card.id === 'c_wbc') {
      return w('wbc', '#e6f4ff', '#c8e4fb',
        '<path d="M40 84 Q24 106 38 116 L102 116 Q116 106 100 84 Z" fill="#6aaae0" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>'
        + '<circle cx="70" cy="72" r="36" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<path d="M42 52 Q70 42 98 52 L96 60 Q70 50 44 60 Z" fill="#4f95cf" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="62" cy="51" r="4" fill="#9bd3f7" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="70" cy="49" r="4.4" fill="#9bd3f7" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="78" cy="51" r="4" fill="#9bd3f7" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<ellipse cx="52" cy="78" rx="6" ry="3.8" fill="#f59ea5" opacity="0.72"/>'
        + '<ellipse cx="88" cy="78" rx="6" ry="3.8" fill="#f59ea5" opacity="0.72"/>'
        + '<circle cx="58" cy="71" r="3.6" fill="' + ink + '"/><circle cx="82" cy="71" r="3.6" fill="' + ink + '"/>'
        + '<path d="M64 80 Q70 86 76 80" fill="none" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>'
        + '<path d="M98 72 L120 79 L118 98 C117 107 109 113 102 116 C95 113 88 107 87 98 L85 79 Z" fill="#77b7e0" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>'
        + '<path d="M102 85 L102 103 M94 94 L110 94" stroke="#fff" stroke-width="4" stroke-linecap="round"/>');
    }
    if (card.id === 'c_fibrin') {
      return w('fibrin', '#fff6dc', '#f5da98',
        '<path d="M18 32 L122 108 M18 108 L122 32 M18 70 L122 70 M70 18 L70 122" stroke="#d97706" stroke-width="4" stroke-linecap="round" opacity="0.7"/>'
        + '<circle cx="70" cy="70" r="32" fill="#fef3c7" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<circle cx="38" cy="48" r="10" fill="#e85864" stroke="' + ink + '" stroke-width="2.2"/>'
        + '<circle cx="104" cy="94" r="10" fill="#e85864" stroke="' + ink + '" stroke-width="2.2"/>'
        + '<circle cx="60" cy="66" r="3.4" fill="' + ink + '"/><circle cx="80" cy="66" r="3.4" fill="' + ink + '"/>'
        + '<path d="M63 76 Q70 83 77 76" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>');
    }
    if (card.id === 'c_pacemaker') {
      return w('pacemaker', '#e6fbf3', '#b8ebd7',
        '<polyline points="12,72 34,72 44,54 54,94 64,26 76,104 86,72 128,72" fill="none" stroke="#10b981" stroke-width="4" stroke-linejoin="round" opacity="0.5"/>'
        + '<circle cx="70" cy="70" r="33" fill="#6cc8ad" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<circle cx="70" cy="70" r="24" fill="#eefcf7"/>'
        + '<polygon points="72,22 58,48 70,48 64,66 84,40 72,40" fill="#f5c542" stroke="' + ink + '" stroke-width="2.2" stroke-linejoin="round"/>'
        + '<circle cx="59" cy="72" r="3.4" fill="' + ink + '"/><circle cx="81" cy="72" r="3.4" fill="' + ink + '"/>'
        + '<path d="M64 81 Q70 87 76 81" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>');
    }
    if (card.id === 'c_myoglobin') {
      return w('myoglobin', '#fff1e0', '#fbcba0',
        '<path d="M22 68 Q46 34 70 46 Q94 34 118 68 Q106 106 70 106 Q34 106 22 68 Z" fill="#ea7a3c" stroke="' + ink + '" stroke-width="3.4" stroke-linejoin="round"/>'
        + '<ellipse cx="70" cy="74" rx="28" ry="22" fill="#fff5eb"/>'
        + '<circle cx="58" cy="70" r="3.4" fill="' + ink + '"/><circle cx="82" cy="70" r="3.4" fill="' + ink + '"/>'
        + '<path d="M62 80 Q70 87 78 80" fill="none" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>'
        + '<circle cx="34" cy="36" r="10" fill="#38bdf8" stroke="' + ink + '" stroke-width="2.2"/><text x="34" y="40" text-anchor="middle" font-size="9" font-weight="900" fill="#fff">O₂</text>'
        + '<circle cx="106" cy="36" r="10" fill="#38bdf8" stroke="' + ink + '" stroke-width="2.2"/><text x="106" y="40" text-anchor="middle" font-size="9" font-weight="900" fill="#fff">O₂</text>');
    }
    if (card.id === 'c_ventricle') {
      return w('ventricle', '#ffeef2', '#f7bfd0',
        '<path d="M70 116 C32 94, 20 66, 26 42 C32 22, 54 22, 70 38 C86 22, 108 22, 114 42 C120 66, 108 94, 70 116 Z" fill="#e05672" stroke="' + ink + '" stroke-width="3.6" stroke-linejoin="round"/>'
        + '<path d="M72 44 C92 34, 106 54, 100 76 C96 92, 82 104, 72 108 Z" fill="#b91c3c" opacity="0.45"/>'
        + '<path d="M52 62 L64 66 M88 62 L76 66" stroke="#fffdf8" stroke-width="3.2" stroke-linecap="round"/>'
        + '<circle cx="58" cy="71" r="3.6" fill="#fffdf8"/><circle cx="82" cy="71" r="3.6" fill="#fffdf8"/>'
        + '<path d="M62 83 Q70 90 78 83" fill="none" stroke="#fffdf8" stroke-width="3" stroke-linecap="round"/>');
    }
    if (card.id === 'c_plasmin') {
      return w('plasmin', '#eef0ff', '#cbd2fa',
        '<circle cx="70" cy="72" r="34" fill="#7c8be6" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<circle cx="70" cy="72" r="25" fill="#f4f6ff"/>'
        + '<circle cx="59" cy="68" r="3.4" fill="' + ink + '"/><circle cx="81" cy="68" r="3.4" fill="' + ink + '"/>'
        + '<path d="M64 78 Q70 84 76 78" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        + '<g transform="translate(98 92) rotate(-25)">'
        + '<line x1="-10" y1="0" x2="18" y2="-10" stroke="#f5c542" stroke-width="4.5" stroke-linecap="round"/>'
        + '<line x1="-10" y1="0" x2="18" y2="10" stroke="#f5c542" stroke-width="4.5" stroke-linecap="round"/>'
        + '<circle cx="-12" cy="-6" r="5.5" fill="none" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<circle cx="-12" cy="6" r="5.5" fill="none" stroke="' + ink + '" stroke-width="2.4"/>'
        + '</g>');
    }
    if (card.id === 'c_nephron') {
      return w('nephron', '#e0f7f4', '#b2ebe2',
        '<path d="M26 78 C26 42, 62 32, 74 52 C82 64, 70 78, 86 90 C102 102, 118 82, 114 62" fill="none" stroke="#e6a83a" stroke-width="10" stroke-linecap="round"/>'
        + '<circle cx="62" cy="66" r="24" fill="#ee828f" stroke="' + ink + '" stroke-width="3.2"/>'
        + '<circle cx="54" cy="64" r="3.2" fill="' + ink + '"/><circle cx="70" cy="64" r="3.2" fill="' + ink + '"/>'
        + '<path d="M57 73 Q62 78 67 73" fill="none" stroke="' + ink + '" stroke-width="2.5" stroke-linecap="round"/>'
        + '<path d="M104 30 C104 30 94 42 94 48 A10 10 0 0 0 114 48 C114 42 104 30 104 30 Z" fill="#38bdf8" stroke="' + ink + '" stroke-width="2.2"/>');
    }
    if (card.id === 'c_hb_quad') {
      return w('hbquad', '#fff5d6', '#fcd38d',
        '<circle cx="70" cy="72" r="50" fill="none" stroke="#f59e0b" stroke-width="2.6" stroke-dasharray="6,4"/>'
        + '<circle cx="52" cy="54" r="22" fill="#e85864" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="88" cy="54" r="22" fill="#5ea3d0" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="52" cy="90" r="22" fill="#5ea3d0" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="88" cy="90" r="22" fill="#e85864" stroke="' + ink + '" stroke-width="3"/>'
        + '<circle cx="70" cy="72" r="14" fill="#fde047" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<text x="70" y="76" text-anchor="middle" font-size="11" font-weight="900" fill="#7c2d12">Fe</text>'
        + '<path d="M54 28 L60 14 L70 24 L80 14 L86 28 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2.4" stroke-linejoin="round"/>');
    }
    return w('def', '#fff5e4', '#f2dec0', '<circle cx="70" cy="70" r="36" fill="' + card.color + '" stroke="' + ink + '" stroke-width="3.2"/>');
  }

  window.FujimiCardArt = { render: renderCardArtwork };
  if (window.FujimiArt) {
    window.FujimiArt.getCardArtHTML = renderCardArtwork;
  }
})();
