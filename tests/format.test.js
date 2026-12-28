import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTanggal,
  formatJam,
  eventStartMs,
  googleCalendarUrl,
  hitungMundur,
  keadaanAcara,
  rsvpWhatsAppUrl,
  saranWhatsAppUrl,
  JENIS_SARAN,
  isiPesanTamu,
  tautanTamu,
  bacaHash,
  namaPasangan,
  mapsLinkUrl,
} from '../js/lib/format.js';
import { normalizeInvitation } from '../js/lib/schema.js';

test('formatTanggal memakai nama hari dan bulan Indonesia', () => {
  assert.equal(formatTanggal('2027-02-14'), 'Minggu, 14 Februari 2027');
  assert.equal(formatTanggal(''), '');
});

test('formatJam memakai titik dan menulis "selesai" bila jam akhir kosong', () => {
  assert.equal(formatJam({ mulai: '08:00', selesai: '10:30', zona: 'WITA' }), '08.00–10.30 WITA');
  assert.equal(formatJam({ mulai: '19:00', selesai: '', zona: 'WIB' }), '19.00 WIB – selesai');
  assert.equal(formatJam({ mulai: '', selesai: '', zona: 'WIB' }), '');
});

test('eventStartMs menghitung zona waktu Indonesia', () => {
  const wib = eventStartMs({ tanggal: '2027-02-14', mulai: '08:00', zona: 'WIB' });
  const wit = eventStartMs({ tanggal: '2027-02-14', mulai: '08:00', zona: 'WIT' });
  assert.equal(new Date(wib).toISOString(), '2027-02-14T01:00:00.000Z');
  assert.equal(wib - wit, 2 * 3600 * 1000);
  assert.ok(Number.isNaN(eventStartMs({ tanggal: '', mulai: '', zona: 'WIB' })));
});

test('googleCalendarUrl memakai waktu UTC dan durasi 2 jam bila jam akhir kosong', () => {
  const url = new URL(googleCalendarUrl({ tanggal: '2027-02-14', mulai: '19:00', selesai: '', zona: 'WIB', tempat: 'Gedung A', alamat: 'Bandung' }, 'Resepsi'));
  assert.equal(url.hostname, 'calendar.google.com');
  assert.equal(url.searchParams.get('dates'), '20270214T120000Z/20270214T140000Z');
  assert.equal(url.searchParams.get('text'), 'Resepsi');
  assert.equal(url.searchParams.get('location'), 'Gedung A, Bandung');
});

test('googleCalendarUrl memindahkan jam akhir ke hari berikutnya bila acara lewat tengah malam', () => {
  const url = new URL(googleCalendarUrl({ tanggal: '2027-02-14', mulai: '20:00', selesai: '01:00', zona: 'WIB', tempat: '', alamat: '' }, 'Resepsi'));
  assert.equal(url.searchParams.get('dates'), '20270214T130000Z/20270214T180000Z');
});

test('acara tanpa jam menjadi acara sepanjang hari di kalender', () => {
  const url = new URL(googleCalendarUrl({ tanggal: '2027-02-28', mulai: '', selesai: '', zona: 'WIB', tempat: '', alamat: '' }, 'Resepsi'));
  assert.equal(url.searchParams.get('dates'), '20270228/20270301');
});

test('keadaanAcara membedakan menuju, berlangsung, dan lewat', () => {
  const acara = (/** @type {string} */ mulai, /** @type {string} */ selesai) => ({ tanggal: '2027-02-14', mulai, selesai, zona: 'WIB' });
  const pukul = (/** @type {string} */ jam, tanggal = '2027-02-14') => Date.parse(`${tanggal}T${jam}:00+07:00`);
  const daftar = [acara('08:00', '10:00'), acara('11:00', '14:00')];
  assert.deepEqual(keadaanAcara(daftar, pukul('09:00')), { jenis: 'menuju', sampai: pukul('11:00') });
  assert.deepEqual(keadaanAcara(daftar, pukul('12:00')), { jenis: 'berlangsung', sampai: pukul('14:00') });
  assert.equal(keadaanAcara(daftar, pukul('14:00')).jenis, 'lewat');
  assert.equal(keadaanAcara([acara('11:00', '')], pukul('20:00')).jenis, 'berlangsung');
  assert.equal(keadaanAcara([acara('', '')], pukul('20:00')).jenis, 'berlangsung');
  assert.equal(keadaanAcara([acara('', '')], pukul('00:00', '2027-02-15')).jenis, 'lewat');
});

