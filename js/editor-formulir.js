import { LAGU_BAWAAN, pilihanLagu } from './lib/lagu.js';
import { BATAS, daftarFoto, namaInstagram, safeUrl } from './lib/schema.js';
import { el } from './lib/dom.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const form = /** @type {HTMLFormElement} */ ($('form-undangan'));

const GRUP = {
  acara: { wadah: $('daftar-acara'), tpl: 'tpl-acara', maks: BATAS.acara, label: 'Acara', tombol: 'tambah-acara' },
  amplop: { wadah: $('daftar-amplop'), tpl: 'tpl-amplop', maks: BATAS.amplop, label: 'Rekening', tombol: 'tambah-amplop' },
  kisah: { wadah: $('daftar-kisah'), tpl: 'tpl-kisah', maks: BATAS.kisah, label: 'Kisah', tombol: 'tambah-kisah' },
  warna: { wadah: $('daftar-warna'), tpl: 'tpl-warna', maks: BATAS.warna, label: 'Warna', tombol: 'tambah-warna' },
};
/** @typedef {keyof typeof GRUP} JenisGrup */
const JENIS_GRUP = /** @type {JenisGrup[]} */ (Object.keys(GRUP));

const PESAN_URL = 'Tautan harus lengkap dan diawali https://';
const PESAN_IG = 'Isi nama pengguna saja, misalnya andi.pratama.';

/** Tells the editor that code, not typing, changed the form. */
export function kabariPerubahan() {
  form.dispatchEvent(new Event('change'));
}

/* ---------- Repeating groups ---------- */

/**
 * @param {JenisGrup} jenis
 * @param {Record<string, string>} [nilai]
 * @returns {HTMLElement | null} the new item, or null when the group is full
 */
function tambahItem(jenis, nilai = {}) {
  const grup = GRUP[jenis];
  if (grup.wadah.children.length >= grup.maks) return null;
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
    $(grup.tombol).focus();
    kabariPerubahan();
  });
  grup.wadah.append(item);
  perbaruiGrup(jenis);
  return item;
}

/** @param {JenisGrup} jenis */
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

/** @param {JenisGrup} jenis */
function bacaGrup(jenis) {
  return [...GRUP[jenis].wadah.children].map((item) =>
    Object.fromEntries(
      [...item.querySelectorAll('[data-f]')].map((input) => {
        const field = /** @type {HTMLInputElement} */ (input);
        return [field.dataset.f ?? '', field.value];
      }),
    ),
  );
}

/* ---------- Form <-> data ---------- */

/** @returns {Record<string, any>} raw form values in the invitation shape */
export function bacaFormulir() {
  /** @type {Record<string, any>} */
  const data = { v: 1 };
  for (const element of form.elements) {
    const field = /** @type {HTMLInputElement} */ (element);
    if (!field.name || field.dataset.f) continue;
    if (field.type === 'radio' && !field.checked) continue;
    const nilai = field.type === 'checkbox' && !field.checked ? '' : field.value;
    const [kepala, ekor] = field.name.split('.');
    if (ekor) {
      data[kepala] ??= {};
      data[kepala][ekor] = nilai;
    } else {
      data[kepala] = nilai;
    }
  }
  for (const jenis of JENIS_GRUP) data[jenis] = bacaGrup(jenis);
  return data;
}

/**
 * @param {HTMLInputElement | HTMLSelectElement} field
 * @param {string} nilai
 */
function isiField(field, nilai) {
  if (field.type === 'radio' || field.type === 'checkbox') {
    /** @type {HTMLInputElement} */ (field).checked = field.value === nilai;
    return;
  }
  field.value = nilai;
  if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.selectedIndex = 0;
}

/** Whether the visitor typed anything. Choices such as the template and the song do not count. */
export function adaIsian() {
  return [...form.elements].some((element) => {
    const field = /** @type {HTMLInputElement} */ (element);
    if (!(field.name || field.dataset.f) || ['radio', 'checkbox', 'color', 'select-one'].includes(field.type)) return false;
    return Boolean(field.value.trim()) && field.value !== field.defaultValue;
  });
}

