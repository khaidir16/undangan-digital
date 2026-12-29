import { TAMU_CONTOH, undanganContoh } from './contoh.js';
import { pasangBerkas } from './editor-berkas.js';
import { adaIsian, bacaFormulir, isiFormulir, pasangFormulir, perbaruiInfoFormulir } from './editor-formulir.js';
import { pasangLagu, perbaruiInfoLagu, renderPilihanLagu } from './editor-lagu.js';
import { pasangQris, perbaruiInfoQris } from './editor-qris.js';
import { bacaTamu, daftarTamu, isiTamu, pasangTamu, perbaruiTamu } from './editor-tamu.js';
import { pasangTemplat, perbaruiGaleri } from './editor-templat.js';
import { BASIS_UNDANGAN, KUNCI_DRAF } from './lib/alamat.js';
import { pasangGulir } from './gulir.js';
import { LinkError, decodeData, encodeData } from './lib/codec.js';
import { el, notifikasi, salinDanBeriTahu } from './lib/dom.js';
import { JENIS_SARAN, bacaHash, saranWhatsAppUrl, tautanTamu } from './lib/format.js';
import { normalizeInvitation, publishErrors, ringkas } from './lib/schema.js';

const JEDA_PEMBARUAN_MS = 350;
// Developer's WhatsApp for visitor feedback; the same number is public on khaidir16.github.io.
const NOMOR_SARAN = '6285750281871';

/** @type {Parameters<typeof pasangGulir>[1]} */
const GERAK_GULIR = [
  ['besar', '.hero-kartu, .kartu-templat, .fitur li'],
  ['kiri', '.tanya details'],
  ['naik', '.hero-teks > *, .langkah li, .fitur > h2, .tanya > h2, .form-saran, .panel-form .kartu, .panel-form .kartu > *'],
];

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const form = /** @type {HTMLFormElement} */ ($('form-undangan'));
const pratinjau = /** @type {HTMLIFrameElement} */ ($('pratinjau'));

const state = {
  /** @type {import('./lib/schema.js').Invitation | null} */
  inv: null,
  encoded: '',
  /** @type {string[]} */
  errors: [],
  token: 0,
  timer: 0,
};

/* ---------- Draft storage ---------- */

// The draft keeps the raw form values, so half-typed input survives a reload.
const bacaDraf = () => ({ undangan: bacaFormulir(), ...bacaTamu() });

function simpanDraf() {
  try {
    localStorage.setItem(KUNCI_DRAF, JSON.stringify(bacaDraf()));
  } catch {
    // Storage can be full or disabled (private mode); the editor still works without drafts.
  }
}

function muatDraf() {
  try {
    const mentah = localStorage.getItem(KUNCI_DRAF);
    return mentah ? JSON.parse(mentah) : null;
  } catch {
    return null;
  }
}

/** @param {{ undangan?: Record<string, any>, tamu?: unknown, template?: unknown, terkirim?: unknown }} draf */
function isiDraf(draf) {
  isiFormulir(draf.undangan ?? {});
  isiTamu(draf);
}

/* ---------- Live update ---------- */

function jadwalkanPembaruan() {
  clearTimeout(state.timer);
  state.timer = window.setTimeout(perbarui, JEDA_PEMBARUAN_MS);
}

async function perbarui() {
  const token = ++state.token;
  const inv = normalizeInvitation(bacaFormulir());
  let errors = publishErrors(inv);
  let encoded = '';
  try {
    encoded = await encodeData(ringkas(inv));
  } catch (error) {
    errors = [error instanceof LinkError ? error.message : 'Gagal membuat tautan undangan.'];
  }
  if (token !== state.token) return;
  Object.assign(state, { inv, encoded, errors });
  perbaruiGaleri(inv);
  perbaruiInfoFormulir(inv);
  perbaruiInfoLagu();
  perbaruiInfoQris();
  perbaruiBagikan();
  perbaruiTamu({ inv, encoded, errors });
  perbaruiPratinjau();
  simpanDraf();
}

