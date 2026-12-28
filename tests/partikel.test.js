import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buatPartikel, jenisPartikel } from '../js/lib/partikel.js';
import { KATEGORI } from '../js/lib/templat.js';

test('jenis partikel mengikuti kategori template', () => {
  assert.equal(jenisPartikel('Floral'), 'kelopak');
  assert.equal(jenisPartikel('Rustic & Boho'), 'daun');
  assert.equal(jenisPartikel('Islami'), 'kilau');
  for (const kategori of KATEGORI) assert.match(jenisPartikel(kategori), /^(kelopak|daun|kilau)$/);
});

test('partikel tersebar di seluruh lebar layar dan berhenti dalam 16 detik', () => {
  for (const acak of [() => 0, () => 0.5, () => 0.999]) {
    const daftar = buatPartikel(20, acak);
    assert.equal(daftar.length, 20);
    assert.ok(daftar[0].kiri < 10 && daftar[19].kiri > 90);
    for (const p of daftar) {
      assert.ok(p.kiri >= 0 && p.kiri <= 100);
      assert.ok(p.tunda + p.durasi <= 16);
    }
  }
});
