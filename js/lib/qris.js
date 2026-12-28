// QRIS follows the EMVCo merchant-presented QR format: a chain of tag (2 digits),
// length (2 digits), and value, closed by tag 63 with a CRC-16/CCITT-FALSE checksum.

const TAG_NAMA = '59';
const TAG_KOTA = '60';

/**
 * @param {string} text
 * @returns {string} four uppercase hexadecimal digits
 */
export function crc16(text) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i += 1) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * @param {string} text
 * @returns {Map<string, string> | null} null when the chain is broken
 */
function uraiTag(text) {
  const hasil = new Map();
  let i = 0;
  while (i < text.length) {
    const kepala = text.slice(i, i + 4);
    if (!/^\d{4}$/.test(kepala)) return null;
    const panjang = Number(kepala.slice(2));
    const nilai = text.slice(i + 4, i + 4 + panjang);
    if (nilai.length !== panjang) return null;
    hasil.set(kepala.slice(0, 2), nilai);
    i += 4 + panjang;
  }
  return hasil;
}

/**
 * @param {unknown} value text read from a QRIS code
 * @returns {{ teks: string, nama: string, kota: string } | null} null when it is not a valid QRIS
 */
export function bacaQris(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!/^000201[\x20-\x7e]+6304[0-9A-Fa-f]{4}$/.test(text)) return null;
  if (crc16(text.slice(0, -4)) !== text.slice(-4).toUpperCase()) return null;
  const tag = uraiTag(text);
  if (!tag) return null;
  return { teks: text, nama: tag.get(TAG_NAMA) ?? '', kota: tag.get(TAG_KOTA) ?? '' };
}
