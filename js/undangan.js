import { decodeData, LinkError } from './lib/codec.js';
import { normalizeInvitation } from './lib/schema.js';
import {
  bacaHash,
  eventStartMs,
  formatJam,
  formatTanggal,
  googleCalendarUrl,
  hitungMundur,
  keadaanAcara,
  lokasiAcara,
  mapsEmbedUrl,
  mapsLinkUrl,
  namaPasangan,
  namaPendek,
  rsvpWhatsAppUrl,
} from './lib/format.js';
import { kamus, salam } from './lib/bahasa.js';
import { el, terapkanTemplat, unduh } from './lib/dom.js';
import { buatIcs } from './lib/kalender.js';
import { pasangGulir } from './gulir.js';
import { JEDA_GERBANG_MS, mainkanPembuka } from './pembuka.js';
import { kreditLagu, sumberMusik } from './lib/lagu.js';
import { cariTemplat, denganFont, fontTemplat, urlFont } from './lib/templat.js';
import { pasangGaleri, renderGaleri } from './undangan-galeri.js';
import { renderAmplop, renderBusana, renderKisah, renderSiaran, renderTiket, renderTurut } from './undangan-isi.js';
import { pasangNavigasi, perbaruiNavigasi } from './undangan-navigasi.js';

/** @typedef {import('./lib/schema.js').Invitation} Invitation */
/** @typedef {import('./lib/schema.js').Acara} Acara */
/** @typedef {import('./lib/schema.js').Mempelai} Mempelai */
/** @typedef {import('./lib/bahasa.js').Kamus} Kamus */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** Lists animate item by item, so their containers are left out. @type {Parameters<typeof pasangGulir>[1]} */
const GERAK_GULIR = [
  ['lebar', '.bagian > .ornamen'],
  ['kiri', '.mempelai:first-child, .daftar-kisah > li'],
  ['kanan', '.mempelai:last-child'],
  ['besar', '.bingkai-foto, .dan-besar, .hitung-mundur > div, .warna-busana > li, .foto-galeri, .kartu-tiket'],
  ['naik', '.daftar-kartu > *, .bagian > :not(.daftar-mempelai, .daftar-kisah, .hitung-mundur, .daftar-kartu, .warna-busana, .galeri)'],
];

const state = {
  /** @type {Invitation | null} */ inv: null,
  timerHitung: 0,
  renderToken: 0,
};

/** Photo URLs that failed, so the live preview does not flash them on every keystroke. @type {Set<string>} */
const fotoGagal = new Set();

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
 * @param {Kamus} t
 */
