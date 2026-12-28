import { decodeData, LinkError } from './lib/codec.js';
import { normalizeInvitation } from './lib/schema.js';
import {
  SALAM,
  bacaHash,
  eventStartMs,
  formatJam,
  formatTanggal,
  googleCalendarUrl,
  hitungMundur,
  lokasiAcara,
  mapsEmbedUrl,
  mapsLinkUrl,
  namaPasangan,
  namaPendek,
  rsvpWhatsAppUrl,
} from './lib/format.js';
import { el, salinDanBeriTahu, terapkanTemplat } from './lib/dom.js';
import { JEDA_GERBANG_MS, mainkanPembuka, tanpaGerak } from './pembuka.js';
import { kreditLagu, sumberMusik } from './lib/lagu.js';
import { cariTemplat, denganFont, fontTemplat, urlFont } from './lib/templat.js';

/** @typedef {import('./lib/schema.js').Invitation} Invitation */
/** @typedef {import('./lib/schema.js').Acara} Acara */
/** @typedef {import('./lib/schema.js').Mempelai} Mempelai */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

const state = {
  /** @type {Invitation | null} */ inv: null,
  timerHitung: 0,
  renderToken: 0,
};

/**
 * @param {Invitation} inv
 * @returns {Array<{ data: Mempelai, peran: 'pria' | 'wanita' }>}
 */
function urutanMempelai(inv) {
  const pria = { data: inv.pria, peran: /** @type {const} */ ('pria') };
  const wanita = { data: inv.wanita, peran: /** @type {const} */ ('wanita') };
  return inv.urutan === 'wanita-pria' ? [wanita, pria] : [pria, wanita];
}

/**
 * @param {Invitation} inv
 * @returns {Acara[]} events with a date, earliest first
 */
function acaraBertanggal(inv) {
  return inv.acara.filter((a) => a.tanggal).sort((a, b) => eventStartMs(a) - eventStartMs(b));
}

/** @param {string} pesan */
function tampilkanGalat(pesan) {
  $('pesan-galat').textContent = pesan;
  $('galat').hidden = false;
  $('sampul').hidden = true;
  $('isi').hidden = true;
  document.body.classList.remove('terkunci');
}

/**
 * @param {Invitation} inv
 * @param {string} tamu
 */
function renderSampul(inv, tamu) {
  const [a, b] = urutanMempelai(inv);
  $('sampul-nama1').textContent = namaPendek(a.data, a.peran === 'pria' ? 'Mempelai Pria' : 'Mempelai Wanita');
  $('sampul-nama2').textContent = namaPendek(b.data, b.peran === 'pria' ? 'Mempelai Pria' : 'Mempelai Wanita');
  const pertama = acaraBertanggal(inv)[0];
  $('sampul-tanggal').textContent = pertama ? formatTanggal(pertama.tanggal) : '';
  $('kepada').hidden = !tamu;
  $('nama-tamu').textContent = tamu;

  const inisial = (/** @type {Mempelai} */ m) => namaPendek(m, '').charAt(0).toUpperCase();
  /** @type {HTMLElement} */ ($('monogram').firstElementChild).textContent =
    [inisial(a.data), inisial(b.data)].filter(Boolean).join('&');

  const pakaiFoto = document.body.dataset.sampul === 'foto';
  const sampulFoto = /** @type {HTMLImageElement} */ ($('sampul-foto'));
  sampulFoto.hidden = !pakaiFoto;
  $('sampul').classList.toggle('ada-foto', pakaiFoto);
  if (pakaiFoto && sampulFoto.src !== inv.foto) {
    sampulFoto.onerror = () => {
      sampulFoto.hidden = true;
      $('sampul').classList.remove('ada-foto');
    };
    sampulFoto.src = inv.foto;
  }
}

