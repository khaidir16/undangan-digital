import { el } from './lib/dom.js';
import { buatPartikel, jenisPartikel } from './lib/partikel.js';

const JUMLAH_PARTIKEL = 26;

/** Time until the gate has opened far enough to show the first section. */
export const JEDA_GERBANG_MS = 700;

export const tanpaGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Removes the node once every CSS animation inside it has ended.
 * @param {HTMLElement} node
 */
async function hapusSetelahAnimasi(node) {
  await Promise.allSettled(node.getAnimations({ subtree: true }).map((a) => a.finished));
  node.remove();
}

/** @param {HTMLElement} sampul */
function salinSampul(sampul) {
  const salinan = /** @type {HTMLElement} */ (sampul.cloneNode(true));
  salinan.removeAttribute('id');
  salinan.removeAttribute('aria-labelledby');
  for (const node of salinan.querySelectorAll('[id]')) node.removeAttribute('id');
  return salinan;
}

/**
 * Two halves of the cover that swing open like a gate over the content.
 * @param {HTMLElement} sampul
 */
function buatGerbang(sampul) {
  const gerbang = el('div', { className: 'gerbang', attrs: { 'aria-hidden': 'true', inert: '' } }, [
    el('div', { className: 'daun-gerbang daun-kiri' }, [salinSampul(sampul)]),
    el('div', { className: 'daun-gerbang daun-kanan' }, [salinSampul(sampul)]),
    el('div', { className: 'cahaya' }),
  ]);
  document.body.append(gerbang);
  hapusSetelahAnimasi(gerbang);
}

/** @param {string} kategori template category */
function hujani(kategori) {
  const hujan = el('div', { className: `hujan hujan-${jenisPartikel(kategori)}`, attrs: { 'aria-hidden': 'true' } });
  for (const p of buatPartikel(JUMLAH_PARTIKEL, Math.random)) {
    const node = el('span');
    node.style.setProperty('--kiri', `${p.kiri}%`);
    node.style.setProperty('--ukuran', `${p.ukuran}rem`);
    node.style.setProperty('--geser', `${p.geser}rem`);
    node.style.setProperty('--putaran', `${p.putaran}deg`);
    node.style.setProperty('--tunda', `${p.tunda}s`);
    node.style.setProperty('--durasi-jatuh', `${p.durasi}s`);
    hujan.append(node);
  }
  document.body.append(hujan);
  hapusSetelahAnimasi(hujan);
}

/**
 * @param {HTMLElement} sampul
 * @param {string} kategori template category
 */
export function mainkanPembuka(sampul, kategori) {
  if (tanpaGerak()) return;
  document.body.classList.add('membuka');
  window.setTimeout(() => document.body.classList.remove('membuka'), JEDA_GERBANG_MS);
  buatGerbang(sampul);
  hujani(kategori);
}
