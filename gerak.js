{
const cari = s => document.querySelector(s), semua = s => [...document.querySelectorAll(s)];
const diam = matchMedia('(prefers-reduced-motion:reduce)');
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const antara = (a, b, k) => a + (b - a) * k;
const halus = (x, a, b) => { const k = jepit((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* ======================================================================
   KOTAK 3D, ukuran asli dalam mm: badan 90 x 90 x 165, atap 52, pegangan 36
   ====================================================================== */
const panggung = cari('#panggung'), kotak = cari('#kotak');
const lereng = Math.asin(45 / 52) * 180 / Math.PI;
const bayangan = [], engsel = {}, barang = [];
let u = 1, W = innerWidth, H = innerHeight, lebar = false;
let geser = 0, laju = 0, tarik = null;

const T = (x, y, z) => `translate3d(${x * u}px,${y * u}px,${z * u}px)`;
function muka(induk, gambar, w, h, tr, pilihan = {}) {
  const e = document.createElement('div'); e.className = 'sisi' + (pilihan.tembus ? ' tembus' : '');
  e.style.cssText = `width:${w * u}px;height:${h * u}px;transform:${tr};${pilihan.gaya || ''}`;
  if (gambar) e.style.backgroundImage = `url(aset/${gambar}.webp)`;
  if (pilihan.arah !== undefined) { const i = document.createElement('i'); e.append(i); bayangan.push([i, pilihan.arah, pilihan.gelap || 0]); }
  induk.append(e); return e;
}
const DATA = [
  { nama: 'Cup 8 oz', cerita: 'Cup 8 oz lengkap dengan sleeve, jadi nyaman dipegang saat panas.', w: 84, x: -82, mulai: 1.75, gambar: '<img src="aset/cup.webp" alt="">' },
  { nama: 'Jar 60 g', cerita: 'Isi 60 g, cukup untuk 4 sajian. Jarnya bisa dipakai lagi.', w: 60, x: -5, mulai: 2.05, gambar: '<img src="aset/jar.webp" alt="">' },
  { nama: 'Sendok kayu', cerita: 'Sendok kayu untuk mengaduk sampai berbuih halus.', w: 28, x: 80, mulai: 2.3, gambar: '<svg viewBox="0 0 28 140"><path d="M14 0c8 0 12 8 12 17 0 10-5 16-8.500 20-1 2-1 5-.8 9l2 88q0 6-4.700 6t-4.700-6l2-88c.2-4 .2-7-.8-9C7 33 2 27 2 17 2 8 6 0 14 0z" fill="#D9A766"/><path d="M14 0c8 0 12 8 12 17 0 10-5 16-8.500 20-1 2-1 5-.8 9l2 88q0 6-4.700 6z" fill="#B9803F" opacity=".45"/><ellipse cx="14" cy="18" rx="8" ry="13" fill="#B9803F" opacity=".55"/></svg>' },
];
function susun() {
  W = innerWidth; H = panggung.clientHeight; lebar = W >= 800;
  u = Math.min(H * (lebar ? .6 : H < 700 ? .44 : .5) / 232, W / 150, 2.6);
  kotak.replaceChildren(); bayangan.length = barang.length = 0;
  const garis = 'background:repeating-linear-gradient(90deg,#EFE6D0 0 12%,#DDD2B4 12% 24%)';
  ['depan', 'kanan', 'belakang', 'kiri'].forEach((n, k) => {
    muka(kotak, n, 90, 165, `rotateY(${k * 90}deg) ${T(-45, 62, 45)}`, { arah: k });
    muka(kotak, '', 90, 165, `rotateY(${k * 90}deg) ${T(45, 62, 44.4)} rotateY(180deg)`, { gaya: garis });
  });
  muka(kotak, '', 90, 90, `${T(-45, 226, 45)} rotateX(90deg) translateY(${-90 * u}px)`, { tembus: 1, gaya: 'background:#B9803F' });
  // empat sisi atap memakai engsel di tepi atas badan supaya bisa dibuka
  [['atap-depan', 0], ['atap-kanan', 1], ['atap-belakang', 2], ['atap-kiri', 3]].forEach(([n, k]) => {
    const g = document.createElement('div'); g.className = 'engsel'; kotak.append(g); engsel[k] = g;
    const samping = k % 2, potong = samping ? 'clip-path:polygon(50% 0,100% 100%,0 100%);' : '';
    muka(g, n, 90, 52, `translate3d(${-45 * u}px,${-52 * u}px,0)`, { arah: k, gelap: samping ? .14 : 0, gaya: potong });
    muka(g, '', 90, 52, `translate3d(${45 * u}px,${-52 * u}px,-.6px) rotateY(180deg)`, { gaya: potong + 'background:#27553A' });
    if (!samping) {
      const p = document.createElement('div'); p.className = 'engsel'; g.append(p); g.pegangan = p;
      muka(p, k ? 'pegangan-belakang' : 'pegangan-depan', 90, 36.5, `translate3d(${-45 * u}px,${-36 * u}px,${.6 * u}px)`, { tembus: 1 });
    }
  });
  DATA.forEach(d => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'barang';
    b.style.width = d.w * u + 'px'; b.innerHTML = `<div class="gambar">${d.gambar}</div><span>${d.nama}</span>`;
    b.addEventListener('click', () => {
      for (const c of barang) c.el.classList.remove('pilih');
      void b.offsetWidth; b.classList.add('pilih'); cari('#cerita').textContent = d.cerita;
    });
    kotak.append(b);
    barang.push({ el: b, label: b.querySelector('span'), d });
  });
}
const dinding = cari('.dinding'), judul = cari('.judul'), isi = cari('.isi'), gulir = cari('.gulir');
let yaw = -34;
function babakKotak(t, waktu) { // t = jumlah layar yang sudah digulir
  const tembus = halus(t, .25, 1.15), buka = halus(t, 1.25, 1.85), naik = halus(t, 1.7, 2.7);
  const goyang = diam.matches ? 0 : 10 * Math.sin(waktu / 2200) * (1 - halus(t, .1, .5));
  yaw = antara(-34, -376, halus(t, 0, 1.35)) + goyang + geser * (1 - halus(t, .8, 1.25));
  const tilt = antara(-7, -20, buka), skala = antara(1, lebar ? .8 : .76, buka);
  const x = W * (lebar ? antara(.72, .5, tembus) : .5), y = antara(H - 154, H * .95, tembus);
  kotak.style.transform = `translate3d(${x}px,${y}px,0) scale3d(${skala},${skala},${skala}) rotateX(${tilt}deg) rotateY(${yaw}deg) translateY(${-227 * u}px)`;
  for (const [i, k, g] of bayangan) i.style.opacity = jepit(.2 - .2 * Math.cos((yaw + k * 90) * Math.PI / 180 + .45) + g * (1 - buka), 0, .5).toFixed(3);
  for (const k of [0, 1, 2, 3]) {
    const e = engsel[k], sudut = antara(lereng + (k % 2 ? 2 : 0), k % 2 ? -100 : -125, buka); // positif: rebah ke tengah, negatif: terbuka ke luar
    e.style.transform = `rotateY(${k * 90}deg) translate3d(0,${62 * u}px,${45 * u}px) rotateX(${sudut}deg)`;
    if (e.pegangan) e.pegangan.style.transform = `translate3d(0,${-52 * u}px,0) rotateX(${antara(-lereng, 0, buka)}deg)`;
  }
  // jendela kereta membesar lalu lewat, seolah kamera terbang keluar
  dinding.style.transformOrigin = `50% ${H * .6}px`;
  dinding.style.transform = diam.matches ? 'none' : `scale(${1 + tembus * tembus * 3.4})`;
  dinding.style.opacity = diam.matches ? 1 - tembus : 1 - halus(t, .95, 1.15);
  dinding.style.visibility = t > 1.16 ? 'hidden' : 'visible';
  judul.style.opacity = 1 - halus(t, .2, .6); judul.style.transform = `translateY(${-90 * halus(t, .1, .7)}px)`;
  gulir.style.opacity = 1 - halus(t, .03, .2);
  isi.style.opacity = halus(t, 1.7, 2.1); isi.style.transform = `translateY(${30 * (1 - halus(t, 1.7, 2.1))}px)`;
  // barang naik satu per satu lewat bukaan kotak, lalu berjajar
  for (const { el, label, d } of barang) {
    const atas = halus(t, d.mulai, d.mulai + .4), samping = halus(t, d.mulai + .25, d.mulai + .65);
    const apung = diam.matches ? 0 : 2.4 * Math.sin(waktu / 700 + d.x) * samping;
    const lengkung = Math.sin(samping * Math.PI) * -16, sayap = lebar && Math.abs(d.x) > 20; // di layar lebar cup dan sendok berdiri di kiri-kanan kotak
    el.style.transform = `translateY(${(antara(222, -6, atas) + (sayap ? 120 * samping : 0) + apung + lengkung) * u}px) rotateY(${-yaw}deg) rotateX(${-tilt}deg) translate(${d.x * (sayap ? 2.3 : 1) * samping * u}px,0) translate(-50%,-100%)`;
    el.style.visibility = t > d.mulai - .05 ? 'visible' : 'hidden';
    el.tabIndex = samping > .9 ? 0 : -1;
    label.style.opacity = halus(samping, .7, 1);
  }
}
panggung.addEventListener('pointerdown', e => { if (e.target.closest('.barang')) return; tarik = e.clientX; laju = 0; panggung.setPointerCapture(e.pointerId); });
panggung.addEventListener('pointermove', e => { if (tarik === null) return; laju = (e.clientX - tarik) * .55; tarik = e.clientX; geser += laju; });
const catat = () => panggung.setAttribute('aria-valuenow', Math.round(((-yaw % 360) + 360) % 360));
for (const n of ['pointerup', 'pointercancel']) panggung.addEventListener(n, () => { tarik = null; if (diam.matches) laju = 0; catat(); });
panggung.addEventListener('keydown', e => { const d = { ArrowLeft: -15, ArrowRight: 15 }[e.key]; if (d && e.target === panggung) { e.preventDefault(); geser += d; catat(); } });

/* ======================================================================
   SEDUH: tahan untuk menuang, putar untuk mengaduk
   ====================================================================== */
const dapur = cari('.dapur'), cangkir = cari('#cangkir'), tahan = cari('#tahan'), arahan = cari('#arahan');
const takar = semua('.takaran i'), gunungan = cari('#gunungan'), permukaan = cari('#permukaan'), cairan = cari('#cairan');
const pusar = cari('#pusar'), buih = cari('#buih'), sendok = cari('#sendok'), serbuk = cari('#serbuk');
let nilai = [0, 0, 0], langkah = 1, menahan = false, sudutAduk = 0, putarAduk = 0, jari = null;
for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 14 + 74 * Math.sqrt(i / 26); buih.innerHTML += `<circle cx="${(170 + r * Math.cos(a)).toFixed(1)}" cy="${(r * .33 * Math.sin(a)).toFixed(1)}" r="${3 + (i * 7 % 5)}"/>`; }
for (let i = 0; i < 12; i++) serbuk.innerHTML += `<circle r="${2.5 + i % 3}"/>`;
const butir = [...serbuk.children];
const campur = (a, b, k) => `rgb(${a.map((v, i) => Math.round(antara(v, b[i], k)))})`;

function teksLangkah() {
  const dingin = dapur.dataset.mode === 'dingin';
  dapur.dataset.langkah = langkah;
  cari('#air').textContent = dingin ? '150 ml dingin + es' : '150 ml, ±80°C';
  arahan.textContent = ['', 'Tahan tombolnya, tuang 15 g matcha.', dingin ? 'Sekarang 150 ml air dingin, lalu es.' : 'Sekarang 150 ml air panas, ±80°C.', 'Putar sendoknya di dalam cup.', dingin ? 'Segar! Matcha dinginmu siap.' : 'Hangat! Matcha panasmu siap.'][langkah];
  tahan.textContent = ['', 'Tahan untuk menuang matcha', dingin ? 'Tahan untuk menuang air' : 'Tahan untuk menuang air panas', 'Tahan untuk mengaduk', 'Seduh lagi'][langkah];
}
function tambah(n) {
  if (langkah > 3) return;
  const i = langkah - 1; nilai[i] = jepit(nilai[i] + n);
  if (nilai[i] >= 1) { langkah++; lepas(); teksLangkah(); if (langkah === 4) sebarDaun(); }
  gambarCup();
}
function gambarCup() {
  const [m, a, f] = nilai;
  takar.forEach((e, i) => e.style.setProperty('--isi-takar', nilai[i]));
  gunungan.setAttribute('transform', `translate(${170 * (1 - m)} ${200 * (1 - m)}) scale(${m || .001})`);
  gunungan.style.opacity = 1 - jepit(a * 1.6);
  permukaan.setAttribute('transform', `translate(0 ${antara(236, 170, a)})`); permukaan.style.opacity = a ? 1 : 0;
  cairan.setAttribute('fill', campur([176, 203, 150], [121, 172, 72], f));
  pusar.setAttribute('transform', `translate(170 0) scale(1.4 .48) rotate(${putarAduk})`); pusar.style.opacity = jepit(a * .4 + f * .6) * .8;
  [...buih.children].forEach((c, i) => c.style.opacity = f * 26 > i ? .85 : 0);
  sendok.setAttribute('transform', `translate(${170 + 58 * Math.cos(sudutAduk)} ${172 + 17 * Math.sin(sudutAduk)})`);
}
function tekan() { if (langkah > 3) { nilai = [0, 0, 0]; langkah = 1; teksLangkah(); gambarCup(); return; } menahan = true; dapur.classList.add('tuang'); tahan.classList.add('ditekan'); }
function lepas() { menahan = false; dapur.classList.remove('tuang'); tahan.classList.remove('ditekan'); }
tahan.addEventListener('pointerdown', e => { e.preventDefault(); tahan.setPointerCapture(e.pointerId); tekan(); });
tahan.addEventListener('contextmenu', e => e.preventDefault());
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) tahan.addEventListener(n, lepas);
tahan.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) tekan(); } });
tahan.addEventListener('keyup', lepas);
for (const a of semua('.alat')) { a.style.cursor = 'pointer'; a.style.touchAction = 'none'; a.addEventListener('pointerdown', e => { e.preventDefault(); a.setPointerCapture(e.pointerId); tekan(); }); for (const n of ['pointerup', 'pointercancel']) a.addEventListener(n, lepas); }
const keCup = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(cangkir.getScreenCTM().inverse()); return Math.atan2((p.y - 168) * 2.9, p.x - 170); };
cangkir.addEventListener('pointerdown', e => { if (langkah !== 3) return; jari = keCup(e); cangkir.setPointerCapture(e.pointerId); });
cangkir.addEventListener('pointermove', e => {
  if (jari === null || langkah !== 3) return;
  const b = keCup(e); let d = b - jari; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  jari = b; sudutAduk = b; putarAduk += d * 57; tambah(Math.abs(d) / 26);
});
for (const n of ['pointerup', 'pointercancel']) cangkir.addEventListener(n, () => { jari = null; });
const mode = m => { dapur.dataset.mode = m; for (const n of ['panas', 'dingin']) cari('#' + n).setAttribute('aria-pressed', n === m); teksLangkah(); };
for (const n of ['panas', 'dingin']) cari('#' + n).addEventListener('click', () => mode(n));
function babakSeduh(dt, waktu) {
  if (menahan) {
    if (langkah === 3) { sudutAduk += dt * .009; putarAduk += dt * .5; }
    tambah(dt / (langkah === 3 ? 2600 : 1900));
  }
  const jatuh = menahan && langkah === 1;
  butir.forEach((b, i) => { const k = (waktu / 520 + i / butir.length) % 1; b.style.opacity = jatuh ? 1 : 0; if (jatuh) b.setAttribute('transform', `translate(${198 - 26 * k + 7 * Math.sin(i * 5)} ${82 + 104 * k * k})`); });
}

