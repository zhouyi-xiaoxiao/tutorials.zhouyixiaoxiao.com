// Privacy-first, zero-popup, cookieless first-party analytics for tutorials.zhouyixiaoxiao.com.
// Compatible with both v1 and v2 https://stats.zhouyixiaoxiao.com/api/collect contracts.
// - Fires automatically on load in cookieless mode (NO popup cookie banner).
// - NEVER sets tracking cookies (uses credentials: "omit"), NEVER writes cross-session localStorage IDs,
//   NEVER fingerprints, NEVER collects raw IPs.
// - Only writes localStorage.zy_optout = "1" when a visitor explicitly clicks Opt out in the footer modal.
(function () {
  'use strict';
  const d = document, w = window, l = location, N = Date.now, P = Math, de = d.documentElement;
  if (w.__zyStatsLoaded) return;
  w.__zyStatsLoaded = 1;

  const CS = d.currentScript || d.querySelector('script[src*="zy-stats.js"]');
  const ds = (CS && CS.dataset) || {};
  const HOST_RE = /^([a-z0-9-]+\.)?zhouyixiaoxiao\.com$/;
  const FILE_RE = /\.(pdf|zip|tgz|tar\.gz|bib|ipynb|pptx?|docx?|xlsx?|csv|epub)($|\?)/i;
  const ENDPOINT = 'https://stats.zhouyixiaoxiao.com/api/';
  const rawSite = (ds.site || '').trim().toLowerCase().split(':')[0];
  const SITE = HOST_RE.test(rawSite) ? rawSite : (l.hostname || 'tutorials.zhouyixiaoxiao.com').toLowerCase();
  const OPTOUT_KEY = 'zy_optout';
  const MAX_DWELL = 14400000; // 4 hours cap

  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const isOptedOut = () => lsGet(OPTOUT_KEY) === '1';

  function isZh() {
    if (de.dataset && de.dataset.lang === 'zh') return true;
    if (de.dataset && de.dataset.lang === 'en') return false;
    return /^zh/i.test(de.lang || '');
  }

  function hexId(bytes) {
    try {
      if (w.crypto && crypto.getRandomValues) {
        const a = new Uint8Array(bytes);
        crypto.getRandomValues(a);
        return Array.from(a, x => x.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    let s = '';
    while (s.length < bytes * 2) s += P.random().toString(16).slice(2);
    return s.slice(0, bytes * 2);
  }

  function devCat(vw) {
    const ua = navigator.userAgent || '';
    const touch = (navigator.maxTouchPoints || 0) > 1;
    if (/ipad|tablet|playbook|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return 'tablet';
    if (/macintosh/i.test(ua) && touch) return 'tablet';
    if (/iphone|ipod|mobile|windows phone|blackberry/i.test(ua)) return 'mobile';
    if (vw > 0 && vw < 640) return 'mobile';
    if (vw >= 640 && vw <= 1024 && touch) return 'tablet';
    return 'desktop';
  }

  function getTheme() {
    const dt = de.dataset && de.dataset.theme;
    if (dt === 'dark' || dt === 'light') return dt;
    try {
      if (w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch (e) {}
    return 'light';
  }

  function getNavTiming() {
    let load_ms = 0, nav_type = '';
    try {
      const nav = w.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
      if (nav) {
        nav_type = String(nav.type || '').slice(0, 24);
        const raw = nav.loadEventEnd > 0 ? nav.loadEventEnd
          : nav.domContentLoadedEventEnd > 0 ? nav.domContentLoadedEventEnd
          : nav.responseEnd > 0 ? nav.responseEnd
          : (typeof performance.now === 'function' ? performance.now() : 0);
        if (raw > 0 && Number.isFinite(raw)) load_ms = P.min(60000, P.max(0, P.round(raw)));
      }
    } catch (e) {}
    return {load_ms, nav_type};
  }

  function getNetType() {
    try {
      const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      return c && typeof c.effectiveType === 'string' ? c.effectiveType.slice(0, 16) : '';
    } catch (e) { return ''; }
  }

  function getDocHeight() {
    return P.max(de.scrollHeight || 0, d.body ? d.body.scrollHeight : 0);
  }

  let bound = false, active = false, sid = '', curPath = '';
  let visAt = 0, dwell = 0, maxSc = 0, lastD = 0, lastS = 0, timer = 0;
  let R = null, lastOpener = null;
  const onceKeys = new Set();
  const lastEmitAt = new Map();

  function send(payload, path = 'collect', useBeacon = false) {
    if (isOptedOut()) return;
    const body = JSON.stringify(payload);
    const url = ENDPOINT + path;
    // Prefer fetch with credentials: "omit" + keepalive so ZERO cookies are ever sent or received.
    const beaconFallback = () => {
      if (useBeacon && navigator.sendBeacon) {
        try { navigator.sendBeacon(url, new Blob([body], {type: 'application/json'})); } catch (err) {}
      }
    };
    try {
      if (typeof fetch === 'function') {
        fetch(url, {method: 'POST', credentials: 'omit', keepalive: true, body}).catch(beaconFallback);
        return;
      }
    } catch (e) {}
    beaconFallback();
  }

  function baseEvt(type) {
    return {
      type,
      mode: 'cookieless',
      consent: false,
      site: SITE,
      path: curPath || l.pathname,
      sid,
    };
  }

  function calcScroll() {
    const h = getDocHeight();
    if (h <= 0) return maxSc;
    const pct = P.min(100, P.max(0, P.round(((w.scrollY || de.scrollTop || 0) + (w.innerHeight || de.clientHeight || 0)) / h * 100)));
    if (pct > maxSc) maxSc = pct;
    return maxSc;
  }

  function flush(force, useBeacon = false) {
    if (!active || isOptedOut() || !sid) return;
    const ms = P.min(MAX_DWELL, dwell + (visAt ? P.max(0, N() - visAt) : 0));
    const sp = calcScroll();
    if (force ? (ms > lastD || sp > lastS || ms > 0) : (ms - lastD >= 4000 || sp > lastS)) {
      lastD = ms;
      lastS = sp;
      send({...baseEvt('engage'), dwell_ms: ms, scroll_pct: sp}, 'collect', useBeacon);
    }
    if (ms >= MAX_DWELL && timer) { clearInterval(timer); timer = 0; }
  }

  function track(label, targetUrl, opts) {
    if (!active || isOptedOut() || !sid || !label) return;
    const lbl = String(label).trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!lbl) return;
    const o = opts || {};
    if (o.onceKey) {
      if (onceKeys.has(o.onceKey)) return;
      onceKeys.add(o.onceKey);
    }
    const cd = typeof o.cooldownMs === 'number' ? o.cooldownMs : 0;
    if (cd > 0) {
      const now = N();
      const prev = lastEmitAt.get(lbl) || 0;
      if (now - prev < cd) return;
      lastEmitAt.set(lbl, now);
    }
    const safeUrl = targetUrl
      ? String(targetUrl).slice(0, 500)
      : (l.origin + (curPath || l.pathname) + '#' + encodeURIComponent(lbl)).slice(0, 500);
    send({...baseEvt('click'), target_url: safeUrl, target_label: lbl}, 'collect', Boolean(o.useBeacon));
  }

  function classifyPdf(pathname) {
    const low = String(pathname || '').toLowerCase();
    if (low.includes('linear')) return 'pdf:linear';
    if (low.includes('pure')) return 'pdf:pure';
    const base = low.split('/').pop() || 'file';
    return 'pdf:' + base.replace(/[^a-z0-9._-]+/g, '-').slice(0, 48);
  }

  function startPv() {
    sid = hexId(12); // In-memory per-tab random ID; never saved to storage or cookie
    curPath = l.pathname;
    dwell = maxSc = lastD = lastS = 0;
    visAt = d.visibilityState === 'visible' ? N() : 0;
    calcScroll();
    const vw = w.innerWidth || de.clientWidth || 0;
    const vh = w.innerHeight || de.clientHeight || 0;
    const qs = new URLSearchParams(l.search);
    const {load_ms, nav_type} = getNavTiming();
    const isTouch = ((navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in w)) ? 1 : 0;
    const evt = {
      ...baseEvt('pageview'),
      title: (d.title || '').slice(0, 200),
      referrer: (d.referrer || '').slice(0, 400),
      vw, vh,
      vp_w: vw, vp_h: vh,
      screen_w: (w.screen && w.screen.width) || 0,
      screen_h: (w.screen && w.screen.height) || 0,
      dpr: Number((w.devicePixelRatio || 1).toFixed(2)),
      device: devCat(vw),
      theme: getTheme(),
      load_ms,
      nav_type,
      net_type: getNetType(),
      is_touch: isTouch,
      doc_h: getDocHeight(),
      lang: navigator.language || '',
      ui_lang: isZh() ? 'zh' : 'en',
      ref: qs.get('ref') || '',
    };
    for (const k of ['source', 'medium', 'campaign', 'content']) {
      const val = qs.get('utm_' + k);
      if (val) evt['utm_' + k] = val;
    }
    try { evt.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    send(evt, 'collect');
  }

  function start() {
    if (active || isOptedOut()) return;
    active = true;
    startPv();

    if (!bound) {
      bound = true;
      const pause = useBeacon => {
        if (visAt) { dwell += P.max(0, N() - visAt); visAt = 0; }
        flush(true, useBeacon);
      };
      w.addEventListener('scroll', () => { if (active) calcScroll(); }, {passive: true});
      d.addEventListener('visibilitychange', () => {
        if (!active) return;
        if (d.visibilityState === 'hidden') pause(true);
        else if (!visAt) visAt = N();
      });
      w.addEventListener('pagehide', () => { if (active) pause(true); });
      d.addEventListener('click', e => {
        if (!active || isOptedOut()) return;
        const target = e.target;
        if (!target || !target.closest) return;

        // Explicit data-zy-track attribute on links or buttons
        const tagged = target.closest('[data-zy-track]');
        if (tagged) {
          const lbl = tagged.getAttribute('data-zy-track');
          const href = tagged.tagName === 'A' ? tagged.getAttribute('href') : '';
          let fullUrl = '';
          if (href) {
            try { fullUrl = new URL(href, l.href).href; } catch (err) {}
          }
          track(lbl, fullUrl, {cooldownMs: 400});
          return;
        }

        // Fallback: PDF / file downloads and outbound links
        const a = target.closest('a[href]');
        if (!a) return;
        const raw = a.getAttribute('href');
        if (!raw || raw[0] === '#') return;
        let u;
        try { u = new URL(raw, l.href); } catch (err) { return; }
        if (/\.pdf($|\?)/i.test(u.pathname)) {
          track(classifyPdf(u.pathname), u.href, {cooldownMs: 800});
          return;
        }
        if (/^(https?|mailto):$/.test(u.protocol) &&
            (u.protocol === 'mailto:' || u.hostname.toLowerCase() !== l.hostname.toLowerCase() || FILE_RE.test(u.pathname))) {
          const lbl = (a.getAttribute('data-zy-label') || a.getAttribute('aria-label') || a.textContent || u.hostname || '').trim().replace(/\s+/g, ' ').slice(0, 120);
          track(lbl, u.href, {cooldownMs: 500});
        }
      }, {capture: true, passive: true});
    }
    if (!timer) timer = setInterval(() => { if (d.visibilityState === 'visible') flush(false); }, 15000);
  }

  function stop() {
    active = false;
    visAt = 0;
    sid = '';
    if (timer) { clearInterval(timer); timer = 0; }
  }

  function hideModal(restoreFocus) {
    if (R) {
      R.remove();
      R = null;
    }
    if (restoreFocus && lastOpener && typeof lastOpener.focus === 'function') {
      try { lastOpener.focus(); } catch (e) {}
      lastOpener = null;
    }
  }

  function modalCopy(optedOut, zh) {
    if (zh) {
      return {
        aria: '匿名统计设置',
        title: '匿名统计说明',
        state: optedOut ? '当前：已停用' : '当前：已开启（无 Cookie）',
        body: '无 Cookie 匿名统计（<code>stats.zhouyixiaoxiao.com</code>）：自动记录页面浏览、国家/城市、停留时长、滚动深度、深浅色主题及学习工具点击——不写入追踪 Cookie，不记录原始 IP，无任何第三方追踪器，绝不识别单个学生身份。',
        close: '关闭',
        toggle: optedOut ? '恢复统计' : '停用统计',
      };
    }
    return {
      aria: 'Analytics settings',
      title: 'Anonymous analytics',
      state: optedOut ? 'Currently: opted out' : 'Active (cookieless)',
      body: 'Cookieless anonymous analytics (<code>stats.zhouyixiaoxiao.com</code>): records page views, country/city, dwell time, scroll depth, theme, and study-tool clicks automatically — no tracking cookies, no raw IP addresses, zero third-party trackers, never identifies individual students.',
      close: 'Close',
      toggle: optedOut ? 'Resume' : 'Opt out',
    };
  }

  function openModal(opener) {
    if (!d.body) return;
    const prevOpener = opener || lastOpener || null;
    hideModal(false);
    lastOpener = prevOpener;
    const optedOut = isOptedOut();
    const copy = modalCopy(optedOut, isZh());

    const el = d.createElement('aside');
    el.id = 'zy-consent';
    el.className = 'zy-banner';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', copy.aria);
    el.innerHTML =
      '<div class="zy-banner-head">' +
        '<span class="zy-banner-title">' + copy.title + '</span>' +
        '<span class="zy-banner-state">' + copy.state + '</span>' +
      '</div>' +
      '<p>' + copy.body + '</p>' +
      '<div class="zy-banner-actions">' +
        '<button type="button" class="zy-decline" data-zy-close>' + copy.close + '</button>' +
        '<button type="button" class="' + (optedOut ? 'zy-accept' : 'zy-optout') + '" data-zy-toggle>' + copy.toggle + '</button>' +
      '</div>';

    const btnClose = el.querySelector('[data-zy-close]');
    const btnToggle = el.querySelector('[data-zy-toggle]');
    btnClose.addEventListener('click', () => hideModal(true));
    btnToggle.addEventListener('click', () => {
      if (isOptedOut()) {
        lsDel(OPTOUT_KEY);
        hideModal(true);
        start();
      } else {
        lsSet(OPTOUT_KEY, '1');
        // Clean up any legacy pre-cookieless keys if present
        lsDel('zy_vid');
        lsDel('zy_consent');
        stop();
        hideModal(true);
      }
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        hideModal(true);
      }
    });

    d.body.appendChild(el);
    R = el;
    btnToggle.focus();
  }

  // Re-render modal copy live if user toggles EN/ZH while dialog is open
  w.addEventListener('g07:langchange', () => {
    if (R) openModal(lastOpener);
  });

  w.__zyTrack = track;
  w.__zyConsentOpen = function (opener) { openModal(opener || d.activeElement); };
  w.__zyStats = {
    openConsent: () => openModal(d.activeElement),
    track,
    mode: 'cookieless',
    status: () => (isOptedOut() ? 'optout' : 'cookieless'),
    site: SITE,
  };

  function boot() {
    d.querySelectorAll('[data-analytics-prefs],[data-zy-consent],[data-zy-cookie-settings]').forEach(btn => {
      btn.hidden = false;
      btn.addEventListener('click', e => { e.preventDefault(); openModal(btn); });
    });
    // Zero-popup: start cookieless anonymous analytics immediately unless explicitly opted out.
    if (!isOptedOut()) start();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, {once: true});
  else boot();
})();
