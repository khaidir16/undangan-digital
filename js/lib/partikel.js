/** @typedef {'kelopak' | 'daun' | 'kilau'} JenisPartikel */

/** @type {Record<string, JenisPartikel>} */
const JENIS_PER_KATEGORI = { Floral: 'kelopak', Pastel: 'kelopak', 'Rustic & Boho': 'daun' };

/**
 * @param {string} kategori template category
 * @returns {JenisPartikel}
 */
export function jenisPartikel(kategori) {
  return JENIS_PER_KATEGORI[kategori] ?? 'kilau';
}

/**
 * Falling particles with positions in percent of the screen width and times in seconds.
 * Each particle gets its own column so that a small number still covers the whole width.
 * @param {number} jumlah
 * @param {() => number} acak returns a number in [0, 1)
 */
export function buatPartikel(jumlah, acak) {
  const antara = (/** @type {number} */ min, /** @type {number} */ maks) => min + acak() * (maks - min);
  return Array.from({ length: jumlah }, (_, i) => ({
    kiri: ((i + acak()) / jumlah) * 100,
    ukuran: antara(0.6, 1.3),
    geser: antara(-6, 6),
    putaran: antara(180, 720),
    tunda: antara(0, 6),
    durasi: antara(6, 10),
  }));
}
