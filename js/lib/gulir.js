const JEDA_SAUDARA_MS = 90;
const JEDA_MAKS_MS = 450;

/**
 * Delays for elements that enter the screen together: siblings follow each other,
 * and elements in different containers start at the same time.
 * @param {unknown[]} induk parent of each element, in page order
 * @returns {number[]} delay in milliseconds for each element
 */
export function jedaBerurutan(induk) {
  const jumlah = new Map();
  return induk.map((p) => {
    const urutan = jumlah.get(p) ?? 0;
    jumlah.set(p, urutan + 1);
    return Math.min(urutan * JEDA_SAUDARA_MS, JEDA_MAKS_MS);
  });
}

/**
 * @param {{ top: number, bottom: number }} kotak
 * @param {number} tinggiLayar
 */
export function diLuarLayar({ top, bottom }, tinggiLayar) {
  return bottom <= 0 || top >= tinggiLayar;
}

/**
 * @param {{ top: number, bottom: number }} kotak
 * @param {number} tinggiLayar
 * @returns {boolean} whether the element comes in over the top edge, as when scrolling up
 */
export function masukDariAtas({ top, bottom }, tinggiLayar) {
  return top < 0 && bottom < tinggiLayar;
}
