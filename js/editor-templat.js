import { el, notifikasi, terapkanTemplat } from './lib/dom.js';
import { kabariPerubahan } from './editor-formulir.js';
import { tanpaGerak } from './pembuka.js';
import { namaPendek } from './lib/format.js';
import {
  FONT, ID_FONT, JENIS_FONT, KATEGORI, TEMPLAT, cariTemplat, denganFont, fontTemplat, saranDesain, urlFont,
} from './lib/templat.js';

const JUMLAH_AWAL_GALERI = 12;
const SEMUA_KATEGORI = 'Semua';
const TEMPLAT_HERO = ['sage-botani', 'navy-emas', 'jawa-sogan'];
const LABEL_JENIS_FONT = { skrip: 'Skrip', serif: 'Serif', sans: 'Sans-serif', dekoratif: 'Dekoratif' };
// index.html loads the template fonts in full; the font picker previews the rest as a letters-only subset.
const FONT_TEMPLAT = new Set(TEMPLAT.flatMap(fontTemplat));
const HURUF_PRATINJAU = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz &,.';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const form = /** @type {HTMLFormElement} */ ($('form-undangan'));
const state = { filter: SEMUA_KATEGORI, galeriLengkap: false };

/* ---------- Template gallery ---------- */

/**
 * Small cover that reuses the guest-page markup, so css/templat.css styles both.
 * @param {import('./lib/templat.js').Templat} tp
 */
function buatMini(tp) {
  const mini = el('div', { className: 'mini', attrs: { 'aria-hidden': 'true' } }, [
    el('div', { className: 'sampul' }, [
      el('span', { className: 'sudut sudut-a' }),
      el('span', { className: 'sudut sudut-b' }),
      el('div', { className: 'sampul-isi' }, [
        el('p', { className: 'monogram' }, [el('span', { className: 'mini-inisial' })]),
        el('p', { className: 'label-kecil', text: 'Undangan Pernikahan' }),
        el('div', { className: 'ornamen' }),
        el('p', { className: 'nama-skrip' }, [
          el('span', { className: 'mini-nama1', text: 'Raka' }),
          el('span', { className: 'dan', text: '&' }),
          el('span', { className: 'mini-nama2', text: 'Sekar' }),
        ]),
      ]),
    ]),
  ]);
  terapkanTemplat(mini, tp, false);
  return mini;
}

function renderGaleri() {
  const kisi = $('kisi-templat');
  kisi.replaceChildren(
    ...TEMPLAT.map((tp) => {
      const input = el('input', {
        className: 'pilih-templat',
        attrs: { type: 'radio', name: 'tema', value: tp.id, 'aria-label': `${tp.nama}, kategori ${tp.kategori}` },
      });
      const keterangan = tp.sampul === 'foto' ? `${tp.kategori} · sampul foto` : tp.kategori;
      return el('label', { className: 'kartu-templat', attrs: { 'data-kategori': tp.kategori } }, [
        input,
        buatMini(tp),
        el('span', { className: 'nama-templat', text: tp.nama, attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'kategori-templat', text: keterangan, attrs: { 'aria-hidden': 'true' } }),
      ]);
    }),
  );

  const filter = $('filter-kategori');
  filter.replaceChildren(
    ...[SEMUA_KATEGORI, ...KATEGORI].map((kategori) => {
      const jumlah = kategori === SEMUA_KATEGORI ? TEMPLAT.length : TEMPLAT.filter((t) => t.kategori === kategori).length;
      const tombol = el('button', {
        className: 'chip',
        text: `${kategori} (${jumlah})`,
        attrs: { type: 'button', 'data-kategori': kategori, 'aria-pressed': String(kategori === state.filter) },
      });
      tombol.addEventListener('click', () => {
        state.filter = kategori;
        aturTampilanGaleri();
      });
      return tombol;
    }),
  );

  $('hero-kartu').replaceChildren(...TEMPLAT_HERO.map((id) => buatMini(cariTemplat(id))));
}

/**
 * Shows the cards of the active category; the full list stays collapsed until requested.
 * The selected card stays visible under every filter because browsers move Tab focus
 * into a radio group only through its checked button.
 */
function aturTampilanGaleri() {
  const semua = state.filter === SEMUA_KATEGORI;
  [...$('kisi-templat').children].forEach((kartu, i) => {
    const label = /** @type {HTMLElement} */ (kartu);
    const terpilih = /** @type {HTMLInputElement} */ (label.firstElementChild).checked;
    const cocok = semua ? state.galeriLengkap || i < JUMLAH_AWAL_GALERI : label.dataset.kategori === state.filter;
    label.hidden = !(cocok || terpilih);
  });
  for (const chip of $('filter-kategori').children) {
    chip.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (chip).dataset.kategori === state.filter));
  }
  $('tampilkan-semua').hidden = !semua || state.galeriLengkap;
}

/* ---------- Font picker ---------- */

const tumpukan = (/** @type {string} */ nama) => `"${nama}", ${FONT[nama]?.jenis === 'skrip' ? 'cursive' : 'serif'}`;

/** @param {string} nama @param {string} teks */
function kartuFont(nama, teks) {
  const contoh = el('span', { className: 'contoh-nama', attrs: { 'aria-hidden': 'true' } });
  if (nama) {
    contoh.style.fontFamily = tumpukan(nama);
    contoh.style.setProperty('--skala', String(FONT[nama].skala));
  }
  return el('label', { className: 'kartu-font' }, [
    el('input', { className: 'pilih-font', attrs: { type: 'radio', name: 'font.nama', value: nama, 'aria-label': teks } }),
    contoh,
    el('span', { className: 'nama-font', text: teks }),
  ]);
}

