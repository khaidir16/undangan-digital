import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeInvitation, publishErrors, safeUrl, normalizeWhatsApp, BATAS } from '../js/lib/schema.js';

test('input bukan objek menghasilkan undangan kosong dengan nilai bawaan', () => {
  const inv = normalizeInvitation('bukan objek');
  assert.equal(inv.tema, 'klasik');
  assert.equal(inv.agama, 'umum');
  assert.equal(inv.pria.nama, '');
  assert.deepEqual(inv.acara, []);
});

test('semua ID template dari registri diterima', () => {
  for (const tema of ['minimal', 'bunga', 'navy-emas', 'rose-quartz']) {
    assert.equal(normalizeInvitation({ tema }).tema, tema);
  }
});

test('pilihan di luar daftar diganti nilai bawaan', () => {
  const inv = normalizeInvitation({ tema: '<script>', agama: 'lain', urutan: 'x', acara: [{ zona: 'GMT' }] });
  assert.equal(inv.tema, 'klasik');
  assert.equal(inv.agama, 'umum');
  assert.equal(inv.urutan, 'pria-wanita');
  assert.equal(inv.acara[0].zona, 'WIB');
});

test('teks dipangkas sesuai batas tanpa memotong emoji di tengah', () => {
  const inv = normalizeInvitation({ pria: { nama: '😀'.repeat(BATAS.nama + 5) } });
  assert.equal(Array.from(inv.pria.nama).length, BATAS.nama);
  assert.equal(inv.pria.nama, '😀'.repeat(BATAS.nama));
});

test('baris baru hanya dipertahankan di kolom multi-baris', () => {
  const inv = normalizeInvitation({ pria: { nama: 'Andi\nPratama' }, kutipan: 'a\nb', acara: [{ alamat: 'Jl. Mawar\nBandung' }] });
  assert.equal(inv.pria.nama, 'Andi Pratama');
  assert.equal(inv.kutipan, 'a\nb');
  assert.equal(inv.acara[0].alamat, 'Jl. Mawar\nBandung');
});

test('daftar acara dan amplop dibatasi jumlahnya', () => {
  const inv = normalizeInvitation({ acara: Array(10).fill({}), amplop: Array(10).fill({}) });
  assert.equal(inv.acara.length, BATAS.acara);
  assert.equal(inv.amplop.length, BATAS.amplop);
});

test('tanggal dan jam yang tidak valid dikosongkan', () => {
  const inv = normalizeInvitation({ acara: [{ tanggal: '2027-02-30', mulai: '25:00', selesai: '10:30' }] });
  assert.equal(inv.acara[0].tanggal, '');
  assert.equal(inv.acara[0].mulai, '');
  assert.equal(inv.acara[0].selesai, '10:30');
});

test('safeUrl hanya menerima https', () => {
  assert.equal(safeUrl('https://contoh.id/foto.jpg'), 'https://contoh.id/foto.jpg');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('http://contoh.id'), '');
  assert.equal(safeUrl('data:text/html,hai'), '');
  assert.equal(safeUrl('bukan url'), '');
  assert.equal(safeUrl(`https://contoh.id/${'a'.repeat(BATAS.url)}`), '');
});

test('nomor WhatsApp dinormalkan ke format 62', () => {
  assert.equal(normalizeWhatsApp('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWhatsApp('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWhatsApp('81234567890'), '6281234567890');
  assert.equal(normalizeWhatsApp('12345'), '');
  assert.equal(normalizeWhatsApp('+81 90 1234 5678'), '');
  assert.equal(normalizeWhatsApp('+62 (0)812 3456 7890'), '6281234567890');
});

test('publishErrors meminta nama kedua mempelai dan satu acara bertanggal', () => {
  assert.equal(publishErrors(normalizeInvitation({})).length, 3);
  const lengkap = normalizeInvitation({
    pria: { panggilan: 'Andi' },
    wanita: { nama: 'Sari Lestari' },
    acara: [{ tanggal: '2027-02-14' }],
  });
  assert.deepEqual(publishErrors(lengkap), []);
});

test('pilihan font dinormalkan: nama asing dikosongkan, nama terdaftar dipertahankan', () => {
  assert.deepEqual(normalizeInvitation({}).font, { nama: '', judul: '', badan: '' });
  const inv = normalizeInvitation({ font: { nama: 'Allura', judul: 'x"; }', badan: 42 } });
  assert.deepEqual(inv.font, { nama: 'Allura', judul: '', badan: '' });
});
