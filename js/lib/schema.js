// Every value that comes from a link or a form passes through normalizeInvitation,
// so the renderer can trust the shape, the lengths, and the URL schemes.

import { LAGU_SENDIRI, pilihanLagu } from './lagu.js';
import { bacaQris } from './qris.js';
import { ID_FONT, ID_TEMPLAT, TEMPLAT_BAWAAN } from './templat.js';

export const TEMA = ID_TEMPLAT;
export const AGAMA = /** @type {const} */ (['umum', 'islam', 'kristen', 'katolik', 'hindu', 'buddha', 'konghucu']);
export const ZONA = /** @type {const} */ (['WIB', 'WITA', 'WIT']);
export const BAHASA = /** @type {const} */ (['id', 'en']);
export const URUTAN = /** @type {const} */ (['pria-wanita', 'wanita-pria']);
// An empty font name means "use the template's font".
const PILIHAN_FONT = Object.freeze(['', ...ID_FONT]);

export const BATAS = Object.freeze({
  nama: 80,
  panggilan: 30,
  ortu: 160,
  kutipan: 600,
  judul: 40,
  tempat: 120,
  alamat: 300,
  url: 500,
  bank: 40,
  nomor: 40,
  acara: 4,
  amplop: 3,
  galeri: 10,
  kisah: 6,
  judulKisah: 60,
  waktuKisah: 40,
  cerita: 400,
  busana: 200,
  warna: 5,
  turut: 600,
  hp: 25,
});

/**
 * @typedef {{ nama: string, panggilan: string, ortu: string, foto: string, ig: string }} Mempelai
 * @typedef {{ judul: string, tanggal: string, mulai: string, selesai: string, zona: string,
 *   tempat: string, alamat: string, peta: string }} Acara
 * @typedef {{ bank: string, nomor: string, atasNama: string }} Amplop
 * @typedef {{ judul: string, waktu: string, cerita: string }} Kisah
 * @typedef {{ nama: string, hp: string, alamat: string }} Kado
 * @typedef {{ nama: string, judul: string, badan: string }} PilihanFont
 * @typedef {{ v: 1, tema: string, font: PilihanFont, agama: string, urutan: string, pria: Mempelai, wanita: Mempelai,
 *   kutipan: string, acara: Acara[], foto: string, lagu: string, musik: string, wa: string, amplop: Amplop[],
 *   bahasa: string, galeri: string[], kisah: Kisah[], busana: string, warna: { hex: string }[], turut: string,
 *   siaran: string, kado: Kado, qris: string, tiket: string }} Invitation
 */

// Control characters except tab, newline, and carriage return.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * @param {unknown} value
 * @param {number} max maximum length in code points
 * @param {boolean} [multiline]
 * @returns {string}
 */
export function teks(value, max, multiline = false) {
  if (typeof value !== 'string') return '';
  let clean = value.replace(CONTROL_CHARS, '').replace(/\r\n?/g, '\n');
  clean = multiline ? clean.replace(/\n{3,}/g, '\n\n') : clean.replace(/\s+/g, ' ');
  return Array.from(clean.trim()).slice(0, max).join('').trim();
}

/**
 * @template {string} T
 * @param {unknown} value
 * @param {readonly T[]} options
 * @param {T} fallback
 * @returns {T}
 */
