/* La O de LION es el león: la hamburguesa es la cara y las patatas fritas, la melena.
   - La melena se peina con el ratón o el dedo (cada patata es un muelle) y se mueve un poco al bajar la página, como el pelo.
   - Mantener pulsada la hamburguesa (o el botón, o Espacio) = ruge: abre la boca, eriza la melena y empuja las letras.
   - Pulsar una patata = robarla: cae y le vuelve a crecer.
   Nada se mueve solo: cuando todo se para, el cálculo se apaga. Con «reducir movimiento» se dibuja quieta. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const escena = $('leonEscena'), hueco = $('leon'), lienzo = $('melena'), boton = $('ruge'), dice = $('rugeDice');
  if (!escena || !hueco || !lienzo) return;
  const cx = lienzo.getContext('2d'), pan = $('leonPan'), base = $('leonBase'), boca = $('leonBoca');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2, azar = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const CW = 100, CH = 520;                                      // celda de cada patata en melena-patatas.webp (16 seguidas)
  // tres capas, de atrás adelante: cuántas, hasta dónde llega la punta y cuánto entra la raíz (en diámetros del león)
  const CAPAS = [{ n: 34, punta: 0.505, raiz: 0.13, ancho: 0.078 }, { n: 31, punta: 0.462, raiz: 0.12, ancho: 0.076 }, { n: 27, punta: 0.412, raiz: 0.1, ancho: 0.074 }];
  const P = [];
  CAPAS.forEach((c, k) => { for (let i = 0; i < c.n; i++) { const q = k * 50 + i, base0 = ((i + (azar(q) - 0.5) * 0.62) / c.n) * TAU + k * 0.09; P.push({ k, b: base0, s: Math.floor(azar(q + 7) * 16), l: (c.punta - c.raiz) * (0.9 + azar(q + 3) * 0.2), r: c.raiz, w0: c.ancho * (0.9 + azar(q + 5) * 0.25), e: azar(q + 9) > 0.5 ? 1 : -1, f: azar(q + 13), a: 0, v: 0, g: quieto.matches ? 1 : 0, vg: 0, ini: 0 }); } });
  const hoja = new Image(); let lista = false, D = 0, X = 0, Y = 0, W = 0, H = 0, dpr = 1, sombras = [], caen = [];
  let abre = 0, va = 0, ruge = false, desde = 0, id = 0, antes = 0, reloj = 0, robadas = 0, rugidos = 0;

  function mide() {
    const e = escena.getBoundingClientRect(), h = hueco.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.5); W = e.width; H = e.height; D = h.width; X = h.left - e.left + D / 2; Y = h.top - e.top + h.height / 2;
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    // sombra de la cara sobre la melena: oscurece la raíz de cada capa (la de atrás recibe las tres)
    sombras = [0.62, 0.42, 0.34].map((o, i) => { const g = cx.createRadialGradient(0, D * 0.02, D * 0.16, 0, D * 0.02, D * [0.5, 0.44, 0.39][i]); g.addColorStop(0, `rgba(70,24,2,${o + 0.2})`); g.addColorStop(0.45, `rgba(92,36,4,${o * 0.72})`); g.addColorStop(1, 'rgba(120,52,6,0)'); return g; });
  }
  function patata(p, ang, largo, ancho) { cx.save(); cx.rotate(ang); cx.drawImage(hoja, p.s * CW, 0, CW, CH, -ancho * D / 2 * (p.e), -(p.r + largo) * D, ancho * D * p.e, largo * D); cx.restore(); }
  function pinta() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); if (!lista) return;
    cx.translate(X, Y); const t = reloj;
    for (let k = 0; k < 3; k++) {
      for (const p of P) if (p.k === k && p.g > 0.02) patata(p, p.b + p.a, p.l * Math.max(0, p.g) * (1 + abre * (0.13 + p.f * 0.13)) , p.w0 * Math.min(1, 0.4 + p.g * 0.6));
      cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = sombras[k]; cx.fillRect(-D * 0.6, -D * 0.6, D * 1.2, D * 1.2); cx.globalCompositeOperation = 'source-over';
    }
    for (const c of caen) { cx.save(); cx.translate(c.x - X, c.y - Y); cx.rotate(c.a); cx.drawImage(hoja, c.s * CW, 0, CW, CH, -c.w / 2, -c.h / 2, c.w, c.h); cx.restore(); }
    void t;
    // la boca: el pan sube y se inclina, el resto baja
    const m = Math.max(-0.04, abre) * D, tiembla = ruge && !quieto.matches ? Math.sin(reloj * 61) * 0.0035 * D * abre : 0;
    pan.style.transform = `translate3d(${tiembla.toFixed(2)}px,${(-m * 0.1).toFixed(2)}px,0) rotate(${(-abre * 5).toFixed(2)}deg)`;
    base.style.transform = `translate3d(${(-tiembla).toFixed(2)}px,${(m * 0.045).toFixed(2)}px,0)`;
    boca.style.transform = `translateX(-50%) scaleY(${Math.max(0, abre * 1.0).toFixed(3)})`;
    escena.style.setProperty('--ruge', abre.toFixed(3)); escena.style.setProperty('--tiembla', (tiembla * 0.8).toFixed(2));
  }
  function paso(dt) {
    reloj += dt; const meta = ruge ? 1 : 0; va += ((meta - abre) * (ruge ? 240 : 170) - va * (ruge ? 17 : 15)) * dt; abre += va * dt;
    for (const p of P) {
      if (reloj < p.ini) continue;
      p.vg += ((1 - p.g) * 130 - p.vg * 13) * dt; p.g += p.vg * dt;
      if (ruge) p.v += Math.sin(reloj * (38 + p.f * 26) + p.f * 40) * 9 * abre * dt * p.e;
      p.v += (-p.a * 95 - p.v * 6.5) * dt; p.a += p.v * dt;
    }
    for (const c of caen) { c.vy += 2300 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; }
    caen = caen.filter((c) => c.y < H + c.h);
  }
  const vivo = () => ruge || caen.length || Math.abs(abre) + Math.abs(va) > 0.002 || P.some((p) => Math.abs(p.a) + Math.abs(p.v) * 0.1 > 0.0012 || Math.abs(1 - p.g) > 0.003);
  function cuadro(ahora) { let q = Math.min(0.034, (ahora - antes) / 1000 || 0.016); antes = ahora; while (q > 0) { const dt = Math.min(q, 1 / 120); paso(dt); q -= dt; } pinta(); id = vivo() ? requestAnimationFrame(cuadro) : 0; }
  const anda = () => { if (!id && lista && !quieto.matches) { antes = performance.now(); id = requestAnimationFrame(cuadro); } };

  const RUGE = ['Eso ha sido un bostezo. Otra vez.', 'Ya se oye en Azuqueca.', 'Ahora sí: ruge de hambre.'];
  function empieza() { if (ruge) return; ruge = true; desde = performance.now(); if (quieto.matches) { abre = 1; pinta(); } anda(); }
  function acaba() {
    if (!ruge) return; const dura = performance.now() - desde; ruge = false; if (quieto.matches) { abre = 0; pinta(); }
    dice.textContent = dura < 450 ? RUGE[0] : dura < 1500 ? RUGE[1] : RUGE[2]; rugidos++; anda();
  }
  // ¿qué hay bajo el dedo? la cara, una patata o nada
  const donde = (e) => { const c = escena.getBoundingClientRect(), x = e.clientX - c.left - X, y = e.clientY - c.top - Y; return { x, y, r: Math.hypot(x, y) / D, a: Math.atan2(x, -y) }; };
  const dif = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const esCara = (q) => Math.abs(q.x) < D * 0.26 && Math.abs(q.y) < D * 0.25;
  function roba(q, e) {
    let cual = null, cerca = 1; for (const p of P) { const punta = p.r + p.l * p.g; if (q.r > punta + 0.01 || p.g < 0.8) continue; const d = Math.abs(dif(q.a, p.b + p.a)) * q.r / p.w0 - p.k * 0.3; if (d < cerca) { cerca = d; cual = p; } }
    if (!cual) return false;
    const p = cual, c = escena.getBoundingClientRect(), h = p.l * D, m = (p.r + p.l / 2) * D, a = p.b + p.a;
    caen.push({ s: p.s, x: X + Math.sin(a) * m, y: Y - Math.cos(a) * m, a, h, w: p.w0 * D, vx: Math.sin(a) * 260, vy: -Math.cos(a) * 320 - 420, va: p.e * 5 });
    p.g = 0; p.vg = 0; p.ini = reloj + 0.7; for (const o of P) { const d = dif(o.b, p.b); if (Math.abs(d) < 0.5) o.v += -Math.sign(d || 1) * (0.5 - Math.abs(d)) * 4; }
    robadas++; dice.textContent = robadas === 1 ? 'Te han pillado: una patata robada.' : `${robadas} patatas robadas. Le vuelven a crecer.`; void c; void e; anda(); return true;
  }
  let toque = null, ult = null;
  escena.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,button')) return; const q = donde(e); if (esCara(q)) empieza(); else toque = { x: e.clientX, y: e.clientY, q }; });
  addEventListener('pointerup', (e) => { acaba(); if (toque && !quieto.matches && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 8) roba(toque.q, e); toque = null; });
  addEventListener('pointercancel', () => { acaba(); toque = null; }); addEventListener('blur', acaba);
  escena.addEventListener('contextmenu', (e) => { if (matchMedia('(pointer: coarse)').matches) e.preventDefault(); });
  if (!quieto.matches) {
    escena.addEventListener('pointermove', (e) => {
      const q = donde(e); escena.classList.toggle('sobre-cara', esCara(q));
      if (ult && q.r > 0.14 && q.r < 0.6) { const giro = dif(q.a, ult.a); for (const p of P) { const d = Math.abs(dif(q.a, p.b + p.a)); if (d < 0.42) p.v += Math.max(-0.3, Math.min(0.3, giro)) * (1 - d / 0.42) * (15 + p.k * 5); } if (Math.abs(giro) > 0.001) anda(); }
      ult = q;
    }, { passive: true });
    escena.addEventListener('pointerleave', () => { ult = null; });
    let sy = scrollY; addEventListener('scroll', () => { const d = Math.max(-60, Math.min(60, scrollY - sy)); sy = scrollY; if (!escena.offsetParent || scrollY > H) return; for (const p of P) p.v += Math.sin(p.b) * d * 0.012 * (0.6 + p.f); anda(); }, { passive: true });
  }
  boton.addEventListener('pointerdown', (e) => { if (!e.button) empieza(); });
  boton.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); empieza(); } }); boton.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') acaba(); });
  boton.addEventListener('blur', acaba); boton.addEventListener('click', (e) => { if (!e.detail && !ruge) { empieza(); setTimeout(acaba, 900); } });   // lectores de pantalla: un clic ruge solo

  let an = 0; const cambia = () => { const w = escena.clientWidth; if (!w) return; if (w !== an || Math.abs(hueco.offsetWidth - D) > 1) { an = w; mide(); pinta(); } };
  new ResizeObserver(cambia).observe(escena);
  hoja.onload = () => { lista = true; cambia(); mide(); for (const p of P) p.ini = quieto.matches ? 0 : reloj + Math.abs(dif(p.b, 0)) / Math.PI * 0.32 + p.k * 0.07; pinta(); anda(); escena.classList.add('lista'); };
  hoja.src = 'img/melena-patatas.webp';
  window.lionMelena = { empieza, acaba, revuelve: (f = 1) => { for (const p of P) p.v += p.e * f * (0.6 + p.f); anda(); }, estado: () => ({ lista, abre, ruge, rugidos, robadas, vivo: !!id, max: Math.max(...P.map((p) => Math.abs(p.a))), crece: Math.min(...P.map((p) => p.g)) }) };
})();
