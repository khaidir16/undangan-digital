import { calendarStamp, lokasiAcara, rentangAcara, tanggalSehari } from './format.js';

const MAKS_BYTE_BARIS = 75;

/** @param {string} text */
function lindungi(text) {
  return text.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

/**
 * RFC 5545 limits a line to 75 bytes; longer lines continue after a line break and a space.
 * @param {string} baris
 */
function lipat(baris) {
  const encoder = new TextEncoder();
  const hasil = [];
  let sekarang = '';
  let panjang = 0;
  for (const huruf of baris) {
    const byte = encoder.encode(huruf).length;
    if (panjang + byte > MAKS_BYTE_BARIS) {
      hasil.push(sekarang);
      sekarang = ' ';
      panjang = 1;
    }
    sekarang += huruf;
    panjang += byte;
  }
  hasil.push(sekarang);
  return hasil.join('\r\n');
}

/**
 * Calendar file for Apple Calendar, Outlook, and other apps, with a reminder one day ahead.
 * @param {import('./schema.js').Acara} acara
 * @param {string} judul
 * @param {number} sekarangMs
 * @returns {string}
 */
export function buatIcs(acara, judul, sekarangMs) {
  const { mulai, selesai } = rentangAcara(acara);
  const [hari, besok] = tanggalSehari(acara);
  const waktu = acara.mulai
    ? [`DTSTART:${calendarStamp(mulai)}`, `DTEND:${calendarStamp(selesai)}`]
    : [`DTSTART;VALUE=DATE:${hari}`, `DTEND;VALUE=DATE:${besok}`];
  const id = `${calendarStamp(mulai)}-${judul.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Undangan Digital Gratis//ID',
    'BEGIN:VEVENT',
    `UID:${id}@undangan-digital`,
    `DTSTAMP:${calendarStamp(sekarangMs)}`,
    ...waktu,
    `SUMMARY:${lindungi(judul)}`,
    `LOCATION:${lindungi(lokasiAcara(acara))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${lindungi(judul)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(lipat).join('\r\n');
}
