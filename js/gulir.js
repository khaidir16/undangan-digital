import { diLuarLayar, jedaBerurutan, masukDariAtas } from './lib/gulir.js';
import { tanpaGerak } from './pembuka.js';

/** @typedef {'naik' | 'kiri' | 'kanan' | 'besar' | 'lebar'} Gerak */

// The gap between both margins must exceed the movement in css/gulir.css. Otherwise the
// animation itself could push an element off screen and restart in a loop.
const MARGIN_MASUK = '-40px 0px';
const MARGIN_KELUAR = '120px 0px';
const SEMBUNYI = 'gulir-sembunyi';

/**
 * Animates elements each time they scroll into view. Elements that are on screen from
 * the start stay as they are, so nothing flickers while the page loads or re-renders.
 * @param {HTMLElement} akar container to watch, including nodes added later
 * @param {Array<[Gerak, string]>} aturan movement and selector; the first match wins
 * @param {() => number} [jedaAwal] extra delay in milliseconds before the animations
 */
export function pasangGulir(akar, aturan, jedaAwal = () => 0) {
  if (!('IntersectionObserver' in window) || tanpaGerak()) return;
  /** @type {WeakMap<Element, Gerak>} */
  const gerak = new WeakMap();
  // Inside the preview iframe, the margins apply only when the root is its own document.
  const root = window === window.parent ? null : document;

  /** @param {Element} node */
  const sembunyikan = (node) => {
    node.classList.remove(`gulir-${gerak.get(node)}`, 'gulir-dari-atas');
    node.classList.add(SEMBUNYI);
  };

  const masuk = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting && diLuarLayar(boundingClientRect, innerHeight)) sembunyikan(target);
    }
    const tampil = entries.filter((e) => e.isIntersecting && e.target.classList.contains(SEMBUNYI));
    const jeda = jedaBerurutan(tampil.map((e) => e.target.parentElement));
    const awal = jedaAwal();
    tampil.forEach(({ target, boundingClientRect }, i) => {
      /** @type {HTMLElement} */ (target).style.setProperty('--jeda-gulir', `${awal + jeda[i]}ms`);
      target.classList.toggle('gulir-dari-atas', masukDariAtas(boundingClientRect, innerHeight));
      target.classList.replace(SEMBUNYI, `gulir-${gerak.get(target)}`);
    });
  }, { root, rootMargin: MARGIN_MASUK });

  const keluar = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (!isIntersecting) sembunyikan(target);
  }, { root, rootMargin: MARGIN_KELUAR });

  const semua = aturan.map(([, pemilih]) => pemilih).join(',');
  /** @param {Element} node */
  const daftarkan = (node) => {
    if (gerak.has(node)) return;
    const cocok = aturan.find(([, pemilih]) => node.matches(pemilih));
    if (!cocok) return;
    gerak.set(node, cocok[0]);
    masuk.observe(node);
    keluar.observe(node);
  };

  akar.querySelectorAll(semua).forEach(daftarkan);
  new MutationObserver((catatan) => {
    for (const { addedNodes } of catatan) {
      for (const node of addedNodes) {
        if (!(node instanceof Element)) continue;
        daftarkan(node);
        node.querySelectorAll(semua).forEach(daftarkan);
      }
    }
  }).observe(akar, { childList: true, subtree: true });
}
