import { encodeData, decodeData, LinkError } from './lib/codec.js';
import { normalizeInvitation, publishErrors, BATAS } from './lib/schema.js';
import { PESAN_TAMU_BAWAAN, bacaHash, isiPesanTamu, namaPasangan, tautanTamu } from './lib/format.js';
import { el, notifikasi, salinDanBeriTahu } from './lib/dom.js';

const KUNCI_DRAF = 'undangan-digital:draf:v1';
const JEDA_PEMBARUAN_MS = 250;
const MAKS_TAMU = 500;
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
};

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
  perbaruiPratinjau();
  perbaruiInfoWa(inv);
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
}

mulai();
