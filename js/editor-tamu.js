import { BASIS_TAMU, BASIS_UNDANGAN } from './lib/alamat.js';
import { encodeData } from './lib/codec.js';
import { el, notifikasi, salinDanBeriTahu, unduh } from './lib/dom.js';
import { PESAN_TAMU_BAWAAN, PESAN_TAMU_INGGRIS, isiPesanTamu, namaPasangan, tautanTamu } from './lib/format.js';
import { MAKS_TAMU, barisDilewati, buatCsv, kunciTamu, uraiTamu } from './lib/tamu.js';
import { kodeUndangan } from './lib/tiket.js';

/** @typedef {import('./lib/tamu.js').Tamu} Tamu */
/** @typedef {{ encoded: string, inv: import('./lib/schema.js').Invitation | null, errors: string[] }} Hasil */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const inputTamu = /** @type {HTMLTextAreaElement} */ ($('daftar-nama-tamu'));
const inputPesan = /** @type {HTMLTextAreaElement} */ ($('template-pesan'));
const saring = /** @type {HTMLInputElement} */ ($('saring-terkirim'));

/** @type {Hasil} */
let hasil = { encoded: '', inv: null, errors: [] };
/** @type {ReadonlySet<string>} */
let terkirim = new Set();

const pesanBawaan = (/** @type {string | undefined} */ bahasa) => (bahasa === 'en' ? PESAN_TAMU_INGGRIS : PESAN_TAMU_BAWAAN);

export const daftarTamu = () => uraiTamu(inputTamu.value);

/** Guest part of the draft. */
export function bacaTamu() {
  return { tamu: inputTamu.value, template: inputPesan.value, terkirim: [...terkirim] };
}

/** @param {{ tamu?: unknown, template?: unknown, terkirim?: unknown }} draf */
export function isiTamu(draf) {
  inputTamu.value = typeof draf.tamu === 'string' ? draf.tamu : '';
  inputPesan.value = typeof draf.template === 'string' && draf.template ? draf.template : PESAN_TAMU_BAWAAN;
  terkirim = new Set(Array.isArray(draf.terkirim) ? draf.terkirim.filter((x) => typeof x === 'string') : []);
}

function kabari() {
  inputTamu.dispatchEvent(new Event('input'));
}

/** @param {string} nama @param {boolean} sudah */
function tandaiTerkirim(nama, sudah) {
  const kunci = kunciTamu(nama);
  terkirim = new Set(sudah ? [...terkirim, kunci] : [...terkirim].filter((k) => k !== kunci));
  kabari();
}

/** @param {string} nama */
function pesanUntuk(nama) {
  const tautan = tautanTamu(BASIS_UNDANGAN, hasil.encoded, nama);
  const pasangan = hasil.inv ? namaPasangan(hasil.inv) : '';
  const template = inputPesan.value || pesanBawaan(hasil.inv?.bahasa);
  return { tautan, pesan: isiPesanTamu(template, { tamu: nama, tautan, pasangan }) };
}

/** @param {Tamu} tamu */
function barisTamu({ nama, hp, hpSalah }) {
  const { tautan, pesan } = pesanUntuk(nama);
  const centang = /** @type {HTMLInputElement} */ (el('input', { attrs: { type: 'checkbox', 'aria-label': `Undangan untuk ${nama} sudah dikirim` } }));
  centang.checked = terkirim.has(kunciTamu(nama));
  centang.addEventListener('change', () => tandaiTerkirim(nama, centang.checked));
  const salinTautan = el('button', { className: 'tombol tombol-kecil', text: 'Salin tautan', attrs: { type: 'button' } });
  salinTautan.addEventListener('click', () => salinDanBeriTahu(tautan, `Tautan untuk ${nama} tersalin.`));
  const salinPesan = el('button', { className: 'tombol tombol-kecil tombol-kedua', text: 'Salin pesan', attrs: { type: 'button' } });
  salinPesan.addEventListener('click', () => salinDanBeriTahu(pesan, `Pesan untuk ${nama} tersalin.`));
  const kirim = el('a', {
    className: 'tombol tombol-kecil tombol-wa',
    text: 'Kirim WA',
    attrs: { href: `https://wa.me/${hp}?text=${encodeURIComponent(pesan)}`, target: '_blank', rel: 'noopener noreferrer' },
  });
  // The row is rebuilt after marking, so wait until the browser has followed the link.
  kirim.addEventListener('click', () => window.setTimeout(() => tandaiTerkirim(nama, true), 0));
  const nomor = hp ? `+${hp}` : 'Nomor WhatsApp tidak valid, pilih kontak di WhatsApp.';
  return el('li', { className: centang.checked ? 'terkirim' : '' }, [
    el('label', { className: 'identitas' }, [
      centang,
      el('span', {}, [
        el('span', { className: 'nama', text: nama }),
        ...(hp || hpSalah ? [el('span', { className: hpSalah ? 'nomor peringatan' : 'nomor', text: nomor })] : []),
      ]),
    ]),
    el('span', { className: 'aksi' }, [salinTautan, salinPesan, kirim]),
  ]);
}

