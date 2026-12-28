import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeData, decodeData, MAX_DECODED_BYTES } from '../js/lib/codec.js';

test('data kembali utuh setelah encode lalu decode, termasuk emoji dan huruf non-Latin', async () => {
  const data = { pria: { nama: 'Andi Pratama 💍' }, kutipan: 'Baris satu\nبسم الله', angka: [1, 2, 3] };
  const encoded = await encodeData(data);
  assert.match(encoded, /^[zp][A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeData(encoded), data);
});

test('hasil encode lebih pendek dari JSON mentah untuk data yang berulang', async () => {
  const data = { teks: 'Undangan pernikahan '.repeat(40) };
  const encoded = await encodeData(data);
  assert.ok(encoded.length < JSON.stringify(data).length / 3);
});

test('tautan rusak atau asing ditolak dengan pesan yang jelas', async () => {
  for (const bad of ['', 'x', 'qabc', 'z$$$', 'zAAAA', null, 123]) {
    await assert.rejects(decodeData(bad), /tidak valid|rusak/, `input ${String(bad)}`);
  }
});

test('data hasil dekompresi yang terlalu besar ditolak', async () => {
  const encoded = await encodeData({ isi: 'a'.repeat(MAX_DECODED_BYTES + 10) });
  await assert.rejects(decodeData(encoded), /terlalu besar/);
});
