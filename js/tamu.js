import { buatPemindai } from './pemindai.js';
import { KUNCI_DRAF } from './lib/alamat.js';
import { decodeData } from './lib/codec.js';
import { el, notifikasi, unduh } from './lib/dom.js';
import { namaPasangan } from './lib/format.js';
import {
  MAKS_JUMLAH, bacaDaftarTamu, batalkanHadir, cariHadir, csvHadir, gabungDaftar, jam, normalisasiHadir, tandaiHadir, ubahJumlah,
} from './lib/hadir.js';
import { bacaQrBerkas } from './lib/pindai.js';
import { BATAS, normalizeInvitation, teks } from './lib/schema.js';
import { kunciTamu, uraiTamu } from './lib/tamu.js';
import { bacaTiket, kodeUndangan } from './lib/tiket.js';

/** @typedef {import('./lib/hadir.js').DaftarTamu} DaftarTamu */
/** @typedef {import('./lib/hadir.js').Kehadiran} Kehadiran */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const cari = /** @type {HTMLInputElement} */ ($('cari'));
const saring = /** @type {HTMLSelectElement} */ ($('saring'));
const tombolTetap = $('tetap-hadir');

/** @type {DaftarTamu | null} */
let daftar = null;
/** @type {Kehadiran[]} */
let catatan = [];
let namaMenunggu = '';
let simpananGagal = false;

const kunciSimpan = () => `undangan-digital:hadir:v1:${daftar?.kode}`;

/** Another tab may have written since the last render, so every change starts from storage. */
function bacaCatatan() {
  if (simpananGagal) return catatan;
  try {
    return normalisasiHadir(JSON.parse(localStorage.getItem(kunciSimpan()) ?? '[]'));
  } catch {
    return catatan;
  }
}

/** @param {(lama: Kehadiran[]) => Kehadiran[]} perubahan */
function simpanCatatan(perubahan) {
  catatan = perubahan(bacaCatatan());
  try {
    localStorage.setItem(kunciSimpan(), JSON.stringify(catatan));
    simpananGagal = false;
  } catch {
    simpananGagal = true;
    notifikasi('Catatan tidak bisa disimpan di peramban ini. Unduh CSV sebelum menutup halaman.');
  }
}

/** @param {(lama: Kehadiran[]) => Kehadiran[]} perubahan */
function ubahCatatan(perubahan) {
  simpanCatatan(perubahan);
  tampilkan();
}

/** @returns {Promise<DaftarTamu | null>} */
async function muatDaftar() {
  const encoded = /^#g=(.+)$/.exec(location.hash)?.[1];
  if (encoded) return bacaDaftarTamu(await decodeData(encoded));
  const draf = JSON.parse(localStorage.getItem(KUNCI_DRAF) ?? 'null');
  const tamu = uraiTamu(typeof draf?.tamu === 'string' ? draf.tamu : '').map((t) => t.nama);
  if (!tamu.length) return null;
  const inv = normalizeInvitation(draf.undangan);
  return { pasangan: namaPasangan(inv), kode: kodeUndangan(inv), tamu };
}

/** @param {import('./lib/hadir.js').BarisTamu} baris */
function barisTamu({ nama, hadir, luar }) {
  const keterangan = [hadir ? `Datang ${jam(hadir.waktu)}` : 'Belum hadir', ...(luar ? ['di luar daftar'] : [])].join(', ');
  const identitas = el('div', { className: 'siapa' }, [
    el('span', { className: 'nama', text: nama }),
    el('span', { className: 'keterangan', text: keterangan }),
  ]);
  if (!hadir) {
    const tombol = el('button', { className: 'tombol tombol-kecil', text: 'Hadir', attrs: { type: 'button', 'aria-label': `Tandai ${nama} hadir` } });
    tombol.addEventListener('click', () => ubahCatatan((c) => tandaiHadir(c, nama, new Date().toISOString())));
    return el('li', { attrs: { tabindex: '-1', 'data-tamu': kunciTamu(nama) } }, [identitas, tombol]);
  }
  const jumlah = /** @type {HTMLInputElement} */ (el('input', {
    attrs: { type: 'number', min: '1', max: String(MAKS_JUMLAH), inputmode: 'numeric', 'aria-label': `Jumlah orang untuk ${nama}` },
  }));
  jumlah.value = String(hadir.jumlah);
  // Rebuilding the list here would move the focus and swallow the click that ended the typing.
  jumlah.addEventListener('change', () => {
    simpanCatatan((c) => ubahJumlah(c, nama, jumlah.value));
    jumlah.value = String(cariHadir(catatan, nama)?.jumlah ?? 1);
    if (daftar) tampilkanAngka(gabungDaftar(daftar.tamu, catatan));
  });
  const batal = el('button', { className: 'tombol tombol-kecil tombol-kedua', text: 'Batalkan', attrs: { type: 'button', 'aria-label': `Batalkan kehadiran ${nama}` } });
  batal.addEventListener('click', () => ubahCatatan((c) => batalkanHadir(c, nama)));
  return el('li', { className: 'hadir', attrs: { tabindex: '-1', 'data-tamu': kunciTamu(nama) } }, [identitas, el('label', { className: 'jumlah' }, [jumlah, 'orang']), batal]);
}

