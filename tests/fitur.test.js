import assert from 'node:assert/strict';
import test from 'node:test';

import { bacaCadangan, buatCadangan, normalisasiDraf } from '../js/lib/cadangan.js';
import { kamus, salam } from '../js/lib/bahasa.js';
import { formatJam, formatTanggal, rsvpWhatsAppUrl } from '../js/lib/format.js';
import { buatIcs } from '../js/lib/kalender.js';
import { matriksQr } from '../js/lib/qr.js';
import { bacaQris, crc16 } from '../js/lib/qris.js';
import { daftarFoto, namaInstagram, normalizeInvitation, ringkas } from '../js/lib/schema.js';
import { MAKS_TAMU, barisDilewati, buatCsv, nomorTamu, uraiTamu } from '../js/lib/tamu.js';
import { bacaTiket, isiTiket, kodeUndangan } from '../js/lib/tiket.js';

const tag = (/** @type {string} */ id, /** @type {string} */ v) => id + String(v.length).padStart(2, '0') + v;
const isiQris = `${tag('00', '01')}${tag('01', '11')}${tag('52', '0000')}${tag('53', '360')}${tag('58', 'ID')}${tag('59', 'BAGAS DAN LARAS')}${tag('60', 'YOGYAKARTA')}6304`;
const QRIS = isiQris + crc16(isiQris);

const ACARA = { nama: 'Resepsi', tanggal: '2027-02-14', mulai: '19:00', selesai: '01:00', zona: 'WIB', tempat: 'Aula; Utama, Lt. 2', alamat: 'Jl. Melati 1\nSleman', maps: '' };

