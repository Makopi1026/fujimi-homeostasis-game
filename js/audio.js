// ============================================================================
// Audio Engine: iPad Safari / Chrome Compatible Single-Element BGM + Web Audio SE
// Dedicated for 富士見中高附属病院 看護実習 〜ホメオスタシスの不思議なしくみ〜
// ============================================================================
(function () {
  'use strict';

  const BGM_TRACKS = {
    lobby:  { src: 'BGM/Nostalgia.mp3',        title: 'Nostalgia（病院アトリウム）' },
    battle: { src: 'BGM/Battle-memoria.mp3',   title: 'Battle-memoria（臨床バトル）' },
    boss:   { src: 'BGM/Battle-Sanctuary.mp3', title: 'Battle-Sanctuary（最終決戦）' },
    race:   { src: 'BGM/Battle-Conflict.mp3',  title: 'Battle-Conflict（循環レース・救急戦）' },
    patrol: { src: 'BGM/8bit-Battle01.mp3',    title: '8bit-Battle01（アクション実習）' }
  };

  const JINGLE_TRACKS = {
    gacha: { src: 'BGM/8bit-ME_INN.mp3', title: '8bit-ME_INN（ガチャ演出）' }
  };

  const KEY_VOL = 'fujimi_hm_bgm_vol';
  const KEY_BGM = 'fujimi_hm_bgm_on';
  const KEY_SE  = 'fujimi_hm_se_on';

  let soundEnabled = true;
  let bgmEnabled = true;
  let bgmVolume = 0.45;
  let currentScene = 'lobby';
  let activeSceneKey = null;
  let fadeTimer = null;
  let audioCtx = null;
  let unlocked = false;
  let jingleActive = false;
  let jingleTitle = '';
  let resumeBgmAfterJingle = false;
  let resumeBgmScene = 'lobby';
  let resumeBgmTime = 0;

  // Reuse a single Audio instance so iOS/iPadOS Safari & Chrome keep playback unlocked across scene transitions
  const bgmAudio = new Audio();
  bgmAudio.loop = true;
  bgmAudio.preload = 'auto';
  bgmAudio.setAttribute('playsinline', '');

  try {
    const savedVol = localStorage.getItem(KEY_VOL);
    if (savedVol !== null) bgmVolume = Math.max(0, Math.min(1, parseFloat(savedVol) || 0.45));
    const savedBgm = localStorage.getItem(KEY_BGM);
    if (savedBgm === '0') bgmEnabled = false;
    const savedSe = localStorage.getItem(KEY_SE);
    if (savedSe === '0') soundEnabled = false;
  } catch (e) {}

  function ensureAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(type) {
    if (!soundEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      const beep = function (freq, start, dur, wave, vol, endFreq) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        if (endFreq) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + start + dur);
        }
        gain.gain.setValueAtTime(vol || 0.09, now + start);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      };

      if (type === 'ok') {
        beep(587.3, 0, 0.11, 'triangle', 0.12);
        beep(880, 0.09, 0.22, 'triangle', 0.13);
      } else if (type === 'ng') {
        beep(245, 0, 0.15, 'sawtooth', 0.065, 210);
        beep(185, 0.13, 0.24, 'sawtooth', 0.065, 145);
      } else if (type === 'tap') {
        beep(540, 0, 0.045, 'sine', 0.055, 620);
      } else if (type === 'drop') {
        beep(680, 0, 0.08, 'sine', 0.09, 1080);
      } else if (type === 'pip') {
        beep(740, 0, 0.05, 'triangle', 0.075, 920);
      } else if (type === 'clot') {
        beep(440, 0, 0.08, 'triangle', 0.1);
        beep(659.3, 0.07, 0.1, 'triangle', 0.11);
        beep(987.8, 0.15, 0.22, 'triangle', 0.13);
      } else if (type === 'coagWeave') {
        // フィブリン網が傷口を縫い合わせる爽快音
        beep(523.3, 0, 0.06, 'sine', 0.09, 659.3);
        beep(659.3, 0.055, 0.06, 'sine', 0.10, 880.0);
        beep(880.0, 0.11, 0.14, 'triangle', 0.12, 1174.7);
      } else if (type === 'coagSeal') {
        // 傷口完全止血フィニッシュ音！
        beep(523.3, 0, 0.09, 'triangle', 0.12);
        beep(659.3, 0.08, 0.09, 'triangle', 0.12);
        beep(784.0, 0.16, 0.09, 'triangle', 0.12);
        beep(1046.5, 0.24, 0.16, 'triangle', 0.14);
        beep(1318.5, 0.36, 0.30, 'sine', 0.13);
      } else if (type === 'vitalAlert') {
        // 残り10秒未満：病院バイタルモニター低下アラート（ピピッ）
        beep(987.8, 0, 0.075, 'sine', 0.095);
        beep(784.0, 0.10, 0.10, 'sine', 0.09);
      } else if (type === 'vitalAlertUrgent') {
        // 残り3秒以下：緊急バイタルアラート（ピピピッ！）
        beep(1046.5, 0, 0.06, 'sine', 0.10);
        beep(1046.5, 0.085, 0.06, 'sine', 0.10);
        beep(880.0, 0.17, 0.11, 'triangle', 0.095);
      } else if (type === 'lap') {
        beep(523.3, 0, 0.09, 'triangle', 0.12);
        beep(659.3, 0.08, 0.09, 'triangle', 0.12);
        beep(784.0, 0.16, 0.09, 'triangle', 0.12);
        beep(1046.5, 0.24, 0.28, 'triangle', 0.14);
      } else if (type === 'heal') {
        beep(523.3, 0, 0.1, 'sine', 0.09);
        beep(659.3, 0.08, 0.1, 'sine', 0.09);
        beep(784.0, 0.16, 0.22, 'sine', 0.11);
      } else if (type === 'shield') {
        beep(392, 0, 0.12, 'triangle', 0.11, 784);
      } else if (type === 'heartbeat') {
        beep(95, 0, 0.12, 'sine', 0.14, 58);
        beep(85, 0.18, 0.14, 'sine', 0.11, 52);
      } else if (type === 'crit') {
        beep(659.3, 0, 0.08, 'triangle', 0.13);
        beep(880.0, 0.07, 0.08, 'triangle', 0.13);
        beep(1174.7, 0.14, 0.12, 'triangle', 0.14);
        beep(1568.0, 0.22, 0.24, 'sine', 0.11);
      } else if (type === 'gachaSpin') {
        beep(440, 0, 0.07, 'triangle', 0.08, 520);
        beep(520, 0.08, 0.07, 'triangle', 0.08, 620);
        beep(620, 0.16, 0.07, 'triangle', 0.09, 760);
        beep(760, 0.24, 0.14, 'triangle', 0.1, 980);
      } else if (type === 'gacha') {
        beep(440, 0, 0.08, 'sine', 0.1);
        beep(554.4, 0.08, 0.08, 'sine', 0.1);
        beep(659.3, 0.16, 0.08, 'sine', 0.1);
        beep(880, 0.24, 0.3, 'triangle', 0.14);
      } else if (type === 'gachaSSR') {
        const notes = [523.3, 659.3, 784.0, 1046.5, 1318.5, 1568.0];
        notes.forEach(function (n, idx) {
          beep(n, idx * 0.075, 0.28, idx % 2 === 0 ? 'triangle' : 'sine', 0.12);
        });
      } else if (type === 'shoot') {
        beep(780, 0, 0.04, 'sine', 0.032, 460);
      } else if (type === 'laser') {
        beep(1220, 0, 0.09, 'sawtooth', 0.035, 340);
      } else if (type === 'hit') {
        beep(980, 0, 0.065, 'triangle', 0.07, 640);
      } else if (type === 'bossWarn') {
        beep(310, 0, 0.18, 'sawtooth', 0.09, 260);
        beep(310, 0.22, 0.18, 'sawtooth', 0.09, 260);
        beep(390, 0.44, 0.26, 'sawtooth', 0.1, 220);
      } else if (type === 'bomb') {
        beep(220, 0, 0.45, 'sawtooth', 0.11, 55);
        beep(880, 0.05, 0.35, 'triangle', 0.1, 1760);
      } else if (type === 'bossDefeat') {
        beep(523.3, 0, 0.12, 'triangle', 0.13);
        beep(659.3, 0.1, 0.12, 'triangle', 0.13);
        beep(784.0, 0.2, 0.12, 'triangle', 0.13);
        beep(1046.5, 0.3, 0.18, 'triangle', 0.14);
        beep(1318.5, 0.44, 0.36, 'triangle', 0.14);
      } else if (type === 'nephronFilter') {
        // ろ過成功：ボーマンのうへポチャンと透き通る水滴音
        beep(523.3, 0, 0.08, 'sine', 0.13, 784.0);
        beep(1046.5, 0.05, 0.14, 'triangle', 0.09);
      } else if (type === 'nephronKeep') {
        // ろ過されない（血管キープ）成功：軽やかなコロン音
        beep(440.0, 0, 0.07, 'triangle', 0.11, 587.3);
        beep(659.3, 0.04, 0.11, 'sine', 0.09);
      } else if (type === 'nephronReabsorb') {
        // 再吸収成功：毛細血管へスーッと吸い上がる爽快音
        beep(587.3, 0, 0.07, 'sine', 0.12, 880.0);
        beep(1174.7, 0.05, 0.15, 'triangle', 0.10);
      } else if (type === 'nephronPass') {
        // イヌリン0%排出成功：スッと抜けるクリーン音
        beep(659.3, 0, 0.06, 'sine', 0.10, 493.9);
        beep(784.0, 0.05, 0.12, 'triangle', 0.08);
      } else if (type === 'nephronTap') {
        // 空打ち時のやさしい水滴タップ音
        beep(480, 0, 0.04, 'sine', 0.06, 560);
      } else if (type === 'nephronMiss') {
        // ミス時のやわらかい低音
        beep(210, 0, 0.14, 'triangle', 0.07, 140);
        beep(155, 0.06, 0.16, 'sine', 0.06, 110);
      } else if (type === 'pulseBeat1') {
        // 血流リズム1拍目：穏やかな心拍・低パルス
        beep(110, 0, 0.11, 'sine', 0.09, 64);
      } else if (type === 'pulseBeat2') {
        // 血流リズム2・4拍目：軽やかな水滴クリック
        beep(660, 0, 0.035, 'sine', 0.038, 760);
      } else if (type === 'pulseBeat3') {
        // 血流リズム3拍目：少し明るいパルス
        beep(146.8, 0, 0.09, 'sine', 0.07, 82);
      } else if (type === 'raceCount') {
        // レース開始カウントダウン（3・2・1）
        beep(523.3, 0, 0.09, 'triangle', 0.11);
      } else if (type === 'raceGo') {
        // レーススタート（GO!!）
        beep(784.0, 0, 0.12, 'triangle', 0.13, 1046.5);
        beep(1046.5, 0.04, 0.24, 'sine', 0.12, 1318.5);
      } else if (type === 'raceStall') {
        // 失速・ブレーキ音
        beep(280, 0, 0.14, 'sawtooth', 0.065, 135);
        beep(175, 0.09, 0.18, 'triangle', 0.065, 110);
      } else if (type === 'kawaraBreak') {
        // 瓦割り成功：パキーンと小気味よい破砕音＋上昇チャイム
        beep(170, 0, 0.08, 'triangle', 0.14, 72);
        beep(980, 0.015, 0.06, 'sawtooth', 0.055, 320);
        beep(659.3, 0.06, 0.09, 'triangle', 0.11);
        beep(880.0, 0.12, 0.14, 'triangle', 0.12);
      } else if (type === 'kawaraHardBreak') {
        // 10問ごと難問瓦撃破：重厚な衝撃音＋閃光ファンファーレ！
        beep(130, 0, 0.14, 'sawtooth', 0.12, 48);
        beep(1180, 0.02, 0.09, 'sawtooth', 0.06, 260);
        beep(523.3, 0.08, 0.09, 'triangle', 0.13);
        beep(784.0, 0.15, 0.09, 'triangle', 0.13);
        beep(1046.5, 0.22, 0.14, 'triangle', 0.14);
        beep(1568.0, 0.30, 0.26, 'sine', 0.13);
      } else if (type === 'kawaraFail') {
        // 瓦が割れずに弾かれた音
        beep(210, 0, 0.14, 'square', 0.06, 150);
        beep(140, 0.12, 0.24, 'sawtooth', 0.07, 92);
      } else if (type === 'deptFx1') {
        // 第1科（体液・浸透圧）：透き通る水波紋アルペジオ
        beep(523.3, 0, 0.09, 'sine', 0.10, 659.3);
        beep(659.3, 0.06, 0.10, 'sine', 0.10, 784.0);
        beep(1046.5, 0.13, 0.20, 'triangle', 0.09);
      } else if (type === 'deptFx2') {
        // 第2科（血液凝固・フィブリン網）：ピンッと張り巡らせる繊維コード
        beep(440.0, 0, 0.06, 'triangle', 0.10, 659.3);
        beep(659.3, 0.055, 0.06, 'triangle', 0.11, 880.0);
        beep(987.8, 0.11, 0.16, 'triangle', 0.12, 1174.7);
      } else if (type === 'deptFx3') {
        // 第3科（心臓・刺激伝導系）：ドクン心拍＋ECGモニター閃光ピッ
        beep(108, 0, 0.11, 'sine', 0.14, 62);
        beep(96, 0.11, 0.11, 'sine', 0.11, 56);
        beep(1318.5, 0.17, 0.12, 'sine', 0.10);
      } else if (type === 'deptFx4') {
        // 第4科（全身循環・血流ターボ）：シュバッと加速する血流スイープ
        beep(392.0, 0, 0.08, 'triangle', 0.10, 784.0);
        beep(587.3, 0.06, 0.09, 'sine', 0.10, 1174.7);
        beep(1174.7, 0.14, 0.16, 'triangle', 0.09);
      } else if (type === 'deptFx5') {
        // 第5科（呼吸ガス・O₂解離）：シュワッと弾ける酸素バブルチャージ
        beep(659.3, 0, 0.055, 'sine', 0.09, 987.8);
        beep(784.0, 0.05, 0.055, 'sine', 0.09, 1174.7);
        beep(1046.5, 0.10, 0.14, 'sine', 0.10, 1568.0);
      } else if (type === 'deptFx6') {
        // 第6科（腎臓・ネフロン浄化）：クリスタル水滴＋浄化ハーモニー
        beep(587.3, 0, 0.08, 'sine', 0.11, 880.0);
        beep(880.0, 0.06, 0.09, 'triangle', 0.10, 1318.5);
        beep(1318.5, 0.14, 0.20, 'sine', 0.09);
      } else if (type === 'deptFx7') {
        // 第7科（クリアランス計算・ポイント2倍！）：黄金クリスタル＋コイン連打チャイム
        beep(659.3, 0, 0.07, 'triangle', 0.12);
        beep(880.0, 0.06, 0.07, 'triangle', 0.12);
        beep(1174.7, 0.12, 0.08, 'triangle', 0.13);
        beep(1568.0, 0.19, 0.18, 'sine', 0.13);
        beep(2093.0, 0.26, 0.22, 'sine', 0.09);
      } else if (type === 'fanfare') {
        beep(523.3, 0, 0.12, 'triangle', 0.11);
        beep(659.3, 0.11, 0.12, 'triangle', 0.11);
        beep(784.0, 0.22, 0.12, 'triangle', 0.11);
        beep(1046.5, 0.34, 0.34, 'triangle', 0.13);
      }
    } catch (e) {}
  }

  function updateAudioUI() {
    const bgmBtn = document.getElementById('bgmToggleBtn');
    const seBtn = document.getElementById('soundToggleBtn');
    const pill = document.getElementById('lobbyBgmPill');
    const volSlider = document.getElementById('bgmVolumeSlider');
    const track = BGM_TRACKS[currentScene] || BGM_TRACKS.lobby;
    const displayTitle = jingleActive && jingleTitle ? jingleTitle : track.title;
    const isActuallyPlaying = (bgmEnabled || jingleActive) && !bgmAudio.paused && !!bgmAudio.getAttribute('src');

    if (bgmBtn) {
      bgmBtn.textContent = bgmEnabled
        ? (isActuallyPlaying ? '🎵 再生中' : '🎵 BGM')
        : '🔇 BGM';
      bgmBtn.title = bgmEnabled ? 'BGM：ON（クリックでOFF）' : 'BGM：OFF（クリックでON）';
    }
    if (seBtn) {
      seBtn.textContent = soundEnabled ? '🔊 効果音' : '🔇 効果音';
      seBtn.title = soundEnabled ? '効果音：ON（クリックでOFF）' : '効果音：OFF（クリックでON）';
    }
    if (volSlider) {
      volSlider.value = String(Math.round(bgmVolume * 100));
    }
    if (pill) {
      if (!bgmEnabled && !jingleActive) {
        pill.className = 'bgm-pill';
        pill.innerHTML = '🔇 BGM：OFF（タップでON）';
      } else if (isActuallyPlaying) {
        pill.className = 'bgm-pill playing';
        pill.innerHTML = '<span class="bgm-wave"><span></span><span></span><span></span></span> ♪ ' + displayTitle + '（タップで停止）';
      } else {
        pill.className = 'bgm-pill';
        pill.innerHTML = '▶ タップしてBGMを再生：' + track.title;
      }
    }
  }

  function fadeInBgm() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    let step = 0;
    const total = 10;
    try { bgmAudio.volume = Math.max(0.02, bgmVolume * 0.1); } catch (e) {}
    fadeTimer = setInterval(function () {
      step += 1;
      if (!bgmEnabled || bgmAudio.paused) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        return;
      }
      try {
        bgmAudio.volume = Math.min(bgmVolume, bgmVolume * (step / total));
      } catch (e) {}
      if (step >= total) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }, 35);
  }

  function playSceneBgm(sceneKey, forceRestart, startAtSec) {
    const mapped = sceneKey === 'er' ? 'race' : sceneKey;
    currentScene = BGM_TRACKS[mapped] ? mapped : 'lobby';
    jingleActive = false;
    jingleTitle = '';
    resumeBgmAfterJingle = false;
    bgmAudio.loop = true;

    if (!bgmEnabled) {
      updateAudioUI();
      return;
    }
    if (!forceRestart && activeSceneKey === currentScene && !bgmAudio.paused) {
      updateAudioUI();
      return;
    }

    const track = BGM_TRACKS[currentScene];
    const currentSrcAttr = bgmAudio.getAttribute('src');
    const changedSrc = currentSrcAttr !== track.src;
    if (changedSrc) {
      bgmAudio.setAttribute('src', track.src);
      try { bgmAudio.load(); } catch (e) {}
    } else if (forceRestart) {
      try { bgmAudio.currentTime = 0; } catch (e) {}
    }

    activeSceneKey = currentScene;
    const seekTime = (typeof startAtSec === 'number' && startAtSec > 0.2) ? startAtSec : 0;
    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(function () {
        unlocked = true;
        if (seekTime > 0 && changedSrc) {
          try {
            if (!isNaN(bgmAudio.duration) && seekTime < bgmAudio.duration - 1) {
              bgmAudio.currentTime = seekTime;
            }
          } catch (e) {}
        }
        fadeInBgm();
        updateAudioUI();
      }).catch(function () {
        activeSceneKey = null;
        updateAudioUI();
      });
    } else {
      try { bgmAudio.volume = bgmVolume; } catch (e) {}
      updateAudioUI();
    }
  }

  function playJingle(jingleKey, fallbackTone) {
    const jingle = JINGLE_TRACKS[jingleKey];
    if (!jingle) return false;
    if (!bgmEnabled && !soundEnabled) return false;

    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }

    if (!jingleActive) {
      resumeBgmAfterJingle = bgmEnabled && !bgmAudio.paused && !!activeSceneKey;
      resumeBgmScene = currentScene;
      try { resumeBgmTime = bgmAudio.currentTime || 0; } catch (e) { resumeBgmTime = 0; }
    }

    jingleActive = true;
    jingleTitle = jingle.title;
    activeSceneKey = null;
    bgmAudio.loop = false;

    const currentSrcAttr = bgmAudio.getAttribute('src');
    if (currentSrcAttr !== jingle.src) {
      bgmAudio.setAttribute('src', jingle.src);
      try { bgmAudio.load(); } catch (e) {}
    } else {
      try { bgmAudio.currentTime = 0; } catch (e) {}
    }
    try { bgmAudio.volume = Math.max(0.25, Math.min(1, bgmVolume > 0 ? bgmVolume : 0.45)); } catch (e) {}

    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(function () {
        unlocked = true;
        updateAudioUI();
      }).catch(function () {
        jingleActive = false;
        jingleTitle = '';
        bgmAudio.loop = true;
        if (fallbackTone) playTone(fallbackTone);
        if (resumeBgmAfterJingle && bgmEnabled) {
          playSceneBgm(resumeBgmScene, false, resumeBgmTime);
        } else {
          updateAudioUI();
        }
      });
    } else {
      updateAudioUI();
    }
    return true;
  }

  bgmAudio.addEventListener('ended', function () {
    if (!jingleActive) return;
    const shouldResume = resumeBgmAfterJingle && bgmEnabled;
    const targetScene = resumeBgmScene || currentScene;
    const targetTime = resumeBgmTime || 0;
    jingleActive = false;
    jingleTitle = '';
    resumeBgmAfterJingle = false;
    bgmAudio.loop = true;
    if (shouldResume) {
      playSceneBgm(targetScene, false, targetTime);
    } else {
      updateAudioUI();
    }
  });

  function stopBgm() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    jingleActive = false;
    jingleTitle = '';
    resumeBgmAfterJingle = false;
    bgmAudio.loop = true;
    try { bgmAudio.pause(); } catch (e) {}
    activeSceneKey = null;
    updateAudioUI();
  }

  function toggleBgm(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (bgmEnabled && bgmAudio.paused) {
      playSceneBgm(currentScene, false);
      return;
    }
    bgmEnabled = !bgmEnabled;
    try { localStorage.setItem(KEY_BGM, bgmEnabled ? '1' : '0'); } catch (e) {}
    if (bgmEnabled) {
      playSceneBgm(currentScene, false);
    } else {
      stopBgm();
    }
    updateAudioUI();
  }

  function setVolume(percentVal) {
    bgmVolume = Math.max(0, Math.min(1, Number(percentVal) / 100));
    try { localStorage.setItem(KEY_VOL, String(bgmVolume)); } catch (e) {}
    if (!bgmAudio.paused) {
      try { bgmAudio.volume = bgmVolume; } catch (e) {}
    }
    updateAudioUI();
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(KEY_SE, soundEnabled ? '1' : '0'); } catch (e) {}
    updateAudioUI();
    if (soundEnabled) playTone('tap');
  }

  function unlockOnFirstGesture() {
    ensureAudioCtx();
    if (!unlocked && bgmEnabled && bgmAudio.paused) {
      playSceneBgm(currentScene, false);
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (!bgmAudio.paused) {
        try { bgmAudio.pause(); } catch (e) {}
      }
    } else if (jingleActive) {
      const shouldResume = resumeBgmAfterJingle && bgmEnabled;
      const targetScene = resumeBgmScene || currentScene;
      jingleActive = false;
      jingleTitle = '';
      resumeBgmAfterJingle = false;
      bgmAudio.loop = true;
      if (shouldResume) playSceneBgm(targetScene, false);
      else updateAudioUI();
    } else if (bgmEnabled && unlocked && activeSceneKey) {
      bgmAudio.play().then(updateAudioUI).catch(function () {});
    }
  });

  // 腎臓・仕分けの達人用：穏やかなマリンバ／水滴メロディ1音再生（Web Audio完全同期）
  function playNephronNote(freq, vol, dur) {
    if (!soundEnabled || !freq) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.045, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (dur || 0.26));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (dur || 0.26) + 0.03);
    } catch (e) {}
  }

  // 血液循環レース用：コンボ連動の加速ブーストSE
  function playRaceBoost(combo) {
    if (!soundEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const step = Math.min(10, Math.max(0, (combo || 1) - 1));
      const base = 523.3 * Math.pow(1.06, step);
      const beep = function (f0, f1, delay, dur, wave, vol) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave || 'triangle';
        osc.frequency.setValueAtTime(f0, now + delay);
        if (f1) osc.frequency.exponentialRampToValueAtTime(f1, now + delay + dur);
        gain.gain.setValueAtTime(vol || 0.10, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      };
      beep(base * 0.75, base * 1.45, 0, 0.09, 'sine', 0.085);
      beep(base, base * 1.5, 0.045, 0.14, 'triangle', 0.12);
    } catch (e) {}
  }

  // 血液循環レース・肺循環7連スプリント用：駆け上がる7音階SE
  function playRaceSprintNote(stepIdx) {
    if (!soundEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const scale = [523.3, 587.3, 659.3, 698.5, 784.0, 880.0, 1046.5];
      const idx = Math.max(0, Math.min(scale.length - 1, (stepIdx || 1) - 1));
      const freq = scale[idx];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.09);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
      if (idx === scale.length - 1) {
        playTone('lap');
      }
    } catch (e) {}
  }

  window.FujimiAudio = {
    playTone: playTone,
    playNephronNote: playNephronNote,
    playRaceBoost: playRaceBoost,
    playRaceSprintNote: playRaceSprintNote,
    isSoundEnabled: function () { return soundEnabled; },
    playSceneBgm: playSceneBgm,
    playJingle: playJingle,
    playGachaJingle: function () { return playJingle('gacha', 'gachaSpin'); },
    stopBgm: stopBgm,
    toggleBgm: toggleBgm,
    toggleSound: toggleSound,
    setVolume: setVolume,
    updateAudioUI: updateAudioUI,
    unlockOnFirstGesture: unlockOnFirstGesture,
    getTrackName: function () {
      if (jingleActive && jingleTitle) return jingleTitle;
      return (BGM_TRACKS[currentScene] || BGM_TRACKS.lobby).title;
    }
  };

  window.playTone = playTone;
  window.toggleBgm = toggleBgm;
  window.toggleSound = toggleSound;
})();
