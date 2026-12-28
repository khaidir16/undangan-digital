import { atributHias, variabelCss } from './templat.js';

/**
 * @param {string} tag
 * @param {{ className?: string, text?: string, attrs?: Record<string, string> }} [options]
 * @param {(Node | string)[]} [children]
 * @returns {HTMLElement}
 */
export function el(tag, { className, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [key, value] of Object.entries(attrs ?? {})) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

/**
 * Applies the colors, fonts, and decoration of a template to an element.
 * A photo cover falls back to the centered cover when there is no photo.
 * @param {HTMLElement} node
 * @param {import('./templat.js').Templat} tp
 * @param {boolean} adaFoto
 */
export function terapkanTemplat(node, tp, adaFoto) {
  for (const [nama, nilai] of Object.entries(variabelCss(tp))) node.style.setProperty(nama, nilai);
  const hias = atributHias(tp);
  if (hias.sampul === 'foto' && !adaFoto) hias.sampul = 'tengah';
  Object.assign(node.dataset, hias);
}

/**
 * @param {string} text
 * @returns {Promise<boolean>} whether the text reached the clipboard
 */
export async function salinTeks(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Clipboard API is blocked in some iframes and older WebViews; try the legacy method below.
    }
  }
  const area = el('textarea', { className: 'visually-hidden', attrs: { readonly: '' } });
  /** @type {HTMLTextAreaElement} */ (area).value = text;
  document.body.append(area);
  /** @type {HTMLTextAreaElement} */ (area).select();
  try {
    return document.execCommand('copy');
  } finally {
    area.remove();
  }
}

/**
 * @param {string} nama file name
 * @param {Blob} blob
 */
export function unduh(nama, blob) {
  const url = URL.createObjectURL(blob);
  const tautan = /** @type {HTMLAnchorElement} */ (el('a', { attrs: { href: url, download: nama } }));
  document.body.append(tautan);
  tautan.click();
  tautan.remove();
  // Safari reads the file after the click returns, so the URL must stay valid for a while.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

let timerNotifikasi = 0;

/**
 * Shows a short message in the #notifikasi live region.
 * @param {string} pesan
 */
export function notifikasi(pesan) {
  const node = document.getElementById('notifikasi');
  if (!node) return;
  node.textContent = pesan;
  node.classList.add('tampil');
  clearTimeout(timerNotifikasi);
  timerNotifikasi = window.setTimeout(() => node.classList.remove('tampil'), 2500);
}

/**
 * @param {string} text
 * @param {string} [pesanBerhasil]
 */
export async function salinDanBeriTahu(text, pesanBerhasil = 'Tersalin.') {
  const ok = await salinTeks(text);
  notifikasi(ok ? pesanBerhasil : 'Gagal menyalin. Salin secara manual.');
}
