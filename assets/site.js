// Bristol Year 1 Maths Revision Notes — search, progress, confidence, theme, timer, flashcards, shortcuts.
// Study progress stays strictly inside this browser's localStorage.
(function () {
  const root = document.body.dataset.root || './';
  const isZh = () => Boolean(window.G07I18N && window.G07I18N.isZh());
  const T = (en, zh) => (isZh() ? zh : en);
  const track = (lbl, url, opts) => { if (window.__zyTrack) window.__zyTrack(lbl, url || '', opts); };
  const onLang = [];
  window.addEventListener('g07:langchange', () => onLang.forEach(fn => { try { fn(); } catch (e) {} }));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('g07:' + k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('g07:' + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem('g07:' + k); } catch (e) {} }
  };
  const escH = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const normSearch = s => String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2010-\u2015\u2212\u2043]/g, '-')
    .toLowerCase();

  // ---------- 1. Sticky header height -> --top-h ----------
  const topbar = document.getElementById('topbar');
  function syncTopH() {
    if (!topbar) return;
    const h = Math.ceil(topbar.getBoundingClientRect().height);
    if (h > 20) document.documentElement.style.setProperty('--top-h', h + 'px');
  }
  syncTopH();
  window.addEventListener('resize', syncTopH, {passive: true});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTopH);
  if (typeof ResizeObserver !== 'undefined' && topbar) {
    new ResizeObserver(syncTopH).observe(topbar);
  }

  // ---------- 2. Warm dark mode toggle ----------
  const themeBtn = document.getElementById('theme-toggle');
  const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function effectiveTheme() {
    const dt = document.documentElement.dataset.theme;
    if (dt === 'dark' || dt === 'light') return dt;
    return darkMQ && darkMQ.matches ? 'dark' : 'light';
  }
  function syncThemeBtn() {
    if (!themeBtn) return;
    const isDark = effectiveTheme() === 'dark';
    const lbl = isDark ? T('Switch to light mode', '切换浅色模式') : T('Switch to dark mode', '切换深色模式');
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.setAttribute('aria-label', lbl);
    themeBtn.title = lbl;
  }
  onLang.push(syncThemeBtn);
  if (themeBtn) {
    syncThemeBtn();
    themeBtn.addEventListener('click', () => {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('g07:theme', next); } catch (e) {}
      syncThemeBtn();
      track('btn:theme', '', {cooldownMs: 300});
      window.dispatchEvent(new CustomEvent('g07:themechange', {detail: {theme: next}}));
    });
    if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', () => {
      syncThemeBtn();
      window.dispatchEvent(new CustomEvent('g07:themechange', {detail: {theme: effectiveTheme()}}));
    });
  }

  // ---------- 2b. Scroll reading progress bar ----------
  const readBarFill = document.querySelector('#read-bar > span');
  if (readBarFill) {
    let rbRaf = 0;
    const updateReadBar = () => {
      rbRaf = 0;
      const doc = document.documentElement;
      const max = Math.max(0, doc.scrollHeight - window.innerHeight);
      const frac = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      readBarFill.style.transform = `scaleX(${frac.toFixed(4)})`;
    };
    const onScrollRB = () => { if (!rbRaf) rbRaf = requestAnimationFrame(updateReadBar); };
    updateReadBar();
    window.addEventListener('scroll', onScrollRB, {passive: true});
    window.addEventListener('resize', onScrollRB, {passive: true});
  }

  // ---------- 2c. Collapsible mobile search toggle ----------
  const searchToggle = document.getElementById('search-toggle');
  function setMobileSearch(open, focusInput) {
    if (!topbar || !searchToggle) return;
    topbar.classList.toggle('search-open', open);
    searchToggle.setAttribute('aria-expanded', String(open));
    searchToggle.setAttribute('aria-label', open ? T('Close search', '关闭搜索') : T('Open search', '打开搜索'));
    syncTopH();
    const inp = document.getElementById('q');
    if (open) track('study:search', '', {onceKey: 'study:search'});
    if (open && focusInput && inp) inp.focus();
  }
  onLang.push(() => {
    if (searchToggle && topbar) {
      const open = topbar.classList.contains('search-open');
      searchToggle.setAttribute('aria-label', open ? T('Close search', '关闭搜索') : T('Open search', '打开搜索'));
    }
  });
  if (searchToggle && topbar) {
    searchToggle.addEventListener('click', () => {
      const isOpen = topbar.classList.contains('search-open');
      setMobileSearch(!isOpen, !isOpen);
    });
  }

  // ---------- 2d. Topic confidence tracker (◯ Not started · ◐ Reviewing · ● Confident) ----------
  const CONF_STATES = [
    {val: '', glyph: '◯', label: 'Not started', zh: '未开始'},
    {val: 'rev', glyph: '◐', label: 'Reviewing', zh: '复习中'},
    {val: 'ok', glyph: '●', label: 'Confident', zh: '已掌握'},
  ];
  const confMeta = v => CONF_STATES.find(s => s.val === v) || CONF_STATES[0];
  const confLabel = m => (isZh() ? m.zh : m.label);
  const getConf = k => {
    const v = store.get('conf:' + k);
    return v === 'rev' || v === 'ok' ? v : '';
  };
  const setConf = (k, v) => {
    if (v === 'rev' || v === 'ok') store.set('conf:' + k, v);
    else store.del('conf:' + k);
  };
  function syncConfDisplays() {
    document.querySelectorAll('[data-side-conf]').forEach(el => {
      const st = getConf(el.dataset.sideConf);
      const m = confMeta(st);
      el.textContent = m.glyph;
      el.dataset.state = st || 'none';
      el.title = T(`Confidence: ${m.label}`, `掌握程度：${m.zh}`);
    });
    document.querySelectorAll('[data-card-conf]').forEach(el => {
      const st = getConf(el.dataset.cardConf);
      if (!st) { el.textContent = ''; delete el.dataset.state; return; }
      const m = confMeta(st);
      el.textContent = `${m.glyph} ${confLabel(m)}`;
      el.dataset.state = st;
    });
    const tkEl = document.getElementById('g07-topic-keys');
    if (tkEl) {
      let tk = null;
      try { tk = JSON.parse(tkEl.textContent || 'null'); } catch (e) {}
      if (tk) {
        document.querySelectorAll('[data-course-mastery]').forEach(el => {
          const keys = tk[el.dataset.courseMastery] || [];
          if (!keys.length) return;
          let ok = 0, rev = 0;
          keys.forEach(k => { const s = getConf(k); if (s === 'ok') ok++; else if (s === 'rev') rev++; });
          const none = keys.length - ok - rev;
          const isUnit = Boolean(el.closest('.unit'));
          if (isUnit && ok === 0 && rev === 0) { el.innerHTML = ''; return; }
          const pOk = Math.round((ok / keys.length) * 100);
          const pRev = Math.round((rev / keys.length) * 100);
          el.innerHTML =
            `<span class="mastery-counts">` +
              `<span class="mc-ok">● ${ok} ${T('confident', '已掌握')}</span>` +
              `<span class="mc-rev">◐ ${rev} ${T('reviewing', '复习中')}</span>` +
              `<span class="mc-none">◯ ${none} ${T('not started', '未开始')}</span>` +
            `</span>` +
            `<span class="mastery-bar" aria-hidden="true"><span class="mb-ok" style="width:${pOk}%"></span><span class="mb-rev" style="width:${pRev}%"></span></span>`;
        });
      }
    }
  }
  const confHost = document.querySelector('[data-conf-host]');
  if (confHost) {
    const key = confHost.dataset.confHost;
    const renderConfCtrl = () => {
      const cur = getConf(key);
      confHost.innerHTML =
        `<span class="conf-lbl" id="conf-lbl">${T('Confidence', '掌握程度')}</span>` +
        `<div class="conf-ctrl" role="radiogroup" aria-labelledby="conf-lbl">` +
          CONF_STATES.map(s => `<button type="button" role="radio" data-conf="${s.val}" aria-checked="${cur === s.val}"><span class="cg" aria-hidden="true">${s.glyph}</span>${confLabel(s)}</button>`).join('') +
        `</div>`;
      confHost.querySelectorAll('[data-conf]').forEach(btn => {
        btn.addEventListener('click', () => {
          setConf(key, btn.dataset.conf);
          renderConfCtrl();
          syncConfDisplays();
          track('study:confidence', '', {cooldownMs: 600});
        });
      });
    };
    renderConfCtrl();
    onLang.push(renderConfCtrl);
  }
  syncConfDisplays();
  onLang.push(syncConfDisplays);

  // ---------- 2e. Keyboard shortcuts modal (?) & Prev/Next ([ / ]) ----------
  let kbdOverlay = null, kbdOpener = null;
  function closeKbd() {
    if (!kbdOverlay || kbdOverlay.hidden) return;
    kbdOverlay.hidden = true;
    document.body.classList.remove('modal-open');
    if (kbdOpener && typeof kbdOpener.focus === 'function') kbdOpener.focus();
    kbdOpener = null;
  }
  function renderKbdContent() {
    if (!kbdOverlay) return;
    kbdOverlay.innerHTML = `
      <div class="kbd-dialog" role="dialog" aria-modal="true" aria-labelledby="kbd-heading">
        <div class="fc-top">
          <span class="fc-title" id="kbd-heading">${T('Keyboard shortcuts', '键盘快捷键')}</span>
          <button type="button" class="fc-close" data-kbd-close aria-label="${T('Close shortcuts', '关闭快捷键窗口')}">✕</button>
        </div>
        <dl class="kbd-list">
          <div><dt>${T('Focus search notes &amp; labs', '聚焦搜索笔记与实验台')}</dt><dd><kbd>/</kbd></dd></div>
          <div><dt>${T('Close search, drawer, or modal', '关闭搜索、侧栏或弹窗')}</dt><dd><kbd>Esc</kbd></dd></div>
          <div><dt>${T('Previous / next chapter', '上一章 / 下一章')}</dt><dd><kbd>[</kbd><kbd>]</kbd></dd></div>
          <div><dt>${T('Open this shortcut guide', '打开快捷键指南')}</dt><dd><kbd>?</kbd></dd></div>
          <div><dt>${T('Flashcards: flip card', '闪卡：翻转查看答案')}</dt><dd><kbd>Space</kbd></dd></div>
          <div><dt>${T('Flashcards: Got it / Again / Skip', '闪卡：已掌握 / 再练一次 / 跳过')}</dt><dd><kbd>G</kbd><kbd>A</kbd><kbd>→</kbd></dd></div>
        </dl>
      </div>`;
    kbdOverlay.querySelector('[data-kbd-close]').addEventListener('click', closeKbd);
  }
  function openKbd(opener) {
    if (!kbdOverlay) {
      kbdOverlay = document.createElement('div');
      kbdOverlay.className = 'kbd-overlay';
      kbdOverlay.hidden = true;
      document.body.appendChild(kbdOverlay);
      kbdOverlay.addEventListener('click', e => { if (e.target === kbdOverlay) closeKbd(); });
    }
    renderKbdContent();
    kbdOpener = opener || document.activeElement;
    kbdOverlay.hidden = false;
    document.body.classList.add('modal-open');
    kbdOverlay.querySelector('[data-kbd-close]').focus();
  }
  onLang.push(() => { if (kbdOverlay && !kbdOverlay.hidden) renderKbdContent(); });
  document.querySelectorAll('[data-open-shortcuts]').forEach(btn => btn.addEventListener('click', () => openKbd(btn)));
  document.addEventListener('keydown', e => {
    if (kbdOverlay && !kbdOverlay.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeKbd(); }
      return;
    }
    const tag = document.activeElement?.tagName || '';
    if (/input|textarea|select/i.test(tag) || document.activeElement?.isContentEditable || document.body.classList.contains('modal-open')) return;
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openKbd(document.activeElement);
    } else if (e.key === '[' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const prev = document.querySelector('[data-nav-prev]');
      if (prev) prev.click();
    } else if (e.key === ']' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const next = document.querySelector('[data-nav-next]');
      if (next) next.click();
    }
  });

  // ---------- 3. Accessible mobile navigation drawer ----------
  const menu = document.getElementById('menu');
  const side = document.getElementById('side');
  const backdrop = document.getElementById('side-backdrop');
  function setDrawer(open, restoreFocus) {
    if (!menu || !side) return;
    syncTopH();
    side.classList.toggle('open', open);
    if (backdrop) backdrop.hidden = !open;
    document.body.classList.toggle('drawer-open', open);
    menu.setAttribute('aria-expanded', String(open));
    if (!open && restoreFocus) menu.focus();
  }
  if (menu && side) {
    menu.addEventListener('click', () => setDrawer(!side.classList.contains('open'), false));
    if (backdrop) backdrop.addEventListener('click', () => setDrawer(false, true));
    side.addEventListener('click', e => { if (e.target.closest('a') && side.classList.contains('open')) setDrawer(false, false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && side.classList.contains('open')) {
        e.preventDefault();
        setDrawer(false, true);
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && side.classList.contains('open')) setDrawer(false, false);
    }, {passive: true});
  }

  // ---------- 4. Scoped, rAF-batched fitMath + scroll affordance ----------
  const scrollBound = new WeakSet();
  function updateScrollEnd(el, host) {
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 6;
    if (atEnd) host.dataset.scrollEnd = '1';
    else delete host.dataset.scrollEnd;
  }
  function fitMath(scope) {
    const base = scope && scope.querySelectorAll ? scope : document;
    const vw = document.documentElement.clientWidth;
    // Inline formulas wider than their enclosing block scroll in-place
    base.querySelectorAll('.content .katex, .reveal-body .katex').forEach(k => {
      if (k.closest('.katex-display') || k.closest('details:not([open])') || k.closest('.is-hidden')) return;
      k.classList.remove('wide');
      const box = k.closest('p,li,td,th,dd,div,blockquote') || k.parentElement;
      if (!box) return;
      const bw = box.clientWidth;
      if (!bw) return;
      const r = k.getBoundingClientRect();
      if (r.width > bw + 1 || r.right > vw + 1) { k.classList.add('wide'); k.setAttribute('tabindex', '0'); k.setAttribute('role', 'region'); k.setAttribute('aria-label', 'Wide mathematical expression'); }
    });
    base.querySelectorAll('.katex-display').forEach(el => { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Mathematical display'); });
    base.querySelectorAll('.content table, .euclid-table-wrap').forEach(el => { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Scrollable table'); });
    // Tag overflowing display equations with subtle scroll hint
    base.querySelectorAll('.katex-display').forEach(el => {
      if (el.closest('details:not([open])') || el.closest('.is-hidden')) return;
      const host = el.parentElement && el.parentElement.classList.contains('mathblock') ? el.parentElement : el;
      const overflows = el.scrollWidth > el.clientWidth + 2;
      if (overflows) {
        host.dataset.scroll = '1';
        updateScrollEnd(el, host);
        if (!scrollBound.has(el)) {
          scrollBound.add(el);
          el.addEventListener('scroll', () => updateScrollEnd(el, host), {passive: true});
        }
      } else {
        delete host.dataset.scroll;
        delete host.dataset.scrollEnd;
      }
    });
  }
  let fitRaf = 0;
  let pendingRoots = new Set();
  let bulkToggling = false;
  function scheduleFit(target) {
    pendingRoots.add(target || document);
    if (fitRaf) return;
    fitRaf = requestAnimationFrame(() => {
      fitRaf = 0;
      const roots = pendingRoots;
      pendingRoots = new Set();
      if (roots.has(document) || roots.size > 4) fitMath(document);
      else roots.forEach(r => fitMath(r));
    });
  }
  scheduleFit(document);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleFit(document));
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => scheduleFit(document), 150); }, {passive: true});
  document.addEventListener('toggle', e => {
    if (!bulkToggling && e.target && e.target.open) scheduleFit(e.target);
  }, true);

  // ---------- 5. Print helpers ----------
  const openAllDetails = () => {
    bulkToggling = true;
    document.querySelectorAll('details').forEach(d => { if (!d.open) { d.dataset.wasClosed = '1'; d.open = true; } });
    bulkToggling = false;
  };
  const restoreDetails = () => {
    bulkToggling = true;
    document.querySelectorAll('details[data-was-closed]').forEach(d => { d.open = false; delete d.dataset.wasClosed; });
    bulkToggling = false;
    scheduleFit(document);
  };
  window.addEventListener('beforeprint', openAllDetails);
  window.addEventListener('afterprint', restoreDetails);
  document.querySelectorAll('[data-print]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.print(); }));

  // ---------- 6. Show/hide all hints, answers, solutions (single rAF batch) ----------
  const TOGGLE_LABELS = {
    hint: ['Show all hints', 'Hide all hints', '显示全部提示', '隐藏全部提示'],
    answer: ['Show all answers', 'Hide all answers', '显示全部答案', '隐藏全部答案'],
    recall: ['Show all recall answers', 'Hide all recall answers', '显示全部回忆答案', '隐藏全部回忆答案'],
    solution: ['Show all solutions', 'Hide all solutions', '显示全部解答', '隐藏全部解答'],
  };
  function syncToggleBtnText(b) {
    const kind = b.dataset.toggleKind || b.dataset.toggleAll;
    const row = TOGGLE_LABELS[kind];
    const open = b.classList.contains('on');
    if (row) b.textContent = isZh() ? (open ? row[3] : row[2]) : (open ? row[1] : row[0]);
  }
  document.querySelectorAll('[data-toggle-all]').forEach(b => {
    const kind = b.dataset.toggleAll;
    const isRecall = /recall|回忆/i.test(b.textContent || '');
    b.dataset.toggleKind = (kind === 'answer' && isRecall) ? 'recall' : kind;
    b.setAttribute('aria-pressed', 'false');
    syncToggleBtnText(b);
    b.addEventListener('click', () => {
      if (document.body.classList.contains('exam-mode')) {
        const notice = document.querySelector('[data-exam-banner]');
        if (notice) { notice.hidden = false; notice.textContent = T('Turn off Exam mode to reveal hints, answers or solutions.', '请先关闭考试模式再查看提示、答案或解答。'); }
        return;
      }
      const ds = document.querySelectorAll('details.reveal.' + kind);
      const open = !b.classList.contains('on');
      bulkToggling = true;
      ds.forEach(d => { d.open = open; });
      bulkToggling = false;
      b.classList.toggle('on', open);
      b.setAttribute('aria-pressed', String(open));
      syncToggleBtnText(b);
      if (open) scheduleFit(document);
    });
  });
  onLang.push(() => document.querySelectorAll('[data-toggle-all]').forEach(syncToggleBtnText));

  // ---------- 7. Exercise 3-state progress (validated) + filter chips ----------
  const pageEl = document.querySelector('[data-page]');
  const TIER_LABELS = {warmup: 'Warm-up', standard: 'Standard', exam: 'Exam level', challenge: 'Challenge', selftest: 'Self-test'};
  const TIER_LABELS_ZH = {warmup: '热身', standard: '标准', exam: '考试难度', challenge: '挑战', selftest: '自测'};
  const tierLbl = k => (isZh() ? (TIER_LABELS_ZH[k] || TIER_LABELS[k]) : TIER_LABELS[k]);
  let resetFilterFn = null;

  if (pageEl) {
    const pageKey = pageEl.dataset.page;
    const pageKind = pageEl.dataset.kind || 'topic';
    const courseKey = pageEl.dataset.course || '';
    const exs = [...pageEl.querySelectorAll('.exercise')];

    if (exs.length) {
      const validIds = new Set(exs.map(e => e.id).filter(Boolean));
      const cleanSet = raw => new Set((Array.isArray(raw) ? raw : []).filter(id => validIds.has(id)));
      const doneKey = 'done:' + pageKey;
      const flagKey = 'flag:' + pageKey;
      const done = cleanSet(store.get(doneKey));
      const flagged = cleanSet(store.get(flagKey));
      // Read-only validation (no pruning write-back to localStorage)

      const prog = pageEl.querySelector('[data-progress]');
      const flagProg = pageEl.querySelector('[data-flag-progress]');
      const filterBar = pageEl.querySelector('[data-ex-filters]');
      const tierHeads = [...pageEl.querySelectorAll('[data-tier-head]')];
      let activeStatus = 'all'; // 'all' | 'todo' | 'flagged'
      let activeTier = 'all';   // 'all' | tier

      let emptyMsg = null;
      const syncEmptyMsg = () => {
        if (!emptyMsg) return;
        emptyMsg.innerHTML = isZh()
          ? '没有符合该筛选条件的习题。<button type="button">显示全部</button>'
          : 'No exercises match this filter. <button type="button">Show all</button>';
        emptyMsg.querySelector('button').addEventListener('click', () => { if (resetFilterFn) resetFilterFn(); });
      };
      const ensureEmptyMsg = () => {
        if (emptyMsg) return emptyMsg;
        emptyMsg = document.createElement('p');
        emptyMsg.className = 'filter-empty';
        emptyMsg.hidden = true;
        syncEmptyMsg();
        const content = pageEl.querySelector('.content');
        const firstEx = exs[0];
        if (firstEx && firstEx.parentElement) firstEx.parentElement.insertBefore(emptyMsg, firstEx);
        else if (content) content.appendChild(emptyMsg);
        return emptyMsg;
      };

      const applyFilters = () => {
        let visible = 0;
        const visByTier = {};
        exs.forEach(ex => {
          const isD = done.has(ex.id), isF = flagged.has(ex.id);
          const tier = ex.dataset.tier || '';
          const okStatus = activeStatus === 'all' || (activeStatus === 'todo' && !isD) || (activeStatus === 'flagged' && isF);
          const okTier = activeTier === 'all' || tier === activeTier;
          const show = okStatus && okTier;
          ex.classList.toggle('is-hidden', !show);
          if (show) { visible++; visByTier[tier] = (visByTier[tier] || 0) + 1; }
        });
        tierHeads.forEach(h => {
          const t = h.dataset.tierHead;
          h.classList.toggle('is-hidden', !visByTier[t]);
        });
        if (activeStatus !== 'all' || activeTier !== 'all') {
          ensureEmptyMsg().hidden = visible > 0;
        } else if (emptyMsg) {
          emptyMsg.hidden = true;
        }
        updateFilterChips();
      };

      resetFilterFn = () => { activeStatus = 'all'; activeTier = 'all'; applyFilters(); };

      const presentTiers = ['warmup', 'standard', 'exam', 'challenge', 'selftest'].filter(t => exs.some(e => e.dataset.tier === t));
      const updateFilterChips = () => {
        if (!filterBar) return;
        const nTodo = exs.length - done.size;
        const statusBtns = [
          ['all', T('All', '全部'), exs.length],
          ['todo', T('To do', '待完成'), nTodo],
          ['flagged', T('Flagged', '已标记'), flagged.size]
        ];
        const parts = statusBtns.map(([k, lbl, cnt]) =>
          `<button type="button" data-fs="${k}" class="${activeStatus === k ? 'on' : ''}" aria-pressed="${activeStatus === k}">${lbl} <span class="fc">${cnt}</span></button>`
        );
        if (presentTiers.length > 1) {
          parts.push('<span class="f-sep" aria-hidden="true"></span>');
          presentTiers.forEach(t => {
            const cnt = exs.filter(e => e.dataset.tier === t).length;
            const on = activeTier === t;
            parts.push(`<button type="button" data-ft="${t}" class="${on ? 'on' : ''}" aria-pressed="${on}">${tierLbl(t)} <span class="fc">${cnt}</span></button>`);
          });
        }
        filterBar.innerHTML = parts.join('');
        filterBar.hidden = false;
      };
      if (filterBar) {
        filterBar.addEventListener('click', e => {
          const btn = e.target.closest('button');
          if (!btn) return;
          if (btn.dataset.fs) {
            activeStatus = btn.dataset.fs;
            if (activeStatus === 'all') activeTier = 'all';
          } else if (btn.dataset.ft) {
            activeTier = activeTier === btn.dataset.ft ? 'all' : btn.dataset.ft;
          }
          applyFilters();
          scheduleFit(document);
        });
      }

      const updProg = () => {
        if (prog) prog.textContent = done.size ? T(`${done.size}/${exs.length} done`, `已完成 ${done.size}/${exs.length}`) : '';
        if (flagProg) flagProg.textContent = flagged.size ? T(`⚑ ${flagged.size} flagged`, `⚑ ${flagged.size} 已标记`) : '';
        store.set(doneKey, [...done]);
        store.set(flagKey, [...flagged]);
        updateFilterChips();
      };

      const flagSyncers = [];
      const doneSpans = [];
      exs.forEach(ex => {
        const id = ex.id;
        const h = ex.querySelector('header');
        if (!h) return;
        const actions = document.createElement('div');
        actions.className = 'ex-actions';

        const flagBtn = document.createElement('button');
        flagBtn.type = 'button';
        flagBtn.className = 'flag-btn';
        const syncFlag = () => {
          const on = flagged.has(id);
          flagBtn.setAttribute('aria-pressed', String(on));
          flagBtn.innerHTML = on
            ? `<span aria-hidden="true">⚑</span> ${T('Flagged', '已标记')}`
            : `<span aria-hidden="true">⚐</span> ${T('Flag', '标记')}`;
          flagBtn.title = on ? T('Remove retry flag', '取消重做标记') : T('Flag for retry', '标记留待重做');
          ex.classList.toggle('is-flagged', on);
        };
        syncFlag();
        flagSyncers.push(syncFlag);
        flagBtn.addEventListener('click', () => {
          flagged.has(id) ? flagged.delete(id) : flagged.add(id);
          syncFlag();
          updProg();
          if (activeStatus === 'flagged') applyFilters();
        });

        const lab = document.createElement('label');
        lab.className = 'done';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = done.has(id);
        const doneTxt = document.createElement('span');
        doneTxt.textContent = T('Done', '已完成');
        doneSpans.push(doneTxt);
        lab.append(cb, doneTxt);
        ex.classList.toggle('is-done', cb.checked);
        cb.addEventListener('change', () => {
          cb.checked ? done.add(id) : done.delete(id);
          ex.classList.toggle('is-done', cb.checked);
          updProg();
          if (activeStatus === 'todo') applyFilters();
        });

        actions.append(flagBtn, lab);
        h.appendChild(actions);
      });
      updProg();
      onLang.push(() => {
        flagSyncers.forEach(fn => fn());
        doneSpans.forEach(sp => { sp.textContent = T('Done', '已完成'); });
        syncEmptyMsg();
        updProg();
      });

      // If hash targets an exercise currently filtered out, reveal it
      const ensureHashVisible = () => {
        const hash = location.hash.slice(1);
        if (!hash) return;
        const target = document.getElementById(hash);
        if (target && target.classList.contains('is-hidden') && resetFilterFn) {
          resetFilterFn();
          target.scrollIntoView();
        }
      };
      window.addEventListener('hashchange', ensureHashVisible);
      ensureHashVisible();
    }

    // ---------- 8a. Interactive "I can …" learning goals on topic pages ----------
    if (pageKind === 'topic') {
      const content = pageEl.querySelector('.content');
      if (content) {
        const ps = [...content.querySelectorAll('p')].slice(0, 8);
        const introP = ps.find(p => /should be able to|应当能够|应该能够|应该能/i.test(p.textContent || ''));
        const goalUl = introP && introP.nextElementSibling && introP.nextElementSibling.tagName === 'UL' ? introP.nextElementSibling : null;
        if (goalUl) {
          const items = [...goalUl.querySelectorAll(':scope > li')];
          const gKey = 'goals:' + pageKey;
          const checked = new Set((store.get(gKey) || []).filter(i => Number.isInteger(i) && i >= 0 && i < items.length));
          const pill = document.createElement('span');
          pill.className = 'goal-prog';
          const syncGoal = () => {
            pill.textContent = checked.size ? T(`${checked.size}/${items.length} ticked`, `已勾选 ${checked.size}/${items.length}`) : '';
            pill.hidden = !checked.size;
            store.set(gKey, [...checked]);
          };
          onLang.push(syncGoal);
          introP.appendChild(pill);
          goalUl.classList.add('is-checkable');
          items.forEach((li, i) => {
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'goal-box';
            cb.id = `goal-${i}`;
            cb.checked = checked.has(i);
            const wrap = document.createElement('label');
            wrap.className = 'chk-txt';
            wrap.setAttribute('for', cb.id);
            while (li.firstChild) wrap.appendChild(li.firstChild);
            li.append(cb, wrap);
            li.classList.toggle('is-checked', cb.checked);
            cb.addEventListener('change', () => {
              cb.checked ? checked.add(i) : checked.delete(i);
              li.classList.toggle('is-checked', cb.checked);
              syncGoal();
            });
          });
          syncGoal();
        }
      }
    }

    // ---------- 8b. Interactive checklists (/checklists/) ----------
    if (pageKind === 'checklists') {
      const lists = [...pageEl.querySelectorAll('.blk-checklist ul')];
      const allLis = [];
      lists.forEach(ul => {
        ul.classList.add('is-checkable');
        ul.querySelectorAll(':scope > li').forEach(li => allLis.push(li));
      });
      const cKey = 'chk:' + courseKey;
      const checked = new Set((store.get(cKey) || []).filter(i => Number.isInteger(i) && i >= 0 && i < allLis.length));
      const cProg = pageEl.querySelector('[data-chk-progress]');
      const syncChk = () => {
        if (cProg) cProg.textContent = checked.size ? T(`${checked.size}/${allLis.length} checked`, `已勾选 ${checked.size}/${allLis.length}`) : '';
        store.set(cKey, [...checked]);
      };
      onLang.push(syncChk);
      const cbs = [];
      allLis.forEach((li, i) => {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'chk-box';
        cb.id = `chk-${i}`;
        cb.checked = checked.has(i);
        const wrap = document.createElement('label');
        wrap.className = 'chk-txt';
        wrap.setAttribute('for', cb.id);
        while (li.firstChild) wrap.appendChild(li.firstChild);
        li.append(cb, wrap);
        li.classList.toggle('is-checked', cb.checked);
        cb.addEventListener('change', () => {
          cb.checked ? checked.add(i) : checked.delete(i);
          li.classList.toggle('is-checked', cb.checked);
          syncChk();
        });
        cbs.push({cb, li});
      });
      syncChk();
      const resetBtn = pageEl.querySelector('[data-reset-checklist]');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          checked.clear();
          cbs.forEach(({cb, li}) => { cb.checked = false; li.classList.remove('is-checked'); });
          syncChk();
        });
      }
    }

    // ---------- 8c. Interactive 14-day revision plan (/plan/) ----------
    if (pageKind === 'plan') {
      const rows = [...pageEl.querySelectorAll('.content table tbody tr')];
      if (rows.length) {
        const pKey = 'plan:' + courseKey;
        const checked = new Set((store.get(pKey) || []).filter(i => Number.isInteger(i) && i >= 0 && i < rows.length));
        const pProg = pageEl.querySelector('[data-plan-progress]');
        const syncPlan = () => {
          if (pProg) pProg.textContent = checked.size ? T(`${checked.size}/${rows.length} days done`, `已完成 ${checked.size}/${rows.length} 天`) : '';
          store.set(pKey, [...checked]);
        };
        onLang.push(syncPlan);
        const items = [];
        rows.forEach((tr, i) => {
          const td = tr.querySelector('td');
          if (!td) return;
          tr.classList.add('plan-row');
          const dayTxt = td.textContent.trim();
          const wrap = document.createElement('label');
          wrap.className = 'plan-cb-wrap';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.className = 'plan-cb';
          cb.checked = checked.has(i);
          cb.setAttribute('aria-label', `Mark Day ${dayTxt} done`);
          wrap.append(cb, document.createTextNode(dayTxt));
          td.textContent = '';
          td.appendChild(wrap);
          tr.classList.toggle('is-checked', cb.checked);
          cb.addEventListener('change', () => {
            cb.checked ? checked.add(i) : checked.delete(i);
            tr.classList.toggle('is-checked', cb.checked);
            syncPlan();
          });
          items.push({cb, tr});
        });
        syncPlan();
        const resetBtn = pageEl.querySelector('[data-reset-plan]');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            checked.clear();
            items.forEach(({cb, tr}) => { cb.checked = false; tr.classList.remove('is-checked'); });
            syncPlan();
          });
        }
      }
    }

    // ---------- 9. Timed Mock-Exam Timer + Self-Marking Scorecard (/mock/) ----------
    const examBar = pageEl.querySelector('[data-exam-bar]');
    if (examBar && pageKind === 'mock') {
      const tKey = 'timer:' + courseKey;
      const mKey = 'exammode:' + courseKey;
      const sKey = 'scores:' + courseKey;
      const PRESETS = [
        {label: '90m', zh: '90分', sec: 90 * 60},
        {label: '2h', zh: '2小时', sec: 120 * 60},
        {label: '2h 15m', zh: '2h 15m', sec: 135 * 60},
        {label: '2h 30m', zh: '2h 30m', sec: 150 * 60},
      ];
      const defaultSec = 135 * 60; // 90 marks x 1.5 min/mark
      let st = store.get(tKey) || {preset: defaultSec, rem: defaultSec, running: false, endAt: null};
      if (!Number.isFinite(st.preset) || st.preset <= 0) st.preset = defaultSec;
      if (!Number.isFinite(st.rem) || st.rem < 0) st.rem = st.preset;
      let examMode = Boolean(store.get(mKey));

      const fmtClock = sec => {
        const s = Math.max(0, Math.ceil(sec));
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
        return [h, m, r].map(n => String(n).padStart(2, '0')).join(':');
      };

      examBar.innerHTML = `
        <div class="exam-bar-top">
          <span class="exam-clock" data-clock aria-live="off">${fmtClock(st.rem)}</span>
          <div class="exam-ctrls">
            <button type="button" class="primary" data-t-start>Start</button>
            <button type="button" data-t-reset>Reset</button>
          </div>
          <div class="exam-presets" role="group" aria-label="Timer preset">
            ${PRESETS.map(p => `<button type="button" class="preset${st.preset === p.sec ? ' on' : ''}" data-preset="${p.sec}">${p.label}</button>`).join('')}
          </div>
          <label class="exam-mode-lbl"><input type="checkbox" data-exam-mode ${examMode ? 'checked' : ''}> <span data-em-txt>Exam mode (hide solutions)</span></label>
        </div>
        <div class="exam-bar-sub">
          <span data-em-sub>Timed sitting helper · 90 marks per set (~1.5 min/mark = 2h 15m). Enter self-marks inside each question header.</span>
          <span class="exam-banner" data-exam-banner hidden></span>
        </div>`;

      const clockEl = examBar.querySelector('[data-clock]');
      const startBtn = examBar.querySelector('[data-t-start]');
      const resetBtn = examBar.querySelector('[data-t-reset]');
      const modeCb = examBar.querySelector('[data-exam-mode]');
      const bannerEl = examBar.querySelector('[data-exam-banner]');
      let tickId = 0;

      const saveTimer = () => store.set(tKey, st);
      const getRem = () => st.running && st.endAt ? Math.max(0, (st.endAt - Date.now()) / 1000) : st.rem;
      const syncExamLabels = () => {
        resetBtn.textContent = T('Reset', '重置');
        examBar.querySelectorAll('[data-preset]').forEach((b, i) => { b.textContent = isZh() ? PRESETS[i].zh : PRESETS[i].label; });
        const emTxt = examBar.querySelector('[data-em-txt]');
        if (emTxt) emTxt.textContent = T('Exam mode (hide solutions)', '考试模式（隐藏解答）');
        const emSub = examBar.querySelector('[data-em-sub]');
        if (emSub) emSub.textContent = T(
          'Timed sitting helper · 90 marks per set (~1.5 min/mark = 2h 15m). Enter self-marks inside each question header.',
          '限时模考助手 · 每套 90 分（约 1.5 分钟/分 = 2 小时 15 分）。可在每题标题栏填写自评分。'
        );
        if (examMode && getRem() > 0) {
          bannerEl.textContent = T('Exam mode active — hints, answers & solutions hidden.', '已开启考试模式——提示、答案与解答已隐藏。');
        } else if (getRem() <= 0) {
          bannerEl.textContent = T('Time is up! Switch off Exam mode to mark your script.', '时间到！请关闭考试模式对照解答自评。');
        }
      };
      const renderClock = () => {
        const rem = getRem();
        clockEl.textContent = fmtClock(rem);
        clockEl.classList.toggle('is-done', rem <= 0);
        startBtn.textContent = st.running ? T('Pause', '暂停') : (rem < st.preset && rem > 0 ? T('Resume', '继续') : T('Start', '开始'));
        if (st.running && rem <= 0) {
          st.running = false; st.rem = 0; st.endAt = null;
          clearInterval(tickId); tickId = 0;
          saveTimer();
          bannerEl.textContent = T('Time is up! Switch off Exam mode to mark your script.', '时间到！请关闭考试模式对照解答自评。');
          bannerEl.hidden = false;
        }
      };
      const startLoop = () => { if (!tickId) tickId = setInterval(renderClock, 500); };
      startBtn.addEventListener('click', () => {
        if (st.running) {
          st.rem = getRem(); st.running = false; st.endAt = null;
          clearInterval(tickId); tickId = 0;
        } else {
          if (st.rem <= 0) st.rem = st.preset;
          st.running = true; st.endAt = Date.now() + st.rem * 1000;
          bannerEl.hidden = !examMode;
          track('study:mock', '', {cooldownMs: 2000});
          startLoop();
        }
        saveTimer(); renderClock();
      });
      resetBtn.addEventListener('click', () => {
        st.running = false; st.rem = st.preset; st.endAt = null;
        clearInterval(tickId); tickId = 0;
        saveTimer();
        if (!examMode) bannerEl.hidden = true;
        renderClock();
      });
      examBar.querySelectorAll('[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const sec = parseInt(btn.dataset.preset, 10);
          st.preset = sec; st.rem = sec; st.running = false; st.endAt = null;
          clearInterval(tickId); tickId = 0;
          examBar.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('on', b === btn));
          saveTimer(); renderClock();
        });
      });

      const applyExamMode = on => {
        examMode = on;
        document.body.classList.toggle('exam-mode', on);
        store.set(mKey, on);
        if (on) {
          bulkToggling = true;
          pageEl.querySelectorAll('.exercise details.reveal').forEach(d => { d.open = false; });
          bulkToggling = false;
          document.querySelectorAll('[data-toggle-all]').forEach(b => {
            b.classList.remove('on');
            b.setAttribute('aria-pressed', 'false');
            syncToggleBtnText(b);
          });
          bannerEl.textContent = T('Exam mode active — hints, answers & solutions hidden.', '已开启考试模式——提示、答案与解答已隐藏。');
          bannerEl.hidden = false;
        } else if (getRem() > 0) {
          bannerEl.hidden = true;
        }
      };
      modeCb.addEventListener('change', () => applyExamMode(modeCb.checked));
      applyExamMode(examMode);
      syncExamLabels();
      if (st.running) startLoop();
      renderClock();
      onLang.push(() => { syncExamLabels(); renderClock(); });

      // Self-marking inputs & per-set scorecards
      const scores = store.get(sKey) || {};
      const sets = {A: [], B: []};
      exs.forEach(ex => {
        const exid = ex.dataset.exid || '';
        const maxM = parseInt(ex.dataset.marks || '0', 10);
        if (!maxM) return;
        const setMatch = exid.match(/-([AB])\d+$/);
        if (!setMatch) return;
        const setName = setMatch[1];
        const actions = ex.querySelector('.ex-actions');
        const wrap = document.createElement('label');
        wrap.className = 'ex-score';
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.max = String(maxM);
        inp.step = '0.5';
        inp.placeholder = '–';
        inp.setAttribute('aria-label', `Self-mark for ${exid} out of ${maxM}`);
        if (scores[exid] !== undefined && scores[exid] !== null && scores[exid] !== '') inp.value = String(scores[exid]);
        wrap.append(inp, document.createTextNode(`/${maxM}`));
        if (actions) actions.prepend(wrap);
        sets[setName].push({exid, anchor: ex.id, max: maxM, inp, el: ex});
      });

      const renderScorecard = (setName, items, pillEl, cardEl) => {
        const maxTot = items.reduce((a, x) => a + x.max, 0);
        let sum = 0, entered = 0;
        items.forEach(x => {
          const v = scores[x.exid];
          if (typeof v === 'number' && Number.isFinite(v)) { sum += v; entered++; }
        });
        const fmt = n => Number.isInteger(n) ? String(n) : n.toFixed(1);
        const pct = maxTot ? Math.round((sum / maxTot) * 100) : 0;
        if (pillEl) {
          pillEl.textContent = entered
            ? T(`Set ${setName} score: ${fmt(sum)} / ${maxTot} (${pct}% · ${entered}/${items.length} marked)`, `${setName} 卷得分：${fmt(sum)} / ${maxTot}（${pct}% · 已评 ${entered}/${items.length} 题）`)
            : T(`Set ${setName} · ${maxTot} marks total`, `${setName} 卷 · 满分 ${maxTot} 分`);
        }
        if (cardEl) {
          cardEl.innerHTML = `
            <div class="scorecard-head">
              <span class="scorecard-title">${T(`Set ${setName} self-marking scorecard`, `${setName} 卷自评记分卡`)}</span>
              <span class="scorecard-total">${entered ? `${fmt(sum)} / ${maxTot} (${pct}%)` : `— / ${maxTot}`}</span>
            </div>
            <div class="scorecard-grid">
              ${items.map(x => {
                const v = scores[x.exid];
                const txt = typeof v === 'number' && Number.isFinite(v) ? `${fmt(v)} / ${x.max}` : `– / ${x.max}`;
                return `<a class="sc-item" href="#${x.anchor}"><span class="sc-id">${escH(x.exid)}</span><span class="sc-val">${txt}</span></a>`;
              }).join('')}
            </div>
            <div class="scorecard-foot">
              <span>${T(`${entered} of ${items.length} questions marked (saved in this browser)`, `已自评 ${entered} / ${items.length} 题（仅保存在本地浏览器）`)}</span>
              ${entered ? `<button type="button" data-clear-set="${setName}">${T(`Clear Set ${setName} scores`, `清空 ${setName} 卷分数`)}</button>` : ''}
            </div>`;
          const clr = cardEl.querySelector('[data-clear-set]');
          if (clr) clr.addEventListener('click', () => {
            items.forEach(x => { delete scores[x.exid]; x.inp.value = ''; });
            store.set(sKey, scores);
            renderScorecard(setName, items, pillEl, cardEl);
          });
        }
      };

      ['A', 'B'].forEach(setName => {
        const items = sets[setName];
        if (!items.length) return;
        const h2 = document.getElementById('set-' + setName.toLowerCase());
        let pillEl = null;
        if (h2) {
          pillEl = document.createElement('div');
          pillEl.className = 'set-score-pill';
          h2.insertAdjacentElement('afterend', pillEl);
        }
        const cardEl = document.createElement('div');
        cardEl.className = 'scorecard';
        cardEl.dataset.scorecard = setName;
        items[items.length - 1].el.insertAdjacentElement('afterend', cardEl);
        items.forEach(x => {
          x.inp.addEventListener('input', () => {
            const raw = x.inp.value.trim();
            if (raw === '') { delete scores[x.exid]; }
            else {
              let v = parseFloat(raw);
              if (Number.isFinite(v)) {
                v = Math.max(0, Math.min(x.max, v));
                scores[x.exid] = v;
              }
            }
            store.set(sKey, scores);
            track('study:mock', '', {onceKey: 'study:mock:score:' + setName});
            renderScorecard(setName, items, pillEl, cardEl);
          });
          x.inp.addEventListener('blur', () => {
            if (typeof scores[x.exid] === 'number') x.inp.value = String(scores[x.exid]);
          });
        });
        renderScorecard(setName, items, pillEl, cardEl);
        onLang.push(() => renderScorecard(setName, items, pillEl, cardEl));
      });
    }

    // ---------- 10. Recall Flashcard Drill (/summary/) ----------
    const fcBtn = document.getElementById('start-flashcards');
    if (fcBtn && pageKind === 'summary') {
      const cards = [];
      const weeks = [];
      pageEl.querySelectorAll('.blk-recall').forEach(blk => {
        let prev = blk.previousElementSibling;
        while (prev && prev.tagName !== 'H2') prev = prev.previousElementSibling;
        const wkTitle = prev ? (prev.querySelector('.h-topic-txt')?.textContent || prev.textContent || '').replace(/^#\s*/, '').trim() : 'Recall';
        const wkShort = (wkTitle.match(/^(?:Week\s+\d+|第\s*\d+\s*周)/i) || [wkTitle])[0];
        if (!weeks.includes(wkShort)) weeks.push(wkShort);
        const qs = [...blk.querySelectorAll('.bbody > ol > li')];
        const as = [...blk.querySelectorAll('.reveal.answer .reveal-body > ol > li')];
        const n = Math.min(qs.length, as.length);
        for (let i = 0; i < n; i++) {
          cards.push({wk: wkShort, wkTitle, q: qs[i].innerHTML, a: as[i].innerHTML});
        }
      });

      if (!cards.length) {
        fcBtn.hidden = true;
      } else {
        fcBtn.textContent = T(`Practice flashcards (${cards.length})`, `开始闪卡自测 (${cards.length})`);
        const overlay = document.createElement('div');
        overlay.className = 'fc-overlay';
        overlay.hidden = true;
        overlay.innerHTML = `
          <div class="fc-dialog" role="dialog" aria-modal="true" aria-labelledby="fc-heading">
            <div class="fc-top">
              <span class="fc-title" id="fc-heading">Quick recall flashcards</span>
              <select data-fc-week aria-label="Filter flashcards by week">
                <option value="all">All weeks (${cards.length})</option>
                ${weeks.map(w => `<option value="${escH(w)}">${escH(w)} (${cards.filter(c => c.wk === w).length})</option>`).join('')}
              </select>
              <button type="button" data-fc-shuffle>Shuffle</button>
              <button type="button" class="fc-close" data-fc-close aria-label="Close flashcards">✕</button>
            </div>
            <div class="fc-meta"><span data-fc-pos></span><span data-fc-tally></span></div>
            <div class="fc-bar"><span data-fc-bar></span></div>
            <div class="fc-card" data-fc-card tabindex="0" role="button" aria-label="Flip flashcard"></div>
            <div class="fc-actions" data-fc-actions></div>
            <div class="fc-keys" data-fc-keys>Shortcuts: Space to flip · G = Got it · A = Again · → next · Esc to close</div>
          </div>`;
        document.body.appendChild(overlay);

        const selWk = overlay.querySelector('[data-fc-week]');
        const shufBtn = overlay.querySelector('[data-fc-shuffle]');
        const closeBtn = overlay.querySelector('[data-fc-close]');
        const posEl = overlay.querySelector('[data-fc-pos]');
        const tallyEl = overlay.querySelector('[data-fc-tally]');
        const barEl = overlay.querySelector('[data-fc-bar]');
        const cardEl = overlay.querySelector('[data-fc-card]');
        const actEl = overlay.querySelector('[data-fc-actions]');

        const syncFcChrome = () => {
          fcBtn.textContent = T(`Practice flashcards (${cards.length})`, `开始闪卡自测 (${cards.length})`);
          overlay.querySelector('#fc-heading').textContent = T('Quick recall flashcards', '快速回忆闪卡');
          shufBtn.textContent = T('Shuffle', '打乱顺序');
          closeBtn.setAttribute('aria-label', T('Close flashcards', '关闭闪卡'));
          const optAll = selWk.querySelector('option[value="all"]');
          if (optAll) optAll.textContent = T(`All weeks (${cards.length})`, `全部教学周 (${cards.length})`);
          weeks.forEach(w => {
            const o = selWk.querySelector(`option[value="${w.replace(/"/g, '\\"')}"]`);
            if (!o) return;
            const n = cards.filter(c => c.wk === w).length;
            const m = w.match(/^Week\s+(\d+)/i);
            o.textContent = isZh() && m ? `第 ${m[1]} 周 (${n})` : `${w} (${n})`;
          });
          overlay.querySelector('[data-fc-keys]').textContent = T(
            'Shortcuts: Space to flip · G = Got it · A = Again · → next · Esc to close',
            '快捷键：Space 翻转 · G 已掌握 · A 再练一次 · → 下一张 · Esc 关闭'
          );
        };
        syncFcChrome();

        let deck = [], missed = [], totalStart = 0, gotCount = 0, againCount = 0, flipped = false;
        const shuffleArr = arr => {
          const a = arr.slice();
          for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
          }
          return a;
        };
        const startDeck = (pool, doShuffle) => {
          deck = doShuffle ? shuffleArr(pool) : pool.slice();
          missed = [];
          totalStart = deck.length;
          gotCount = 0;
          againCount = 0;
          flipped = false;
          renderCard();
        };
        const currentPool = () => selWk.value === 'all' ? cards : cards.filter(c => c.wk === selWk.value);
        const renderCard = () => {
          const pct = totalStart ? Math.min(100, Math.round((gotCount / totalStart) * 100)) : 0;
          barEl.style.width = pct + '%';
          tallyEl.textContent = T(`${gotCount} got it · ${againCount} again`, `${gotCount} 已掌握 · ${againCount} 再练一次`);
          if (!deck.length) {
            posEl.textContent = T(`Done (${totalStart} cards)`, `已完成（共 ${totalStart} 张）`);
            cardEl.innerHTML = `<div class="fc-wk">${T('Session complete', '本轮完成')}</div><p class="fc-q">${isZh()
              ? `你已完成全部 ${totalStart} 张回忆闪卡${missed.length ? `（其中 ${missed.length} 张曾标记“再练一次”）` : '，全部一次通过！'}`
              : `You worked through all ${totalStart} recall cards${missed.length ? ` (${missed.length} marked “Again” along the way)` : ' without missing one'}.`}</p>`;
            actEl.innerHTML = `${missed.length ? `<button type="button" class="fc-again" data-fc-review>${T('Review missed', '复习错题')}</button>` : ''}<button type="button" class="fc-flip" data-fc-restart>${T('Restart shuffled', '重新打乱')}</button><button type="button" data-fc-done>${T('Close', '关闭')}</button>`;
            return;
          }
          const cur = deck[0];
          posEl.textContent = T(`${deck.length} left of ${totalStart}`, `剩余 ${deck.length} / ${totalStart} 张`);
          cardEl.innerHTML = `
            <div class="fc-wk">${escH(cur.wkTitle)}</div>
            <div class="fc-q">${cur.q}</div>
            ${flipped ? `<div class="fc-a"><div class="fc-a-lbl">${T('Answer', '参考答案')}</div>${cur.a}</div>` : `<div class="fc-prompt">${T('Tap card or press Space to reveal answer', '点击卡片或按空格键翻转看答案')}</div>`}`;
          cardEl.classList.remove('is-flipping');
          void cardEl.offsetWidth;
          cardEl.classList.add('is-flipping');
          actEl.innerHTML = flipped
            ? `<button type="button" class="fc-again" data-fc-again>${T('Again (re-queue)', '再练一次')}</button><button type="button" class="fc-got" data-fc-got>${T('Got it ✓', '已掌握 ✓')}</button>`
            : `<button type="button" class="fc-flip" data-fc-flip>${T('Reveal answer', '翻转看答案')}</button><button type="button" data-fc-skip>${T('Skip →', '下一张 →')}</button>`;
        };
        onLang.push(() => { syncFcChrome(); if (!overlay.hidden) renderCard(); });
        const markGot = () => { if (!deck.length) return; deck.shift(); gotCount++; flipped = false; renderCard(); };
        const markAgain = () => {
          if (!deck.length) return;
          const cur = deck.shift();
          againCount++;
          if (!missed.includes(cur)) missed.push(cur);
          deck.splice(Math.min(3, deck.length), 0, cur);
          flipped = false;
          renderCard();
        };
        const skipCard = () => { if (deck.length > 1) { deck.push(deck.shift()); flipped = false; renderCard(); } };
        const closeFc = () => {
          overlay.hidden = true;
          document.body.classList.remove('modal-open');
          fcBtn.focus();
        };
        fcBtn.addEventListener('click', () => {
          overlay.hidden = false;
          document.body.classList.add('modal-open');
          startDeck(currentPool(), true);
          cardEl.focus();
        });
        closeBtn.addEventListener('click', closeFc);
        overlay.addEventListener('click', e => { if (e.target === overlay) closeFc(); });
        selWk.addEventListener('change', () => startDeck(currentPool(), true));
        shufBtn.addEventListener('click', () => startDeck(currentPool(), true));
        cardEl.addEventListener('click', () => { if (deck.length) { flipped = !flipped; if (flipped) track('study:flashcard', '', {onceKey: 'study:flashcard'}); renderCard(); } });
        actEl.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (!b) return;
          if ('fcFlip' in b.dataset) { flipped = true; track('study:flashcard', '', {onceKey: 'study:flashcard'}); renderCard(); }
          else if ('fcGot' in b.dataset) markGot();
          else if ('fcAgain' in b.dataset) markAgain();
          else if ('fcSkip' in b.dataset) skipCard();
          else if ('fcReview' in b.dataset) startDeck(missed, true);
          else if ('fcRestart' in b.dataset) startDeck(currentPool(), true);
          else if ('fcDone' in b.dataset) closeFc();
        });
        document.addEventListener('keydown', e => {
          if (overlay.hidden) return;
          if (e.key === 'Escape') { e.preventDefault(); closeFc(); }
          else if (e.key === ' ' && document.activeElement !== selWk) { e.preventDefault(); if (deck.length) { flipped = !flipped; if (flipped) track('study:flashcard', '', {onceKey: 'study:flashcard'}); renderCard(); } }
          else if ((e.key === 'g' || e.key === 'G') && flipped) { e.preventDefault(); markGot(); }
          else if ((e.key === 'a' || e.key === 'A') && flipped) { e.preventDefault(); markAgain(); }
          else if (e.key === 'ArrowRight' && document.activeElement !== selWk) { e.preventDefault(); flipped ? markGot() : skipCard(); }
        });
      }
    }
  }

  // ---------- 11. Validated card & course progress bars (/ and /<course>/) ----------
  function syncCardAndCourseProgress() {
    document.querySelectorAll('[data-progress-for]').forEach(el => {
      const key = el.dataset.progressFor;
      const total = parseInt(el.dataset.total || '0', 10);
      const isExam = el.dataset.exKind === 'exam';
      const valid = el.dataset.ids ? new Set(el.dataset.ids.split(',').filter(Boolean)) : null;
      const rawD = store.get('done:' + key) || [];
      const rawF = store.get('flag:' + key) || [];
      const d = (Array.isArray(rawD) ? (valid ? rawD.filter(id => valid.has(id)) : rawD) : []).length;
      const f = (Array.isArray(rawF) ? (valid ? rawF.filter(id => valid.has(id)) : rawF) : []).length;
      if (d || f) {
        const parts = [];
        parts.push(T(`${d} of ${total} done`, `已完成 ${d} / ${total}`));
        if (f) parts.push(T(`⚑ ${f} flagged`, `⚑ ${f} 已标记`));
        el.textContent = parts.join(' · ');
      } else {
        el.textContent = isExam
          ? T(`${total} exam-level questions`, `${total} 道考试难度综合题`)
          : T(`${total} exercises`, `${total} 道习题`);
      }
      const bar = el.parentElement && el.parentElement.querySelector('.card-bar > span');
      if (bar && total > 0 && d > 0) {
        bar.style.width = Math.min(100, Math.round((d / total) * 100)) + '%';
      }
    });

    const metaEl = document.getElementById('g07-course-meta');
    if (metaEl) {
      let meta = null;
      try { meta = JSON.parse(metaEl.textContent || 'null'); } catch (e) {}
      if (meta) {
        document.querySelectorAll('[data-course-progress]').forEach(el => {
          const cKey = el.dataset.courseProgress;
          const pages = meta[cKey] || [];
          let total = 0, doneCount = 0, flagCount = 0;
          pages.forEach(p => {
            const valid = new Set(p.ids || []);
            total += valid.size;
            const rawD = store.get('done:' + p.k);
            const rawF = store.get('flag:' + p.k);
            if (Array.isArray(rawD)) doneCount += rawD.filter(id => valid.has(id)).length;
            if (Array.isArray(rawF)) flagCount += rawF.filter(id => valid.has(id)).length;
          });
          if (!total) return;
          const pct = Math.min(100, Math.round((doneCount / total) * 100));
          if (el.classList.contains('unit-prog')) {
            if (doneCount || flagCount) {
              el.innerHTML = `<span>${T(`${doneCount} / ${total} done (${pct}%)`, `已完成 ${doneCount} / ${total}（${pct}%）`)}${flagCount ? T(` · ⚑ ${flagCount} flagged`, ` · ⚑ ${flagCount} 已标记`) : ''}</span><span class="unit-prog-bar"><span style="width:${pct}%"></span></span>`;
            }
          } else {
            el.innerHTML = `<div class="course-prog-row"><span>${isZh()
              ? `已完成 <strong>${doneCount} / ${total}</strong> 道习题（${pct}%）${flagCount ? ` · ⚑ ${flagCount} 已标记` : ''}`
              : `<strong>${doneCount} / ${total}</strong> exercises done (${pct}%)${flagCount ? ` · ⚑ ${flagCount} flagged` : ''}`}</span></div><div class="course-prog-bar"><span style="width:${pct}%"></span></div>`;
          }
        });
      }
    }
  }
  syncCardAndCourseProgress();
  onLang.push(syncCardAndCourseProgress);

  // ---------- 12. Export / Import local progress JSON ----------
  const expBtn = document.querySelector('[data-export-progress]');
  const impBtn = document.querySelector('[data-import-progress]');
  const impFile = document.querySelector('[data-import-file]');
  const statusEl = document.querySelector('[data-backup-status]');
  const sayStatus = msg => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    clearTimeout(sayStatus.t);
    sayStatus.t = setTimeout(() => { statusEl.textContent = ''; }, 5000);
  };
  if (expBtn) {
    expBtn.addEventListener('click', () => {
      try {
        const keys = {};
        let n = 0;
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('g07:')) { keys[k] = localStorage.getItem(k); n++; }
        }
        const payload = JSON.stringify({version: 1, exportedAt: new Date().toISOString(), keys}, null, 2);
        const blob = new Blob([payload], {type: 'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `g07-progress-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        sayStatus(n ? T(`Exported ${n} saved item${n === 1 ? '' : 's'}.`, `已导出 ${n} 项学习记录。`) : T('Exported empty backup.', '已导出空备份。'));
      } catch (e) {
        sayStatus(T('Could not export progress.', '无法导出进度。'));
      }
    });
  }
  if (impBtn && impFile) {
    impBtn.addEventListener('click', () => { impFile.value = ''; impFile.click(); });
    impFile.addEventListener('change', () => {
      const f = impFile.files && impFile.files[0];
      if (!f) return;
      if (f.size > 1024 * 1024) { sayStatus(T('Backup file too large.', '备份文件过大。')); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || ''));
          if (!data || typeof data !== 'object' || typeof data.keys !== 'object' || Array.isArray(data.keys)) {
            sayStatus(T('Invalid backup file.', '备份文件格式无效。')); return;
          }
          const entries = Object.entries(data.keys).filter(([k, v]) => typeof k === 'string' && k.startsWith('g07:') && typeof v === 'string');
          if (entries.length > 300) { sayStatus(T('Backup file has too many keys.', '备份文件包含过多条目。')); return; }
          entries.forEach(([k, v]) => localStorage.setItem(k, v));
          sayStatus(T(`Imported ${entries.length} item${entries.length === 1 ? '' : 's'} — reloading…`, `已导入 ${entries.length} 项记录，正在刷新…`));
          setTimeout(() => location.reload(), 600);
        } catch (e) {
          sayStatus(T('Could not read JSON backup.', '无法读取 JSON 备份文件。'));
        }
      };
      reader.readAsText(f);
    });
  }

  // ---------- 13. Floating Back-to-top button ----------
  const toTop = document.getElementById('to-top');
  if (toTop) {
    const syncTopBtn = () => { toTop.hidden = window.scrollY < 600; };
    syncTopBtn();
    window.addEventListener('scroll', syncTopBtn, {passive: true});
    toTop.addEventListener('click', () => {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({top: 0, behavior: reduced ? 'auto' : 'smooth'});
    });
  }

  // ---------- 14. Client-side search (NFD + dash normalisation, safe single-pass highlighting) ----------
  const q = document.getElementById('q');
  const box = document.getElementById('results');
  if (!q || !box) return;
  let idx = null, loading = null, sel = -1;
  const langRoot = document.body.dataset.langRoot || root;
  const searchHash = document.body.dataset.searchHash || '';
  const isStaticZh = document.documentElement.dataset.staticZh === '1';
  const load = () => {
    if (idx) return Promise.resolve(idx);
    if (!loading) {
      const qUrl = langRoot + 'search.json' + (searchHash ? '?v=' + encodeURIComponent(searchHash) : '');
      loading = fetch(qUrl)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(j => {
          idx = j.map(e => ({
            ...e,
            nl: normSearch((e.id || '') + ' ' + e.p + ' ' + e.t + ' ' + (e.k || '') + ' ' + (e.e || '') + ' ' + e.x),
            tl: normSearch((e.id || '') + ' ' + e.p + ' ' + e.t + ' ' + (e.e || '')),
            idl: e.id ? normSearch(e.id) : ''
          }));
          return idx;
        })
        .catch(err => { loading = null; throw err; });
    }
    return loading;
  };
  const courseLabel = c => ({
    linear: T('Linear Algebra', '线性代数'),
    pure: T('Intro to Pure', '纯数学入门'),
    labs: T('Interactive Lab', '交互实验台'),
  }[c] || '');

  // Map normalised string positions back to original UTF-16 indices so diacritics/dashes highlight cleanly without breaking HTML
  function buildNormMap(raw) {
    let norm = '';
    const map = [];
    for (let i = 0; i < raw.length; i++) {
      const n = raw[i]
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u2010-\u2015\u2212\u2043]/g, '-')
        .toLowerCase();
      for (let j = 0; j < n.length; j++) { norm += n[j]; map.push(i); }
    }
    return {norm, map};
  }
  function highlightPlain(raw, terms) {
    const active = [...new Set(terms.filter(t => t.length > 0))].sort((a, b) => b.length - a.length);
    if (!active.length || !raw) return escH(raw || '');
    const {norm, map} = buildNormMap(raw);
    if (!norm) return escH(raw);
    const re = new RegExp(active.map(escRe).join('|'), 'g');
    const spans = [];
    let m;
    while ((m = re.exec(norm)) !== null) {
      if (!m[0].length) { re.lastIndex++; continue; }
      const s = map[m.index];
      const e = map[m.index + m[0].length - 1] + 1;
      if (spans.length && s <= spans[spans.length - 1][1]) {
        spans[spans.length - 1][1] = Math.max(spans[spans.length - 1][1], e);
      } else {
        spans.push([s, e]);
      }
    }
    if (!spans.length) return escH(raw);
    let out = '', pos = 0;
    for (const [s, e] of spans) {
      if (s > pos) out += escH(raw.slice(pos, s));
      out += '<mark>' + escH(raw.slice(s, e)) + '</mark>';
      pos = e;
    }
    if (pos < raw.length) out += escH(raw.slice(pos));
    return out;
  }
  function snippet(raw, terms) {
    const {norm, map} = buildNormMap(raw);
    let first = -1;
    for (const t of terms) {
      const p = norm.indexOf(t);
      if (p >= 0 && (first < 0 || p < first)) first = p;
    }
    const rawHit = first >= 0 ? map[first] : 0;
    const start = Math.max(0, rawHit - 55);
    const end = Math.min(raw.length, start + 175);
    const slice = raw.slice(start, end);
    return (start > 0 ? '…' : '') + highlightPlain(slice, terms) + (end < raw.length ? '…' : '');
  }
  function setOpen(open) {
    box.hidden = !open;
    q.setAttribute('aria-expanded', String(open));
    if (!open) { sel = -1; q.removeAttribute('aria-activedescendant'); }
  }
  function updateSel(as) {
    as.forEach((a, i) => {
      const on = i === sel;
      a.classList.toggle('sel', on);
      a.setAttribute('aria-selected', String(on));
    });
    if (sel >= 0 && as[sel]) {
      q.setAttribute('aria-activedescendant', as[sel].id);
      as[sel].scrollIntoView({block: 'nearest'});
    } else {
      q.removeAttribute('aria-activedescendant');
    }
  }
  let seq = 0;
  function run() {
    const rawQ = q.value.trim();
    const v = normSearch(rawQ);
    const hasCjk = /[\u4e00-\u9fff]/.test(rawQ);
    if (!hasCjk && v.length < 2) { setOpen(false); return; }
    if (hasCjk && rawQ.length < 1) { setOpen(false); return; }
    const mySeq = ++seq;
    load().then(ix => {
      if (mySeq !== seq) return;
      const zhAliases = hasCjk && !isStaticZh && window.G07I18N ? window.G07I18N.zhSearchTerms(rawQ) : [];
      const terms = v.split(/\s+/).filter(Boolean);
      const compact = v.replace(/\s+/g, '');
      const hits = [];
      for (const e of ix) {
        let s = 0;
        if (hasCjk && !isStaticZh) {
          if (!zhAliases.length) continue;
          let matched = 0;
          for (const a of zhAliases) {
            const na = normSearch(a);
            if (!na) continue;
            if (e.tl.includes(na)) { s += 20; matched++; }
            else if (e.nl.includes(na)) { s += 6; matched++; }
          }
          if (!matched) continue;
        } else {
          if (!terms.every(t => e.nl.includes(t))) continue;
          if (e.idl && e.idl === compact) s += 120;
          else if (e.idl && e.idl.startsWith(compact)) s += 60;
          if (e.tl.includes(v)) s += 18;
          for (const t of terms) {
            if (e.tl.includes(t)) s += 6;
            s += Math.min(5, e.nl.split(t).length - 1);
          }
        }
        if (!e.id && e.k) s += 2; // slight boost to named definitions/theorems for concept queries
        hits.push([s, e]);
      }
      hits.sort((a, b) => b[0] - a[0]);
      const top = hits.slice(0, 14);
      const hiTerms = (hasCjk && !isStaticZh) ? zhAliases.map(a => normSearch(a)).filter(Boolean) : terms;
      box.innerHTML = top.length
        ? top.map(([, e], i) => `<a id="sr-${i}" role="option" aria-selected="false" href="${langRoot}${escH(e.u)}"><span class="r-where"><span>${escH(courseLabel(e.c))} · ${escH(e.p)}</span>${e.k ? `<span class="r-kind">${escH(e.k)}</span>` : ''}</span><span class="r-t">${highlightPlain(e.t, hiTerms)}</span><span class="r-x">${snippet(e.x, hiTerms)}</span></a>`).join('')
        : `<div class="none" role="status">${T('No matches. Try a shorter word, e.g. “kernel”, “coset”, or “LA10-E1”.', '未找到匹配项。试试更短的关键词，如 “kernel”、“特征值”、“陪集” 或 “LA10-E1”。')}</div>`;
      sel = -1;
      setOpen(true);
    }).catch(() => {
      if (mySeq !== seq) return;
      box.innerHTML = `<div class="none" role="status">${T('Search index could not be loaded (check connection or try reloading).', '无法加载搜索索引，请检查网络或刷新重试。')}</div>`;
      setOpen(true);
    });
  }
  q.addEventListener('input', run);
  q.addEventListener('focus', () => { track('study:search', '', {onceKey: 'study:search'}); load().catch(() => {}); if (q.value.trim().length > 1 || /[\u4e00-\u9fff]/.test(q.value)) run(); });
  q.addEventListener('keydown', e => {
    const as = [...box.querySelectorAll('a[role="option"]')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!as.length) return;
      e.preventDefault();
      if (sel < 0) sel = e.key === 'ArrowDown' ? 0 : as.length - 1;
      else sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length;
      updateSel(as);
    } else if (e.key === 'Enter' && !box.hidden && as.length) {
      e.preventDefault();
      as[sel >= 0 ? sel : 0].click();
    } else if (e.key === 'Escape') {
      setOpen(false);
      q.blur();
      setMobileSearch(false, false);
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.search') && !e.target.closest('#search-toggle')) {
      setOpen(false);
      if (topbar && topbar.classList.contains('search-open') && !q.value.trim()) setMobileSearch(false, false);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== q && !/input|textarea|select/i.test(document.activeElement?.tagName || '') && !document.body.classList.contains('modal-open')) {
      e.preventDefault();
      if (window.innerWidth <= 900) setMobileSearch(true, true);
      else q.focus();
    }
  });

  // ---------- 15. Static EN/ZH language switch place-keeping ----------
  document.querySelectorAll('a.lang-link').forEach(a => {
    a.addEventListener('click', () => {
      try {
        const targetLang = a.getAttribute('hreflang') && a.getAttribute('hreflang').startsWith('zh') ? 'zh' : 'en';
        localStorage.setItem('g07:lang', targetLang);
      } catch (e) {}
      let h = location.hash;
      if (!h) {
        const els = [...document.querySelectorAll('h2[id],h3[id],.blk[id],.exercise[id]')];
        let best = null;
        for (const el of els) {
          const top = el.getBoundingClientRect().top;
          if (top <= 140) best = el.id;
          else break;
        }
        if (best) h = '#' + best;
      }
      if (h) {
        const base = a.getAttribute('href').split('#')[0];
        a.setAttribute('href', base + h);
      }
    });
  });
})();
