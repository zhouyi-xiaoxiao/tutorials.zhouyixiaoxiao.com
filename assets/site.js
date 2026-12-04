// G07 revision notes — search, progress, reveal helpers. No tracking; progress lives in this browser only.
(function () {
  const root = document.body.dataset.root || './';
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('g07:' + k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('g07:' + k, JSON.stringify(v)); } catch (e) {} }
  };

  // mobile menu
  const menu = document.getElementById('menu'), side = document.getElementById('side');
  if (menu && side) menu.addEventListener('click', () => { const o = side.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });


  // inline formulas wider than their line: let them scroll instead of widening the page
  function fitMath() {
    document.querySelectorAll('.content .katex').forEach(k => {
      if (k.closest('.katex-display') || k.closest('details:not([open])')) return;
      k.classList.remove('wide');
      const box = k.parentElement.getBoundingClientRect(); const r = k.getBoundingClientRect();
      if (r.width > box.width + 1 || r.right > document.documentElement.clientWidth) k.classList.add('wide');
    });
  }
  fitMath(); window.addEventListener('resize', () => { clearTimeout(fitMath.t); fitMath.t = setTimeout(fitMath, 150); });
  document.addEventListener('toggle', e => { if (e.target.open) fitMath(); }, true);

  // print helpers: open every <details> before printing
  const openAll = () => document.querySelectorAll('details').forEach(d => { if (!d.open) { d.dataset.wasClosed = '1'; d.open = true; } });
  const restore = () => document.querySelectorAll('details[data-was-closed]').forEach(d => { d.open = false; delete d.dataset.wasClosed; });
  window.addEventListener('beforeprint', openAll);
  window.addEventListener('afterprint', restore);
  document.querySelectorAll('[data-print]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.print(); }));

  // show/hide all hints or solutions
  document.querySelectorAll('[data-toggle-all]').forEach(b => {
    const kind = b.dataset.toggleAll; const label = b.textContent;
    b.addEventListener('click', () => {
      const ds = document.querySelectorAll('details.reveal.' + kind);
      const open = !b.classList.contains('on');
      ds.forEach(d => d.open = open);
      b.classList.toggle('on', open);
      b.textContent = open ? label.replace('Show', 'Hide') : label;
    });
  });

  // progress: "done" ticks per exercise
  const page = document.querySelector('[data-page]');
  if (page) {
    const key = 'done:' + page.dataset.page;
    const done = new Set(store.get(key) || []);
    const exs = page.querySelectorAll('.exercise');
    const prog = page.querySelector('[data-progress]');
    const upd = () => { if (prog) prog.textContent = done.size ? `${done.size}/${exs.length} done` : ''; store.set(key, [...done]); };
    exs.forEach(ex => {
      const id = ex.id; const h = ex.querySelector('header');
      const lab = document.createElement('label'); lab.className = 'done';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = done.has(id);
      lab.append(cb, document.createTextNode(' Done'));
      h.appendChild(lab); ex.classList.toggle('is-done', cb.checked);
      cb.addEventListener('change', () => { cb.checked ? done.add(id) : done.delete(id); ex.classList.toggle('is-done', cb.checked); upd(); });
    });
    upd();
  }
  document.querySelectorAll('[data-progress-for]').forEach(el => {
    const d = (store.get('done:' + el.dataset.progressFor) || []).length;
    if (d) el.textContent = `${d} of ${el.dataset.total} exercises done`;
  });

  // search
  const q = document.getElementById('q'), box = document.getElementById('results');
  if (!q || !box) return;
  let idx = null, sel = -1;
  const load = () => idx ? Promise.resolve(idx) : fetch(root + 'search.json').then(r => r.json()).then(j => (idx = j.map(e => ({...e, lc: (e.p + ' ' + e.t + ' ' + e.x).toLowerCase(), tl: (e.p + ' ' + e.t).toLowerCase()}))));
  const escH = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const names = {linear: 'Linear Algebra', pure: 'Intro to Pure'};
  function snippet(x, terms) {
    const lx = x.toLowerCase(); let i = Math.max(0, ...terms.map(t => lx.indexOf(t)).filter(i => i >= 0).slice(0, 1).concat([0]));
    const s = Math.max(0, i - 60); let out = escH((s ? '…' : '') + x.slice(s, s + 170) + '…');
    for (const t of terms) if (t.length > 1) out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
    return out;
  }
  function run() {
    const v = q.value.trim().toLowerCase();
    if (v.length < 2) { box.hidden = true; return; }
    load().then(ix => {
      const terms = v.split(/\s+/).filter(Boolean);
      const hits = ix.map(e => {
        if (!terms.every(t => e.lc.includes(t))) return null;
        let s = 0; for (const t of terms) { if (e.tl.includes(t)) s += 5; s += Math.min(5, e.lc.split(t).length - 1); }
        return [s, e];
      }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 12);
      box.innerHTML = hits.length ? hits.map(([, e]) => `<a href="${root}${e.u}"><span class="r-where">${names[e.c] || ''} · ${escH(e.p.replace(/\$/g, ''))}</span><span class="r-t">${escH(e.t.replace(/\$/g, ''))}</span><span class="r-x">${snippet(e.x, terms)}</span></a>`).join('') : '<div class="none">No matches. Try a shorter word, e.g. “kernel” or “coset”.</div>';
      box.hidden = false; sel = -1;
    });
  }
  q.addEventListener('input', run);
  q.addEventListener('focus', () => { load(); if (q.value.trim().length > 1) run(); });
  q.addEventListener('keydown', e => {
    const as = box.querySelectorAll('a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(as.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); as.forEach((a, i) => a.classList.toggle('sel', i === sel)); }
    else if (e.key === 'Enter' && as.length) { (as[sel >= 0 ? sel : 0]).click(); }
    else if (e.key === 'Escape') { box.hidden = true; q.blur(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) box.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== q && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
})();
