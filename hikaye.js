// Emir Games ana sayfası: kaydırdıkça ilerleyen hikâye.
// Zemin ve toplar 2B tuvalde, altın zincir WebGL'de, yazılar gerçek HTML'de.
const kok = document.documentElement;
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
const tut = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ara = (v, a, b) => (b === a ? +(v >= b) : tut((v - a) / (b - a)));
const yum = (t) => t * t * (3 - 2 * t);
const kar = (a, b, t) => a + (b - a) * t;

if (kok.classList.contains('canli')) basla();

async function basla() {
  const perdeler = $$('.perde');
  const [GIRIS, KELIME, OYUN, KIR, HALKA, CEMBER, MODLAR, SON] = perdeler.map((_, i) => i);
  const ipuclari = perdeler.map((s) => $$('[data-cue]', s).map((el) => ({ el, z: el.dataset.cue.split(' ').map(Number), orta: el.matches('.yan, .ust-yazi, .son-yazi') })));
  const adimlar = $$('[data-adim]').map((el) => ({ el, sonuc: $('[data-q]', el) }));
  const zemin = $('#zemin'), c = zemin.getContext('2d');
  const telefon = $('.telefon'), ekran = $('.ekran canvas'), ec = ekran.getContext('2d');
  const dizi = $('.dizi'), harfler = $$('span', dizi), ipucu = $$('.ipuclari p');
  const KELIMELER = [[0, 1], [1, 4], [4, 9], [9, 12], [12, 15]]; // SU UÇAK KOLTUK KAPI IŞIK

  /* ---------- ölçüler ---------- */
  let w, h, u, dik, sinir = [], merkez = [], oran, A, dpr;
  function olc() {
    w = zemin.clientWidth; h = zemin.clientHeight; u = h / 10; dik = w <= h; dpr = Math.min(devicePixelRatio || 1, 2);
    zemin.width = w * dpr; zemin.height = h * dpr;
    const gy = innerHeight;
    sinir = perdeler.map((s) => { const t = s.offsetTop; return [t, Math.max(1, s.offsetHeight - s.firstElementChild.parentNode.querySelector('.kare').offsetHeight)]; });
    merkez = KELIMELER.map(([a, b]) => (harfler[a].offsetLeft + harfler[b].offsetLeft + harfler[b].offsetWidth) / 2);
    oran = dik ? { cx: w / 2, cy: gy * 0.665, R: Math.min(w * 0.36, gy * 0.225) } : { cx: w * 0.73, cy: gy * (gy < 500 ? 0.56 : 0.52), R: Math.min(gy * (gy < 500 ? 0.29 : 0.33), w * 0.2) };
    A = oran; oran.gy = gy; gl?.boyut();
  }

  /* ---------- zincir (WebGL) ---------- */
  let gl = null;
  const L0 = 0.5, R0 = 0.4, r0 = 0.15, ADIM = 2 * (L0 + R0) - 2 * r0;
  try { gl = await zincirKur(); } catch { $('#zincir3b').remove(); }

  async function zincirKur() {
    const T = await import('./lib/three.js');
    const tuval = $('#zincir3b'); tuval.addEventListener('webglcontextlost', () => { gl = null; tuval.remove(); });
    const ren = new T.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, powerPreference: 'high-performance' });
    ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
    const sahne = new T.Scene(), kam = new T.PerspectiveCamera(30, 1, 0.1, 100); kam.position.z = 5 / Math.tan(Math.PI / 12);
    // stüdyo ışığı: karanlık oda, birkaç parlak pano
    const oda = new T.Scene(); oda.background = new T.Color(0x4a3413);
    const pano = (x, y, z, en, boy, renk, guc) => { const m = new T.Mesh(new T.PlaneGeometry(en, boy), new T.MeshBasicMaterial({ color: new T.Color(renk).multiplyScalar(guc), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); oda.add(m); };
    pano(0, 8, 3, 12, 3, 0xfff3d6, 9); pano(-8, 2, 4, 2.4, 9, 0xffe2ae, 6); pano(8, -1, 3, 1.6, 9, 0xbfd2ff, 3.4); pano(3, 3, 9, 3, 2, 0xffffff, 5); pano(-3, -4, 9, 7, 2.5, 0xffd48a, 1.5); pano(0, -8, 2, 12, 3, 0x7a4a12, 2);
    const pm = new T.PMREMGenerator(ren); sahne.environment = pm.fromScene(oda, 0.03).texture; pm.dispose();
    const altin = new T.MeshStandardMaterial({ color: 0xf0b63f, metalness: 1, roughness: 0.2 });

    // halka: iki ucu yuvarlak kapalı yol boyunca boru. L=0 olunca tam çember.
    const NU = 120, NV = 20;
    function halkaDoldur(geo, L, R, r) {
      const p = geo.attributes.position.array, n = geo.attributes.normal.array; const cevre = 4 * L + 2 * Math.PI * R; let k = 0;
      for (let i = 0; i <= NU; i++) {
        let s = ((i % NU) / NU) * cevre, x, y, nx, ny;
        if (s < 2 * L) { x = -L + s; y = -R; nx = 0; ny = -1; }
        else if ((s -= 2 * L) < Math.PI * R) { const a = -Math.PI / 2 + s / R; nx = Math.cos(a); ny = Math.sin(a); x = L + R * nx; y = R * ny; }
        else if ((s -= Math.PI * R) < 2 * L) { x = L - s; y = R; nx = 0; ny = 1; }
        else { s -= 2 * L; const a = Math.PI / 2 + s / R; nx = Math.cos(a); ny = Math.sin(a); x = -L + R * nx; y = R * ny; }
        for (let j = 0; j <= NV; j++) { const b = (j / NV) * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b); n[k] = nx * cb; p[k++] = x + nx * cb * r; n[k] = ny * cb; p[k++] = y + ny * cb * r; n[k] = sb; p[k++] = sb * r; }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    }
    function halkaGeo() {
      const g = new T.BufferGeometry(), say = (NU + 1) * (NV + 1) * 3, ix = [];
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(say), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(say), 3));
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      g.setIndex(ix); halkaDoldur(g, L0, R0, r0); return g;
    }
    const N = 20, cok = new T.InstancedMesh(halkaGeo(), altin, 2 * N + 1), tek = new T.Mesh(halkaGeo(), altin); cok.frustumCulled = tek.frustumCulled = false; sahne.add(cok, tek);
    const M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(); let sonM = 0;
    return {
      boyut() { ren.setPixelRatio(Math.min(dpr, dik ? 1.75 : 2)); ren.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); },
      ciz(z, t) {
        cok.visible = !!z.zincir; tek.visible = !!z.tek;
        if (z.zincir) for (let i = -N; i <= N; i++) {
          let s = (i * ADIM + z.o) * z.s, yan = Math.sign(i), kop = z.kop, buyuk = z.s;
          const ca = Math.cos(z.a), sa = Math.sin(z.a), dalga = Math.sin(t * 0.9 + s * 0.55) * 0.07 * z.sal;
          let x = z.x + ca * s - sa * dalga, y = z.y + sa * s + ca * dalga, roll = (i & 1 ? Math.PI / 2 : 0) + z.don + Math.sin(t * 0.7 + i) * 0.05 * z.sal, donus = z.a;
          if (z.yari && s < -0.01) { y -= z.yari * z.yari * 14; }
          if (z.titre) { y += Math.sin(t * 71 + i * 1.7) * 0.028 * z.titre; }
          if (kop) { const f = kop * kop, a = Math.abs(i); x += yan * f * (9 + a * 1.4); y += (Math.sin(kop * 3) * 1.1 - f * 6) * (0.4 + (i * i % 5) / 6); donus += yan * kop * (0.5 + (a % 3) * 0.35); roll += kop * (a % 4); }
          if ((z.tek && i === 0) || (z.yari >= 1 && s < -0.01)) buyuk = 0.0001;
          Q.setFromEuler(E.set(0, 0, donus)); Q2.setFromEuler(E.set(roll, 0, 0)); Q.multiply(Q2);
          M.compose(V.set(x, y, z.z || 0), Q, S.set(buyuk, buyuk, buyuk)); cok.setMatrixAt(i + N, M);
        }
        cok.instanceMatrix.needsUpdate = true;
        if (z.tek) { const b = z.tek; if (b.m !== sonM) { halkaDoldur(tek.geometry, L0 * (1 - b.m), kar(R0, 0.62, b.m), kar(r0, 0.11, b.m)); sonM = b.m; } tek.position.set(b.x, b.y, 0); tek.rotation.set(b.rx, b.ry, b.rz); tek.scale.setScalar(b.s); }
        ren.render(sahne, kam);
      },
      temizle() { ren.clear(); },
    };
  }

  /* ---------- toplar ---------- */
  const RENK = { mavi: ['#A9C6FF', '#2F6BFF', '#1238B8'], turuncu: ['#FFC79A', '#FF7A1A', '#BF4700'], beyaz: ['#FFFFFF', '#F1F2F7', '#A9B0C4'], pembe: ['#FFC9E0', '#FF6FAE', '#C7347A'], mor: ['#D3C0FF', '#8A5BFF', '#4E25C4'], yesil: ['#9BF2C8', '#12B76A', '#067043'], turkuaz: ['#A8F1F7', '#19C3D6', '#0A7583'], siyah: ['#6A6A72', '#2A2A2E', '#0C0C0E'] };
  const [MAVI, TURUNCU, BEYAZ, PEMBE, MOR, YESIL, TURKUAZ, SIYAH] = [0, 1, 2, 3, 4, 5, 6, 7];
  const toplar = Object.entries(RENK).map(([ad, r], i) => {
    // çapı 1 olan topun ışığı; çizerken büyütülür
    const g = c.createRadialGradient(-0.16, -0.28, 0, -0.16, -0.28, Math.hypot(0.66, 0.78)); g.addColorStop(0, r[0]); g.addColorStop(0.46, r[1]); g.addColorStop(1, r[2]);
    return { ad, boya: g, goz: ad === 'siyah' ? '#fff' : '#000', x: 0, y: -400, d: 60, vx: 0, vy: 0, vd: 0, gx: 0, gy: 0, kirp: 1 + i * 0.7, ilk: true };
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { sonKare = ''; kirli = true; } });
  const imlec = { x: 0, y: 0, son: -99 };
  addEventListener('pointermove', (e) => { imlec.x = e.clientX; imlec.y = e.clientY; imlec.son = performance.now() / 1000; }, { passive: true });
  addEventListener('touchstart', (e) => { imlec.x = e.touches[0].clientX; imlec.y = e.touches[0].clientY; imlec.son = performance.now() / 1000; }, { passive: true });

  function topCiz(b, bak, t) {
    const d = b.d; if (d < 1) return; c.save(); c.translate(b.x, b.y); c.scale(d, d); c.fillStyle = b.boya; c.beginPath(); c.arc(0, 0, 0.5, 0, 7); c.fill(); c.restore();
    const dx = bak.x - b.x, dy = bak.y - b.y, uz = Math.max(Math.hypot(dx, dy), 40); b.gx += (dx / uz - b.gx) * 0.16; b.gy += (dy / uz - b.gy) * 0.16;
    if (t > b.kirp + 0.12) b.kirp = t + 3 + Math.random() * 4; const kapali = t > b.kirp ? 0.1 : 1;
    const ex = b.x + (0.34 + 0.17 * b.gx - 0.5) * d, ey = b.y + (0.4 + 0.17 * b.gy - 0.5) * d; c.fillStyle = b.goz;
    for (const s of [0, 0.225]) { c.beginPath(); c.roundRect(ex + s * d, ey + 0.1 * d * (1 - kapali), 0.095 * d, 0.2 * d * kapali, 0.05 * d * kapali); c.fill(); }
  }
  const cemberde = (i, n, R = A.R, faz = -Math.PI / 2) => [A.cx + Math.cos(faz + (i / n) * Math.PI * 2) * R, A.cy + Math.sin(faz + (i / n) * Math.PI * 2) * R];

  /* Her sahnede topların nerede durduğu: [x, y, çap, düşerek mi geliyor] */
  function dizilis(T) {
    const { cx, cy, R, gy } = A, d = R * 0.46, y = [], p = T - CEMBER; let bak = null, etiket = [], ek = null;
    const yukarida = (i) => [w * (0.12 + 0.11 * i), -R, d];
    if (p < 0) return { y: toplar.map((_, i) => yukarida(i)), gizli: T < CEMBER - 0.02 };
    if (p < 0.48) { // yığın
      const D = dik ? w * 0.27 : Math.min(R * 0.86, w * 0.158), taban = gy - D / 2, g = D * 0.98, x0 = dik ? w / 2 : w - g * 1.95;
      const yer = [[-1.5, 0], [0.5, 0], [-0.5, 0], [1.5, 0], [-1, 1], [1, 1], [0, 1], [0.05, 2]];
      yer.forEach(([a, k], i) => y.push(p > 0.05 + i * 0.03 ? [x0 + a * g, taban - k * g * 0.866, D, 1] : [x0 + a * g, -D * 1.4, D, 2]));
    } else if (T < MODLAR) { // oda
      const n = Math.floor(ara(p, 0.52, 0.8) * 6.99);
      toplar.forEach((_, i) => y.push(i < 6 ? (i < n ? [...cemberde(i, 6), d] : [cemberde(i, 6)[0] < cx ? cx - R * 1.2 - w : cx + R * 1.2 + w, cemberde(i, 6)[1], d]) : [cx, gy + R, d]));
      ek = { koltuk: ara(p, 0.48, 0.52), kod: ara(p, 0.5, 0.54), n }; ['Rümeysa', 'Emre', 'Kaan', 'Selin', 'Zeynep', 'Deniz'].forEach((ad, i) => i < n && etiket.push([i, ad]));
    } else if (T < SON) {
      const s = Math.min(5, Math.floor((T - MODLAR) * 6)), q = (T - MODLAR) * 6 - s;
      if (s === 0) { // biri büyür
        const b = kar(d, R * 1.5, yum(ara(q, 0.25, 0.7))), sira = [MAVI, TURUNCU, BEYAZ, MOR, YESIL]; let k = 0;
        toplar.forEach((_, i) => { if (i === PEMBE) y.push([cx, cy - R * 0.22, b]); else if (sira.includes(i)) { y.push([cx + (k++ - 2) * R * 0.5, cy + R * 0.92, d * 0.82]); } else y.push([cx + (i === SIYAH ? 1 : -1) * w, cy, d]); });
        bak = { x: cx, y: cy - R * 0.2 }; if (q > 0.2) etiket = [[PEMBE, 'Selin']];
      } else if (s === 1) { // çizgi
        const X = kar(cx - R * 0.95, cx + R * 0.8, yum(ara(q, 0.15, 0.85))), cizgi = cy - R * 0.12, D = d * 1.35, sira = [MAVI, TURUNCU, PEMBE, MOR]; let k = 0;
        toplar.forEach((_, i) => { if (i === BEYAZ) y.push([X, cizgi - D / 2, D]); else if (sira.includes(i)) { y.push([cx + (k++ - 1.5) * R * 0.56, cy + R * 0.42, d]); } else y.push([cx, gy + R * 2, d]); });
        bak = { x: X, y: cizgi - D / 2 }; ek = { cizgi, boy: ara(q, 0.1, 0.24), sol: dik ? 0 : cx - R * 1.3 };
      } else if (s === 2) { // aynı kafa
        const k = yum(ara(q, 0.35, 0.55)), D = d * 1.25, uc = [[-0.5, -0.29], [0.5, -0.29], [0, 0.577]];
        const dagin = [[-0.75, -0.75], [0.8, -0.62], [0.05, 0.05], [0, 0], [-0.8, 0.85], [0.8, 0.85]];
        toplar.forEach((_, i) => { const uclu = [MAVI, TURUNCU, PEMBE].indexOf(i); if (uclu >= 0) y.push([cx + kar(dagin[uclu][0] * R, uc[uclu][0] * D, k), cy - R * 0.25 + kar(dagin[uclu][1] * R, uc[uclu][1] * D, k), D]); else if (i === BEYAZ || i === MOR) { const g = dagin[i === MOR ? 4 : 5]; y.push([cx + g[0] * R, cy + g[1] * R, d]); } else y.push([cx, -R * 2, d]); });
        if (q > 0.2) etiket = [[MAVI, 'Çay'], [TURUNCU, 'Çay'], [PEMBE, 'Çay']].filter(() => k < 0.02).concat([[MOR, 'Peynir'], [BEYAZ, 'Zeytin']]); if (k > 0.5) { bak = { x: cx, y: cy - R * 0.25 }; if (k > 0.98) etiket.push([PEMBE, 'Çay']); }
      } else if (s === 3) { // yaklaşma
        const b = Math.floor(ara(q, 0.25, 0.75) * 3.99) / 3, D = d * 1.9;
        toplar.forEach((_, i) => { if (i === MAVI) y.push([cx + R * 0.38, cy - R * 0.1, D]); else if (i === TURUNCU) { const m = kar(R * 1.32, D / 2 + d * 0.69, b); y.push([cx + R * 0.38 - m * 0.86, cy - R * 0.1 + m * 0.5, d * 1.38]); } else if (i === BEYAZ) y.push([cx + R * 0.86, cy + R * 0.92, d * 0.7]); else if (i === YESIL) y.push([cx + R * 0.2, cy + R * 1.02, d * 0.7]); else y.push([cx + w, cy, d]); });
        bak = 'birbiri';
      } else if (s === 4) { // patlak
        const n = 5, tur = ara(q, 0.18, 0.72) * 5, k = Math.floor(tur), f = yum(ara(tur - k, 0.45, 1)), sira = [MAVI, PEMBE, BEYAZ, TURKUAZ, MOR], pat = q > 0.74;
        const yer = (j) => cemberde(j % n, n, R * 0.92), a = yer(Math.min(k, 4)), b = yer(Math.min(k + 1, 4)), ic = 0.52; const nok = (v) => [kar(cx, v[0], ic), kar(cy, v[1], ic)], na = nok(a), nb = nok(b);
        const X = kar(na[0], nb[0], f), Y = kar(na[1], nb[1], f), D = kar(d * 0.75, d * 1.5, ara(q, 0.18, 0.74));
        toplar.forEach((_, i) => { const j = sira.indexOf(i); if (j >= 0) y.push([...yer(j), pat && i === MOR ? d * 0.62 : d]); else y.push([cx, gy + R * 2, d]); });
        bak = pat ? { x: yer(4)[0], y: yer(4)[1] } : { x: X, y: Y }; ek = { sicak: pat ? null : [X, Y, D, ara(q, 0.45, 0.74)], pat, yer: nok(yer(4)), D: d * 1.5 };
      } else { // sıraya dizil
        toplar.forEach((_, i) => y.push([cx + ((i % 4) - 1.5) * R * 0.56, cy + (i < 4 ? -1 : 1) * R * 0.3, d * 1.05]));
      }
    } else { // son: halkanın içinde
      const s = sonHalka(T - SON); toplar.forEach((_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI * 2, m = s.hedef * 0.6; y.push([s.cx + Math.cos(a) * m, s.cy + Math.sin(a) * m, s.hedef * 0.4]); });
    }
    return { y, bak, etiket, ek };
  }
  function sonHalka(p) {
    const gy = A.gy, cx = dik ? w / 2 : w * 0.73, cy = dik ? gy * 0.285 : gy * 0.48, hedef = dik ? Math.min(w * 0.33, gy * 0.17) : Math.min(gy * 0.31, w * 0.19), k = yum(ara(p, 0.03, 0.5)), genis = Math.hypot(w, h) * 1.05;
    return { cx: kar(w / 2, cx, k), cy: kar(gy / 2, cy, k), r: genis * Math.pow(hedef / genis, k), hedef };
  }

  /* ---------- telefonun ekranı ---------- */
  const resimler = {}; const SAYI = { menu: 1, emoji: 8, turetme: 17, ingilizce: 7, gunluk: 1 };
  const yukle = (m) => { if (resimler[m]) return; resimler[m] = Array.from({ length: SAYI[m] }, (_, i) => { const r = new Image(); r.decoding = 'async'; r.src = `kareler/${m}-${i}.webp`; r.onload = () => { sonKare = ''; }; return r; }); };
  const BOLUM = [['menu', 0, 0.07, 0, 0], ['emoji', 0.07, 0.27, 0.13, 0.225], ['turetme', 0.27, 0.62, 0.32, 0.575], ['ingilizce', 0.62, 0.83, 0.66, 0.785], ['gunluk', 0.83, 2, 0, 0]]; let sonKare = '';
  function ekranCiz(p) {
    const i = Math.max(0, BOLUM.findLastIndex((b) => p >= b[1])), [m, b0, , k0, k1] = BOLUM[i], n = SAYI[m], kare = Math.min(n - 1, Math.floor(ara(p, k0, k1) * n)), gecis = i ? yum(ara(p, b0, b0 + 0.022)) : 1;
    const ad = `${m}${kare}${gecis.toFixed(3)}`; if (ad === sonKare) return; yukle(m); if (i + 1 < BOLUM.length) yukle(BOLUM[i + 1][0]);
    const r = resimler[m][kare]; if (!r.complete || !r.naturalWidth) return; sonKare = ad;
    if (gecis < 1) { const o = BOLUM[i - 1][0], e = resimler[o]?.at(-1); yukle(o); if (e?.naturalWidth) ec.drawImage(e, -180 * gecis, 0, 600, 1304); ec.fillStyle = `rgba(0,0,0,${0.5 * gecis})`; ec.fillRect(0, 0, 600, 1304); }
    ec.drawImage(r, 600 * (1 - gecis), 0, 600, 1304);
  }

  /* ---------- zemin ---------- */
  const DUZ = ['#FFD21F', '#3B12A8', '#DB1029', '#B5E61D', '#FFB3D1', '#B80D6F', '#FFD21F'], ACIK = [1, 0, 0, 1, 1, 0, 1];
  let gece; const geceYap = () => { gece = c.createRadialGradient(w * 0.6, h * 0.36, 0, w * 0.6, h * 0.36, Math.hypot(w, h) * 0.72); gece.addColorStop(0, '#1b3a6e'); gece.addColorStop(0.5, '#0d1f42'); gece.addColorStop(1, '#060d1d'); };
  const doldur = (r) => { c.fillStyle = r; c.fillRect(0, 0, w, h); };
  const daire = (x, y, r, renk) => { c.fillStyle = renk; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); };

  /* ---------- zincirin duruşu ---------- */
  function anahtarlar() {
    const tel = telefonYeri(1), kx = 0;
    const g = dik ? { x: 1.75 - (0.1 * w) / u, y: 1.75, a: -1.02, s: 0.96 } : { x: (w / u) * 0.22, y: 0.6, a: -0.92, s: 1.6 };
    return [
      [0, { ...g, yari: 0, sal: 1, don: 0.5 }],
      [0.5, { ...g, y: g.y + 0.6, yari: 0, sal: 1, don: 0.9 }],
      [1.1, { x: 0, y: dik ? 2.35 : 3.15, a: 0, s: dik ? 0.6 : 0.78, yari: 0, sal: 0.6, don: 0.35 }],
      [1.94, { x: 0, y: dik ? 2.35 : 3.15, a: 0, s: dik ? 0.6 : 0.78, yari: 0, sal: 0.6, don: 0.35 }],
      [2.07, { x: tel.x, y: tel.y, a: Math.PI / 2, s: dik ? 0.4 : 0.5, yari: 1, sal: 0, don: 0.3 }],
      [2.9999, { x: tel.x, y: tel.y, a: Math.PI / 2, s: dik ? 0.4 : 0.5, yari: 1, sal: 0, don: 0.3 }],
      [3, { x: kx, y: 0, a: 0, s: dik ? 0.92 : 1.5, yari: 0, sal: 0.3, don: 0 }],
      [9, { x: kx, y: 0, a: 0, s: dik ? 0.92 : 1.5, yari: 0, sal: 0, don: 0 }],
    ];
  }
  const telefonYeri = () => ({ x: (telefon.offsetLeft + telefon.offsetWidth / 2 - w / 2) / u, y: (h / 2 - telefon.offsetTop) / u + 0.05 });
  let anahtar = [];
  function zincirDurumu(T, izX) {
    let i = 0; while (i < anahtar.length - 2 && T >= anahtar[i + 1][0]) i++;
    const [t0, a] = anahtar[i], [t1, b] = anahtar[i + 1], k = yum(ara(T, t0, t1)), z = {}; for (const o in a) z[o] = kar(a[o], b[o], k);
    const mod = 2 * ADIM; let o = -(izX / u) / (anahtar[2][1].s) - Math.min(T, 1) * 3; const y = Math.round(o / mod) * mod; o = (o - y) * (1 - yum(ara(T, 1.95, 2.07))); z.o = o;
    z.titre = ara(T, 3.3, 3.49) * (T < 3.5); z.kop = ara(T, 3.49, 3.72); z.zincir = T < 3.8; z.tek = null;
    if (T >= 3.1 && T < 5) {
      const p = T - HALKA, m = yum(ara(p, 0.31, 0.47)), buyu = ara(p, 0.7, 1), s0 = z.s * kar(1, dik ? 1.12 : 1, ara(T, 3.5, 3.6)), s1 = dik ? Math.min(w * 0.4 / u / 0.62, 4) : 4.4, genis = (Math.hypot(w, h) / 2 / u) / 0.5 * 1.08;
      z.tek = { x: 0, y: z.titre ? Math.sin(performance.now() * 0.07) * 0.03 * z.titre : 0, rz: Math.sin(ara(T, 3.5, 3.95) * 9) * 0.22 * (1 - ara(T, 3.5, 3.95)), rx: Math.sin(yum(ara(p, 0, 0.3)) * Math.PI * 2) * 0.55, ry: yum(ara(p, 0.22, 0.42)) * Math.PI, m, s: kar(s0, s1, m) * Math.pow(genis / s1, buyu * buyu) };
      z.disk = { k: yum(ara(p, 0.5, 0.6)), r: 0.62 * z.tek.s * u };
    }
    return z;
  }

  /* ---------- ana döngü ---------- */
  let ys = scrollY, once = performance.now(), salinim = 0, salHiz = 0, patlama = null, sonYazi = '', kirli = true;
  const bolumde = () => { let T = 0, i = 0; for (; i < sinir.length; i++) { const p = (ys - sinir[i][0]) / sinir[i][1]; if (p < 1 || i === sinir.length - 1) { T = i + tut(p, 0, 0.99999); break; } } return T; };

  function kare(simdi) {
    requestAnimationFrame(kare);
    const dt = Math.min(0.05, (simdi - once) / 1000), t = simdi / 1000; once = simdi;
    const eski = ys; if (Math.abs(scrollY - ys) > innerHeight * 3) ys = scrollY; else ys += (scrollY - ys) * (1 - Math.exp(-dt * 10)); if (Math.abs(scrollY - ys) < 0.3) ys = scrollY;
    if (kirli) { kirli = false; olc(); geceYap(); anahtar = anahtarlar(); }
    const T = bolumde(), P = (i) => tut(T - i);

    // yazılar
    perdeler.forEach((_, i) => { const p = T >= i && T < i + 1 ? T - i : -1; for (const { el, z, orta } of ipuclari[i]) goster(el, p < 0 && !(i === 0 && T === 0) ? 0 : ara(p, z[0], z[1]), p < 0 ? 0 : z[2] > 1 ? 0 : ara(p, z[2], z[3]), orta); });
    adimlar.forEach(({ el, sonuc }, i) => { const q = T >= MODLAR && T < SON ? (T - MODLAR) * 6 - i : -1; const son = i === 5; goster(el, q < 0 || q >= 1 ? 0 : ara(q, 0.12, 0.2), ara(q, son ? 0.88 : 0.93, son ? 0.96 : 0.99), true); if (sonuc) { const o = yum(ara(q, +sonuc.dataset.q, +sonuc.dataset.q + 0.08)); sonuc.style.opacity = o; } });

    // kelime zinciri
    const pk = T - KELIME, dur = tut(ara(pk, 0.1, 0.9) * 5 - 0.5, 0, 4), sira = Math.floor(dur), ic = yum(ara(dur - sira, 0.3, 0.7)), orta = kar(merkez[sira], merkez[Math.min(4, sira + 1)], ic), secili = ic > 0.5 ? sira + 1 : sira, kelimede = pk > 0 && pk < 1;
    const giris = 1 - yum(ara(pk, 0, 0.12)), cikis = yum(ara(pk, 0.9, 1)), izX = orta - giris * w * 1.1 + cikis * w * 0.9;
    dizi.style.visibility = kelimede ? 'visible' : 'hidden';
    if (kelimede) { dizi.style.transform = `translate3d(${w / 2 - izX}px,-50%,0)`; harfler.forEach((el, i) => { const [a, b] = KELIMELER[secili]; el.style.opacity = i >= a && i <= b ? 1 : 0.22; }); }
    ipucu.forEach((el, i) => { const o = kelimede && i === secili ? Math.min(ara(pk, 0.1, 0.14), 1 - ara(pk, 0.89, 0.93), Math.abs(ic - 0.5) * 2) : 0; el.style.opacity = yum(o); });

    // telefon zincirin ucunda sallanır
    const po = T - OYUN, gor = po > -0.12 && po < 1.12; salHiz += (-salinim * 26 - salHiz * 3.2 + (ys - eski) * -0.55) * dt; salinim = tut(salinim + salHiz * dt, -5, 5);
    const in_ = 1 - yum(ara(po, -0.02, 0.07)), cik = yum(ara(po, 0.95, 1.0)), telY = in_ * 105 - cik * 125; telefon.style.visibility = gor && T >= OYUN && T < KIR ? 'visible' : 'hidden';
    if (gor) { const don = [0, -9, 8, -7, 6][Math.max(0, BOLUM.findLastIndex((b) => po >= b[1]))]; telDon += (don - telDon) * (1 - Math.exp(-dt * 5)); telefon.style.transformOrigin = '50% -20%'; telefon.style.transform = `translate3d(0,${telY}svh,0) rotate(${(salinim * 0.7).toFixed(3)}deg) perspective(1600px) rotateY(${telDon.toFixed(2)}deg)`; ekranCiz(tut(po)); }
    if (T > 0.3) { yukle('menu'); } if (T > 1) yukle('emoji');

    // zemin
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const z = zincirDurumu(T, izX); let acik = 0;
    if (z.a > 1.4 && T > 2 && T < 3) { const k = (salinim * 0.7 * Math.PI) / 180; z.x += k * -telefon.offsetHeight * 0.2 / u * -1; z.a -= k; } z.y -= T >= 1.98 && T < 3 ? (telY / 100) * A.gy / u * (T < 2.5 ? ara(T, 1.99, 2.04) : 1) : 0;
    if (T >= KIR && T < KIR + 0.16) z.y += (1 - ara(T, 3, 3.16)) ** 2 * 12;
    if (T < CEMBER) { doldur(gece); if (z.disk?.k > 0) { if (!gl) daire(w / 2, h / 2, z.disk.r * 1.13, '#E8B54A'); daire(w / 2, h / 2, z.disk.r * z.disk.k, DUZ[0]); acik = +(z.disk.r > w * 0.5 && z.disk.r > h * 0.42); } }
    else if (T < SON) {
      const s = T < MODLAR ? -1 : Math.min(5, Math.floor((T - MODLAR) * 6)), q = s < 0 ? 1 : (T - MODLAR) * 6 - s, k = yum(ara(q, 0, 0.17)); doldur(DUZ[Math.max(0, s)]);
      if (s >= 0) daire(A.cx, A.cy, Math.hypot(Math.max(A.cx, w - A.cx), Math.max(A.cy, h - A.cy)) * 1.02 * k * k, DUZ[s + 1]); acik = ACIK[k > 0.86 ? s + 1 : Math.max(0, s)];
    } else { doldur(gece); const s = sonHalka(T - SON); if (!gl) daire(s.cx, s.cy, s.r * 1.13, '#E8B54A'); daire(s.cx, s.cy, s.r, DUZ[0]); acik = +(T - SON < 0.17); }
    const yaziRenk = acik ? '#000' : '#fff'; if (yaziRenk !== sonYazi) { kok.style.setProperty('--yazi', sonYazi = yaziRenk); $('meta[name=theme-color]').content = acik ? '#ffd21f' : '#0a1730'; }

    // toplar
    if (T > CEMBER - 0.3) {
      const D = dizilis(T), sk = D.ek, yazi = T >= MODLAR && T < SON && !acik ? '#fff' : '#000';
      if (sk?.koltuk) { for (let i = 0; i < 6; i++) { const [x, y] = cemberde(i, 6); daire(x, y, A.R * 0.23 * yum(sk.koltuk), '#E0AE00'); } c.globalAlpha = sk.kod; c.fillStyle = '#000'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${A.R * 0.36}px ${yaziTipi}`; c.fillText('GECE', A.cx, A.cy); c.globalAlpha = 1; }
      if (sk?.cizgi) { c.fillStyle = '#fff'; c.fillRect(sk.sol, sk.cizgi, (w - sk.sol) * sk.boy, Math.max(6, A.R * 0.035)); }
      if (sk?.sicak) { const [x, y, d, k] = sk.sicak, tt = k * d * 0.035; daire(x + Math.sin(t * 60) * tt, y + Math.cos(t * 53) * tt, (d / 2) * (1 + Math.sin(t * (8 + k * 16)) * 0.05 * k), '#000'); }
      if (sk?.pat && !patlama) patlama = t; if (!sk?.pat) patlama = null;
      if (patlama && t - patlama < 0.7) { const k = (t - patlama) / 0.7, f = 1 - (1 - k) ** 3; for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.3, m = sk.D * (0.35 + f * (1.1 + (i % 3) * 0.45)); daire(sk.yer[0] + Math.cos(a) * m, sk.yer[1] + Math.sin(a) * m, sk.D * 0.13 * (1 - k) * (1 + (i % 2)), '#000'); } }
      if (!D.gizli) {
        toplar.forEach((b, i) => {
          const [x, y, d, dus] = D.y[i]; if (b.ilk) { b.x = x; b.y = y; b.d = d; b.ilk = false; }
          if (dus) { b.d += (d - b.d) * (1 - Math.exp(-dt * 14)); if (dus === 2) { b.y += (y - b.y) * (1 - Math.exp(-dt * 9)); if (b.y < 0) b.x = x; b.vy = b.vx = 0; } else { b.x += (x - b.x) * (1 - Math.exp(-dt * 9)); b.vx = 0; if (b.y > y + 2) { b.y += (y - b.y) * (1 - Math.exp(-dt * 9)); b.vy = 0; } else { b.vy += A.gy * 3.4 * dt; b.y += b.vy * dt; if (b.y >= y) { b.y = y; b.vy = Math.abs(b.vy) > 60 ? -b.vy * 0.34 : 0; } } } }
          else { const n = 3, hh = dt / n; for (let j = 0; j < n; j++) { b.vx += ((x - b.x) * 90 - b.vx * 13) * hh; b.vy += ((y - b.y) * 90 - b.vy * 13) * hh; b.vd += ((d - b.d) * 130 - b.vd * 14) * hh; b.x += b.vx * hh; b.y += b.vy * hh; b.d += b.vd * hh; } }
        });
        const elde = t - imlec.son < 2.5, uzak = { x: w * (0.5 + 0.4 * Math.sin(t * 0.5)), y: h * (0.35 + 0.2 * Math.sin(t * 0.83)) };
        [...toplar.keys()].sort((a, b) => toplar[a].d - toplar[b].d).forEach((i) => { const b = toplar[i]; let bak = elde ? imlec : uzak; if (D.bak === 'birbiri') bak = i === MAVI ? toplar[TURUNCU] : toplar[MAVI]; else if (D.bak) bak = Math.hypot(D.bak.x - b.x, D.bak.y - b.y) < b.d * 0.3 ? (elde ? imlec : { x: b.x - 200, y: b.y + 160 }) : D.bak; else if (!elde && T < MODLAR && D.ek) bak = { x: A.cx, y: A.cy }; topCiz(b, bak, t); });
        if (D.etiket?.length) { c.fillStyle = yazi; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `650 ${tut(A.R * 0.085, 14, 22)}px ${yaziTipi}`; for (const [i, s] of D.etiket) { const b = toplar[i]; c.fillText(s, b.x, b.y + b.d / 2 + 7); } }
      }
    }

    // zincir
    if (gl) {
      if (T >= SON) { const s = sonHalka(T - SON); gl.ciz({ zincir: false, tek: { x: (s.cx - w / 2) / u, y: (h / 2 - s.cy) / u, m: 1, s: s.r / u / 0.62, rx: 0, ry: 0, rz: 0 } }, t); tuvalDolu = true; }
      else if (T < CEMBER) { gl.ciz(z, t); tuvalDolu = true; }
      else if (tuvalDolu) { gl.temizle(); tuvalDolu = false; }
    }
  }
  let telDon = 0, tuvalDolu = false; const yaziTipi = getComputedStyle(document.body).fontFamily;
  function goster(el, g, ck, orta) {
    const o = yum(g) * (1 - yum(ck)); if (el._o === o) return; el._o = o; el.style.opacity = o; el.classList.toggle('acik', o > 0.3);
    const ky = (1 - yum(g)) * 34 - yum(ck) * 34; el.style.transform = `translate3d(0,calc(${orta && !dik ? '-50%' : '0px'} + ${ky}px),0)`;
  }

  // klavyeyle gelen odak görünmeyen bir bağlantıya düşerse o sahneye git
  addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-cue]'); if (!el || !e.target.matches(':focus-visible')) return; const i = perdeler.findIndex((s) => s.contains(el)); const z = el.dataset.cue.split(' ').map(Number); scrollTo(0, sinir[i][0] + sinir[i][1] * (z[2] > 1 ? 1 : (z[1] + z[2]) / 2)); });
  // telefonda adres çubuğu açılıp kapanınca yeniden ölçme, yalnız genişlik değişince
  let sonW = innerWidth, sonH = innerHeight; addEventListener('resize', () => { if (innerWidth !== sonW || Math.abs(innerHeight - sonH) > 140) { sonW = innerWidth; sonH = innerHeight; kirli = true; } });
  document.fonts?.ready.then(() => { kirli = true; });
  requestAnimationFrame(kare);
}
