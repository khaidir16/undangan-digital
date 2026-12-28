import { LAGU_BAWAAN } from './lib/lagu.js';

const HARI_MENUJU_ACARA = 60;

// Absolute, because gallery photos must be https links that work on any device.
const FOLDER_FOTO = 'https://khaidir16.github.io/undangan-digital/assets/contoh/';
const FOTO_CONTOH = ['buket-merah-muda.jpg', 'cincin-emas.jpg', 'buket-putih.jpg', 'cincin-kayu.jpg'];

/** @param {number} hari */
function tanggalDariSekarang(hari) {
  const d = new Date(Date.now() + hari * 86_400_000);
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const TAMU_CONTOH = 'Bapak Budi Santoso & Keluarga\nIbu Rina, 0812 3456 7890\nTeman-teman Kantor';

/** Example invitation for people who want to look around first. */
export function undanganContoh() {
  const tanggal = tanggalDariSekarang(HARI_MENUJU_ACARA);
  return {
    tema: 'klasik',
    agama: 'islam',
    bahasa: 'id',
    lagu: LAGU_BAWAAN,
    urutan: 'pria-wanita',
    pria: { nama: 'Andi Pratama, S.Kom.', panggilan: 'Andi', ortu: 'Bapak Hendra & Ibu Ratna' },
    wanita: { nama: 'Sari Lestari, S.Pd.', panggilan: 'Sari', ortu: 'Bapak Sutrisno & Ibu Wulandari' },
    kutipan:
      'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.\n(Ar-Rum: 21)',
    kisah: [
      { judul: 'Pertama bertemu', waktu: 'Agustus 2019', cerita: 'Kami duduk bersebelahan di kelas pertama semester itu dan pulang naik angkot yang sama.' },
      { judul: 'Lamaran', waktu: 'Januari 2024', cerita: 'Kedua keluarga bertemu di rumah Sari di Bandung.' },
    ],
    acara: [
      { judul: 'Akad Nikah', tanggal, mulai: '08:00', selesai: '10:00', zona: 'WIB', tempat: 'Masjid Pusdai', alamat: 'Jl. Diponegoro No. 63, Bandung' },
      { judul: 'Resepsi', tanggal, mulai: '11:00', selesai: '14:00', zona: 'WIB', tempat: 'Gedung Sate', alamat: 'Jl. Diponegoro No. 22, Bandung' },
    ],
    galeri: FOTO_CONTOH.map((nama) => FOLDER_FOTO + nama),
    busana: 'Batik atau kebaya dengan warna berikut.',
    warna: [{ hex: '#6e2b2b' }, { hex: '#c9a24b' }, { hex: '#efe3cf' }],
    turut: 'Keluarga besar Bapak Hendra\nKeluarga besar Bapak Sutrisno',
    amplop: [{ bank: 'BCA', nomor: '1234567890', atasNama: 'Sari Lestari' }],
    kado: { nama: 'Sari Lestari', hp: '0812 3456 7890', alamat: 'Jl. Melati No. 10, Bandung 40115' },
    tiket: 'ya',
  };
}
