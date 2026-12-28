import qrcode from '../vendor/qrcode.js';

// The library encodes one byte per UTF-16 unit by default, which breaks names outside Latin-1.
/** @type {any} */ (qrcode).stringToBytes = (/** @type {string} */ s) => [...new TextEncoder().encode(s)];

const TEPI = 4;

/** @typedef {{ ukuran: number, gelap: (baris: number, kolom: number) => boolean }} Matriks */

/**
 * @param {string} text
 * @param {'L' | 'M' | 'Q' | 'H'} [koreksi]
 * @returns {Matriks | null} null when the text does not fit in a QR code
 */
export function matriksQr(text, koreksi = 'M') {
  try {
    const qr = qrcode(0, koreksi);
    qr.addData(text, 'Byte');
    qr.make();
    return { ukuran: qr.getModuleCount(), gelap: (b, k) => qr.isDark(b, k) };
  } catch {
    return null;
  }
}

/**
 * Draws dark modules on white at a whole number of pixels per module, so scanners see sharp edges.
 * @param {Matriks} matriks
 * @param {number} lebarMin minimum image width in pixels
 * @returns {HTMLCanvasElement}
 */
export function kanvasQr({ ukuran, gelap }, lebarMin) {
  const modul = Math.ceil(lebarMin / (ukuran + TEPI * 2));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = modul * (ukuran + TEPI * 2);
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';
  for (let b = 0; b < ukuran; b += 1) {
    for (let k = 0; k < ukuran; k += 1) {
      if (gelap(b, k)) ctx.fillRect((k + TEPI) * modul, (b + TEPI) * modul, modul, modul);
    }
  }
  return canvas;
}

/**
 * @param {string} text
 * @param {number} lebarMin
 * @param {'L' | 'M'} [koreksi]
 * @returns {Promise<Blob>} PNG image
 */
export function blobQr(text, lebarMin, koreksi = 'M') {
  const matriks = matriksQr(text, koreksi);
  if (!matriks) return Promise.reject(new Error('Teks terlalu panjang untuk kode QR.'));
  return new Promise((resolve, reject) => {
    kanvasQr(matriks, lebarMin).toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Gambar gagal dibuat.'))), 'image/png');
  });
}