function perbaruiPratinjau() {
  if (!state.encoded) return;
  const params = new URLSearchParams({ d: state.encoded, preview: '1' });
  const contohTamu = daftarTamu()[0]?.nama;
  if (contohTamu) params.set('to', contohTamu);
  const url = `${BASIS_UNDANGAN}#${params.toString().replace(/\+/g, '%20')}`;
  try {
    pratinjau.contentWindow?.location.replace(url);
  } catch {
    pratinjau.src = url;
  }
}

function perbaruiBagikan() {
  const siap = state.errors.length === 0;
  const daftarGalat = $('galat-terbit');
  const teksGalat = state.errors.join('\n');
  // Rebuild only when the messages change so the live region does not repeat itself on every keystroke.
  if (daftarGalat.dataset.isi !== teksGalat) {
    daftarGalat.dataset.isi = teksGalat;
    daftarGalat.replaceChildren(...state.errors.map((pesan) => el('li', { text: pesan })));
  }
  const tautan = siap ? tautanTamu(BASIS_UNDANGAN, state.encoded) : '';
  /** @type {HTMLInputElement} */ ($('tautan-umum')).value = tautan;
  /** @type {HTMLButtonElement} */ ($('salin-tautan')).disabled = !siap;
  const buka = /** @type {HTMLAnchorElement} */ ($('buka-tautan'));
  buka.href = tautan || BASIS_UNDANGAN;
  buka.classList.toggle('nonaktif', !siap);
  buka.setAttribute('aria-disabled', String(!siap));
  $('panjang-tautan').textContent = siap ? `Panjang tautan: ${tautan.length.toLocaleString('id-ID')} karakter.` : '';
}

/* ---------- Actions ---------- */

/**
 * @param {Record<string, any>} data
 * @returns {boolean} false when the visitor wants to keep what is in the form
 */
function gantiIsian(data) {
  const sidik = (/** @type {unknown} */ isi) => JSON.stringify(ringkas(normalizeInvitation(isi)));
  const berbeda = sidik(data) !== sidik(bacaFormulir());
  if (berbeda && adaIsian() && !confirm('Isi formulir sekarang akan diganti. Lanjutkan?')) return false;
  isiFormulir(data);
  return true;
}

function isiContoh() {
  if (!gantiIsian(undanganContoh())) return;
  if (!daftarTamu().length) isiTamu({ ...bacaTamu(), tamu: TAMU_CONTOH });
  jadwalkanPembaruan();
  notifikasi('Contoh terisi. Ganti dengan data Anda.');
}

function kosongkan() {
  if (!confirm('Kosongkan semua isian formulir dan daftar tamu?')) return;
  isiFormulir({});
  isiTamu({ template: bacaTamu().template });
  jadwalkanPembaruan();
}

/**
 * @param {string} hash
 * @returns {Promise<boolean>} whether the form now holds the invitation from the link
 */
async function muatDariHash(hash) {
  const { data } = bacaHash(hash);
  if (!data) throw new LinkError('Tautan ini tidak berisi data undangan.');
  if (!gantiIsian(normalizeInvitation(await decodeData(data)))) return false;
  jadwalkanPembaruan();
  return true;
}

async function muatDariTautan() {
  const input = /** @type {HTMLInputElement} */ ($('input-muat'));
  const teksTautan = input.value.trim();
  const posisiHash = teksTautan.indexOf('#');
  try {
    if (posisiHash < 0) throw new LinkError('Tautan ini tidak berisi data undangan.');
    if (!(await muatDariHash(teksTautan.slice(posisiHash)))) return;
    input.value = '';
    notifikasi('Undangan dimuat. Silakan ubah isinya.');
  } catch (error) {
    notifikasi(error instanceof LinkError ? error.message : 'Tautan tidak bisa dibaca.');
  }
}

