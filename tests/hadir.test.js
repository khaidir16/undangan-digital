import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bacaDaftarTamu, batalkanHadir, csvHadir, gabungDaftar, normalisasiHadir, tandaiHadir, ubahJumlah,
} from '../js/lib/hadir.js';

const PAGI = '2027-02-26T03:15:00.000Z';
const SIANG = '2027-02-26T05:00:00.000Z';

test('tandaiHadir mempertahankan jam datang pertama', () => {
  const sekali = tandaiHadir([], 'Budi', PAGI);
  assert.deepEqual(tandaiHadir(sekali, 'BUDI', SIANG), [{ nama: 'Budi', waktu: PAGI, jumlah: 1 }]);
});

test('gabungDaftar menaruh tamu di luar daftar setelah tamu undangan', () => {
  const catatan = tandaiHadir(tandaiHadir([], 'Tetangga', PAGI), 'rina', SIANG);
  const baris = gabungDaftar(['Budi', 'Rina'], catatan);
  assert.deepEqual(baris.map((b) => [b.nama, Boolean(b.hadir), b.luar]), [
    ['Budi', false, false], ['Rina', true, false], ['Tetangga', true, true],
  ]);
  assert.equal(gabungDaftar(['Budi'], batalkanHadir(catatan, 'TETANGGA')).some((b) => b.nama === 'Tetangga'), false);
});

test('ubahJumlah membatasi 1 sampai 20 orang', () => {
  const catatan = tandaiHadir([], 'Budi', PAGI);
  assert.deepEqual([3, 0, 99, 'x'].map((n) => ubahJumlah(catatan, 'budi', n)[0].jumlah), [3, 1, 20, 1]);
});

test('normalisasiHadir membuang catatan yang rusak', () => {
  const rusak = [null, 'x', { nama: '', waktu: PAGI }, { nama: 'A', waktu: 'kemarin' }, { nama: 'B', waktu: PAGI, jumlah: 2 }, { nama: 'b', waktu: PAGI }];
  assert.deepEqual(normalisasiHadir(rusak), [{ nama: 'B', waktu: PAGI, jumlah: 2 }]);
  assert.deepEqual(normalisasiHadir({}), []);
});

test('bacaDaftarTamu membaca tautan penerima tamu dan menolak data lain', () => {
  assert.deepEqual(
    bacaDaftarTamu({ pasangan: 'Andi & Sari', kode: '0abc123', tamu: ['Budi', 'budi', 5, '', 'Rina'] }),
    { pasangan: 'Andi & Sari', kode: '0abc123', tamu: ['Budi', 'Rina'] },
  );
  assert.equal(bacaDaftarTamu({ tamu: ['Budi'] }), null);
  assert.equal(bacaDaftarTamu(null), null);
});

test('csvHadir memuat tamu yang hadir dan yang belum', () => {
  const isi = csvHadir(gabungDaftar(['Budi'], tandaiHadir([], 'Rina', PAGI)));
  assert.match(isi, /Budi,belum hadir,,,\r\n/);
  assert.match(isi, /Rina,hadir,\d\d\.\d\d,1,di luar daftar/);
});
