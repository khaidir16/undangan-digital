import { encodeData, decodeData, LinkError } from './lib/codec.js';
import { normalizeInvitation, publishErrors, BATAS } from './lib/schema.js';
import { JENIS_SARAN, PESAN_TAMU_BAWAAN, bacaHash, isiPesanTamu, namaPasangan, namaPendek, saranWhatsAppUrl, tautanTamu } from './lib/format.js';
import { el, notifikasi, salinDanBeriTahu, terapkanTemplat } from './lib/dom.js';
import {
  FONT, ID_FONT, JENIS_FONT, KATEGORI, TEMPLAT, cariTemplat, denganFont, fontTemplat, saranDesain, urlFont,
} from './lib/templat.js';
import { pilihanLagu } from './lib/lagu.js';
import { pasangLagu, perbaruiInfoLagu, renderPilihanLagu } from './editor-lagu.js';

const KUNCI_DRAF = 'undangan-digital:draf:v1';
const JEDA_PEMBARUAN_MS = 250;
const MAKS_TAMU = 500;
const JUMLAH_AWAL_GALERI = 12;
const SEMUA_KATEGORI = 'Semua';
const TEMPLAT_HERO = ['sage-botani', 'navy-emas', 'jawa-sogan'];
// Developer's WhatsApp for visitor feedback; the same number is public on khaidir16.github.io.
const NOMOR_SARAN = '6285750281871';
const LABEL_JENIS_FONT = { skrip: 'Skrip', serif: 'Serif', sans: 'Sans-serif', dekoratif: 'Dekoratif' };
// index.html loads the template fonts in full; the font picker previews the rest as a letters-only subset.
const FONT_TEMPLAT = new Set(TEMPLAT.flatMap(fontTemplat));
const HURUF_PRATINJAU = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz &,.';
const URL_UNDANGAN = new URL('undangan.html', location.href);
URL_UNDANGAN.hash = '';
URL_UNDANGAN.search = '';
const BASIS_UNDANGAN = URL_UNDANGAN.href;

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const form = /** @type {HTMLFormElement} */ ($('form-undangan'));
const daftarAcara = $('daftar-acara');
const daftarAmplop = $('daftar-amplop');
const inputTamu = /** @type {HTMLTextAreaElement} */ ($('daftar-nama-tamu'));
const inputTemplate = /** @type {HTMLTextAreaElement} */ ($('template-pesan'));
const pratinjau = /** @type {HTMLIFrameElement} */ ($('pratinjau'));

const state = {
  /** @type {string} */ encoded: '',
  /** @type {import('./lib/schema.js').Invitation | null} */ inv: null,
  /** @type {string[]} */ errors: [],
  timer: 0,
  token: 0,
  filter: SEMUA_KATEGORI,
  galeriLengkap: false,
};

/* ---------- Template gallery ---------- */

/**
 * Small cover that reuses the guest-page markup, so css/templat.css styles both.
 * @param {import('./lib/templat.js').Templat} tp
 */
function buatMini(tp) {
  const mini = el('div', { className: 'mini', attrs: { 'aria-hidden': 'true' } }, [
    el('div', { className: 'sampul' }, [
      el('span', { className: 'sudut sudut-a' }),
      el('span', { className: 'sudut sudut-b' }),
      el('div', { className: 'sampul-isi' }, [
        el('p', { className: 'monogram' }, [el('span', { className: 'mini-inisial' })]),
        el('p', { className: 'label-kecil', text: 'Undangan Pernikahan' }),
        el('div', { className: 'ornamen' }),
        el('p', { className: 'nama-skrip' }, [
          el('span', { className: 'mini-nama1', text: 'Raka' }),
          el('span', { className: 'dan', text: '&' }),
          el('span', { className: 'mini-nama2', text: 'Sekar' }),
        ]),
      ]),
    ]),
  ]);
  terapkanTemplat(mini, tp, false);
  return mini;
}

