import { normalizeInvitation, ringkas, teks } from './schema.js';
import { MAKS_TAMU, kunciTamu } from './tamu.js';

const APLIKASI = 'undangan-digital';
export const MAKS_BYTE_CADANGAN = 1024 * 1024;
const MAKS_TEKS_TAMU = 100_000;
const MAKS_PESAN = 5000;

/** @typedef {{ undangan: Record<string, any>, tamu: string, template: string, terkirim: string[] }} Draf */

/**
 * @param {unknown} raw draft from storage or from a backup file
 * @returns {Draf}
 */
export function normalisasiDraf(raw) {
  const src = /** @type {Record<string, unknown>} */ (typeof raw === 'object' && raw !== null ? raw : {});
  const terkirim = Array.isArray(src.terkirim) ? src.terkirim : [];
  return {
    undangan: normalizeInvitation(src.undangan),
    tamu: teks(src.tamu, MAKS_TEKS_TAMU, true),
    template: teks(src.template, MAKS_PESAN, true),
    terkirim: terkirim.filter((x) => typeof x === 'string' && x).slice(0, MAKS_TAMU * 2).map((x) => kunciTamu(x.slice(0, 80))),
  };
}

/**
 * @param {Draf} draf
 * @param {string} dibuat ISO time
 * @returns {string}
 */
export function buatCadangan(draf, dibuat) {
  return JSON.stringify({ aplikasi: APLIKASI, versi: 1, dibuat, ...draf, undangan: ringkas(draf.undangan) }, null, 2);
}

/**
 * @param {string} isi
 * @returns {Draf | null} null when the text is not a backup of this app
 */
export function bacaCadangan(isi) {
  try {
    const data = JSON.parse(isi);
    return data?.aplikasi === APLIKASI && typeof data.undangan === 'object' ? normalisasiDraf(data) : null;
  } catch {
    return null;
  }
}
