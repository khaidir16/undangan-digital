import { bacaQrBingkai } from './lib/pindai.js';

const JEDA_MS = 180;
// The same code stays in view for a while after it has been read.
const JEDA_KODE_SAMA_MS = 4000;
const SISI_MAKS = 640;

const PESAN_GALAT = /** @type {Record<string, string>} */ ({
  NotAllowedError: 'Izin kamera ditolak. Izinkan kamera di pengaturan peramban, atau pilih foto kode QR.',
  NotFoundError: 'Kamera tidak ditemukan di perangkat ini. Pilih foto kode QR.',
  NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.',
});

/**
 * @param {HTMLVideoElement} video
 * @param {(teks: string) => void} saatTerbaca
 */
export function buatPemindai(video, saatTerbaca) {
  const canvas = document.createElement('canvas');
  /** @type {MediaStream | null} */
  let aliran = null;
  let timer = 0;
  let sesi = 0;
  let terakhir = { teks: '', waktu: 0 };

  function henti() {
    sesi += 1;
    clearTimeout(timer);
    aliran?.getTracks().forEach((t) => t.stop());
    aliran = null;
    video.srcObject = null;
  }

  function periksa() {
    if (!aliran) return;
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth) {
      const teks = bacaQrBingkai(video, video.videoWidth, video.videoHeight, SISI_MAKS, canvas);
      const kini = Date.now();
      if (teks) {
        const baru = teks !== terakhir.teks || kini - terakhir.waktu > JEDA_KODE_SAMA_MS;
        terakhir = { teks, waktu: kini };
        if (baru) saatTerbaca(teks);
      }
    }
    timer = window.setTimeout(periksa, JEDA_MS);
  }

  /** @returns {Promise<string>} error message, or '' when the camera runs */
  async function mulai() {
    henti();
    const sesiIni = sesi;
    if (!navigator.mediaDevices?.getUserMedia) return 'Peramban ini tidak bisa membuka kamera. Pilih foto kode QR.';
    try {
      const baru = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      // The user may have closed the camera while the permission prompt was open.
      if (sesiIni !== sesi) {
        baru.getTracks().forEach((t) => t.stop());
        return '';
      }
      aliran = baru;
      terakhir = { teks: '', waktu: 0 };
      video.srcObject = baru;
      await video.play();
      periksa();
      return '';
    } catch (err) {
      if (sesiIni !== sesi) return '';
      henti();
      return PESAN_GALAT[/** @type {Error} */ (err).name] ?? 'Kamera tidak bisa dibuka. Pilih foto kode QR.';
    }
  }

  return { mulai, henti, aktif: () => aliran !== null };
}
