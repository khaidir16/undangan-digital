import { el } from './lib/dom.js';

/** @typedef {import('./lib/bahasa.js').Kamus} Kamus */

const GESER_MIN_PX = 40;
const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

let urlTerakhir = '';
let posisi = 0;
/** @type {Kamus} */
let teks;

const fotoGaleri = () => /** @type {HTMLImageElement[]} */ ([...$('daftar-galeri').querySelectorAll('img')]);
const layar = () => /** @type {HTMLDialogElement} */ ($('layar-foto'));

/** @param {number} tujuan index of the photo to show; wraps around at both ends */
function tampilkan(tujuan) {
  const daftar = fotoGaleri();
  if (daftar.length === 0) return;
  posisi = (tujuan + daftar.length) % daftar.length;
  const gambar = /** @type {HTMLImageElement} */ ($('layar-gambar'));
  gambar.src = daftar[posisi].src;
  gambar.alt = daftar[posisi].alt;
  $('layar-hitung').textContent = `${posisi + 1} / ${daftar.length}`;
  $('layar-kiri').hidden = $('layar-kanan').hidden = daftar.length < 2;
}

function perbaruiLabel() {
  const daftar = fotoGaleri();
  daftar.forEach((img, i) => {
    img.alt = `${teks.fotoKe} ${i + 1} ${teks.dari} ${daftar.length}`;
    img.parentElement?.setAttribute('aria-label', `${teks.perbesar} ${i + 1}`);
  });
  $('bagian-galeri').hidden = daftar.length === 0;
}

/**
 * @param {string} url
 * @returns {HTMLElement}
 */
function buatFoto(url) {
  const img = el('img', { attrs: { loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' } });
  const tombol = el('button', { className: 'foto-galeri', attrs: { type: 'button' } }, [img]);
  img.addEventListener('error', () => {
    tombol.remove();
    perbaruiLabel();
    document.dispatchEvent(new Event('bagian-berubah'));
  });
  tombol.addEventListener('click', () => {
    tampilkan(fotoGaleri().indexOf(/** @type {HTMLImageElement} */ (img)));
    layar().showModal();
  });
  img.setAttribute('src', url);
  return tombol;
}

/**
 * The live preview renders on every keystroke, so the photos are rebuilt only when the list changes.
 * @param {string[]} daftar
 * @param {Kamus} kamus
 */
export function renderGaleri(daftar, kamus) {
  teks = kamus;
  const url = daftar.join('\n');
  if (url !== urlTerakhir) {
    urlTerakhir = url;
    $('daftar-galeri').replaceChildren(...daftar.map(buatFoto));
  }
  perbaruiLabel();
}

export function pasangGaleri() {
  const dialog = layar();
  $('layar-tutup').addEventListener('click', () => dialog.close());
  $('layar-kiri').addEventListener('click', () => tampilkan(posisi - 1));
  $('layar-kanan').addEventListener('click', () => tampilkan(posisi + 1));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') tampilkan(posisi - 1);
    if (event.key === 'ArrowRight') tampilkan(posisi + 1);
  });

  let mulaiX = 0;
  dialog.addEventListener('touchstart', (event) => { mulaiX = event.changedTouches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (event) => {
    const geser = event.changedTouches[0].clientX - mulaiX;
    if (Math.abs(geser) >= GESER_MIN_PX) tampilkan(posisi + (geser < 0 ? 1 : -1));
  });
}
