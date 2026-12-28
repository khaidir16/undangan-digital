/**
 * Registry of invitation templates. Each template stores only its base colors,
 * fonts, and decoration choices; derived tokens (muted text, button text, lines)
 * are computed here so every template meets the same contrast rules.
 */

export const KATEGORI = /** @type {const} */ ([
  'Elegan',
  'Floral',
  'Minimalis',
  'Rustic & Boho',
  'Modern',
  'Nusantara',
  'Islami',
  'Pastel',
]);

export const ORNAMEN = /** @type {const} */ (['klasik', 'garis', 'daun', 'bunga', 'deco', 'titik', 'gelombang']);
export const SUDUT = /** @type {const} */ (['none', 'garis', 'daun', 'bunga', 'deco']);
export const POLA = /** @type {const} */ (['polos', 'titik', 'kawung', 'diagonal', 'kisi', 'kotak']);
export const SAMPUL = /** @type {const} */ (['tengah', 'lengkung', 'bingkai', 'monogram', 'foto']);

export const JENIS_FONT = /** @type {const} */ (['skrip', 'serif', 'sans', 'dekoratif']);

/**
 * Google Fonts families. `q` is the css2 `family=` value, `berat` the heading weight
 * the family actually ships, and `skala` corrects the optical size of name fonts.
 * @type {Record<string, { q: string, jenis: typeof JENIS_FONT[number], berat: number, skala: number }>}
 */