function renderGaleri() {
  const kisi = $('kisi-templat');
  kisi.replaceChildren(
    ...TEMPLAT.map((tp) => {
      const input = el('input', {
        className: 'pilih-templat',
        attrs: { type: 'radio', name: 'tema', value: tp.id, 'aria-label': `${tp.nama}, kategori ${tp.kategori}` },
      });
      const keterangan = tp.sampul === 'foto' ? `${tp.kategori} · sampul foto` : tp.kategori;
      return el('label', { className: 'kartu-templat', attrs: { 'data-kategori': tp.kategori } }, [
        input,
        buatMini(tp),
        el('span', { className: 'nama-templat', text: tp.nama, attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'kategori-templat', text: keterangan, attrs: { 'aria-hidden': 'true' } }),
      ]);
    }),
  );

  const filter = $('filter-kategori');
  filter.replaceChildren(
    ...[SEMUA_KATEGORI, ...KATEGORI].map((kategori) => {
      const jumlah = kategori === SEMUA_KATEGORI ? TEMPLAT.length : TEMPLAT.filter((t) => t.kategori === kategori).length;
      const tombol = el('button', {
        className: 'chip',
        text: `${kategori} (${jumlah})`,
        attrs: { type: 'button', 'data-kategori': kategori, 'aria-pressed': String(kategori === state.filter) },
      });
      tombol.addEventListener('click', () => {
        state.filter = kategori;
        aturTampilanGaleri();
      });
      return tombol;
    }),
  );

  $('hero-kartu').replaceChildren(...TEMPLAT_HERO.map((id) => buatMini(cariTemplat(id))));
}

/**
 * Shows the cards of the active category; the full list stays collapsed until requested.
 * The selected card stays visible under every filter because browsers move Tab focus
 * into a radio group only through its checked button.
 */
function aturTampilanGaleri() {
  const semua = state.filter === SEMUA_KATEGORI;
  [...$('kisi-templat').children].forEach((kartu, i) => {
    const label = /** @type {HTMLElement} */ (kartu);
    const terpilih = /** @type {HTMLInputElement} */ (label.firstElementChild).checked;
    const cocok = semua ? state.galeriLengkap || i < JUMLAH_AWAL_GALERI : label.dataset.kategori === state.filter;
    label.hidden = !(cocok || terpilih);
  });
  for (const chip of $('filter-kategori').children) {
    chip.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (chip).dataset.kategori === state.filter));
  }
  $('tampilkan-semua').hidden = !semua || state.galeriLengkap;
}

/* ---------- Font picker ---------- */

const tumpukan = (/** @type {string} */ nama) => `"${nama}", ${FONT[nama]?.jenis === 'skrip' ? 'cursive' : 'serif'}`;

/** @param {string} nama @param {string} teks */
function kartuFont(nama, teks) {
  const contoh = el('span', { className: 'contoh-nama', attrs: { 'aria-hidden': 'true' } });
  if (nama) {
    contoh.style.fontFamily = tumpukan(nama);
    contoh.style.setProperty('--skala', String(FONT[nama].skala));
  }
  return el('label', { className: 'kartu-font' }, [
    el('input', { className: 'pilih-font', attrs: { type: 'radio', name: 'font.nama', value: nama, 'aria-label': teks } }),
    contoh,
    el('span', { className: 'nama-font', text: teks }),
  ]);
}

function renderPilihanFont() {
  $('jumlah-font').textContent = `· ${ID_FONT.length} pilihan`;
  const kisi = $('kisi-font-nama');
  kisi.replaceChildren(kartuFont('', 'Bawaan template'));
  for (const jenis of JENIS_FONT) {
    kisi.append(el('p', { className: 'jenis-font', text: LABEL_JENIS_FONT[jenis] }));
    for (const nama of ID_FONT.filter((n) => FONT[n].jenis === jenis)) kisi.append(kartuFont(nama, nama));
  }
  for (const id of ['font-judul', 'font-badan']) {
    $(id).replaceChildren(
      el('option', { className: 'opsi-bawaan', attrs: { value: '' }, text: 'Bawaan template' }),
      ...JENIS_FONT.map((jenis) => {
        const grup = el('optgroup', { attrs: { label: LABEL_JENIS_FONT[jenis] } });
        grup.append(...ID_FONT.filter((n) => FONT[n].jenis === jenis).map((n) => el('option', { attrs: { value: n }, text: n })));
        return grup;
      }),
    );
  }
}

function muatPratinjauFont() {
  if (document.getElementById('font-pratinjau')) return;
  const sisa = ID_FONT.filter((n) => !FONT_TEMPLAT.has(n));
  document.head.append(el('link', { attrs: { id: 'font-pratinjau', rel: 'stylesheet', href: urlFont(sisa, HURUF_PRATINJAU) } }));
}

/**
 * @param {import('./lib/templat.js').Templat} asal template without the user's fonts
 * @param {import('./lib/templat.js').Templat} tp template with the user's fonts
 * @param {string} contohNama
 */
