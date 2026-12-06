// Interactive Mathematical Labs — pure HiDPI HTML5 Canvas / SVG + exact BigInt rational engine.
// Zero external dependencies; syncs automatically to light and warm dark CSS custom properties.
(function () {
  const rootEl = document.getElementById('labs-root');
  if (!rootEl) return;

  const SERIF = 'Charter, "Bitstream Charter", "Iowan Old Style", Cambria, Georgia, serif';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const isZh = () => (window.G07I18N ? window.G07I18N.isZh() : document.documentElement.dataset.lang === 'zh');
  const L = (en, zh) => (isZh() ? zh : en);
  const trackLab = (id, action) => {
    if (!window.__zyTrack) return;
    window.__zyTrack('lab:' + id, '', {onceKey: 'lab:' + id});
    if (action) window.__zyTrack(`lab:${id}:${action}`, '', {cooldownMs: 1800});
  };
  const trackCopy = id => {
    if (window.__zyTrack) window.__zyTrack('copy:' + id, '', {cooldownMs: 800});
  };
  const langSyncers = [];
  window.addEventListener('g07:langchange', () => {
    langSyncers.forEach(fn => { try { fn(); } catch (e) {} });
    redrawAll();
  });
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const fmt = (n, d = 2) => {
    if (!Number.isFinite(n)) return '—';
    const v = Math.abs(n) < 1e-9 ? 0 : n;
    const r = Number(v.toFixed(d));
    return (r === 0 ? '0' : String(r)).replace('-', '−');
  };
  const fmtSign = (n, d = 2) => (n < -1e-9 ? '− ' : '+ ') + fmt(Math.abs(n), d);

  function pal() {
    const cs = getComputedStyle(document.documentElement);
    const g = (k, fb) => cs.getPropertyValue(k).trim() || fb;
    return {
      well: g('--well', '#f1eee6'),
      card: g('--card', '#ffffff'),
      paper: g('--paper', '#f8f6f1'),
      ink: g('--ink', '#1a2130'),
      muted: g('--muted', '#4b5362'),
      faint: g('--faint', '#575e6b'),
      line: g('--line', '#e3ded3'),
      minor: g('--cv-minor', '#e9e4d8'),
      major: g('--cv-major', '#d8d1c1'),
      axis: g('--cv-axis', '#8a8372'),
      e1: g('--cv-e1', '#2f5d9e'),
      e2: g('--cv-e2', '#b07a12'),
      detPos: g('--cv-det-pos', '#0d6767'),
      detNeg: g('--cv-det-neg', '#a23b52'),
      eigen: g('--cv-eigen', '#3d7a3a'),
      eps: g('--cv-eps', '#b07a12'),
      root: g('--cv-root', '#8b3a2b'),
      ok: g('--t-warmup', '#23643b'),
    };
  }

  function hexAlpha(col, alpha) {
    if (col.startsWith('#')) {
      const h = col.slice(1);
      const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
      const n = parseInt(full, 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
    }
    return col;
  }

  const redrawers = [];
  function setupCanvas(canvas, drawFn) {
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFn(ctx, rect.width, rect.height, pal());
    };
    redrawers.push(draw);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(draw).observe(canvas);
    }
    requestAnimationFrame(draw);
    return draw;
  }

  const redrawAll = () => redrawers.forEach(fn => fn());
  window.addEventListener('g07:themechange', redrawAll);
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', () => setTimeout(redrawAll, 20));
  }
  window.addEventListener('resize', redrawAll, {passive: true});

  function drawArrow(ctx, x1, y1, x2, y2, color, width = 2.4, head = 9, alpha = 1, dash = null) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    const hl = Math.min(head, len * 0.42);
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * hl * 0.72, y2 - Math.sin(ang) * hl * 0.72);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.36) * hl, y2 - Math.sin(ang - 0.36) * hl);
    ctx.lineTo(x2 - Math.cos(ang + 0.36) * hl, y2 - Math.sin(ang + 0.36) * hl);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHandle(ctx, x, y, color, active = false) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, active ? 9 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? hexAlpha(color, 0.25) : hexAlpha(color, 0.14);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, active ? 4.8 : 3.8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal().card;
    ctx.stroke();
    ctx.restore();
  }

  function drawLabel(ctx, text, x, y, color, size = 14, align = 'left', italic = true) {
    ctx.save();
    ctx.font = `${italic ? 'italic ' : ''}700 ${size}px ${SERIF}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = hexAlpha(pal().well, 0.9);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function copyText(text, btn, copyId) {
    if (copyId) trackCopy(copyId);
    const done = () => {
      const old = btn.textContent;
      btn.textContent = L('Copied ✓', '已复制 ✓');
      setTimeout(() => { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {});
    }
  }

  function bindDblClickReset(input, defVal, onChange) {
    input.title = 'Double-click to reset to ' + defVal;
    input.addEventListener('dblclick', () => {
      input.value = String(defVal);
      onChange(defVal);
    });
  }

  // ---------- Top filter tabs ----------
  const tabBtns = [...document.querySelectorAll('[data-lab-filter]')];
  const secEls = [...document.querySelectorAll('.lab-sec')];
  const idxCards = [...document.querySelectorAll('.li-card')];
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.labFilter;
      tabBtns.forEach(b => {
        const on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      secEls.forEach(s => { s.hidden = f !== 'all' && s.dataset.course !== f; });
      idxCards.forEach(c => { c.hidden = f !== 'all' && c.dataset.course !== f; });
      requestAnimationFrame(redrawAll);
    });
  });

  // Ensure hash-linked lab is always visible
  const revealHashLab = () => {
    const id = location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (target && target.hidden) {
      const allBtn = tabBtns.find(b => b.dataset.labFilter === 'all');
      if (allBtn) allBtn.click();
    }
  };
  window.addEventListener('hashchange', revealHashLab);
  revealHashLab();

  // =========================================================================
  // LA-1: 2D Matrix Transformation, Determinant & Eigenvectors
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-matrix-2d');
    if (!host) return;
    const PRESETS = [
      {id: 'sym', name: 'Symmetric', zh: '对称矩阵', m: [1.5, 0.5, 0.5, 1.5]},
      {id: 'rot', name: 'Rotation 45°', zh: '旋转 45°', m: [0.71, -0.71, 0.71, 0.71]},
      {id: 'shear', name: 'Shear', zh: '错切', m: [1, 1.25, 0, 1]},
      {id: 'refl', name: 'Reflection', zh: '反射', m: [0, 1, 1, 0]},
      {id: 'proj', name: 'Projection', zh: '正交投影', m: [0.5, 0.5, 0.5, 0.5]},
      {id: 'sing', name: 'Singular (rank 1)', zh: '奇异 (秩 1)', m: [2, -1, 1, -0.5]},
      {id: 'sqz', name: 'Squeeze (det 1)', zh: '挤压 (det=1)', m: [2, 0, 0, 0.5]},
      {id: 'scale', name: 'Scaling', zh: '缩放', m: [1.75, 0, 0, 0.75]},
      {id: 'cplx', name: 'Complex λ', zh: '复特征值 λ', m: [0.75, -1, 1, 0.75]},
      {id: 'id', name: 'Identity', zh: '单位矩阵', m: [1, 0, 0, 1]},
    ];
    let a = 1.5, b = 0.5, c = 0.5, d = 1.5;
    let activePresetId = 'sym';
    let t = 1;
    let showGrid = true, showEigen = true, showArea = true, showTest = true;
    let vx = 1.25, vy = -0.75;
    let animId = 0, dragging = null;

    host.innerHTML = `
      <div class="lab-grid">
        <div class="lab-stage-col">
          <div class="lab-well is-square">
            <canvas id="cv-matrix" aria-label="Interactive 2D matrix transformation canvas"></canvas>
            <span class="lab-canvas-hint" data-m-hint>Drag Ae₁, Ae₂, or test vector v · double-click sliders to reset</span>
          </div>
          <div class="lab-legend" data-m-leg></div>
          <div class="readouts" data-m-readouts></div>
        </div>
        <div class="lab-ctrl">
          <div class="ctrl-group">
            <span class="ctrl-lbl" data-ml="pre">Exam Presets</span>
            <div class="chip-row" data-m-presets></div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl" data-ml="ent">Matrix entries A = [[a, b], [c, d]] <span class="ctrl-hint">dbl-click resets</span></span>
            <div class="sl-grid-2">
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="m-a">a <span class="sl-sub">(Ae₁)ₓ</span></label><span class="sl-val" data-mv="a"></span></div><div class="sl-wrap"><input id="m-a" class="lab-slider" type="range" min="-3" max="3" step="0.05" value="${a}"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="m-b">b <span class="sl-sub">(Ae₂)ₓ</span></label><span class="sl-val" data-mv="b"></span></div><div class="sl-wrap"><input id="m-b" class="lab-slider" type="range" min="-3" max="3" step="0.05" value="${b}"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="m-c">c <span class="sl-sub">(Ae₁)ᵧ</span></label><span class="sl-val" data-mv="c"></span></div><div class="sl-wrap"><input id="m-c" class="lab-slider" type="range" min="-3" max="3" step="0.05" value="${c}"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="m-d">d <span class="sl-sub">(Ae₂)ᵧ</span></label><span class="sl-val" data-mv="d"></span></div><div class="sl-wrap"><input id="m-d" class="lab-slider" type="range" min="-3" max="3" step="0.05" value="${d}"></div></div>
            </div>
          </div>
          <div class="ctrl-group">
            <div class="sl-item">
              <div class="sl-top"><label class="sl-name" for="m-t">t <span class="sl-sub">(1−t)I + tA</span></label><span class="sl-val" data-mv="t">1.00</span></div>
              <div class="sl-wrap"><input id="m-t" class="lab-slider" type="range" min="0" max="1" step="0.01" value="1"></div>
            </div>
            <div class="btn-row">
              <button type="button" class="lab-btn primary" data-m-play>Animate 0 → 1</button>
              <button type="button" class="lab-btn" data-m-reset>Reset</button>
            </div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl" data-ml="lay">Display layers</span>
            <div class="lab-checks">
              <label class="lab-check"><input type="checkbox" data-mc="grid" checked> <span data-mct="grid">Warped grid</span></label>
              <label class="lab-check"><input type="checkbox" data-mc="area" checked> <span data-mct="area">Unit square area</span></label>
              <label class="lab-check"><input type="checkbox" data-mc="eigen" checked> <span data-mct="eigen">Eigenlines</span></label>
              <label class="lab-check"><input type="checkbox" data-mc="test" checked> <span data-mct="test">Test vector v → Av</span></label>
            </div>
          </div>
        </div>
      </div>`;

    const canvas = host.querySelector('#cv-matrix');
    const roEl = host.querySelector('[data-m-readouts]');
    const presetRow = host.querySelector('[data-m-presets]');
    const playBtn = host.querySelector('[data-m-play]');
    const resetBtn = host.querySelector('[data-m-reset]');
    const sl = {
      a: host.querySelector('#m-a'),
      b: host.querySelector('#m-b'),
      c: host.querySelector('#m-c'),
      d: host.querySelector('#m-d'),
      t: host.querySelector('#m-t'),
    };
    const mv = Object.fromEntries(['a', 'b', 'c', 'd', 't'].map(k => [k, host.querySelector(`[data-mv="${k}"]`)]));

    PRESETS.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (idx === 0 ? ' on' : '');
      btn.dataset.pid = p.id;
      btn.textContent = isZh() ? p.zh : p.name;
      btn.addEventListener('click', () => {
        stopAnim();
        [a, b, c, d] = p.m;
        syncInputs();
        updateReadouts();
        markPreset(p.id);
        trackLab('matrix-2d', p.id);
        if (!reducedMotion()) animateTo1();
        else { t = 1; sl.t.value = '1'; mv.t.textContent = '1.00'; update(); }
      });
      presetRow.appendChild(btn);
    });

    function markPreset(id) {
      activePresetId = id;
      presetRow.querySelectorAll('.chip').forEach(ch => ch.classList.toggle('on', ch.dataset.pid === id));
    }

    function syncInputs() {
      sl.a.value = a; sl.b.value = b; sl.c.value = c; sl.d.value = d;
      mv.a.textContent = fmt(a); mv.b.textContent = fmt(b);
      mv.c.textContent = fmt(c); mv.d.textContent = fmt(d);
      mv.t.textContent = t.toFixed(2);
    }

    function computeEigen(ma, mb, mc, md) {
      const tr = ma + md;
      const det = ma * md - mb * mc;
      const disc = tr * tr - 4 * det;
      if (Math.abs(mb) < 1e-6 && Math.abs(mc) < 1e-6 && Math.abs(ma - md) < 1e-6) {
        return {tr, det, disc: 0, kind: 'scalar', l1: ma, l2: md, vecs: [[1, 0], [0, 1]]};
      }
      if (disc > 1e-6) {
        const s = Math.sqrt(disc);
        const l1 = (tr + s) / 2, l2 = (tr - s) / 2;
        const ev = lam => {
          const r1 = [ma - lam, mb], r2 = [mc, md - lam];
          const v = Math.hypot(r1[0], r1[1]) >= Math.hypot(r2[0], r2[1]) ? [-r1[1], r1[0]] : [-r2[1], r2[0]];
          const n = Math.hypot(v[0], v[1]) || 1;
          return [v[0] / n, v[1] / n];
        };
        return {tr, det, disc, kind: 'real2', l1, l2, vecs: [ev(l1), ev(l2)]};
      }
      if (disc >= -1e-6) {
        const lam = tr / 2;
        const r1 = [ma - lam, mb], r2 = [mc, md - lam];
        const v = Math.hypot(r1[0], r1[1]) >= Math.hypot(r2[0], r2[1]) ? [-r1[1], r1[0]] : [-r2[1], r2[0]];
        const n = Math.hypot(v[0], v[1]) || 1;
        return {tr, det, disc: 0, kind: 'defective', l1: lam, l2: lam, vecs: [[v[0] / n, v[1] / n]]};
      }
      const re = tr / 2, im = Math.sqrt(-disc) / 2;
      return {tr, det, disc, kind: 'complex', re, im, mod: Math.hypot(re, im), ang: Math.atan2(im, re) * 180 / Math.PI};
    }

    let lastRange = 4.2;
    const toPx = (wx, wy, w, h) => {
      const s = Math.min(w, h) / (2 * lastRange);
      return [w / 2 + wx * s, h / 2 - wy * s];
    };
    const toWorld = (px, py, w, h) => {
      const s = Math.min(w, h) / (2 * lastRange);
      return [(px - w / 2) / s, (h / 2 - py) / s];
    };

    const draw = setupCanvas(canvas, (ctx, w, h, P) => {
      ctx.fillStyle = P.well;
      ctx.fillRect(0, 0, w, h);
      const ma = 1 + t * (a - 1), mb = t * b, mc = t * c, md = 1 + t * (d - 1);
      const R = lastRange;
      const sc = Math.min(w, h) / (2 * R);
      const cx = w / 2, cy = h / 2;
      const X = x => cx + x * sc, Y = y => cy - y * sc;

      // Static reference grid
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = P.minor;
      for (let i = -8; i <= 8; i += 0.5) {
        if (Number.isInteger(i)) continue;
        ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
      }
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = P.major;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
      }

      // Warped coordinate grid
      if (showGrid) {
        ctx.save();
        ctx.strokeStyle = hexAlpha(P.e1, 0.24);
        ctx.lineWidth = 1;
        for (let i = -6; i <= 6; i++) {
          ctx.beginPath();
          ctx.moveTo(X(ma * i + mb * -7), Y(mc * i + md * -7));
          ctx.lineTo(X(ma * i + mb * 7), Y(mc * i + md * 7));
          ctx.stroke();
        }
        ctx.strokeStyle = hexAlpha(P.e2, 0.24);
        for (let j = -6; j <= 6; j++) {
          ctx.beginPath();
          ctx.moveTo(X(ma * -7 + mb * j), Y(mc * -7 + md * j));
          ctx.lineTo(X(ma * 7 + mb * j), Y(mc * 7 + md * j));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Axes
      ctx.strokeStyle = P.axis;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

      // Axis ticks
      ctx.font = `500 11px ${MONO}`;
      ctx.fillStyle = P.faint;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = -4; i <= 4; i++) {
        if (i === 0) continue;
        ctx.fillText(String(i).replace('-', '−'), X(i), cy + 5);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i).replace('-', '−'), cx - 6, Y(i));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
      }

      // Original unit square ghost
      if (showArea) {
        ctx.save();
        ctx.strokeStyle = hexAlpha(P.axis, 0.45);
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.strokeRect(X(0), Y(1), sc, sc);
        ctx.restore();

        // Transformed unit square parallelogram
        const curDet = ma * md - mb * mc;
        const fillCol = curDet >= 0 ? P.detPos : P.detNeg;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(ma), Y(mc));
        ctx.lineTo(X(ma + mb), Y(mc + md));
        ctx.lineTo(X(mb), Y(md));
        ctx.closePath();
        ctx.fillStyle = hexAlpha(fillCol, 0.16);
        ctx.fill();
        // Hatch when det < 0 so orientation flip never relies on colour alone
        if (curDet < -1e-5) {
          ctx.clip();
          ctx.strokeStyle = hexAlpha(fillCol, 0.42);
          ctx.lineWidth = 1;
          for (let k = -w - h; k < w + h; k += 8) {
            ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h, h); ctx.stroke();
          }
        }
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(ma), Y(mc));
        ctx.lineTo(X(ma + mb), Y(mc + md));
        ctx.lineTo(X(mb), Y(md));
        ctx.closePath();
        ctx.strokeStyle = hexAlpha(fillCol, 0.8);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // Eigenlines of target matrix A
      const eig = computeEigen(a, b, c, d);
      if (showEigen && (eig.kind === 'real2' || eig.kind === 'defective')) {
        ctx.save();
        ctx.strokeStyle = P.eigen;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        eig.vecs.forEach(([ex, ey]) => {
          ctx.beginPath();
          ctx.moveTo(X(-ex * 9), Y(-ey * 9));
          ctx.lineTo(X(ex * 9), Y(ey * 9));
          ctx.stroke();
        });
        ctx.setLineDash([]);
        // Show unit eigenvector ticks & scaled images when t close to 1
        eig.vecs.forEach(([ex, ey], i) => {
          const lam = i === 0 ? eig.l1 : eig.l2;
          const [px, py] = [X(ex * lam), Y(ey * lam)];
          if (Math.abs(lam) > 0.05 && Math.abs(lam) <= R + 0.5) {
            ctx.beginPath();
            ctx.arc(px, py, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = P.eigen;
            ctx.fill();
          }
          const lx = X(ex * Math.min(3.3, Math.max(1.8, Math.abs(lam) + 0.4)));
          const ly = Y(ey * Math.min(3.3, Math.max(1.8, Math.abs(lam) + 0.4)));
          if (lx > 28 && lx < w - 28 && ly > 18 && ly < h - 18) {
            drawLabel(ctx, `λ${i + 1}=${fmt(lam)}`, lx + 6, ly - 8, P.eigen, 12, 'left', true);
          }
        });
        ctx.restore();
      }

      // Ghost original e1, e2 (35% alpha)
      drawArrow(ctx, X(0), Y(0), X(1), Y(0), P.e1, 2, 8, 0.35);
      drawArrow(ctx, X(0), Y(0), X(0), Y(1), P.e2, 2, 8, 0.35);
      drawLabel(ctx, 'e₁', X(1) + 4, Y(0) + 13, hexAlpha(P.e1, 0.65), 12);
      drawLabel(ctx, 'e₂', X(0) - 16, Y(1) - 4, hexAlpha(P.e2, 0.65), 12);

      // Test vector v -> Av
      if (showTest) {
        const avx = ma * vx + mb * vy, avy = mc * vx + md * vy;
        const cross = Math.abs(vx * (a * vx + b * vy) - vy * (c * vx + d * vy));
        const isAligned = Math.hypot(vx, vy) > 0.15 && cross < 0.09 * Math.hypot(vx, vy) * Math.max(0.5, Math.hypot(a * vx + b * vy, c * vx + d * vy));
        const vc = isAligned ? P.eigen : P.ink;
        drawArrow(ctx, X(0), Y(0), X(vx), Y(vy), vc, 1.7, 7, 0.48, [4, 3]);
        drawArrow(ctx, X(0), Y(0), X(avx), Y(avy), vc, 2.2, 8, 0.92);
        drawHandle(ctx, X(vx), Y(vy), vc, dragging === 'v');
        drawLabel(ctx, isAligned ? L('v (eigen!)', 'v (特征向量!)') : 'v', X(vx) + 9, Y(vy) - 9, vc, 12);
        if (Math.hypot(avx - vx, avy - vy) > 0.18) {
          drawLabel(ctx, 'Av', X(avx) + 9, Y(avy) + 10, vc, 12);
        }
      }

      // Solid transformed Ae1, Ae2
      drawArrow(ctx, X(0), Y(0), X(ma), Y(mc), P.e1, 2.8, 10, 1);
      drawArrow(ctx, X(0), Y(0), X(mb), Y(md), P.e2, 2.8, 10, 1);
      if (t > 0.98) {
        drawHandle(ctx, X(a), Y(c), P.e1, dragging === 'e1');
        drawHandle(ctx, X(b), Y(d), P.e2, dragging === 'e2');
      }
      drawLabel(ctx, t > 0.98 ? 'Ae₁' : 'e₁(t)', X(ma) + 9, Y(mc) - 10, P.e1, 13.5);
      drawLabel(ctx, t > 0.98 ? 'Ae₂' : 'e₂(t)', X(mb) + 9, Y(md) - 10, P.e2, 13.5);
    });

    function updateReadouts() {
      const eig = computeEigen(a, b, c, d);
      const detCls = eig.det > 1e-5 ? 'is-pos' : eig.det < -1e-5 ? 'is-neg' : 'is-warn';
      const detNote = eig.det > 1e-5
        ? L('preserves orientation', '保定向')
        : eig.det < -1e-5
          ? L('reverses orientation', '反定向（翻转）')
          : L('singular (collapses area)', '奇异（面积坍缩为 0）');
      const rank = Math.abs(eig.det) > 1e-5 ? 2 : (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > 1e-5 ? 1 : 0);
      const poly = `λ² ${fmtSign(-eig.tr)}λ ${fmtSign(eig.det)} = 0`;
      let eigTxt = '', eigCls = 'is-eigen', diagTxt = '';
      if (eig.kind === 'scalar') {
        eigTxt = L(`λ = ${fmt(eig.l1)} (all v ≠ 0)`, `λ = ${fmt(eig.l1)}（所有 v ≠ 0）`);
        diagTxt = L('Diagonalisable (scalar matrix)', '可对角化（数量矩阵）');
      } else if (eig.kind === 'real2') {
        eigTxt = `λ₁ = ${fmt(eig.l1)}, λ₂ = ${fmt(eig.l2)}`;
        diagTxt = L('Diagonalisable over ℝ (2 distinct λ)', '在 ℝ 上可对角化（2 个不同实特征值）');
      } else if (eig.kind === 'defective') {
        eigTxt = L(`λ = ${fmt(eig.l1)} (repeated)`, `λ = ${fmt(eig.l1)}（重根）`);
        diagTxt = L('NOT diagonalisable (1D eigenspace)', '不可对角化（特征空间仅 1 维）');
        eigCls = 'is-warn';
      } else {
        eigTxt = `${fmt(eig.re)} ± ${fmt(eig.im)}i`;
        diagTxt = L(
          `No real eigenlines (rotates ±${fmt(eig.ang, 1)}°, scale ${fmt(eig.mod)})`,
          `无实特征线（旋转 ±${fmt(eig.ang, 1)}°，缩放 ${fmt(eig.mod)}）`
        );
        eigCls = '';
      }
      roEl.innerHTML = `
        <div class="ro-box"><span class="ro-lbl">${L('Determinant (det A)', '行列式 (det A)')}</span><span class="ro-val ${detCls}">${fmt(eig.det, 3)}</span><span class="ctrl-hint">${detNote}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Trace &amp; Rank', '迹与秩')}</span><span class="ro-val">tr = ${fmt(eig.tr)} · ${L('rank', '秩')} ${rank}</span><span class="ctrl-hint">${rank === 2 ? L('Invertible (det ≠ 0)', '可逆 (det ≠ 0)') : `${L('nullity', '零度')} = ${2 - rank}`}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Char. polynomial', '特征多项式')}</span><span class="ro-val is-serif">${poly}</span><span class="ctrl-hint">Δ = ${fmt(eig.disc)}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Eigenvalues', '特征值')}</span><span class="ro-val ${eigCls}">${eigTxt}</span><span class="ctrl-hint">${diagTxt}</span></div>`;
    }

    function syncStaticLang() {
      host.querySelector('[data-m-hint]').textContent = L('Drag Ae₁, Ae₂, or test vector v · double-click sliders to reset', '拖拽 Ae₁、Ae₂ 或测试向量 v · 双击滑块重置');
      host.querySelector('[data-m-leg]').innerHTML = `
        <span class="leg-item"><span class="leg-sw" style="background:var(--cv-e1)"></span>e₁ → Ae₁</span>
        <span class="leg-item"><span class="leg-sw" style="background:var(--cv-e2)"></span>e₂ → Ae₂</span>
        <span class="leg-item"><span class="leg-sq" style="color:var(--cv-det-pos);background:color-mix(in srgb, var(--cv-det-pos) 18%, transparent)"></span>det &gt; 0</span>
        <span class="leg-item"><span class="leg-sq" style="color:var(--cv-det-neg);background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--cv-det-neg) 26%,transparent) 0 2px,transparent 2px 4px)"></span>${L('det &lt; 0 (flipped)', 'det &lt; 0（反定向）')}</span>
        <span class="leg-item"><span class="leg-dash" style="color:var(--cv-eigen)"></span>${L('Eigenlines', '特征线')}</span>`;
      host.querySelector('[data-ml="pre"]').textContent = L('Exam Presets', '考题预设');
      host.querySelector('[data-ml="ent"]').innerHTML = isZh()
        ? '矩阵元素 A = [[a, b], [c, d]] <span class="ctrl-hint">双击重置</span>'
        : 'Matrix entries A = [[a, b], [c, d]] <span class="ctrl-hint">dbl-click resets</span>';
      host.querySelector('[data-ml="lay"]').textContent = L('Display layers', '显示图层');
      host.querySelector('[data-mct="grid"]').textContent = L('Warped grid', '变形网格');
      host.querySelector('[data-mct="area"]').textContent = L('Unit square area', '单位正方形面积');
      host.querySelector('[data-mct="eigen"]').textContent = L('Eigenlines', '特征线');
      host.querySelector('[data-mct="test"]').textContent = L('Test vector v → Av', '测试向量 v → Av');
      playBtn.textContent = animId ? L('Stop', '停止') : L('Animate 0 → 1', '动画 0 → 1');
      resetBtn.textContent = L('Reset', '重置');
      presetRow.querySelectorAll('.chip').forEach((ch, idx) => {
        ch.textContent = isZh() ? PRESETS[idx].zh : PRESETS[idx].name;
      });
      markPreset(activePresetId);
      updateReadouts();
    }

    function update() { syncInputs(); updateReadouts(); draw(); }

    function stopAnim() { if (animId) { cancelAnimationFrame(animId); animId = 0; playBtn.textContent = L('Animate 0 → 1', '动画 0 → 1'); } }
    function animateTo1() {
      stopAnim();
      t = 0;
      const start = performance.now(), dur = 750;
      playBtn.textContent = L('Stop', '停止');
      const step = now => {
        const u = Math.min(1, (now - start) / dur);
        t = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        sl.t.value = t.toFixed(2);
        mv.t.textContent = t.toFixed(2);
        draw();
        if (u < 1) animId = requestAnimationFrame(step);
        else { t = 1; sl.t.value = '1'; mv.t.textContent = '1.00'; animId = 0; playBtn.textContent = L('Animate 0 → 1', '动画 0 → 1'); draw(); }
      };
      animId = requestAnimationFrame(step);
    }

    ['a', 'b', 'c', 'd'].forEach(k => {
      const def = k === 'a' || k === 'd' ? 1 : 0;
      const apply = val => {
        stopAnim();
        if (k === 'a') a = val; else if (k === 'b') b = val; else if (k === 'c') c = val; else d = val;
        t = 1; sl.t.value = '1';
        markPreset('');
        trackLab('matrix-2d');
        update();
      };
      sl[k].addEventListener('input', () => apply(parseFloat(sl[k].value)));
      bindDblClickReset(sl[k], def, apply);
    });
    sl.t.addEventListener('input', () => { stopAnim(); t = parseFloat(sl.t.value); mv.t.textContent = t.toFixed(2); trackLab('matrix-2d'); draw(); });
    bindDblClickReset(sl.t, 1, v => { stopAnim(); t = v; mv.t.textContent = '1.00'; draw(); });
    playBtn.addEventListener('click', () => {
      trackLab('matrix-2d', 'anim');
      if (animId) { stopAnim(); return; }
      if (reducedMotion()) { t = t > 0.5 ? 0 : 1; sl.t.value = String(t); mv.t.textContent = t.toFixed(2); draw(); return; }
      animateTo1();
    });
    resetBtn.addEventListener('click', () => {
      stopAnim();
      a = 1.5; b = 0.5; c = 0.5; d = 1.5; t = 1; vx = 1.25; vy = -0.75;
      sl.t.value = '1'; markPreset('sym'); trackLab('matrix-2d', 'reset'); update();
    });
    host.querySelectorAll('[data-mc]').forEach(cb => cb.addEventListener('change', () => {
      const k = cb.dataset.mc;
      if (k === 'grid') showGrid = cb.checked;
      else if (k === 'area') showArea = cb.checked;
      else if (k === 'eigen') showEigen = cb.checked;
      else if (k === 'test') showTest = cb.checked;
      draw();
    }));

    // Pointer dragging for Ae1, Ae2, v
    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const pts = [];
      if (t > 0.98) {
        pts.push(['e1', ...toPx(a, c, r.width, r.height)], ['e2', ...toPx(b, d, r.width, r.height)]);
      }
      if (showTest) pts.push(['v', ...toPx(vx, vy, r.width, r.height)]);
      let best = null, bd = 26;
      for (const [k, hx, hy] of pts) {
        const dist = Math.hypot(px - hx, py - hy);
        if (dist < bd) { bd = dist; best = k; }
      }
      if (best) {
        dragging = best;
        trackLab('matrix-2d');
        canvas.classList.add('is-dragging');
        canvas.setPointerCapture(e.pointerId);
        stopAnim();
        draw();
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      const r = canvas.getBoundingClientRect();
      let [wx, wy] = toWorld(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      const snap = x => Math.max(-3, Math.min(3, Math.round(x * 20) / 20));
      wx = snap(wx); wy = snap(wy);
      if (Math.abs(wx - Math.round(wx)) < 0.06) wx = Math.round(wx);
      if (Math.abs(wy - Math.round(wy)) < 0.06) wy = Math.round(wy);
      if (dragging === 'e1') { a = wx; c = wy; markPreset(''); }
      else if (dragging === 'e2') { b = wx; d = wy; markPreset(''); }
      else if (dragging === 'v') { vx = wx; vy = wy; }
      update();
    });
    const endDrag = () => { if (dragging) { dragging = null; canvas.classList.remove('is-dragging'); draw(); } };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    syncStaticLang();
    langSyncers.push(syncStaticLang);
    update();
  })();

  // =========================================================================
  // Exact BigInt Rational Fraction helper (for LA-2 RREF)
  // =========================================================================
  const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a || 1n; };
  class Frac {
    constructor(n, d = 1n) {
      n = BigInt(n); d = BigInt(d);
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) { n = -n; d = -d; }
      const g = bgcd(n, d);
      this.n = n / g; this.d = d / g;
    }
    static parse(s) {
      const t = String(s).trim().replace(/−/g, '-');
      if (!t) return new Frac(0);
      if (/^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(t)) {
        const [p, q] = t.split('/').map(x => BigInt(x.trim()));
        if (q === 0n) throw new Error('Zero denominator');
        return new Frac(p, q);
      }
      if (/^[+-]?\d+$/.test(t)) return new Frac(BigInt(t), 1n);
      if (/^[+-]?\d*\.\d+$/.test(t)) {
        const neg = t.startsWith('-');
        const clean = t.replace(/^[+-]/, '');
        const [ip, fp] = clean.split('.');
        const scale = 10n ** BigInt(fp.length);
        const num = BigInt(ip || '0') * scale + BigInt(fp);
        return new Frac(neg ? -num : num, scale);
      }
      throw new Error('Bad number: ' + t);
    }
    isZero() { return this.n === 0n; }
    isOne() { return this.n === 1n && this.d === 1n; }
    isNeg() { return this.n < 0n; }
    eq(o) { return this.n === o.n && this.d === o.d; }
    neg() { return new Frac(-this.n, this.d); }
    abs() { return new Frac(this.n < 0n ? -this.n : this.n, this.d); }
    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) { return new Frac(this.n * o.d, this.d * o.n); }
    inv() { return new Frac(this.d, this.n); }
    toPlain() { return this.d === 1n ? String(this.n).replace('-', '−') : `${String(this.n).replace('-', '−')}/${this.d}`; }
    toHtml() {
      if (this.d === 1n) return String(this.n).replace('-', '−');
      const sign = this.n < 0n ? '−' : '';
      const an = this.n < 0n ? -this.n : this.n;
      return `${sign}<span class="efrac"><span class="en">${an}</span><span class="ed">${this.d}</span></span>`;
    }
  }

  function computeRrefSteps(rawMat, augmented) {
    const clone = m => m.map(r => r.map(x => new Frac(x.n, x.d)));
    const m = rawMat.length, cols = rawMat[0].length;
    const varCols = augmented ? cols - 1 : cols;
    const M = clone(rawMat);
    const steps = [{
      mat: clone(M), opHtml: 'Initial matrix', opHtmlZh: '初始矩阵', opPlain: 'Initial matrix',
      why: augmented ? `Augmented system [A | b] with ${m} equations and ${varCols} unknowns.` : `${m}×${cols} matrix A.`,
      whyZh: augmented ? `增广矩阵 [A | b]：共 ${m} 个方程、${varCols} 个未知数。` : `${m}×${cols} 系数矩阵 A。`,
      pivot: null, changed: new Set(), pivots: []
    }];
    const pivots = [];
    let pr = 0;
    for (let pc = 0; pc < varCols && pr < m; pc++) {
      // Find first nonzero in column pc at or below pr (prefer ±1 for cleaner textbook steps)
      let found = -1;
      for (let r = pr; r < m; r++) {
        if (!M[r][pc].isZero()) {
          if (found === -1 || (M[r][pc].abs().isOne() && !M[found][pc].abs().isOne())) found = r;
        }
      }
      if (found === -1) continue;
      if (found !== pr) {
        [M[pr], M[found]] = [M[found], M[pr]];
        const ch = new Set();
        for (let c = 0; c < cols; c++) { ch.add(`${pr},${c}`); ch.add(`${found},${c}`); }
        steps.push({
          mat: clone(M),
          opHtml: `R<sub>${pr + 1}</sub> ↔ R<sub>${found + 1}</sub>`,
          opPlain: `R${pr + 1} <-> R${found + 1}`,
          why: `Move a non-zero pivot into row ${pr + 1}, column ${pc + 1}.`,
          whyZh: `将非零主元换至第 ${pr + 1} 行、第 ${pc + 1} 列。`,
          pivot: [pr, pc], changed: ch, pivots: pivots.slice()
        });
      }
      const pv = M[pr][pc];
      if (!pv.isOne()) {
        const k = pv.inv();
        const ch = new Set();
        for (let c = 0; c < cols; c++) {
          const nv = M[pr][c].mul(k);
          if (!nv.eq(M[pr][c])) ch.add(`${pr},${c}`);
          M[pr][c] = nv;
        }
        steps.push({
          mat: clone(M),
          opHtml: `R<sub>${pr + 1}</sub> ← ${k.toHtml()} · R<sub>${pr + 1}</sub>`,
          opPlain: `R${pr + 1} <- (${k.toPlain()}) * R${pr + 1}`,
          why: `Scale pivot entry to 1 (leading 1 in column ${pc + 1}).`,
          whyZh: `将第 ${pc + 1} 列主元缩放为首 1。`,
          pivot: [pr, pc], changed: ch, pivots: [...pivots, [pr, pc]]
        });
      }
      pivots.push([pr, pc]);
      for (let r = 0; r < m; r++) {
        if (r === pr || M[r][pc].isZero()) continue;
        const factor = M[r][pc];
        const ch = new Set();
        for (let c = 0; c < cols; c++) {
          const nv = M[r][c].sub(factor.mul(M[pr][c]));
          if (!nv.eq(M[r][c])) ch.add(`${r},${c}`);
          M[r][c] = nv;
        }
        const opSign = factor.isNeg() ? '+' : '−';
        const af = factor.abs();
        const fHtml = af.isOne() ? '' : af.toHtml() + ' ';
        const fPlain = af.isOne() ? '' : af.toPlain() + ' ';
        steps.push({
          mat: clone(M),
          opHtml: `R<sub>${r + 1}</sub> ← R<sub>${r + 1}</sub> ${opSign} ${fHtml}R<sub>${pr + 1}</sub>`,
          opPlain: `R${r + 1} <- R${r + 1} ${opSign === '+' ? '+' : '-'} ${fPlain}R${pr + 1}`,
          why: `Eliminate column ${pc + 1} entry in row ${r + 1} using pivot in row ${pr + 1}.`,
          whyZh: `用第 ${pr + 1} 行主元消去第 ${r + 1} 行第 ${pc + 1} 列元素。`,
          pivot: [pr, pc], changed: ch, pivots: pivots.slice()
        });
      }
      pr++;
    }
    return {steps, pivots, varCols};
  }

  // =========================================================================
  // LA-2: Step-by-Step Gaussian Elimination (RREF) Explorer
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-rref-stepper');
    if (!host) return;
    const PRESETS = [
      {id: 'uniq', name: 'Unique (3×4)', zh: '唯一解 (3×4)', aug: true, rows: [['1', '2', '-1', '3'], ['2', '5', '1', '11'], ['-1', '1', '4', '8']]},
      {id: 'free1', name: '1 free variable', zh: '1 个自由变量', aug: true, rows: [['1', '2', '-1', '3'], ['2', '4', '1', '9'], ['3', '6', '0', '12']]},
      {id: 'free2', name: '2 free variables', zh: '2 个自由变量', aug: true, rows: [['1', '-2', '3', '4'], ['2', '-4', '6', '8'], ['-1', '2', '-3', '-4']]},
      {id: 'incon', name: 'Inconsistent', zh: '无解（不相容）', aug: true, rows: [['1', '1', '2', '4'], ['2', '-1', '1', '5'], ['3', '0', '3', '12']]},
      {id: 'frac', name: 'Exact fractions', zh: '精确分数', aug: true, rows: [['2', '3', '-1', '5'], ['4', '1', '2', '3'], ['-2', '2', '3', '1']]},
      {id: 'inv3', name: 'Invertible 3×3', zh: '可逆 3×3', aug: false, rows: [['1', '0', '2'], ['2', '-1', '3'], ['4', '1', '8']]},
      {id: 'rk2', name: 'Rank-2 (3×3)', zh: '秩为 2 (3×3)', aug: false, rows: [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']]},
    ];
    let curPreset = PRESETS[0];
    let augmented = curPreset.aug;
    let rawRows = curPreset.rows.map(r => r.slice());
    let trace = null, stepIdx = 0, playTimer = 0;

    host.innerHTML = `
      <div class="lab-grid">
        <div class="lab-stage-col">
          <div class="rref-plate">
            <div class="rref-op-banner">
              <div>
                <div class="rref-step-count" data-r-count></div>
                <div class="rref-op-formula" data-r-op></div>
              </div>
              <div class="rref-op-why" data-r-why></div>
            </div>
            <div class="rref-scroll"><div class="rref-matrix-wrap" data-r-mat></div></div>
            <div class="btn-row">
              <button type="button" class="lab-btn" data-r-nav="first" aria-label="First step">⏮ Start</button>
              <button type="button" class="lab-btn" data-r-nav="prev" aria-label="Previous step">← Prev</button>
              <button type="button" class="lab-btn primary" data-r-nav="next" aria-label="Next step">Next →</button>
              <button type="button" class="lab-btn" data-r-nav="play">Auto-step</button>
              <button type="button" class="lab-btn" data-r-nav="last">Jump to RREF ⏭</button>
            </div>
            <div class="rref-timeline" data-r-tl role="tablist" aria-label="Elimination steps"></div>
            <div class="rref-solution-box" data-r-sol></div>
          </div>
          <div class="readouts" data-r-ro></div>
        </div>
        <div class="lab-ctrl">
          <div class="ctrl-group">
            <span class="ctrl-lbl">Exam-style systems</span>
            <div class="chip-row" data-r-presets></div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Matrix mode</span>
            <div class="chip-row">
              <button type="button" class="chip" data-r-mode="aug">Augmented [A | b] (3×4)</button>
              <button type="button" class="chip" data-r-mode="coef">Coefficient A (3×3)</button>
            </div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Edit entries <span class="ctrl-hint">integers or fractions like -3/2</span></span>
            <div class="rref-edit-grid" data-r-edit></div>
            <div class="btn-row">
              <button type="button" class="lab-btn primary" data-r-apply>Compute steps</button>
              <button type="button" class="lab-btn" data-r-copy>Copy RREF</button>
            </div>
            <div class="ctrl-hint" data-r-err style="color:var(--mistake-ink)" role="alert"></div>
          </div>
        </div>
      </div>`;

    const presetRow = host.querySelector('[data-r-presets]');
    const editEl = host.querySelector('[data-r-edit]');
    const errEl = host.querySelector('[data-r-err]');
    const countEl = host.querySelector('[data-r-count]');
    const opEl = host.querySelector('[data-r-op]');
    const whyEl = host.querySelector('[data-r-why]');
    const matEl = host.querySelector('[data-r-mat]');
    const tlEl = host.querySelector('[data-r-tl]');
    const solEl = host.querySelector('[data-r-sol]');
    const roEl = host.querySelector('[data-r-ro]');
    const modeBtns = [...host.querySelectorAll('[data-r-mode]')];
    const playBtn = host.querySelector('[data-r-nav="play"]');

    const stopPlay = () => { if (playTimer) { clearInterval(playTimer); playTimer = 0; playBtn.textContent = L('Auto-step', '自动演示'); } };

    function renderEditor() {
      const cols = augmented ? 4 : 3;
      editEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      editEl.innerHTML = '';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < cols; c++) {
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.inputMode = 'text';
          inp.value = (rawRows[r] && rawRows[r][c] !== undefined) ? rawRows[r][c] : '0';
          inp.setAttribute('aria-label', augmented && c === cols - 1 ? `b${r + 1}` : `Row ${r + 1} col ${c + 1}`);
          if (augmented && c === cols - 1) inp.style.borderLeft = '2px dashed var(--cv-axis)';
          inp.dataset.r = String(r); inp.dataset.c = String(c);
          editEl.appendChild(inp);
        }
      }
      modeBtns.forEach(b => b.classList.toggle('on', (b.dataset.rMode === 'aug') === augmented));
    }

    function solveSummary() {
      const finalM = trace.steps[trace.steps.length - 1].mat;
      const m = finalM.length, n = trace.varCols;
      const pivColSet = new Set(trace.pivots.map(p => p[1]));
      const freeCols = [];
      for (let c = 0; c < n; c++) if (!pivColSet.has(c)) freeCols.push(c);
      const rank = trace.pivots.length, nullity = n - rank;
      let badRow = -1;
      if (augmented) {
        for (let r = 0; r < m; r++) {
          const allZero = finalM[r].slice(0, n).every(x => x.isZero());
          if (allZero && !finalM[r][n].isZero()) { badRow = r; break; }
        }
      }
      const params = ['t', 's', 'u', 'v'];
      let solHtml = '', solPlain = '';
      if (!augmented) {
        solHtml = isZh()
          ? `<strong>A 的最终 RREF：</strong>rank(<em>A</em>) = ${rank}，nullity(<em>A</em>) = ${nullity}。${rank === n ? '所有列均为主元列 ⇒ <strong>可逆</strong>（ker <em>A</em> = {0}）。' : `自由列：${freeCols.map(c => `x<sub>${c + 1}</sub>`).join('、')} ⇒ <strong>奇异</strong>（dim ker <em>A</em> = ${nullity}）。`}`
          : `<strong>Final RREF of A:</strong> rank(<em>A</em>) = ${rank}, nullity(<em>A</em>) = ${nullity}. ${rank === n ? 'All columns are pivots ⇒ <strong>invertible</strong> (ker <em>A</em> = {0}).' : `Free column${freeCols.length > 1 ? 's' : ''}: ${freeCols.map(c => `x<sub>${c + 1}</sub>`).join(', ')} ⇒ <strong>singular</strong> (dim ker <em>A</em> = ${nullity}).`}`;
        solPlain = `rank(A)=${rank}, nullity(A)=${nullity}`;
      } else if (badRow >= 0) {
        const cVal = finalM[badRow][n].toHtml();
        solHtml = isZh()
          ? `<strong>不相容方程组（无解）：</strong>第 ${badRow + 1} 行化简为 <code>0 = ${cVal}</code>，产生矛盾。`
          : `<strong>Inconsistent system (no solutions):</strong> row ${badRow + 1} reduces to <code>0 = ${cVal}</code>, a contradiction.`;
        solPlain = `Inconsistent: 0 = ${finalM[badRow][n].toPlain()}`;
      } else if (freeCols.length === 0) {
        const vals = Array.from({length: n}, (_, i) => {
          const pr = trace.pivots.find(p => p[1] === i)[0];
          return `<em>x</em><sub>${i + 1}</sub> = ${finalM[pr][n].toHtml()}`;
        });
        const pv = Array.from({length: n}, (_, i) => finalM[trace.pivots.find(p => p[1] === i)[0]][n].toPlain());
        solHtml = `<strong>${L('Unique solution:', '唯一解：')}</strong> ${vals.join(',&ensp;')}.`;
        solPlain = `Unique solution: (${pv.join(', ')})`;
      } else {
        const eqs = [];
        for (let c = 0; c < n; c++) {
          const fi = freeCols.indexOf(c);
          if (fi >= 0) { eqs.push(`<em>x</em><sub>${c + 1}</sub> = ${params[fi]}`); continue; }
          const pr = trace.pivots.find(p => p[1] === c)[0];
          const terms = [];
          const rhs = finalM[pr][n];
          if (!rhs.isZero()) terms.push(rhs.toHtml());
          freeCols.forEach((fc, k) => {
            const coef = finalM[pr][fc].neg();
            if (coef.isZero()) return;
            const p = params[k];
            const ac = coef.abs();
            const mag = ac.isOne() ? p : `${ac.toHtml()}${p}`;
            if (!terms.length) terms.push(coef.isNeg() ? `−${mag}` : mag);
            else terms.push(coef.isNeg() ? ` − ${mag}` : ` + ${mag}`);
          });
          eqs.push(`<em>x</em><sub>${c + 1}</sub> = ${terms.length ? terms.join('') : '0'}`);
        }
        solHtml = isZh()
          ? `<strong>无穷多解</strong>（${freeCols.length} 个自由参数：${freeCols.map((_, k) => `<em>${params[k]}</em>`).join(', ')} ∈ ℝ）：<br>${eqs.join(',&ensp;')}`
          : `<strong>Infinitely many solutions</strong> (${freeCols.length} free parameter${freeCols.length > 1 ? 's' : ''}: ${freeCols.map((_, k) => `<em>${params[k]}</em>`).join(', ')} ∈ ℝ):<br>${eqs.join(',&ensp;')}.`;
        solPlain = `Infinite solutions (${freeCols.length} free): rank=${rank}, nullity=${nullity}`;
      }
      return {rank, nullity, n, badRow, pivColSet, freeCols, solHtml, solPlain};
    }

    function renderStep(animateFlash) {
      const st = trace.steps[stepIdx];
      const total = trace.steps.length;
      const isFinal = stepIdx === total - 1;
      const info = solveSummary();
      countEl.textContent = isZh()
        ? `第 ${stepIdx} / ${total - 1} 步${isFinal ? ' · 最简行阶梯形' : ''}`
        : `Step ${stepIdx} / ${total - 1}${isFinal ? ' · RREF' : ''}`;
      opEl.innerHTML = (isZh() && st.opHtmlZh) ? st.opHtmlZh : st.opHtml;
      whyEl.textContent = (isZh() && st.whyZh) ? st.whyZh : st.why;

      const cols = st.mat[0].length;
      const pivNow = new Set(st.pivots.map(([r, c]) => `${r},${c}`));
      const tagsHtml = Array.from({length: cols}, (_, c) => {
        if (augmented && c === cols - 1) return `<span class="rref-col-tag is-rhs">b</span>`;
        if (isFinal) {
          const isP = info.pivColSet.has(c);
          return `<span class="rref-col-tag ${isP ? 'is-pivot' : 'is-free'}">x${c + 1} ${isP ? L('piv', '主元') : L('free', '自由')}</span>`;
        }
        return `<span class="rref-col-tag">x${c + 1}</span>`;
      }).join('');

      let cellsHtml = '';
      for (let r = 0; r < st.mat.length; r++) {
        const isBad = isFinal && r === info.badRow;
        for (let c = 0; c < cols; c++) {
          const cls = ['rref-cell'];
          if (augmented && c === cols - 1) cls.push('is-aug');
          if (pivNow.has(`${r},${c}`) || (st.pivot && st.pivot[0] === r && st.pivot[1] === c)) cls.push('is-pivot');
          if (animateFlash && st.changed.has(`${r},${c}`)) cls.push('is-changed');
          if (isBad) cls.push('is-bad-row');
          cellsHtml += `<span class="${cls.join(' ')}">${st.mat[r][c].toHtml()}</span>`;
        }
      }
      matEl.innerHTML = `
        <div class="rref-col-tags" style="grid-template-columns:repeat(${cols},auto)">${tagsHtml}</div>
        <div class="rref-bracket" style="grid-template-columns:repeat(${cols},auto)">${cellsHtml}</div>`;

      tlEl.innerHTML = trace.steps.map((_, i) =>
        `<button type="button" class="rref-dot${i === stepIdx ? ' on' : ''}" data-ri="${i}" role="tab" aria-selected="${i === stepIdx}">${i === 0 ? '0' : i === total - 1 ? '★' : i}</button>`
      ).join('');
      tlEl.querySelectorAll('[data-ri]').forEach(b => b.addEventListener('click', () => {
        stopPlay(); stepIdx = parseInt(b.dataset.ri, 10); renderStep(true);
      }));

      host.querySelector('[data-r-nav="first"]').disabled = stepIdx === 0;
      host.querySelector('[data-r-nav="prev"]').disabled = stepIdx === 0;
      host.querySelector('[data-r-nav="next"]').disabled = isFinal;
      host.querySelector('[data-r-nav="last"]').disabled = isFinal;

      solEl.className = 'rref-solution-box' + (info.badRow >= 0 ? ' is-inconsistent' : '');
      solEl.innerHTML = isFinal ? info.solHtml : `<span class="ctrl-hint">${L(`Preview at RREF (step ${total - 1}):`, `最终 RREF 预览（第 ${total - 1} 步）：`)}</span> ${info.solHtml}`;

      roEl.innerHTML = `
        <div class="ro-box"><span class="ro-lbl">${L('rank(A)', '秩 rank(A)')}</span><span class="ro-val is-pos">${info.rank}</span><span class="ctrl-hint">${isZh() ? `${info.rank} 个主元列` : `${info.rank} pivot column${info.rank === 1 ? '' : 's'}`}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('nullity(A)', '零度 nullity(A)')}</span><span class="ro-val">${info.nullity}</span><span class="ctrl-hint">${isZh() ? `${info.nullity} 个自由变量` : `${info.nullity} free variable${info.nullity === 1 ? '' : 's'}`}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Rank–Nullity check', '秩–零度定理检验')}</span><span class="ro-val">${info.rank} + ${info.nullity} = ${info.n}</span><span class="ctrl-hint">dim(col A) + dim(ker A) = n</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Row operations', '初等行变换步数')}</span><span class="ro-val">${total - 1}</span><span class="ctrl-hint">${L('exact ℚ arithmetic', '精确 ℚ 有理数运算')}</span></div>`;
    }

    function syncRrefLang() {
      const zh = isZh();
      host.querySelector('[data-r-nav="first"]').textContent = L('⏮ Start', '⏮ 起点');
      host.querySelector('[data-r-nav="prev"]').textContent = L('← Prev', '← 上一步');
      host.querySelector('[data-r-nav="next"]').textContent = L('Next →', '下一步 →');
      playBtn.textContent = playTimer ? L('Pause', '暂停') : L('Auto-step', '自动演示');
      host.querySelector('[data-r-nav="last"]').textContent = L('Jump to RREF ⏭', '跳至 RREF ⏭');
      const lbls = host.querySelectorAll('.lab-ctrl .ctrl-lbl');
      if (lbls[0]) lbls[0].textContent = L('Exam-style systems', '考题风格方程组');
      if (lbls[1]) lbls[1].textContent = L('Matrix mode', '矩阵模式');
      if (lbls[2]) lbls[2].innerHTML = zh
        ? '编辑元素 <span class="ctrl-hint">整数或分数，如 -3/2</span>'
        : 'Edit entries <span class="ctrl-hint">integers or fractions like -3/2</span>';
      host.querySelector('[data-r-mode="aug"]').textContent = L('Augmented [A | b] (3×4)', '增广矩阵 [A | b] (3×4)');
      host.querySelector('[data-r-mode="coef"]').textContent = L('Coefficient A (3×3)', '系数矩阵 A (3×3)');
      host.querySelector('[data-r-apply]').textContent = L('Compute steps', '计算步骤');
      host.querySelector('[data-r-copy]').textContent = L('Copy RREF', '复制 RREF');
      presetRow.querySelectorAll('.chip').forEach((b, i) => { b.textContent = zh ? PRESETS[i].zh : PRESETS[i].name; });
      if (trace) renderStep(false);
    }

    function runCompute(jumpStart = true) {
      errEl.textContent = '';
      try {
        const cols = augmented ? 4 : 3;
        const parsed = [];
        for (let r = 0; r < 3; r++) {
          const row = [];
          for (let c = 0; c < cols; c++) row.push(Frac.parse(rawRows[r][c]));
          parsed.push(row);
        }
        trace = computeRrefSteps(parsed, augmented);
        stepIdx = jumpStart ? 0 : trace.steps.length - 1;
        renderStep(false);
      } catch (e) {
        errEl.textContent = e.message || 'Enter valid integers or fractions (e.g. -3/2).';
      }
    }

    PRESETS.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' on' : '');
      b.textContent = p.name;
      b.addEventListener('click', () => {
        stopPlay();
        presetRow.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
        augmented = p.aug;
        rawRows = p.rows.map(r => r.slice());
        trackLab('rref-stepper', p.id);
        renderEditor();
        runCompute(true);
      });
      presetRow.appendChild(b);
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      stopPlay();
      const nextAug = b.dataset.rMode === 'aug';
      if (nextAug === augmented) return;
      augmented = nextAug;
      rawRows = rawRows.map((r, i) => augmented ? [...r.slice(0, 3), String(i + 1)] : r.slice(0, 3));
      presetRow.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
      trackLab('rref-stepper', b.dataset.rMode);
      renderEditor();
      runCompute(true);
    }));

    host.querySelector('[data-r-apply]').addEventListener('click', () => {
      stopPlay();
      const cols = augmented ? 4 : 3;
      const next = Array.from({length: 3}, () => Array(cols).fill('0'));
      editEl.querySelectorAll('input').forEach(inp => {
        next[+inp.dataset.r][+inp.dataset.c] = inp.value.trim();
      });
      rawRows = next;
      presetRow.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
      trackLab('rref-stepper', 'apply');
      runCompute(true);
    });

    host.querySelector('[data-r-copy]').addEventListener('click', e => {
      const lines = trace.steps.map((s, i) => `Step ${i}: ${s.opPlain}\n` + s.mat.map(r => '[ ' + r.map(x => x.toPlain()).join(', ') + ' ]').join('\n'));
      copyText(lines.join('\n\n') + '\n\n' + solveSummary().solPlain, e.currentTarget, 'rref');
    });

    host.querySelectorAll('[data-r-nav]').forEach(btn => btn.addEventListener('click', () => {
      const act = btn.dataset.rNav;
      trackLab('rref-stepper');
      if (act === 'play') {
        if (playTimer) { stopPlay(); return; }
        if (stepIdx >= trace.steps.length - 1) stepIdx = 0;
        renderStep(true);
        playBtn.textContent = L('Pause', '暂停');
        playTimer = setInterval(() => {
          if (stepIdx >= trace.steps.length - 1) { stopPlay(); return; }
          stepIdx++; renderStep(true);
        }, reducedMotion() ? 1300 : 900);
        return;
      }
      stopPlay();
      if (act === 'first') stepIdx = 0;
      else if (act === 'prev' && stepIdx > 0) stepIdx--;
      else if (act === 'next' && stepIdx < trace.steps.length - 1) stepIdx++;
      else if (act === 'last') stepIdx = trace.steps.length - 1;
      renderStep(true);
    }));

    renderEditor();
    runCompute(true);
    syncRrefLang();
    langSyncers.push(syncRrefLang);
  })();

  // =========================================================================
  // LA-3: Vector Projection, Inner Product & Gram–Schmidt (2D Drag + 3D Orbit)
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-projection-gs');
    if (!host) return;
    let mode = '2d';
    let ux = 3.0, uy = 1.0, vx = 1.5, vy = 2.75;
    let showGS = true, dragging = null;

    const PRESETS_2D = [
      {id: 'acute', name: 'Acute', zh: '锐角', u: [3, 1], v: [1.5, 2.75]},
      {id: 'ortho', name: 'Orthogonal', zh: '正交', u: [2.5, 1.25], v: [-1.25, 2.5]},
      {id: 'obtuse', name: 'Obtuse (u·v < 0)', zh: '钝角 (u·v < 0)', u: [2.75, 0.75], v: [-2, 2.25]},
      {id: 'par', name: 'Parallel (C–S eq.)', zh: '共线（取等号）', u: [2, 1], v: [3, 1.5]},
      {id: '345', name: '3–4–5 basis', zh: '3–4–5 基', u: [3, 0], v: [3, 4].map(x => x * 0.75)},
    ];

    const PRESETS_3D = [
      {id: 'r3', name: 'Classic ℝ³', zh: '经典 ℝ³', vs: [[1, 1, 0], [1, 0, 1], [0, 1, 1]]},
      {id: 'skew', name: 'Skewed', zh: '斜交基', vs: [[2, 1, 0], [1, 2, 1], [0, 1, 2]]},
      {id: 'near', name: 'Near-parallel', zh: '近似共线', vs: [[2, 0.4, 0], [2, 1.2, 0.5], [0.2, 1, 1.8]]},
    ];
    let p3Idx = 0, gsStep = 3, yaw = 0.68, pitch = 0.44, lastPtr = null;

    host.innerHTML = `
      <div class="mode-tabs" role="tablist" aria-label="Projection lab dimension">
        <button type="button" class="on" role="tab" aria-selected="true" data-pm="2d">2D Drag &amp; Projection</button>
        <button type="button" role="tab" aria-selected="false" data-pm="3d">3D Gram–Schmidt (Orbit)</button>
      </div>
      <div class="lab-grid">
        <div class="lab-stage-col">
          <div class="lab-well is-square">
            <canvas id="cv-proj" aria-label="Vector projection and Gram-Schmidt canvas"></canvas>
            <span class="lab-canvas-hint" data-p-hint>Drag vector tips u and v directly on the plane</span>
          </div>
          <div class="lab-legend" data-p-leg></div>
          <div class="readouts" data-p-ro></div>
        </div>
        <div class="lab-ctrl" data-p-ctrl-2d>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Presets</span>
            <div class="chip-row" data-p-pre2></div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Vector u &amp; vector v <span class="ctrl-hint">dbl-click resets</span></span>
            <div class="sl-grid-2">
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="p-ux">uₓ</label><span class="sl-val" data-pv="ux"></span></div><div class="sl-wrap"><input id="p-ux" class="lab-slider" type="range" min="-3.5" max="3.5" step="0.05" value="${ux}"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="p-uy">uᵧ</label><span class="sl-val" data-pv="uy"></span></div><div class="sl-wrap"><input id="p-uy" class="lab-slider" type="range" min="-3.5" max="3.5" step="0.05" value="${uy}"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="p-vx">vₓ</label><span class="sl-val" data-pv="vx"></span></div><div class="sl-wrap"><input id="p-vx" class="lab-slider" type="range" min="-3.5" max="3.5" step="0.05" value="${vx}"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="p-vy">vᵧ</label><span class="sl-val" data-pv="vy"></span></div><div class="sl-wrap"><input id="p-vy" class="lab-slider" type="range" min="-3.5" max="3.5" step="0.05" value="${vy}"></div></div>
            </div>
          </div>
          <div class="ctrl-group">
            <label class="lab-check"><input type="checkbox" data-p-gs checked> Show orthonormal basis {q₁, q₂} &amp; unit circle</label>
            <div class="btn-row"><button type="button" class="lab-btn" data-p-reset>Reset</button></div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Cauchy–Schwarz ratio |u·v| / (‖u‖‖v‖) ≤ 1</span>
            <div class="cs-meter"><span data-p-csbar></span></div>
            <span class="ctrl-hint" data-p-csnote></span>
          </div>
        </div>
        <div class="lab-ctrl" data-p-ctrl-3d hidden>
          <div class="ctrl-group">
            <span class="ctrl-lbl">3D input basis {v₁, v₂, v₃}</span>
            <div class="chip-row" data-p-pre3></div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Gram–Schmidt step</span>
            <div class="chip-row" data-p-steps>
              <button type="button" class="chip" data-gs="0">0 · Raw basis</button>
              <button type="button" class="chip" data-gs="1">1 · Normalise q₁</button>
              <button type="button" class="chip" data-gs="2">2 · Orthogonalise q₂</button>
              <button type="button" class="chip on" data-gs="3">3 · Complete q₃</button>
            </div>
            <p class="ctrl-hint" data-gs-formula style="margin:.35rem 0 0;line-height:1.45"></p>
          </div>
          <div class="ctrl-group">
            <div class="btn-row"><button type="button" class="lab-btn" data-p3-reset>Reset camera</button></div>
          </div>
        </div>
      </div>`;

    const canvas = host.querySelector('#cv-proj');
    const hintEl = host.querySelector('[data-p-hint]');
    const legEl = host.querySelector('[data-p-leg]');
    const roEl = host.querySelector('[data-p-ro]');
    const ctrl2 = host.querySelector('[data-p-ctrl-2d]');
    const ctrl3 = host.querySelector('[data-p-ctrl-3d]');
    const csBar = host.querySelector('[data-p-csbar]');
    const csNote = host.querySelector('[data-p-csnote]');
    const gsForm = host.querySelector('[data-gs-formula]');
    const sl = {
      ux: host.querySelector('#p-ux'), uy: host.querySelector('#p-uy'),
      vx: host.querySelector('#p-vx'), vy: host.querySelector('#p-vy'),
    };
    const pv = Object.fromEntries(['ux', 'uy', 'vx', 'vy'].map(k => [k, host.querySelector(`[data-pv="${k}"]`)]));

    const R2 = 4.2;
    const toPx2 = (x, y, w, h) => { const s = Math.min(w, h) / (2 * R2); return [w / 2 + x * s, h / 2 - y * s]; };
    const toW2 = (px, py, w, h) => { const s = Math.min(w, h) / (2 * R2); return [(px - w / 2) / s, (h / 2 - py) / s]; };

    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const norm3 = a => Math.hypot(a[0], a[1], a[2]);
    function gs3(vs) {
      const [v1, v2, v3] = vs;
      const q1 = mul3(v1, 1 / norm3(v1));
      const p21 = mul3(q1, dot3(v2, q1));
      const u2 = sub3(v2, p21);
      const q2 = mul3(u2, 1 / norm3(u2));
      const p31 = mul3(q1, dot3(v3, q1));
      const p32 = mul3(q2, dot3(v3, q2));
      const u3 = sub3(sub3(v3, p31), p32);
      const q3 = mul3(u3, 1 / norm3(u3));
      return {v1, v2, v3, q1, p21, u2, q2, p31, p32, u3, q3};
    }

    const draw = setupCanvas(canvas, (ctx, w, h, P) => {
      ctx.fillStyle = P.well;
      ctx.fillRect(0, 0, w, h);
      if (mode === '2d') {
        const s = Math.min(w, h) / (2 * R2);
        const cx = w / 2, cy = h / 2;
        const X = x => cx + x * s, Y = y => cy - y * s;
        ctx.strokeStyle = P.minor; ctx.lineWidth = 0.6;
        for (let i = -8; i <= 8; i += 0.5) {
          if (Number.isInteger(i)) continue;
          ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
        }
        ctx.strokeStyle = P.major; ctx.lineWidth = 0.9;
        for (let i = -5; i <= 5; i++) {
          ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
        }
        ctx.strokeStyle = P.axis; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

        const uu = ux * ux + uy * uy;
        const nu = Math.sqrt(uu), nv = Math.hypot(vx, vy);
        const uv = ux * vx + uy * vy;
        if (showGS) {
          ctx.save();
          ctx.strokeStyle = hexAlpha(P.axis, 0.45);
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        if (nu > 1e-4) {
          const dx = ux / nu, dy = uy / nu;
          // Line span(u)
          ctx.save();
          ctx.strokeStyle = hexAlpha(P.e1, 0.25);
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(X(-dx * 8), Y(-dy * 8)); ctx.lineTo(X(dx * 8), Y(dy * 8)); ctx.stroke();
          ctx.restore();

          const coef = uv / uu;
          const px = coef * ux, py = coef * uy;
          const ox = vx - px, oy = vy - py;
          const no = Math.hypot(ox, oy);

          // Angle arc
          if (nv > 0.2) {
            const a1 = Math.atan2(-uy, ux), a2 = Math.atan2(-vy, vx);
            let diff = a2 - a1;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, Math.min(28, nu * s * 0.45, nv * s * 0.45), a1, a1 + diff, diff < 0);
            ctx.strokeStyle = P.muted;
            ctx.lineWidth = 1.3;
            ctx.stroke();
            const mid = a1 + diff / 2;
            drawLabel(ctx, 'θ', cx + Math.cos(mid) * 38, cy + Math.sin(mid) * 38, P.muted, 12);
            ctx.restore();
          }

          // Orthogonal right-angle 8px square marker
          if (no > 0.14 && Math.hypot(px, py) > 0.02 || no > 0.14) {
            const sq = 8;
            const tx = (uv >= 0 ? -dx : dx) * sq, ty = (uv >= 0 ? dy : -dy) * sq;
            const nx = (ox / no) * sq, ny = (-oy / no) * sq;
            const ppx = X(px), ppy = Y(py);
            ctx.save();
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(ppx + tx, ppy + ty);
            ctx.lineTo(ppx + tx + nx, ppy + ty + ny);
            ctx.lineTo(ppx + nx, ppy + ny);
            ctx.stroke();
            ctx.restore();
          }

          // Residual v_perp
          ctx.save();
          ctx.strokeStyle = P.ink;
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(X(px), Y(py)); ctx.lineTo(X(vx), Y(vy)); ctx.stroke();
          ctx.restore();
          if (no > 0.25) {
            drawLabel(ctx, 'v⊥', X((px + vx) / 2) + 10, Y((py + vy) / 2), P.ink, 12.5);
          }

          // Projection vector (teal)
          if (Math.hypot(px, py) > 0.06) {
            drawArrow(ctx, cx, cy, X(px), Y(py), P.detPos, 3.6, 10, 0.95);
            drawLabel(ctx, 'projᵤ(v)', X(px) + 6, Y(py) + 16, P.detPos, 12);
          }

          // Gram-Schmidt orthonormal basis {q1, q2}
          if (showGS) {
            drawArrow(ctx, cx, cy, X(dx), Y(dy), P.eigen, 2.2, 8, 0.9);
            drawLabel(ctx, 'q₁', X(dx) - 4, Y(dy) + 15, P.eigen, 12);
            if (no > 0.08) {
              const q2x = ox / no, q2y = oy / no;
              drawArrow(ctx, cx, cy, X(q2x), Y(q2y), P.eigen, 2.2, 8, 0.9);
              drawLabel(ctx, 'q₂', X(q2x) - 14, Y(q2y) - 8, P.eigen, 12);
            }
          }
        }
        drawArrow(ctx, cx, cy, X(ux), Y(uy), P.e1, 2.5, 9);
        drawArrow(ctx, cx, cy, X(vx), Y(vy), P.e2, 2.5, 9);
        drawHandle(ctx, X(ux), Y(uy), P.e1, dragging === 'u');
        drawHandle(ctx, X(vx), Y(vy), P.e2, dragging === 'v');
        drawLabel(ctx, 'u', X(ux) + 10, Y(uy) - 10, P.e1, 14);
        drawLabel(ctx, 'v', X(vx) + 10, Y(vy) - 10, P.e2, 14);
      } else {
        // 3D rotatable orthographic/mild-perspective projection
        const cyw = Math.cos(yaw), syw = Math.sin(yaw);
        const cpt = Math.cos(pitch), spt = Math.sin(pitch);
        const scale = Math.min(w, h) * 0.24;
        const proj = ([x, y, z]) => {
          const rx = x * cyw - y * syw;
          const ry = x * syw + y * cyw;
          const rz = z * cpt - ry * spt;
          const depth = z * spt + ry * cpt;
          const persp = 1 / (1 - depth * 0.08);
          return [w / 2 + rx * scale * persp, h / 2 - rz * scale * persp];
        };
        const O = proj([0, 0, 0]);
        // Faint floor grid (z = 0)
        ctx.strokeStyle = P.minor; ctx.lineWidth = 0.8;
        for (let i = -2; i <= 2; i++) {
          const a1 = proj([i, -2, 0]), a2 = proj([i, 2, 0]);
          ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
          const b1 = proj([-2, i, 0]), b2 = proj([2, i, 0]);
          ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
        }
        // Unit cube wireframe [0,1]^3
        const corners = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(proj);
        ctx.strokeStyle = hexAlpha(P.major, 0.9); ctx.lineWidth = 0.9;
        [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([i, j]) => {
          ctx.beginPath(); ctx.moveTo(corners[i][0], corners[i][1]); ctx.lineTo(corners[j][0], corners[j][1]); ctx.stroke();
        });
        // Axes
        [['x', [2.2, 0, 0]], ['y', [0, 2.2, 0]], ['z', [0, 0, 2.2]]].forEach(([lbl, pt]) => {
          const p = proj(pt);
          ctx.strokeStyle = P.axis; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
          drawLabel(ctx, lbl, p[0] + 6, p[1], P.faint, 12);
        });
        const g = gs3(PRESETS_3D[p3Idx].vs);
        const fade = gsStep > 0 ? 0.36 : 0.92;
        [['v₁', g.v1, P.e1], ['v₂', g.v2, P.e2], ['v₃', g.v3, P.root]].forEach(([lbl, vec, col]) => {
          const p = proj(vec);
          drawArrow(ctx, O[0], O[1], p[0], p[1], col, 2.1, 8, fade, gsStep > 0 ? [4, 3] : null);
          drawLabel(ctx, lbl, p[0] + 7, p[1] - 6, hexAlpha(col, gsStep > 0 ? 0.65 : 1), 12);
        });
        if (gsStep >= 1) {
          const p = proj(g.q1);
          drawArrow(ctx, O[0], O[1], p[0], p[1], P.e1, 3.1, 10);
          drawLabel(ctx, 'q₁', p[0] + 8, p[1] + 6, P.e1, 13.5);
        }
        if (gsStep >= 2) {
          const pp = proj(g.p21), pv2 = proj(g.v2), pq2 = proj(g.q2);
          ctx.save(); ctx.strokeStyle = P.detPos; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(pv2[0], pv2[1]); ctx.stroke(); ctx.restore();
          drawArrow(ctx, O[0], O[1], pq2[0], pq2[1], P.e2, 3.1, 10);
          drawLabel(ctx, 'q₂', pq2[0] + 8, pq2[1] - 8, P.e2, 13.5);
        }
        if (gsStep >= 3) {
          const base = [g.p31[0] + g.p32[0], g.p31[1] + g.p32[1], g.p31[2] + g.p32[2]];
          const pb = proj(base), pv3 = proj(g.v3), pq3 = proj(g.q3);
          ctx.save(); ctx.strokeStyle = P.eigen; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(pb[0], pb[1]); ctx.lineTo(pv3[0], pv3[1]); ctx.stroke(); ctx.restore();
          drawArrow(ctx, O[0], O[1], pq3[0], pq3[1], P.eigen, 3.1, 10);
          drawLabel(ctx, 'q₃', pq3[0] + 8, pq3[1] - 8, P.eigen, 13.5);
        }
      }
    });

    function update() {
      if (mode === '2d') {
        hintEl.textContent = L('Drag vector tips u and v directly on the plane', '直接在平面上拖拽向量 u 和 v 的终点');
        legEl.innerHTML = `
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-e1)"></span>u</span>
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-e2)"></span>v</span>
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-det-pos)"></span>projᵤ(v)</span>
          <span class="leg-item"><span class="leg-dash" style="color:var(--ink)"></span>v⊥ = v − projᵤ(v)</span>
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-eigen)"></span>${L('{q₁, q₂} orthonormal', '{q₁, q₂} 标准正交基')}</span>`;
        sl.ux.value = ux; sl.uy.value = uy; sl.vx.value = vx; sl.vy.value = vy;
        pv.ux.textContent = fmt(ux); pv.uy.textContent = fmt(uy);
        pv.vx.textContent = fmt(vx); pv.vy.textContent = fmt(vy);
        const uu = ux * ux + uy * uy, nu = Math.sqrt(uu), nv = Math.hypot(vx, vy);
        const uv = ux * vx + uy * vy;
        const cosT = (nu > 1e-6 && nv > 1e-6) ? Math.max(-1, Math.min(1, uv / (nu * nv))) : 0;
        const theta = Math.acos(cosT) * 180 / Math.PI;
        const ratio = Math.abs(cosT);
        csBar.style.width = (ratio * 100).toFixed(1) + '%';
        csNote.textContent = ratio > 0.996
          ? L(`|u·v| = ‖u‖‖v‖ (${fmt(ratio, 3)}) — equality! Linearly dependent.`, `|u·v| = ‖u‖‖v‖ (${fmt(ratio, 3)}) — 取等号！两向量线性相关。`)
          : ratio < 0.01
            ? L('u·v = 0 — orthogonal vectors (θ = 90°).', 'u·v = 0 — 两向量正交（夹角 θ = 90°）。')
            : L(`Ratio = ${fmt(ratio, 3)} < 1 (strict inequality).`, `比值 = ${fmt(ratio, 3)} < 1（严格不等式）。`);
        const c = uu > 1e-6 ? uv / uu : 0;
        const px = c * ux, py = c * uy, ox = vx - px, oy = vy - py, no = Math.hypot(ox, oy);
        const q1s = nu > 1e-5 ? `(${fmt(ux / nu)}, ${fmt(uy / nu)})` : '—';
        const q2s = no > 1e-4 ? `(${fmt(ox / no)}, ${fmt(oy / no)})` : L('dep.', '相关');
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">${L('Inner product u·v', '内积 u·v')}</span><span class="ro-val ${uv > 1e-4 ? 'is-pos' : uv < -1e-4 ? 'is-neg' : ''}">${fmt(uv, 3)}</span><span class="ctrl-hint">${L('θ', '夹角 θ')} = ${fmt(theta, 1)}° · cos θ = ${fmt(cosT, 3)}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Norms ‖u‖, ‖v‖', '范数 ‖u‖, ‖v‖')}</span><span class="ro-val">${fmt(nu)} , ${fmt(nv)}</span><span class="ctrl-hint">‖u‖‖v‖ = ${fmt(nu * nv)}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('projᵤ(v)', '正交投影 projᵤ(v)')}</span><span class="ro-val is-pos">(${fmt(px)}, ${fmt(py)})</span><span class="ctrl-hint">${L('scalar', '标量系数')} ${(nu > 1e-5 ? fmt(c) : '—')} · u</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('v⊥ &amp; {q₁, q₂}', '正交分量 v⊥ 与 {q₁, q₂}')}</span><span class="ro-val">(${fmt(ox)}, ${fmt(oy)})</span><span class="ctrl-hint">q₁=${q1s} · q₂=${q2s}</span></div>`;
      } else {
        hintEl.textContent = L('Drag anywhere on the plate to orbit the 3D frame', '在图板任意位置拖拽以旋转三维坐标系');
        legEl.innerHTML = `
          <span class="leg-item"><span class="leg-dash" style="color:var(--muted)"></span>${L('input {v₁, v₂, v₃}', '输入基 {v₁, v₂, v₃}')}</span>
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-e1)"></span>q₁</span>
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-e2)"></span>q₂</span>
          <span class="leg-item"><span class="leg-sw" style="background:var(--cv-eigen)"></span>q₃</span>`;
        const g = gs3(PRESETS_3D[p3Idx].vs);
        const fv = a => `(${a.map(x => fmt(x)).join(', ')})`;
        const texts = isZh() ? [
          '从 ℝ³ 中三个线性无关的向量 v₁, v₂, v₃ 出发。',
          '第 1 步：q₁ = v₁ / ‖v₁‖（沿 v₁ 方向的单位向量）。',
          '第 2 步：u₂ = v₂ − (v₂·q₁)q₁，再单位化 q₂ = u₂ / ‖u₂‖（此时 q₁·q₂ = 0）。',
          '第 3 步：u₃ = v₃ − (v₃·q₁)q₁ − (v₃·q₂)q₂，再单位化 q₃ = u₃ / ‖u₃‖（标准正交！）。'
        ] : [
          'Starting from three linearly independent vectors v₁, v₂, v₃ ∈ ℝ³.',
          'Step 1: q₁ = v₁ / ‖v₁‖ (unit vector along v₁).',
          'Step 2: u₂ = v₂ − (v₂·q₁)q₁, then q₂ = u₂ / ‖u₂‖ (now q₁·q₂ = 0).',
          'Step 3: u₃ = v₃ − (v₃·q₁)q₁ − (v₃·q₂)q₂, then q₃ = u₃ / ‖u₃‖ (orthonormal!).'
        ];
        gsForm.textContent = texts[gsStep];
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">q₁</span><span class="ro-val">${fv(g.q1)}</span><span class="ctrl-hint">‖q₁‖ = ${fmt(norm3(g.q1))}</span></div>
          <div class="ro-box"><span class="ro-lbl">q₂</span><span class="ro-val">${fv(g.q2)}</span><span class="ctrl-hint">q₁·q₂ = ${fmt(dot3(g.q1, g.q2), 4)}</span></div>
          <div class="ro-box"><span class="ro-lbl">q₃</span><span class="ro-val is-eigen">${fv(g.q3)}</span><span class="ctrl-hint">q₁·q₃ = ${fmt(dot3(g.q1, g.q3), 4)}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Orthonormality', '标准正交性检验')}</span><span class="ro-val is-pos">QᵀQ = I₃ ✓</span><span class="ctrl-hint">q₂·q₃ = ${fmt(dot3(g.q2, g.q3), 4)}</span></div>`;
      }
      draw();
    }

    function syncProjLang() {
      const zh = isZh();
      host.querySelector('[data-pm="2d"]').textContent = L('2D Drag & Projection', '2D 拖拽与投影');
      host.querySelector('[data-pm="3d"]').textContent = L('3D Gram–Schmidt (Orbit)', '3D 施密特正交化（旋转）');
      const l2 = ctrl2.querySelectorAll('.ctrl-lbl');
      if (l2[0]) l2[0].textContent = L('Presets', '预设');
      if (l2[1]) l2[1].innerHTML = zh ? '向量 u 与向量 v <span class="ctrl-hint">双击重置</span>' : 'Vector u &amp; vector v <span class="ctrl-hint">dbl-click resets</span>';
      if (l2[2]) l2[2].textContent = L('Cauchy–Schwarz ratio |u·v| / (‖u‖‖v‖) ≤ 1', '柯西–施瓦茨比值 |u·v| / (‖u‖‖v‖) ≤ 1');
      const gsLbl = host.querySelector('[data-p-gs]')?.parentElement;
      if (gsLbl && gsLbl.lastChild && gsLbl.lastChild.nodeType === 3) {
        gsLbl.lastChild.textContent = L(' Show orthonormal basis {q₁, q₂} & unit circle', ' 显示标准正交基 {q₁, q₂} 与单位圆');
      }
      host.querySelector('[data-p-reset]').textContent = L('Reset', '重置');
      const l3 = ctrl3.querySelectorAll('.ctrl-lbl');
      if (l3[0]) l3[0].textContent = L('3D input basis {v₁, v₂, v₃}', '三维输入基 {v₁, v₂, v₃}');
      if (l3[1]) l3[1].textContent = L('Gram–Schmidt step', '施密特正交化步骤');
      const gsTexts = zh
        ? ['0 · 原始基', '1 · 单位化 q₁', '2 · 正交化 q₂', '3 · 完成 q₃']
        : ['0 · Raw basis', '1 · Normalise q₁', '2 · Orthogonalise q₂', '3 · Complete q₃'];
      host.querySelectorAll('[data-gs]').forEach((b, i) => { b.textContent = gsTexts[i]; });
      host.querySelector('[data-p3-reset]').textContent = L('Reset camera', '重置视角');
      pre2.querySelectorAll('.chip').forEach((b, i) => { b.textContent = zh ? PRESETS_2D[i].zh : PRESETS_2D[i].name; });
      pre3.querySelectorAll('.chip').forEach((b, i) => { b.textContent = zh ? PRESETS_3D[i].zh : PRESETS_3D[i].name; });
      update();
    }

    const pre2 = host.querySelector('[data-p-pre2]');
    PRESETS_2D.forEach((p, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = p.name;
      b.addEventListener('click', () => {
        [ux, uy] = p.u; [vx, vy] = p.v;
        pre2.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
        trackLab('projection-gs', p.id);
        update();
      });
      pre2.appendChild(b);
    });
    const pre3 = host.querySelector('[data-p-pre3]');
    PRESETS_3D.forEach((p, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = p.name;
      b.addEventListener('click', () => {
        p3Idx = i; pre3.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
        trackLab('projection-gs', p.id);
        update();
      });
      pre3.appendChild(b);
    });

    host.querySelectorAll('[data-pm]').forEach(btn => btn.addEventListener('click', () => {
      mode = btn.dataset.pm;
      host.querySelectorAll('[data-pm]').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
      ctrl2.hidden = mode !== '2d';
      ctrl3.hidden = mode !== '3d';
      trackLab('projection-gs', mode);
      update();
    }));
    host.querySelectorAll('[data-gs]').forEach(b => b.addEventListener('click', () => {
      gsStep = parseInt(b.dataset.gs, 10);
      host.querySelectorAll('[data-gs]').forEach(x => x.classList.toggle('on', x === b));
      trackLab('projection-gs');
      update();
    }));

    [['ux', 3], ['uy', 1], ['vx', 1.5], ['vy', 2.75]].forEach(([k, def]) => {
      const apply = val => {
        if (k === 'ux') ux = val; else if (k === 'uy') uy = val; else if (k === 'vx') vx = val; else vy = val;
        pre2.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
        trackLab('projection-gs');
        update();
      };
      sl[k].addEventListener('input', () => apply(parseFloat(sl[k].value)));
      bindDblClickReset(sl[k], def, apply);
    });
    host.querySelector('[data-p-gs]').addEventListener('change', e => { showGS = e.target.checked; draw(); });
    host.querySelector('[data-p-reset]').addEventListener('click', () => { ux = 3; uy = 1; vx = 1.5; vy = 2.75; update(); });
    host.querySelector('[data-p3-reset]').addEventListener('click', () => { yaw = 0.68; pitch = 0.44; draw(); });

    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      if (mode === '3d') {
        lastPtr = [e.clientX, e.clientY];
        canvas.classList.add('is-dragging');
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const du = Math.hypot(px - toPx2(ux, uy, r.width, r.height)[0], py - toPx2(ux, uy, r.width, r.height)[1]);
      const dv = Math.hypot(px - toPx2(vx, vy, r.width, r.height)[0], py - toPx2(vx, vy, r.width, r.height)[1]);
      if (Math.min(du, dv) < 28) {
        dragging = du <= dv ? 'u' : 'v';
        canvas.classList.add('is-dragging');
        canvas.setPointerCapture(e.pointerId);
        draw();
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (mode === '3d' && lastPtr) {
        yaw += (e.clientX - lastPtr[0]) * 0.01;
        pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - lastPtr[1]) * 0.01));
        lastPtr = [e.clientX, e.clientY];
        draw();
        return;
      }
      if (!dragging) return;
      const r = canvas.getBoundingClientRect();
      let [wx, wy] = toW2(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      wx = Math.max(-3.5, Math.min(3.5, Math.round(wx * 20) / 20));
      wy = Math.max(-3.5, Math.min(3.5, Math.round(wy * 20) / 20));
      if (dragging === 'u') { ux = wx; uy = wy; } else { vx = wx; vy = wy; }
      pre2.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
      update();
    });
    const end = () => { dragging = null; lastPtr = null; canvas.classList.remove('is-dragging'); draw(); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    syncProjLang();
    langSyncers.push(syncProjLang);
  })();

  // =========================================================================
  // PM-1: Complex Plane (Argand) & n-th Roots of Unity
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-complex-argand');
    if (!host) return;
    let mode = 'roots';
    let z1 = [1.5, 1.0], z2 = [-0.5, 1.5];
    let wPt = [1, 0], nRoots = 6;
    let dragging = null;
    const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
    const fmtC = (x, y) => `${fmt(x)} ${y < -1e-6 ? '−' : '+'} ${fmt(Math.abs(y))}i`;

    host.innerHTML = `
      <div class="mode-tabs" role="tablist" aria-label="Complex plane mode">
        <button type="button" class="on" role="tab" aria-selected="true" data-cm="roots">n-th Roots (zⁿ = w)</button>
        <button type="button" role="tab" aria-selected="false" data-cm="add">Addition (z₁ + z₂)</button>
        <button type="button" role="tab" aria-selected="false" data-cm="mul">Multiply (z₁ · z₂)</button>
        <button type="button" role="tab" aria-selected="false" data-cm="inv">Conjugate &amp; 1/z</button>
      </div>
      <div class="lab-grid">
        <div class="lab-stage-col">
          <div class="lab-well is-square">
            <canvas id="cv-argand" aria-label="Interactive Argand complex plane canvas"></canvas>
            <span class="lab-canvas-hint" data-c-hint>Drag w on the Argand plane · ringed points are primitive roots</span>
          </div>
          <div class="readouts" data-c-ro></div>
        </div>
        <div class="lab-ctrl">
          <div class="ctrl-group" data-c-roots-ui>
            <div class="sl-item">
              <div class="sl-top"><label class="sl-name" for="c-n">n <span class="sl-sub">degree of zⁿ = w</span></label><span class="sl-val" data-cv="n">6</span></div>
              <div class="sl-wrap"><input id="c-n" class="lab-slider" type="range" min="2" max="12" step="1" value="6"></div>
            </div>
            <span class="ctrl-lbl" style="margin-top:.3rem">Target w presets</span>
            <div class="chip-row" data-c-wpre>
              <button type="button" class="chip on" data-w="1,0">w = 1 (unity)</button>
              <button type="button" class="chip" data-w="-1,0">w = −1</button>
              <button type="button" class="chip" data-w="0,1">w = i</button>
              <button type="button" class="chip" data-w="0,-1">w = −i</button>
              <button type="button" class="chip" data-w="2,2">w = 2 + 2i</button>
              <button type="button" class="chip" data-w="-2.5,0">w = −2.5</button>
            </div>
            <span class="ctrl-lbl" style="margin-top:.4rem">All n roots (polar &amp; Cartesian)</span>
            <div class="roots-table-wrap"><table class="roots-table"><thead><tr><th>k</th><th>r</th><th>arg</th><th>a + bi</th></tr></thead><tbody data-c-tbody></tbody></table></div>
          </div>
          <div class="ctrl-group" data-c-pair-ui hidden>
            <span class="ctrl-lbl">Complex coordinates <span class="ctrl-hint">or drag directly</span></span>
            <div class="sl-grid-2">
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="c-x1">Re(z₁)</label><span class="sl-val" data-cv="x1"></span></div><div class="sl-wrap"><input id="c-x1" class="lab-slider" type="range" min="-2.8" max="2.8" step="0.05" value="1.5"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="c-y1">Im(z₁)</label><span class="sl-val" data-cv="y1"></span></div><div class="sl-wrap"><input id="c-y1" class="lab-slider" type="range" min="-2.8" max="2.8" step="0.05" value="1"></div></div>
              <div class="sl-item" data-c-z2><div class="sl-top"><label class="sl-name" for="c-x2">Re(z₂)</label><span class="sl-val" data-cv="x2"></span></div><div class="sl-wrap"><input id="c-x2" class="lab-slider" type="range" min="-2.8" max="2.8" step="0.05" value="-0.5"></div></div>
              <div class="sl-item" data-c-z2><div class="sl-top"><label class="sl-name" for="c-y2">Im(z₂)</label><span class="sl-val" data-cv="y2"></span></div><div class="sl-wrap"><input id="c-y2" class="lab-slider" type="range" min="-2.8" max="2.8" step="0.05" value="1.5"></div></div>
            </div>
            <div class="btn-row"><button type="button" class="lab-btn" data-c-reset>Reset z₁, z₂</button></div>
          </div>
        </div>
      </div>`;

    const canvas = host.querySelector('#cv-argand');
    const hintEl = host.querySelector('[data-c-hint]');
    const roEl = host.querySelector('[data-c-ro]');
    const rootsUI = host.querySelector('[data-c-roots-ui]');
    const pairUI = host.querySelector('[data-c-pair-ui]');
    const tbody = host.querySelector('[data-c-tbody]');
    const slN = host.querySelector('#c-n');
    const sl1x = host.querySelector('#c-x1'), sl1y = host.querySelector('#c-y1');
    const sl2x = host.querySelector('#c-x2'), sl2y = host.querySelector('#c-y2');
    const rng = () => mode === 'roots' ? 2.4 : 3.6;
    const toPx = (x, y, w, h) => { const s = Math.min(w, h) / (2 * rng()); return [w / 2 + x * s, h / 2 - y * s]; };
    const toW = (px, py, w, h) => { const s = Math.min(w, h) / (2 * rng()); return [(px - w / 2) / s, (h / 2 - py) / s]; };

    const draw = setupCanvas(canvas, (ctx, w, h, P) => {
      ctx.fillStyle = P.well; ctx.fillRect(0, 0, w, h);
      const R = rng(), s = Math.min(w, h) / (2 * R), cx = w / 2, cy = h / 2;
      const X = x => cx + x * s, Y = y => cy - y * s;

      ctx.strokeStyle = P.minor; ctx.lineWidth = 0.6;
      for (let i = -4; i <= 4; i += 0.5) {
        ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
      }
      ctx.strokeStyle = P.major; ctx.lineWidth = 0.9;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
      }
      // Axes
      ctx.strokeStyle = P.axis; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
      drawLabel(ctx, 'Re', w - 20, cy + 14, P.faint, 12, 'right', false);
      drawLabel(ctx, 'Im', cx + 10, 14, P.faint, 12, 'left', false);

      // Reference unit circle
      ctx.save();
      ctx.strokeStyle = hexAlpha(P.axis, 0.72);
      ctx.lineWidth = 1.15;
      if (mode !== 'roots') ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      if (mode === 'roots') {
        const Rw = Math.hypot(wPt[0], wPt[1]);
        const phi = Math.atan2(wPt[1], wPt[0]);
        const rr = Rw > 1e-6 ? Math.pow(Rw, 1 / nRoots) : 0;
        const isUnity = Math.abs(wPt[0] - 1) < 0.03 && Math.abs(wPt[1]) < 0.03;

        if (rr > 0.02 && Math.abs(rr - 1) > 0.02) {
          ctx.save(); ctx.strokeStyle = hexAlpha(P.root, 0.45); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(cx, cy, rr * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        const pts = [];
        for (let k = 0; k < nRoots; k++) {
          const ang = (phi + 2 * Math.PI * k) / nRoots;
          pts.push([rr * Math.cos(ang), rr * Math.sin(ang), ang]);
        }
        if (pts.length >= 2 && rr > 0.02) {
          ctx.save();
          ctx.beginPath();
          pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)));
          ctx.closePath();
          ctx.fillStyle = hexAlpha(P.root, 0.09);
          ctx.fill();
          ctx.strokeStyle = P.root;
          ctx.lineWidth = 1.65;
          ctx.stroke();
          ctx.restore();
        }
        pts.forEach(([x, y, ang], k) => {
          const px = X(x), py = Y(y);
          ctx.save(); ctx.strokeStyle = hexAlpha(P.root, 0.3); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke(); ctx.restore();
          const prim = isUnity && gcd(k, nRoots) === 1;
          if (prim) {
            ctx.beginPath(); ctx.arc(px, py, 9.5, 0, Math.PI * 2);
            ctx.strokeStyle = P.root; ctx.lineWidth = 1.6; ctx.stroke();
          }
          ctx.beginPath(); ctx.arc(px, py, 4.4, 0, Math.PI * 2);
          ctx.fillStyle = P.root; ctx.fill();
          if (rr > 0.15) {
            const supDig = n => String(n).replace(/[0-9]/g, ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]);
            const lx = X((rr + 0.25) * Math.cos(ang)), ly = Y((rr + 0.25) * Math.sin(ang));
            drawLabel(ctx, isUnity ? (k === 0 ? '1' : k === 1 ? 'ω' : `ω${supDig(k)}`) : `z${String(k).replace(/[0-9]/g, ch => '₀₁₂₃₄₅₆₇₈₉'[+ch])}`, lx, ly, P.ink, 12, 'center');
          }
        });
        // Target w handle
        drawArrow(ctx, cx, cy, X(wPt[0]), Y(wPt[1]), P.e1, 1.8, 7, 0.72, [4, 3]);
        drawHandle(ctx, X(wPt[0]), Y(wPt[1]), P.e1, dragging === 'w');
        drawLabel(ctx, 'w', X(wPt[0]) + 11, Y(wPt[1]) - 10, P.e1, 13.5);
      } else if (mode === 'add') {
        const sum = [z1[0] + z2[0], z1[1] + z2[1]];
        ctx.save(); ctx.strokeStyle = hexAlpha(P.axis, 0.55); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(X(z1[0]), Y(z1[1])); ctx.lineTo(X(sum[0]), Y(sum[1])); ctx.lineTo(X(z2[0]), Y(z2[1])); ctx.stroke(); ctx.restore();
        drawArrow(ctx, cx, cy, X(z1[0]), Y(z1[1]), P.e1, 2.4, 9);
        drawArrow(ctx, cx, cy, X(z2[0]), Y(z2[1]), P.e2, 2.4, 9);
        drawArrow(ctx, cx, cy, X(sum[0]), Y(sum[1]), P.root, 2.9, 10);
        drawHandle(ctx, X(z1[0]), Y(z1[1]), P.e1, dragging === 'z1');
        drawHandle(ctx, X(z2[0]), Y(z2[1]), P.e2, dragging === 'z2');
        drawLabel(ctx, 'z₁', X(z1[0]) + 9, Y(z1[1]) - 9, P.e1, 13);
        drawLabel(ctx, 'z₂', X(z2[0]) + 9, Y(z2[1]) - 9, P.e2, 13);
        drawLabel(ctx, 'z₁+z₂', X(sum[0]) + 9, Y(sum[1]) - 9, P.root, 13);
      } else if (mode === 'mul') {
        const prod = [z1[0] * z2[0] - z1[1] * z2[1], z1[0] * z2[1] + z1[1] * z2[0]];
        const arc = (x, y, rad, col) => {
          const a = Math.atan2(-y, x);
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, rad, 0, a, a < 0); ctx.stroke(); ctx.restore();
        };
        arc(z1[0], z1[1], 22, P.e1); arc(z2[0], z2[1], 30, P.e2); arc(prod[0], prod[1], 38, P.root);
        drawArrow(ctx, cx, cy, X(z1[0]), Y(z1[1]), P.e1, 2.4, 9);
        drawArrow(ctx, cx, cy, X(z2[0]), Y(z2[1]), P.e2, 2.4, 9);
        drawArrow(ctx, cx, cy, X(prod[0]), Y(prod[1]), P.root, 2.9, 10);
        drawHandle(ctx, X(z1[0]), Y(z1[1]), P.e1, dragging === 'z1');
        drawHandle(ctx, X(z2[0]), Y(z2[1]), P.e2, dragging === 'z2');
        drawLabel(ctx, 'z₁', X(z1[0]) + 9, Y(z1[1]) - 9, P.e1, 13);
        drawLabel(ctx, 'z₂', X(z2[0]) + 9, Y(z2[1]) - 9, P.e2, 13);
        drawLabel(ctx, 'z₁z₂', X(prod[0]) + 9, Y(prod[1]) - 9, P.root, 13);
      } else {
        const conj = [z1[0], -z1[1]];
        const r2 = z1[0] * z1[0] + z1[1] * z1[1];
        const inv = r2 > 1e-4 ? [z1[0] / r2, -z1[1] / r2] : [0, 0];
        ctx.save(); ctx.strokeStyle = hexAlpha(P.axis, 0.55); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(X(z1[0]), Y(z1[1])); ctx.lineTo(X(conj[0]), Y(conj[1])); ctx.stroke(); ctx.restore();
        drawArrow(ctx, cx, cy, X(z1[0]), Y(z1[1]), P.e1, 2.6, 9);
        drawArrow(ctx, cx, cy, X(conj[0]), Y(conj[1]), P.e2, 2.2, 8);
        if (r2 > 0.04) drawArrow(ctx, cx, cy, X(inv[0]), Y(inv[1]), P.root, 2.7, 9);
        drawHandle(ctx, X(z1[0]), Y(z1[1]), P.e1, dragging === 'z1');
        drawLabel(ctx, 'z', X(z1[0]) + 10, Y(z1[1]) - 10, P.e1, 13.5);
        drawLabel(ctx, 'z̄', X(conj[0]) + 10, Y(conj[1]) + 10, P.e2, 13.5);
        if (r2 > 0.04) drawLabel(ctx, '1/z', X(inv[0]) + 10, Y(inv[1]) - 10, P.root, 13);
      }
    });

    function update() {
      rootsUI.hidden = mode !== 'roots';
      pairUI.hidden = mode === 'roots';
      host.querySelectorAll('[data-c-z2]').forEach(el => { el.hidden = mode === 'inv'; });
      host.querySelector('[data-cv="n"]').textContent = String(nRoots);
      sl1x.value = z1[0]; sl1y.value = z1[1]; sl2x.value = z2[0]; sl2y.value = z2[1];
      host.querySelector('[data-cv="x1"]').textContent = fmt(z1[0]);
      host.querySelector('[data-cv="y1"]').textContent = fmt(z1[1]);
      host.querySelector('[data-cv="x2"]').textContent = fmt(z2[0]);
      host.querySelector('[data-cv="y2"]').textContent = fmt(z2[1]);

      if (mode === 'roots') {
        const Rw = Math.hypot(wPt[0], wPt[1]);
        const phi = Math.atan2(wPt[1], wPt[0]);
        const rr = Rw > 1e-6 ? Math.pow(Rw, 1 / nRoots) : 0;
        const isUnity = Math.abs(wPt[0] - 1) < 0.03 && Math.abs(wPt[1]) < 0.03;
        hintEl.textContent = isUnity
          ? L('Drag w · ringed vertices are primitive roots (generators of μₙ ≅ Cₙ)', '拖拽 w · 带外圈的顶点是本原单位根（循环群 μₙ ≅ Cₙ 的生成元）')
          : L('Drag target w on the Argand plane', '在阿甘复平面上拖拽目标复数 w');
        let primCount = 0;
        tbody.innerHTML = Array.from({length: nRoots}, (_, k) => {
          const ang = (phi + 2 * Math.PI * k) / nRoots;
          const deg = ((ang * 180 / Math.PI) % 360 + 360) % 360;
          const prim = isUnity && gcd(k, nRoots) === 1;
          if (prim) primCount++;
          return `<tr><td>${k}${prim ? ` <span class="root-prim">${L('gen', '本原')}</span>` : ''}</td><td>${fmt(rr, 3)}</td><td>${fmt(deg, 1)}°</td><td>${fmtC(rr * Math.cos(ang), rr * Math.sin(ang))}</td></tr>`;
        }).join('');
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">${L('Target w', '目标复数 w')}</span><span class="ro-val">${fmtC(wPt[0], wPt[1])}</span><span class="ctrl-hint">|w| = ${fmt(Rw, 3)}, arg = ${fmt(phi * 180 / Math.PI, 1)}°</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Root radius |w|^(1/n)', '方根半径 |w|^(1/n)')}</span><span class="ro-val">${fmt(rr, 3)}</span><span class="ctrl-hint">${isZh() ? `正 ${nRoots} 边形` : `regular ${nRoots}-gon`}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Angular step 2π/n', '角步长 2π/n')}</span><span class="ro-val">${fmt(360 / nRoots, 1)}°</span><span class="ctrl-hint">${fmt(2 / nRoots, 3)}π rad</span></div>
          <div class="ro-box"><span class="ro-lbl">${isUnity ? L('Primitive roots <span class="keep-case">φ(n)</span>', '本原单位根 <span class="keep-case">φ(n)</span>') : L('Sum of all roots', '所有根之和')}</span><span class="ro-val is-pos">${isUnity ? (isZh() ? `${primCount} / ${nRoots} 个` : `${primCount} of ${nRoots}`) : '0'}</span><span class="ctrl-hint">${isUnity ? 'gcd(k, n) = 1' : L('Vieta: Σ zₖ = 0', '韦达定理：Σ zₖ = 0')}</span></div>`;
      } else if (mode === 'add') {
        hintEl.textContent = L('Drag z₁ and z₂ to inspect parallelogram addition', '拖拽 z₁ 和 z₂ 观察平行四边形加法法则');
        const s = [z1[0] + z2[0], z1[1] + z2[1]];
        const r1 = Math.hypot(...z1), r2 = Math.hypot(...z2), rs = Math.hypot(...s);
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">z₁</span><span class="ro-val">${fmtC(...z1)}</span><span class="ctrl-hint">|z₁| = ${fmt(r1)}</span></div>
          <div class="ro-box"><span class="ro-lbl">z₂</span><span class="ro-val">${fmtC(...z2)}</span><span class="ctrl-hint">|z₂| = ${fmt(r2)}</span></div>
          <div class="ro-box"><span class="ro-lbl">z₁ + z₂</span><span class="ro-val">${fmtC(...s)}</span><span class="ctrl-hint">|z₁+z₂| = ${fmt(rs)}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Triangle inequality', '三角不等式')}</span><span class="ro-val is-pos">${fmt(rs)} ≤ ${fmt(r1 + r2)}</span><span class="ctrl-hint">|z₁+z₂| ≤ |z₁|+|z₂|</span></div>`;
      } else if (mode === 'mul') {
        hintEl.textContent = L('Drag z₁ and z₂ — moduli multiply, arguments add', '拖拽 z₁ 和 z₂——模长相乘，辐角相加');
        const p = [z1[0] * z2[0] - z1[1] * z2[1], z1[0] * z2[1] + z1[1] * z2[0]];
        const r1 = Math.hypot(...z1), r2 = Math.hypot(...z2);
        const a1 = Math.atan2(z1[1], z1[0]) * 180 / Math.PI, a2 = Math.atan2(z2[1], z2[0]) * 180 / Math.PI;
        const ap = Math.atan2(p[1], p[0]) * 180 / Math.PI;
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">z₁ · z₂</span><span class="ro-val">${fmtC(...p)}</span><span class="ctrl-hint">${L('Cartesian product', '代数形式乘积')}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Moduli multiply', '模长相乘')}</span><span class="ro-val">${fmt(r1)} × ${fmt(r2)} = ${fmt(r1 * r2)}</span><span class="ctrl-hint">|z₁z₂| = |z₁||z₂|</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Arguments add', '辐角相加')}</span><span class="ro-val">${fmt(a1, 1)}° + ${fmt(a2, 1)}°</span><span class="ctrl-hint">${L('principal Arg', '主辐角 Arg')} = ${fmt(ap, 1)}°</span></div>`;
      } else {
        hintEl.textContent = L('Drag z across the unit circle to see 1/z = z̄ / |z|² invert inside ↔ outside', '将 z 拖过单位圆，观察 1/z = z̄ / |z|² 在圆内外反演');
        const r = Math.hypot(...z1), r2 = r * r;
        const inv = r2 > 1e-4 ? [z1[0] / r2, -z1[1] / r2] : [NaN, NaN];
        const a1 = Math.atan2(z1[1], z1[0]) * 180 / Math.PI;
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">z</span><span class="ro-val">${fmtC(...z1)}</span><span class="ctrl-hint">|z| = ${fmt(r)}, arg = ${fmt(a1, 1)}°</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Conjugate z̄', '复共轭 z̄')}</span><span class="ro-val">${fmtC(z1[0], -z1[1])}</span><span class="ctrl-hint">z·z̄ = |z|² = ${fmt(r2)}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Inverse 1/z', '倒数 1/z')}</span><span class="ro-val">${r2 > 1e-4 ? fmtC(...inv) : L('undefined (z=0)', '无定义 (z=0)')}</span><span class="ctrl-hint">|1/z| = ${r > 1e-4 ? fmt(1 / r) : '∞'}</span></div>`;
      }
      draw();
    }

    function syncArgandLang() {
      const zh = isZh();
      host.querySelector('[data-cm="roots"]').textContent = L('n-th Roots (zⁿ = w)', 'n 次方根 (zⁿ = w)');
      host.querySelector('[data-cm="add"]').textContent = L('Addition (z₁ + z₂)', '加法 (z₁ + z₂)');
      host.querySelector('[data-cm="mul"]').textContent = L('Multiply (z₁ · z₂)', '乘法 (z₁ · z₂)');
      host.querySelector('[data-cm="inv"]').textContent = L('Conjugate & 1/z', '共轭与反演 (1/z)');
      const nSub = rootsUI.querySelector('.sl-sub');
      if (nSub) nSub.textContent = L('degree of zⁿ = w', 'zⁿ = w 的次数');
      const rLbls = rootsUI.querySelectorAll('.ctrl-lbl');
      if (rLbls[0]) rLbls[0].textContent = L('Target w presets', '目标 w 预设');
      if (rLbls[1]) rLbls[1].textContent = L('All n roots (polar & Cartesian)', '全部 n 个根（极坐标与代数形式）');
      const wUnity = host.querySelector('[data-w="1,0"]');
      if (wUnity) wUnity.textContent = L('w = 1 (unity)', 'w = 1（单位根）');
      const pLbl = pairUI.querySelector('.ctrl-lbl');
      if (pLbl) pLbl.innerHTML = zh ? '复数坐标 <span class="ctrl-hint">或直接拖拽</span>' : 'Complex coordinates <span class="ctrl-hint">or drag directly</span>';
      host.querySelector('[data-c-reset]').textContent = L('Reset z₁, z₂', '重置 z₁, z₂');
      update();
    }

    host.querySelectorAll('[data-cm]').forEach(btn => btn.addEventListener('click', () => {
      mode = btn.dataset.cm;
      host.querySelectorAll('[data-cm]').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
      trackLab('complex-argand', mode);
      update();
    }));
    slN.addEventListener('input', () => { nRoots = parseInt(slN.value, 10); trackLab('complex-argand'); update(); });
    bindDblClickReset(slN, 6, v => { nRoots = v; update(); });
    host.querySelectorAll('[data-w]').forEach(btn => btn.addEventListener('click', () => {
      wPt = btn.dataset.w.split(',').map(Number);
      host.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', x === btn));
      trackLab('complex-argand', 'w');
      update();
    }));
    [[sl1x, 0, z1, 1.5], [sl1y, 1, z1, 1], [sl2x, 0, z2, -0.5], [sl2y, 1, z2, 1.5]].forEach(([el, i, arr, def]) => {
      el.addEventListener('input', () => { arr[i] = parseFloat(el.value); trackLab('complex-argand'); update(); });
      bindDblClickReset(el, def, v => { arr[i] = v; update(); });
    });
    host.querySelector('[data-c-reset]').addEventListener('click', () => { z1[0] = 1.5; z1[1] = 1; z2[0] = -0.5; z2[1] = 1.5; trackLab('complex-argand', 'reset'); update(); });

    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      const cand = mode === 'roots' ? [['w', wPt]] : mode === 'inv' ? [['z1', z1]] : [['z1', z1], ['z2', z2]];
      let best = null, bd = 28;
      for (const [k, pt] of cand) {
        const [hx, hy] = toPx(pt[0], pt[1], r.width, r.height);
        const d = Math.hypot(px - hx, py - hy);
        if (d < bd) { bd = d; best = k; }
      }
      if (best) { dragging = best; canvas.classList.add('is-dragging'); canvas.setPointerCapture(e.pointerId); draw(); }
    });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      const r = canvas.getBoundingClientRect();
      const lim = mode === 'roots' ? 2.1 : 2.8;
      let [wx, wy] = toW(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      wx = Math.max(-lim, Math.min(lim, Math.round(wx * 20) / 20));
      wy = Math.max(-lim, Math.min(lim, Math.round(wy * 20) / 20));
      if (dragging === 'w') { wPt = [wx, wy]; host.querySelectorAll('[data-w]').forEach(x => x.classList.remove('on')); }
      else if (dragging === 'z1') { z1[0] = wx; z1[1] = wy; }
      else { z2[0] = wx; z2[1] = wy; }
      update();
    });
    const end = () => { dragging = null; canvas.classList.remove('is-dragging'); draw(); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    syncArgandLang();
    langSyncers.push(syncArgandLang);
  })();

  // =========================================================================
  // PM-2: Euclidean Algorithm, Bézout Identity & Z/nZ Modular Clock
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-euclid-mod');
    if (!host) return;
    let A = 252, B = 105, bStep = 99;
    let modN = 12, modA = 5, clockMode = 'chords';
    const gcd = (x, y) => { x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x; };

    function extEuclid(a, b) {
      const divs = [];
      let r0 = a, r1 = b;
      while (r1 !== 0) {
        const q = Math.floor(r0 / r1), r2 = r0 - q * r1;
        divs.push({r0, r1, q, r2});
        r0 = r1; r1 = r2;
      }
      const g = r0;
      // Extended Euclidean forward coefficients so every remainder r_i = s_i*a + t_i*b
      const coeffs = [{r: a, s: 1, t: 0}, {r: b, s: 0, t: 1}];
      for (const d of divs) {
        const p2 = coeffs[coeffs.length - 2], p1 = coeffs[coeffs.length - 1];
        coeffs.push({r: d.r2, s: p2.s - d.q * p1.s, t: p2.t - d.q * p1.t});
      }
      const back = [];
      if (divs.length >= 2) {
        for (let i = divs.length - 2; i >= 0; i--) {
          const d = divs[i];
          back.push(`${d.r2} = ${d.r0} − ${d.q}·${d.r1}`);
        }
      }
      // Track explicit back-substitution expressing g as c_hi * r_hi + c_lo * r_lo
      const subLines = [];
      const nz = divs.filter(d => d.r2 !== 0);
      if (!nz.length) {
        subLines.push(`${g} = 0·${a} + 1·${b}`);
      } else {
        const last = nz[nz.length - 1];
        let c0 = 1, c1 = -last.q;
        subLines.push(`${g} = 1·(${last.r0}) + (${c1})·(${last.r1})`);
        for (let i = nz.length - 2; i >= 0; i--) {
          const d = nz[i]; // d.r2 === nz[i+1].r1
          const nextC0 = c1;
          const nextC1 = c0 - c1 * d.q;
          subLines.push(`Substitute ${d.r2} = ${d.r0} − ${d.q}·${d.r1}  ⇒  ${g} = (${nextC0})·(${d.r0}) + (${nextC1})·(${d.r1})`);
          c0 = nextC0; c1 = nextC1;
        }
      }
      const fin = coeffs[coeffs.length - 2];
      return {g, divs, x: fin.s, y: fin.t, subLines};
    }

    host.innerHTML = `
      <div class="euclid-split">
        <div class="euclid-card">
          <div class="ctrl-lbl">Part A · Euclidean Algorithm &amp; Bézout Identity</div>
          <div class="chip-row" data-e-pre>
            <button type="button" class="chip on" data-ab="252,105">(252, 105)</button>
            <button type="button" class="chip" data-ab="99,78">(99, 78)</button>
            <button type="button" class="chip" data-ab="17,43">(17, 43) coprime</button>
            <button type="button" class="chip" data-ab="89,55">(89, 55) Fibonacci</button>
            <button type="button" class="chip" data-ab="5,12">(5, 12) unit mod 12</button>
          </div>
          <div class="sl-grid-2">
            <label class="sl-item"><span class="sl-name">a <span class="sl-sub">(1–9999)</span></span><input type="number" class="lab-num" id="e-a" min="1" max="9999" value="252"></label>
            <label class="sl-item"><span class="sl-name">b <span class="sl-sub">(1–9999)</span></span><input type="number" class="lab-num" id="e-b" min="1" max="9999" value="105"></label>
          </div>
          <div class="euclid-table-wrap">
            <table class="euclid-table"><thead><tr><th>Step</th><th>Division (rᵢ₋₁ = qᵢ·rᵢ + rᵢ₊₁)</th><th>Remainder</th></tr></thead><tbody data-e-body></tbody></table>
          </div>
          <div class="ctrl-lbl">Back-substitution steps
            <span class="btn-row"><button type="button" class="chip" data-eb="prev">←</button><button type="button" class="chip" data-eb="next">→</button><button type="button" class="chip" data-eb="all">All</button></span>
          </div>
          <ol class="bezout-steps" data-e-back></ol>
          <div class="bezout-box" data-e-box></div>
          <div class="btn-row">
            <button type="button" class="lab-btn" data-e-copy>Copy Bézout identity</button>
            <span class="ctrl-hint" data-e-inv style="align-self:center"></span>
          </div>
        </div>
        <div class="euclid-card">
          <div class="ctrl-lbl">Part B · Modular Arithmetic Clock (ℤ/nℤ)</div>
          <div class="mode-tabs" role="tablist" aria-label="Clock diagram mode" style="margin:0">
            <button type="button" class="on" role="tab" aria-selected="true" data-clm="chords">Multiply chords (k ↦ ak)</button>
            <button type="button" role="tab" aria-selected="false" data-clm="powers">Cyclic powers (aᵏ mod n)</button>
          </div>
          <div class="lab-well is-square" style="max-height:360px">
            <canvas id="cv-clock" class="is-static" aria-label="Modular arithmetic clock canvas"></canvas>
          </div>
          <div class="lab-legend">
            <span class="leg-item"><span class="leg-sq" style="color:var(--cv-det-pos);background:var(--cv-det-pos)"></span>Unit (gcd=1)</span>
            <span class="leg-item"><span class="leg-sq" style="color:var(--cv-eps);background:var(--cv-eps)"></span>Zero divisor</span>
            <span class="leg-item"><span class="leg-sq" style="color:var(--cv-axis);background:var(--cv-axis)"></span>0</span>
          </div>
          <div class="sl-grid-2">
            <div class="sl-item"><div class="sl-top"><label class="sl-name" for="cl-n">n <span class="sl-sub">modulus</span></label><span class="sl-val" data-clv="n">12</span></div><div class="sl-wrap"><input id="cl-n" class="lab-slider" type="range" min="2" max="24" step="1" value="12"></div></div>
            <div class="sl-item"><div class="sl-top"><label class="sl-name" for="cl-a">a <span class="sl-sub">element</span></label><span class="sl-val" data-clv="a">5</span></div><div class="sl-wrap"><input id="cl-a" class="lab-slider" type="range" min="1" max="23" step="1" value="5"></div></div>
          </div>
          <div class="btn-row">
            <button type="button" class="chip" data-clpre="7,3">ℤ/7ℤ (prime field)</button>
            <button type="button" class="chip on" data-clpre="12,5">ℤ/12ℤ · a=5</button>
            <button type="button" class="chip" data-clpre="12,4">ℤ/12ℤ · a=4 (zd)</button>
            <button type="button" class="chip" data-clpre="15,2">ℤ/15ℤ · a=2</button>
            <button type="button" class="lab-btn" data-cl-sync>Send (a, n) to Euclid ←</button>
          </div>
          <div class="readouts" data-cl-ro></div>
        </div>
      </div>`;

    const inpA = host.querySelector('#e-a'), inpB = host.querySelector('#e-b');
    const eBody = host.querySelector('[data-e-body]'), eBack = host.querySelector('[data-e-back]');
    const eBox = host.querySelector('[data-e-box]'), eInv = host.querySelector('[data-e-inv]');
    const slN = host.querySelector('#cl-n'), slA = host.querySelector('#cl-a');
    const clRo = host.querySelector('[data-cl-ro]');
    const canvas = host.querySelector('#cv-clock');
    let lastBezoutPlain = '';

    function renderEuclid() {
      const a = Math.max(1, Math.min(9999, Math.floor(A) || 1));
      const b = Math.max(1, Math.min(9999, Math.floor(B) || 1));
      const res = extEuclid(a, b);
      const maxS = res.subLines.length;
      if (bStep > maxS) bStep = maxS;
      if (bStep < 1) bStep = 1;
      eBody.innerHTML = res.divs.map((d, i) => {
        const isGcd = d.r2 === res.g && (i === res.divs.length - 2);
        return `<tr class="${isGcd ? 'is-gcd' : ''}"><td>${i + 1}</td><td>${d.r0} = ${d.q} · ${d.r1} + ${d.r2}</td><td>${d.r2}${d.r2 === 0 ? L(' (stop)', '（终止）') : isGcd ? L(' ← gcd', ' ← 最大公约数') : ''}</td></tr>`;
      }).join('');
      eBack.innerHTML = res.subLines.slice(0, bStep).map((line, i) => {
        const disp = isZh() ? line.replace(/^Substitute /, '代入 ') : line;
        return `<li class="${i === bStep - 1 ? 'is-cur' : ''}">${esc(disp).replace(/-/g, '−')}</li>`;
      }).join('');
      const fmtP = k => k < 0 ? `(−${-k})` : String(k);
      const check = a * res.x + b * res.y;
      eBox.textContent = `${a}·${fmtP(res.x)} + ${b}·${fmtP(res.y)} = ${res.g}   (${L('check', '验算')}: ${check})`;
      lastBezoutPlain = `${a}*(${res.x}) + ${b}*(${res.y}) = ${res.g} = gcd(${a}, ${b})`;
      if (res.g === 1 && b > 1) {
        const inv = ((res.x % b) + b) % b;
        eInv.textContent = `gcd = 1 ⇒ ${a}⁻¹ ≡ ${inv} (mod ${b})`;
      } else {
        eInv.textContent = isZh()
          ? `gcd = ${res.g} > 1 ⇒ ${a} 在模 ${b} 下无逆元`
          : `gcd = ${res.g} > 1 ⇒ ${a} has NO inverse mod ${b}`;
      }
    }

    const drawClock = setupCanvas(canvas, (ctx, w, h, P) => {
      ctx.fillStyle = P.well; ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, rad = Math.min(w, h) * 0.36;
      const pos = k => {
        const ang = -Math.PI / 2 + (2 * Math.PI * k) / modN;
        return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang), ang];
      };
      ctx.strokeStyle = P.major; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();

      if (clockMode === 'chords') {
        for (let k = 0; k < modN; k++) {
          const to = (k * modA) % modN;
          if (k === to) continue;
          const [x1, y1] = pos(k), [x2, y2] = pos(to);
          ctx.save();
          ctx.strokeStyle = gcd(modA, modN) === 1 ? hexAlpha(P.detPos, 0.55) : hexAlpha(P.root, 0.55);
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(cx, cy, x2, y2);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Powers a^0, a^1, a^2, ... until cycle repeats
        const seq = [1 % modN];
        const seen = new Set(seq);
        let cur = 1 % modN;
        for (let i = 0; i < modN + 2; i++) {
          const nxt = (cur * modA) % modN;
          seq.push(nxt);
          if (seen.has(nxt)) break;
          seen.add(nxt);
          cur = nxt;
        }
        for (let i = 0; i < seq.length - 1; i++) {
          const [x1, y1] = pos(seq[i]), [x2, y2] = pos(seq[i + 1]);
          if (seq[i] === seq[i + 1]) continue;
          drawArrow(ctx, x1, y1, x2, y2, P.root, 1.9, 8, 0.85);
        }
      }

      for (let k = 0; k < modN; k++) {
        const [x, y, ang] = pos(k);
        const col = k === 0 ? P.axis : gcd(k, modN) === 1 ? P.detPos : P.eps;
        if (k === modA % modN) {
          ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
          ctx.strokeStyle = P.root; ctx.lineWidth = 1.8; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        const lx = cx + (rad + 18) * Math.cos(ang), ly = cy + (rad + 18) * Math.sin(ang);
        ctx.font = `${k === modA % modN ? '700' : '500'} ${modN > 18 ? 10 : 11.5}px ${MONO}`;
        ctx.fillStyle = k === modA % modN ? P.ink : P.muted;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(k), lx, ly);
      }
    });

    function renderClock() {
      slA.max = String(modN - 1);
      if (modA >= modN) modA = modN - 1;
      slN.value = String(modN); slA.value = String(modA);
      host.querySelector('[data-clv="n"]').textContent = String(modN);
      host.querySelector('[data-clv="a"]').textContent = String(modA);
      let phi = 0, zd = 0;
      for (let k = 1; k < modN; k++) gcd(k, modN) === 1 ? phi++ : zd++;
      const isUnit = gcd(modA, modN) === 1;
      const ordPlus = modN / gcd(modA, modN);
      let ordMul = '—', powSeq = [1];
      if (isUnit) {
        let cur = modA % modN, k = 1;
        while (cur !== 1 && k <= modN) { powSeq.push(cur); cur = (cur * modA) % modN; k++; }
        ordMul = String(k);
      } else {
        let cur = modA % modN;
        for (let i = 0; i < 6; i++) { powSeq.push(cur); cur = (cur * modA) % modN; }
      }
      const isField = phi === modN - 1;
      clRo.innerHTML = `
        <div class="ro-box"><span class="ro-lbl"><span class="keep-case">φ(${modN})</span> ${L('units', '个可逆元')}</span><span class="ro-val is-pos">${phi}</span><span class="ctrl-hint">${isField ? L('prime ⇒ field 𝔽_' + modN, '素数 ⇒ 有限域 𝔽_' + modN) : (isZh() ? `${zd} 个零因子` : `${zd} zero divisor${zd === 1 ? '' : 's'}`)}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L(`Class [${modA}]`, `剩余类 [${modA}]`)}</span><span class="ro-val ${isUnit ? 'is-pos' : 'is-warn'}">${isUnit ? L('Unit', '可逆元') : L('Zero divisor', '零因子')}</span><span class="ctrl-hint">ord₊ = ${ordPlus}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Mult. order ord×', '乘法阶 ord×')}</span><span class="ro-val">${ordMul}</span><span class="ctrl-hint">${isUnit ? `${ordMul} | ${phi} (${L('Lagrange ✓', '拉格朗日 ✓')})` : L('not in (ℤ/nℤ)×', '不属于 (ℤ/nℤ)×')}</span></div>`;
      drawClock();
    }

    function syncEuclidLang() {
      const zh = isZh();
      const cards = host.querySelectorAll('.euclid-card');
      if (cards[0]) {
        const lbls = cards[0].querySelectorAll('.ctrl-lbl');
        if (lbls[0]) lbls[0].textContent = L('Part A · Euclidean Algorithm & Bézout Identity', 'A 部分 · 欧几里得算法与裴蜀恒等式');
        if (lbls[1] && lbls[1].firstChild && lbls[1].firstChild.nodeType === 3) {
          lbls[1].firstChild.textContent = L('Back-substitution steps ', '回代步骤 ');
        }
        const ths = cards[0].querySelectorAll('.euclid-table thead th');
        const h = zh ? ['步数', '带余除法 (rᵢ₋₁ = qᵢ·rᵢ + rᵢ₊₁)', '余数'] : ['Step', 'Division (rᵢ₋₁ = qᵢ·rᵢ + rᵢ₊₁)', 'Remainder'];
        ths.forEach((th, i) => { if (h[i]) th.textContent = h[i]; });
      }
      if (cards[1]) {
        const l0 = cards[1].querySelector('.ctrl-lbl');
        if (l0) l0.textContent = L('Part B · Modular Arithmetic Clock (ℤ/nℤ)', 'B 部分 · 模算术时钟 (ℤ/nℤ)');
        const leg = cards[1].querySelector('.lab-legend');
        if (leg) leg.innerHTML = `
          <span class="leg-item"><span class="leg-sq" style="color:var(--cv-det-pos);background:var(--cv-det-pos)"></span>${L('Unit (gcd=1)', '可逆元 (gcd=1)')}</span>
          <span class="leg-item"><span class="leg-sq" style="color:var(--cv-eps);background:var(--cv-eps)"></span>${L('Zero divisor', '零因子')}</span>
          <span class="leg-item"><span class="leg-sq" style="color:var(--cv-axis);background:var(--cv-axis)"></span>0</span>`;
        const subs = cards[1].querySelectorAll('.sl-sub');
        if (subs[0]) subs[0].textContent = L('modulus', '模数');
        if (subs[1]) subs[1].textContent = L('element', '元素');
      }
      const abMap = {
        '17,43': ['(17, 43) coprime', '(17, 43) 互素'],
        '89,55': ['(89, 55) Fibonacci', '(89, 55) 斐波那契'],
        '5,12': ['(5, 12) unit mod 12', '(5, 12) 模 12 可逆元'],
      };
      host.querySelectorAll('[data-ab]').forEach(b => {
        const p = abMap[b.dataset.ab];
        if (p) b.textContent = zh ? p[1] : p[0];
      });
      host.querySelector('[data-eb="all"]').textContent = L('All', '全部');
      host.querySelector('[data-e-copy]').textContent = L('Copy Bézout identity', '复制裴蜀恒等式');
      host.querySelector('[data-clm="chords"]').textContent = L('Multiply chords (k ↦ ak)', '乘法弦图 (k ↦ ak)');
      host.querySelector('[data-clm="powers"]').textContent = L('Cyclic powers (aᵏ mod n)', '循环幂次 (aᵏ mod n)');
      const c7 = host.querySelector('[data-clpre="7,3"]');
      if (c7) c7.textContent = L('ℤ/7ℤ (prime field)', 'ℤ/7ℤ（素域）');
      const c12 = host.querySelector('[data-clpre="12,4"]');
      if (c12) c12.textContent = L('ℤ/12ℤ · a=4 (zd)', 'ℤ/12ℤ · a=4（零因子）');
      host.querySelector('[data-cl-sync]').textContent = L('Send (a, n) to Euclid ←', '发送 (a, n) 到欧几里得 ←');
      renderEuclid();
      renderClock();
    }

    host.querySelectorAll('[data-ab]').forEach(b => b.addEventListener('click', () => {
      [A, B] = b.dataset.ab.split(',').map(Number);
      inpA.value = A; inpB.value = B; bStep = 99;
      host.querySelectorAll('[data-ab]').forEach(x => x.classList.toggle('on', x === b));
      trackLab('euclid-mod', 'ab');
      renderEuclid();
    }));
    const onInp = () => { A = parseInt(inpA.value, 10) || 1; B = parseInt(inpB.value, 10) || 1; bStep = 99; host.querySelectorAll('[data-ab]').forEach(x => x.classList.remove('on')); trackLab('euclid-mod'); renderEuclid(); };
    inpA.addEventListener('input', onInp); inpB.addEventListener('input', onInp);
    host.querySelectorAll('[data-eb]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.eb;
      if (a === 'prev') bStep = Math.max(1, bStep - 1);
      else if (a === 'next') bStep++;
      else bStep = 99;
      trackLab('euclid-mod');
      renderEuclid();
    }));
    host.querySelector('[data-e-copy]').addEventListener('click', e => copyText(lastBezoutPlain, e.currentTarget, 'euclid'));
    host.querySelectorAll('[data-clm]').forEach(b => b.addEventListener('click', () => {
      clockMode = b.dataset.clm;
      host.querySelectorAll('[data-clm]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
      trackLab('euclid-mod', clockMode);
      drawClock();
    }));
    slN.addEventListener('input', () => { modN = parseInt(slN.value, 10); host.querySelectorAll('[data-clpre]').forEach(x => x.classList.remove('on')); trackLab('euclid-mod'); renderClock(); });
    slA.addEventListener('input', () => { modA = parseInt(slA.value, 10); host.querySelectorAll('[data-clpre]').forEach(x => x.classList.remove('on')); trackLab('euclid-mod'); renderClock(); });
    bindDblClickReset(slN, 12, v => { modN = v; renderClock(); });
    bindDblClickReset(slA, 5, v => { modA = v; renderClock(); });
    host.querySelectorAll('[data-clpre]').forEach(b => b.addEventListener('click', () => {
      [modN, modA] = b.dataset.clpre.split(',').map(Number);
      host.querySelectorAll('[data-clpre]').forEach(x => x.classList.toggle('on', x === b));
      trackLab('euclid-mod', 'clk');
      renderClock();
    }));
    host.querySelector('[data-cl-sync]').addEventListener('click', () => {
      A = modA; B = modN; inpA.value = A; inpB.value = B; bStep = 99;
      host.querySelectorAll('[data-ab]').forEach(x => x.classList.remove('on'));
      trackLab('euclid-mod', 'sync');
      renderEuclid();
    });

    syncEuclidLang();
    langSyncers.push(syncEuclidLang);
  })();

  // =========================================================================
  // PM-3: Sequence Convergence (ε–N) & Supremum Explorer
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-epsilon-n');
    if (!host) return;
    const SEQS = [
      {id: 'inv', label: '1 / n', labelZh: '1 / n', L: 0, conv: true, ymin: -0.35, ymax: 1.25, fn: n => 1 / n,
       sharp: eps => Math.floor(1 / eps),
       proof: eps => L(
         `Given ε = ${fmt(eps, 2)} > 0, choose N = ⌊1/ε⌋ = ${Math.floor(1 / eps)}. For all n > N, we have n > 1/ε, hence |1/n − 0| = 1/n < ε.`,
         `任给 ε = ${fmt(eps, 2)} > 0，取 N = ⌊1/ε⌋ = ${Math.floor(1 / eps)}。对一切 n > N，有 n > 1/ε，故 |1/n − 0| = 1/n < ε。`
       )},
      {id: 'alt', label: '(−1)ⁿ / n', labelZh: '(−1)ⁿ / n', L: 0, conv: true, ymin: -1.15, ymax: 0.75, fn: n => Math.pow(-1, n) / n,
       sharp: eps => Math.floor(1 / eps),
       proof: eps => L(
         `Given ε = ${fmt(eps, 2)} > 0, choose N = ⌊1/ε⌋ = ${Math.floor(1 / eps)}. Then |(−1)ⁿ/n − 0| = 1/n < ε for every n > N.`,
         `任给 ε = ${fmt(eps, 2)} > 0，取 N = ⌊1/ε⌋ = ${Math.floor(1 / eps)}。则对每个 n > N 均有 |(−1)ⁿ/n − 0| = 1/n < ε。`
       )},
      {id: 'rat', label: '(2n+1)/(n+3)', labelZh: '(2n+1)/(n+3)', L: 2, conv: true, ymin: 0.5, ymax: 2.5, fn: n => (2 * n + 1) / (n + 3),
       sharp: eps => Math.max(0, Math.floor(5 / eps - 3)),
       proof: eps => L(
         `Compute |aₙ − 2| = |(2n+1 − 2n − 6)/(n+3)| = 5/(n+3). To force 5/(n+3) < ε, take n > 5/ε − 3 = ${fmt(5 / eps - 3, 2)}, so N = ${Math.max(0, Math.floor(5 / eps - 3))} works.`,
         `计算 |aₙ − 2| = 5/(n+3)。要使 5/(n+3) < ε，只需 n > 5/ε − 3 = ${fmt(5 / eps - 3, 2)}，因此取 N = ${Math.max(0, Math.floor(5 / eps - 3))} 即可。`
       )},
      {id: 'geo', label: '(0.85)ⁿ', labelZh: '(0.85)ⁿ', L: 0, conv: true, ymin: -0.25, ymax: 1.15, fn: n => Math.pow(0.85, n),
       sharp: eps => eps >= 1 ? 0 : Math.floor(Math.log(eps) / Math.log(0.85)),
       proof: eps => L(
         `Given ε = ${fmt(eps, 2)} > 0, solve 0.85ⁿ < ε ⇒ n > ln(ε)/ln(0.85) ≈ ${fmt(Math.log(eps) / Math.log(0.85), 2)} (note ln 0.85 < 0 flips the inequality!).`,
         `任给 ε = ${fmt(eps, 2)} > 0，解 0.85ⁿ < ε ⇒ n > ln(ε)/ln(0.85) ≈ ${fmt(Math.log(eps) / Math.log(0.85), 2)}（注意 ln 0.85 < 0 会反转不等号方向！）。`
       )},
      {id: 'osc', label: '(−1)ⁿ (diverges)', labelZh: '(−1)ⁿ（发散）', L: 0, conv: false, ymin: -1.4, ymax: 1.4, fn: n => Math.pow(-1, n),
       sharp: null,
       proof: () => L(
         'Suppose (−1)ⁿ → L. Take ε = 1. For even n > N, |1 − L| < 1; for odd n > N, |−1 − L| < 1. By triangle inequality, 2 = |1 − (−1)| ≤ |1 − L| + |L + 1| < 2, contradiction!',
         '反证：假设 (−1)ⁿ → L，取 ε = 1。对偶数 n > N 有 |1 − L| < 1，对奇数 n > N 有 |−1 − L| < 1。由三角不等式得 2 ≤ |1 − L| + |L + 1| < 2，矛盾！'
       )},
      {id: 'unb', label: 'n / 12 (diverges)', labelZh: 'n / 12（发散）', L: 1.5, conv: false, ymin: -0.2, ymax: 4.0, fn: n => n / 12,
       sharp: null,
       proof: () => L(
         'Every convergent sequence is bounded. For any candidate L and M = |L| + 1, taking n > 12M gives n/12 > M, leaving any ε-band permanently.',
         '收敛数列必有界。对任意候选极限 L 与 M = |L| + 1，取 n > 12M 就有 n/12 > M，永久逃出任意 ε 邻域带。'
       )},
    ];
    const SETS = [
      {label: '{1 − 1/n : n ≥ 1}', sup: 1, hasMax: false, inf: 0, hasMin: true, min: -0.2, max: 1.35,
       pts: Array.from({length: 36}, (_, i) => 1 - 1 / (i + 1)), interval: null,
       witness: eps => { const k = Math.floor(1 / eps) + 1; return {x: 1 - 1 / k, txt: `1 − 1/${k} = ${fmt(1 - 1 / k, 4)}`}; },
       note: 'sup S = 1 ∉ S (no maximum!). For any ε > 0, pick n > 1/ε by the Archimedean property.',
       noteZh: 'sup S = 1 ∉ S（无最大值！）。对任意 ε > 0，由阿基米德性质取 n > 1/ε 即可。'},
      {label: '(−1, 2]', sup: 2, hasMax: true, inf: -1, hasMin: false, min: -1.5, max: 2.5,
       pts: [], interval: [-1, 2, false, true],
       witness: () => ({x: 2, txt: L('2 ∈ S itself', '2 ∈ S 本身')}),
       note: 'sup S = max S = 2 ∈ S, whereas inf S = −1 ∉ S (no minimum!).',
       noteZh: 'sup S = max S = 2 ∈ S，而 inf S = −1 ∉ S（无最小值！）。'},
      {label: '{q ∈ ℚ : q² < 2}', sup: Math.SQRT2, hasMax: false, inf: -Math.SQRT2, hasMin: false, min: -1.8, max: 1.8,
       pts: [], interval: [-Math.SQRT2, Math.SQRT2, false, false], rational: true,
       witness: eps => { const q = Math.floor((Math.SQRT2 - eps * 0.35) * 100) / 100; return {x: q, txt: `${q.toFixed(2)} ∈ ℚ (q² = ${(q * q).toFixed(4)} < 2)`}; },
       note: 'Bounded above in ℚ, yet sup S = √2 ∉ ℚ — the canonical proof that ℝ is complete while ℚ is not.',
       noteZh: '在 ℚ 中有上界，但 sup S = √2 ∉ ℚ——这正是 ℝ 完备而 ℚ 不完备的经典例证。'},
    ];

    let mode = 'seq', sIdx = 0, eps = 0.2, Nval = 6, setIdx = 0, setEps = 0.2;
    const NMAX = 42;

    host.innerHTML = `
      <div class="mode-tabs" role="tablist" aria-label="Convergence or supremum mode">
        <button type="button" class="on" role="tab" aria-selected="true" data-em="seq">ε–N Sequence Challenge</button>
        <button type="button" role="tab" aria-selected="false" data-em="sup">Supremum &amp; Completeness (W4)</button>
      </div>
      <div class="lab-grid">
        <div class="lab-stage-col">
          <div class="lab-well is-wide">
            <canvas id="cv-eps" class="is-static" aria-label="Epsilon-N convergence and supremum canvas"></canvas>
            <span class="lab-canvas-hint" data-e-hint>Filled dots = inside (L−ε, L+ε) · hollow dots = outside</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:.6rem">
            <span class="verdict-pill ok" data-e-verdict></span>
          </div>
          <div class="readouts" data-ep-ro></div>
          <details class="proof-hint"><summary>Show exam proof template for current choice</summary><p data-e-proof></p></details>
        </div>
        <div class="lab-ctrl" data-ep-seq>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Canonical sequences</span>
            <div class="chip-row" data-ep-pre></div>
          </div>
          <div class="ctrl-group">
            <div class="sl-item">
              <div class="sl-top"><label class="sl-name" for="ep-eps">ε <span class="sl-sub">band half-width</span></label><span class="sl-val" data-epv="eps">0.20</span></div>
              <div class="sl-wrap"><input id="ep-eps" class="lab-slider" type="range" min="0.03" max="1.1" step="0.01" value="0.20"></div>
            </div>
            <div class="sl-item">
              <div class="sl-top"><label class="sl-name" for="ep-n">N <span class="sl-sub">threshold index</span></label><span class="sl-val" data-epv="n">6</span></div>
              <div class="sl-wrap"><input id="ep-n" class="lab-slider" type="range" min="0" max="40" step="1" value="6"></div>
            </div>
            <div class="btn-row">
              <button type="button" class="lab-btn primary" data-ep-sharp>Find sharp N(ε)</button>
              <button type="button" class="lab-btn" data-ep-reset>Reset</button>
            </div>
          </div>
        </div>
        <div class="lab-ctrl" data-ep-sup hidden>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Bounded sets S ⊂ ℝ</span>
            <div class="chip-row" data-sup-pre></div>
          </div>
          <div class="ctrl-group">
            <div class="sl-item">
              <div class="sl-top"><label class="sl-name" for="sup-eps">ε <span class="sl-sub">step below sup S</span></label><span class="sl-val" data-supv="eps">0.20</span></div>
              <div class="sl-wrap"><input id="sup-eps" class="lab-slider" type="range" min="0.04" max="0.8" step="0.01" value="0.20"></div>
            </div>
            <p class="ctrl-hint" style="margin:0;line-height:1.45">Week 4 definition: <em>s</em> = sup <em>S</em> iff <em>s</em> is an upper bound and for every ε &gt; 0 there is some <em>x</em> ∈ <em>S</em> with <em>s</em> − ε &lt; <em>x</em> ≤ <em>s</em>.</p>
          </div>
        </div>
      </div>`;

    const canvas = host.querySelector('#cv-eps');
    const verdEl = host.querySelector('[data-e-verdict]');
    const roEl = host.querySelector('[data-ep-ro]');
    const proofEl = host.querySelector('[data-e-proof]');
    const hintEl = host.querySelector('[data-e-hint]');
    const slEps = host.querySelector('#ep-eps'), slN = host.querySelector('#ep-n');
    const slSup = host.querySelector('#sup-eps');
    const sharpBtn = host.querySelector('[data-ep-sharp]');

    const draw = setupCanvas(canvas, (ctx, w, h, P) => {
      ctx.fillStyle = P.well; ctx.fillRect(0, 0, w, h);
      const padL = 44, padR = 18, padT = 18, padB = 30;
      const pw = w - padL - padR, ph = h - padT - padB;
      if (mode === 'seq') {
        const sq = SEQS[sIdx];
        const X = n => padL + (n / NMAX) * pw;
        const Y = v => padT + ((sq.ymax - v) / (sq.ymax - sq.ymin)) * ph;

        // Horizontal minor grid
        ctx.strokeStyle = P.minor; ctx.lineWidth = 0.7;
        const step = (sq.ymax - sq.ymin) > 2.5 ? 1 : 0.5;
        for (let v = Math.ceil(sq.ymin / step) * step; v <= sq.ymax; v += step) {
          ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(w - padR, Y(v)); ctx.stroke();
          ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = P.faint; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(fmt(v, 1), padL - 6, Y(v));
        }
        // ε-band (14% amber fill, dashed edges)
        const yHi = Math.max(padT, Y(sq.L + eps)), yLo = Math.min(h - padB, Y(sq.L - eps));
        ctx.fillStyle = hexAlpha(P.eps, 0.14);
        ctx.fillRect(padL, yHi, pw, Math.max(0, yLo - yHi));
        ctx.save(); ctx.strokeStyle = P.eps; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.25;
        if (Y(sq.L + eps) >= padT && Y(sq.L + eps) <= h - padB) { ctx.beginPath(); ctx.moveTo(padL, Y(sq.L + eps)); ctx.lineTo(w - padR, Y(sq.L + eps)); ctx.stroke(); }
        if (Y(sq.L - eps) >= padT && Y(sq.L - eps) <= h - padB) { ctx.beginPath(); ctx.moveTo(padL, Y(sq.L - eps)); ctx.lineTo(w - padR, Y(sq.L - eps)); ctx.stroke(); }
        ctx.restore();

        // Limit line L (place label on clear side of tail dots)
        ctx.strokeStyle = P.axis; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(padL, Y(sq.L)); ctx.lineTo(w - padR, Y(sq.L)); ctx.stroke();
        const tailAbove = sq.fn(NMAX) >= sq.L;
        drawLabel(ctx, `L = ${fmt(sq.L, 1)}`, w - padR - 4, Y(sq.L) + (tailAbove ? 14 : -14), P.muted, 11.5, 'right');

        // Axes frame
        ctx.strokeStyle = P.axis; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, h - padB); ctx.lineTo(w - padR, h - padB); ctx.stroke();
        ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = P.faint; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (let n = 5; n <= NMAX; n += 5) ctx.fillText(String(n), X(n), h - padB + 6);

        // Threshold N line
        const xn = X(Nval);
        ctx.save(); ctx.strokeStyle = P.root; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(xn, padT); ctx.lineTo(xn, h - padB); ctx.stroke(); ctx.restore();
        drawLabel(ctx, `N=${Nval}`, Math.min(w - padR - 26, xn + 5), padT + 12, P.root, 12, 'left');

        // Points: filled inside band, hollow outside band
        let firstFail = -1;
        for (let n = 1; n <= NMAX; n++) {
          const val = sq.fn(n);
          const inside = Math.abs(val - sq.L) < eps - 1e-12;
          const afterN = n > Nval;
          if (afterN && !inside && firstFail < 0) firstFail = n;
          const py = Y(val);
          if (py < padT - 4 || py > h - padB + 4) continue;
          const px = X(n);
          ctx.beginPath(); ctx.arc(px, py, afterN ? 4 : 3.3, 0, Math.PI * 2);
          if (inside) {
            ctx.fillStyle = afterN ? P.detPos : P.muted;
            ctx.fill();
          } else {
            ctx.fillStyle = P.well; ctx.fill();
            ctx.lineWidth = afterN ? 2 : 1.4;
            ctx.strokeStyle = afterN ? P.detNeg : P.faint;
            ctx.stroke();
            if (n === firstFail) {
              ctx.beginPath(); ctx.arc(px, py, 8.5, 0, Math.PI * 2);
              ctx.strokeStyle = P.detNeg; ctx.lineWidth = 1.3; ctx.stroke();
            }
          }
        }
      } else {
        const st = SETS[setIdx];
        const X = v => padL + ((v - st.min) / (st.max - st.min)) * pw;
        const ym = h * 0.54;
        // Band (sup - eps, sup]
        const x1 = X(st.sup - setEps), x2 = X(st.sup);
        ctx.fillStyle = hexAlpha(P.eps, 0.16);
        ctx.fillRect(x1, ym - 46, Math.max(2, x2 - x1), 92);
        ctx.save(); ctx.strokeStyle = P.eps; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(x1, ym - 46); ctx.lineTo(x1, ym + 46); ctx.stroke(); ctx.restore();
        // Number line
        ctx.strokeStyle = P.axis; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(padL, ym); ctx.lineTo(w - padR, ym); ctx.stroke();
        ctx.font = `500 10.5px ${MONO}`; ctx.fillStyle = P.faint; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (let v = Math.ceil(st.min * 2) / 2; v <= st.max; v += 0.5) {
          ctx.beginPath(); ctx.moveTo(X(v), ym - 4); ctx.lineTo(X(v), ym + 4); ctx.stroke();
          ctx.fillText(fmt(v, 1), X(v), ym + 10);
        }
        // Interval or points
        if (st.interval) {
          const [lo, hi, cLo, cHi] = st.interval;
          ctx.save();
          ctx.strokeStyle = P.detPos; ctx.lineWidth = 5;
          if (st.rational) ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(X(lo), ym); ctx.lineTo(X(hi), ym); ctx.stroke();
          ctx.restore();
          [[lo, cLo], [hi, cHi]].forEach(([v, cl]) => {
            ctx.beginPath(); ctx.arc(X(v), ym, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = cl ? P.detPos : P.well; ctx.fill();
            ctx.strokeStyle = P.detPos; ctx.lineWidth = 2; ctx.stroke();
          });
        } else {
          st.pts.forEach(v => {
            ctx.beginPath(); ctx.arc(X(v), ym, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = v > st.sup - setEps ? P.detPos : P.e1; ctx.fill();
          });
        }
        // sup vertical line
        ctx.strokeStyle = P.root; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x2, ym - 54); ctx.lineTo(x2, ym + 36); ctx.stroke();
        drawLabel(ctx, `sup S = ${fmt(st.sup, 3)}`, x2, ym - 66, P.root, 12.5, 'center');
        drawLabel(ctx, `sup−ε`, x1, ym - 54, P.eps, 11.5, 'center');
        // Witness point
        const wit = st.witness(setEps);
        const xw = X(wit.x);
        ctx.beginPath(); ctx.arc(xw, ym, 7.5, 0, Math.PI * 2);
        ctx.strokeStyle = P.ok; ctx.lineWidth = 2; ctx.stroke();
        drawLabel(ctx, L('witness x ∈ S', '见证点 x ∈ S'), xw, ym + 34, P.ok, 11.5, 'center');
      }
    });

    function update() {
      if (mode === 'seq') {
        const sq = SEQS[sIdx];
        hintEl.textContent = L('Filled dots = inside (L−ε, L+ε) · hollow dots = outside', '实心点 = 落在 (L−ε, L+ε) 内 · 空心点 = 在邻域带外');
        host.querySelector('[data-epv="eps"]').textContent = eps.toFixed(2);
        host.querySelector('[data-epv="n"]').textContent = String(Nval);
        slEps.value = eps; slN.value = Nval;
        sharpBtn.disabled = !sq.conv;
        let firstFail = -1;
        for (let n = Nval + 1; n <= Math.max(NMAX, 200); n++) {
          if (Math.abs(sq.fn(n) - sq.L) >= eps - 1e-12) { firstFail = n; break; }
        }
        const sharpN = sq.conv ? sq.sharp(eps) : null;
        if (!sq.conv) {
          verdEl.className = 'verdict-pill bad';
          verdEl.textContent = L(
            `✕ Diverges — fails at n = ${firstFail > 0 ? firstFail : '∞'} (no single L works)`,
            `✕ 发散——在 n = ${firstFail > 0 ? firstFail : '∞'} 处失效（不存在极限 L）`
          );
        } else if (Nval >= sharpN) {
          verdEl.className = 'verdict-pill ok';
          verdEl.textContent = L(
            `✓ Holds for ALL n > ${Nval} (sharp N(ε) = ${sharpN})`,
            `✓ 对所有 n > ${Nval} 均成立（紧界 N(ε) = ${sharpN}）`
          );
        } else {
          verdEl.className = 'verdict-pill bad';
          verdEl.textContent = L(
            `✕ Too small! Fails at n = ${firstFail} (need N ≥ ${sharpN})`,
            `✕ N 太小！在 n = ${firstFail} 处超出邻域带（需 N ≥ ${sharpN}）`
          );
        }
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">${L('Band', '邻域带')} <span class="keep-case">(L − ε, L + ε)</span></span><span class="ro-val">(${fmt(sq.L - eps)}, ${fmt(sq.L + eps)})</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Your', '你的')} <span class="keep-case">N</span></span><span class="ro-val">${Nval}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('Sharp', '紧界')} <span class="keep-case">N(ε)</span></span><span class="ro-val ${sq.conv ? 'is-pos' : 'is-warn'}">${sq.conv ? sharpN : L('None', '不存在')}</span></div>
          <div class="ro-box"><span class="ro-lbl"><span class="keep-case">|aₙ₊₁ − L|</span></span><span class="ro-val">${fmt(Math.abs(sq.fn(Nval + 1) - sq.L), 3)}</span></div>`;
        proofEl.textContent = sq.proof(eps);
      } else {
        const st = SETS[setIdx];
        hintEl.textContent = L('Amber strip = (sup S − ε, sup S] · ringed point witnesses x ∈ S', '琥珀色区域 = (sup S − ε, sup S] · 外圈点为见证元 x ∈ S');
        host.querySelector('[data-supv="eps"]').textContent = setEps.toFixed(2);
        const wit = st.witness(setEps);
        verdEl.className = 'verdict-pill ok';
        verdEl.textContent = L(
          `✓ Found x = ${wit.txt} with sup S − ε < x ≤ sup S`,
          `✓ 找到见证点 x = ${wit.txt}，满足 sup S − ε < x ≤ sup S`
        );
        roEl.innerHTML = `
          <div class="ro-box"><span class="ro-lbl">${L('sup S', '上确界 sup S')}</span><span class="ro-val is-pos">${fmt(st.sup, 4)}</span><span class="ctrl-hint">${st.hasMax ? L('∈ S (so max S exists)', '∈ S（最大值存在）') : L('∉ S (no maximum)', '∉ S（无最大值）')}</span></div>
          <div class="ro-box"><span class="ro-lbl">${L('inf S', '下确界 inf S')}</span><span class="ro-val">${fmt(st.inf, 4)}</span><span class="ctrl-hint">${st.hasMin ? L('∈ S (so min S exists)', '∈ S（最小值存在）') : L('∉ S (no minimum)', '∉ S（无最小值）')}</span></div>
          <div class="ro-box"><span class="ro-lbl"><span class="keep-case">sup S − ε</span></span><span class="ro-val">${fmt(st.sup - setEps, 4)}</span><span class="ctrl-hint">${L('not an upper bound', '不再是上界')}</span></div>`;
        proofEl.textContent = isZh() ? st.noteZh : st.note;
      }
      draw();
    }

    const pre = host.querySelector('[data-ep-pre]');
    SEQS.forEach((s, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = s.label;
      b.addEventListener('click', () => { sIdx = i; pre.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); trackLab('epsilon-n', s.id); update(); });
      pre.appendChild(b);
    });
    const spre = host.querySelector('[data-sup-pre]');
    SETS.forEach((s, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = s.label;
      b.addEventListener('click', () => { setIdx = i; spre.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); trackLab('epsilon-n', 'set' + i); update(); });
      spre.appendChild(b);
    });
    function syncEpsLang() {
      const zh = isZh();
      host.querySelector('[data-em="seq"]').textContent = L('ε–N Sequence Challenge', 'ε–N 数列收敛挑战');
      host.querySelector('[data-em="sup"]').textContent = L('Supremum & Completeness (W4)', '上确界与完备性 (W4)');
      const ps = host.querySelector('.proof-hint summary');
      if (ps) ps.textContent = L('Show exam proof template for current choice', '查看当前情形的考试证明模板');
      const seqPane = host.querySelector('[data-ep-seq]');
      const slbl = seqPane.querySelector('.ctrl-lbl');
      if (slbl) slbl.textContent = L('Canonical sequences', '经典数列');
      const subs = seqPane.querySelectorAll('.sl-sub');
      if (subs[0]) subs[0].textContent = L('band half-width', '邻域半宽');
      if (subs[1]) subs[1].textContent = L('threshold index', '阈值指标');
      sharpBtn.textContent = L('Find sharp N(ε)', '寻找紧 N(ε)');
      host.querySelector('[data-ep-reset]').textContent = L('Reset', '重置');
      pre.querySelectorAll('.chip').forEach((b, i) => { b.textContent = zh ? SEQS[i].labelZh : SEQS[i].label; });
      const supPane = host.querySelector('[data-ep-sup]');
      const upl = supPane.querySelector('.ctrl-lbl');
      if (upl) upl.textContent = L('Bounded sets S ⊂ ℝ', '有界集合 S ⊂ ℝ');
      const ups = supPane.querySelector('.sl-sub');
      if (ups) ups.textContent = L('step below sup S', '低于 sup S 的步长');
      const upNote = supPane.querySelector('p.ctrl-hint');
      if (upNote) upNote.innerHTML = zh
        ? '第 4 周定义：<em>s</em> = sup <em>S</em> 当且仅当 <em>s</em> 是上界，且对任意 ε &gt; 0 存在 <em>x</em> ∈ <em>S</em> 使 <em>s</em> − ε &lt; <em>x</em> ≤ <em>s</em>。'
        : 'Week 4 definition: <em>s</em> = sup <em>S</em> iff <em>s</em> is an upper bound and for every ε &gt; 0 there is some <em>x</em> ∈ <em>S</em> with <em>s</em> − ε &lt; <em>x</em> ≤ <em>s</em>.';
      update();
    }
    host.querySelectorAll('[data-em]').forEach(btn => btn.addEventListener('click', () => {
      mode = btn.dataset.em;
      host.querySelectorAll('[data-em]').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
      host.querySelector('[data-ep-seq]').hidden = mode !== 'seq';
      host.querySelector('[data-ep-sup]').hidden = mode !== 'sup';
      trackLab('epsilon-n', mode);
      update();
    }));
    slEps.addEventListener('input', () => { eps = parseFloat(slEps.value); trackLab('epsilon-n'); update(); });
    slN.addEventListener('input', () => { Nval = parseInt(slN.value, 10); trackLab('epsilon-n'); update(); });
    slSup.addEventListener('input', () => { setEps = parseFloat(slSup.value); trackLab('epsilon-n'); update(); });
    bindDblClickReset(slEps, 0.2, v => { eps = v; update(); });
    bindDblClickReset(slN, 6, v => { Nval = v; update(); });
    bindDblClickReset(slSup, 0.2, v => { setEps = v; update(); });
    sharpBtn.addEventListener('click', () => {
      const sq = SEQS[sIdx];
      if (!sq.conv) return;
      const sh = sq.sharp(eps);
      Nval = Math.min(40, sh);
      trackLab('epsilon-n', 'sharp');
      update();
    });
    host.querySelector('[data-ep-reset]').addEventListener('click', () => { eps = 0.2; Nval = 6; trackLab('epsilon-n', 'reset'); update(); });
    syncEpsLang();
    langSyncers.push(syncEpsLang);
  })();

  // =========================================================================
  // PM-4: Function Bijection Mapper & Logic Truth-Table Explorer
  // =========================================================================
  (() => {
    const host = document.getElementById('mount-bijection-logic');
    if (!host) return;
    let tab = 'func';
    let nA = 3, nB = 3;
    let edges = new Set(['0-1', '1-0', '2-2']); // "a-b"
    let selA = null, inspectB = null;

    const TRUTH_ITEMS = [
      {id: 'contra', name: 'Contrapositive (P⇒Q ≡ ¬Q⇒¬P)', zh: '逆否命题 (P⇒Q ≡ ¬Q⇒¬P)', vars: ['P', 'Q'],
       cols: [{h: 'P ⇒ Q', fn: v => !v.P || v.Q}, {h: '¬Q', fn: v => !v.Q}, {h: '¬P', fn: v => !v.P}, {h: '¬Q ⇒ ¬P', fn: v => v.Q || !v.P}], cmp: [0, 3]},
      {id: 'disj', name: 'Implication (P⇒Q ≡ ¬P∨Q)', zh: '蕴含等价 (P⇒Q ≡ ¬P∨Q)', vars: ['P', 'Q'],
       cols: [{h: '¬P', fn: v => !v.P}, {h: 'P ⇒ Q', fn: v => !v.P || v.Q}, {h: '¬P ∨ Q', fn: v => !v.P || v.Q}], cmp: [1, 2]},
      {id: 'conv', name: 'Converse fallacy (P⇒Q ≢ Q⇒P)', zh: '逆命题谬误 (P⇒Q ≢ Q⇒P)', vars: ['P', 'Q'],
       cols: [{h: 'P ⇒ Q', fn: v => !v.P || v.Q}, {h: 'Q ⇒ P', fn: v => !v.Q || v.P}], cmp: [0, 1]},
      {id: 'negimp', name: 'Negation ¬(P⇒Q) ≡ P∧¬Q', zh: '蕴含否定 ¬(P⇒Q) ≡ P∧¬Q', vars: ['P', 'Q'],
       cols: [{h: 'P ⇒ Q', fn: v => !v.P || v.Q}, {h: '¬(P ⇒ Q)', fn: v => v.P && !v.Q}, {h: 'P ∧ ¬Q', fn: v => v.P && !v.Q}], cmp: [1, 2]},
      {id: 'dm1', name: 'De Morgan I: ¬(P∧Q) ≡ ¬P∨¬Q', zh: '德摩根律 I：¬(P∧Q) ≡ ¬P∨¬Q', vars: ['P', 'Q'],
       cols: [{h: 'P ∧ Q', fn: v => v.P && v.Q}, {h: '¬(P ∧ Q)', fn: v => !(v.P && v.Q)}, {h: '¬P ∨ ¬Q', fn: v => !v.P || !v.Q}], cmp: [1, 2]},
      {id: 'dm2', name: 'De Morgan II: ¬(P∨Q) ≡ ¬P∧¬Q', zh: '德摩根律 II：¬(P∨Q) ≡ ¬P∧¬Q', vars: ['P', 'Q'],
       cols: [{h: 'P ∨ Q', fn: v => v.P || v.Q}, {h: '¬(P ∨ Q)', fn: v => !(v.P || v.Q)}, {h: '¬P ∧ ¬Q', fn: v => !v.P && !v.Q}], cmp: [1, 2]},
      {id: 'dist', name: 'Distributivity (3 vars)', zh: '分配律（3 变量）', vars: ['P', 'Q', 'R'],
       cols: [{h: 'Q ∨ R', fn: v => v.Q || v.R}, {h: 'P ∧ (Q ∨ R)', fn: v => v.P && (v.Q || v.R)}, {h: '(P∧Q) ∨ (P∧R)', fn: v => (v.P && v.Q) || (v.P && v.R)}], cmp: [1, 2]},
    ];
    let tIdx = 0, quizMode = false, quizAns = {};

    host.innerHTML = `
      <div class="mode-tabs" role="tablist" aria-label="Function or logic tool">
        <button type="button" class="on" role="tab" aria-selected="true" data-blm="func">Function Bijection Mapper</button>
        <button type="button" role="tab" aria-selected="false" data-blm="logic">Logic Truth Tables &amp; Quiz</button>
      </div>
      <div class="lab-grid" data-bl-func>
        <div class="lab-stage-col">
          <div class="lab-well" style="padding:.8rem">
            <svg class="bij-svg" viewBox="0 0 460 280" data-bij-svg role="img" aria-label="Bipartite function diagram from A to B"></svg>
          </div>
          <div class="prop-badges" data-bij-badges></div>
          <div class="readouts" data-bij-ro></div>
        </div>
        <div class="lab-ctrl">
          <div class="ctrl-group">
            <span class="ctrl-lbl">How to edit</span>
            <p class="ctrl-hint" style="margin:0;line-height:1.45">Click an element in <strong>A</strong>, then click an element in <strong>B</strong> to add/remove an arrow. Click any arrow to delete it. Click an element in <strong>B</strong> alone to highlight its preimage f⁻¹({y}).</p>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Quick presets</span>
            <div class="chip-row" data-bij-pre>
              <button type="button" class="chip on" data-bp="bij">Bijection</button>
              <button type="button" class="chip" data-bp="inj">Injective only</button>
              <button type="button" class="chip" data-bp="surj">Surjective only</button>
              <button type="button" class="chip" data-bp="neither">Neither</button>
              <button type="button" class="chip" data-bp="bad">Not well-defined</button>
              <button type="button" class="chip" data-bp="clear">Clear arrows</button>
            </div>
          </div>
          <div class="ctrl-group">
            <span class="ctrl-lbl">Set sizes |A| and |B|</span>
            <div class="sl-grid-2">
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="bj-a">|A|</label><span class="sl-val" data-bjv="a">3</span></div><div class="sl-wrap"><input id="bj-a" class="lab-slider" type="range" min="2" max="5" step="1" value="3"></div></div>
              <div class="sl-item"><div class="sl-top"><label class="sl-name" for="bj-b">|B|</label><span class="sl-val" data-bjv="b">3</span></div><div class="sl-wrap"><input id="bj-b" class="lab-slider" type="range" min="2" max="5" step="1" value="3"></div></div>
            </div>
          </div>
        </div>
      </div>
      <div class="lab-grid lab-wide-grid" data-bl-logic hidden>
        <div class="lab-stage-col">
          <div class="chip-row" data-tt-pre></div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem;font-family:var(--sans)">
            <span class="verdict-pill ok" data-tt-verd></span>
            <label class="lab-check"><input type="checkbox" data-tt-quiz> Quiz mode (hide final column &amp; test yourself)</label>
          </div>
          <div class="tt-wrap" data-tt-wrap></div>
          <div class="ctrl-lbl" style="margin-top:.35rem">Quantifier negation quick reference (MATH10027 Week 2)</div>
          <div class="quant-strip">
            <div><strong>¬(∀x ∈ X, P(x))</strong> &ensp;≡&ensp; ∃x ∈ X, ¬P(x)</div>
            <div><strong>¬(∃x ∈ X, P(x))</strong> &ensp;≡&ensp; ∀x ∈ X, ¬P(x)</div>
            <div><strong>¬(∀ε &gt; 0 ∃N, P)</strong> &ensp;≡&ensp; ∃ε &gt; 0 ∀N, ¬P</div>
          </div>
        </div>
      </div>`;

    const svg = host.querySelector('[data-bij-svg]');
    const badgesEl = host.querySelector('[data-bij-badges]');
    const bijRo = host.querySelector('[data-bij-ro]');
    const slA = host.querySelector('#bj-a'), slB = host.querySelector('#bj-b');
    const aLbl = i => String(i + 1);
    const bLbl = j => String.fromCharCode(97 + j);

    function analyseFunc() {
      const out = Array.from({length: nA}, () => []);
      const inc = Array.from({length: nB}, () => []);
      for (const e of edges) {
        const [i, j] = e.split('-').map(Number);
        if (i < nA && j < nB) { out[i].push(j); inc[j].push(i); }
      }
      const missing = out.findIndex(a => a.length === 0);
      const multi = out.findIndex(a => a.length > 1);
      const well = missing < 0 && multi < 0;
      const dupB = inc.findIndex(a => a.length > 1);
      const missB = inc.findIndex(a => a.length === 0);
      const inj = well && dupB < 0;
      const surj = well && missB < 0;
      const bij = inj && surj;
      let why = '';
      if (missing >= 0) why = L(`Not well-defined: ${aLbl(missing)} ∈ A has no image.`, `非良定义：${aLbl(missing)} ∈ A 没有对应像。`);
      else if (multi >= 0) why = L(`Not well-defined: ${aLbl(multi)} ∈ A maps to multiple targets (${out[multi].map(bLbl).join(', ')}).`, `非良定义：${aLbl(multi)} ∈ A 映射到多个目标（${out[multi].map(bLbl).join(', ')}）。`);
      else if (bij) why = L('Every element of B has a unique preimage ⇒ inverse f⁻¹ : B → A exists!', 'B 中每个元素都有唯一原像 ⇒ 逆函数 f⁻¹ : B → A 存在！');
      else {
        const bits = [];
        if (!inj) bits.push(L(`Not injective: f(${aLbl(inc[dupB][0])}) = f(${aLbl(inc[dupB][1])}) = ${bLbl(dupB)}`, `非单射：f(${aLbl(inc[dupB][0])}) = f(${aLbl(inc[dupB][1])}) = ${bLbl(dupB)}`));
        if (!surj) bits.push(L(`Not surjective: ${bLbl(missB)} ∉ im(f)`, `非满射：${bLbl(missB)} ∉ im(f)`));
        why = bits.join(' · ') + (isZh() ? '。' : '.');
      }
      const im = [];
      for (let j = 0; j < nB; j++) if (inc[j].length) im.push(bLbl(j));
      return {out, inc, well, inj, surj, bij, why, im};
    }

    function renderFunc() {
      slA.value = nA; slB.value = nB;
      host.querySelector('[data-bjv="a"]').textContent = String(nA);
      host.querySelector('[data-bjv="b"]').textContent = String(nB);
      const info = analyseFunc();
      const yPos = (idx, n) => 56 + ((204) * (idx + 0.5)) / n;
      const xA = 128, xB = 332;

      let s = `<defs><marker id="bij-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--cv-root)"/></marker>
        <marker id="bij-arr-hi" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--cv-det-pos)"/></marker></defs>`;
      // Domain / codomain ovals
      s += `<rect x="78" y="34" width="100" height="232" rx="48" fill="var(--card)" stroke="var(--cv-major)" stroke-width="1.4"/>`;
      s += `<rect x="282" y="34" width="100" height="232" rx="48" fill="var(--card)" stroke="var(--cv-major)" stroke-width="1.4"/>`;
      s += `<text x="128" y="21" text-anchor="middle" font-family="Charter,Georgia,serif" font-style="italic" font-weight="700" font-size="14" fill="var(--ink)">${L('A (domain)', 'A（定义域）')}</text>`;
      s += `<text x="332" y="21" text-anchor="middle" font-family="Charter,Georgia,serif" font-style="italic" font-weight="700" font-size="14" fill="var(--ink)">${L('B (codomain)', 'B（陪域）')}</text>`;

      // Arrows
      for (const e of edges) {
        const [i, j] = e.split('-').map(Number);
        if (i >= nA || j >= nB) continue;
        const y1 = yPos(i, nA), y2 = yPos(j, nB);
        const hi = inspectB === j;
        const stroke = hi ? 'var(--cv-det-pos)' : 'var(--cv-root)';
        s += `<path class="bij-edge" data-edge="${e}" d="M${xA + 18},${y1} C${xA + 86},${y1} ${xB - 86},${y2} ${xB - 20},${y2}" fill="none" stroke="${stroke}" stroke-width="${hi ? 3 : 2.1}" marker-end="url(#${hi ? 'bij-arr-hi' : 'bij-arr'})"><title>Click to remove ${aLbl(i)} → ${bLbl(j)}</title></path>`;
      }
      // Nodes in A
      for (let i = 0; i < nA; i++) {
        const y = yPos(i, nA), isSel = selA === i;
        const bad = info.out[i].length !== 1;
        const isPre = inspectB !== null && info.inc[inspectB].includes(i);
        s += `<g class="bij-node" data-na="${i}" tabindex="0" role="button" aria-label="Domain element ${aLbl(i)}">
          <circle cx="${xA}" cy="${y}" r="16" fill="${isSel ? 'var(--ink)' : isPre ? 'var(--tint)' : 'var(--well)'}" stroke="${isSel ? 'var(--ink)' : isPre ? 'var(--cv-det-pos)' : bad ? 'var(--cv-eps)' : 'var(--ink)'}" stroke-width="${isSel || isPre ? 2.4 : 1.4}"/>
          <text x="${xA}" y="${y + 5}" text-anchor="middle" font-family="ui-monospace,monospace" font-weight="700" font-size="13.5" fill="${isSel ? 'var(--paper)' : 'var(--ink)'}">${aLbl(i)}</text></g>`;
      }
      // Nodes in B
      for (let j = 0; j < nB; j++) {
        const y = yPos(j, nB), isIns = inspectB === j;
        const hit = info.inc[j].length;
        s += `<g class="bij-node" data-nb="${j}" tabindex="0" role="button" aria-label="Codomain element ${bLbl(j)}">
          <circle cx="${xB}" cy="${y}" r="16" fill="${isIns ? 'var(--cv-det-pos)' : hit > 0 ? 'var(--well)' : 'var(--card)'}" stroke="${isIns ? 'var(--cv-det-pos)' : hit > 1 ? 'var(--cv-eps)' : 'var(--ink)'}" stroke-width="${isIns || hit > 1 ? 2.2 : 1.4}" stroke-dasharray="${hit === 0 ? '3 2' : 'none'}"/>
          <text x="${xB}" y="${y + 5}" text-anchor="middle" font-family="Charter,Georgia,serif" font-style="italic" font-weight="700" font-size="14" fill="${isIns ? '#fff' : 'var(--ink)'}">${bLbl(j)}</text></g>`;
      }
      svg.innerHTML = s;

      const mk = (lbl, ok, na = false) => `<span class="prop-badge ${na ? '' : ok ? 'yes' : 'no'}">${na ? '–' : ok ? '✓' : '✕'} ${lbl}</span>`;
      badgesEl.innerHTML = [
        mk(L('Well-defined', '良定义'), info.well),
        mk(L('Injective (1-to-1)', '单射 (1-对-1)'), info.inj, !info.well),
        mk(L('Surjective (onto)', '满射 (映上)'), info.surj, !info.well),
        mk(L('Bijective', '双射'), info.bij, !info.well),
        mk(L('Invertible', '可逆'), info.bij, !info.well),
      ].join('');

      const preTxt = inspectB !== null ? `f⁻¹({${bLbl(inspectB)}}) = {${info.inc[inspectB].map(aLbl).join(', ') || '∅'}}` : L('Click any b ∈ B', '点击任意 b ∈ B');
      bijRo.innerHTML = `
        <div class="ro-box" style="grid-column:span 2"><span class="ro-lbl">${L('Verdict / witness', '判定与反例')}</span><span class="ro-val is-serif">${esc(info.why)}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Image', '像集')} <span class="keep-case">im(f)</span></span><span class="ro-val">{${info.im.join(', ') || '∅'}}</span></div>
        <div class="ro-box"><span class="ro-lbl">${L('Preimage inspector', '原像查看器')}</span><span class="ro-val">${preTxt}</span></div>`;
    }

    svg.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const node = e.target.closest('[data-na],[data-nb]');
      if (!node) return;
      e.preventDefault();
      node.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });

    svg.addEventListener('click', e => {
      const ed = e.target.closest('[data-edge]');
      if (ed) { edges.delete(ed.dataset.edge); host.querySelectorAll('[data-bp]').forEach(x => x.classList.remove('on')); renderFunc(); return; }
      const na = e.target.closest('[data-na]');
      if (na) {
        const i = parseInt(na.dataset.na, 10);
        selA = selA === i ? null : i; inspectB = null; renderFunc(); return;
      }
      const nb = e.target.closest('[data-nb]');
      if (nb) {
        const j = parseInt(nb.dataset.nb, 10);
        if (selA !== null) {
          const key = `${selA}-${j}`;
          edges.has(key) ? edges.delete(key) : edges.add(key);
          selA = null;
          host.querySelectorAll('[data-bp]').forEach(x => x.classList.remove('on'));
        } else {
          inspectB = inspectB === j ? null : j;
        }
        renderFunc();
      }
    });

    host.querySelectorAll('[data-bp]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.bp; selA = null; inspectB = null;
      host.querySelectorAll('[data-bp]').forEach(x => x.classList.toggle('on', x === b));
      if (k === 'bij') { nA = 3; nB = 3; edges = new Set(['0-1', '1-0', '2-2']); }
      else if (k === 'inj') { nA = 3; nB = 4; edges = new Set(['0-0', '1-2', '2-3']); }
      else if (k === 'surj') { nA = 4; nB = 3; edges = new Set(['0-0', '1-1', '2-1', '3-2']); }
      else if (k === 'neither') { nA = 3; nB = 3; edges = new Set(['0-0', '1-0', '2-1']); }
      else if (k === 'bad') { nA = 3; nB = 3; edges = new Set(['0-0', '0-1', '1-2']); }
      else if (k === 'clear') { edges = new Set(); }
      trackLab('bijection-logic', k);
      renderFunc();
    }));
    const prune = () => { for (const e of [...edges]) { const [i, j] = e.split('-').map(Number); if (i >= nA || j >= nB) edges.delete(e); } };
    slA.addEventListener('input', () => { nA = parseInt(slA.value, 10); prune(); selA = null; trackLab('bijection-logic'); renderFunc(); });
    slB.addEventListener('input', () => { nB = parseInt(slB.value, 10); prune(); inspectB = null; trackLab('bijection-logic'); renderFunc(); });

    // Logic truth table
    const ttPre = host.querySelector('[data-tt-pre]');
    const ttVerd = host.querySelector('[data-tt-verd]');
    const ttWrap = host.querySelector('[data-tt-wrap]');
    TRUTH_ITEMS.forEach((it, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = it.name;
      b.addEventListener('click', () => {
        tIdx = i; quizAns = {};
        ttPre.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
        trackLab('bijection-logic', it.id);
        renderTruth();
      });
      ttPre.appendChild(b);
    });

    function renderTruth() {
      const it = TRUTH_ITEMS[tIdx];
      const nv = it.vars.length, rows = 1 << nv;
      let diffs = 0, correct = 0, answered = 0;
      const body = [];
      for (let m = rows - 1; m >= 0; m--) {
        const env = {};
        it.vars.forEach((vn, k) => { env[vn] = Boolean((m >> (nv - 1 - k)) & 1); });
        const vals = it.cols.map(c => c.fn(env));
        const same = vals[it.cmp[0]] === vals[it.cmp[1]];
        if (!same) diffs++;
        const rIdx = rows - 1 - m;
        const vCells = it.vars.map(vn => `<td class="${env[vn] ? 'is-t' : 'is-f'}">${env[vn] ? 'T' : 'F'}</td>`).join('');
        const cCells = vals.map((val, ci) => {
          if (quizMode && ci === it.cols.length - 1) {
            const g = quizAns[rIdx];
            let cls = 'tt-quiz-btn', txt = '?';
            if (g !== undefined) {
              answered++;
              const ok = g === val;
              if (ok) correct++;
              cls += ok ? ' is-right' : ' is-wrong';
              txt = (g ? 'T' : 'F') + (ok ? ' ✓' : ' ✕');
            }
            return `<td><button type="button" class="${cls}" data-qr="${rIdx}" aria-label="Toggle truth value row ${rIdx + 1}">${txt}</button></td>`;
          }
          return `<td class="${val ? 'is-t' : 'is-f'}">${val ? 'T' : 'F'}</td>`;
        }).join('');
        body.push(`<tr class="${!same && !quizMode ? 'is-diff' : ''}">${vCells}${cCells}</tr>`);
      }
      ttWrap.innerHTML = `<table class="tt-table"><thead><tr>${it.vars.map(v => `<th>${v}</th>`).join('')}${it.cols.map(c => `<th>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody></table>`;
      if (quizMode) {
        ttVerd.className = 'verdict-pill ' + (answered === rows && correct === rows ? 'ok' : 'bad');
        ttVerd.textContent = answered === rows && correct === rows
          ? L(`✓ Perfect! ${correct}/${rows} rows right.`, `✓ 全部正确！${correct}/${rows} 行通过。`)
          : L(`Quiz: ${correct}/${answered} checked (${rows - answered} left) — click ? to cycle T/F`, `测验：已答对 ${correct}/${answered}（剩余 ${rows - answered} 行）——点击 ? 切换 T/F`);
        ttWrap.querySelectorAll('[data-qr]').forEach(btn => btn.addEventListener('click', () => {
          const ri = parseInt(btn.dataset.qr, 10);
          quizAns[ri] = quizAns[ri] === undefined ? true : quizAns[ri] === true ? false : undefined;
          if (quizAns[ri] === undefined) delete quizAns[ri];
          renderTruth();
        }));
      } else {
        ttVerd.className = 'verdict-pill ' + (diffs === 0 ? 'ok' : 'bad');
        ttVerd.textContent = diffs === 0
          ? L(`✓ Logically equivalent: “${it.cols[it.cmp[0]].h}” and “${it.cols[it.cmp[1]].h}” agree on all ${rows} rows.`, `✓ 逻辑等价：“${it.cols[it.cmp[0]].h}” 与 “${it.cols[it.cmp[1]].h}” 在全部 ${rows} 行真值完全一致。`)
          : L(`✕ NOT equivalent: differs on ${diffs} highlighted counterexample row${diffs === 1 ? '' : 's'}.`, `✕ 不等价：在 ${diffs} 个高亮反例行上真值不同。`);
      }
    }

    function syncBijLang() {
      const zh = isZh();
      host.querySelector('[data-blm="func"]').textContent = L('Function Bijection Mapper', '函数双射映射器');
      host.querySelector('[data-blm="logic"]').textContent = L('Logic Truth Tables & Quiz', '逻辑真值表与测验');
      const fp = host.querySelector('[data-bl-func]');
      const fl = fp.querySelectorAll('.ctrl-lbl');
      if (fl[0]) fl[0].textContent = L('How to edit', '操作说明');
      if (fl[1]) fl[1].textContent = L('Quick presets', '快速预设');
      if (fl[2]) fl[2].textContent = L('Set sizes |A| and |B|', '集合大小 |A| 与 |B|');
      const how = fp.querySelector('p.ctrl-hint');
      if (how) how.innerHTML = zh
        ? '先点击 <strong>A</strong> 中元素，再点击 <strong>B</strong> 中元素即可添加/移除箭头；点击任意箭头删除；单独点击 <strong>B</strong> 中元素高亮其原像 f⁻¹({y})。'
        : 'Click an element in <strong>A</strong>, then click an element in <strong>B</strong> to add/remove an arrow. Click any arrow to delete it. Click an element in <strong>B</strong> alone to highlight its preimage f⁻¹({y}).';
      const bpMap = {
        bij: ['Bijection', '双射'],
        inj: ['Injective only', '仅单射'],
        surj: ['Surjective only', '仅满射'],
        neither: ['Neither', '既非单射也非满射'],
        bad: ['Not well-defined', '非良定义'],
        clear: ['Clear arrows', '清空箭头'],
      };
      host.querySelectorAll('[data-bp]').forEach(b => { const p = bpMap[b.dataset.bp]; if (p) b.textContent = zh ? p[1] : p[0]; });
      ttPre.querySelectorAll('.chip').forEach((b, i) => { b.textContent = zh ? TRUTH_ITEMS[i].zh : TRUTH_ITEMS[i].name; });
      const qLbl = host.querySelector('[data-tt-quiz]')?.parentElement;
      if (qLbl && qLbl.lastChild && qLbl.lastChild.nodeType === 3) {
        qLbl.lastChild.textContent = L(' Quiz mode (hide final column & test yourself)', ' 测验模式（隐藏末列自测）');
      }
      const qr = host.querySelector('[data-bl-logic] .ctrl-lbl');
      if (qr) qr.textContent = L('Quantifier negation quick reference (MATH10027 Week 2)', '量词否定速查表（MATH10027 第 2 周）');
      renderFunc();
      renderTruth();
    }

    host.querySelector('[data-tt-quiz]').addEventListener('change', e => { quizMode = e.target.checked; quizAns = {}; trackLab('bijection-logic', 'quiz'); renderTruth(); });
    host.querySelectorAll('[data-blm]').forEach(btn => btn.addEventListener('click', () => {
      tab = btn.dataset.blm;
      host.querySelectorAll('[data-blm]').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
      host.querySelector('[data-bl-func]').hidden = tab !== 'func';
      host.querySelector('[data-bl-logic]').hidden = tab !== 'logic';
      trackLab('bijection-logic', tab);
    }));

    syncBijLang();
    langSyncers.push(syncBijLang);
  })();
})();
