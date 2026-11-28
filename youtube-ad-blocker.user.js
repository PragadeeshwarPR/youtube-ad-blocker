// ==UserScript==
// @name         YouTube Ad Blocker
// @namespace    https://github.com/PragadeeshwarPR/youtube-ad-blocker
// @version      1.2.0
// @description  Blocks and skips YouTube ads on mobile and desktop browsers (Android and iOS).
// @author       PragadeeshwarPR
// @license      MIT
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @match        https://music.youtube.com/*
// @match        https://www.youtube-nocookie.com/embed/*
// @run-at       document-start
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/PragadeeshwarPR/youtube-ad-blocker/main/youtube-ad-blocker.user.js
// @updateURL    https://raw.githubusercontent.com/PragadeeshwarPR/youtube-ad-blocker/main/youtube-ad-blocker.user.js
// ==/UserScript==

(function () {
  'use strict';

  /* ---------------------------------------------------------------
   * 1. Strip ad data from YouTube API responses before the player
   *    ever sees it.
   * ------------------------------------------------------------- */
  const AD_KEYS = ['adPlacements', 'adSlots', 'playerAds'];

  function prune(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    for (const key of AD_KEYS) {
      if (key in obj) {
        try { delete obj[key]; } catch (_) { /* frozen object */ }
      }
    }
    // Player response may be nested (e.g. { playerResponse: {...} }).
    if (obj.playerResponse) prune(obj.playerResponse);
    if (Array.isArray(obj.contents)) {
      obj.contents = obj.contents.filter((c) => !(c && (c.adSlotRenderer ||
        (c.richItemRenderer && c.richItemRenderer.content &&
         c.richItemRenderer.content.adSlotRenderer))));
    }
    return obj;
  }

  const looksLikePlayerData = (text) =>
    typeof text === 'string' && AD_KEYS.some((key) => text.includes('"' + key + '"'));

  const nativeParse = JSON.parse;
  JSON.parse = function (text, reviver) {
    const result = nativeParse.call(this, text, reviver);
    try {
      if (looksLikePlayerData(text)) prune(result);
    } catch (_) { /* never break the page */ }
    return result;
  };

  if (window.Response && Response.prototype.json) {
    const nativeJson = Response.prototype.json;
    Response.prototype.json = function () {
      return nativeJson.call(this).then((data) => {
        try {
          if (this.url && this.url.includes('/youtubei/v1/')) prune(data);
        } catch (_) { /* ignore */ }
        return data;
      });
    };
  }

  const API_RE = /\/youtubei\/v1\/(player|next|browse|get_watch|reel)/;
  const nativeFetch = window.fetch;
  if (typeof nativeFetch === 'function') {
    window.fetch = function (input, init) {
      const promise = nativeFetch.apply(this, arguments);
      let url = '';
      try { url = typeof input === 'string' ? input : (input && input.url) || ''; } catch (_) {}
      if (!API_RE.test(url)) return promise;
      return promise.then(async (response) => {
        try {
          const text = await response.clone().text();
          if (!looksLikePlayerData(text)) return response;
          const data = prune(nativeParse.call(JSON, text));
          return new Response(JSON.stringify(data), {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          });
        } catch (_) {
          return response;
        }
      });
    };
  }

  // Initial page load embeds the player response as a global.
  let initialPlayerResponse;
  try {
    Object.defineProperty(window, 'ytInitialPlayerResponse', {
      configurable: true,
      get: () => initialPlayerResponse,
      set: (value) => { initialPlayerResponse = prune(value); },
    });
  } catch (_) { /* property already locked */ }

  /* ---------------------------------------------------------------
   * 2. Hide ad containers with CSS.
   * ------------------------------------------------------------- */
  const HIDE_SELECTORS = [
    '#masthead-ad',
    '#player-ads',
    '.video-ads',
    '.ytp-ad-module',
    '.ytp-ad-overlay-container',
    '.ytp-ad-image-overlay',
    '.ytp-suggested-action',
    'ytd-ad-slot-renderer',
    'ytd-in-feed-ad-layout-renderer',
    'ytd-display-ad-renderer',
    'ytd-promoted-sparkles-web-renderer',
    'ytd-promoted-video-renderer',
    'ytd-banner-promo-renderer',
    'ytd-statement-banner-renderer',
    'ytd-companion-slot-renderer',
    'ytd-player-legacy-desktop-watch-ads-renderer',
    'ytd-merch-shelf-renderer',
    'ytm-promoted-sparkles-web-renderer',
    'ytm-companion-ad-renderer',
    'ytm-promoted-video-renderer',
    'ad-slot-renderer',
    'ytm-statement-banner-renderer',
    '.ad-container',
    '.ad-div',
    '.masthead-ad-control',
    'ytd-enforcement-message-view-model',
    '#panels ytd-ads-engagement-panel-content-renderer',
  ];

  function injectStyle() {
    if (document.getElementById('yt-adblock-style')) return;
    const style = document.createElement('style');
    style.id = 'yt-adblock-style';
    style.textContent = HIDE_SELECTORS.join(',\n') + ' { display: none !important; }';
    (document.head || document.documentElement).appendChild(style);
  }

  /* ---------------------------------------------------------------
   * 3. Skip any ad that still slips through.
   * ------------------------------------------------------------- */
  const SKIP_BUTTONS = [
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button-container button',
    '.ytp-ad-overlay-close-button',
    'button[class*="skip-button"]',
  ].join(',');

  function skipAd() {
    const player = document.querySelector('#movie_player, .html5-video-player');
    if (!player) return;

    const adShowing =
      player.classList.contains('ad-showing') ||
      player.classList.contains('ad-interrupting');
    if (!adShowing) return;

    const video = player.querySelector('video.html5-main-video, video');
    if (video) {
      video.muted = true;
      video.playbackRate = 16;
      if (isFinite(video.duration) && video.duration > 0) {
        video.currentTime = video.duration; // jump to the end of the ad
      }
      if (video.paused) video.play().catch(() => {});
    }

    document.querySelectorAll(SKIP_BUTTONS).forEach((btn) => {
      try { btn.click(); } catch (_) { /* ignore */ }
    });
  }

  // Restore normal playback state once the ad is gone.
  function restorePlayback() {
    const player = document.querySelector('#movie_player, .html5-video-player');
    if (!player || player.classList.contains('ad-showing')) return;
    const video = player.querySelector('video');
    if (video && video.playbackRate === 16) {
      video.playbackRate = 1;
      video.muted = false;
    }
  }

  /* ---------------------------------------------------------------
   * 4. Dismiss the "ad blockers violate YouTube's ToS" popup.
   * ------------------------------------------------------------- */
  function dismissEnforcement() {
    const popup = document.querySelector('ytd-enforcement-message-view-model');
    if (!popup) return;
    const dialog = popup.closest('tp-yt-paper-dialog') || popup;
    dialog.remove();
    const backdrop = document.querySelector('tp-yt-iron-overlay-backdrop');
    if (backdrop) backdrop.remove();
    document.body && (document.body.style.overflow = '');
    const video = document.querySelector('video');
    if (video && video.paused) video.play().catch(() => {});
  }

  /* ---------------------------------------------------------------
   * Wire everything up (event-driven, no heavy polling).
   * ------------------------------------------------------------- */
  const PLAYER_SEL = '#movie_player, .html5-video-player';
  let playerObserver = null;
  let observedPlayer = null;
  let scheduled = false;

  function playerTick() {
    skipAd();
    restorePlayback();
  }

  // Watch only the player's class attribute: ads toggle "ad-showing" there.
  function attachPlayerObserver() {
    const player = document.querySelector(PLAYER_SEL);
    if (!player || player === observedPlayer) return;
    if (playerObserver) playerObserver.disconnect();
    observedPlayer = player;
    playerObserver = new MutationObserver(playerTick);
    playerObserver.observe(player, { attributes: true, attributeFilter: ['class'] });
    playerTick();
  }

  // Cheap, throttled page-level check (once per animation frame at most).
  function pageTick() {
    scheduled = false;
    attachPlayerObserver();
    dismissEnforcement();
  }
  function schedulePageTick() {
    if (scheduled) return;
    scheduled = true;
    (window.requestAnimationFrame || setTimeout)(pageTick);
  }

  injectStyle();
  document.addEventListener('DOMContentLoaded', () => { injectStyle(); schedulePageTick(); });
  window.addEventListener('yt-navigate-finish', schedulePageTick, true);
  window.addEventListener('pageshow', schedulePageTick);

  // Only react to nodes being added/removed (no attribute or text noise).
  const startPageObserver = () =>
    new MutationObserver(schedulePageTick).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  if (document.documentElement) startPageObserver();
  else document.addEventListener('DOMContentLoaded', startPageObserver);

  // Light safety net while an ad is on screen.
  setInterval(() => { if (observedPlayer) playerTick(); }, 1000);
})();
