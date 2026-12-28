// Check-in ticket: a QR code on the guest page that the reception desk scans.
// The code identifies the wedding, not the guest, and it is not a security feature.

const AWALAN = 'undangan';

/**
 * Short code derived from the couple's names, so it survives changes of date or place.
 * @param {{ pria: { nama: string, panggilan: string }, wanita: { nama: string, panggilan: string } }} inv
 * @returns {string}
 */
export function kodeUndangan({ pria, wanita }) {
  const sumber = [pria.nama || pria.panggilan, wanita.nama || wanita.panggilan].join('|').toLowerCase();
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(sumber)) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  return hash.toString(36).padStart(7, '0');
}

/**
 * @param {string} kode
 * @param {string} nama guest name
 */
export function isiTiket(kode, nama) {
  return `${AWALAN}:${kode}:${nama}`;
}

/**
 * @param {string} text scanned text
 * @returns {{ kode: string, nama: string } | null}
 */
export function bacaTiket(text) {
  const cocok = /^undangan:([0-9a-z]{7}):(.+)$/s.exec(text);
  return cocok ? { kode: cocok[1], nama: cocok[2].trim().slice(0, 80) } : null;
}
