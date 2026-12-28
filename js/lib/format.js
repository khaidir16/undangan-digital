import { teks } from './schema.js';

/** @typedef {import('./schema.js').Invitation} Invitation */
/** @typedef {import('./schema.js').Acara} Acara */

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const OFFSET_JAM = { WIB: 7, WITA: 8, WIT: 9 };
const JAM_MS = 3600 * 1000;
const DURASI_BAWAAN_MS = 2 * JAM_MS;

export const SALAM = Object.freeze({
  umum: {
    buka: 'Salam bahagia',
    pembuka: 'Dengan penuh rasa syukur, kami bermaksud menyelenggarakan pernikahan kami dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    tutup: 'Terima kasih',
  },
  islam: {
    buka: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    pembuka: 'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    tutup: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
  },
  kristen: {
    buka: 'Salam sejahtera dalam kasih Tuhan Yesus Kristus',
    pembuka: 'Dengan penuh syukur atas kasih karunia Tuhan, kami bermaksud melangsungkan pemberkatan pernikahan kami dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Kehadiran serta doa Bapak/Ibu/Saudara/i merupakan berkat bagi kami.',
    tutup: 'Tuhan memberkati',
  },
  katolik: {
    buka: 'Salam damai dalam kasih Kristus',
    pembuka: 'Dengan penuh syukur atas rahmat Tuhan, kami bermaksud menerimakan Sakramen Perkawinan dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Kehadiran serta doa Bapak/Ibu/Saudara/i merupakan berkat bagi kami.',
    tutup: 'Berkah Dalem',
  },
  hindu: {
    buka: 'Om Swastiastu',
    pembuka: 'Atas asung kertha wara nugraha Ida Sang Hyang Widhi Wasa, kami bermaksud menyelenggarakan upacara pawiwahan kami dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    tutup: 'Om Shanti Shanti Shanti Om',
  },
  buddha: {
    buka: 'Namo Buddhaya',
    pembuka: 'Dengan penuh rasa syukur, kami bermaksud melangsungkan pemberkahan pernikahan kami dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    tutup: 'Sabbe Satta Bhavantu Sukhitatta',
  },
  konghucu: {
    buka: 'Wei De Dong Tian',
    pembuka: 'Dengan penuh rasa syukur kehadirat Tian, kami bermaksud melangsungkan pernikahan kami dan mengundang Bapak/Ibu/Saudara/i untuk hadir.',
    penutup: 'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    tutup: 'Shanzai',
  },
});

export const PESAN_TAMU_BAWAAN = [
  'Kepada Yth.',
  'Bapak/Ibu/Saudara/i {tamu}',
  '',
  'Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami.',
  '',
  'Informasi lengkap acara dapat dilihat di tautan berikut:',
  '{tautan}',
  '',
  'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
  '',
  'Terima kasih.',
  '{pasangan}',
].join('\n');

/**
 * @param {string} isoDate YYYY-MM-DD
 * @returns {string} for example "Minggu, 14 Februari 2027"
 */
export function formatTanggal(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${HARI[date.getUTCDay()]}, ${d} ${BULAN[m - 1]} ${y}`;
}

/**
 * @param {Pick<Acara, 'mulai' | 'selesai' | 'zona'>} acara
 * @returns {string}
 */
export function formatJam({ mulai, selesai, zona }) {
  if (!mulai) return '';
  const titik = (/** @type {string} */ t) => t.replace(':', '.');
  return selesai ? `${titik(mulai)}–${titik(selesai)} ${zona}` : `${titik(mulai)} ${zona} – selesai`;
}

/**
 * @param {string} isoDate
 * @param {string} time HH:MM
 * @param {string} zona
 * @returns {number} epoch milliseconds, NaN when the date is empty
 */
function toEpochMs(isoDate, time, zona) {
  if (!isoDate) return Number.NaN;
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  const offset = OFFSET_JAM[/** @type {keyof typeof OFFSET_JAM} */ (zona)] ?? OFFSET_JAM.WIB;
  return Date.UTC(y, m - 1, d, hh, mm) - offset * JAM_MS;
}

/**
 * @param {Pick<Acara, 'tanggal' | 'mulai' | 'zona'>} acara
 * @returns {number}
 */
export function eventStartMs({ tanggal, mulai, zona }) {
  return toEpochMs(tanggal, mulai, zona);
}

/**
 * @param {number} ms
 * @returns {string} for example 20270214T010000Z
 */
function calendarStamp(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * @param {Pick<Acara, 'tempat' | 'alamat'>} acara
 * @returns {string}
 */
export function lokasiAcara({ tempat, alamat }) {
  return [tempat, alamat.replace(/\n+/g, ', ')].filter(Boolean).join(', ');
}

/**
 * @param {Acara} acara
 * @param {string} judul event title shown in the calendar
 * @returns {string}
 */
export function googleCalendarUrl(acara, judul) {
  const start = eventStartMs(acara);
  let end = acara.selesai ? toEpochMs(acara.tanggal, acara.selesai, acara.zona) : Number.NaN;
  // An end time at or before the start (e.g. 20.00–01.00) means the event runs past midnight.
  if (end <= start) end += 24 * JAM_MS;
  if (!(end > start)) end = start + DURASI_BAWAAN_MS;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: judul,
    dates: `${calendarStamp(start)}/${calendarStamp(end)}`,
    location: lokasiAcara(acara),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/**
 * @param {Acara} acara
 * @returns {string}
 */
export function mapsLinkUrl(acara) {
  if (acara.peta) return acara.peta;
  return `https://www.google.com/maps/search/?api=1&${new URLSearchParams({ query: lokasiAcara(acara) })}`;
}

