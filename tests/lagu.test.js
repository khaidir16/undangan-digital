import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LAGU, kreditLagu, pilihanLagu, sumberMusik } from '../js/lib/lagu.js';
import { normalizeInvitation } from '../js/lib/schema.js';

const URL_MP3 = 'https://contoh.id/lagu.mp3';

test('setiap lagu bawaan punya berkas audio', () => {
  for (const { id } of LAGU) {
    assert.ok(existsSync(new URL(`../${sumberMusik({ lagu: id, musik: '' })}`, import.meta.url)), id);
  }
});

test('undangan tanpa pilihan lagu memakai lagu bawaan pertama', () => {
  assert.equal(normalizeInvitation({}).lagu, LAGU[0].id);
  assert.equal(normalizeInvitation({ lagu: '../rahasia' }).lagu, LAGU[0].id);
});

test('tautan lama yang hanya berisi URL musik tetap memutar lagu miliknya', () => {
  const inv = normalizeInvitation({ musik: URL_MP3 });
  assert.equal(inv.lagu, 'sendiri');
  assert.equal(sumberMusik(inv), URL_MP3);
});

test('URL musik dibuang dari data bila lagu lain yang dipilih', () => {
  const inv = normalizeInvitation({ lagu: 'gamelan', musik: URL_MP3 });
  assert.equal(inv.musik, '');
  assert.equal(sumberMusik(inv), 'assets/lagu/gamelan.mp3');
});

test('tanpa musik dan lagu sendiri tanpa URL tidak punya sumber audio', () => {
  assert.equal(sumberMusik(normalizeInvitation({ lagu: 'tanpa', musik: URL_MP3 })), '');
  assert.equal(sumberMusik(normalizeInvitation({ lagu: 'sendiri', musik: 'http://tidak-aman.id/a.mp3' })), '');
});

test('pilihan yang sah tidak diubah oleh adanya URL musik', () => {
  assert.equal(pilihanLagu('tanpa', URL_MP3), 'tanpa');
});

test('kredit hanya muncul untuk lagu yang memilikinya', () => {
  assert.match(kreditLagu('clair'), /Clair de Lune.*Laurens Goedhart.*CC BY 3\.0/);
  assert.equal(kreditLagu('suling'), '');
  assert.equal(kreditLagu('sendiri'), '');
});
