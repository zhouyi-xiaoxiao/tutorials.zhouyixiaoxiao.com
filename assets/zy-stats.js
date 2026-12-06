// Self-hosted optional first-party analytics helper for tutorials.zhouyixiaoxiao.com.
// Matches the exact stats.zhouyixiaoxiao.com/zy-stats.js v2 API contract (vid, sid, device, dwell_ms, scroll_pct, click, forget)
// while serving locally from the same origin so ZERO network requests leave for stats.zhouyixiaoxiao.com before Accept.
(function () {
  'use strict';
  const d = document, w = window, l = location, N = Date.now, P = Math, de = d.documentElement;
  if (w.__zyStatsLoaded) return;
  w.__zyStatsLoaded = 1;

  const CS = d.currentScript || d.querySelector('script[src*="zy-stats.js"]');
  const ds = (CS && CS.dataset) || {};
  const HOST_RE = /^([a-z0-9-]+\.)?zhouyixiaoxiao\.com$/;
  const VID_RE = /^[0-9a-f]{16,32}$/;
  const FILE_RE = /\.(pdf|zip|tgz|tar\.gz|bib|ipynb|pptx?|docx?|xlsx?|csv|epub)($|\?)/i;
  const ENDPOINT = 'https://stats.zhouyixiaoxiao.com/api/';
  const rawSite = (ds.site || '').trim().toLowerCase().split(':')[0];
  const SITE = HOST_RE.test(rawSite) ? rawSite : (l.hostname || 'tutorials.zhouyixiaoxiao.com').toLowerCase();
  const KEY = 'zy_consent', VKEY = 'zy_vid', MAX_DWELL = 14400000;

  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const getC = () => lsGet(KEY);
  const setC = v => lsSet(KEY, v);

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

  function getVid() {
    const ex = (lsGet(VKEY) || '').toLowerCase();
    if (VID_RE.test(ex)) return ex;
    const nv = hexId(12);
    lsSet(VKEY, nv);
    return nv;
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

  let bound = false, active = false, sid = '', vid = '', curPath = '';
  let visAt = 0, dwell = 0, maxSc = 0, lastD = 0, lastS = 0, timer = 0;
  let bannerEl = null, lastOpener = null;

  function send(payload, path = 'collect', useBeacon = false) {
    const body = JSON.stringify(payload);
    const url = ENDPOINT + path;
    if (useBeacon && navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(url, new Blob([body], {type: 'text/plain;charset=UTF-8'}))) return;
      } catch (e) {}
    }
    try {
      fetch(url, {method: 'POST', credentials: 'include', keepalive: true, body}).catch(() => {});
    } catch (e) {
      try { if (navigator.sendBeacon) navigator.sendBeacon(url, body); } catch (err) {}
    }
  }

  function baseEvt(type) {
    const o = {type, consent: true, site: SITE, path: curPath || l.pathname, sid};
    if (vid) o.vid = vid;
    return o;
  }

  function calcScroll() {
    const h = P.max(de.scrollHeight || 0, d.body ? d.body.scrollHeight : 0);
    if (h <= 0) return maxSc;
    const pct = P.min(100, P.max(0, P.round(((w.scrollY || de.scrollTop || 0) + (w.innerHeight || de.clientHeight || 0)) / h * 100)));
    if (pct > maxSc) maxSc = pct;
    return maxSc;
  }

  function flush(force, useBeacon = false) {
    if (!active || getC() !== 'yes' || !sid) return;
    const ms = P.min(MAX_DWELL, dwell + (visAt ? P.max(0, N() - visAt) : 0));
    const sp = calcScroll();
    if (force ? (ms > lastD || sp > lastS || ms > 0) : (ms - lastD >= 4000 || sp > lastS)) {
      lastD = ms;
      lastS = sp;
      send({...baseEvt('engage'), dwell_ms: ms, scroll_pct: sp}, 'collect', useBeacon);
    }
    if (ms >= MAX_DWELL && timer) { clearInterval(timer); timer = 0; }
  }

  function startPv() {
    sid = hexId(12);
    curPath = l.pathname;
    dwell = maxSc = lastD = lastS = 0;
    visAt = d.visibilityState === 'visible' ? N() : 0;
    calcScroll();
    const vw = w.innerWidth || de.clientWidth || 0;
    const vh = w.innerHeight || de.clientHeight || 0;
    const qs = new URLSearchParams(l.search);
    const evt = {
      ...baseEvt('pageview'),
      title: (d.title || '').slice(0, 200),
      referrer: (d.referrer || '').slice(0, 400),
      lang: navigator.language || '',
      vw, vh, vp_w: vw, vp_h: vh,
      device: devCat(vw),
      ref: qs.get('ref') || ''
    };
    for (const k of ['source', 'medium', 'campaign', 'content']) {
      const val = qs.get('utm_' + k);
      if (val) evt['utm_' + k] = val;
    }
    try { evt.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    send(evt, 'collect');
  }

  function start() {
    if (active || getC() !== 'yes') return;
    active = true;
    vid = getVid();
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
        if (!active || getC() !== 'yes') return;
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        const raw = a.getAttribute('href');
        if (!raw || raw[0] === '#') return;
        let u;
        try { u = new URL(raw, l.href); } catch (err) { return; }
        if (/^(https?|mailto):$/.test(u.protocol) &&
            (u.protocol === 'mailto:' || u.hostname.toLowerCase() !== l.hostname.toLowerCase() || FILE_RE.test(u.pathname))) {
          const lbl = (a.getAttribute('data-zy-label') || a.getAttribute('aria-label') || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120);
          send({...baseEvt('click'), target_url: u.href.slice(0, 500), target_label: lbl}, 'collect');
        }
      }, {capture: true, passive: true});
    }
    if (!timer) timer = setInterval(() => { if (d.visibilityState === 'visible') flush(false); }, 15000);
  }

  function stop(revokeRemote) {
    const oldVid = lsGet(VKEY) || vid || '';
    lsDel(VKEY);
    active = false;
    visAt = 0;
    sid = '';
    vid = '';
    if (timer) { clearInterval(timer); timer = 0; }
    if (revokeRemote) {
      const body = {consent: false};
      if (VID_RE.test(oldVid)) body.vid = oldVid;
      send(body, 'forget');
    }
  }

  function hideBanner(restoreFocus) {
    if (bannerEl) {
      bannerEl.remove();
      bannerEl = null;
    }
    if (restoreFocus && lastOpener && typeof lastOpener.focus === 'function') {
      try { lastOpener.focus(); } catch (e) {}
      lastOpener = null;
    }
  }

  function showBanner(reopened, opener) {
    if (!d.body) return;
    hideBanner(false);
    lastOpener = opener || null;
    const cur = getC();
    const stateTxt = cur === 'yes' ? 'Currently: accepted' : cur === 'no' ? 'Currently: declined' : 'Off until accepted';

    const el = d.createElement('aside');
    el.id = 'zy-consent';
    el.className = 'zy-banner';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', 'Analytics preferences');
    el.innerHTML =
      '<div class="zy-banner-head">' +
        '<span class="zy-banner-title">Optional analytics</span>' +
        '<span class="zy-banner-state">' + stateTxt + '</span>' +
      '</div>' +
      '<p>Optional first-party analytics (<code>stats.zhouyixiaoxiao.com</code>): if accepted, uses an anonymous cookie ID to record country, page views, and dwell time only — zero raw IP addresses, zero third-party ad trackers, never identifies individual students.</p>' +
      '<div class="zy-banner-actions">' +
        '<button type="button" class="zy-decline" data-zy="no">Decline</button>' +
        '<button type="button" class="zy-accept" data-zy="yes">Accept</button>' +
      '</div>';

    const btnNo = el.querySelector('[data-zy="no"]');
    const btnYes = el.querySelector('[data-zy="yes"]');
    btnNo.addEventListener('click', () => {
      const wasYes = getC() === 'yes';
      setC('no');
      stop(wasYes);
      hideBanner(reopened);
    });
    btnYes.addEventListener('click', () => {
      setC('yes');
      hideBanner(reopened);
      start();
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape' && reopened) {
        e.preventDefault();
        hideBanner(true);
      }
    });

    d.body.appendChild(el);
    bannerEl = el;
    if (reopened) btnYes.focus();
  }

  w.__zyConsentOpen = function (opener) { showBanner(true, opener || d.activeElement); };
  w.__zyStats = {openConsent: () => showBanner(true, d.activeElement), status: () => getC() || 'unset', site: SITE};

  function boot() {
    d.querySelectorAll('[data-analytics-prefs],[data-zy-consent],[data-zy-cookie-settings]').forEach(btn => {
      btn.hidden = false;
      btn.addEventListener('click', e => { e.preventDefault(); showBanner(true, btn); });
    });
    const cur = getC();
    if (cur === 'yes') start();
    else if (cur !== 'no') showBanner(false, null);
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, {once: true});
  else boot();
})();
