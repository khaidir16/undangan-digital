import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { encodeData, decodeData, MAX_DECODED_BYTES, MAX_ENCODED_LENGTH } from '../js/lib/codec.js';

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
  const mentah = JSON.stringify({ isi: 'a'.repeat(MAX_DECODED_BYTES + 10) });
  await assert.rejects(decodeData(`z${deflateRawSync(mentah).toString('base64url')}`), /terlalu besar/);
});

test('tautan yang tidak akan bisa dibuka ditolak saat dibuat', async () => {
  await assert.rejects(encodeData({ isi: 'a'.repeat(MAX_DECODED_BYTES + 10) }), /terlalu panjang/);
  await assert.rejects(encodeData({ isi: randomBytes(MAX_ENCODED_LENGTH).toString('base64') }), /terlalu panjang/);
});
