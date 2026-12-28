const nav = /** @type {HTMLElement} */ (document.getElementById('navigasi'));
const tombol = /** @type {HTMLButtonElement[]} */ ([...nav.querySelectorAll('button')]);
const bagian = (/** @type {HTMLButtonElement} */ b) => document.getElementById(b.dataset.ke ?? '');

/** Shows only the shortcuts of sections that are on the page. */
export function perbaruiNavigasi() {
  for (const b of tombol) b.hidden = bagian(b)?.hidden ?? true;
}

export function pasangNavigasi() {
  for (const b of tombol) {
    b.addEventListener('click', () => {
      const tujuan = bagian(b);
      tujuan?.setAttribute('tabindex', '-1');
      tujuan?.focus({ preventScroll: true });
      tujuan?.scrollIntoView();
    });
  }
  document.addEventListener('bagian-berubah', perbaruiNavigasi);
  if (!('IntersectionObserver' in window)) return;

  const sampul = /** @type {HTMLElement} */ (document.getElementById('sampul'));
  // Opening scrolls the cover exactly to the edge, which still counts as intersecting without the margin.
  new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('ada-navigasi', !entry.isIntersecting);
  }, { rootMargin: '-2px 0px' }).observe(sampul);

  const sorot = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const b = tombol.find((t) => t.dataset.ke === target.id);
      if (isIntersecting) b?.setAttribute('aria-current', 'true');
      else b?.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const b of tombol) {
    const tujuan = bagian(b);
    if (tujuan) sorot.observe(tujuan);
  }
}
