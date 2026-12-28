// Built-in songs: freely licensed recordings (see assets/lagu/KREDIT.md and tools/unduh_lagu.py)
// plus one synthesized piece (tools/buat_lagu.py). `kredit` is shown to guests, which the
// Creative Commons BY licenses require.

export const LAGU = Object.freeze([
  { id: 'kanon', judul: 'Canon in D (Pachelbel)', suasana: 'orkes gesek, hangat dan romantis', kredit: 'U.S. Air Force Band, domain publik' },
  { id: 'romance', judul: 'Romance (Spanish Romance)', suasana: 'gitar klasik, romantis', kredit: 'Jim Greeninger, CC0' },
  { id: 'air', judul: 'Air on the G String (Bach)', suasana: 'orkes gesek, khidmat', kredit: 'U.S. Air Force Band, domain publik' },
  { id: 'nocturne', judul: 'Nocturne Op. 9 No. 2 (Chopin)', suasana: 'piano, lembut', kredit: 'Frank Lévy, domain publik' },
  { id: 'clair', judul: 'Clair de Lune (Debussy)', suasana: 'piano, tenang', kredit: 'Laurens Goedhart, CC BY 3.0, dipotong' },
  { id: 'traumerei', judul: 'Träumerei (Schumann)', suasana: 'piano, syahdu', kredit: 'Musopen, domain publik' },
  { id: 'gymnopedie', judul: 'Gymnopédie No. 1 (Satie)', suasana: 'piano, minimalis', kredit: 'Robin Alciatore, domain publik' },
  { id: 'mars', judul: 'Bridal Chorus (Wagner)', suasana: 'mars pengantin', kredit: 'Musopen, CC0' },
  { id: 'sukacita', judul: 'Jesu, Joy of Man’s Desiring (Bach)', suasana: 'paduan suara gereja', kredit: 'Gli Armonici, CC0' },
  { id: 'ave-maria', judul: 'Ave Maria (Bach/Gounod)', suasana: 'selo dan piano, rohani Katolik', kredit: 'John Michel dan Lisa Bergman, CC BY-SA 3.0, dipotong' },
  { id: 'gamelan', judul: 'Gamelan Keraton Yogyakarta', suasana: 'tradisional Jawa', kredit: 'RTB45, CC BY 4.0, dipotong' },
  { id: 'suling', judul: 'Nuansa gamelan dan suling', suasana: 'tradisional, dibuat komputer', kredit: '' },
]);

export const LAGU_SENDIRI = 'sendiri';
export const TANPA_LAGU = 'tanpa';
/** Preselected song for a new form. */
export const LAGU_BAWAAN = LAGU[0].id;

const PILIHAN = [...LAGU.map((l) => l.id), LAGU_SENDIRI, TANPA_LAGU];

/**
 * Links made before the built-in songs existed carry only a music URL or nothing. They keep playing
 * that URL or stay silent, because their owners never chose a built-in song.
 * @param {unknown} lagu
 * @param {unknown} musik
 * @returns {string} a valid song choice
 */
export function pilihanLagu(lagu, musik) {
  if (typeof lagu === 'string' && PILIHAN.includes(lagu)) return lagu;
  return musik ? LAGU_SENDIRI : TANPA_LAGU;
}

/**
 * @param {{ lagu: string, musik: string }} inv normalized invitation
 * @returns {string} audio URL, or '' when the invitation has no music
 */
export function sumberMusik({ lagu, musik }) {
  if (lagu === TANPA_LAGU) return '';
  return lagu === LAGU_SENDIRI ? musik : `assets/lagu/${lagu}.mp3`;
}

/**
 * @param {string} id song choice
 * @returns {string} credit line, or '' when the song needs none
 */
export function kreditLagu(id) {
  const lagu = LAGU.find((l) => l.id === id);
  return lagu?.kredit ? `${lagu.judul}, ${lagu.kredit}` : '';
}
