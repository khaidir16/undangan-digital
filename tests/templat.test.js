import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLAT, KATEGORI, ORNAMEN, SUDUT, POLA, SAMPUL, FONT, JENIS_FONT,
  cariTemplat, denganFont, tokenWarna, rasioKontras, urlFont, variabelCss,
} from '../js/lib/templat.js';

const HEX = /^#[0-9a-f]{6}$/;

test('registri berisi 50 template dengan ID unik', () => {
  assert.equal(TEMPLAT.length, 50);
  assert.equal(new Set(TEMPLAT.map((t) => t.id)).size, 50);
  for (const t of TEMPLAT) assert.match(t.id, /^[a-z0-9-]+$/);
});

test('ID lama tetap ada supaya tautan yang sudah dibagikan tetap tampil', () => {
  for (const id of ['klasik', 'minimal', 'bunga']) assert.equal(cariTemplat(id).id, id);
});

test('ID tidak dikenal kembali ke template klasik', () => {
  assert.equal(cariTemplat('tidak-ada').id, 'klasik');
  assert.equal(cariTemplat(undefined).id, 'klasik');
});

test('setiap kategori punya template, dan setiap field memakai nilai yang dikenal', () => {
  for (const k of KATEGORI) assert.ok(TEMPLAT.some((t) => t.kategori === k), k);
  for (const t of TEMPLAT) {
    const w = t.warna;
    for (const warna of [w.latar, w.kartu, w.teks, w.aksen, ...w.sampul, w.sampulTeks]) assert.match(warna, HEX, t.id);
    assert.ok(ORNAMEN.includes(t.ornamen), `${t.id} ornamen`);
    assert.ok(SUDUT.includes(t.sudut), `${t.id} sudut`);
    assert.ok(POLA.includes(t.pola), `${t.id} pola`);
    assert.ok(SAMPUL.includes(t.sampul), `${t.id} sampul`);
    for (const f of [t.font.nama, t.font.judul, t.font.badan]) assert.ok(FONT[f], `${t.id} font ${f}`);
  }
});

test('warna setiap template memenuhi kontras WCAG', () => {
  for (const t of TEMPLAT) {
    const w = tokenWarna(t);
    const cek = (/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ min, /** @type {string} */ ket) => {
      const r = rasioKontras(a, b);
      assert.ok(r >= min, `${t.id}: ${ket} ${r.toFixed(2)} < ${min}`);
    };
    for (const bidang of [w.latar, w.kartu]) {
      cek(w.teks, bidang, 4.5, 'teks');
      cek(w.lembut, bidang, 4.5, 'teks lembut');
      cek(w.aksen, bidang, 3, 'aksen');
    }
    cek(w.aksenTeks, w.aksen, 4.5, 'teks tombol');
    cek(w.sampulTeks, w.sampul1, 4.5, 'teks sampul (warna 1)');
    cek(w.sampulTeks, w.sampul2, 4.5, 'teks sampul (warna 2)');
    cek(w.sampulTombolTeks, w.sampulTeks, 4.5, 'teks tombol sampul');
  }
});

test('rasio kontras hitam dan putih adalah 21', () => {
  assert.equal(Math.round(rasioKontras('#000000', '#ffffff')), 21);
});

test('urlFont menggabungkan keluarga tanpa duplikat dan mengabaikan nama asing', () => {
  const url = urlFont(['Great Vibes', 'Lato', 'Great Vibes', 'Comic Sans']);
  assert.equal(url, 'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Lato:wght@300;400;700&display=swap');
});

test('variabelCss menandai nama miring dan memberi font cadangan', () => {
  const v = variabelCss(cariTemplat('minimal'));
  assert.equal(v['--gaya-nama'], 'italic');
  assert.match(v['--font-nama'], /^"Cormorant Garamond", Georgia/);
  assert.equal(variabelCss(cariTemplat('klasik'))['--gaya-nama'], 'normal');
});

test('registri font berisi minimal 80 keluarga dengan kueri yang cocok dengan namanya', () => {
  const nama = Object.keys(FONT);
  assert.ok(nama.length >= 80, `hanya ${nama.length} font`);
  for (const [n, f] of Object.entries(FONT)) {
    assert.equal(f.q.split(':')[0].replace(/\+/g, ' '), n);
    assert.ok(JENIS_FONT.includes(f.jenis), `${n} jenis ${f.jenis}`);
  }
});

test('urlFont dengan teks meminta subset huruf yang dikodekan', () => {
  const url = urlFont(['Allura'], 'Aa &');
  assert.equal(url, 'https://fonts.googleapis.com/css2?family=Allura&display=swap&text=Aa%20%26');
});

test('denganFont hanya mengganti font yang diisi dan tidak mengubah template asal', () => {
  const asal = cariTemplat('minimal');
  const baru = denganFont(asal, { nama: 'Allura', judul: '', badan: 'Lato' });
  assert.deepEqual(baru.font, { nama: 'Allura', judul: asal.font.judul, badan: 'Lato', namaMiring: false });
  assert.equal(asal.font.nama, 'Cormorant Garamond');
  assert.equal(asal.font.namaMiring, true);
  assert.equal(baru.id, asal.id);
});

test('denganFont mengabaikan nama font asing dan mempertahankan gaya miring bawaan', () => {
  const asal = cariTemplat('minimal');
  assert.deepEqual(denganFont(asal, { nama: 'Comic Sans', judul: '', badan: '' }).font, asal.font);
  assert.equal(denganFont(asal, undefined), asal);
});