/** @param {Invitation} inv */
function terapkanTampilan(inv) {
  const tp = denganFont(cariTemplat(inv.tema), inv.font);
  terapkanTemplat(document.body, tp, Boolean(inv.foto));
  const link = /** @type {HTMLLinkElement} */ ($('font-templat'));
  const url = urlFont(fontTemplat(tp));
  if (link.href !== url) link.href = url;
}

/** @param {Invitation} inv */
function renderSalam(inv) {
  const salam = SALAM[/** @type {keyof typeof SALAM} */ (inv.agama)];
  $('salam-buka').textContent = salam.buka;
  $('kalimat-pembuka').textContent = salam.pembuka;
  $('kalimat-penutup').textContent = salam.penutup;
  $('salam-tutup').textContent = salam.tutup;
  $('penutup-nama').textContent = namaPasangan(inv);

  const foto = /** @type {HTMLImageElement} */ ($('foto'));
  $('bingkai-foto').hidden = !inv.foto;
  if (inv.foto && foto.src !== inv.foto) {
    foto.onerror = () => { $('bingkai-foto').hidden = true; };
    foto.src = inv.foto;
  }
}

/** @param {Invitation} inv */
function renderMempelai(inv) {
  const kartu = urutanMempelai(inv).map(({ data, peran }) => {
    const label = peran === 'pria' ? 'Putra dari' : 'Putri dari';
    const fallback = peran === 'pria' ? 'Mempelai Pria' : 'Mempelai Wanita';
    return el('article', { className: 'mempelai' }, [
      el('p', { className: 'nama-skrip', text: namaPendek(data, fallback) }),
      el('h3', { className: 'nama-lengkap', text: data.nama || fallback }),
      ...(data.ortu ? [el('p', { className: 'label-kecil', text: label }), el('p', { className: 'ortu', text: data.ortu })] : []),
    ]);
  });
  $('daftar-mempelai').replaceChildren(kartu[0], el('p', { className: 'dan-besar', text: '&', attrs: { 'aria-hidden': 'true' } }), kartu[1]);

  $('bagian-kutipan').hidden = !inv.kutipan;
  $('kutipan').textContent = inv.kutipan;
}

/** @param {Invitation} inv */
function renderHitungMundur(inv) {
  clearInterval(state.timerHitung);
  const daftar = acaraBertanggal(inv);
  $('bagian-hitung').hidden = daftar.length === 0;
  if (daftar.length === 0) return;

  const sekarang = Date.now();
  const berikutnya = daftar.find((a) => eventStartMs(a) > sekarang);
  $('hitung-mundur').hidden = !berikutnya;
  $('sudah-lewat').hidden = Boolean(berikutnya);
  if (!berikutnya) return;

  const target = eventStartMs(berikutnya);
  const perbarui = () => {
    const sisa = hitungMundur(target, Date.now());
    $('hitung-hari').textContent = String(sisa.hari);
    $('hitung-jam').textContent = String(sisa.jam).padStart(2, '0');
    $('hitung-menit').textContent = String(sisa.menit).padStart(2, '0');
    $('hitung-detik').textContent = String(sisa.detik).padStart(2, '0');
    if (sisa.lewat) renderHitungMundur(inv);
  };
  perbarui();
  state.timerHitung = window.setInterval(perbarui, 1000);
}

/**
 * @param {Acara} acara
 * @param {string} pasangan
 * @returns {HTMLElement}
 */
