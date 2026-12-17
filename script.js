/* ==========================================================================
   BANDA PERLA IMPERIAL — script.js
   Vanilla JS + anime.js 3.2.2 (solo: onda del hero y fuegos artificiales).
   Un solo loop rAF alimenta todos los efectos ligados al scroll.
   Si algo falla, el CSS deja la página completa y estática.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- Configuración: el número vive aquí y solo aquí ---------- */
  const WHATSAPP_NUMBER = '525645504729'; // +52 564 550 4729 (por confirmar con el cliente)

  /* ---------- Utilidades ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCRUB = !reduce;
  const mqD = matchMedia('(min-width: 1024px)');
  const finePtr = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let vw = innerWidth, vh = innerHeight;
  const safe = fn => { try { fn(); } catch (e) { if (window.console) console.warn('[perla]', e); } };

  /* ---------- Registro de módulos del loop ---------- */
  const C = { t: 0, dt: 0, sy: 0, vel: 0, velS: 0 };
  const mods = [];
  const onResize = [];
  const vio = 'IntersectionObserver' in window
    ? new IntersectionObserver(es => es.forEach(e => (e.target._ms || []).forEach(m => { m.vis = e.isIntersecting; })), { rootMargin: '160px 0px' })
    : null;
  function reg(el, fn, always) {
    const m = { el, fn, vis: true, always: !!always };
    mods.push(m);
    if (vio && el && !always) { (el._ms = el._ms || []).push(m); vio.observe(el); }
    return m;
  }

  /* ---------- WhatsApp ---------- */
  const waUrl = msg => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
  function initWa() {
    if (!WHATSAPP_NUMBER) { html.classList.add('sin-wa'); return; }
    $$('a[data-wa]').forEach(a => {
      a.href = waUrl(a.dataset.msg || 'Hola, quiero cotizar a Banda Perla Imperial para mi evento.');
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const tip = $('#waTip');
    if (tip && !reduce) {
      setTimeout(() => { tip.classList.add('on'); setTimeout(() => tip.classList.remove('on'), 6000); }, 4000);
    }
  }

  /* ---------- Cargador ---------- */
  function heroListo() { html.classList.add('hero-listo'); }
  function initLoader() {
    const cg = $('#cargador');
    if (!cg) { heroListo(); return; }
    if (reduce) { cg.remove(); heroListo(); return; }
    const num = $('#cgNum');
    const t0 = performance.now(), DUR = 1500;
    let hecho = false;
    const salir = () => {
      if (hecho) return; hecho = true;
      cg.classList.add('salir');
      setTimeout(heroListo, 250);
      setTimeout(() => { cg.style.display = 'none'; }, 700);
    };
    const tick = now => {
      const p = clamp((now - t0) / DUR);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(tick); else salir();
    };
    requestAnimationFrame(tick);
    setTimeout(salir, 1700);
  }

  /* ---------- Menú móvil ---------- */
  function initMenu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    const set = open => {
      m.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', String(!open));
      html.style.overflow = open ? 'hidden' : '';
    };
    b.addEventListener('click', () => set(!m.classList.contains('open')));
    $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    mqD.addEventListener && mqD.addEventListener('change', () => set(false));
  }

  /* ---------- Revelado con respaldo por geometría ---------- */
  function initReveal() {
    const els = $$('[data-reveal]');
    const show = el => el.classList.add('is-in');
    if (!('IntersectionObserver' in window)) { els.forEach(show); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    }), { threshold: .1, rootMargin: '0px 0px -4% 0px' });
    els.forEach(e => io.observe(e));
    let tk = false;
    const geo = () => {
      tk = false;
      const h = innerHeight;
      els.forEach(el => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < h * .96 && r.bottom > 0) show(el);
      });
    };
    const req = () => { if (!tk) { tk = true; requestAnimationFrame(geo); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    addEventListener('load', () => setTimeout(geo, 300));
    setTimeout(geo, 2000);
    setTimeout(geo, 3500);
  }

  /* ---------- Ondas SVG generadas ---------- */
  function wavePath(amp, base, k, ph, top) {
    const W = 2880, step = 40, TP = Math.PI * 2;
    const y = x => base + amp * Math.sin(x / 1440 * TP * k + ph) + amp * .35 * Math.sin(x / 1440 * TP * k * 2 + ph * 1.3);
    let d = top ? 'M0 0 L0 ' + y(0).toFixed(1) : 'M0 160 L0 ' + y(0).toFixed(1);
    for (let x = step; x <= W; x += step) d += ' L' + x + ' ' + y(x).toFixed(1);
    d += top ? ' L2880 0 Z' : ' L2880 160 Z';
    return d;
  }
  function initOndas() {
    $$('svg[data-onda]').forEach(svg => {
      const [a, b, k, p] = svg.dataset.onda.split(',').map(Number);
      const top = svg.classList.contains('onda-div') || svg.classList.contains('onda-pie');
      const path = svg.querySelector('path');
      if (path) path.setAttribute('d', wavePath(a, b, k, p, top));
    });
    // morph de la onda turquesa con anime.js (si carga)
    const o1 = $('.hero-ondas .o1 path');
    if (o1 && window.anime && SCRUB) {
      const st = { amp: 26, ph: 0 };
      let vis = true;
      const hero = $('#inicio');
      if (hero && 'IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(hero);
      window.anime({
        targets: st,
        amp: [{ value: 42, duration: 3000 }, { value: 16, duration: 3000 }, { value: 26, duration: 3000 }],
        ph: [{ value: 1.4, duration: 3000 }, { value: 2.8, duration: 3000 }, { value: 0, duration: 3000 }],
        easing: 'easeInOutSine', loop: true,
        update: () => { if (vis) o1.setAttribute('d', wavePath(st.amp, 70, 2, st.ph, false)); }
      });
    }
  }

  /* ---------- Partículas (burbujas-perla + chispas doradas) ---------- */
  function sprite(c1, c2, c3) {
    const s = document.createElement('canvas'); s.width = s.height = 32;
    const g = s.getContext('2d');
    const gr = g.createRadialGradient(11, 10, 1, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, c1); gr.addColorStop(.78, c2); gr.addColorStop(1, c3);
    g.fillStyle = gr; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill();
    return s;
  }
  let SP_PEARL, SP_GOLD;
  function makeField(cv, nBub, nSpark) {
    if (!cv || !cv.getContext) return null;
    SP_PEARL = SP_PEARL || sprite('#F4EDE1', '#CDBBF0', 'rgba(111,227,230,.55)');
    SP_GOLD = SP_GOLD || sprite('#F4D894', '#D8AC5A', 'rgba(216,172,90,0)');
    const ctx = cv.getContext('2d');
    let w = 0, h = 0;
    const items = [];
    const spawn = (it, init) => {
      it.x = Math.random() * w; it.y = init ? Math.random() * h : h + 12;
      it.v = it.spark ? 6 + Math.random() * 10 : 14 + Math.random() * 28;
      it.ph = Math.random() * 6.28; it.fr = .5 + Math.random() * 1.1; it.am = 8 + Math.random() * 22;
    };
    for (let i = 0; i < nBub; i++) items.push({ spark: false, r: 1 + Math.random() * 5 });
    for (let i = 0; i < nSpark; i++) items.push({ spark: true, r: .9 + Math.random() * 1.8 });
    const resize = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      items.forEach(it => spawn(it, true));
    };
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv);
    else onResize.push(resize);
    return {
      draw(t, dt) {
        ctx.clearRect(0, 0, w, h);
        for (const it of items) {
          it.y -= it.v * dt;
          if (it.y < -12) spawn(it, false);
          const x = it.x + Math.sin(t * it.fr + it.ph) * it.am;
          if (it.spark) {
            ctx.globalAlpha = .25 + .75 * Math.abs(Math.sin(t * 1.3 + it.ph));
            ctx.drawImage(SP_GOLD, x - it.r * 2, it.y - it.r * 2, it.r * 4, it.r * 4);
          } else {
            ctx.globalAlpha = .55 + .35 * Math.sin(t * it.fr + it.ph);
            ctx.drawImage(SP_PEARL, x - it.r, it.y - it.r, it.r * 2, it.r * 2);
          }
        }
        ctx.globalAlpha = 1;
      }
    };
  }
  function initFields() {
    if (!SCRUB) return;
    const small = vw < 700;
    const f1 = makeField($('#cvHero'), small ? 20 : 60, small ? 8 : 35);
    if (f1) reg($('#inicio'), c => f1.draw(c.t, c.dt));
    const f2 = makeField($('#cvContacto'), small ? 12 : 28, small ? 6 : 14);
    if (f2) reg($('#contacto'), c => f2.draw(c.t, c.dt));
  }

  /* ---------- Hero: marcas del anillo, inclinación 3D ---------- */
  function initHero() {
    const ring = $('#ringA');
    if (ring) {
      let s = '';
      for (let i = 0; i < 72; i++) s += '<i' + (i % 6 === 0 ? ' class="l"' : '') + ' style="--k:' + i + '"></i>';
      ring.innerHTML = s;
    }
    if (!finePtr || !SCRUB) return;
    const hero = $('#inicio'), tilt = $('#medTilt'), med = $('#medallon');
    if (!hero || !tilt || !med) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, px = 30, py = 25, tpx = 30, tpy = 25;
    hero.addEventListener('pointermove', e => {
      const r = med.getBoundingClientRect();
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / (vw / 2), -1, 1);
      const ny = clamp((e.clientY - (r.top + r.height / 2)) / (vh / 2), -1, 1);
      tx = nx * 10; ty = -ny * 10;
      tpx = 50 + nx * 40; tpy = 50 + ny * 40;
    });
    hero.addEventListener('pointerleave', () => { tx = ty = 0; tpx = 30; tpy = 25; });
    reg(hero, () => {
      cx = lerp(cx, tx, .08); cy = lerp(cy, ty, .08); px = lerp(px, tpx, .1); py = lerp(py, tpy, .1);
      tilt.style.setProperty('--ry', cx.toFixed(2) + 'deg');
      tilt.style.setProperty('--rx', cy.toFixed(2) + 'deg');
      tilt.style.setProperty('--px', px.toFixed(1) + '%');
      tilt.style.setProperty('--py', py.toFixed(1) + '%');
    });
  }

  /* ---------- Cinta (marquee) reactiva al scroll ---------- */
  function initMarquee() {
    const rows = $$('[data-mq]');
    if (!SCRUB || !rows.length) return;
    const st = rows.map(r => ({ el: r.querySelector('.mq-track'), dir: Number(r.dataset.mq), x: 0, w: 0, sk: 0 }));
    const measure = () => st.forEach(s => {
      s.w = s.el.children[0].offsetWidth;
      if (s.dir > 0 && s.x === 0) s.x = -s.w;
    });
    measure(); onResize.push(measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    html.classList.add('mq-js');
    reg($('.cinta'), c => {
      const tsk = clamp(c.velS * .5, -6, 6);
      st.forEach(s => {
        if (!s.w) return;
        s.x += s.dir * (60 + Math.abs(c.velS) * 40) * c.dt;
        if (s.dir < 0 && s.x <= -s.w) s.x += s.w;
        if (s.dir > 0 && s.x >= 0) s.x -= s.w;
        s.sk = lerp(s.sk, tsk, .1);
        s.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0) skewX(' + s.sk.toFixed(2) + 'deg)';
      });
    });
  }

  /* ---------- Portal del emblema ---------- */
  function initPortal() {
    const wrap = $('#emblema'), portal = $('#portal'), ring = $('#portalRing'), stage = $('.stage');
    if (!SCRUB || !wrap || !portal) return;
    const img = $('img', portal), caps = $$('.cap'), pc = $('#pCount'), pb = $('#pBar');
    const n = caps.length;
    reg(wrap, () => {
      const r = wrap.getBoundingClientRect();
      const total = Math.max(1, r.height - vh);
      const p = clamp(-r.top / total);
      const q = easeIO(clamp(p / .8));
      const r0 = Math.min(vw, vh) * .12, r1 = Math.hypot(vw, vh) * .55;
      const rad = lerp(r0, r1, q);
      portal.style.clipPath = 'circle(' + rad.toFixed(1) + 'px at 50% 50%)';
      img.style.transform = 'scale(' + lerp(vw < 700 ? 1.9 : 2.2, 1, q).toFixed(3) + ')';
      ring.style.width = ring.style.height = (rad * 2).toFixed(1) + 'px';
      ring.style.opacity = (1 - clamp((q - .88) / .12)).toFixed(2);
      stage.classList.toggle('cap-on', p > .02);
      let idx = 0;
      caps.forEach((cap, i) => {
        const s = i / n, e = (i + 1) / n;
        const fin = i === 0 ? 1 : clamp((p - s) / .06);
        const fout = i === n - 1 ? 1 : clamp((e - p) / .06);
        const o = Math.min(fin, fout);
        cap.style.opacity = o.toFixed(2);
        cap.style.transform = 'translateY(' + ((1 - o) * 22).toFixed(1) + 'px)';
        cap.style.pointerEvents = o > .5 ? 'auto' : 'none';
        if (o > .5) idx = i;
      });
      if (pc) pc.textContent = '0' + (idx + 1) + '/0' + n;
      if (pb) pb.style.transform = 'scaleY(' + p.toFixed(3) + ')';
    });
  }

  /* ---------- Manifiesto: palabras, parallax, sello ---------- */
  function splitWords(root) {
    const out = [];
    (function walk(node, cls) {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else { const s = document.createElement('span'); s.className = 'ws' + (cls ? ' ' + cls : ''); s.textContent = p; frag.appendChild(s); out.push(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n, n.classList.contains('k') ? 'kw' : cls);
      });
    })(root, '');
    return out;
  }
  function initManifiesto() {
    const frase = $('#frase');
    if (!SCRUB || !frase) return;
    const words = splitWords(frase);
    const nW = words.length;
    reg(frase, () => {
      const r = frase.getBoundingClientRect();
      const p = clamp((vh * .82 - r.top) / (vh * .4 + r.height));
      words.forEach((w, i) => {
        const wp = clamp((p * (nW + 5) - i) / 5);
        const v = (.16 + .84 * wp).toFixed(2);
        if (w._v !== v) { w._v = v; w.style.opacity = v; }
      });
    });
    const arco = $('.arco'), aimg = $('#arcoImg'), sello = $('#sello');
    let ang = 0;
    if (arco) reg($('.manif-img'), c => {
      const r = arco.getBoundingClientRect();
      const p = clamp(((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
      aimg.style.transform = 'translateY(' + (-p * 8).toFixed(2) + '%)';
      ang += c.dt * (22 + Math.abs(c.velS) * 16);
      if (sello) sello.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    });
  }

  /* ---------- Ocasiones: horizontal (escritorio) / apiladas (móvil) ---------- */
  function initOcasiones() {
    const sec = $('#ocasiones'), track = $('#ocTrack'), cards = $$('.oc-card'), bar = $('#ocBar'), cnt = $('#ocCount');
    if (!sec || !track) return;
    let hx = false, dist = 0;
    const setup = () => {
      const on = SCRUB && mqD.matches;
      sec.classList.toggle('hx-on', on); hx = on;
      if (on) { dist = Math.max(0, track.scrollWidth - vw); sec.style.height = (dist + vh) + 'px'; }
      else { sec.style.height = ''; track.style.transform = ''; cards.forEach(c => c.style.removeProperty('--ry')); }
    };
    setup(); onResize.push(setup);
    addEventListener('load', setup);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setup);
    if (!SCRUB) return;
    reg(sec, () => {
      if (hx) {
        const r = sec.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, sec.offsetHeight - vh));
        track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
        cards.forEach(card => {
          const b = card.getBoundingClientRect();
          const d = clamp(((b.left + b.width / 2) - vw / 2) / (vw * .5), -1, 1);
          card.style.setProperty('--ry', (-d * 14).toFixed(2) + 'deg');
        });
        if (bar) bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
        if (cnt) cnt.textContent = '0' + (Math.round(p * (cards.length - 1)) + 1) + ' / 0' + cards.length;
      } else if (!mqD.matches) {
        const tops = cards.map(c => c.getBoundingClientRect().top);
        cards.forEach((card, i) => {
          let s = 1;
          for (let j = i + 1; j < cards.length; j++) s -= .04 * clamp(1 - (tops[j] - (84 + j * 14)) / (vh * .55));
          const v = s.toFixed(3);
          if (card._s !== v) { card._s = v; card.style.setProperty('--sc', v); }
        });
      }
    });
  }

  /* ---------- Luz que sigue al cursor ---------- */
  function initLuz() {
    if (!finePtr) return;
    $$('.oc-card, .bx').forEach(el => el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* ---------- Fuegos artificiales (anime.js, con respaldo CSS) ---------- */
  function initFireworks() {
    const box = $('#artFw');
    if (!box) return;
    const colors = ['#F4D894', '#6FE3E6', '#F2C9D8', '#CDBBF0'];
    const bursts = [{ cx: 30, cy: 38, dl: 0 }, { cx: 70, cy: 30, dl: .9 }, { cx: 52, cy: 68, dl: 1.7 }];
    const N = 14, R = 40;
    const groups = bursts.map((b, bi) => {
      const arr = [];
      for (let k = 0; k < N; k++) {
        const el = document.createElement('i');
        const a = k / N * 360;
        el.style.setProperty('--cx', b.cx + '%'); el.style.setProperty('--cy', b.cy + '%');
        el.style.setProperty('--a', a + 'deg'); el.style.setProperty('--r', R + 'px');
        el.style.setProperty('--c', colors[(k + bi) % colors.length]); el.style.setProperty('--dl', b.dl + 's');
        box.appendChild(el); arr.push({ el, a });
      }
      return arr;
    });
    if (window.anime && SCRUB) {
      groups.forEach((g, bi) => {
        window.anime({
          targets: g.map(o => o.el),
          translateX: (el, i) => Math.cos(g[i].a * Math.PI / 180) * R,
          translateY: (el, i) => Math.sin(g[i].a * Math.PI / 180) * R,
          opacity: [{ value: 1, duration: 80 }, { value: 0, duration: 1500 }],
          scale: [{ value: 1.6, duration: 80 }, { value: .4, duration: 1500 }],
          easing: 'easeOutCubic', delay: bursts[bi].dl * 1000, endDelay: 1600, loop: true
        });
      });
    } else if (SCRUB) box.classList.add('fw-css');
  }

  /* ---------- Anatomía del sonido ---------- */
  function initAnatomia() {
    const sec = $('#sonido'), anat = $('#anat'), fig = $('#anatFig'), halo = $('#halo'), svg = $('#anatSvg');
    if (!sec || !anat || !fig) return;
    if (halo) { let s = ''; for (let i = 0; i < 48; i++) s += '<i style="--k:' + i + '"></i>'; halo.innerHTML = s; }
    const paths = svg ? $$('.ln', svg) : [];
    const hots = $$('.hot', fig), notas = $$('.nota', anat);
    let lens = [];
    const layout = () => {
      anat.style.setProperty('--cy', (fig.offsetTop + fig.offsetHeight / 2) + 'px');
      lens = [];
      if (vw < 1100 || !paths.length) return;
      hots.forEach((h, i) => {
        const nt = notas[i], p = paths[i];
        if (!nt || !p) return;
        const hx = fig.offsetLeft + h.offsetLeft + h.offsetWidth / 2, hy = fig.offsetTop + h.offsetTop + h.offsetHeight / 2;
        const right = i < 2;
        const ex = right ? nt.offsetLeft : nt.offsetLeft + nt.offsetWidth, ey = nt.offsetTop + nt.offsetHeight / 2;
        const mx = ex + (right ? -40 : 40);
        p.setAttribute('d', 'M' + hx + ' ' + hy + ' L' + mx + ' ' + ey + ' L' + ex + ' ' + ey);
        const L = p.getTotalLength();
        p.style.strokeDasharray = L; p.style.strokeDashoffset = SCRUB ? L : 0;
        lens[i] = L;
      });
    };
    layout(); onResize.push(layout);
    addEventListener('load', layout);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(fig);
    hots.forEach((h, i) => {
      const on = v => notas[i] && notas[i].classList.toggle('hi', v);
      h.addEventListener('mouseenter', () => on(true)); h.addEventListener('mouseleave', () => on(false));
      h.addEventListener('focus', () => on(true)); h.addEventListener('blur', () => on(false));
      h.addEventListener('click', () => { notas.forEach(n => n.classList.remove('hi')); on(true); });
    });
    if (!SCRUB) return;
    let amp = 1;
    reg(sec, c => {
      const r = anat.getBoundingClientRect();
      const e = easeIO(clamp((vh * .92 - r.top) / (vh * .7)));
      fig.style.transform = 'scale(' + (.85 + .15 * e).toFixed(3) + ') rotate(' + (-4 * (1 - e)).toFixed(2) + 'deg)';
      const ta = 1 + clamp(Math.abs(c.velS) / 25) * .9;
      amp = lerp(amp, ta, .12);
      if (halo) halo.style.setProperty('--amp', amp.toFixed(2));
      if (lens.length) hots.forEach((h, i) => {
        if (!paths[i] || !lens[i]) return;
        const pi = clamp((vh * .8 - r.top - i * 60) / (vh * .45));
        paths[i].style.strokeDashoffset = (lens[i] * (1 - pi)).toFixed(1);
      });
    });
  }

  /* ---------- Cómo contratar: línea de tiempo ---------- */
  function initTimeline() {
    const tl = $('#tl'), pasos = $$('.paso');
    if (!SCRUB || !tl) return;
    pasos.forEach(p => p.classList.remove('on'));
    reg(tl, () => {
      const r = tl.getBoundingClientRect();
      tl.style.setProperty('--f', clamp((vh * .55 - r.top) / r.height).toFixed(4));
      pasos.forEach(p => p.classList.toggle('on', p.getBoundingClientRect().top < vh * .55));
    });
  }

  /* ---------- Carrusel 3D de tres sellos ---------- */
  function initSellos() {
    const esc = $('#escena'), ext = $('#anilloExt'), inn = $('#anilloInt'), faces = $$('.cara'), ley = $('#leyenda');
    if (!SCRUB || !esc || !ext || !inn) return;
    let auto = 0, paused = false, last = -1;
    esc.addEventListener('pointerenter', () => { paused = true; });
    esc.addEventListener('pointerleave', () => { paused = false; });
    reg(esc, c => {
      if (!paused) auto += c.dt * 12;
      const sr = c.sy * .12;
      ext.style.transform = 'rotateY(' + sr.toFixed(2) + 'deg)';
      inn.style.transform = 'rotateY(' + auto.toFixed(2) + 'deg)';
      const tot = auto + sr;
      let best = 0, bc = -2;
      faces.forEach((f, i) => {
        const cs = Math.cos((i * 120 + tot) * Math.PI / 180);
        f.style.opacity = (.35 + .65 * clamp((cs + .15) / .3)).toFixed(2);
        if (cs > bc) { bc = cs; best = i; }
      });
      if (best !== last && ley) {
        last = best;
        ley.innerHTML = '<strong>' + faces[best].dataset.n + '</strong> — ' + faces[best].dataset.d;
      }
    });
  }

  /* ---------- Pie: wordmark que se rellena ---------- */
  function initPie() {
    const pie = $('#pie'), word = $('#pieWord');
    if (!SCRUB || !pie || !word) return;
    word.style.setProperty('--fill', '0%');
    reg(pie, () => {
      const r = pie.getBoundingClientRect();
      word.style.setProperty('--fill', (clamp((vh - r.top) / (vh * .8)) * 100).toFixed(1) + '%');
    });
  }

  /* ---------- FAQ con apertura suave ---------- */
  function initFaq() {
    $$('.fq').forEach(d => {
      const s = $('summary', d), b = $('.faq-b', d);
      if (!s || !b || reduce || !b.animate) return;
      s.addEventListener('click', e => {
        e.preventDefault();
        if (d.open) {
          const h = b.offsetHeight;
          const a = b.animate({ height: [h + 'px', '0px'], opacity: [1, 0] }, { duration: 300, easing: 'ease' });
          a.onfinish = () => { d.open = false; };
        } else {
          d.open = true;
          const h = b.offsetHeight;
          b.animate({ height: ['0px', h + 'px'], opacity: [0, 1] }, { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
        }
      });
    });
  }

  /* ---------- Formulario: boleto → WhatsApp ---------- */
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function initForm() {
    const f = $('#boleto');
    if (!f) return;
    const nombre = $('#fNombre'), fecha = $('#fFecha'), lugar = $('#fLugar'), msg = $('#fMsg');
    const pvE = $('#pvEvento'), pvF = $('#pvFecha'), pvL = $('#pvLugar'), est = $('#fEstado'), sello = $('#selloOk'), btn = $('#fEnviar');
    const hoy = new Date();
    const pad = n => String(n).padStart(2, '0');
    fecha.min = hoy.getFullYear() + '-' + pad(hoy.getMonth() + 1) + '-' + pad(hoy.getDate());
    const parse = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; };
    const evento = () => $('input[name=evento]:checked', f);
    const prev = () => {
      const ev = evento(); pvE.textContent = ev ? ev.dataset.l : '—';
      const d = parse(fecha.value);
      pvF.textContent = d ? d.d + ' ' + MESES[d.m].slice(0, 3).toUpperCase() + ' ' + d.y : 'Por definir';
      pvL.textContent = lugar.value.trim() || 'Por definir';
    };
    f.addEventListener('input', prev); f.addEventListener('change', prev); prev();
    nombre.addEventListener('input', () => { nombre.removeAttribute('aria-invalid'); est.textContent = ''; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const n = nombre.value.trim();
      if (!n) {
        nombre.setAttribute('aria-invalid', 'true');
        est.classList.remove('ok'); est.textContent = 'Escribe tu nombre para armar tu boleto.';
        nombre.focus(); return;
      }
      const ev = evento();
      const d = parse(fecha.value);
      let t = 'Hola, soy ' + n + '. Quiero cotizar a Banda Perla Imperial para ' + (ev ? ev.value : 'un evento');
      if (d) t += ' el ' + d.d + ' de ' + MESES[d.m] + ' de ' + d.y;
      if (lugar.value.trim()) t += ' en ' + lugar.value.trim();
      t += '.';
      if (msg.value.trim()) t += ' ' + msg.value.trim();
      est.classList.add('ok'); est.textContent = '¡Listo! Abriendo WhatsApp con tu mensaje…';
      sello.classList.remove('on'); void sello.offsetWidth; sello.classList.add('on');
      btn.disabled = true;
      const w = window.open('about:blank', '_blank');
      setTimeout(() => {
        const url = waUrl(t);
        if (w) { try { w.opener = null; } catch (_) { /* nada */ } w.location.href = url; } else { location.href = url; }
        btn.disabled = false;
      }, 900);
    });
  }

  /* ---------- Bucle principal ---------- */
  function startLoop() {
    const bar = $('#progreso i'), header = $('#siteH');
    const dots = $$('.dots a').map(a => ({ a, el: document.getElementById(a.dataset.s) })).filter(d => d.el);
    let docMax = 1, n = 0, last = performance.now(), lastSy = scrollY, activo = -1;
    const med = () => { docMax = Math.max(1, html.scrollHeight - innerHeight); };
    med(); onResize.push(med);
    const frame = now => {
      const dt = Math.min((now - last) / 1000, .1); last = now;
      const sy = scrollY, vel = sy - lastSy; lastSy = sy;
      C.velS += (vel - C.velS) * .15; C.vel = vel; C.sy = sy; C.dt = dt; C.t = now / 1000;
      if ((n++ % 30) === 0) med();
      if (bar) bar.style.transform = 'scaleX(' + clamp(sy / docMax).toFixed(4) + ')';
      if (header) header.classList.toggle('vidrio', sy > 40);
      if (dots.length && n % 6 === 0) {
        let a = 0;
        dots.forEach((d, i) => { if (d.el.getBoundingClientRect().top <= vh * .45) a = i; });
        if (a !== activo) { activo = a; dots.forEach((d, i) => d.a.classList.toggle('on', i === a)); }
      }
      for (let i = 0; i < mods.length; i++) {
        const m = mods[i];
        if (m.vis || m.always) { try { m.fn(C); } catch (e) { m.fn = () => {}; } }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ---------- Inicio ---------- */
  function init() {
    safe(initWa);
    safe(initLoader);
    safe(initMenu);
    safe(initReveal);
    safe(initOndas);
    safe(initHero);
    safe(initFields);
    safe(initMarquee);
    safe(initPortal);
    safe(initManifiesto);
    safe(initOcasiones);
    safe(initLuz);
    safe(initFireworks);
    safe(initAnatomia);
    safe(initTimeline);
    safe(initSellos);
    safe(initPie);
    safe(initFaq);
    safe(initForm);
    if (SCRUB) html.classList.add('scrub');
    // recalcular tras añadir la clase (las alturas dependen de ella)
    onResize.forEach(fn => safe(fn));
    safe(startLoop);

    let rt = 0;
    addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { vw = innerWidth; vh = innerHeight; onResize.forEach(fn => safe(fn)); }, 120);
    });
    addEventListener('load', () => { vw = innerWidth; vh = innerHeight; onResize.forEach(fn => safe(fn)); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
