// ============================================================================
// Service Worker for 富士見中高附属病院 看護実習 〜ホメオスタシスの不思議なしくみ〜
// - 専用 CACHE_NAME（同一オリジンの免疫ゲームキャッシュと完全分離！）
// - iPad Safari / Chrome オフライン対応 & Safari MP3 Range (206) 安全通過
// ============================================================================
const CACHE_NAME = 'fujimi-homeostasis-v29-20261203';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/data-core.js',
  './js/data-cards.js',
  './js/wrong-reasons.js',
  './js/card-art.js',
  './js/avatar.js',
  './js/audio.js',
  './js/labs.js',
  './js/battle.js',
  './js/patrol.js',
  './js/circ-race.js',
  './js/kidney-pro.js',
  './js/coag-puzzle.js',
  './js/gacha.js',
  './js/dojo.js',
  './js/clinic.js',
  './js/report.js',
  './js/hours.js',
  './js/app.js',
  './assets/video/opening.mp4',
  './assets/images/bg_clinic.jpg',
  './assets/images/hero_lobby.jpg',
  './assets/images/fujijika_normal.jpg',
  './assets/images/fujijika_happy.jpg',
  './assets/images/fujijika_worried.jpg',
  './assets/images/fujijika_sleepy.jpg',
  './assets/images/intern_night_study.jpg',
  './assets/images/boss_1_fluid.jpg',
  './assets/images/boss_2_clot.jpg',
  './assets/images/boss_3_arrhythmia.jpg',
  './assets/images/boss_4_hypoxia.svg',
  './assets/images/boss_5_co2.jpg',
  './assets/images/boss_6_toxin.jpg',
  './assets/images/boss_7_osmosis.jpg',
  './assets/images/boss_exam_homeo.jpg',
  './assets/images/cards/c_fujijika.jpg',
  './assets/images/stages/stage_1_fluid.jpg',
  './assets/images/stages/stage_2_coag.jpg',
  './assets/images/stages/stage_3_heart.jpg',
  './assets/images/stages/stage_4_circ.svg',
  './assets/images/stages/stage_5_o2.jpg',
  './assets/images/stages/stage_6_kidney.jpg',
  './assets/images/stages/stage_7_calc.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        // 重要：同一オリジン上の免疫ゲーム（fujimi-hospital-*）のキャッシュを消さないようプレフィックス限定！
        keys.filter(function (k) { return k.startsWith('fujimi-homeostasis-') && k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 利用時間判定用のサーバー時刻確認リクエストは絶対にキャッシュせずネットワーク直通！
  if (url.searchParams.has('_timecheck')) return;

  // Safari / Chrome audio Range (206) requests pass straight through
  if (req.headers.get('range')) {
    event.respondWith(
      fetch(req).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      })
    );
    return;
  }

  const isCodeOrDoc =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.webmanifest');

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
        }
        return res;
      });
    })
  );
});