function kartuAcara(acara, pasangan) {
  const judul = acara.judul || 'Acara';
  const lokasi = lokasiAcara(acara);
  const isi = [
    el('h3', { text: judul }),
    el('p', { className: 'tanggal', text: formatTanggal(acara.tanggal) }),
  ];
  const jam = formatJam(acara);
  if (jam) isi.push(el('p', { className: 'jam', text: jam }));
  if (acara.tempat) isi.push(el('p', { className: 'tempat', text: acara.tempat }));
  if (acara.alamat) isi.push(el('p', { className: 'alamat', text: acara.alamat }));
  if (lokasi) {
    isi.push(el('iframe', {
      className: 'peta',
      attrs: {
        src: mapsEmbedUrl(acara),
        title: `Peta lokasi ${judul}`,
        loading: 'lazy',
        referrerpolicy: 'no-referrer-when-downgrade',
      },
    }));
  }
  const tombol = [];
  if (lokasi || acara.peta) {
    tombol.push(el('a', { className: 'tombol tombol-garis', text: 'Buka Peta', attrs: { href: mapsLinkUrl(acara), target: '_blank', rel: 'noopener noreferrer' } }));
  }
  tombol.push(el('a', {
    className: 'tombol tombol-garis',
    text: 'Simpan ke Kalender',
    attrs: { href: googleCalendarUrl(acara, `${judul} ${pasangan}`.trim()), target: '_blank', rel: 'noopener noreferrer' },
  }));
  isi.push(el('div', { className: 'baris-tombol' }, tombol));
  return el('article', { className: 'kartu kartu-acara' }, isi);
}

/** @param {Invitation} inv */
function renderAcara(inv) {
  const daftar = acaraBertanggal(inv);
  $('bagian-acara').hidden = daftar.length === 0;
  const pasangan = namaPasangan(inv);
  $('daftar-acara').replaceChildren(...daftar.map((a) => kartuAcara(a, pasangan)));
}

/** @param {Invitation} inv */
function renderAmplop(inv) {
  const daftar = inv.amplop.filter((a) => a.nomor);
  $('bagian-amplop').hidden = daftar.length === 0;
  $('daftar-amplop').replaceChildren(...daftar.map((a) => {
    const tombol = el('button', { className: 'tombol tombol-garis', text: 'Salin nomor', attrs: { type: 'button' } });
    tombol.addEventListener('click', () => salinDanBeriTahu(a.nomor.replace(/[\s-]/g, ''), 'Nomor tersalin.'));
    return el('article', { className: 'kartu kartu-amplop' }, [
      el('p', { className: 'bank', text: a.bank || 'Rekening' }),
      el('p', { className: 'nomor', text: a.nomor }),
      ...(a.atasNama ? [el('p', { className: 'label-kecil', text: `a.n. ${a.atasNama}` })] : []),
      tombol,
    ]);
  }));
}

/**
 * @param {Invitation} inv
 * @param {string} tamu
 */
function renderRsvp(inv, tamu) {
  $('bagian-rsvp').hidden = !inv.wa;
  const nama = /** @type {HTMLInputElement} */ ($('rsvp-nama'));
  if (tamu && !nama.value) nama.value = tamu;
}

/**
 * @param {Invitation} inv
 * @param {boolean} preview
 */
function renderMusik(inv, preview) {
  const audio = /** @type {HTMLAudioElement} */ ($('musik'));
  const sumber = preview ? '' : sumberMusik(inv);
  const kredit = kreditLagu(inv.lagu);
  $('kredit-lagu').textContent = kredit ? `Musik: ${kredit}` : '';
  $('tombol-musik').hidden = !sumber;
  if (!sumber) {
    audio.pause();
    audio.removeAttribute('src');
    return;
  }
  if (audio.getAttribute('src') !== sumber) audio.src = sumber;
}

/**
 * @param {Invitation} inv
 * @param {string} tamu
 * @param {boolean} preview
 */
function render(inv, tamu, preview) {
  state.inv = inv;
  terapkanTampilan(inv);
  document.body.classList.toggle('pratinjau', preview);
  document.title = `Undangan Pernikahan ${namaPasangan(inv)}`.trim();
  $('galat').hidden = true;
  $('sampul').hidden = false;
  $('isi').hidden = false;
  document.body.classList.toggle('terkunci', !preview && !document.body.classList.contains('terbuka'));

  renderSampul(inv, tamu);
  renderSalam(inv);
  renderMempelai(inv);
  renderHitungMundur(inv);
  renderAcara(inv);
  renderRsvp(inv, tamu);
  renderAmplop(inv);
  renderMusik(inv, preview);
}