/** @param {import('./lib/hadir.js').BarisTamu[]} semua */
function tampilkanAngka(semua) {
  const hadir = semua.filter((b) => b.hadir);
  $('angka-hadir').textContent = String(hadir.length);
  $('angka-belum').textContent = String(semua.length - hadir.length);
  $('angka-orang').textContent = String(hadir.reduce((n, b) => n + (b.hadir?.jumlah ?? 0), 0));
}

/**
 * The same guest keeps the focus, on a control that does not undo the last action. When a filter
 * hides that guest, the row that took its place gets the focus without selecting any of its buttons.
 * @param {HTMLElement} wadah
 * @param {string} tamu
 * @param {number} posisi
 */
function pulihkanFokus(wadah, tamu, posisi) {
  const baris = /** @type {HTMLElement[]} */ ([...wadah.children]);
  const sama = baris.find((b) => b.dataset.tamu === tamu);
  /** @type {HTMLElement} */ (sama?.querySelector('input, button') ?? baris[Math.min(posisi, baris.length - 1)] ?? saring).focus();
}

function tampilkan() {
  if (!daftar) return;
  const semua = gabungDaftar(daftar.tamu, catatan);
  tampilkanAngka(semua);

  const kata = kunciTamu(cari.value.trim());
  const tampil = semua.filter((b) => kunciTamu(b.nama).includes(kata)
    && (saring.value === 'semua' || Boolean(b.hadir) === (saring.value === 'hadir')));
  $('info-daftar').textContent = tampil.length === semua.length ? `${semua.length} nama` : `${tampil.length} dari ${semua.length} nama`;

  const wadah = $('daftar');
  // Rebuilding the rows drops the focus, which keyboard users need to continue from the same guest.
  const fokus = /** @type {HTMLElement | null | undefined} */ (document.activeElement?.closest('#daftar li'));
  const posisi = fokus ? [...wadah.children].indexOf(fokus) : -1;
  wadah.replaceChildren(...tampil.map(barisTamu));
  if (fokus) pulihkanFokus(wadah, fokus.dataset.tamu ?? '', posisi);
}

/** @param {'baik' | 'perlu-cek'} jenis @param {string} judul @param {string} rincian @param {string} [menunggu] guest name to confirm */
function tampilkanHasil(jenis, judul, rincian, menunggu = '') {
  $('hasil-pindai').replaceChildren(el('p', { className: jenis }, [el('strong', { text: judul }), el('span', { text: rincian })]));
  namaMenunggu = menunggu;
  tombolTetap.hidden = !menunggu;
}

/** @param {string} nama */
function terima(nama) {
  const lama = cariHadir(bacaCatatan(), nama);
  if (lama) {
    tampilkanHasil('perlu-cek', nama, `Sudah tercatat datang pukul ${jam(lama.waktu)}.`);
    return;
  }
  ubahCatatan((c) => tandaiHadir(c, nama, new Date().toISOString()));
  tampilkanHasil('baik', nama, 'Tercatat hadir. Jumlah orang bisa diubah di daftar tamu.');
}

/** @param {string} isi text of a QR code */
function prosesKode(isi) {
  navigator.vibrate?.(80);
  const tiket = bacaTiket(isi);
  if (!daftar) return;
  if (!tiket) {
    tampilkanHasil('perlu-cek', 'Kode QR tidak dikenal', 'Ini bukan kode check-in dari undangan.');
    return;
  }
  const nama = daftar.tamu.find((n) => kunciTamu(n) === kunciTamu(tiket.nama));
  if (tiket.kode !== daftar.kode) {
    tampilkanHasil('perlu-cek', tiket.nama, 'Kode ini berasal dari undangan dengan nama mempelai yang berbeda.', tiket.nama);
  } else if (!nama && !cariHadir(bacaCatatan(), tiket.nama)) {
    tampilkanHasil('perlu-cek', tiket.nama, 'Nama ini tidak ada di daftar tamu.', tiket.nama);
  } else {
    terima(nama ?? tiket.nama);
  }
}

