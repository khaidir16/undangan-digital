import { BATAS, teks } from './schema.js';
import { MAKS_TAMU, buatCsv, kunciTamu } from './tamu.js';

/** @typedef {{ nama: string, waktu: string, jumlah: number }} Kehadiran */
/** @typedef {{ pasangan: string, kode: string, tamu: string[] }} DaftarTamu */
/** @typedef {{ nama: string, hadir: Kehadiran | null, luar: boolean }} BarisTamu */

export const MAKS_JUMLAH = 20;

const jumlahAman = (/** @type {unknown} */ n) => Math.min(MAKS_JUMLAH, Math.max(1, Math.trunc(Number(n)) || 1));

/** @param {unknown[]} nilai */
function namaUnik(nilai) {
  /** @type {Map<string, string>} */
  const hasil = new Map();
  for (const mentah of nilai) {
    const nama = teks(mentah, BATAS.nama);
    if (nama && !hasil.has(kunciTamu(nama))) hasil.set(kunciTamu(nama), nama);
  }
  return [...hasil.values()];
}

/**
 * @param {any} raw content of a reception link
 * @returns {DaftarTamu | null}
 */
export function bacaDaftarTamu(raw) {
  if (!Array.isArray(raw?.tamu) || !/^[0-9a-z]{7}$/.test(String(raw.kode))) return null;
  return { pasangan: teks(raw.pasangan, BATAS.nama * 2 + 3), kode: raw.kode, tamu: namaUnik(raw.tamu).slice(0, MAKS_TAMU) };
}

/**
 * @param {unknown} raw
 * @returns {Kehadiran[]}
 */
export function normalisasiHadir(raw) {
  /** @type {Map<string, Kehadiran>} */
  const hasil = new Map();
  for (const x of Array.isArray(raw) ? raw : []) {
    const nama = teks(x?.nama, BATAS.nama);
    if (!nama || Number.isNaN(Date.parse(x.waktu)) || hasil.has(kunciTamu(nama))) continue;
    hasil.set(kunciTamu(nama), { nama, waktu: x.waktu, jumlah: jumlahAman(x.jumlah) });
  }
  return [...hasil.values()];
}

/** @param {readonly Kehadiran[]} catatan @param {string} nama */
export function cariHadir(catatan, nama) {
  return catatan.find((x) => kunciTamu(x.nama) === kunciTamu(nama)) ?? null;
}

/**
 * Keeps the first arrival when a guest is marked twice.
 * @param {readonly Kehadiran[]} catatan
 * @param {string} nama
 * @param {string} waktu ISO time
 * @returns {Kehadiran[]}
 */
export function tandaiHadir(catatan, nama, waktu) {
  return cariHadir(catatan, nama) ? [...catatan] : [...catatan, { nama, waktu, jumlah: 1 }];
}

/** @param {readonly Kehadiran[]} catatan @param {string} nama */
export function batalkanHadir(catatan, nama) {
  return catatan.filter((x) => kunciTamu(x.nama) !== kunciTamu(nama));
}

/** @param {readonly Kehadiran[]} catatan @param {string} nama @param {unknown} jumlah */
export function ubahJumlah(catatan, nama, jumlah) {
  return catatan.map((x) => (kunciTamu(x.nama) === kunciTamu(nama) ? { ...x, jumlah: jumlahAman(jumlah) } : x));
}

/**
 * Invited guests first, then guests who came without being on the list.
 * @param {readonly string[]} tamu
 * @param {readonly Kehadiran[]} catatan
 * @returns {BarisTamu[]}
 */
export function gabungDaftar(tamu, catatan) {
  const diundang = new Set(tamu.map(kunciTamu));
  const hadir = new Map(catatan.map((x) => [kunciTamu(x.nama), x]));
  return [
    ...tamu.map((nama) => ({ nama, hadir: hadir.get(kunciTamu(nama)) ?? null, luar: false })),
    ...catatan.filter((x) => !diundang.has(kunciTamu(x.nama))).map((x) => ({ nama: x.nama, hadir: x, luar: true })),
  ];
}

/** @param {string} waktu ISO time */
export function jam(waktu) {
  const d = new Date(waktu);
  return [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join('.');
}

/** @param {readonly BarisTamu[]} baris */
export function csvHadir(baris) {
  return buatCsv([
    ['Nama', 'Status', 'Jam datang', 'Jumlah orang', 'Keterangan'],
    ...baris.map(({ nama, hadir, luar }) => [
      nama, hadir ? 'hadir' : 'belum hadir', hadir ? jam(hadir.waktu) : '', hadir?.jumlah ?? '', luar ? 'di luar daftar' : '',
    ]),
  ]);
}
