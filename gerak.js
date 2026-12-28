{
const cari = s => document.querySelector(s), semua = s => [...document.querySelectorAll(s)];
const diam = matchMedia('(prefers-reduced-motion:reduce)');
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- kotak 3D, ukuran asli dalam mm: badan 90 x 90 x 165, atap 52, pegangan 36 */
const panggung = cari('#panggung'), kotak = cari('#kotak');
const miring = Math.asin(45 / 52) * 180 / Math.PI;
const sisi = [];
let u = 1, putar = -34, laju = 0, disentuh = false, tarik = null;

function susun() {
  u = Math.min((panggung.clientHeight - 8) / 232, panggung.clientWidth / 150, 2.6);
  kotak.replaceChildren(); sisi.length = 0;
  const T = (x, y, z) => `translate3d(${x * u}px,${y * u}px,${z * u}px)`;
  const muka = (k, gambar, w, h, tr, gelap, potong) => {
    const e = document.createElement('div'); e.className = 'sisi';
    e.style.cssText = `width:${w * u}px;height:${h * u}px;background-image:url(aset/${gambar}.webp);transform:rotateY(${k * 90}deg) ${tr};${potong || ''}`;
    if (gelap !== null) { const i = document.createElement('i'); e.append(i); sisi.push([i, k, gelap]); }
    kotak.append(e); return e;
  };
  ['depan', 'kanan', 'belakang', 'kiri'].forEach((n, k) => muka(k, n, 90, 165, T(-45, 62, 45), 0));
  for (const [n, k] of [['atap-depan', 0], ['atap-belakang', 2]]) muka(k, n, 90, 52, T(-45, 62, 45) + ` rotateX(${miring}deg) translateY(${-52 * u}px)`, 0);
  for (const [n, k] of [['atap-kanan', 1], ['atap-kiri', 3]]) muka(k, n, 90, 52, T(-45, 62, 45) + ` rotateX(${miring + 2}deg) translateY(${-52 * u}px)`, .14, 'clip-path:polygon(50% 0,100% 100%,0 100%)');
  for (const k of [0, 2]) { // sisi dalam atap
    const e = muka(k, 'depan', 90, 52, T(-45, 62, 44.6) + ` rotateX(${miring}deg) translateY(${-52 * u}px)`, null);
    e.style.background = '#1C402B'; e.style.backfaceVisibility = e.style.webkitBackfaceVisibility = 'visible';
  }
  for (const [n, k] of [['pegangan-depan', 0], ['pegangan-belakang', 2]]) muka(k, n, 90, 36.5, T(-45, 0, .6), null);
  tampil();
}
function tampil() {
  kotak.style.transform = `rotateX(-7deg) rotateY(${putar}deg) translateY(${-227 * u}px)`;
  for (const [i, k, g] of sisi) i.style.opacity = jepit(.2 - .2 * Math.cos((putar + k * 90) * Math.PI / 180 + .45) + g, 0, .5).toFixed(3);
}
const catat = () => panggung.setAttribute('aria-valuenow', Math.round(((-putar % 360) + 360) % 360));
panggung.addEventListener('pointerdown', e => { tarik = e.clientX; disentuh = true; laju = 0; panggung.setPointerCapture(e.pointerId); });
panggung.addEventListener('pointermove', e => { if (tarik === null) return; laju = (e.clientX - tarik) * .55; tarik = e.clientX; putar += laju; tampil(); });
for (const n of ['pointerup', 'pointercancel']) panggung.addEventListener(n, () => { tarik = null; if (diam.matches) laju = 0; catat(); });
panggung.addEventListener('keydown', e => {
  const d = { ArrowLeft: -15, ArrowRight: 15 }[e.key]; if (!d) return;
  e.preventDefault(); disentuh = true; putar += d; tampil(); catat();
});

/* ---------- perjalanan: gulir menggerakkan pemandangan, hari, dan kereta di papan rute */
const lapis = semua('.lapis').map(e => [e, +e.dataset.laju]);
const henti = semua('.rute a').map(a => [a, cari(a.getAttribute('href'))]);
const kereta = cari('#kereta'), kota = cari('.kota'), sore = cari('.sore'), matahari = cari('.matahari');
let petak = 1500, titik = [], jalan = 0, lama = 0, layar = 1, akhir = 1;

function ukur() {
  petak = lapis[0][0].offsetWidth / 2; layar = innerHeight;
  akhir = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  titik = henti.map(([a, s]) => [Math.min(akhir, Math.max(0, s.offsetTop - 62)), a.offsetLeft + a.offsetWidth / 2]);
}
function posisiKereta(y) {
  for (let i = 1; i < titik.length; i++) if (y <= titik[i][0]) {
    const [a, b] = [titik[i - 1], titik[i]];
    return a[1] + (b[1] - a[1]) * jepit((y - a[0]) / Math.max(1, b[0] - a[0]));
  }
  return titik.at(-1)[1];
}
function gambar() {
  const p = jepit(scrollY / akhir), x = scrollY * .45 + jalan;
  for (const [e, l] of lapis) e.style.transform = `translate3d(${-((x * l) % petak + petak) % petak}px,0,0)`;
  kota.style.opacity = jepit((p - .55) / .25); sore.style.opacity = jepit((p - .3) / .5);
  matahari.style.transform = `translateY(${layar * (.45 + .17 * p)}px)`;
  kereta.style.transform = `translateX(${posisiKereta(scrollY)}px)`;
}
function putaran(t) {
  const dt = Math.min(50, t - lama); lama = t;
  jalan += dt * .05; gambar();
  if (scrollY < layar) {
    if (!disentuh) { putar = -34 + 12 * Math.sin(t / 2200); tampil(); }
    else if (tarik === null && Math.abs(laju) > .05) { putar += laju; laju *= .94; tampil(); }
  }
  if (!diam.matches) requestAnimationFrame(putaran);
}
addEventListener('scroll', () => { if (diam.matches) gambar(); }, { passive: true });
const atur = () => { ukur(); gambar(); };
const pengamat = new ResizeObserver(() => { susun(); atur(); }); pengamat.observe(panggung);
const pengamatBadan = new ResizeObserver(atur); pengamatBadan.observe(document.body);
susun(); atur();
diam.addEventListener('change', () => { if (!diam.matches) requestAnimationFrame(putaran); });
if (!diam.matches) requestAnimationFrame(putaran);

/* ---------- cara seduh */
const lihat = cari('.lihat'), air = cari('#air');
const mode = m => {
  lihat.dataset.mode = m;
  for (const n of ['panas', 'dingin']) cari('#' + n).setAttribute('aria-pressed', n === m);
  air.textContent = m === 'panas' ? '150 ml air panas ±80°C' : '150 ml air dingin + es';
};
for (const n of ['panas', 'dingin']) cari('#' + n).addEventListener('click', () => mode(n));
const langkah = semua('.langkah button');
for (const b of langkah) b.addEventListener('click', () => {
  lihat.dataset.langkah = b.dataset.l;
  for (const c of langkah) c.setAttribute('aria-pressed', c === b);
});

/* ---------- tiket: tujuan yang ditulis muncul di papan stasiun terakhir */
const tujuan = cari('#tujuan'), papanKota = cari('#kotaTujuan');
const tulis = () => { papanKota.textContent = tujuan.value.trim() || 'Tujuanmu'; };
try { tujuan.value = localStorage.getItem('tabi-tujuan') || ''; } catch {}
tujuan.addEventListener('input', () => { tulis(); try { localStorage.setItem('tabi-tujuan', tujuan.value); } catch {} });
tujuan.addEventListener('keydown', e => { if (e.key === 'Enter') { tujuan.blur(); cari('#sampai').scrollIntoView(); } });
tulis();
}
