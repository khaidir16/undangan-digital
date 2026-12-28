import '../vendor/jsQR.js';

const jsQR = /** @type {any} */ (globalThis).jsQR;
// jsQR misses codes that are very small or very large in the picture, so several sizes are tried.
const SISI_GAMBAR = [1000, 600, 1600, 350];

/**
 * @param {CanvasImageSource} sumber
 * @param {number} lebar
 * @param {number} tinggi
 * @param {number} sisiMaks longest side after scaling
 * @param {HTMLCanvasElement} canvas reused between video frames
 * @returns {string} text of the QR code, or '' when none is found
 */
export function bacaQrBingkai(sumber, lebar, tinggi, sisiMaks, canvas) {
  const skala = Math.min(1, sisiMaks / Math.max(lebar, tinggi));
  canvas.width = Math.max(1, Math.round(lebar * skala));
  canvas.height = Math.max(1, Math.round(tinggi * skala));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { willReadFrequently: true }));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(sumber, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(data, canvas.width, canvas.height)?.data ?? '';
}

/**
 * @param {Blob} berkas
 * @returns {Promise<string>} text of the QR code, or '' when none is found
 */
export async function bacaQrBerkas(berkas) {
  const gambar = await createImageBitmap(berkas);
  const canvas = document.createElement('canvas');
  try {
    for (const sisi of SISI_GAMBAR) {
      const hasil = bacaQrBingkai(gambar, gambar.width, gambar.height, sisi, canvas);
      if (hasil) return hasil;
    }
    return '';
  } finally {
    gambar.close();
  }
}
