import { BATAS, normalizeWhatsApp, teks } from './schema.js';

export const MAKS_TAMU = 500;

/** @typedef {{ nama: string, hp: string, hpSalah: boolean }} Tamu */

// A phone number needs at least six digits, so degrees such as "S.Kom." stay in the name.
const NOMOR_DI_AKHIR = /^(.*?)[\s,;|]+(\+?\(?\d[\d\s().-]{5,}\d)$/;

/**
 * Accepts Indonesian mobile numbers and international numbers that start with +.
 * @param {string} value
 * @returns {string} digits for wa.me, or '' when invalid
 */
export function nomorTamu(value) {
  const lokal = normalizeWhatsApp(value.replace(/^\s*\+?62\s*\(?0\)?/, '62'));
  if (lokal) return lokal;
  const digit = value.replace(/\D/g, '');
  return value.trim().startsWith('+') && !digit.startsWith('62') && /^[1-9]\d{7,14}$/.test(digit) ? digit : '';
}

/** @param {string} nama */
export function kunciTamu(nama) {
  return nama.toLowerCase();
}

/**
 * @param {string} baris "Name", "Name, 0812...", or cells pasted from a spreadsheet (tab-separated)
 * @returns {{ nama: string, nomor: string }}
 */
function pisahBaris(baris) {
  if (baris.includes('\t')) {
    const sel = baris.split('\t').map((s) => s.trim()).filter(Boolean);
    const posisi = sel.findIndex((s) => /^\+?[\d\s().-]{7,}$/.test(s));
    const nomor = posisi >= 0 ? sel[posisi] : '';
    return { nama: sel.find((s, i) => i !== posisi && !/^\d{1,4}\.?$/.test(s)) ?? '', nomor };
  }
  const cocok = NOMOR_DI_AKHIR.exec(baris.trim());
  return cocok ? { nama: cocok[1], nomor: cocok[2] } : { nama: baris, nomor: '' };
}

/**
 * @param {string} isi one guest per line
 * @returns {Tamu[]} unique by name, at most MAKS_TAMU
 */
export function uraiTamu(isi) {
  /** @type {Map<string, Tamu>} */
  const hasil = new Map();
  for (const baris of isi.split('\n')) {
    const { nama: mentah, nomor } = pisahBaris(baris);
    const nama = teks(mentah.replace(/[\s,;|]+$/, ''), BATAS.nama);
    if (!nama || hasil.has(kunciTamu(nama))) continue;
    const hp = nomorTamu(nomor);
    hasil.set(kunciTamu(nama), { nama, hp, hpSalah: Boolean(nomor) && !hp });
    if (hasil.size === MAKS_TAMU) break;
  }
  return [...hasil.values()];
}

/**
 * CSV with a byte order mark, so Excel reads accented names correctly. Cells that start with
 * a formula character get a leading apostrophe, because spreadsheets would execute them.
 * @param {(string | number)[][]} baris
 * @returns {string}
 */
export function buatCsv(baris) {
  const sel = (/** @type {string | number} */ nilai) => {
    const aman = typeof nilai === 'string' && /^[=+\-@\t\r]/.test(nilai) ? `'${nilai}` : String(nilai);
    return /[",\r\n]/.test(aman) ? `"${aman.replace(/"/g, '""')}"` : aman;
  };
  return `\uFEFF${baris.map((b) => b.map(sel).join(',')).join('\r\n')}\r\n`;
}