/* ======================================================================
   KERETA
   ====================================================================== */
function gerbong(i, lokomotif) {
  const L = 560, id = `k${i}`;
  let s = `<path d="M8 48Q10 10 60 10H${L - 60}Q${L - 10} 10 ${L - 8} 48z" fill="#D9D2BC"/><rect x="120" width="80" height="14" rx="6" fill="#B9B199"/><rect x="350" width="80" height="14" rx="6" fill="#B9B199"/>`;
  s += lokomotif ? `<path d="M8 42H${L - 60}Q${L + 34} 58 ${L + 44} 206V228H8z" fill="#1C402B"/>` : `<rect x="8" y="42" width="${L - 16}" height="186" rx="12" fill="#1C402B"/>`;
  s += `<path d="M8 57h${L - (lokomotif ? 50 : 16)}M8 212h${lokomotif ? L + 34 : L - 16}" stroke="#C2873E" stroke-width="6"/>`;
  (lokomotif ? [0, 1, 2] : [0, 1, 2, 3]).forEach(n => {
    const x = 34 + n * 128, isi = (n * 2 + i) % 3; // 0 penumpang, 1 cup, 2 tirai
    s += `<rect x="${x - 7}" y="70" width="114" height="130" rx="22" fill="#C2873E"/><clipPath id="${id}${n}"><rect x="${x}" y="77" width="100" height="116" rx="16"/></clipPath><rect class="kaca-kereta" x="${x}" y="77" width="100" height="116" rx="16"/>`;
    s += isi === 2 ? `<path d="M${x} 77h100v24q-12 16-25 0-12 16-25 0-12 16-25 0-12 16-25 0z" fill="#C2873E" clip-path="url(#${id}${n})"/>` : `<image href="aset/jendela-${isi + 1}.webp" x="${x}" y="70" width="100" height="142" clip-path="url(#${id}${n})" preserveAspectRatio="xMidYMid slice"/>`;
  });
  if (lokomotif) s += `<path d="M${L - 136} 78h70q54 14 68 76h-138z" fill="#CFE3DC" stroke="#C2873E" stroke-width="6"/><circle cx="${L + 22}" cy="192" r="11" fill="#FFE9B0"/>`;
  s += `<rect x="40" y="228" width="${L - 80}" height="14" rx="4" fill="#14301F"/><rect x="-16" y="206" width="26" height="10" fill="#3A332D"/>`;
  for (const x of [92, 164, 396, 468]) s += `<g transform="translate(${x} 242)"><g class="roda"><circle r="25" fill="#3A332D"/><circle r="13" fill="#A79D8B"/><path d="M-23 0H23M0-23V23" stroke="#5B4430" stroke-width="4"/><circle r="6" fill="#3A332D"/></g></g>`;
  return s;
}
const gerbongan = n => `<svg viewBox="0 0 ${n * 566 + 50} 268" aria-hidden="true">${[...Array(n)].map((_, i) => `<g transform="translate(${i * 566 + 10} 0)">${gerbong(i, i === n - 1)}</g>`).join('')}</svg>`;
const kereta1 = cari('#rangkaian'), kereta2 = cari('#datang');
kereta1.innerHTML = gerbongan(4); kereta2.innerHTML = gerbongan(3).replaceAll('id="k', 'id="d').replaceAll('url(#k', 'url(#d');
const roda1 = [...kereta1.querySelectorAll('.roda')], roda2 = [...kereta2.querySelectorAll('.roda')];
const rel = semua('.rel i'), halte = semua('.halte').map(e => [e, +e.dataset.di]);
let lebarKereta = 1, lebarDatang = 1, lonjak = 0;
function babakKereta(p, waktu) {
  const x = antara(-lebarKereta + W * .62, W * .1, p);
  const getar = diam.matches ? 0 : Math.sin(waktu / 90) * .8;
  kereta1.style.transform = `translate3d(${x}px,${getar - lonjak}px,0)`;
  for (const r of roda1) r.style.transform = `rotate(${p * 5200}deg)`;
  for (const [e, di] of halte) { const d = (di - p) * 5.2; e.style.transform = `translate3d(${(Math.abs(d) < .28 ? d * .3 : d - Math.sign(d) * .196) * W}px,0,0)`; }
  rel[0].style.transform = `translateX(${-(p * W * 9) % 52}px)`;
}
function babakTiba(k) { // k: 0 mulai terlihat, 1 penuh di layar
  const s = 1 - Math.pow(1 - k, 3), x = antara(-lebarDatang - 40, W * .86 - lebarDatang, s);
  kereta2.style.transform = `translate3d(${x}px,0,0)`;
  for (const r of roda2) r.style.transform = `rotate(${s * 1500}deg)`;
}
let suara;
kereta1.addEventListener('click', () => {
  lonjak = 16;
  cari('.tut').animate([{ opacity: 0, transform: 'translate(-50%,20px) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1.1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-6px)', offset: .75 }, { opacity: 0, transform: 'translate(-50%,-26px)' }], 1100);
  try {
    suara ||= new (window.AudioContext || window.webkitAudioContext)(); suara.resume();
    const t0 = suara.currentTime, keras = suara.createGain(); keras.connect(suara.destination);
    keras.gain.setValueAtTime(0, t0); keras.gain.linearRampToValueAtTime(.09, t0 + .06); keras.gain.setValueAtTime(.09, t0 + .5); keras.gain.exponentialRampToValueAtTime(.001, t0 + .95);
    for (const f of [311, 370, 466]) { const o = suara.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(keras); o.start(t0); o.stop(t0 + 1); }
  } catch {}
});

