import { gambarStory } from './editor-gambar.js';
import { BASIS_UNDANGAN } from './lib/alamat.js';
import { MAKS_BYTE_CADANGAN, bacaCadangan, buatCadangan, normalisasiDraf } from './lib/cadangan.js';
import { notifikasi, unduh } from './lib/dom.js';
import { namaPasangan, tautanTamu } from './lib/format.js';
import { blobQr } from './lib/qr.js';

/**
 * @typedef {{
 *   ambilHasil: () => { inv: import('./lib/schema.js').Invitation | null, encoded: string, errors: string[] },
 *   bacaDraf: () => unknown,
 *   pulihkan: (draf: import('./lib/cadangan.js').Draf) => void,
 * }} Penghubung
 */

const LEBAR_QR = 1200;
// Above this length the modules are so small that a phone needs a large print to read them.
const PANJANG_QR_PADAT = 900;

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {string} judul */
function namaBerkas(judul) {
  const bersih = judul.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return bersih || 'undangan';
}

/** @param {Penghubung} penghubung */
export function pasangBerkas({ ambilHasil, bacaDraf, pulihkan }) {
  const tautanUmum = () => tautanTamu(BASIS_UNDANGAN, ambilHasil().encoded);
  const judul = () => {
    const { inv } = ambilHasil();
    return inv ? namaPasangan(inv) : '';
  };

  /**
   * @param {string} id button
   * @param {() => Promise<void>} aksi
   * @param {string} pesanGagal
   */
  const pasangAksi = (id, aksi, pesanGagal) => {
    const tombol = /** @type {HTMLButtonElement} */ ($(id));
    tombol.addEventListener('click', async () => {
      if (ambilHasil().errors.length) {
        notifikasi('Lengkapi data undangan dulu.');
        return;
      }
      tombol.disabled = true;
      try {
        await aksi();
      } catch {
        notifikasi(pesanGagal);
      } finally {
        tombol.disabled = false;
      }
    });
  };

  pasangAksi('unduh-qr', async () => {
    const tautan = tautanUmum();
    unduh(`qr-${namaBerkas(judul())}.png`, await blobQr(tautan, LEBAR_QR, 'L'));
    notifikasi(tautan.length > PANJANG_QR_PADAT
      ? 'Kode QR terunduh. Isinya padat, jadi cetak minimal 6 cm dan coba pindai dulu.'
      : 'Kode QR terunduh.');
  }, 'Isi undangan terlalu panjang untuk kode QR. Kurangi teks atau jumlah foto.');

  pasangAksi('unduh-story', async () => {
    const { inv } = ambilHasil();
    const dokumen = /** @type {HTMLIFrameElement} */ ($('pratinjau')).contentDocument;
    if (!inv || !dokumen) throw new Error('Pratinjau belum siap.');
    unduh(`story-${namaBerkas(judul())}.png`, await gambarStory(inv, dokumen));
    notifikasi('Gambar story terunduh.');
  }, 'Gambar tidak bisa dibuat. Muat ulang halaman, lalu coba lagi.');

  const bagi = $('bagi-tautan');
  bagi.hidden = !navigator.share;
  pasangAksi('bagi-tautan', async () => {
    try {
      await navigator.share({ title: `Undangan ${judul()}`, url: tautanUmum() });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (/** @type {DOMException} */ (error).name !== 'AbortError') throw error;
    }
  }, 'Tautan tidak bisa dibagikan. Gunakan tombol Salin.');

  $('unduh-cadangan').addEventListener('click', () => {
    const waktu = new Date().toISOString();
    const isi = buatCadangan(normalisasiDraf(bacaDraf()), waktu);
    unduh(`cadangan-${namaBerkas(judul())}-${waktu.slice(0, 10)}.json`, new Blob([isi], { type: 'application/json' }));
    notifikasi('Cadangan terunduh.');
  });

  const berkas = /** @type {HTMLInputElement} */ ($('berkas-cadangan'));
  $('pulihkan-cadangan').addEventListener('click', () => berkas.click());
  berkas.addEventListener('change', async () => {
    const pilihan = berkas.files?.[0];
    berkas.value = '';
    if (!pilihan) return;
    const draf = pilihan.size <= MAKS_BYTE_CADANGAN ? bacaCadangan(await pilihan.text()) : null;
    if (!draf) {
      notifikasi('Berkas ini bukan cadangan undangan.');
      return;
    }
    if (!confirm('Ganti isi formulir dan daftar tamu dengan isi cadangan?')) return;
    pulihkan(draf);
    notifikasi('Cadangan dipulihkan.');
  });
}