function pasangKamera() {
  const pemindai = buatPemindai(/** @type {HTMLVideoElement} */ ($('video')), prosesKode);
  /** @param {boolean} buka */
  const tampilkanKamera = (buka) => {
    $('kamera').hidden = !buka;
    $('henti-kamera').hidden = !buka;
    $('mulai-kamera').hidden = buka;
  };
  const tutup = () => {
    pemindai.henti();
    tampilkanKamera(false);
  };
  $('mulai-kamera').addEventListener('click', async () => {
    tampilkanKamera(true);
    $('henti-kamera').focus();
    const galat = await pemindai.mulai();
    if (!galat) return;
    tampilkanKamera(false);
    tampilkanHasil('perlu-cek', 'Kamera tidak terbuka', galat);
    $('mulai-kamera').focus();
  });
  $('henti-kamera').addEventListener('click', () => {
    tutup();
    $('mulai-kamera').focus();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && pemindai.aktif()) tutup();
  });
}

function pasangFoto() {
  const berkas = /** @type {HTMLInputElement} */ ($('berkas-foto'));
  $('pilih-foto').addEventListener('click', () => berkas.click());
  berkas.addEventListener('change', async () => {
    const foto = berkas.files?.[0];
    berkas.value = '';
    if (!foto) return;
    try {
      const isi = await bacaQrBerkas(foto);
      if (isi) prosesKode(isi);
      else tampilkanHasil('perlu-cek', 'Kode QR tidak terbaca', 'Pilih foto yang lebih dekat dan tidak buram, atau cari nama tamu di bawah.');
    } catch {
      tampilkanHasil('perlu-cek', 'Berkas tidak bisa dibuka', 'Pilih berkas gambar seperti JPG atau PNG.');
    }
  });
}

function pasangDaftar() {
  cari.addEventListener('input', tampilkan);
  saring.addEventListener('change', tampilkan);
  tombolTetap.addEventListener('click', () => {
    terima(namaMenunggu);
    $('hasil-pindai').focus();
  });
  $('tambah-luar').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = /** @type {HTMLInputElement} */ ($('nama-luar'));
    const nama = teks(input.value, BATAS.nama);
    if (!nama) return;
    const sudah = cariHadir(bacaCatatan(), nama);
    ubahCatatan((c) => tandaiHadir(c, nama, new Date().toISOString()));
    notifikasi(sudah ? `${nama} sudah tercatat datang pukul ${jam(sudah.waktu)}.` : `${nama} tercatat hadir.`);
    input.value = '';
    input.focus();
  });
  $('unduh-hadir').addEventListener('click', () => {
    const isi = csvHadir(gabungDaftar(daftar?.tamu ?? [], bacaCatatan()));
    unduh('kehadiran-tamu.csv', new Blob([isi], { type: 'text/csv;charset=utf-8' }));
  });
  $('hapus-hadir').addEventListener('click', () => {
    if (window.confirm('Hapus semua catatan kehadiran di perangkat ini? Catatan yang dihapus tidak bisa dikembalikan.')) ubahCatatan(() => []);
  });
  window.addEventListener('storage', (e) => {
    if (!daftar || e.key !== kunciSimpan()) return;
    catatan = bacaCatatan();
    tampilkan();
  });
}

async function mulai() {
  let rusak = false;
  try {
    daftar = await muatDaftar();
    rusak = !daftar && location.hash.startsWith('#g=');
  } catch {
    daftar = null;
    rusak = true;
  }
  $('tanpa-daftar').hidden = Boolean(daftar);
  $('meja').hidden = !daftar;
  if (rusak) $('judul-kosong').textContent = 'Tautan daftar tamu tidak lengkap';
  $('pasangan').textContent = daftar?.pasangan ?? '';
  if (!daftar) return;
  catatan = bacaCatatan();
  tampilkan();
}

pasangKamera();
pasangFoto();
pasangDaftar();
window.addEventListener('hashchange', () => location.reload());
mulai();