async function muat() {
  const token = ++state.renderToken;
  const { data, tamu, preview } = bacaHash(location.hash);
  if (!data) {
    if (preview) {
      render(normalizeInvitation({}), 'Nama Tamu', true);
      return;
    }
    tampilkanGalat('Tautan undangan tidak lengkap. Pastikan Anda membuka tautan utuh yang dikirim pengundang.');
    return;
  }
  try {
    const inv = normalizeInvitation(await decodeData(data));
    if (token === state.renderToken) render(inv, tamu, preview);
  } catch (error) {
    if (token !== state.renderToken) return;
    tampilkanGalat(error instanceof LinkError ? error.message : 'Terjadi kesalahan saat membuka undangan.');
  }
}

/** @param {boolean} berputar */
function setStatusMusik(berputar) {
  const tombol = $('tombol-musik');
  tombol.setAttribute('aria-pressed', String(berputar));
  tombol.classList.toggle('berputar', berputar);
}

function pasangStatusMusik() {
  const audio = /** @type {HTMLAudioElement} */ ($('musik'));
  audio.addEventListener('play', () => setStatusMusik(true));
  audio.addEventListener('pause', () => setStatusMusik(false));
  let lanjutkan = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      lanjutkan = !audio.paused;
      audio.pause();
    } else if (lanjutkan) {
      putarMusik();
    }
  });
}

async function putarMusik() {
  const audio = /** @type {HTMLAudioElement} */ ($('musik'));
  if (!audio.getAttribute('src')) return;
  try {
    await audio.play();
  } catch {
    // Autoplay rules or a broken link can stop playback; the button stays available to retry.
  }
}

function bukaUndangan() {
  putarMusik();
  const pertamaKali = !document.body.classList.contains('terbuka');
  if (pertamaKali && state.inv) mainkanPembuka($('sampul'), cariTemplat(state.inv.tema).kategori);
  document.body.classList.remove('terkunci');
  document.body.classList.add('terbuka');
  $('isi').scrollIntoView({ behavior: 'instant' });
  $('salam-buka').focus({ preventScroll: true });
}

function pasangAnimasiMuncul() {
  const bagian = document.querySelectorAll('.bagian');
  if (!('IntersectionObserver' in window) || tanpaGerak()) {
    bagian.forEach((b) => b.classList.add('muncul'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const tunda = document.body.classList.contains('membuka') ? JEDA_GERBANG_MS : 0;
      window.setTimeout(() => entry.target.classList.add('muncul'), tunda);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  bagian.forEach((b) => observer.observe(b));
}

function pasangPeristiwa() {
  $('tombol-buka').addEventListener('click', bukaUndangan);

  $('tombol-musik').addEventListener('click', () => {
    const audio = /** @type {HTMLAudioElement} */ ($('musik'));
    if (audio.paused) putarMusik();
    else audio.pause();
  });
  pasangStatusMusik();

  $('form-rsvp').addEventListener('submit', (event) => {
    event.preventDefault();
    const inv = state.inv;
    if (!inv?.wa) return;
    const form = new FormData(/** @type {HTMLFormElement} */ (event.currentTarget));
    const url = rsvpWhatsAppUrl(inv.wa, {
      tamu: String(form.get('nama') ?? '').trim().slice(0, 80),
      kehadiran: String(form.get('kehadiran') ?? 'ragu'),
      jumlah: Number(form.get('jumlah') ?? 1),
      ucapan: String(form.get('ucapan') ?? '').trim().slice(0, 500),
      pasangan: namaPasangan(inv),
    });
    window.open(url, '_blank', 'noopener');
  });

  window.addEventListener('hashchange', muat);
}

pasangPeristiwa();
pasangAnimasiMuncul();
muat();