function perbaruiPilihanFont(asal, tp, contohNama) {
  const bawaan = /** @type {HTMLElement} */ ($('kisi-font-nama').querySelector('.contoh-nama'));
  bawaan.style.fontFamily = tumpukan(asal.font.nama);
  bawaan.style.fontStyle = asal.font.namaMiring ? 'italic' : 'normal';
  bawaan.style.setProperty('--skala', String(FONT[asal.font.nama].skala));
  for (const contoh of $('kisi-font-nama').querySelectorAll('.contoh-nama')) contoh.textContent = contohNama;
  for (const [bagian, nama] of /** @type {const} */ ([['judul', asal.font.judul], ['badan', asal.font.badan]])) {
    /** @type {HTMLElement} */ ($(`font-${bagian}`).querySelector('.opsi-bawaan')).textContent = `Bawaan template (${nama})`;
    const contoh = $(`contoh-font-${bagian}`);
    contoh.style.fontFamily = tumpukan(tp.font[bagian]);
    if (bagian === 'judul') contoh.style.fontWeight = String(FONT[tp.font.judul].berat);
  }
}

/** @param {import('./lib/schema.js').Invitation} inv */
function perbaruiGaleri(inv) {
  $('nama-templat-terpilih').textContent = cariTemplat(inv.tema).nama;
  const [a, b] = inv.urutan === 'wanita-pria' ? [inv.wanita, inv.pria] : [inv.pria, inv.wanita];
  const [nama1, nama2] = inv.urutan === 'wanita-pria' ? ['Sekar', 'Raka'] : ['Raka', 'Sekar'];
  const n1 = namaPendek(a, nama1);
  const n2 = namaPendek(b, nama2);
  const inisial = `${n1.charAt(0)}&${n2.charAt(0)}`.toUpperCase();
  for (const mini of document.querySelectorAll('.mini')) {
    /** @type {HTMLElement} */ (mini.querySelector('.mini-nama1')).textContent = n1;
    /** @type {HTMLElement} */ (mini.querySelector('.mini-nama2')).textContent = n2;
    /** @type {HTMLElement} */ (mini.querySelector('.mini-inisial')).textContent = inisial;
  }
  const asal = cariTemplat(inv.tema);
  perbaruiPilihanFont(asal, denganFont(asal, inv.font), `${n1} & ${n2}`);
  aturTampilanGaleri();
}

function beriSaranDesain() {
  const sekarang = /** @type {HTMLInputElement | null} */ (form.querySelector('input[name="tema"]:checked'))?.value;
  const { tema, font } = saranDesain(Math.random, sekarang);
  const kartu = /** @type {HTMLInputElement} */ (form.querySelector(`input[name="tema"][value="${tema}"]`));
  kartu.checked = true;
  /** @type {HTMLInputElement} */ (form.querySelector(`input[name="font.nama"][value="${font.nama}"]`)).checked = true;
  /** @type {HTMLSelectElement} */ ($('font-judul')).value = font.judul;
  /** @type {HTMLSelectElement} */ ($('font-badan')).value = font.badan;
  aturTampilanGaleri();
  kartu.closest('label')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  jadwalkanPembaruan();
  notifikasi(`Saran: ${cariTemplat(tema).nama} dengan font ${font.nama}, ${font.judul}, dan ${font.badan}. Tekan lagi untuk saran lain.`);
}

/* ---------- Repeating groups (events and gift accounts) ---------- */

const GRUP = {
  acara: { wadah: daftarAcara, tpl: 'tpl-acara', maks: BATAS.acara, label: 'Acara', tombol: 'tambah-acara' },
  amplop: { wadah: daftarAmplop, tpl: 'tpl-amplop', maks: BATAS.amplop, label: 'Rekening', tombol: 'tambah-amplop' },
};

/**
 * @param {'acara' | 'amplop'} jenis
 * @param {Record<string, string>} [nilai]
 */
function tambahItem(jenis, nilai = {}) {
  const grup = GRUP[jenis];
  if (grup.wadah.children.length >= grup.maks) return;
  const tpl = /** @type {HTMLTemplateElement} */ ($(grup.tpl));
  const item = /** @type {HTMLElement} */ (tpl.content.firstElementChild?.cloneNode(true));
  for (const input of item.querySelectorAll('[data-f]')) {
    const field = /** @type {HTMLInputElement} */ (input);
    const v = nilai[field.dataset.f ?? ''];
    if (typeof v === 'string' && v) field.value = v;
  }
  item.querySelector('.hapus-item')?.addEventListener('click', () => {
    item.remove();
    perbaruiGrup(jenis);
    jadwalkanPembaruan();
  });
  grup.wadah.append(item);
  perbaruiGrup(jenis);
}