test('crc16 sesuai nilai uji baku CCITT-FALSE', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('bacaQris menerima QRIS yang sah dan membaca nama merchant', () => {
  assert.deepEqual(bacaQris(` ${QRIS}\n`), { teks: QRIS, nama: 'BAGAS DAN LARAS', kota: 'YOGYAKARTA' });
});

test('bacaQris menolak teks yang berubah satu huruf, tautan, dan nilai bukan teks', () => {
  assert.equal(bacaQris(QRIS.replace('BAGAS', 'BAGUS')), null);
  assert.equal(bacaQris('https://contoh.com'), null);
  assert.equal(bacaQris(null), null);
});

test('namaInstagram menerima nama, @nama, dan tautan profil', () => {
  for (const v of ['laras.ayu', '@laras.ayu', 'https://www.instagram.com/laras.ayu/?hl=id', 'instagram.com/laras.ayu']) {
    assert.equal(namaInstagram(v), 'laras.ayu', v);
  }
  assert.equal(namaInstagram('nama salah'), '');
  assert.equal(namaInstagram('javascript:alert(1)'), '');
});

test('daftarFoto membuang tautan tidak aman dan ganda serta membatasi jumlah', () => {
  assert.deepEqual(daftarFoto('https://a.id/1.jpg\n\njavascript:alert(1)\nhttps://a.id/1.jpg\nhttps://a.id/2.jpg'), ['https://a.id/1.jpg', 'https://a.id/2.jpg']);
  assert.equal(daftarFoto(Array.from({ length: 30 }, (_, i) => `https://a.id/${i}.jpg`)).length, 10);
  assert.deepEqual(daftarFoto({}), []);
});

test('normalizeInvitation menyaring isian baru dan memberi nilai bawaan', () => {
  const inv = normalizeInvitation({
    bahasa: 'fr',
    warna: [{ hex: '#AABBCC' }, { hex: 'red;}' }],
    kisah: [{ judul: 'Bertemu', waktu: '2019', cerita: 'Di kampus' }, {}],
    qris: 'bukan qris',
    tiket: 'on',
    siaran: 'http://tidak-aman.id',
  });
  assert.equal(inv.bahasa, 'id');
  assert.deepEqual(inv.warna, [{ hex: '#aabbcc' }]);
  assert.equal(inv.kisah.length, 1);
  assert.equal(inv.qris, '');
  assert.equal(inv.tiket, '');
  assert.deepEqual(inv.kado, { nama: '', hp: '', alamat: '' });
  assert.equal(normalizeInvitation({ tiket: 'ya', qris: QRIS }).qris, QRIS);
});

test('ringkas membuang isian kosong tanpa mengubah hasil normalisasi', () => {
  const inv = normalizeInvitation({ pria: { panggilan: 'Bagas' }, galeri: ['https://a.id/1.jpg'], tiket: 'ya' });
  const kecil = ringkas(inv);
  assert.equal('kado' in kecil, false);
  assert.equal('ortu' in kecil.pria, false);
  assert.deepEqual(normalizeInvitation(kecil), inv);
});

test('formatTanggal, formatJam, salam, dan RSVP tersedia dalam bahasa Inggris', () => {
  assert.equal(formatTanggal('2027-02-14', 'en'), 'Sunday, 14 February 2027');
  assert.equal(formatJam({ mulai: '19:00', selesai: '', zona: 'WIB' }, 'en'), '19:00 WIB onwards');
  assert.notEqual(salam('en', 'islam').pembuka, salam('id', 'islam').pembuka);
  assert.equal(salam('id', 'tidak-ada'), salam('id', 'umum'));
  const url = rsvpWhatsAppUrl('62812345678', { tamu: 'Ann', kehadiran: 'hadir', jumlah: 2, ucapan: '', pasangan: 'A & B', bahasa: 'en' });
  assert.match(new URL(url).searchParams.get('text') ?? '', /Attendance: Attending \(2 guest\(s\)\)/);
});

test('kedua bahasa memiliki kunci teks yang sama', () => {
  assert.deepEqual(Object.keys(kamus('en')), Object.keys(kamus('id')));
});

test('buatIcs memakai waktu UTC, melewati tengah malam, dan melindungi tanda khusus', () => {
  const ics = buatIcs(ACARA, 'Resepsi Bagas & Laras dengan judul panjang sekali supaya baris harus dilipat é', 0);
  assert.match(ics, /DTSTART:20270214T120000Z\r\nDTEND:20270214T180000Z/);
  assert.match(ics.replace(/\r\n /g, ''), /LOCATION:Aula\\; Utama\\, Lt\. 2/);
  for (const baris of ics.split('\r\n')) assert.ok(new TextEncoder().encode(baris).length <= 75, baris);
});

test('buatIcs menulis acara tanpa jam sebagai acara sepanjang hari', () => {
  assert.match(buatIcs({ ...ACARA, mulai: '', selesai: '' }, 'Resepsi', 0), /DTSTART;VALUE=DATE:20270214\r\nDTEND;VALUE=DATE:20270215/);
});

test('uraiTamu memisahkan nomor tanpa memotong gelar', () => {
  assert.deepEqual(uraiTamu('Andi, S.Kom.\nBudi, 0812-3456-7890\nCici | +65 9123 4567\nDodi, 12345678\n1\tEka Putri\t081234567891\nandi, s.kom.'), [
    { nama: 'Andi, S.Kom.', hp: '', hpSalah: false },
    { nama: 'Budi', hp: '6281234567890', hpSalah: false },
    { nama: 'Cici', hp: '6591234567', hpSalah: false },
    { nama: 'Dodi', hp: '', hpSalah: true },
    { nama: 'Eka Putri', hp: '6281234567891', hpSalah: false },
  ]);
});

test('uraiTamu mempertahankan keterangan angka yang pendek', () => {
  assert.equal(uraiTamu('Keluarga RT 05')[0].nama, 'Keluarga RT 05');
  for (const nama of ['Angkatan 2010', 'Angkatan 1998 - 2001', 'Angkatan 80 - 1985']) {
    assert.deepEqual(uraiTamu(nama), [{ nama, hp: '', hpSalah: false }]);
  }
  assert.deepEqual(uraiTamu('Kelas 2019 0812 3456 7890'), [{ nama: 'Kelas 2019', hp: '6281234567890', hpSalah: false }]);
});

test('barisDilewati menghitung nama kembar dan tamu yang melebihi batas', () => {
  assert.equal(barisDilewati('Budi\n\nbudi\nCici'), 1);
  assert.equal(barisDilewati(Array.from({ length: MAKS_TAMU + 3 }, (_, i) => `Tamu ${i}`).join('\n')), 3);
});

test('nomorTamu menerima +62 (0) dan menolak nomor luar negeri tanpa +', () => {
  assert.equal(nomorTamu('+62 (0)812 3456 7890'), '6281234567890');
  assert.equal(nomorTamu('6591234567'), '');
  assert.equal(nomorTamu('+81 90 1234 5678'), '819012345678');
  assert.equal(nomorTamu('+852 9123 4567'), '85291234567');
});

test('buatCsv mengutip koma dan mematikan rumus', () => {
  assert.equal(buatCsv([['Andi, S.Kom.', 2], ['=1+1', 'a"b'], ['Budi; Rina', 1]]), '\uFEFF"Andi, S.Kom.",2\r\n\'=1+1,"a""b"\r\n"Budi; Rina",1\r\n');
});

test('tiket terbaca kembali dan kodenya tidak berubah ketika tanggal berubah', () => {
  const inv = normalizeInvitation({ pria: { nama: 'Bagas' }, wanita: { nama: 'Laras' } });
  const kode = kodeUndangan(inv);
  assert.equal(kode, kodeUndangan(normalizeInvitation({ ...inv, acara: [ACARA] })));
  assert.notEqual(kode, kodeUndangan(normalizeInvitation({ pria: { nama: 'Bagas' }, wanita: { nama: 'Rara' } })));
  assert.deepEqual(bacaTiket(isiTiket(kode, 'Budi: & Istri')), { kode, nama: 'Budi: & Istri' });
  assert.equal(bacaTiket('https://contoh.com'), null);
});

test('cadangan dapat dipulihkan dan berkas asing ditolak', () => {
  const draf = normalisasiDraf({ undangan: { pria: { panggilan: 'Bagas' }, qris: QRIS }, tamu: 'Budi\nCici', template: 'Halo {nama}', terkirim: ['Budi', 7] });
  assert.deepEqual(draf.terkirim, ['budi']);
  assert.deepEqual(bacaCadangan(buatCadangan(draf, '2027-01-01T00:00:00Z')), draf);
  assert.equal(bacaCadangan('{"undangan":{}}'), null);
  assert.equal(bacaCadangan('bukan json'), null);
});

test('kode QR terbaca kembali termasuk nama di luar Latin-1', async () => {
  const g = /** @type {any} */ (globalThis);
  g.self ??= g;
  await import('../js/vendor/jsQR.js');
  const text = 'undangan:0abc123:Dewi é 李 Ḥasan';
  const m = matriksQr(text);
  assert.ok(m);
  const skala = 4;
  const lebar = (m.ukuran + 8) * skala;
  const data = new Uint8ClampedArray(lebar * lebar * 4).fill(255);
  for (let y = 0; y < lebar; y += 1) {
    for (let x = 0; x < lebar; x += 1) {
      const [b, k] = [Math.floor(y / skala) - 4, Math.floor(x / skala) - 4];
      if (b >= 0 && k >= 0 && b < m.ukuran && k < m.ukuran && m.gelap(b, k)) data.fill(0, (y * lebar + x) * 4, (y * lebar + x) * 4 + 3);
    }
  }
  assert.equal(g.jsQR(data, lebar, lebar)?.data, text);
  assert.equal(matriksQr('x'.repeat(4000), 'L'), null);
});