function aturPratinjauHp(/** @type {boolean} */ buka) {
  document.body.classList.toggle('pratinjau-terbuka', buka);
  $('buka-pratinjau').setAttribute('aria-expanded', String(buka));
  if (buka) $('tutup-pratinjau').focus();
  else $('buka-pratinjau').focus();
}

/* ---------- Visitor feedback ---------- */

function renderFormSaran() {
  $('jenis-saran').replaceChildren(...Object.entries(JENIS_SARAN).map(([nilai, teks]) => el('option', { attrs: { value: nilai }, text: teks })));
}

function kirimSaran(/** @type {SubmitEvent} */ e) {
  e.preventDefault();
  const isi = /** @type {HTMLTextAreaElement} */ ($('isi-saran'));
  if (!isi.value.trim()) {
    notifikasi('Tulis masukan Anda dulu.');
    isi.focus();
    return;
  }
  const url = saranWhatsAppUrl(NOMOR_SARAN, {
    jenis: /** @type {HTMLSelectElement} */ ($('jenis-saran')).value,
    nama: /** @type {HTMLInputElement} */ ($('nama-saran')).value,
    isi: isi.value,
  });
  window.open(url, '_blank', 'noopener,noreferrer');
  notifikasi('WhatsApp terbuka. Tekan kirim di sana. Terima kasih atas masukannya!');
}

/* ---------- Wiring ---------- */

function pasangPeristiwa() {
  form.addEventListener('input', jadwalkanPembaruan);
  form.addEventListener('change', jadwalkanPembaruan);
  $('daftar-nama-tamu').addEventListener('input', jadwalkanPembaruan);
  $('template-pesan').addEventListener('input', jadwalkanPembaruan);
  $('form-saran').addEventListener('submit', kirimSaran);
  $('isi-contoh').addEventListener('click', isiContoh);
  $('kosongkan').addEventListener('click', kosongkan);
  $('tombol-muat').addEventListener('click', muatDariTautan);
  $('salin-tautan').addEventListener('click', () => {
    const tautan = /** @type {HTMLInputElement} */ ($('tautan-umum')).value;
    if (tautan) salinDanBeriTahu(tautan, 'Tautan undangan tersalin.');
  });
  $('buka-tautan').addEventListener('click', (e) => {
    if (state.errors.length) e.preventDefault();
  });
  $('buka-pratinjau').addEventListener('click', () => aturPratinjauHp(true));
  $('tutup-pratinjau').addEventListener('click', () => aturPratinjauHp(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('pratinjau-terbuka')) aturPratinjauHp(false);
  });
  pratinjau.addEventListener('load', perbaruiPratinjau, { once: true });
}

async function mulai() {
  pasangTemplat();
  renderPilihanLagu();
  renderFormSaran();
  pasangFormulir();
  pasangLagu();
  pasangQris();
  pasangTamu();
  pasangBerkas({
    ambilHasil: () => state,
    bacaDraf,
    pulihkan: (draf) => {
      isiDraf(draf);
      jadwalkanPembaruan();
    },
  });
  pasangPeristiwa();
  pasangGulir(/** @type {HTMLElement} */ (document.querySelector('main')), GERAK_GULIR);
  isiDraf(muatDraf() ?? {});
  if (location.hash.includes('d=')) {
    try {
      const dimuat = await muatDariHash(location.hash);
      history.replaceState(null, '', location.pathname + location.search);
      if (dimuat) notifikasi('Undangan dari tautan dimuat ke formulir.');
    } catch (error) {
      notifikasi(error instanceof LinkError ? error.message : 'Tautan tidak bisa dibaca.');
    }
  }
  await perbarui();
  const font = state.inv?.font;
  if (font && (font.nama || font.judul || font.badan)) /** @type {HTMLDetailsElement} */ ($('panel-font')).open = true;
}

mulai();