/**
 * @param {Acara} acara
 * @returns {string}
 */
export function mapsEmbedUrl(acara) {
  return `https://maps.google.com/maps?${new URLSearchParams({ q: lokasiAcara(acara), output: 'embed' })}`;
}

/**
 * @param {number} targetMs
 * @param {number} nowMs
 * @returns {{ hari: number, jam: number, menit: number, detik: number, lewat: boolean }}
 */
export function hitungMundur(targetMs, nowMs) {
  const selisih = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  return {
    hari: Math.floor(selisih / 86400),
    jam: Math.floor((selisih % 86400) / 3600),
    menit: Math.floor((selisih % 3600) / 60),
    detik: selisih % 60,
    lewat: targetMs <= nowMs,
  };
}

/**
 * @param {Invitation} inv
 * @returns {string}
 */
export function namaPasangan(inv) {
  const [a, b] = inv.urutan === 'wanita-pria' ? [inv.wanita, inv.pria] : [inv.pria, inv.wanita];
  return [namaPendek(a), namaPendek(b)].filter(Boolean).join(' & ');
}

/**
 * Nickname, else the first word of the full name, else the fallback.
 * @param {import('./schema.js').Mempelai} m
 * @param {string} [cadangan]
 * @returns {string}
 */
export function namaPendek(m, cadangan = '') {
  return m.panggilan || m.nama.split(' ')[0] || cadangan;
}

const LABEL_KEHADIRAN = { hadir: 'Hadir', tidak: 'Tidak dapat hadir', ragu: 'Masih ragu' };

/**
 * @param {string} nomor WhatsApp number in 62 form
 * @param {{ tamu: string, kehadiran: string, jumlah: number, ucapan: string, pasangan: string }} rsvp
 * @returns {string}
 */
export function rsvpWhatsAppUrl(nomor, { tamu, kehadiran, jumlah, ucapan, pasangan }) {
  const label = LABEL_KEHADIRAN[/** @type {keyof typeof LABEL_KEHADIRAN} */ (kehadiran)] ?? LABEL_KEHADIRAN.ragu;
  const status = kehadiran === 'hadir' ? `${label} (${jumlah} orang)` : label;
  const baris = [
    `Halo ${pasangan}, saya ${tamu} ingin mengonfirmasi kehadiran di acara pernikahan kalian.`,
    '',
    `Kehadiran: ${status}`,
  ];
  if (ucapan) baris.push(`Ucapan dan doa: ${ucapan}`);
  return `https://wa.me/${nomor}?${new URLSearchParams({ text: baris.join('\n') })}`;
}

export const JENIS_SARAN = Object.freeze({
  fitur: 'Saran fitur',
  masalah: 'Laporkan masalah',
  desain: 'Usul template atau font',
  lainnya: 'Lainnya',
});

/**
 * WhatsApp link that sends visitor feedback about this site to its developer.
 * @param {string} nomor WhatsApp number in 62 form
 * @param {{ jenis: string, nama: string, isi: string }} saran
 * @returns {string}
 */
export function saranWhatsAppUrl(nomor, { jenis, nama, isi }) {
  const label = Object.hasOwn(JENIS_SARAN, jenis) ? JENIS_SARAN[/** @type {keyof typeof JENIS_SARAN} */ (jenis)] : JENIS_SARAN.lainnya;
  const pengirim = nama.trim() ? `saya ${nama.trim()}, punya` : 'saya punya';
  const teks = `Halo Khaidir, ${pengirim} masukan untuk Undangan Digital Gratis.\n\nJenis: ${label}\n\n${isi.trim()}`;
  return `https://wa.me/${nomor}?${new URLSearchParams({ text: teks })}`;
}

/**
 * @param {string} template message with {tamu}, {tautan}, and {pasangan} placeholders
 * @param {{ tamu: string, tautan: string, pasangan: string }} nilai
 * @returns {string}
 */
export function isiPesanTamu(template, { tamu, tautan, pasangan }) {
  return template.split('{tamu}').join(tamu).split('{tautan}').join(tautan).split('{pasangan}').join(pasangan);
}

/**
 * @param {string} baseUrl URL of undangan.html without a hash
 * @param {string} encoded output of encodeData
 * @param {string} [tamu] guest name shown on the cover
 * @returns {string}
 */
export function tautanTamu(baseUrl, encoded, tamu = '') {
  const params = new URLSearchParams({ d: encoded });
  if (tamu) params.set('to', tamu);
  return `${baseUrl}#${params.toString().replace(/\+/g, '%20')}`;
}

/**
 * @param {string} hash location.hash, with or without the leading #
 * @returns {{ data: string, tamu: string, preview: boolean }}
 */
export function bacaHash(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return {
    data: params.get('d') ?? '',
    tamu: teks(params.get('to'), 80),
    preview: params.get('preview') === '1',
  };
}