/* ======================================================================
   TIKET DAN PAPAN STASIUN
   ====================================================================== */
const karcis = cari('.karcis'), sobekan = cari('#sobekan'), tujuan = cari('#tujuan'), pesan = cari('#pesan'), papanKota = cari('#papanKota');
let mulaiSobek = null, bergeser = 0;
function sobek() {
  if (karcis.classList.contains('sudah')) return;
  karcis.classList.add('sudah');
  const awal = sobekan.style.transform || 'none';
  sobekan.animate([{ transform: awal, opacity: 1 }, { transform: 'translate(70px,40px) rotate(28deg)', opacity: 1, offset: .35 }, { transform: 'translate(110px,75vh) rotate(130deg)', opacity: 0 }], { duration: diam.matches ? 1 : 1100, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' });
  sobekan.disabled = true; sebarDaun();
  pesan.textContent = `Tiket ke ${tujuan.value.trim() || 'tujuanmu'} sah. Gulir, keretanya sudah menunggu.`;
}
sobekan.addEventListener('pointerdown', e => { mulaiSobek = e.clientX; bergeser = 0; sobekan.setPointerCapture(e.pointerId); });
sobekan.addEventListener('pointermove', e => {
  if (mulaiSobek === null) return; bergeser = Math.max(0, e.clientX - mulaiSobek);
  sobekan.style.transform = `translateX(${bergeser * .5}px) rotate(${jepit(bergeser / 3, 0, 24)}deg)`;
  if (bergeser > 60) { mulaiSobek = null; sobek(); }
});
for (const n of ['pointerup', 'pointercancel']) sobekan.addEventListener(n, () => { if (mulaiSobek !== null) sobekan.style.transform = ''; mulaiSobek = null; });
sobekan.addEventListener('click', sobek);

const HURUF = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
papanKota.innerHTML = '<span></span>'.repeat(12);
const sel = [...papanKota.children];
let jadwal = 0;
function tampilkanKota() {
  const nama = (tujuan.value.trim() || 'Tujuanmu').toUpperCase().slice(0, 12), kiri = Math.floor((12 - nama.length) / 2);
  const akhir = nama.padStart(nama.length + kiri).padEnd(12); papanKota.setAttribute('aria-label', nama);
  clearInterval(jadwal);
  if (diam.matches) { sel.forEach((c, i) => { c.textContent = akhir[i]; }); return; }
  let n = 0;
  jadwal = setInterval(() => {
    sel.forEach((c, i) => {
      const selesai = n >= 7 + i * 2; if (selesai && c.textContent === akhir[i]) return;
      c.textContent = selesai ? akhir[i] : HURUF[(n * 5 + i * 7) % 27];
      c.animate([{ transform: 'rotateX(-85deg)' }, { transform: 'none' }], 70);
    });
    if (++n > 33) clearInterval(jadwal);
  }, 60);
}
const pengamatPapan = new IntersectionObserver(l => { if (l[0].isIntersecting) tampilkanKota(); }, { threshold: .6 }); pengamatPapan.observe(papanKota);
papanKota.addEventListener('click', tampilkanKota);
try { tujuan.value = localStorage.getItem('tabi-tujuan') || ''; } catch {}
tujuan.addEventListener('input', () => { try { localStorage.setItem('tabi-tujuan', tujuan.value); } catch {} });
tujuan.addEventListener('keydown', e => { if (e.key === 'Enter') tujuan.blur(); });
for (const l of semua('.lentera')) l.addEventListener('click', () => l.setAttribute('aria-pressed', l.getAttribute('aria-pressed') !== 'true'));

/* ======================================================================
   DAUN: melayang pelan, terhempas saat halaman digulir cepat
   ====================================================================== */
const wadahDaun = cari('#daun'), DAUN = '<svg viewBox="0 0 24 24"><path d="M2 22C0 8 10 2 23 1 23 14 16 23 4 20z" fill="#649B37"/><path d="M3 21L17 7" stroke="#1C402B" stroke-width="1.500"/></svg>';
wadahDaun.innerHTML = DAUN.repeat(5);
const daun = [...wadahDaun.children].map((e, i) => ({ e, x: (i * .37 % 1), y: (i * .61 % 1), v: .5 + i % 3 * .3, r: i * 50 }));
function gerakDaun(dt, dorong, waktu) {
  for (const d of daun) {
    d.x -= dt * .00003 * d.v + dorong * .0009 * d.v; d.y += dt * .00002 * d.v - dorong * .0004; d.r += dt * .02 + dorong * .5;
    d.x = (d.x % 1.1 + 1.1) % 1.1; d.y = (d.y % 1.1 + 1.1) % 1.1;
    d.e.style.transform = `translate3d(${d.x * W - 22}px,${d.y * H + 12 * Math.sin(waktu / 900 + d.r / 90) - 22}px,0) rotate(${d.r}deg) scale(${.6 + d.v * .5})`;
  }
}
function sebarDaun() {
  if (diam.matches) return;
  for (let i = 0; i < 18; i++) {
    const e = document.createElement('div'); e.innerHTML = DAUN; const s = e.firstChild; document.body.append(e);
    e.style.cssText = 'position:fixed;left:50%;top:55%;width:24px;z-index:8;pointer-events:none';
    const a = i / 18 * 2 * Math.PI, r = 110 + i * 37 % 120; s.style.width = '24px';
    e.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 80}px) rotate(${i * 60}deg) scale(1.1)`, opacity: 1, offset: .5 }, { transform: `translate(${Math.cos(a) * r * 1.3}px,${Math.sin(a) * r + 200}px) rotate(${i * 120}deg)`, opacity: 0 }], { duration: 1700, easing: 'cubic-bezier(.15,.7,.5,1)' }).onfinish = () => e.remove();
  }
}

/* ======================================================================
   PERJALANAN: satu putaran yang membaca posisi gulir
   ====================================================================== */
const lapis = semua('.lapis').map(e => [e, +e.dataset.laju]);
const rute = semua('.rute a').map(a => [a, cari(a.getAttribute('href'))]);
const S = Object.fromEntries(['rumah', 'seduh', 'jalan', 'tiket', 'sampai'].map(n => [n, { e: cari('#' + n) }]));
const kereta = cari('#kereta'), kota = cari('.kota'), lampu = cari('.lampu'), sore = cari('.sore'), malam = cari('.malam'), matahari = cari('.matahari'), bulan = cari('.bulan');
let petak = 1500, titik = [], hanyut = 0, lama = 0, y = scrollY, akhir = 1;

function ukur() {
  petak = lapis[0][0].offsetWidth / 2; akhir = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const atas = e => e.getBoundingClientRect().top + scrollY;
  for (const s of Object.values(S)) { s.y = atas(s.e); s.h = s.e.offsetHeight; }
  titik = rute.map(([a, s]) => [Math.min(akhir, atas(s)), a.offsetLeft + a.offsetWidth / 2]);
  lebarKereta = kereta1.offsetWidth; lebarDatang = kereta2.offsetWidth;
}
function posisiKereta() {
  for (let i = 1; i < titik.length; i++) if (y <= titik[i][0]) {
    const [a, b] = [titik[i - 1], titik[i]];
    return a[1] + (b[1] - a[1]) * jepit((y - a[0]) / Math.max(1, b[0] - a[0]));
  }
  return titik.at(-1)[1];
}
const maju = s => jepit((y - s.y) / Math.max(1, s.h - H));
const terlihat = s => y + H > s.y && y < s.y + s.h;
function gambar(dt, waktu, dorong) {
  const p = maju(S.jalan), gelap = halus(p, .67, .9);
  const x = y * .3 + p * W * 4.5 + hanyut;
  for (const [e, l] of lapis) e.style.transform = `translate3d(${-((x * l) % petak + petak) % petak}px,0,0)`;
  sore.style.opacity = halus(p, .1, .5); malam.style.opacity = gelap;
  kota.style.opacity = halus(p, .5, .85); lampu.style.opacity = halus(p, .7, 1);
  matahari.style.transform = `translateY(${H * antara(.44, .95, halus(p, .05, .85))}px)`;
  bulan.style.transform = `translateY(${H * antara(antara(1, .42, halus(p, .7, .95)), .12, halus(y, S.tiket.y - H, S.tiket.y - H * .4))}px)`; bulan.style.opacity = gelap;
  kereta.style.transform = `translateX(${posisiKereta()}px)`;
  if (terlihat(S.rumah)) babakKotak((y - S.rumah.y) / H, waktu);
  if (terlihat(S.seduh)) babakSeduh(dt, waktu);
  if (terlihat(S.jalan)) babakKereta(p, waktu);
  if (terlihat(S.tiket)) {
    const k = halus(y, S.tiket.y - H * .75, S.tiket.y);
    karcis.style.transform = diam.matches ? 'none' : `rotateX(${55 * (1 - k)}deg) rotateZ(${-9 * (1 - k)}deg) translateY(${120 * (1 - k)}px)`;
  }
  if (terlihat(S.sampai)) babakTiba(jepit((y - S.sampai.y + H) / Math.min(H, akhir - S.sampai.y + H)));
  if (!diam.matches) gerakDaun(dt, dorong, waktu);
}
function putaran(t) {
  const dt = Math.min(250, t - lama); lama = t;
  const dulu = y; y = diam.matches ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt / 70)); if (Math.abs(scrollY - y) < .3) y = scrollY;
  if (!diam.matches) hanyut += dt * .045;
  if (tarik === null && Math.abs(laju) > .05) { geser += laju; laju *= .94; }
  lonjak *= .86;
  gambar(dt, t, jepit(y - dulu, -60, 60));
  requestAnimationFrame(putaran);
}
const pengamat = new ResizeObserver(() => { if (panggung.clientHeight !== H || innerWidth !== W || !barang.length) susun(); ukur(); });
pengamat.observe(panggung); pengamat.observe(document.body);
susun(); ukur(); teksLangkah(); gambarCup(); requestAnimationFrame(putaran);
}
