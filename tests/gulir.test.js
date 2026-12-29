import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diLuarLayar, jedaBerurutan, masukDariAtas } from '../js/lib/gulir.js';

test('elemen satu wadah muncul berurutan, wadah lain mulai bersamaan', () => {
  assert.deepEqual(jedaBerurutan(['a', 'a', 'b', 'a', 'b']), [0, 90, 0, 180, 90]);
});

test('jeda dibatasi supaya daftar panjang tidak lama kosong', () => {
  assert.equal(Math.max(...jedaBerurutan(Array(50).fill('a'))), 450);
});

test('elemen yang menyentuh tepi layar dianggap di luar, yang terlihat sebagian tidak', () => {
  assert.equal(diLuarLayar({ top: 800, bottom: 900 }, 800), true);
  assert.equal(diLuarLayar({ top: -100, bottom: 0 }, 800), true);
  assert.equal(diLuarLayar({ top: 790, bottom: 900 }, 800), false);
});

test('elemen yang lebih tinggi dari layar tidak dianggap datang dari atas', () => {
  assert.equal(masukDariAtas({ top: -200, bottom: 50 }, 800), true);
  assert.equal(masukDariAtas({ top: -10, bottom: 1500 }, 800), false);
  assert.equal(masukDariAtas({ top: 750, bottom: 900 }, 800), false);
});
