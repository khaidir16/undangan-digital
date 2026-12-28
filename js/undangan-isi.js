import { el, salinDanBeriTahu, unduh } from './lib/dom.js';
import { bacaQris } from './lib/qris.js';
import { isiTiket, kodeUndangan } from './lib/tiket.js';

/** @typedef {import('./lib/schema.js').Invitation} Invitation */
/** @typedef {import('./lib/bahasa.js').Kamus} Kamus */

const LEBAR_QR = 640;
const PLATFORM = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)(facebook\.com|fb\.watch)$/, 'Facebook'],
  [/(^|\.)zoom\.us$/, 'Zoom'],
  [/^meet\.google\.com$/, 'Google Meet'],
];

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * @param {string} text
 * @param {string} alt
 * @returns {Promise<HTMLImageElement | null>}
 */
async function gambarQr(text, alt) {
  const { kanvasQr, matriksQr } = await import('./lib/qr.js');
  const matriks = matriksQr(text);
  if (!matriks) return null;
  const src = kanvasQr(matriks, LEBAR_QR).toDataURL('image/png');
  return /** @type {HTMLImageElement} */ (el('img', { className: 'gambar-qr', attrs: { src, alt } }));
}

/** @param {Invitation} inv */
export function renderKisah({ kisah }) {
  $('bagian-kisah').hidden = kisah.length === 0;
  $('daftar-kisah').replaceChildren(...kisah.map((k) => el('li', {}, [
    ...(k.waktu ? [el('p', { className: 'label-kecil', text: k.waktu })] : []),
    ...(k.judul ? [el('h3', { text: k.judul })] : []),
    ...(k.cerita ? [el('p', { className: 'cerita', text: k.cerita })] : []),
  ])));
}

/** @param {Invitation} inv */
export function renderBusana({ busana, warna }) {
  $('bagian-busana').hidden = !busana && warna.length === 0;
  $('teks-busana').textContent = busana;
  $('warna-busana').hidden = warna.length === 0;
  $('warna-busana').replaceChildren(...warna.map(({ hex }) => {
    const item = el('li', {}, [el('span', { className: 'visually-hidden', text: hex })]);
    item.style.backgroundColor = hex;
    return item;
  }));
}

/**
 * @param {Invitation} inv
 * @param {Kamus} t
 */
export function renderSiaran({ siaran }, t) {
  $('bagian-siaran').hidden = !siaran;
  if (!siaran) return;
  const host = new URL(siaran).hostname.replace(/^www\./, '');
  const nama = PLATFORM.find(([pola]) => /** @type {RegExp} */ (pola).test(host))?.[1] ?? host;
  const tautan = /** @type {HTMLAnchorElement} */ ($('tautan-siaran'));
  tautan.href = siaran;
  tautan.textContent = `${t.tonton} ${nama}`;
}

/** @param {Invitation} inv */
export function renderTurut({ turut }) {
  $('bagian-turut').hidden = !turut;
  $('teks-turut').textContent = turut;
}

let qrisTerakhir = '';

/**
 * @param {Invitation} inv
 * @param {Kamus} t
 */
async function renderQris({ qris }, t) {
  const kartu = $('kartu-qris');
  kartu.hidden = !qris;
  const kunci = qris + t.unduhQris;
  if (!qris || kunci === qrisTerakhir) return;
  qrisTerakhir = kunci;
  const nama = bacaQris(qris)?.nama ?? '';
  const gambar = await gambarQr(qris, `QRIS ${nama}`.trim());
  if (!gambar || qrisTerakhir !== kunci) return;
  const tombol = el('button', { className: 'tombol tombol-garis', text: t.unduhQris, attrs: { type: 'button' } });
  tombol.addEventListener('click', async () => unduh('qris.png', await (await import('./lib/qr.js')).blobQr(qris, LEBAR_QR)));
  kartu.replaceChildren(
    el('p', { className: 'bank', text: 'QRIS' }),
    ...(nama ? [el('p', { className: 'label-kecil', text: nama })] : []),
    gambar,
    el('p', { text: t.qrisIsi }),
    tombol,
  );
}

/**
 * @param {Invitation} inv
 * @param {Kamus} t
 */
export function renderAmplop(inv, t) {
  const rekening = inv.amplop.filter((a) => a.nomor);
  const { kado } = inv;
  $('bagian-amplop').hidden = rekening.length === 0 && !inv.qris && !kado.alamat;
  $('daftar-amplop').replaceChildren(...rekening.map((a) => {
    const tombol = el('button', { className: 'tombol tombol-garis', text: t.salinNomor, attrs: { type: 'button' } });
    tombol.addEventListener('click', () => salinDanBeriTahu(a.nomor.replace(/[\s-]/g, ''), t.nomorTersalin));
    return el('article', { className: 'kartu kartu-amplop' }, [
      el('p', { className: 'bank', text: a.bank || t.rekening }),
      el('p', { className: 'nomor', text: a.nomor }),
      ...(a.atasNama ? [el('p', { className: 'label-kecil', text: `${t.atasNama} ${a.atasNama}` })] : []),
      tombol,
    ]);
  }));
  renderQris(inv, t);

  $('kartu-kado').hidden = !kado.alamat;
  if (!kado.alamat) return;
  const baris = [kado.nama, kado.hp, kado.alamat].filter(Boolean);
  const salin = el('button', { className: 'tombol tombol-garis', text: t.salinAlamat, attrs: { type: 'button' } });
  salin.addEventListener('click', () => salinDanBeriTahu(baris.join('\n'), t.alamatTersalin));
  $('kartu-kado').replaceChildren(
    el('p', { className: 'bank', text: t.kado }),
    ...(kado.nama ? [el('p', { className: 'penerima-kado', text: kado.nama })] : []),
    ...(kado.hp ? [el('p', { text: kado.hp })] : []),
    el('p', { className: 'alamat', text: kado.alamat }),
    salin,
  );
}

let tiketTerakhir = '';

/**
 * @param {Invitation} inv
 * @param {string} tamu
 * @param {Kamus} t
 */
export async function renderTiket(inv, tamu, t) {
  const isi = inv.tiket && tamu ? isiTiket(kodeUndangan(inv), tamu) : '';
  $('bagian-tiket').hidden = !isi;
  $('nama-tiket').textContent = tamu;
  if (!isi || isi === tiketTerakhir) return;
  tiketTerakhir = isi;
  const gambar = await gambarQr(isi, `${t.tiket}: ${tamu}`);
  if (gambar && tiketTerakhir === isi) $('gambar-tiket').replaceChildren(gambar);
}