function renderSampul(inv, tamu, t) {
  const [a, b] = urutanMempelai(inv);
  $('sampul-nama1').textContent = namaPendek(a.data, t[a.peran]);
  $('sampul-nama2').textContent = namaPendek(b.data, t[b.peran]);
  const pertama = acaraBertanggal(inv)[0];
  $('sampul-tanggal').textContent = pertama ? formatTanggal(pertama.tanggal, inv.bahasa) : '';
  $('kepada').hidden = !tamu;
  $('nama-tamu').textContent = tamu;

  const inisial = (/** @type {Mempelai} */ m) => namaPendek(m, '').charAt(0).toUpperCase();
  /** @type {HTMLElement} */ ($('monogram').firstElementChild).textContent =
    [inisial(a.data), inisial(b.data)].filter(Boolean).join('&');

  const pakaiFoto = document.body.dataset.sampul === 'foto' && !fotoGagal.has(inv.foto);
  const sampulFoto = /** @type {HTMLImageElement} */ ($('sampul-foto'));
  sampulFoto.hidden = !pakaiFoto;
  $('sampul').classList.toggle('ada-foto', pakaiFoto);
  if (pakaiFoto && sampulFoto.src !== inv.foto) {
    sampulFoto.onerror = () => {
      fotoGagal.add(inv.foto);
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

/**
 * @param {string} bahasa
 * @param {Kamus} t
 */
function terapkanBahasa(bahasa, t) {
  document.documentElement.lang = bahasa;
  for (const node of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-t]'))) {
    node.textContent = t[/** @type {keyof Kamus} */ (node.dataset.t)];
  }
  for (const node of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-t-label]'))) {
    node.setAttribute('aria-label', t[/** @type {keyof Kamus} */ (node.dataset.tLabel)]);
  }
  /** @type {HTMLImageElement} */ ($('foto')).alt = t.fotoPasangan;
}

/** @param {Invitation} inv */
function renderSalam(inv) {
  const kalimat = salam(inv.bahasa, inv.agama);
  $('salam-buka').textContent = kalimat.buka;
  $('kalimat-pembuka').textContent = kalimat.pembuka;
  $('kalimat-penutup').textContent = kalimat.penutup;
  $('salam-tutup').textContent = kalimat.tutup;
  $('penutup-nama').textContent = namaPasangan(inv);

  const foto = /** @type {HTMLImageElement} */ ($('foto'));
  const pakaiFoto = Boolean(inv.foto) && !fotoGagal.has(inv.foto);
  $('bingkai-foto').hidden = !pakaiFoto;
  if (pakaiFoto && foto.src !== inv.foto) {
    foto.onerror = () => {
      fotoGagal.add(inv.foto);
      $('bingkai-foto').hidden = true;
    };
    foto.src = inv.foto;
  }
}

/**
 * @param {Mempelai} data
 * @param {string} nama
 * @param {Kamus} t
 * @returns {HTMLElement}
 */
function fotoMempelai(data, nama, t) {
  const img = el('img', { attrs: { alt: `${t.foto} ${nama}`, decoding: 'async', referrerpolicy: 'no-referrer' } });
  const bingkai = el('div', { className: 'foto-mempelai' }, [img]);
  img.addEventListener('error', () => {
    fotoGagal.add(data.foto);
    bingkai.remove();
  });
  img.setAttribute('src', data.foto);
  return bingkai;
}

/**
 * @param {Invitation} inv
 * @param {Kamus} t
 */
function renderMempelai(inv, t) {
  const kartu = urutanMempelai(inv).map(({ data, peran }) => {
    const nama = data.nama || t[peran];
    const instagram = { href: `https://www.instagram.com/${data.ig}/`, target: '_blank', rel: 'noopener noreferrer' };
    return el('article', { className: 'mempelai' }, [
      ...(data.foto && !fotoGagal.has(data.foto) ? [fotoMempelai(data, nama, t)] : []),
      el('p', { className: 'nama-skrip', text: namaPendek(data, t[peran]) }),
      el('h3', { className: 'nama-lengkap', text: nama }),
      ...(data.ortu ? [el('p', { className: 'label-kecil', text: peran === 'pria' ? t.putra : t.putri }), el('p', { className: 'ortu', text: data.ortu })] : []),
      ...(data.ig ? [el('a', { className: 'instagram', text: `Instagram @${data.ig}`, attrs: instagram })] : []),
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

  const { jenis, sampai } = keadaanAcara(daftar, Date.now());
  $('hitung-mundur').hidden = jenis !== 'menuju';
  $('sedang-berlangsung').hidden = jenis !== 'berlangsung';
  $('sudah-lewat').hidden = jenis !== 'lewat';
  if (jenis === 'lewat') return;

  const perbarui = () => {
    const sisa = hitungMundur(sampai, Date.now());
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
 * @param {string} bahasa
 * @param {Kamus} t
 * @returns {HTMLElement}
 */
function kartuAcara(acara, pasangan, bahasa, t) {
  const judul = acara.judul || t.acaraTanpaNama;
  const judulKalender = `${judul} ${pasangan}`.trim();
  const lokasi = lokasiAcara(acara);
  const isi = [
    el('h3', { text: judul }),
    el('p', { className: 'tanggal', text: formatTanggal(acara.tanggal, bahasa) }),
  ];
  const jam = formatJam(acara, bahasa);
  if (jam) isi.push(el('p', { className: 'jam', text: jam }));
  if (acara.tempat) isi.push(el('p', { className: 'tempat', text: acara.tempat }));
  if (acara.alamat) isi.push(el('p', { className: 'alamat', text: acara.alamat }));
  if (lokasi) {
    isi.push(el('iframe', {
      className: 'peta',
      attrs: {
        src: mapsEmbedUrl(acara),
        title: `${t.petaLokasi} ${judul}`,
        loading: 'lazy',
        referrerpolicy: 'no-referrer-when-downgrade',
      },
    }));
  }
  const tombol = [];
  if (lokasi || acara.peta) {
    tombol.push(el('a', { className: 'tombol tombol-garis', text: t.bukaPeta, attrs: { href: mapsLinkUrl(acara), target: '_blank', rel: 'noopener noreferrer' } }));
  }
  tombol.push(el('a', {
    className: 'tombol tombol-garis',
    text: t.googleKalender,
    attrs: { href: googleCalendarUrl(acara, judulKalender), target: '_blank', rel: 'noopener noreferrer' },
  }));
  const ics = el('button', { className: 'tombol tombol-garis', text: t.berkasKalender, attrs: { type: 'button' } });
  ics.addEventListener('click', () => {
    unduh('acara.ics', new Blob([buatIcs(acara, judulKalender, Date.now())], { type: 'text/calendar;charset=utf-8' }));
  });
  tombol.push(ics);
  isi.push(el('div', { className: 'baris-tombol' }, tombol));
  return el('article', { className: 'kartu kartu-acara' }, isi);
}

/**
 * @param {Invitation} inv
 * @param {Kamus} t
 */
function renderAcara(inv, t) {
  const daftar = acaraBertanggal(inv);
  $('bagian-acara').hidden = daftar.length === 0;
  const pasangan = namaPasangan(inv);
  $('daftar-acara').replaceChildren(...daftar.map((a) => kartuAcara(a, pasangan, inv.bahasa, t)));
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
  $('kredit-lagu').textContent = kredit ? `${inv.bahasa === 'en' ? 'Music' : 'Musik'}: ${kredit}` : '';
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
  const t = kamus(inv.bahasa);
  terapkanTampilan(inv);
  terapkanBahasa(inv.bahasa, t);
  document.body.classList.toggle('pratinjau', preview);
  document.title = `${t.judulHalaman} ${namaPasangan(inv)}`.trim();
  $('galat').hidden = true;
  $('sampul').hidden = false;
  $('isi').hidden = false;
  const terkunci = !preview && !document.body.classList.contains('terbuka');
  document.body.classList.toggle('terkunci', terkunci);
  // Behind the closed cover, the keyboard and screen readers must not reach the content.
  $('isi').inert = terkunci;

  renderSampul(inv, tamu, t);
  renderSalam(inv);
  renderMempelai(inv, t);
  renderKisah(inv);
  renderHitungMundur(inv);
  renderAcara(inv, t);
  renderSiaran(inv, t);
  renderBusana(inv);
  renderGaleri(inv.galeri, t);
  renderRsvp(inv, tamu);
  renderTiket(inv, tamu, t);
  renderAmplop(inv, t);
  renderTurut(inv);
  perbaruiNavigasi();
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
  $('isi').inert = false;
  $('isi').scrollIntoView({ behavior: 'instant' });
  $('salam-buka').focus({ preventScroll: true });
}

function pasangAnimasiGulir() {
  const jedaGerbang = () => (document.body.classList.contains('membuka') ? JEDA_GERBANG_MS : 0);
  pasangGulir($('isi'), GERAK_GULIR, jedaGerbang);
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
      bahasa: inv.bahasa,
    });
    window.open(url, '_blank', 'noopener');
  });

  window.addEventListener('hashchange', muat);
}

pasangPeristiwa();
pasangGaleri();
pasangNavigasi();
pasangAnimasiGulir();
muat();