function renderPilihanFont() {
  $('jumlah-font').textContent = `· ${ID_FONT.length} pilihan`;
  const kisi = $('kisi-font-nama');
  kisi.replaceChildren(kartuFont('', 'Bawaan template'));
  for (const jenis of JENIS_FONT) {
    kisi.append(el('p', { className: 'jenis-font', text: LABEL_JENIS_FONT[jenis] }));
    for (const nama of ID_FONT.filter((n) => FONT[n].jenis === jenis)) kisi.append(kartuFont(nama, nama));
  }
  for (const id of ['font-judul', 'font-badan']) {
    $(id).replaceChildren(
      el('option', { className: 'opsi-bawaan', attrs: { value: '' }, text: 'Bawaan template' }),
      ...JENIS_FONT.map((jenis) => {
        const grup = el('optgroup', { attrs: { label: LABEL_JENIS_FONT[jenis] } });
        grup.append(...ID_FONT.filter((n) => FONT[n].jenis === jenis).map((n) => el('option', { attrs: { value: n }, text: n })));
        return grup;
      }),
    );
  }
}

function muatPratinjauFont() {
  if (document.getElementById('font-pratinjau')) return;
  const sisa = ID_FONT.filter((n) => !FONT_TEMPLAT.has(n));
  document.head.append(el('link', { attrs: { id: 'font-pratinjau', rel: 'stylesheet', href: urlFont(sisa, HURUF_PRATINJAU) } }));
}

/**
 * @param {import('./lib/templat.js').Templat} asal template without the user's fonts
 * @param {import('./lib/templat.js').Templat} tp template with the user's fonts
 * @param {string} contohNama
 */
function perbaruiPilihanFont(asal, tp, contohNama) {
  const bawaan = /** @type {HTMLElement} */ ($('kisi-font-nama').querySelector('.contoh-nama'));
  bawaan.style.fontFamily = tumpukan(asal.font.nama);
  bawaan.style.fontStyle = asal.font.namaMiring ? 'italic' : 'normal';
  bawaan.style.setProperty('--skala', String(FONT[asal.font.nama].skala));
  for (const contoh of $('kisi-font-nama').querySelectorAll('.contoh-nama')) contoh.textContent = contohNama;
  for (const [bagian, nama] of /** @type {const} */ ([['judul', asal.font.judul], ['badan', asal.font.badan]])) {
    /** @type {HTMLElement} */ ($(`font-${bagian}`).querySelector('.opsi-bawaan')).textContent = `Bawaan template (${nama})`;
    const contoh = $(`contoh-font-${bagian}`);
    contoh.style.fontFamily = tumpukan(tp.font[bagian]);
    if (bagian === 'judul') contoh.style.fontWeight = String(FONT[tp.font.judul].berat);
  }
}

/** @param {import('./lib/schema.js').Invitation} inv */
export function perbaruiGaleri(inv) {
  $('nama-templat-terpilih').textContent = cariTemplat(inv.tema).nama;
  const [a, b] = inv.urutan === 'wanita-pria' ? [inv.wanita, inv.pria] : [inv.pria, inv.wanita];
  const [nama1, nama2] = inv.urutan === 'wanita-pria' ? ['Sekar', 'Raka'] : ['Raka', 'Sekar'];
  const n1 = namaPendek(a, nama1);
  const n2 = namaPendek(b, nama2);
  const inisial = `${n1.charAt(0)}&${n2.charAt(0)}`.toUpperCase();
  for (const mini of document.querySelectorAll('.mini')) {
    /** @type {HTMLElement} */ (mini.querySelector('.mini-nama1')).textContent = n1;
    /** @type {HTMLElement} */ (mini.querySelector('.mini-nama2')).textContent = n2;
    /** @type {HTMLElement} */ (mini.querySelector('.mini-inisial')).textContent = inisial;
  }
  const asal = cariTemplat(inv.tema);
  perbaruiPilihanFont(asal, denganFont(asal, inv.font), `${n1} & ${n2}`);
  aturTampilanGaleri();
}

function beriSaranDesain() {
  const sekarang = /** @type {HTMLInputElement | null} */ (form.querySelector('input[name="tema"]:checked'))?.value;
  const { tema, font } = saranDesain(Math.random, sekarang);
  const kartu = /** @type {HTMLInputElement} */ (form.querySelector(`input[name="tema"][value="${tema}"]`));
  kartu.checked = true;
  /** @type {HTMLInputElement} */ (form.querySelector(`input[name="font.nama"][value="${font.nama}"]`)).checked = true;
  /** @type {HTMLSelectElement} */ ($('font-judul')).value = font.judul;
  /** @type {HTMLSelectElement} */ ($('font-badan')).value = font.badan;
  aturTampilanGaleri();
  kartu.closest('label')?.scrollIntoView({ block: 'nearest', behavior: tanpaGerak() ? 'auto' : 'smooth' });
  kabariPerubahan();
  notifikasi(`Saran: ${cariTemplat(tema).nama} dengan font ${font.nama}, ${font.judul}, dan ${font.badan}. Tekan lagi untuk saran lain.`);
}

export function pasangTemplat() {
  renderGaleri();
  renderPilihanFont();
  $('tampilkan-semua').addEventListener('click', () => {
    state.galeriLengkap = true;
    aturTampilanGaleri();
    /** @type {HTMLElement | null} */ ($('kisi-templat').children[JUMLAH_AWAL_GALERI])?.querySelector('input')?.focus();
  });
  $('panel-font').addEventListener('toggle', muatPratinjauFont);
  $('saran-desain').addEventListener('click', beriSaranDesain);
}