/** @param {'acara' | 'amplop'} jenis */
function perbaruiGrup(jenis) {
  const grup = GRUP[jenis];
  const items = [...grup.wadah.children];
  items.forEach((item, i) => {
    const judul = item.querySelector('.judul-item');
    if (judul) judul.textContent = `${grup.label} ${i + 1}`;
    item.querySelector('.hapus-item')?.setAttribute('aria-label', `Hapus ${grup.label.toLowerCase()} ${i + 1}`);
  });
  /** @type {HTMLButtonElement} */ ($(grup.tombol)).disabled = items.length >= grup.maks;
}

/** @param {'acara' | 'amplop'} jenis */
function bacaGrup(jenis) {
  return [...GRUP[jenis].wadah.children].map((item) => {
    /** @type {Record<string, string>} */
    const hasil = {};
    for (const input of item.querySelectorAll('[data-f]')) {
      const field = /** @type {HTMLInputElement} */ (input);
      hasil[field.dataset.f ?? ''] = field.value;
    }
    return hasil;
  });
}

/* ---------- Form <-> data ---------- */

/** @returns {Record<string, any>} raw form values in the invitation shape */
function bacaFormulir() {
  /** @type {Record<string, any>} */
  const data = { v: 1 };
  for (const element of form.elements) {
    const field = /** @type {HTMLInputElement} */ (element);
    if (!field.name || field.dataset.f) continue;
    if (field.type === 'radio' && !field.checked) continue;
    const [kepala, ekor] = field.name.split('.');
    if (ekor) {
      data[kepala] ??= {};
      data[kepala][ekor] = field.value;
    } else {
      data[kepala] = field.value;
    }
  }
  data.acara = bacaGrup('acara');
  data.amplop = bacaGrup('amplop');
  return data;
}

/** @param {Record<string, any>} data raw or normalized invitation */
function isiFormulir(data) {
  for (const element of form.elements) {
    const field = /** @type {HTMLInputElement} */ (element);
    if (!field.name || field.dataset.f) continue;
    const [kepala, ekor] = field.name.split('.');
    const nilai = ekor ? data?.[kepala]?.[ekor] : data?.[kepala];
    const teksNilai = typeof nilai === 'string' ? nilai : '';
    if (field.type === 'radio') {
      field.checked = field.value === teksNilai;
    } else if (field.tagName === 'SELECT') {
      const select = /** @type {HTMLSelectElement} */ (element);
      select.value = teksNilai;
      if (select.selectedIndex < 0) select.selectedIndex = 0;
    } else {
      field.value = teksNilai;
    }
  }
  if (!form.querySelector('input[name="tema"]:checked')) {
    /** @type {HTMLInputElement} */ (form.querySelector('input[name="tema"]')).checked = true;
  }
  /** @type {HTMLSelectElement} */ ($('lagu')).value = pilihanLagu(data?.lagu, data?.musik);
  if (data?.wa) /** @type {HTMLInputElement} */ ($('wa')).value = data.wa.replace(/^62/, '0');
  for (const jenis of /** @type {const} */ (['acara', 'amplop'])) {
    GRUP[jenis].wadah.replaceChildren();
    const daftar = Array.isArray(data?.[jenis]) ? data[jenis] : [];
    daftar.forEach((/** @type {Record<string, string>} */ nilai) => tambahItem(jenis, nilai));
    perbaruiGrup(jenis);
  }
  if (!daftarAcara.children.length) tambahItem('acara');
}

/* ---------- Draft storage ---------- */

