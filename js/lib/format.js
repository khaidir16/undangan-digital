import { teks } from './schema.js';

/** @typedef {import('./schema.js').Invitation} Invitation */
/** @typedef {import('./schema.js').Acara} Acara */

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const BULAN_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const OFFSET_JAM = { WIB: 7, WITA: 8, WIT: 9 };
const JAM_MS = 3600 * 1000;
const HARI_MS = 24 * JAM_MS;
const DURASI_BAWAAN_MS = 2 * JAM_MS;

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

export const PESAN_TAMU_INGGRIS = [
  'Dear {tamu},',
  '',
  'We are getting married, and we would be honored to have you celebrate with us.',
  '',
  'You can find the full details of the event here:',
  '{tautan}',
  '',
  'Your presence and your blessing would mean a great deal to us.',
  '',
  'Thank you.',
  '{pasangan}',
].join('\n');

/**
 * @param {string} isoDate YYYY-MM-DD
 * @param {string} [bahasa]
 * @returns {string} for example "Minggu, 14 Februari 2027" or "Sunday, 14 February 2027"
 */
export function formatTanggal(isoDate, bahasa = 'id') {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const [hari, bulan] = bahasa === 'en' ? [HARI_EN, BULAN_EN] : [HARI, BULAN];
  return `${hari[date.getUTCDay()]}, ${d} ${bulan[m - 1]} ${y}`;
}

/**
 * @param {Pick<Acara, 'mulai' | 'selesai' | 'zona'>} acara
 * @param {string} [bahasa]
 * @returns {string}
 */
export function formatJam({ mulai, selesai, zona }, bahasa = 'id') {
  if (!mulai) return '';
  if (bahasa === 'en') return selesai ? `${mulai}–${selesai} ${zona}` : `${mulai} ${zona} onwards`;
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
export function calendarStamp(ms) {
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
 * An event without a start time covers its whole day.
 * @param {Acara} acara
 * @returns {{ mulai: number, selesai: number }} epoch milliseconds
 */
export function rentangAcara(acara) {
  const mulai = eventStartMs(acara);
  if (!acara.mulai) return { mulai, selesai: mulai + HARI_MS };
  let selesai = acara.selesai ? toEpochMs(acara.tanggal, acara.selesai, acara.zona) : Number.NaN;
  // An end time at or before the start (e.g. 20.00–01.00) means the event runs past midnight.
  if (selesai <= mulai) selesai += HARI_MS;
  return { mulai, selesai: selesai > mulai ? selesai : mulai + DURASI_BAWAAN_MS };
}

/**
 * An invitation often leaves the end time open, so such an event counts as running until midnight.
 * @param {readonly Acara[]} daftar dated events, earliest first
 * @param {number} nowMs
 * @returns {{ jenis: 'menuju' | 'berlangsung' | 'lewat', sampai: number }} sampai is the time of the next change
 */
export function keadaanAcara(daftar, nowMs) {
  const berikutnya = daftar.find((a) => eventStartMs(a) > nowMs);
  if (berikutnya) return { jenis: 'menuju', sampai: eventStartMs(berikutnya) };
  const akhir = Math.max(...daftar.map((a) => {
    const { selesai } = rentangAcara(a);
    return a.selesai ? selesai : Math.max(selesai, toEpochMs(a.tanggal, '', a.zona) + HARI_MS);
  }));
  return akhir > nowMs ? { jenis: 'berlangsung', sampai: akhir } : { jenis: 'lewat', sampai: Infinity };
}

/**
 * @param {Pick<Acara, 'tanggal'>} acara
 * @returns {[string, string]} the day and the day after it as YYYYMMDD, because calendars exclude the end date
 */
export function tanggalSehari({ tanggal }) {
  const besok = new Date(Date.parse(`${tanggal}T00:00:00Z`) + HARI_MS).toISOString().slice(0, 10);
  return [tanggal.replace(/-/g, ''), besok.replace(/-/g, '')];
}

/**
 * @param {Acara} acara
 * @param {string} judul event title shown in the calendar
 * @returns {string}
 */
export function googleCalendarUrl(acara, judul) {
  const { mulai, selesai } = rentangAcara(acara);
  const waktu = acara.mulai ? [calendarStamp(mulai), calendarStamp(selesai)] : tanggalSehari(acara);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: judul,
    dates: waktu.join('/'),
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

const TEKS_RSVP = {
  id: {
    status: { hadir: 'Hadir', tidak: 'Tidak dapat hadir', ragu: 'Masih ragu' },
    orang: 'orang',
    buka: (/** @type {string} */ pasangan, /** @type {string} */ tamu) =>
      `Halo ${pasangan}, saya ${tamu} ingin mengonfirmasi kehadiran di acara pernikahan kalian.`,
    kehadiran: 'Kehadiran',
    ucapan: 'Ucapan dan doa',
  },
  en: {
    status: { hadir: 'Attending', tidak: 'Unable to attend', ragu: 'Not sure yet' },
    orang: 'guest(s)',
    buka: (/** @type {string} */ pasangan, /** @type {string} */ tamu) =>
      `Hello ${pasangan}, this is ${tamu}. I would like to reply to your wedding invitation.`,
    kehadiran: 'Attendance',
    ucapan: 'Message',
  },
};

/**
 * @param {string} nomor WhatsApp number in 62 form
 * @param {{ tamu: string, kehadiran: string, jumlah: number, ucapan: string, pasangan: string, bahasa?: string }} rsvp
 * @returns {string}
 */
export function rsvpWhatsAppUrl(nomor, { tamu, kehadiran, jumlah, ucapan, pasangan, bahasa = 'id' }) {
  const t = bahasa === 'en' ? TEKS_RSVP.en : TEKS_RSVP.id;
  const label = t.status[/** @type {keyof typeof t.status} */ (kehadiran)] ?? t.status.ragu;
  const status = kehadiran === 'hadir' ? `${label} (${jumlah} ${t.orang})` : label;
  const baris = [t.buka(pasangan, tamu), '', `${t.kehadiran}: ${status}`];
  if (ucapan) baris.push(`${t.ucapan}: ${ucapan}`);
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
