// @ts-nocheck — DOM-heavy port of lab 01c (js/main.js); types would only restate the DOM.
/* Home "Artboard burst" (D20). Motion source of truth: lab/homepage-explorations/01c-artboard-burst + the handoff
   (docs/handoff-01c-astro.md). Owner decisions kept: no card skew; the disc radius only accelerates
   (0.6x + 0.4x²); the lime rim is 22 px (mobile 10) then fades at 0.42–0.62 s (mobile 0.36–0.56 s); the rim sits
   under the text and the outline cards. Performance rules kept: the disc and rim are transform-scaled circles
   (no clip-path, no will-change on them), the artboard's will-change window (forward: first tick → 2.22 s,
   reverse: 2.22 → 1.28 s), the 0.9 px pre-disc at 0.16–0.20 s, DOM writes only when a value changes,
   setBurstClip once per tick.
   D20 changes: the design file is always light; the burst reveals the real site in the visitor's theme (in the
   dark theme the page text is drawn in the light palette on the design file and "ink twins" in the site's colours
   show inside the disc). No control bar. Real content, real component names and real measured values.
   Desktop (>= 768): pinned for 1.2 screens; below THR the selection stretches (tension), past it one paused
   timeline plays (~2.2 s) with an auto-scroll that yields to input; scrolling back up reverses it (timeScale 1.7),
   capped by the scroll position. Mobile: no pin, a ~1 s burst on the first scroll, cards wipe in as they enter. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initHomeBurst() {
  const root = document.documentElement;
  const cl = root.classList;
  if (!cl.contains('hb-on')) return;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const off = () => cl.remove('hb-on', 'hb-design', 'hb-built', 'light-ink');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { off(); return; }

  const stage = $('.hb-stage'), ab = $('.hb-artboard'), toolbar = $('.hb-toolbar'), layers = $('.hb-layers'),
    insp = $('.hb-insp'), inspBody = $('.hb-insp-body'), zoomVal = $('.hb-zoom-val'), hint = $('.hb-hint'),
    canvasBg = $('.hb-canvas'), abPaper = $('.hb-paper'), abDark = $('.hb-dark'), abLime = $('.hb-lime'),
    guides = $('.hb-guides'), abFrame = $('.hb-frame'), sizeLabel = $('.hb-size-label'),
    hudName = $('.hb-hud-name'), hudDesign = $('.hb-hud-design'), hudHover = $('.hb-hud-hover'),
    header = $('body > header'), hero = $('[data-hb-hero]'), heroTitle = $('[data-hb-title]'), heroSub = $('[data-hb-sub]'),
    heroBadge = $('[data-hb-badge]'), glow = $('[data-hb-glow]'), markWord = $('.hb-mark'), markHl = $('.hb-mark-hl'),
    workTitle = $('[data-hb-work-title]'), grid = $('[data-hb-cards]');
  if (!stage || !ab || !toolbar || !layers || !header || !hero || !heroTitle || !heroSub || !markWord || !grid || !workTitle) { off(); return; }
  gsap.registerPlugin(ScrollTrigger);

  const cards = Array.from(grid.children);
  const below = $$('[data-hb-below]');
  const belowEl = Object.fromEntries(below.map((e) => [e.dataset.hbBelow, e]));

  /* ------------------------------------------------ 1. drawings: aria-hidden, inert copies of real elements */
  const imgName = (img) => {
    const f = (img.currentSrc || img.src || '').split('?')[0].split('/').pop() || 'image';
    const p = f.split('.');
    return p.length > 2 ? p[0] + '.' + p[p.length - 1] : f; // Astro: <name>.<hash>.<ext>
  };
  const ratioOf = (img) => {
    const cs = getComputedStyle(img), ar = cs.aspectRatio.replace(/\s/g, '').replace('/', ':');
    return (ar && ar !== 'auto' ? ar : Math.round(img.offsetWidth) + '×' + Math.round(img.offsetHeight)) + ' · ' + cs.objectFit;
  };
  function drawing(src, tagAs = 'div') {
    const srcImgs = $$('img', src);
    const c = src.cloneNode(true);
    const asTag = (n, tag, cls) => { const d = document.createElement(tag); d.className = (n.getAttribute('class') || '') + (cls ? ' ' + cls : ''); while (n.firstChild) d.appendChild(n.firstChild); n.replaceWith(d); return d; };
    $$('script, template, style, noscript', c).forEach((n) => n.remove());
    $$('astro-island, astro-slot', c).forEach((n) => n.replaceWith(...Array.from(n.childNodes)));
    $$('a, button', c).forEach((n) => asTag(n, 'span'));
    $$('h1, h2, h3, h4, h5, h6', c).forEach((n) => asTag(n, 'div', 'hb-h'));
    $$('img', c).forEach((n, i) => {
      const o = srcImgs[i], d = document.createElement('div');
      d.className = (n.getAttribute('class') || '') + ' hb-ph';
      if (o) { d.dataset.ratio = ratioOf(o); d.innerHTML = '<span class="hb-ph-label"></span>'; d.firstChild.textContent = 'IMG · ' + imgName(o); }
      n.replaceWith(d);
    });
    [c, ...$$('*', c)].forEach((n) => { n.removeAttribute('id'); if (!(n instanceof SVGElement)) n.removeAttribute('href'); n.removeAttribute('data-light-ink'); n.removeAttribute('tabindex'); for (const a of Array.from(n.attributes)) if (a.name.startsWith('data-hb') || a.name.startsWith('aria-')) n.removeAttribute(a.name); });
    const out = ['A', 'BUTTON', 'HEADER', 'H1', 'H2', 'H3'].includes(c.tagName) ? (() => { const w = document.createElement(tagAs); w.className = c.getAttribute('class') || ''; while (c.firstChild) w.appendChild(c.firstChild); return w; })() : c;
    out.setAttribute('aria-hidden', 'true');
    out.inert = true;
    return out;
  }

  // the Navbar drawn on the artboard: a wireframe twin and a look-alike that the burst wipes in (desktop)
  const navDraw = document.createElement('div');
  navDraw.className = 'hb-navdraw';
  navDraw.setAttribute('aria-hidden', 'true');
  navDraw.inert = true;
  const navLive = drawing(header), navWire = drawing(header);
  navLive.className = 'hb-navlive';
  navWire.className = 'hb-navwire theme-light';
  navDraw.append(navWire, navLive);
  ab.insertBefore(navDraw, ab.querySelector('.hb-guides').nextSibling);

  // ink twins (dark theme, while the disc is partly drawn): the page text in the site's own colours inside the disc
  const disc = (host) => { const d = document.createElement('i'); d.className = 'hb-disc'; host.appendChild(d); return d; };
  const discDark = disc(abDark), discLime = disc(abLime);
  const ink = document.createElement('div'), inkIn = document.createElement('div');
  ink.className = 'hb-inkclip'; inkIn.className = 'hb-inkin';
  ink.setAttribute('aria-hidden', 'true'); ink.inert = true;
  ink.appendChild(inkIn);
  const inkSrc = [heroBadge, heroTitle, heroSub, workTitle].filter(Boolean);
  const inkTwins = inkSrc.map((e) => {
    const t = drawing(e);
    $$('.hb-mark-hl', t).forEach((n) => n.remove());
    inkIn.appendChild(t);
    return t;
  });
  ab.appendChild(ink);
  const heroTwin = inkTwins[inkSrc.indexOf(heroTitle)];

  // the cards' wireframe drawings and their scan lines are rendered with the page (HomeBurstWire, one per card cell)
  const wires = cards.map((c) => $('.hb-wire', c)), scans = cards.map((c) => $('.hb-scan', c));
  const scanTracks = scans.map((sc) => $('b', sc));

  /* ------------------------------------------------ 2. geometry */
  const px = (n) => Math.round(n) + 'px';
  const rawText = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); };
  const curScale = () => (ab.getBoundingClientRect().width / ab.offsetWidth) || 1;
  // rect relative to the stage (the HUD lives in the stage, so it travels with the pin)
  function rel(r) { const m = stage.getBoundingClientRect(); return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height }; }
  const relEl = (e) => rel(e.getBoundingClientRect());
  const relText = (e) => rel(rawText(e));
  // rect in artboard units (unscaled), whatever the current transform
  function localOf(r) { const a = ab.getBoundingClientRect(), s = (a.width / ab.offsetWidth) || 1; return { x: (r.left - a.left) / s, y: (r.top - a.top) / s, w: r.width / s, h: r.height / s }; }
  const toDesign = (l) => ({ x: ab.offsetLeft + M.x0 + l.x * M.s0, y: ab.offsetTop + M.y0 + l.y * M.s0, w: l.w * M.s0, h: l.h * M.s0 });
  const far = (cx, cy, w, h) => Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - cx, y - cy)));

  const DISC_K = 91.5; // desktop disc reach: 01c's final radius, ~91.5 * sqrt(viewport width)
  let M = { mode: 'full', s0: 1, x0: 0, y0: 0 };
  function measure() {
    const vw = root.clientWidth, vh = innerHeight, T = header.offsetHeight || 65;
    const mode = vw >= 1100 ? 'full' : vw >= 768 ? 'mid' : 'mobile';
    let s0 = 1, x0 = 0, y0 = 0;
    if (mode !== 'mobile') {
      const L = 248, R = mode === 'full' ? 280 : 0, pad = mode === 'full' ? 56 : 40;
      s0 = Math.min(0.48, (vw - L - R - 2 * pad) / vw);
      x0 = L + ((vw - L - R) - vw * s0) / 2;
      y0 = T + 48;
    }
    root.style.setProperty('--hb-s0', String(s0));
    root.style.setProperty('--hb-x0', x0 + 'px');
    root.style.setProperty('--hb-y0', y0 + 'px');
    M = { vw, vh, T, mode, s0, x0, y0, W: ab.offsetWidth };
    if (sizeLabel) sizeLabel.textContent = (mode === 'mobile' ? 'Mobile ' : 'Desktop ') + vw;
    // the design file (paper) covers what the design state shows: desktop, the visible part of the scaled artboard;
    // mobile, the hero and the Case Studies heading, and at least the first screen
    const wt = localOf(workTitle.getBoundingClientRect());
    M.paperH = mode === 'mobile' ? Math.ceil(Math.max(wt.y + wt.h + 24, vh + 8)) : Math.ceil((vh - y0) / s0 + 48);
    gsap.set([abPaper, abDark, abLime], { height: Math.min(M.paperH, ab.offsetHeight) });
    // the site bursts out of the word "builds" (artboard units)
    const m = localOf(markWord.getBoundingClientRect());
    M.cx = Math.round(m.x + m.w / 2); M.cy = Math.round(m.y + m.h / 2);
    // final radius. Mobile: just past the paper (as 01c). Desktop: 01c's reach. 01c grows the disc to its own whole
    // artboard, so its reach depends on the width only (its content reflows), never on the viewport height:
    // 3051 px at 1100, 3164 at 1200, 3245 at 1280, 3392 at 1366, 3471 at 1440, then ~3500-3700 from 1536 up, which
    // DISC_K * sqrt(width) follows within ~3% (flat from 1536). The real home artboard is much taller (5159 px), so
    // 01c's literal rule would run the disc ~40% faster than the approved look. Never less than the visible file.
    const rVis = far(M.cx, M.cy, M.W, Math.min(M.paperH, ab.offsetHeight));
    M.r2 = Math.ceil(mode === 'mobile' ? rVis + 30 : Math.max(rVis + 30, DISC_K * Math.sqrt(Math.min(vw, 1536))));
    // both discs are laid out once at the full radius (plus the widest rim) around "builds"; the burst only scales them
    M.rd = M.r2 + 24;
    [discDark, discLime].forEach((d) => {
      d.style.left = px(M.cx - M.rd); d.style.top = px(M.cy - M.rd);
      d.style.width = px(2 * M.rd); d.style.height = px(2 * M.rd);
    });
    placeInk();
  }

  // the ink clip sits exactly on the discs; its inner layer maps back to artboard units around "builds".
  // Twins copy their source's layout box (offsets ignore transforms). Only text on the paper gets a twin.
  function placeInk() {
    ink.style.left = px(M.cx - M.rd); ink.style.top = px(M.cy - M.rd);
    ink.style.width = px(2 * M.rd); ink.style.height = px(2 * M.rd);
    inkIn.style.left = px(M.rd - M.cx); inkIn.style.top = px(M.rd - M.cy);
    inkIn.style.width = px(ab.offsetWidth); inkIn.style.height = px(M.paperH);
    inkIn.style.transformOrigin = M.cx + 'px ' + M.cy + 'px';
    inkSrc.forEach((e, i) => {
      let x = 0, y = 0;
      for (let n = e; n && n !== ab; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      const tw = inkTwins[i];
      tw.hidden = y > M.paperH;
      tw.style.left = px(x); tw.style.top = px(y); tw.style.width = px(e.offsetWidth);
    });
  }

  /* ------------------------------------------------ 3. state */
  let P = 0, lastBuilt = null, lastDesign = null, lastZoom = -1;
  function setProgress(p) {
    P = p;
    const built = p > 0.985, design = p < 0.015;
    if (design !== lastDesign) { lastDesign = design; cl.toggle('hb-design', design); }
    if (built !== lastBuilt) { lastBuilt = built; cl.toggle('hb-built', built); }
    if (!design && hoverKey) clearHover();
    // DOM writes only when the shown value changes
    const zoom = Math.round((gsap.getProperty(ab, 'scale') || 1) * 100);
    if (zoom !== lastZoom) { lastZoom = zoom; zoomVal.textContent = zoom; }
    if (hoverKey) queueHover();
  }

  /* ------------------------------------------------ 4. tension, burst, commit */
  let mm = null, st = null, burst = null, committed = false, rebuild = null, mobReport = null;
  const THR = 0.14;   // desktop: pin progress that commits the burst (scrolling down)
  const UP = 32;      // desktop: px of clear upward travel inside the pin that takes the build apart
  const REV = 1.7;    // the reverse plays faster than the build
  const CAP0 = 0.02, CAP1 = 0.52; // desktop, on the way up: the build may be at most (p - CAP0) / (CAP1 - CAP0) done
  const B = { r: 0, rim: 0 };
  const tension = { t: 0 };
  const rows = $$('.hb-proj', layers);

  // site surface (radius r) over a lime disc (radius r + rim): the lime around it is the rim. Transform only, and
  // each value is written only when it changes. While the disc is partly drawn (.is-mid) the ink twins show; until
  // it covers the design file the page text keeps the light palette (light-ink).
  let lastDS = -1, lastLS = -1, lastMid = null, lastFlood = null;
  function setBurstClip() {
    const R = M.rd || 1, ri = Math.max(0, B.r), ro = ri + Math.max(0, B.rim);
    const ds = +(Math.min(1, ri / R)).toFixed(5), ls = ro - ri < 0.5 ? 0 : +(Math.min(1, ro / R)).toFixed(5);
    const mid = ri >= 1 && ri < M.r2 - 0.5;
    if (mid !== lastMid) { lastMid = mid; ab.classList.toggle('is-mid', mid); if (mid) lastDS = -1; }
    const flood = ri >= M.r2 - 0.5;
    if (flood !== lastFlood) { lastFlood = flood; ab.classList.toggle('is-flood', flood); cl.toggle('light-ink', !flood); }
    if (ds !== lastDS) {
      lastDS = ds;
      discDark.style.transform = 'scale(' + ds + ')';
      if (mid) { ink.style.transform = 'scale(' + ds + ')'; inkIn.style.transform = 'scale(' + 1 / ds + ')'; }
    }
    if (ls !== lastLS) { lastLS = ls; discLime.style.transform = 'scale(' + ls + ')'; }
  }
  function resetDiscs() {
    lastDS = lastLS = -1; lastMid = lastFlood = null;
    discDark.style.transform = ''; discLime.style.transform = ''; discLime.style.opacity = ''; ink.style.transform = ''; inkIn.style.transform = '';
    ab.classList.remove('is-mid', 'is-flood');
  }

  // rubber-band tension on the selection (0 = rest, 1 = full stretch; the elastic release overshoots below 0)
  let TG = null;
  function cacheTension() {
    const sel = $('.hb-sel', hudDesign);
    if (!sel) { TG = null; return; }
    const box = $('.hb-box', sel), red = $$('.hb-red > *', hudDesign);
    TG = {
      box, w: box.offsetWidth || 1, h: box.offsetHeight || 1,
      handles: $$('.hb-handle', sel), tag: $('.hb-tag', sel), dim: $('.hb-dim', sel),
      hl: red[0], hlab: red[1], vl: red[2], vlab: red[3],
      hlen: red[0] ? red[0].offsetWidth || 1 : 1, vlen: red[2] ? red[2].offsetHeight || 1 : 1,
    };
  }
  function applyTension(t) {
    gsap.set([heroTitle, heroTwin], { y: -14 * t, scale: 1 + 0.012 * t, transformOrigin: '0% 100%' });
    if (!TG) return;
    const T = 18 * t, lift = -14 * M.s0 * t;
    gsap.set(TG.box, { scaleX: (TG.w + 1.2 * T) / TG.w, scaleY: (TG.h + 2 * T) / TG.h, y: lift, transformOrigin: '50% 50%' });
    TG.handles.forEach((hd) => gsap.set(hd, { x: (hd.dataset.a - 0.5) * 1.2 * T, y: (hd.dataset.b - 0.5) * 2 * T + lift }));
    if (TG.tag) gsap.set(TG.tag, { x: 0.6 * T, y: -T + lift });
    if (TG.dim) gsap.set(TG.dim, { y: T + lift });
    if (TG.hl) gsap.set(TG.hl, { scaleX: Math.max(0.05, (TG.hlen - 0.6 * T) / TG.hlen), y: lift, transformOrigin: '0% 50%' });
    if (TG.hlab) gsap.set(TG.hlab, { x: -0.3 * T, y: lift });
    if (TG.vl) gsap.set(TG.vl, { scaleY: Math.max(0.05, (TG.vlen - T - lift) / TG.vlen), transformOrigin: '50% 100%' });
    if (TG.vlab) gsap.set(TG.vlab, { y: (T + lift) / 2 });
  }
  const tensionNow = () => { applyTension(tension.t); syncP(); };
  function tensionTo(v) { gsap.to(tension, { t: v, duration: 0.3, ease: 'power3.out', overwrite: true, onUpdate: tensionNow }); }

  function syncP() {
    if (M.mode === 'mobile') { if (mobReport) mobReport(); return; }
    const b = burst ? burst.progress() : 0;
    setProgress(b > 0 ? 0.15 + 0.85 * b : 0.15 * Math.max(0, Math.min(1, tension.t)));
  }

  // fast wipe of one wireframe twin
  function wipe(t, i, at, d, ease) {
    ease = ease || 'expo.out';
    t.fromTo(wires[i], { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', duration: d, ease }, at)
      .fromTo(scanTracks[i], { yPercent: 0 }, { yPercent: 100, duration: d, ease }, at)
      .fromTo(scans[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.08 }, at)
      .fromTo(scans[i], { autoAlpha: 1 }, { autoAlpha: 0, duration: d * 0.25, immediateRender: false }, at + d * 0.7);
  }
  // the drawn Navbar: wire and look-alike wipe with complementary clips, so the text is never doubled
  function navWipe(t, at, d) {
    t.fromTo(navWire, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', duration: d, ease: 'power2.inOut' }, at)
      .fromTo(navLive, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'power2.inOut' }, at);
  }
  // CSS-style cubic-bezier as a GSAP ease (the Material 3 curves without the CustomEase plugin)
  function bezier(x1, y1, x2, y2) {
    const cA = (a, b) => 1 - 3 * b + 3 * a, cB = (a, b) => 3 * b - 6 * a, cC = (a) => 3 * a;
    const at = (t, a, b) => ((cA(a, b) * t + cB(a, b)) * t + cC(a)) * t;
    const slope = (t, a, b) => 3 * cA(a, b) * t * t + 2 * cB(a, b) * t + cC(a);
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const d = slope(t, x1, x2); if (Math.abs(d) < 1e-6) break; t -= (at(t, x1, x2) - x) / d; }
      if (!(t >= 0 && t <= 1) || Math.abs(at(t, x1, x2) - x) > 1e-4) {
        let lo = 0, hi = 1; t = x;
        for (let i = 0; i < 40 && Math.abs(at(t, x1, x2) - x) > 1e-6; i++) { if (at(t, x1, x2) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return at(t, y1, y2);
    };
  }
  const EASE = { out: bezier(0.3, 0, 0.8, 0.15), settle: bezier(0.2, 0, 0, 1) };

  // the burst: out of "builds" with a lime rim, expanding until it floods the design file. One radius tween that only
  // speeds up (owner: never slow one moving element): speed rises linearly from 0.6x to 1.4x of the average.
  function darkBurst(t, at, popD, holdD, floodD, rimOff) {
    const T = popD + holdD + floodD;
    t.fromTo(B, { r: 0 }, { r: () => M.r2, duration: T, ease: burstEase }, at)
      .fromTo(B, { rim: 0 }, { rim: () => (M.mode === 'mobile' ? 10 : 22), duration: popD * 0.4, ease: 'power2.out' }, at)
      .to(B, { rim: 0, duration: floodD * 0.3 }, at + T - floodD * 0.3);
    // the rim fades over the fast second half, so it never reads as a thin line racing across the page
    t.fromTo(discLime, { opacity: 1 }, { opacity: 0, duration: 0.2, ease: 'power1.in' }, at + rimOff);
  }
  function burstEase(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.6 * x + 0.4 * x * x; }

  // layer rows -> cards: one ghost per project row, flown (transform only) from its row onto its card
  const flyLayer = document.createElement('div');
  flyLayer.className = 'hb-flyers theme-light';
  flyLayer.setAttribute('aria-hidden', 'true');
  const flyers = rows.map(() => {
    const f = document.createElement('div');
    f.className = 'hb-fly';
    f.innerHTML = '<div class="hb-fly-box"></div><svg class="hb-ic"><use href="#hb-i-comp"/></svg>';
    flyLayer.appendChild(f);
    return f;
  });
  const flyBoxes = flyers.map((f) => $('.hb-fly-box', f)), flyIcons = flyers.map((f) => $('.hb-ic', f));
  document.body.appendChild(flyLayer);
  let FG = [];
  function placeFlyers() {
    const lr = layers.getBoundingClientRect();
    FG = rows.map((row, i) => {
      const r = row.getBoundingClientRect(), x = r.left - lr.left, y = r.top;
      const c = toDesign(localOf(cards[i].getBoundingClientRect()));
      const w = Math.max(1, c.w), h = Math.max(1, c.h), f = flyers[i];
      f.style.left = px(x); f.style.top = px(y); f.style.width = px(w); f.style.height = px(h);
      return { dx: c.x - x, dy: c.y - y, sx0: r.width / w, sy0: r.height / h, iy0: (r.height - 14) / 2, iy1: (h - 14) / 2 };
    });
  }
  function flight(t, i, at, d) {
    const f = flyers[i], g = () => FG[i] || { dx: 0, dy: 0, sx0: 1, sy0: 1, iy0: 0, iy1: 0 }, e = 'power2.inOut';
    t.fromTo(f, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, at)
      .fromTo(f, { x: 0, y: 0 }, { x: () => g().dx, y: () => g().dy, duration: d, ease: e }, at)
      .fromTo(flyBoxes[i], { scaleX: () => g().sx0, scaleY: () => g().sy0 }, { scaleX: 1, scaleY: 1, duration: d, ease: e }, at)
      .fromTo(flyIcons[i], { y: () => g().iy0 }, { y: () => g().iy1, duration: d, ease: e }, at)
      .to(f, { autoAlpha: 0, duration: 0.08 }, at + d - 0.02);
  }
  let zoomOn = false;
  function zoomLayer(on) { if (on !== zoomOn) { zoomOn = on; ab.classList.toggle('is-zooming', on); } }
  function flyLayersOn() { flyLayer.classList.add('is-flying'); ab.classList.add('is-bursting'); }
  function flyLayersOff() { flyLayer.classList.remove('is-flying'); ab.classList.remove('is-bursting'); }

  // Desktop rhythm, about 2.2 s: ready 0–0.16 · burst 0.20–0.90 · fly 0.585–1.185 · slam 1.15–1.50 · settle 1.32–2.22
  const FLY_GAPS = [0.07, 0.03, 0.05, 0.02, 0.04, 0.03];
  const FLY_AT = 0.585, FLY_D = 0.36;
  function buildBurstDesk() {
    const p = burst ? burst.progress() : 0;
    if (burst) burst.kill();
    const t = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: () => { setBurstClip(); zoomLayer(t.time() < 2.22 && t.time() > (t.reversed() ? 1.28 : 0)); syncP(); }, onComplete: () => { flyLayersOff(); zoomLayer(false); }, onReverseComplete: () => { flyLayersOff(); zoomLayer(false); } });
    // ready, 0 – 0.16 s: the stretched selection and redlines snap away, guides and hint go
    t.fromTo(hudDesign, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 1.06, duration: 0.16, ease: 'power2.in' }, 0)
      .set(hudDesign, { scale: 1 }, 0.17)
      .fromTo(hint, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0)
      .fromTo(guides, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.16 }, 0);
    // burst, 0.20 – 0.90 s; the rim fades at 0.42 – 0.62 s
    darkBurst(t, 0.2, 0.24, 0.14, 0.32, 0.22);
    // the beat of nothing (0.16 – 0.20 s) still draws a sub-pixel disc, so the display never idles
    t.fromTo(B, { r: 0 }, { r: 0.9, duration: 0.04 }, 0.16);
    t.fromTo(markHl, { scaleX: 0 }, { scaleX: 1, duration: 0.22, ease: 'expo.out' }, 0.34);
    if (glow) t.fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0.9);
    // fly, 0.585 – 1.185 s: the rows lift off, their ghosts land as the cards, each wireframe wipes away
    t.fromTo(rows, { opacity: 1 }, { opacity: 0, duration: 0.05 }, FLY_AT - 0.025);
    let at = FLY_AT;
    rows.forEach((row, i) => {
      if (i) at += FLY_GAPS[(i - 1) % FLY_GAPS.length];
      flight(t, i, at, FLY_D);
      wipe(t, i, at + 0.28, 0.22);
    });
    // the sections below the cards were left out of the design file; they arrive with the flood (off screen at 1440×900)
    if (below.length) t.fromTo(below, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.9);
    navWipe(t, 0.96, 0.18);
    // slam, 1.15 – 1.50 s: the tool chrome is thrown out
    t.fromTo(hudName, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.06 }, 1.12)
      .fromTo(layers, { xPercent: 0, x: 0 }, { xPercent: -100, x: -24, duration: 0.3, ease: EASE.out }, 1.15)
      .fromTo(layers, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.04 }, 1.45);
    if (M.mode === 'full') {
      t.fromTo(insp, { xPercent: 0, x: 0 }, { xPercent: 100, x: 24, duration: 0.3, ease: EASE.out }, 1.15)
        .fromTo(insp, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.04 }, 1.45);
    }
    t.fromTo(toolbar, { yPercent: 0, y: 0 }, { yPercent: -100, y: -8, duration: 0.28, ease: EASE.out }, 1.19)
      .fromTo(toolbar, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.03 }, 1.47);
    // settle, 1.32 – 2.22 s: the artboard zooms to 100% and decelerates into place, then becomes the page
    t.fromTo(ab, { x: () => M.x0, y: () => M.y0, scale: () => M.s0 }, { x: 0, y: 0, scale: 1, duration: 0.9, ease: EASE.settle }, 1.32)
      .fromTo(abFrame, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2 }, 1.85)
      .fromTo(canvasBg, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, ease: 'power2.inOut' }, 1.7);
    // the drawn Navbar has landed on the real one: hand over
    t.fromTo(header, { opacity: 0 }, { opacity: 1, duration: 0.01 }, 2.2)
      .fromTo(navDraw, { opacity: 1 }, { opacity: 0, duration: 0.01 }, 2.2);
    t.set({}, {}, 2.22);
    burst = t;
    t.progress(p);
    setBurstClip();
    if (p > 0 && p < 1) { flyLayersOn(); if (committed) t.timeScale(1).play(); else t.timeScale(REV).reverse(); }
  }

  function buildBurstMob() {
    const p = burst ? burst.progress() : 0;
    if (burst) burst.kill();
    const t = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: () => { setBurstClip(); syncP(); }, onComplete: flyLayersOff, onReverseComplete: flyLayersOff });
    // mobile rhythm, about 1.0 s: ready 0–0.14 · pop 0.14–0.34 · hold –0.46 · flood 0.46–0.76 · slam 0.50–0.70 · settle 0.72–1.0
    t.fromTo([hudDesign, hudName], { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.14, ease: 'power2.in' }, 0)
      .fromTo(hint, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0)
      .fromTo(guides, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.16 }, 0);
    darkBurst(t, 0.14, 0.2, 0.12, 0.3, 0.22); // rim fades at 0.36 – 0.56 s
    t.fromTo(markHl, { scaleX: 0 }, { scaleX: 1, duration: 0.2, ease: 'expo.out' }, 0.32);
    if (glow) t.fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0.76); // once the disc covers the design file
    // the toolbar leaves and the real Navbar (sticky, under it) comes through
    t.fromTo(toolbar, { yPercent: 0, y: 0 }, { yPercent: -100, y: -6, duration: 0.2, ease: EASE.out }, 0.5)
      .fromTo(header, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 0.5)
      .fromTo(canvasBg, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.28, ease: EASE.settle }, 0.72);
    t.set({}, {}, 1.0);
    burst = t;
    t.progress(p);
    setBurstClip();
    if (p > 0 && p < 1) { flyLayersOn(); if (committed) t.timeScale(1).play(); else t.timeScale(REV).reverse(); }
  }

  // keyboard / native smooth scrolls (End, PageDown, Space...) are never overridden by the commit's own scroll
  let lastKeyNav = -Infinity, autoT = 0, autoTw = null;
  addEventListener('keydown', (e) => {
    if (['End', 'Home', 'PageDown', 'PageUp', 'Space', 'ArrowDown', 'ArrowUp'].includes(e.code)) lastKeyNav = performance.now();
  }, { capture: true, passive: true });
  function stopAuto() { clearTimeout(autoT); if (autoTw) { autoTw.kill(); autoTw = null; } }
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((type) => addEventListener(type, (e) => {
    if (autoTw && !(type === 'wheel' && e.deltaY > 0)) stopAuto();
  }, { capture: true, passive: true }));
  const AUTO_AT = 0.1, AUTO_END = 2.2;
  const farPast = () => st && scrollY > st.end + innerHeight * 0.3;
  function commit(scroll) {
    if (!burst) return;
    committed = true;
    stopAuto();
    tension.t = 0; gsap.killTweensOf(tension); applyTension(0);
    flyLayersOn();
    // already past the canvas (big jump, End key, restored scroll): show the result, don't play it off-screen
    if (st && scrollY >= st.end - 1) { burst.pause(); burst.progress(1); syncP(); flyLayersOff(); return; }
    burst.timeScale(1).play();
    if (scroll && st) {
      // an eased scroll to the end of the pin that arrives with the landing; it only pushes forward and yields to input
      autoT = setTimeout(() => {
        if (!committed || !st || scrollY >= st.end - 2) return;
        if (performance.now() - lastKeyNav < 1500) return;
        if (st.getVelocity() > 2400) return;
        const pos = { y: scrollY };
        let wrote = scrollY;
        autoTw = gsap.to(pos, {
          y: () => (st ? st.end : scrollY), duration: Math.max(0.5, AUTO_END - burst.time()), ease: 'power2.inOut',
          onUpdate: () => {
            if (!committed || !st || scrollY < wrote - 2) { stopAuto(); return; }
            if (pos.y > scrollY) { window.scrollTo(0, Math.round(pos.y)); wrote = Math.round(pos.y); } else wrote = scrollY;
          },
          onComplete: () => { autoTw = null; },
        });
      }, Math.max(0, AUTO_AT - burst.time()) * 1000);
    }
  }
  function uncommit() {
    if (!burst) return;
    committed = false;
    stopAuto();
    if (burst.progress() > 0) flyLayersOn();
    burst.timeScale(REV).reverse();
  }
  // straight to the built page (keyboard focus on real content, a layer row's jump): no motion
  function jumpBuilt() {
    if (!burst) return;
    committed = true;
    stopAuto();
    tension.t = 0; gsap.killTweensOf(tension); applyTension(0);
    burst.pause(); burst.progress(1); syncP(); flyLayersOff(); zoomLayer(false);
    if (st && scrollY < st.end) window.scrollTo(0, st.end);
  }
  function reconcile() {
    if (!burst) return;
    const p = burst.progress();
    if (committed && p < 1) {
      if (farPast() || (M.mode === 'mobile' && scrollY > innerHeight * 0.8)) { stopAuto(); burst.pause(); burst.progress(1); syncP(); flyLayersOff(); zoomLayer(false); }
      else if (burst.paused() || burst.reversed()) burst.timeScale(1).play();
    } else if (!committed && p > 0 && (burst.paused() || !burst.reversed())) burst.timeScale(REV).reverse();
  }
  // a jump far past the pin while the burst plays (End, a fling, a two-step scroll) leaves the pin's range, so its
  // onUpdate stops: the scroll itself settles the burst
  addEventListener('scroll', () => { if (burst && committed && burst.progress() < 1) reconcile(); }, { passive: true });
  // derive the state from the scroll position alone (load, reload with restored scroll, refresh). A reload or
  // back/forward visit opens built (boot) and is only trusted to be at the top once the page has loaded, when the
  // browser has restored its scroll position, so a reload mid-page never flashes the design file.
  let trustTop = !document.documentElement.hasAttribute('data-hb-restore') && (!cl.contains('hb-built') || document.readyState === 'complete');
  addEventListener('load', () => { trustTop = true; });
  function deriveDesk() {
    if (!st || !burst) return;
    if (scrollY >= st.end - 1 || (!trustTop && scrollY < 2)) committed = true;
    else if (st.progress <= THR) committed = false;
    const want = committed ? 1 : 0;
    if (burst.progress() !== want) { burst.pause(); burst.progress(want); }
    if (committed) { tension.t = 0; gsap.killTweensOf(tension); applyTension(0); }
    syncP();
  }

  function setupDesk(ctx) {
    measure();
    committed = false;
    drawDesignHud();
    cacheTension();
    placeFlyers();
    buildBurstDesk();
    rebuild = () => ctx.add(() => { placeFlyers(); buildBurstDesk(); });
    let lastS = scrollY, upAcc = 0, downAcc = 0;
    st = ScrollTrigger.create({
      trigger: stage, start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.2),
      pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (self) => {
        const y = self.scroll(), dy = y - lastS, p = self.progress;
        lastS = y;
        if (dy > 0) { downAcc += dy; upAcc = 0; } else if (dy < 0) { upAcc -= dy; downAcc = 0; }
        if (!committed) {
          if (p <= THR) tensionTo(p / THR);
          if (y >= self.end - 1) commit(false);
          else if (dy > 0 && p > THR && downAcc >= 16) commit(true);
        } else if (dy < 0 && p < 0.995 && upAcc >= UP) {
          uncommit();
        }
        reconcile();
        // on the way up the reverse never lags behind the scroll: the top of the pin is always the design file
        if (!committed && burst && burst.progress() > 0) {
          const cap = gsap.utils.clamp(0, 1, (p - CAP0) / (CAP1 - CAP0));
          if (burst.progress() > cap) { burst.progress(cap); if (cap === 0) flyLayersOff(); }
        }
      },
    });
    deriveDesk();
    return () => { stopAuto(); st = null; burst = null; rebuild = null; TG = null; tension.t = 0; committed = false; gsap.set([heroTitle, heroTwin], { clearProps: 'transform' }); resetDiscs(); flyLayersOff(); zoomLayer(false); };
  }

  function setupMob(ctx) {
    measure();
    committed = false;
    drawDesignHud();
    buildBurstMob();
    rebuild = () => ctx.add(buildBurstMob);
    const parts = [];
    mobReport = () => {
      let s = burst ? burst.progress() : 0;
      parts.forEach((t) => { s += t.progress(); });
      setProgress(burst ? burst.progress() : 0);
    };
    // the hero bursts on the first scroll and rebuilds when you return to the very top
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => {
        const y = self.scroll();
        if (!committed && y > 6) commit(false);
        else if (committed && y < 3) uncommit();
        reconcile();
      },
    });
    if (scrollY > 6 || cl.contains('hb-built')) { committed = true; burst.progress(1); }
    // every card's wireframe wipes away (and the card settles) as it enters; it comes back when scrolled above it
    cards.forEach((c, i) => {
      const t = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      wipe(t, i, 0, 0.45);
      t.fromTo(c, { y: 22 }, { y: 0, duration: 0.55, ease: 'expo.out' }, 0);
      ScrollTrigger.create({
        trigger: c, animation: t, toggleActions: 'play none none reverse',
        start: () => { const top = c.getBoundingClientRect().top + scrollY - (gsap.getProperty(c, 'y') || 0); return Math.max(10, Math.min(top - innerHeight * 0.86, ScrollTrigger.maxScroll(window) - 40)); },
        invalidateOnRefresh: true,
      });
      parts.push(t);
    });
    mobReport();
    return () => { burst = null; rebuild = null; mobReport = null; committed = false; resetDiscs(); flyLayersOff(); gsap.set(cards, { clearProps: 'transform' }); };
  }

  function setup() {
    mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 768px)', mob: '(max-width: 767px)' }, (ctx) => {
      lastBuilt = lastDesign = null;
      return ctx.conditions.desk ? setupDesk(ctx) : setupMob(ctx);
    });
  }

  /* ------------------------------------------------ 5. HUD: selection, redlines, hover measuring (real measured values) */
  const el = (cls, r, text) => {
    const d = document.createElement('div');
    d.className = cls;
    if (r) { if (r.x != null) d.style.left = px(r.x); if (r.y != null) d.style.top = px(r.y); if (r.w != null) d.style.width = px(r.w); if (r.h != null) d.style.height = px(r.h); }
    if (text != null) d.textContent = text;
    return d;
  };
  function hLine(parent, x1, x2, y, label) {
    if (x2 - x1 < 6) return;
    parent.append(el('hb-line h', { x: x1, y, w: x2 - x1 }), el('hb-lab', { x: (x1 + x2) / 2, y }, label));
  }
  function vLine(parent, y1, y2, x, label) {
    if (y2 - y1 < 6) return;
    parent.append(el('hb-line v', { x, y: y1, h: y2 - y1 }), el('hb-lab', { x, y: (y1 + y2) / 2 }, label));
  }
  function handles(parent, r) {
    [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]].forEach(([a, b]) => { const h = el('hb-handle', { x: r.x + r.w * a, y: r.y + r.h * b }); h.dataset.a = a; h.dataset.b = b; parent.append(h); });
  }
  // the design-state overlay is placed from layout maths, so it is right whatever the current scroll/scale
  function drawDesignHud() {
    hudDesign.textContent = '';
    hudName.textContent = '';
    const s = M.s0;
    const abl = toDesign({ x: 0, y: 0, w: ab.offsetWidth, h: 0 });
    const hl = localOf(rawText(heroTitle)), sl = localOf(rawText(heroSub));
    const h = toDesign(hl), sub = toDesign(sl);
    const name = el('hb-name', { x: abl.x + (M.mode === 'mobile' ? 16 : 0), y: abl.y + (M.mode === 'mobile' ? M.T + 28 : 0) });
    const b = document.createElement('b'); b.textContent = 'Home';
    name.append(b, ' — ' + (M.mode === 'mobile' ? 'Mobile' : 'Desktop') + ' · ' + M.vw);
    hudName.append(name);
    const pad = 4;
    const r = { x: h.x - pad, y: h.y - pad, w: h.w + pad * 2, h: h.h + pad * 2 };
    const f = document.createDocumentFragment();
    const sel = el('hb-sel', null);
    sel.append(el('hb-box', r));
    handles(sel, r);
    sel.append(el('hb-tag is-right', { x: r.x + r.w, y: r.y }, 'T Heading · H1'));
    sel.append(el('hb-dim', { x: r.x + r.w / 2, y: r.y + r.h }, Math.round(hl.w) + ' × ' + Math.round(hl.h)));
    f.append(sel);
    const red = el('hb-red', null);
    hLine(red, abl.x, r.x, h.y + h.h * 0.32, String(Math.round(hl.x)));
    vLine(red, r.y + r.h, sub.y, sub.x + Math.min(sub.w * 0.72, 260 * s + 40), String(Math.round(sl.y - hl.y - hl.h)));
    f.append(red);
    hudDesign.append(f);
  }

  const layerEl = (key) => key === 'hero' ? heroTitle : key === 'nav' ? navDraw : key.startsWith('card-') ? cards[+key.slice(5)] : belowEl[key];
  const rowOf = (key) => $('.hb-row[data-hb-layer="' + key + '"]', layers);
  const layerName = (key) => { const r = rowOf(key); return r ? r.textContent.trim() : key; };

  let hoverKey = null, hoverQueued = false;
  function queueHover() { if (hoverQueued) return; hoverQueued = true; requestAnimationFrame(() => { hoverQueued = false; if (hoverKey) drawHover(hoverKey); }); }
  const cardBody = (card) => $('[data-slot="card"] .flex.flex-col.gap-3', card); // ProjectCard's text column
  function drawHover(key) {
    hudHover.textContent = '';
    const e = layerEl(key);
    if (!e) return;
    const s = curScale();
    const r = key === 'hero' ? relText(e) : relEl(e);
    const isCard = key.startsWith('card-');
    const f = document.createDocumentFragment();
    f.append(el('hb-box', r));
    const name = layerName(key);
    f.append(el('hb-tag' + (isCard ? ' is-comp' : ''), { x: r.x, y: r.y }, (isCard ? '◇ ' : '') + (name.length > 44 ? name.slice(0, 43) + '…' : name)));
    f.append(el('hb-dim', { x: r.x + r.w / 2, y: r.y + r.h }, Math.round(r.w / s) + ' × ' + Math.round(r.h / s)));
    if (isCard) { padBands(f, e, s); gapLines(f, e, s); }
    hudHover.append(f);
  }
  function padBands(f, card, s) {
    const body = cardBody(card);
    if (!body) return;
    const br = relEl(body), cs = getComputedStyle(body);
    const pl = parseFloat(cs.paddingLeft) * s, pr = parseFloat(cs.paddingRight) * s, pt = parseFloat(cs.paddingTop) * s, pb = parseFloat(cs.paddingBottom) * s;
    f.append(el('hb-pad', { x: br.x, y: br.y, w: pl, h: br.h }), el('hb-pad', { x: br.x + br.w - pr, y: br.y, w: pr, h: br.h }),
      el('hb-pad', { x: br.x + pl, y: br.y, w: br.w - pl - pr, h: pt }), el('hb-pad', { x: br.x + pl, y: br.y + br.h - pb, w: br.w - pl - pr, h: pb }));
    if (pl > 10) f.append(el('hb-lab', { x: br.x + pl / 2, y: br.y + br.h / 2 }, String(Math.round(pl / s))));
  }
  function gapLines(f, card, s) {
    const r = relEl(card), rs = cards.map(relEl);
    let right = null, below_ = null;
    rs.forEach((q, j) => {
      if (cards[j] === card) return;
      if (Math.abs(q.y - r.y) < 4 && q.x >= r.x + r.w - 1 && (!right || q.x < right.x)) right = q;
      if (Math.abs(q.x - r.x) < 4 && q.y >= r.y + r.h - 1 && (!below_ || q.y < below_.y)) below_ = q;
    });
    if (right) hLine(f, r.x + r.w, right.x, r.y + r.h * 0.5, String(Math.round((right.x - r.x - r.w) / s)));
    if (below_) vLine(f, r.y + r.h, below_.y, r.x + r.w * 0.5, String(Math.round((below_.y - r.y - r.h) / s)));
  }
  function select(key) {
    hoverKey = key;
    $$('.hb-row', layers).forEach((row) => row.classList.toggle('is-sel', row.dataset.hbLayer === key));
    drawHover(key);
    inspect(key);
  }
  function clearHover() {
    hoverKey = null;
    hudHover.textContent = '';
    $$('.hb-row.is-sel', layers).forEach((row) => row.classList.remove('is-sel'));
    const h = rowOf('hero'); if (h) h.classList.add('is-sel');
    inspect('hero');
  }

  /* ------------------------------------------------ 6. inspector (values read from the page) */
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const field = (k, v, wide) => '<span' + (wide ? ' class="is-wide"' : '') + '><i>' + k + '</i>' + esc(v) + '</span>';
  const T_ = (t) => '<span class="t">' + esc(t) + '</span>', A_ = (t) => '<span class="a">' + esc(t) + '</span>', S_ = (t) => '<span class="s">"' + esc(t) + '"</span>', P_ = (t) => '<span class="p">' + esc(t) + '</span>';
  const hex = (c) => { const m = c.match(/\d+(\.\d+)?/g); return m ? '#' + m.slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, '0')).join('').toUpperCase() : c; };
  // which tier-2 token a computed colour is, read from the element's own scope
  function tokenOf(elm, color, names) {
    const cs = getComputedStyle(elm), want = hex(color);
    const found = names.find((n) => cs.getPropertyValue('--' + n).trim().toUpperCase() === want);
    return (found ? '--' + found + ' · ' : '') + want;
  }
  const ownClasses = (e) => (e.getAttribute('class') || '').split(/\s+/).filter((c) => c && !c.startsWith('hb-') && c !== 'theme-light').join(' ');
  const firstFamily = (ff) => ff.split(',')[0].replace(/["']/g, '').trim();
  function frameFields(e, text) {
    const s = curScale(), abr = ab.getBoundingClientRect(), r = text ? rawText(e) : e.getBoundingClientRect();
    return field('X', Math.round((r.left - abr.left) / s)) + field('Y', Math.round((r.top - abr.top) / s)) + field('W', Math.round(r.width / s)) + field('H', Math.round(r.height / s));
  }
  const pxv = (v) => String(Math.round(parseFloat(v) || 0));
  function inspect(key) {
    if (M.mode !== 'full' || !inspBody) return;
    const e = layerEl(key);
    if (!e) return;
    let html = '';
    if (key === 'hero') {
      const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0;
      html += '<div class="hb-insp-layer"><svg class="hb-ic"><use href="#hb-i-text"/></svg><div><b>Heading</b><small>Text · H1</small></div></div>';
      html += '<section class="hb-insp-sec"><h4>Frame</h4><div class="hb-fields">' + frameFields(e, true) + '</div></section>';
      html += '<section class="hb-insp-sec"><h4>Typography</h4><div class="hb-fields">' + field('Font', firstFamily(cs.fontFamily), true) + field('Weight', cs.fontWeight) + field('Size', Math.round(fs)) +
        field('Line', Math.round(parseFloat(cs.lineHeight) / fs * 100) + '%') + field('Track', (ls / fs).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + 'em') + '</div></section>';
      const mk = markHl ? getComputedStyle(markHl).backgroundColor : null;
      html += '<section class="hb-insp-sec"><h4>Fill</h4><div class="hb-fields">' +
        '<span class="is-wide"><i class="hb-swatch hb-sw-fg"></i>' + esc(tokenOf(e, cs.color, ['foreground', 'muted-foreground', 'meta'])) + '</span>' +
        (mk ? '<span class="is-wide"><i class="hb-swatch hb-sw-mark"></i>' + esc(tokenOf(e, mk, ['brand', 'primary'])) + ' · mark</span>' : '') + '</div></section>';
      const words = heroTitle.textContent.trim().replace(/\s+/g, ' ');
      html += '<section class="hb-insp-sec"><h4>Code</h4><pre class="hb-code">' + P_('<') + T_('h1') + ' ' + A_('class') + P_('=') + S_(ownClasses(e)) + P_('>') + '\n  ' + esc(words) + '\n' + P_('</') + T_('h1') + P_('>') + '</pre></section>';
    } else if (key.startsWith('card-')) {
      const i = +key.slice(5), card = cards[i], body = cardBody(card), cardBox = $('[data-slot="card"]', card);
      const cs = body ? getComputedStyle(body) : null;
      const title = ($('h3', card) || {}).textContent || layerName(key);
      const ind = ($('[data-slot="badge"]', card) || {}).textContent || '';
      const blurb = body ? ($('p', body) || {}).textContent || '' : '';
      const roleEl = body ? Array.from(body.children).find((n) => n.tagName === 'DIV' && /^Role/.test(n.textContent.trim())) : null;
      const role = roleEl ? roleEl.textContent.trim().replace(/^Role\s*·\s*/, '') : '';
      const metrics = $$('.text-2xl', card).map((v) => [v.textContent.trim(), (v.nextElementSibling || {}).textContent || '']);
      const link = card.matches('a[href]') ? card : $('a[href]', card);
      const href = link ? link.getAttribute('href') : '';
      const feat = i === 0 && !!$('a[href]', card) && !card.matches('a');
      html += '<div class="hb-insp-layer is-comp"><svg class="hb-ic"><use href="#hb-i-comp"/></svg><div><b>' + esc(title) + '</b><small>Instance · ProjectCard' + (feat ? ' · row featured' : '') + '</small></div></div>';
      html += '<section class="hb-insp-sec"><h4>Frame</h4><div class="hb-fields">' + frameFields(card) + '</div></section>';
      if (cs) html += '<section class="hb-insp-sec"><h4>Auto layout</h4><div class="hb-fields">' + field('Dir', cs.flexDirection === 'column' ? 'Vertical' : 'Horizontal') + field('Gap', pxv(cs.rowGap)) +
        field('Pad', pxv(cs.paddingLeft)) + field('Radius', cardBox ? pxv(getComputedStyle(cardBox).borderTopLeftRadius) : '—') + '</div></section>';
      html += '<section class="hb-insp-sec"><h4>Props</h4><dl class="hb-props"><dt>industry</dt><dd>' + esc(ind) + '</dd>' + (role ? '<dt>role</dt><dd>' + esc(role) + '</dd>' : '') +
        (metrics.length ? metrics.map((m) => '<dt>metric</dt><dd><b>' + esc(m[0]) + '</b> ' + esc(m[1]) + '</dd>').join('') : '<dt>metrics</dt><dd>—</dd>') + '</dl></section>';
      let code = P_('<') + T_('ProjectCard') + (feat ? ' ' + A_('row') + ' ' + A_('featured') : '') + '\n  ' + A_('href') + P_('=') + S_(href) + '\n  ' + A_('card') + P_('={{') +
        '\n    ' + A_('industry') + P_(': ') + S_(ind) + P_(',') + '\n    ' + A_('title') + P_(': ') + S_(title) + P_(',') + (blurb ? '\n    ' + A_('blurb') + P_(': ') + S_(blurb.length > 48 ? blurb.slice(0, 47) + '…' : blurb) + P_(',') : '') +
        (role ? '\n    ' + A_('role') + P_(': ') + S_(role) + P_(',') : '') +
        (metrics.length ? '\n    ' + A_('metrics') + P_(': [') + metrics.map((m) => '\n      ' + P_('{ ') + A_('value') + P_(': ') + S_(m[0]) + P_(', ') + A_('label') + P_(': ') + S_(m[1]) + P_(' }')).join(P_(',')) + '\n    ' + P_(']') : '') +
        '\n  ' + P_('}}') + '\n' + P_('/>');
      html += '<section class="hb-insp-sec"><h4>Code</h4><pre class="hb-code">' + code + '</pre></section>';
    } else {
      const row = rowOf(key), comp = row ? row.dataset.hbComp : '', codeText = row ? row.dataset.hbCode : '';
      const box = key === 'nav' ? navLive.firstElementChild || navLive : (e.matches('section') ? e : $('section', e) || e);
      const cs = getComputedStyle(box);
      html += '<div class="hb-insp-layer"><svg class="hb-ic"><use href="#hb-i-section"/></svg><div><b>' + esc(layerName(key)) + '</b><small>Section · ' + esc(comp) + '</small></div></div>';
      html += '<section class="hb-insp-sec"><h4>Frame</h4><div class="hb-fields">' + frameFields(e) + '</div></section>';
      html += '<section class="hb-insp-sec"><h4>Layout</h4><div class="hb-fields">' + field('Display', cs.display, true) + field('Pad Y', pxv(cs.paddingTop)) + field('Pad X', pxv(cs.paddingLeft)) + '</div></section>';
      if (codeText) {
        const m = codeText.match(/^<(\w+)(.*?)\s*\/>(\s*\/\/.*)?$/);
        const code = m ? P_('<') + T_(m[1]) + esc(m[2]) + ' ' + P_('/>') + (m[3] ? P_(m[3]) : '') : esc(codeText);
        html += '<section class="hb-insp-sec"><h4>Code</h4><pre class="hb-code">' + code + '</pre></section>';
      }
    }
    inspBody.innerHTML = html;
    const fg = $('.hb-sw-fg', inspBody), mkSw = $('.hb-sw-mark', inspBody);
    if (fg) fg.style.background = getComputedStyle(heroTitle).color;
    if (mkSw && markHl) mkSw.style.background = getComputedStyle(markHl).backgroundColor;
  }

  /* ------------------------------------------------ 7. input */
  // a layer row's click (mouse): to that part of the built page
  function goTo(e) {
    jumpBuilt();
    requestAnimationFrame(() => { const r = e.getBoundingClientRect(); window.scrollTo({ top: Math.max(st ? st.end : 0, scrollY + r.top - M.T - 24), behavior: 'smooth' }); });
  }
  $$('.hb-row[data-hb-layer]', layers).forEach((row) => {
    const key = row.dataset.hbLayer;
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && P < 0.015) select(key); });
    row.addEventListener('click', () => {
      if (key === 'nav' || key === 'hero') { jumpBuilt(); return; }
      const t = layerEl(key);
      if (t) goTo(t);
    });
  });
  layers.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && hoverKey) clearHover(); });

  // canvas hover in the design state: frames light up like in a design tool
  const keyOf = (t) => {
    if (!t || !t.closest) return null;
    if (t.closest('.hb-navdraw')) return 'nav';
    const c = cards.find((card) => card.contains(t));
    if (c) return 'card-' + cards.indexOf(c);
    const b = t.closest('[data-hb-below]');
    return b ? b.dataset.hbBelow : null;
  };
  ab.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || P > 0.015 || M.mode === 'mobile') return;
    const key = keyOf(e.target);
    if (key && key !== hoverKey) select(key);
  });
  ab.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && hoverKey && P < 0.015) clearHover(); });

  // keyboard focus on real page content while the design file shows: go straight to the built page, so focus never
  // sits on something drawn over (the skip link above the Navbar is lifted over the toolbar instead)
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (committed || !burst || !(t instanceof Element) || t.closest('.hb-chrome')) return;
    if (t.closest('body > header')) jumpBuilt(); // the sticky Navbar is in view once built
    else if (t.closest('main')) { jumpBuilt(); requestAnimationFrame(() => t.scrollIntoView({ block: 'nearest' })); }
  });
  // "Skip to content" while the design file shows: straight to the built page, focus on main (not the jump to #main,
  // which would scroll back into the pin and take the build apart again)
  const skip = $('body > a[href="#main"]'), mainEl = $('#main');
  if (skip && mainEl) skip.addEventListener('click', (e) => {
    if (committed || !burst) return;
    e.preventDefault();
    jumpBuilt();
    if (!mainEl.hasAttribute('tabindex')) mainEl.setAttribute('tabindex', '-1');
    mainEl.focus({ preventScroll: true });
  });

  /* ------------------------------------------------ 8. intro, refresh, boot */
  function introHud() {
    if (P > 0.01) return;
    const t = gsap.timeline({ delay: 0.05 });
    const sel = $('.hb-sel', hudDesign), red = $('.hb-red', hudDesign);
    if (sel) {
      t.from($('.hb-box', sel), { clipPath: 'inset(0% 100% 100% 0%)', duration: 0.6, ease: 'power2.inOut' }, 0.35)
        .from($$('.hb-handle', sel), { scale: 0, stagger: 0.03, duration: 0.25, ease: 'back.out(3)' }, 0.85)
        .from([$('.hb-tag', sel), $('.hb-dim', sel)], { autoAlpha: 0, y: 4, duration: 0.3 }, 0.9);
    }
    if (red) t.from(red.children, { autoAlpha: 0, duration: 0.3, stagger: 0.05 }, 1.05);
  }

  ScrollTrigger.addEventListener('refreshInit', measure);
  ScrollTrigger.addEventListener('refresh', () => {
    drawDesignHud();
    if (M.mode !== 'mobile') { cacheTension(); applyTension(tension.t); }
    if (rebuild) rebuild();
    if (st) deriveDesk(); else reconcile();
    if (hoverKey) drawHover(hoverKey);
    inspect(hoverKey || 'hero');
  });

  setup();
  // reload / back-forward below the top: HomeBurstBoot switched the browser's scroll restoration off; restore the
  // position here, now that the pinned layout it was recorded in exists
  const restoreY = +(document.documentElement.getAttribute('data-hb-restore') || 0);
  if (restoreY) {
    document.documentElement.removeAttribute('data-hb-restore');
    ScrollTrigger.refresh();
    scrollTo(0, restoreY);
    ScrollTrigger.update();
    trustTop = true;
  }
  inspect('hero');
  cl.add('hb-ready');
  if (P < 0.015) {
    if (M.mode !== 'mobile') gsap.from($$('.hb-row', layers), { autoAlpha: 0, x: -10, stagger: 0.02, duration: 0.35, ease: 'power2.out', delay: 0.1, clearProps: 'opacity,visibility,transform' });
    introHud();
  }
  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  addEventListener('load', refresh);
  // where the browser will restore this page on reload / back-forward: read by HomeBurstBoot before first paint
  addEventListener('pagehide', () => { try { sessionStorage.setItem('hb-y', String(Math.round(scrollY))); } catch (e) {} });
  // decode the card images ahead of the burst so their first frame on screen is not a decode stall
  const predecode = () => $$('[data-hb-cards] img').forEach((img) => img.decode && img.decode().catch(() => {}));
  if ('requestIdleCallback' in window) requestIdleCallback(predecode, { timeout: 2000 }); else setTimeout(predecode, 1200);
}