/** @param {Hasil} baru */
export function perbaruiTamu(baru) {
  // A message that nobody edited follows the language of the invitation.
  if (baru.inv && [PESAN_TAMU_BAWAAN, PESAN_TAMU_INGGRIS].includes(inputPesan.value)) inputPesan.value = pesanBawaan(baru.inv.bahasa);
  hasil = baru;
  const semua = daftarTamu();
  const tampil = baru.errors.length ? [] : semua;
  const sudah = tampil.filter((t) => terkirim.has(kunciTamu(t.nama))).length;
  const dilewati = barisDilewati(inputTamu.value);
  $('info-tamu').hidden = dilewati === 0;
  $('info-tamu').textContent = `${dilewati} baris dilewati karena namanya kembar, kosong, atau melebihi ${MAKS_TAMU} tamu. Bedakan nama yang sama, misalnya dengan nama kota.`;
  $('alat-tamu').hidden = tampil.length === 0;
  $('jumlah-tamu').textContent = `${tampil.length} tamu, ${sudah} sudah dikirimi`;
  const daftar = $('hasil-tamu');
  // Rebuilding the rows drops the focus, which keyboard users need to continue from the same guest.
  const fokus = document.activeElement?.closest('#hasil-tamu li');
  const posisi = fokus ? [...daftar.children].indexOf(fokus) : -1;
  daftar.replaceChildren(
    ...tampil.filter((t) => !(saring.checked && terkirim.has(kunciTamu(t.nama)))).map(barisTamu),
  );
  if (posisi >= 0) daftar.children[Math.min(posisi, daftar.children.length - 1)]?.querySelector('input')?.focus();
}

async function ambilKontak() {
  try {
    const kontak = await /** @type {any} */ (navigator).contacts.select(['name', 'tel'], { multiple: true });
    const baris = kontak
      .map((/** @type {{ name?: string[], tel?: string[] }} */ k) => [k.name?.[0], k.tel?.[0]].filter(Boolean).join(', '))
      .filter(Boolean);
    if (!baris.length) return;
    inputTamu.value = [inputTamu.value.trimEnd(), ...baris].filter(Boolean).join('\n');
    kabari();
    notifikasi(`${baris.length} kontak ditambahkan.`);
  } catch {
    notifikasi('Kontak tidak bisa dibuka. Ketik nama tamu secara manual.');
  }
}

function unduhCsv() {
  const baris = daftarTamu().map(({ nama, hp }) => [
    nama, hp, terkirim.has(kunciTamu(nama)) ? 'sudah' : 'belum', pesanUntuk(nama).tautan,
  ]);
  const isi = buatCsv([['Nama', 'Nomor WhatsApp', 'Terkirim', 'Tautan'], ...baris]);
  unduh('daftar-tamu.csv', new Blob([isi], { type: 'text/csv;charset=utf-8' }));
}

async function salinDaftarPenerima() {
  if (!hasil.inv) return;
  try {
    // Phone numbers stay out of this link because the reception desk does not need them.
    const data = { pasangan: namaPasangan(hasil.inv), kode: kodeUndangan(hasil.inv), tamu: daftarTamu().map((t) => t.nama) };
    const tautan = `${BASIS_TAMU}#g=${await encodeData(data)}`;
    await salinDanBeriTahu(tautan, 'Tautan daftar tamu tersalin. Kirim ke petugas penerima tamu.');
  } catch {
    notifikasi('Daftar tamu terlalu panjang untuk satu tautan. Kurangi jumlah namanya.');
  }
}

export function pasangTamu() {
  saring.addEventListener('change', () => perbaruiTamu(hasil));
  $('salin-semua').addEventListener('click', () => {
    const semua = daftarTamu().map(({ nama }) => `${nama}\n${pesanUntuk(nama).tautan}`).join('\n\n');
    salinDanBeriTahu(semua, 'Semua tautan tamu tersalin.');
  });
  $('unduh-csv').addEventListener('click', unduhCsv);
  $('salin-penerima').addEventListener('click', salinDaftarPenerima);
  $('reset-template').addEventListener('click', () => {
    inputPesan.value = pesanBawaan(hasil.inv?.bahasa);
    kabari();
  });
  const kontak = $('ambil-kontak');
  kontak.hidden = !('contacts' in navigator);
  kontak.addEventListener('click', ambilKontak);
}
