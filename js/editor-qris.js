import { kabariPerubahan } from './editor-formulir.js';
import { notifikasi } from './lib/dom.js';
import { bacaQris } from './lib/qris.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const isian = /** @type {HTMLInputElement} */ ($('qris'));
const berkas = /** @type {HTMLInputElement} */ ($('berkas-qris'));

/** @param {string} pesan */
function tampilkanGalat(pesan) {
  $('galat-qris').textContent = pesan;
}

async function bacaGambar() {
  const gambar = berkas.files?.[0];
  berkas.value = '';
  if (!gambar) return;
  tampilkanGalat('');
  let text = '';
  try {
    const { bacaQrBerkas } = await import('./lib/pindai.js');
    text = await bacaQrBerkas(gambar);
  } catch {
    tampilkanGalat('Berkas ini tidak bisa dibuka sebagai gambar. Gunakan PNG atau JPG.');
    return;
  }
  const qris = bacaQris(text);
  if (!qris) {
    tampilkanGalat(text
      ? 'Kode di gambar ini bukan QRIS. Gunakan gambar QRIS dari aplikasi bank atau dompet digital.'
      : 'Kode QR tidak terbaca. Potong gambarnya di sekitar kode, lalu coba lagi.');
    return;
  }
  isian.value = qris.teks;
  kabariPerubahan();
  notifikasi(`QRIS ${qris.nama} terpasang.`);
}

export function perbaruiInfoQris() {
  const qris = bacaQris(isian.value);
  $('qris-terpasang').hidden = !qris;
  $('nama-qris').textContent = qris ? [qris.nama, qris.kota].filter(Boolean).join(', ') : '';
  $('pilih-qris').textContent = qris ? 'Ganti gambar QRIS' : 'Pilih gambar QRIS';
}

export function pasangQris() {
  $('pilih-qris').addEventListener('click', () => berkas.click());
  berkas.addEventListener('change', bacaGambar);
  $('hapus-qris').addEventListener('click', () => {
    isian.value = '';
    tampilkanGalat('');
    $('pilih-qris').focus();
    kabariPerubahan();
  });
}