/** @param {Record<string, any>} data raw or normalized invitation */
export function isiFormulir(data) {
  for (const element of form.elements) {
    const field = /** @type {HTMLInputElement} */ (element);
    if (!field.name || field.dataset.f) continue;
    const [kepala, ekor] = field.name.split('.');
    const nilai = ekor ? data?.[kepala]?.[ekor] : data?.[kepala];
    // The gallery is one URL per line in the form and an array in the data.
    const teksNilai = Array.isArray(nilai) ? nilai.join('\n') : nilai;
    isiField(field, typeof teksNilai === 'string' ? teksNilai : '');
  }
  if (!form.querySelector('input[name="tema"]:checked')) {
    /** @type {HTMLInputElement} */ (form.querySelector('input[name="tema"]')).checked = true;
  }
  const formulirBaru = Object.keys(data ?? {}).length === 0;
  /** @type {HTMLSelectElement} */ ($('lagu')).value = formulirBaru ? LAGU_BAWAAN : pilihanLagu(data.lagu, data.musik);
  if (typeof data?.wa === 'string') /** @type {HTMLInputElement} */ ($('wa')).value = data.wa.replace(/^62/, '0');
  for (const jenis of JENIS_GRUP) {
    GRUP[jenis].wadah.replaceChildren();
    const daftar = Array.isArray(data?.[jenis]) ? data[jenis] : [];
    daftar.forEach((/** @type {Record<string, string>} */ nilai) => tambahItem(jenis, nilai));
    perbaruiGrup(jenis);
  }
  if (!GRUP.acara.wadah.children.length) tambahItem('acara');
}

/* ---------- Feedback on what was typed ---------- */

/**
 * @param {HTMLInputElement} field
 * @param {string} pesan '' when the value is fine
 */
function tandaiField(field, pesan) {
  const berikut = field.nextElementSibling;
  const lama = berikut?.classList.contains('galat-isian') ? berikut : null;
  field.setAttribute('aria-invalid', String(Boolean(pesan)));
  if (!pesan) lama?.remove();
  else if (lama) lama.textContent = pesan;
  else field.after(el('span', { className: 'galat-isian', text: pesan, attrs: { role: 'status' } }));
}

function periksaTautan() {
  for (const input of form.querySelectorAll('input[type="url"]:not(#musik)')) {
    const field = /** @type {HTMLInputElement} */ (input);
    tandaiField(field, field.value.trim() && !safeUrl(field.value) ? PESAN_URL : '');
  }
  for (const id of ['pria-ig', 'wanita-ig']) {
    const field = /** @type {HTMLInputElement} */ ($(id));
    tandaiField(field, field.value.trim() && !namaInstagram(field.value) ? PESAN_IG : '');
  }
}

function perbaruiInfoGaleri() {
  const baris = /** @type {HTMLTextAreaElement} */ ($('galeri-foto')).value.split('\n').map((s) => s.trim()).filter(Boolean);
  const terbaca = daftarFoto(baris).length;
  const dilewati = baris.length - terbaca;
  const info = $('info-galeri');
  info.hidden = baris.length === 0;
  info.classList.toggle('peringatan', dilewati > 0);
  info.textContent = dilewati
    ? `${terbaca} foto dipakai, ${dilewati} baris dilewati karena bukan tautan https, kembar, atau melebihi ${BATAS.galeri} foto.`
    : `${terbaca} foto dipakai.`;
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

/** @param {import('./lib/schema.js').Invitation} inv */
export function perbaruiInfoFormulir(inv) {
  periksaTautan();
  perbaruiInfoGaleri();
  perbaruiInfoWa(inv);
}

export function pasangFormulir() {
  form.addEventListener('submit', (e) => e.preventDefault());
  for (const jenis of JENIS_GRUP) {
    $(GRUP[jenis].tombol).addEventListener('click', () => {
      /** @type {HTMLElement | null | undefined} */ (tambahItem(jenis)?.querySelector('input'))?.focus();
      kabariPerubahan();
    });
  }
}