function simpanDraf() {
  try {
    localStorage.setItem(
      KUNCI_DRAF,
      JSON.stringify({ undangan: bacaFormulir(), tamu: inputTamu.value, template: inputTemplate.value }),
    );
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

/* ---------- Live update ---------- */

function jadwalkanPembaruan() {
  clearTimeout(state.timer);
  state.timer = window.setTimeout(perbarui, JEDA_PEMBARUAN_MS);
}

async function perbarui() {
  const token = ++state.token;
  const inv = normalizeInvitation(bacaFormulir());
  /** @type {string[]} */
  let errors = publishErrors(inv);
  let encoded = '';
  try {
    encoded = await encodeData(inv);
  } catch (error) {
    errors = [error instanceof LinkError ? error.message : 'Gagal membuat tautan undangan.'];
  }
  if (token !== state.token) return;
  Object.assign(state, { inv, encoded, errors });
  simpanDraf();
  perbaruiGaleri(inv);
  perbaruiPratinjau();
  perbaruiInfoWa(inv);
  perbaruiInfoLagu();
  perbaruiBagikan();
  perbaruiDaftarTamu();
}

function perbaruiPratinjau() {
  if (!state.encoded) return;
  const params = new URLSearchParams({ d: state.encoded, preview: '1' });
  const contohTamu = inputTamu.value.split('\n').map((s) => s.trim()).find(Boolean);
  if (contohTamu) params.set('to', contohTamu);
  const url = `${BASIS_UNDANGAN}#${params.toString().replace(/\+/g, '%20')}`;
  try {
    pratinjau.contentWindow?.location.replace(url);
  } catch {
    pratinjau.src = url;
  }
}

/** @param {import('./lib/schema.js').Invitation} inv */
function perbaruiInfoWa(inv) {
  const mentah = /** @type {HTMLInputElement} */ ($('wa')).value.trim();
  const info = $('info-wa');
  const salah = Boolean(mentah) && !inv.wa;
  info.textContent = salah
    ? 'Nomor belum valid. Contoh yang benar: 0812 3456 7890.'
    : 'Tamu mengisi nama, kehadiran, dan ucapan, lalu pesannya terkirim ke nomor ini lewat WhatsApp.';
  info.classList.toggle('peringatan', salah);
  $('wa').setAttribute('aria-invalid', String(salah));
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

function daftarNamaTamu() {
  const unik = new Set(
    inputTamu.value
      .split('\n')
      .map((s) => s.trim().slice(0, BATAS.nama))
      .filter(Boolean),
  );
  return [...unik].slice(0, MAKS_TAMU);
}

function pesanUntuk(/** @type {string} */ tamu) {
  const tautan = tautanTamu(BASIS_UNDANGAN, state.encoded, tamu);
  const pasangan = state.inv ? namaPasangan(state.inv) : '';
  return { tautan, pesan: isiPesanTamu(inputTemplate.value || PESAN_TAMU_BAWAAN, { tamu, tautan, pasangan }) };
}

function perbaruiDaftarTamu() {
  const hasil = $('hasil-tamu');
  const nama = state.errors.length ? [] : daftarNamaTamu();
  $('kepala-daftar-tamu').hidden = nama.length === 0;
  $('jumlah-tamu').textContent = `${nama.length} tautan tamu`;
  hasil.replaceChildren(
    ...nama.map((tamu) => {
      const { tautan, pesan } = pesanUntuk(tamu);
      const salinTautan = el('button', { className: 'tombol tombol-kecil', text: 'Salin tautan', attrs: { type: 'button' } });
      salinTautan.addEventListener('click', () => salinDanBeriTahu(tautan, `Tautan untuk ${tamu} tersalin.`));
      const salinPesan = el('button', { className: 'tombol tombol-kecil tombol-kedua', text: 'Salin pesan', attrs: { type: 'button' } });
      salinPesan.addEventListener('click', () => salinDanBeriTahu(pesan, `Pesan untuk ${tamu} tersalin.`));
      const kirim = el('a', {
        className: 'tombol tombol-kecil tombol-wa',
        text: 'Kirim WA',
        attrs: { href: `https://wa.me/?text=${encodeURIComponent(pesan)}`, target: '_blank', rel: 'noopener noreferrer' },
      });
      return el('li', {}, [
        el('span', { className: 'nama', text: tamu }),
        el('span', { className: 'aksi' }, [salinTautan, salinPesan, kirim]),
      ]);
    }),
  );
}

/* ---------- Actions ---------- */

function tanggalDariSekarang(/** @type {number} */ hari) {
  const d = new Date(Date.now() + hari * 86_400_000);
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isiContoh() {
  const tanggal = tanggalDariSekarang(60);
  isiFormulir({
    tema: 'klasik',
    agama: 'umum',
    urutan: 'pria-wanita',
    pria: { nama: 'Andi Pratama, S.Kom.', panggilan: 'Andi', ortu: 'Bapak Hendra & Ibu Ratna' },
    wanita: { nama: 'Sari Lestari, S.Pd.', panggilan: 'Sari', ortu: 'Bapak Sutrisno & Ibu Wulandari' },
    kutipan:
      'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.\n(Ar-Rum: 21)',
    acara: [
      { judul: 'Akad Nikah', tanggal, mulai: '08:00', selesai: '10:00', zona: 'WIB', tempat: 'Masjid Pusdai', alamat: 'Jl. Diponegoro No. 63, Bandung' },
      { judul: 'Resepsi', tanggal, mulai: '11:00', selesai: '14:00', zona: 'WIB', tempat: 'Gedung Sate', alamat: 'Jl. Diponegoro No. 22, Bandung' },
    ],
    amplop: [{ bank: 'BCA', nomor: '1234567890', atasNama: 'Sari Lestari' }],
  });
  if (!inputTamu.value.trim()) inputTamu.value = 'Bapak Budi Santoso & Keluarga\nIbu Rina';
  jadwalkanPembaruan();
  notifikasi('Contoh terisi. Ganti dengan data Anda.');
}

function kosongkan() {
  if (!confirm('Kosongkan semua isian formulir?')) return;
  isiFormulir({ tema: 'klasik', agama: 'umum', urutan: 'pria-wanita' });
  inputTamu.value = '';
  jadwalkanPembaruan();
}

/** @param {string} hash */
async function muatDariHash(hash) {
  const { data } = bacaHash(hash);
  if (!data) throw new LinkError('Tautan ini tidak berisi data undangan.');
  isiFormulir(normalizeInvitation(await decodeData(data)));
  jadwalkanPembaruan();
}

async function muatDariTautan() {
  const input = /** @type {HTMLInputElement} */ ($('input-muat'));
  const teksTautan = input.value.trim();
  const posisiHash = teksTautan.indexOf('#');
  try {
    if (posisiHash < 0) throw new LinkError('Tautan ini tidak berisi data undangan.');
    await muatDariHash(teksTautan.slice(posisiHash));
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
  form.addEventListener('submit', (e) => e.preventDefault());
  inputTamu.addEventListener('input', jadwalkanPembaruan);
  inputTemplate.addEventListener('input', jadwalkanPembaruan);
  $('tambah-acara').addEventListener('click', () => {
    tambahItem('acara');
    jadwalkanPembaruan();
  });
  $('tambah-amplop').addEventListener('click', () => {
    tambahItem('amplop');
    jadwalkanPembaruan();
  });
  $('tampilkan-semua').addEventListener('click', () => {
    state.galeriLengkap = true;
    aturTampilanGaleri();
    /** @type {HTMLElement | null} */ ($('kisi-templat').children[JUMLAH_AWAL_GALERI])?.querySelector('input')?.focus();
  });
  $('panel-font').addEventListener('toggle', muatPratinjauFont);
  $('saran-desain').addEventListener('click', beriSaranDesain);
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
  $('salin-semua').addEventListener('click', () => {
    const semua = daftarNamaTamu().map((tamu) => `${tamu}\n${pesanUntuk(tamu).tautan}`).join('\n\n');
    salinDanBeriTahu(semua, 'Semua tautan tamu tersalin.');
  });
  $('reset-template').addEventListener('click', () => {
    inputTemplate.value = PESAN_TAMU_BAWAAN;
    jadwalkanPembaruan();
  });
  $('buka-pratinjau').addEventListener('click', () => aturPratinjauHp(true));
  $('tutup-pratinjau').addEventListener('click', () => aturPratinjauHp(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('pratinjau-terbuka')) aturPratinjauHp(false);
  });
  pratinjau.addEventListener('load', perbaruiPratinjau, { once: true });
}

async function mulai() {
  renderGaleri();
  renderPilihanFont();
  renderPilihanLagu();
  renderFormSaran();
  pasangLagu();
  pasangPeristiwa();
  const draf = muatDraf();
  inputTemplate.value = typeof draf?.template === 'string' && draf.template ? draf.template : PESAN_TAMU_BAWAAN;
  inputTamu.value = typeof draf?.tamu === 'string' ? draf.tamu : '';
  isiFormulir(draf?.undangan ?? {});
  if (location.hash.includes('d=')) {
    try {
      await muatDariHash(location.hash);
      history.replaceState(null, '', location.pathname + location.search);
      notifikasi('Undangan dari tautan dimuat ke formulir.');
    } catch (error) {
      notifikasi(error instanceof LinkError ? error.message : 'Tautan tidak bisa dibaca.');
    }
  }
  await perbarui();
  const font = state.inv?.font;
  if (font && (font.nama || font.judul || font.badan)) /** @type {HTMLDetailsElement} */ ($('panel-font')).open = true;
}

mulai();