function pilih(value, options, fallback) {
  return options.includes(/** @type {T} */ (value)) ? /** @type {T} */ (value) : fallback;
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @param {number} max
 * @returns {Record<string, unknown>[]}
 */
function daftar(value, max) {
  return Array.isArray(value) ? value.slice(0, max).map((item) => (isObject(item) ? item : {})) : [];
}

/**
 * Accepts only absolute https URLs, which blocks javascript:, data:, and mixed content.
 * @param {unknown} value
 * @returns {string}
 */
export function safeUrl(value) {
  // A cut-off URL would point to the wrong place, so a URL over the limit is rejected.
  const raw = teks(value, BATAS.url + 1);
  if (!raw || raw.length > BATAS.url) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

/**
 * @param {unknown} value
 * @returns {string} number in 62xxxxxxxxxx form, or '' when invalid
 */
export function normalizeWhatsApp(value) {
  // Codes such as +81 or +852 start with 8, so the 8-prefix rule below would read them as Indonesian.
  if (typeof value !== 'string' || /^\s*\+\s*(?!62)\d/.test(value)) return '';
  let digits = value.replace(/^\s*\+?62\s*\(?0\)?/, '62').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return /^628\d{7,12}$/.test(digits) ? digits : '';
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function tanggal(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const valid = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return valid ? value : '';
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function jam(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : '';
}

/**
 * @param {unknown} value username, @username, or profile URL
 * @returns {string} username without @, or '' when invalid
 */
export function namaInstagram(value) {
  const nama = teks(value, BATAS.url)
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(nama) ? nama : '';
}

/**
 * @param {unknown} value one URL per line, or an array of URLs
 * @returns {string[]} unique https URLs
 */
export function daftarFoto(value) {
  const baris = typeof value === 'string' ? value.split('\n') : value;
  if (!Array.isArray(baris)) return [];
  return [...new Set(baris.slice(0, 100).map(safeUrl).filter(Boolean))].slice(0, BATAS.galeri);
}

/**
 * @param {unknown} value
 * @returns {Mempelai}
 */
function mempelai(value) {
  const src = isObject(value) ? value : {};
  return {
    nama: teks(src.nama, BATAS.nama),
    panggilan: teks(src.panggilan, BATAS.panggilan),
    ortu: teks(src.ortu, BATAS.ortu),
    foto: safeUrl(src.foto),
    ig: namaInstagram(src.ig),
  };
}

/**
 * @param {Record<string, unknown>} src
 * @returns {Acara}
 */
function acara(src) {
  return {
    judul: teks(src.judul, BATAS.judul),
    tanggal: tanggal(src.tanggal),
    mulai: jam(src.mulai),
    selesai: jam(src.selesai),
    zona: pilih(src.zona, ZONA, 'WIB'),
    tempat: teks(src.tempat, BATAS.tempat),
    alamat: teks(src.alamat, BATAS.alamat, true),
    peta: safeUrl(src.peta),
  };
}

/**
 * @param {Record<string, unknown>} src
 * @returns {Amplop}
 */
function amplop(src) {
  return {
    bank: teks(src.bank, BATAS.bank),
    nomor: teks(src.nomor, BATAS.nomor),
    atasNama: teks(src.atasNama, BATAS.nama),
  };
}

/**
 * @param {Record<string, unknown>} src
 * @returns {Kisah}
 */
function kisah(src) {
  return {
    judul: teks(src.judul, BATAS.judulKisah),
    waktu: teks(src.waktu, BATAS.waktuKisah),
    cerita: teks(src.cerita, BATAS.cerita, true),
  };
}

/**
 * @param {unknown} value
 * @returns {Kado}
 */
function kado(value) {
  const src = isObject(value) ? value : {};
  return {
    nama: teks(src.nama, BATAS.nama),
    hp: teks(src.hp, BATAS.hp),
    alamat: teks(src.alamat, BATAS.alamat, true),
  };
}

/** @param {unknown} value */
function warnaHex(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : '';
}

/**
 * @param {unknown} value
 * @returns {PilihanFont}
 */
function pilihanFont(value) {
  const src = isObject(value) ? value : {};
  return {
    nama: pilih(src.nama, PILIHAN_FONT, ''),
    judul: pilih(src.judul, PILIHAN_FONT, ''),
    badan: pilih(src.badan, PILIHAN_FONT, ''),
  };
}

/**
 * @param {unknown} raw untrusted data from a link, a draft, or a form
 * @returns {Invitation}
 */
export function normalizeInvitation(raw) {
  const src = isObject(raw) ? raw : {};
  const musik = safeUrl(src.musik);
  const lagu = pilihanLagu(src.lagu, musik);
  return {
    v: 1,
    tema: pilih(src.tema, TEMA, TEMPLAT_BAWAAN),
    font: pilihanFont(src.font),
    agama: pilih(src.agama, AGAMA, 'umum'),
    urutan: pilih(src.urutan, URUTAN, 'pria-wanita'),
    pria: mempelai(src.pria),
    wanita: mempelai(src.wanita),
    kutipan: teks(src.kutipan, BATAS.kutipan, true),
    acara: daftar(src.acara, BATAS.acara).map(acara),
    foto: safeUrl(src.foto),
    lagu,
    musik: lagu === LAGU_SENDIRI ? musik : '',
    wa: normalizeWhatsApp(src.wa),
    amplop: daftar(src.amplop, BATAS.amplop).map(amplop),
    bahasa: pilih(src.bahasa, BAHASA, 'id'),
    galeri: daftarFoto(src.galeri),
    kisah: daftar(src.kisah, BATAS.kisah).map(kisah).filter((k) => k.judul || k.waktu || k.cerita),
    busana: teks(src.busana, BATAS.busana, true),
    warna: daftar(src.warna, BATAS.warna).map((w) => ({ hex: warnaHex(w.hex) })).filter((w) => w.hex),
    turut: teks(src.turut, BATAS.turut, true),
    siaran: safeUrl(src.siaran),
    kado: kado(src.kado),
    qris: bacaQris(src.qris)?.teks ?? '',
    tiket: src.tiket === 'ya' ? 'ya' : '',
  };
}

/**
 * Drops empty fields so the link gets shorter; normalizeInvitation restores them.
 * @param {unknown} nilai
 * @returns {any}
 */
export function ringkas(nilai) {
  if (Array.isArray(nilai)) return nilai.map(ringkas);
  if (!isObject(nilai)) return nilai;
  const isi = Object.entries(nilai).map(([k, v]) => /** @type {const} */ ([k, ringkas(v)]));
  return Object.fromEntries(isi.filter(([, v]) => !(v === '' || (typeof v === 'object' && Object.keys(v).length === 0))));
}

/**
 * @param {Invitation} inv
 * @returns {string[]} messages for the fields that must be filled before sharing
 */
export function publishErrors(inv) {
  const errors = [];
  if (!inv.pria.nama && !inv.pria.panggilan) errors.push('Isi nama mempelai pria.');
  if (!inv.wanita.nama && !inv.wanita.panggilan) errors.push('Isi nama mempelai wanita.');
  if (!inv.acara.some((a) => a.tanggal)) errors.push('Tambahkan minimal satu acara beserta tanggalnya.');
  return errors;
}