test('hitungMundur memecah selisih waktu dan menandai acara yang sudah lewat', () => {
  const satuHari = 24 * 3600 * 1000;
  assert.deepEqual(hitungMundur(satuHari + 3661000, 0), { hari: 1, jam: 1, menit: 1, detik: 1, lewat: false });
  assert.equal(hitungMundur(0, 5).lewat, true);
});

test('rsvpWhatsAppUrl menyusun pesan konfirmasi', () => {
  const url = new URL(rsvpWhatsAppUrl('6281234567890', { tamu: 'Budi', kehadiran: 'hadir', jumlah: 2, ucapan: 'Selamat!', pasangan: 'Andi & Sari' }));
  assert.equal(url.pathname, '/6281234567890');
  const text = url.searchParams.get('text');
  assert.match(text, /Budi/);
  assert.match(text, /Hadir \(2 orang\)/);
  assert.match(text, /Selamat!/);
});

test('isiPesanTamu mengganti semua penanda', () => {
  const pesan = isiPesanTamu('{tamu}|{tautan}|{pasangan}|{tamu}', { tamu: 'Budi', tautan: 'https://x', pasangan: 'A & B' });
  assert.equal(pesan, 'Budi|https://x|A & B|Budi');
});

test('tautanTamu dan bacaHash saling cocok, termasuk nama dengan simbol', () => {
  const link = tautanTamu('https://contoh.id/undangan.html', 'zABC_-', 'Bpk. Budi & Keluarga');
  const parsed = bacaHash(new URL(link).hash);
  assert.equal(parsed.data, 'zABC_-');
  assert.equal(parsed.tamu, 'Bpk. Budi & Keluarga');
});

test('namaPasangan mengikuti urutan dan memakai nama panggilan bila ada', () => {
  const inv = normalizeInvitation({ pria: { nama: 'Andi Pratama' }, wanita: { nama: 'Sari Lestari', panggilan: 'Sari' } });
  assert.equal(namaPasangan(inv), 'Andi & Sari');
  assert.equal(namaPasangan({ ...inv, urutan: 'wanita-pria' }), 'Sari & Andi');
});

test('mapsLinkUrl memakai tautan peta bila ada, jika tidak mencari alamat', () => {
  assert.equal(mapsLinkUrl({ peta: 'https://maps.app.goo.gl/abc', tempat: '', alamat: '' }), 'https://maps.app.goo.gl/abc');
  const url = new URL(mapsLinkUrl({ peta: '', tempat: 'Gedung A', alamat: 'Bandung' }));
  assert.equal(url.searchParams.get('query'), 'Gedung A, Bandung');
});

test('saranWhatsAppUrl menyusun pesan masukan dan melewati nama yang kosong', () => {
  const url = new URL(saranWhatsAppUrl('6281234567890', { jenis: 'masalah', nama: '  ', isi: '  Tombol salin tidak jalan di iPhone.\nTolong dicek.  ' }));
  assert.equal(url.origin + url.pathname, 'https://wa.me/6281234567890');
  assert.equal(
    url.searchParams.get('text'),
    'Halo Khaidir, saya punya masukan untuk Undangan Digital Gratis.\n\nJenis: Laporkan masalah\n\nTombol salin tidak jalan di iPhone.\nTolong dicek.',
  );
});

test('saranWhatsAppUrl mencantumkan nama dan memakai jenis "Lainnya" untuk nilai asing', () => {
  const teks = new URL(saranWhatsAppUrl('62811', { jenis: 'x', nama: 'Rina', isi: 'Tambah template Bugis & Toraja?' })).searchParams.get('text');
  assert.match(teks ?? '', /^Halo Khaidir, saya Rina, punya masukan/);
  assert.match(teks ?? '', /Jenis: Lainnya/);
  assert.match(teks ?? '', /Bugis & Toraja\?$/);
  assert.ok(Object.keys(JENIS_SARAN).includes('fitur'));
});