export const FONT = {
  'Great Vibes': { q: 'Great+Vibes', jenis: 'skrip', berat: 400, skala: 1 },
  Parisienne: { q: 'Parisienne', jenis: 'skrip', berat: 400, skala: 0.9 },
  'Alex Brush': { q: 'Alex+Brush', jenis: 'skrip', berat: 400, skala: 1 },
  'Pinyon Script': { q: 'Pinyon+Script', jenis: 'skrip', berat: 400, skala: 0.85 },
  Allura: { q: 'Allura', jenis: 'skrip', berat: 400, skala: 1.05 },
  'Dancing Script': { q: 'Dancing+Script:wght@500;700', jenis: 'skrip', berat: 500, skala: 0.9 },
  Sacramento: { q: 'Sacramento', jenis: 'skrip', berat: 400, skala: 1.1 },
  Italianno: { q: 'Italianno', jenis: 'skrip', berat: 400, skala: 1.2 },
  'Cormorant Garamond': { q: 'Cormorant+Garamond:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.95 },
  'Playfair Display': { q: 'Playfair+Display:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.8 },
  Cinzel: { q: 'Cinzel:wght@400;600', jenis: 'serif', berat: 600, skala: 0.62 },
  Marcellus: { q: 'Marcellus', jenis: 'serif', berat: 400, skala: 0.75 },
  'Libre Baskerville': { q: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400', jenis: 'serif', berat: 700, skala: 0.7 },
  Lora: { q: 'Lora:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.8 },
  'EB Garamond': { q: 'EB+Garamond:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.9 },
  Prata: { q: 'Prata', jenis: 'serif', berat: 400, skala: 0.75 },
  'Bodoni Moda': { q: 'Bodoni+Moda:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.8 },
  'DM Serif Display': { q: 'DM+Serif+Display:ital@0;1', jenis: 'serif', berat: 400, skala: 0.8 },
  'Josefin Sans': { q: 'Josefin+Sans:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.8 },
  Montserrat: { q: 'Montserrat:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  Raleway: { q: 'Raleway:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.75 },
  Quicksand: { q: 'Quicksand:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.75 },
  Lato: { q: 'Lato:wght@300;400;700', jenis: 'sans', berat: 700, skala: 0.75 },
  Poppins: { q: 'Poppins:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  'Nunito Sans': { q: 'Nunito+Sans:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.75 },
  Jost: { q: 'Jost:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.75 },
  Tangerine: { q: 'Tangerine:wght@400;700', jenis: 'skrip', berat: 700, skala: 1.3 },
  'Petit Formal Script': { q: 'Petit+Formal+Script', jenis: 'skrip', berat: 400, skala: 0.75 },
  'Mrs Saint Delafield': { q: 'Mrs+Saint+Delafield', jenis: 'skrip', berat: 400, skala: 1.15 },
  'Monsieur La Doulaise': { q: 'Monsieur+La+Doulaise', jenis: 'skrip', berat: 400, skala: 1.05 },
  'Rouge Script': { q: 'Rouge+Script', jenis: 'skrip', berat: 400, skala: 1.05 },
  'Herr Von Muellerhoff': { q: 'Herr+Von+Muellerhoff', jenis: 'skrip', berat: 400, skala: 1.15 },
  'Mr De Haviland': { q: 'Mr+De+Haviland', jenis: 'skrip', berat: 400, skala: 1.15 },
  Qwigley: { q: 'Qwigley', jenis: 'skrip', berat: 400, skala: 1.3 },
  'Ms Madi': { q: 'Ms+Madi', jenis: 'skrip', berat: 400, skala: 1.1 },
  'Lovers Quarrel': { q: 'Lovers+Quarrel', jenis: 'skrip', berat: 400, skala: 1.3 },
  Corinthia: { q: 'Corinthia:wght@400;700', jenis: 'skrip', berat: 700, skala: 1.25 },
  Allison: { q: 'Allison', jenis: 'skrip', berat: 400, skala: 1.2 },
  Ephesis: { q: 'Ephesis', jenis: 'skrip', berat: 400, skala: 1.1 },
  Birthstone: { q: 'Birthstone', jenis: 'skrip', berat: 400, skala: 1.05 },
  'Imperial Script': { q: 'Imperial+Script', jenis: 'skrip', berat: 400, skala: 1.05 },
  'Mea Culpa': { q: 'Mea+Culpa', jenis: 'skrip', berat: 400, skala: 0.95 },
  WindSong: { q: 'WindSong', jenis: 'skrip', berat: 400, skala: 0.85 },
  Arizonia: { q: 'Arizonia', jenis: 'skrip', berat: 400, skala: 1 },
  Niconne: { q: 'Niconne', jenis: 'skrip', berat: 400, skala: 1.05 },
  'Euphoria Script': { q: 'Euphoria+Script', jenis: 'skrip', berat: 400, skala: 1.1 },
  'Berkshire Swash': { q: 'Berkshire+Swash', jenis: 'skrip', berat: 400, skala: 0.85 },
  Satisfy: { q: 'Satisfy', jenis: 'skrip', berat: 400, skala: 0.9 },
  Cookie: { q: 'Cookie', jenis: 'skrip', berat: 400, skala: 1 },
  Yellowtail: { q: 'Yellowtail', jenis: 'skrip', berat: 400, skala: 0.9 },
  'Kaushan Script': { q: 'Kaushan+Script', jenis: 'skrip', berat: 400, skala: 0.8 },
  Pacifico: { q: 'Pacifico', jenis: 'skrip', berat: 400, skala: 0.75 },
  Playball: { q: 'Playball', jenis: 'skrip', berat: 400, skala: 0.9 },
  'Bad Script': { q: 'Bad+Script', jenis: 'skrip', berat: 400, skala: 0.85 },
  Caveat: { q: 'Caveat:wght@400;600', jenis: 'skrip', berat: 600, skala: 1 },
  'Shadows Into Light': { q: 'Shadows+Into+Light', jenis: 'skrip', berat: 400, skala: 1 },
  'Gilda Display': { q: 'Gilda+Display', jenis: 'serif', berat: 400, skala: 0.8 },
  Bellefair: { q: 'Bellefair', jenis: 'serif', berat: 400, skala: 0.85 },
  Italiana: { q: 'Italiana', jenis: 'serif', berat: 400, skala: 0.8 },
  Forum: { q: 'Forum', jenis: 'serif', berat: 400, skala: 0.85 },
  'Cinzel Decorative': { q: 'Cinzel+Decorative:wght@400;700', jenis: 'serif', berat: 700, skala: 0.62 },
  'Yeseva One': { q: 'Yeseva+One', jenis: 'serif', berat: 400, skala: 0.7 },
  'Abril Fatface': { q: 'Abril+Fatface', jenis: 'serif', berat: 400, skala: 0.7 },
  'Rozha One': { q: 'Rozha+One', jenis: 'serif', berat: 400, skala: 0.75 },
  Fraunces: { q: 'Fraunces:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.75 },
  Spectral: { q: 'Spectral:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.75 },
  'Crimson Pro': { q: 'Crimson+Pro:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.85 },
  Cormorant: { q: 'Cormorant:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.95 },
  'Cormorant Infant': { q: 'Cormorant+Infant:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.95 },
  'Noto Serif Display': { q: 'Noto+Serif+Display:ital,wght@0,400;0,600;1,400', jenis: 'serif', berat: 600, skala: 0.8 },
  Gloock: { q: 'Gloock', jenis: 'serif', berat: 400, skala: 0.7 },
  'Tenor Sans': { q: 'Tenor+Sans', jenis: 'sans', berat: 400, skala: 0.7 },
  Questrial: { q: 'Questrial', jenis: 'sans', berat: 400, skala: 0.7 },
  'Work Sans': { q: 'Work+Sans:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  Mulish: { q: 'Mulish:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  Outfit: { q: 'Outfit:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.72 },
  Manrope: { q: 'Manrope:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  'DM Sans': { q: 'DM+Sans:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.72 },
  Figtree: { q: 'Figtree:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.72 },
  'Plus Jakarta Sans': { q: 'Plus+Jakarta+Sans:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  Karla: { q: 'Karla:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.75 },
  'Didact Gothic': { q: 'Didact+Gothic', jenis: 'sans', berat: 400, skala: 0.7 },
  Comfortaa: { q: 'Comfortaa:wght@300;400;600', jenis: 'sans', berat: 600, skala: 0.7 },
  Philosopher: { q: 'Philosopher:wght@400;700', jenis: 'sans', berat: 700, skala: 0.75 },
  'Poiret One': { q: 'Poiret+One', jenis: 'dekoratif', berat: 400, skala: 0.75 },
  Federo: { q: 'Federo', jenis: 'dekoratif', berat: 400, skala: 0.7 },
  Aboreto: { q: 'Aboreto', jenis: 'dekoratif', berat: 400, skala: 0.6 },
  Limelight: { q: 'Limelight', jenis: 'dekoratif', berat: 400, skala: 0.65 },
  'Amatic SC': { q: 'Amatic+SC:wght@400;700', jenis: 'dekoratif', berat: 700, skala: 1 },
  'Lobster Two': { q: 'Lobster+Two:wght@400;700', jenis: 'dekoratif', berat: 700, skala: 0.8 },
};

/** Font families that may be chosen in a link, in registry order. */
export const ID_FONT = Object.freeze(Object.keys(FONT));

const CADANGAN = {
  skrip: 'cursive',
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  dekoratif: 'Georgia, serif',
};

/**
 * @typedef {{
 *   id: string, nama: string, kategori: typeof KATEGORI[number],
 *   warna: { latar: string, kartu: string, teks: string, aksen: string, sampul: [string, string], sampulTeks: string },
 *   font: { nama: string, judul: string, badan: string, namaMiring: boolean },
 *   ornamen: typeof ORNAMEN[number], sudut: typeof SUDUT[number], pola: typeof POLA[number], sampul: typeof SAMPUL[number],
 * }} Templat
 */

/**
 * Compact constructor: colors are `latar kartu teks aksen | sampul1 sampul2 sampulTeks`,
 * fonts are `nama|judul|badan` (a trailing `*` on the name font sets italic),
 * decoration is `ornamen sudut pola sampul`.
 * @returns {Templat}
 */
function t(/** @type {string} */ id, /** @type {string} */ nama, /** @type {number} */ k, /** @type {string} */ warna, /** @type {string} */ font, /** @type {string} */ hias) {
  const [isi, sampul] = warna.split('|').map((s) => s.trim().split(/\s+/));
  const [fNama, judul, badan] = font.split('|');
  const [ornamen, sudut, pola, tataSampul] = hias.split(' ');
  return Object.freeze({
    id,
    nama,
    kategori: KATEGORI[k],
    warna: Object.freeze({
      latar: isi[0],
      kartu: isi[1],
      teks: isi[2],
      aksen: isi[3],
      sampul: /** @type {[string, string]} */ (Object.freeze([sampul[0], sampul[1]])),
      sampulTeks: sampul[2],
    }),
    font: Object.freeze({ nama: fNama.replace(/\*$/, ''), judul, badan, namaMiring: fNama.endsWith('*') }),
    ornamen: /** @type {any} */ (ornamen),
    sudut: /** @type {any} */ (sudut),
    pola: /** @type {any} */ (pola),
    sampul: /** @type {any} */ (tataSampul),
  });
}

const GV = 'Great Vibes';
const CG = 'Cormorant Garamond';
const PF = 'Playfair Display';

/** @type {readonly Templat[]} */
export const TEMPLAT = Object.freeze([
  // Elegan
  t('klasik', 'Klasik Marun Emas', 0, '#f6efe2 #fffaf0 #3d2b1f #94701f | #6e2b2b #3a1414 #f2dfa7', `${GV}|${CG}|Josefin Sans`, 'klasik garis polos tengah'),
  t('navy-emas', 'Navy Emas', 0, '#f4f1ea #fffdf8 #1d2a44 #8c6a20 | #22325a #0f1a33 #e9d29a', `Pinyon Script|Cinzel|Montserrat`, 'deco deco polos bingkai'),
  t('emerald-mewah', 'Emerald Mewah', 0, '#eef3ef #fbfdfb #173b2f #846420 | #1f5c47 #0b2a20 #ecd59b', `${GV}|${PF}|Lato`, 'deco deco polos lengkung'),
  t('champagne', 'Champagne Anggun', 0, '#f8f3ec #fffcf7 #4a3b2c #8a6a40 | #f3e6d3 #e2cfb3 #4a3b2c', `Allura|${CG}|Montserrat`, 'klasik garis polos bingkai'),
  t('burgundy-blush', 'Burgundy & Blush', 0, '#fbf1ef #ffffff #4b1d27 #8c2f44 | #7a2235 #3f0f1b #f6d6d6', `Parisienne|${PF}|Raleway`, 'bunga bunga polos tengah'),
  t('art-deco-terakota', 'Art Deco Terakota', 0, '#f7eee6 #fffaf5 #3e2419 #a14e2d | #a24f33 #6b2c1a #fbe8d3', 'Cinzel|Marcellus|Josefin Sans', 'deco deco kisi bingkai'),
  t('royal-plum', 'Royal Plum', 0, '#f5f0f6 #ffffff #35203f #7a4b8c | #4f2a5e #25112e #ecd7a8', `Pinyon Script|${CG}|Lato`, 'klasik deco polos lengkung'),

  // Floral
  t('bunga', 'Bunga Merah Muda', 1, '#fbf0f2 #ffffff #5a3843 #b0597a | #f8d7e0 #fdf1e4 #6b3b4b', `${GV}|${CG}|Josefin Sans`, 'bunga bunga polos tengah'),
  t('sage-botani', 'Sage Botani', 1, '#f1f4ee #ffffff #2f3d2c #5a7550 | #e3eadc #c9d6bf #2f3d2c', `Alex Brush|${CG}|Montserrat`, 'daun daun polos lengkung'),
  t('wildflower', 'Wildflower Ceria', 1, '#fdf8ef #ffffff #3b2e2a #b0503a | #fbe3c4 #f2c6a8 #4a2c22', 'Dancing Script|Lora|Nunito Sans', 'bunga bunga titik tengah'),
  t('mawar-merah', 'Mawar Merah', 1, '#fcf3f2 #ffffff #451a1f #a3283a | #9e2236 #4f0d18 #fde3e3', `${GV}|${PF}|Lato`, 'bunga bunga polos bingkai'),
  t('lavender-sage', 'Lavender & Sage', 1, '#f5f3f8 #ffffff #3a3348 #6d5d8f | #e8e2f2 #dbe5d6 #3a3348', `Parisienne|${CG}|Quicksand`, 'bunga daun polos lengkung'),
  t('tropis', 'Tropis Monstera', 1, '#eef5f1 #ffffff #12352b #1f7a5a | #1d6b51 #0d3a2c #f3f0d8', `Sacramento|${PF}|Poppins`, 'daun daun diagonal foto'),
  t('dusty-blue', 'Dusty Blue', 1, '#f1f4f7 #ffffff #2e4057 #56718d | #d7e2ec #afc3d6 #2e4057', `Pinyon Script|${CG}|Raleway`, 'bunga bunga polos bingkai'),

  // Minimalis
  t('minimal', 'Minimal Putih', 2, '#f7f7f5 #ffffff #1f1f1f #1f1f1f | #ffffff #eeece7 #1f1f1f', `${CG}*|${CG}|Josefin Sans`, 'garis none polos tengah'),
  t('editorial', 'Editorial', 2, '#ffffff #f6f6f4 #111111 #111111 | #f2f0eb #e4e1da #111111', 'Bodoni Moda*|Bodoni Moda|Jost', 'garis garis polos foto'),
  t('greige', 'Greige Lembut', 2, '#f3f0eb #fbfaf7 #3a3631 #756a5e | #e8e2d9 #d6cdc0 #3a3631', 'Italianno|EB Garamond|Jost', 'titik none polos monogram'),
  t('monokrom', 'Monokrom Modern', 2, '#fafafa #ffffff #1c1c1c #3b3b3b | #262626 #050505 #fafafa', `${PF}*|${PF}|Montserrat`, 'garis garis kisi monogram'),
  t('abu-batu', 'Abu Batu', 2, '#eef0f1 #ffffff #263238 #4f6772 | #cfd8dc #b0bec5 #1f2a30', 'Allura|Marcellus|Jost', 'garis none polos lengkung'),
  t('langit-pagi', 'Langit Pagi', 2, '#f2f7fb #ffffff #1e3a4f #3d6f94 | #ffffff #dbe9f4 #1e3a4f', 'Sacramento|Lora|Nunito Sans', 'titik none polos tengah'),

  // Rustic & Boho
  t('rustic-kayu', 'Rustic Kayu', 3, '#f4ece1 #fbf6ee #3e2c1e #8b5e34 | #6b4a2f #3b2816 #f3e3c6', 'Alex Brush|Libre Baskerville|Lato', 'daun daun polos bingkai'),
  t('terakota-boho', 'Terakota Boho', 3, '#f8efe7 #fffaf6 #4a2a1d #ad4f27 | #a85230 #7d351d #fff3e6', 'Parisienne|Marcellus|Quicksand', 'gelombang daun polos lengkung'),
  t('hutan-vintage', 'Hutan Vintage', 3, '#eef0e6 #fafbf4 #2c3524 #5d6b3a | #3f4b2c #1f2716 #e8dfc0', 'Pinyon Script|EB Garamond|Raleway', 'daun daun polos tengah'),
  t('kertas-kraft', 'Kertas Kraft', 3, '#efe6d8 #f8f2e7 #3b2f22 #7a5c3a | #d9c6a8 #c4ab86 #2f2416', 'Dancing Script|Libre Baskerville|Lato', 'titik garis titik bingkai'),
  t('rustic-western', 'Rustic Western', 3, '#f6ecdf #fffaf2 #3d2414 #964c21 | #d8b48a #b98a5c #2e1a0d', 'Dancing Script|Prata|Josefin Sans', 'titik garis diagonal bingkai'),
  t('pampas', 'Pampas Boho', 3, '#f7f1e8 #fffdf9 #4b3a2a #86664a | #ecdcc6 #dcc3a3 #3f2f20', `Italianno|${CG}|Jost`, 'daun daun polos lengkung'),

  // Modern
  t('hitam-emas', 'Hitam Emas', 4, '#121212 #1d1d1d #f1e9d8 #d4af5a | #2a2a2a #000000 #e8c874', `${GV}|Cinzel|Montserrat`, 'deco deco polos bingkai'),
  t('tengah-malam', 'Biru Tengah Malam', 4, '#0f1b2d #17263d #e8eef7 #9fc2ec | #1f3557 #0a1322 #f0e3c0', `Pinyon Script|${CG}|Raleway`, 'titik garis titik foto'),
  t('emerald-malam', 'Emerald Malam', 4, '#0e211b #153028 #e9f2ec #c9a961 | #1a4a3b #07150f #ecd79e', `Allura|${PF}|Lato`, 'deco deco kisi monogram'),
  t('arang', 'Arang Modern', 4, '#1b1b1d #262629 #f2f2f2 #c7b9a6 | #2c2c30 #111113 #f2f2f2', 'Bodoni Moda*|Bodoni Moda|Jost', 'garis garis polos monogram'),
  t('anggur', 'Anggur Malam', 4, '#1e0f14 #2b161d #f6e6ea #e3a3b4 | #4a1826 #1a070c #f7d9a8', `Parisienne|${CG}|Raleway`, 'bunga bunga polos tengah'),
  t('retro-kotak', 'Retro Kotak-kotak', 4, '#fff8ef #ffffff #2b2118 #b74a26 | #f6dcc6 #f1c9a8 #3b2010', 'Dancing Script|DM Serif Display|Poppins', 'titik none kotak bingkai'),

  // Nusantara
  t('jawa-sogan', 'Jawa Sogan', 5, '#f5ede0 #fffaf1 #3b2414 #8a5222 | #6b3f1e #3a200c #f1d9a6', 'Pinyon Script|Cinzel|Lato', 'klasik deco kawung bingkai'),
  t('jawa-pastel', 'Jawa Feminin', 5, '#faf2ef #ffffff #4d2e2a #a0564c | #f4d9d0 #e9c3b8 #4d2e2a', `${GV}|Marcellus|Quicksand`, 'bunga deco kawung lengkung'),
  t('songket', 'Songket Merah Emas', 5, '#fbf1ea #ffffff #45140f #a3271b | #8e1b12 #4c0906 #f6d38a', 'Allura|Cinzel|Montserrat', 'deco deco diagonal bingkai'),
  t('bali', 'Bali Tropis', 5, '#f3f1e6 #fffef8 #2f3221 #66652a | #57602f #2e3418 #f5ecc8', 'Sacramento|Marcellus|Raleway', 'daun daun polos lengkung'),
  t('phinisi', 'Phinisi Bahari', 5, '#eef4f6 #ffffff #12344a #1e6a8c | #1e5a78 #0b2b3d #f5e6c4', `Alex Brush|${PF}|Lato`, 'gelombang garis polos foto'),
  t('tenun', 'Tenun Timur', 5, '#f6eee6 #fffaf4 #2e1f1a #9b4a2e | #3b2a24 #1c1310 #e9b98a', 'Dancing Script|Prata|Josefin Sans', 'titik deco diagonal monogram'),

  // Islami
  t('emerald-islami', 'Emerald Islami', 6, '#eef5f1 #ffffff #123b2e #1c6b50 | #155b45 #08291f #f1dc9f', `${GV}|Cinzel|Lato`, 'deco deco kisi lengkung'),
  t('putih-emas', 'Putih Emas', 6, '#faf8f3 #ffffff #3a3224 #8c6d2c | #fbf6ea #efe3c7 #4a3a1c', `Pinyon Script|${CG}|Montserrat`, 'deco deco polos lengkung'),
  t('sage-teduh', 'Sage Teduh', 6, '#f2f5f0 #ffffff #2d3a2c #587050 | #dce6d7 #c3d3bb #2d3a2c', 'Allura|Marcellus|Nunito Sans', 'daun garis polos lengkung'),
  t('biru-turki', 'Biru Turki', 6, '#eff5f8 #ffffff #12344d #1f6f8b | #1f5f7a #0c2c3d #f3e2b3', 'Parisienne|Cinzel|Raleway', 'deco deco kisi bingkai'),
  t('kubah-malam', 'Kubah Malam', 6, '#10192b #18243b #eef1f7 #e2c27a | #1d2c4c #0a1020 #ecd28f', `${GV}|${CG}|Lato`, 'titik deco titik lengkung'),
  t('krem-mosaik', 'Krem Mosaik', 6, '#f7f1e7 #fffcf6 #3c2d1d #8a6037 | #e9dcc6 #d9c4a3 #3c2d1d', 'Italianno|EB Garamond|Jost', 'deco garis kisi monogram'),

  // Pastel
  t('peach', 'Peach Lembut', 7, '#fff5ef #ffffff #4f3028 #b05a45 | #ffe3d6 #fcd0bf #4f3028', `Dancing Script|${PF}|Quicksand`, 'bunga bunga titik foto'),
  t('mint', 'Mint Segar', 7, '#f0f8f5 #ffffff #1f4038 #2a7562 | #dcf2ea #c2e6d9 #1f4038', 'Sacramento|Lora|Nunito Sans', 'daun daun polos tengah'),
  t('lilac', 'Lilac Manis', 7, '#f8f4fc #ffffff #3f2f52 #7b5aa6 | #ece2f7 #dccdef #3f2f52', `${GV}|${CG}|Poppins`, 'bunga bunga titik bingkai'),
  t('biru-bayi', 'Biru Bayi', 7, '#f2f7fd #ffffff #23395b #4a6fa5 | #e3eefb #cddff5 #23395b', `Parisienne|${PF}|Quicksand`, 'gelombang garis polos lengkung'),
  t('lemon', 'Kuning Lemon', 7, '#fffbea #ffffff #3f3512 #826700 | #fff3c4 #fde7a0 #3f3512', 'Dancing Script|DM Serif Display|Nunito Sans', 'titik bunga titik tengah'),
  t('rose-quartz', 'Rose Quartz', 7, '#fdf3f5 #ffffff #4d2b35 #a4506a | #f9dce4 #efc6d2 #4d2b35', `Alex Brush|${CG}|Raleway`, 'bunga bunga polos monogram'),
]);

export const ID_TEMPLAT = Object.freeze(TEMPLAT.map((x) => x.id));
export const TEMPLAT_BAWAAN = 'klasik';

const PETA = new Map(TEMPLAT.map((x) => [x.id, x]));

/** @param {unknown} id @returns {Templat} */
export function cariTemplat(id) {
  return PETA.get(/** @type {string} */ (id)) ?? /** @type {Templat} */ (PETA.get(TEMPLAT_BAWAAN));
}

/* ---------- Color math ---------- */

/** @param {string} hex `#rrggbb` @returns {[number, number, number]} */
export function hexKeRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** @param {[number, number, number]} rgb */
function rgbKeHex(rgb) {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

/** Mixes `a` into `b`; `bobot` is the share of `a`. */
export function campur(/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ bobot) {
  const x = hexKeRgb(a);
  const y = hexKeRgb(b);
  return rgbKeHex(/** @type {[number, number, number]} */ (x.map((c, i) => c * bobot + y[i] * (1 - bobot))));
}

/** WCAG relative luminance. */
export function luminans(/** @type {string} */ hex) {
  const [r, g, b] = hexKeRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two `#rrggbb` colors. */
export function rasioKontras(/** @type {string} */ a, /** @type {string} */ b) {
  const [terang, gelap] = [luminans(a), luminans(b)].sort((x, y) => y - x);
  return (terang + 0.05) / (gelap + 0.05);
}

/** Picks the candidate with the highest contrast against `latar`. */
function palingKontras(/** @type {string} */ latar, /** @type {string[]} */ calon) {
  return calon.reduce((terbaik, c) => (rasioKontras(c, latar) > rasioKontras(terbaik, latar) ? c : terbaik));
}

const rgba = (/** @type {string} */ hex, /** @type {number} */ alfa) => `rgb(${hexKeRgb(hex).join(' ')} / ${alfa})`;

/** Base plus derived color tokens of a template. */
export function tokenWarna(/** @type {Templat} */ tp) {
  const w = tp.warna;
  const [s1, s2] = w.sampul;
  return {
    latar: w.latar,
    kartu: w.kartu,
    teks: w.teks,
    lembut: campur(w.teks, w.latar, 0.8),
    aksen: w.aksen,
    aksenTeks: palingKontras(w.aksen, [w.kartu, w.teks, '#ffffff', '#111111']),
    sampul1: s1,
    sampul2: s2,
    sampulTeks: w.sampulTeks,
    sampulTombolTeks: rasioKontras(w.sampulTeks, s1) >= rasioKontras(w.sampulTeks, s2) ? s1 : s2,
    sampulGelap: luminans(w.sampulTeks) > luminans(s1),
  };
}

function tumpukanFont(/** @type {string} */ nama) {
  const info = FONT[nama];
  return `"${nama}", ${CADANGAN[info?.jenis ?? 'serif']}`;
}

/** CSS custom properties that apply a template to an element. */
export function variabelCss(/** @type {Templat} */ tp) {
  const w = tokenWarna(tp);
  const sampulLatar = w.sampulGelap
    ? `radial-gradient(circle at 50% 30%, ${w.sampul1}, ${w.sampul2} 75%)`
    : `linear-gradient(165deg, ${w.sampul1}, ${w.sampul2})`;
  return {
    '--latar': w.latar,
    '--kartu': w.kartu,
    '--teks': w.teks,
    '--teks-lembut': w.lembut,
    '--aksen': w.aksen,
    '--aksen-teks': w.aksenTeks,
    '--garis': rgba(w.aksen, 0.3),
    '--pola-warna': rgba(w.aksen, 0.1),
    '--pola-warna-sampul': rgba(w.sampulTeks, 0.1),
    '--sampul-latar': sampulLatar,
    '--sampul-1': w.sampul1,
    '--sampul-2': w.sampul2,
    '--sampul-teks': w.sampulTeks,
    '--sampul-tombol-teks': w.sampulTombolTeks,
    '--font-nama': tumpukanFont(tp.font.nama),
    '--font-judul': tumpukanFont(tp.font.judul),
    '--font-badan': tumpukanFont(tp.font.badan),
    '--berat-judul': String(FONT[tp.font.judul]?.berat ?? 600),
    '--gaya-nama': tp.font.namaMiring ? 'italic' : 'normal',
    '--skala-nama': String(FONT[tp.font.nama]?.skala ?? 1),
  };
}

/** Data attributes that select the decoration variants in css/templat.css. */
export function atributHias(/** @type {Templat} */ tp) {
  return { ornamen: tp.ornamen, sudut: tp.sudut, pola: tp.pola, sampul: tp.sampul };
}

/**
 * Google Fonts css2 URL for the given families (unknown names are skipped).
 * With `teks`, Google returns only those glyphs, which keeps font previews small.
 */
export function urlFont(/** @type {Iterable<string>} */ keluarga, teks = '') {
  const unik = [...new Set(keluarga)].filter((n) => FONT[n]);
  const subset = teks ? `&text=${encodeURIComponent(teks)}` : '';
  return `https://fonts.googleapis.com/css2?${unik.map((n) => `family=${FONT[n].q}`).join('&')}&display=swap${subset}`;
}

/**
 * Template with the user's font choices; empty or unknown names keep the template font.
 * The template's italic name style belongs to its own name font, so it is dropped on change.
 * @param {Templat} tp
 * @param {{ nama: string, judul: string, badan: string } | undefined} pilihan
 * @returns {Templat}
 */
export function denganFont(tp, pilihan) {
  const ambil = (/** @type {string | undefined} */ n, /** @type {string} */ asal) => (n && FONT[n] ? n : asal);
  const nama = ambil(pilihan?.nama, tp.font.nama);
  const judul = ambil(pilihan?.judul, tp.font.judul);
  const badan = ambil(pilihan?.badan, tp.font.badan);
  if (nama === tp.font.nama && judul === tp.font.judul && badan === tp.font.badan) return tp;
  const namaMiring = nama === tp.font.nama && tp.font.namaMiring;
  return Object.freeze({ ...tp, font: Object.freeze({ nama, judul, badan, namaMiring }) });
}

/** Font families used by one template. */
export function fontTemplat(/** @type {Templat} */ tp) {
  return [tp.font.nama, tp.font.judul, tp.font.badan];
}

/** Picks one item; `acak` returns a number in [0, 1) like Math.random. */
const pilihSatu = (/** @type {readonly string[]} */ daftar, /** @type {() => number} */ acak) =>
  daftar[Math.min(daftar.length - 1, Math.floor(acak() * daftar.length))];

/**
 * Random template with a script name font, a serif heading, and a sans-serif body,
 * the usual pairing for wedding stationery. Never returns the template in `sekarang`.
 * @param {() => number} [acak]
 * @param {string} [sekarang] ID of the template in use
 * @returns {{ tema: string, font: { nama: string, judul: string, badan: string } }}
 */
export function saranDesain(acak = Math.random, sekarang = '') {
  const kandidat = ID_TEMPLAT.filter((id) => id !== sekarang);
  const jenis = (/** @type {string} */ j) => ID_FONT.filter((n) => FONT[n].jenis === j);
  return {
    tema: pilihSatu(kandidat, acak),
    font: { nama: pilihSatu(jenis('skrip'), acak), judul: pilihSatu(jenis('serif'), acak), badan: pilihSatu(jenis('sans'), acak) },
  };
}
