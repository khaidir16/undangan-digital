// Draws the invitation cover as a 1080 x 1920 image for WhatsApp and Instagram stories.
// Guest photos are left out: a canvas with pictures from other sites cannot be exported.

import { kamus } from './lib/bahasa.js';
import { formatTanggal, namaPendek } from './lib/format.js';
import { FONT, cariTemplat, denganFont, tokenWarna } from './lib/templat.js';

/** @typedef {import('./lib/schema.js').Invitation} Invitation */

const LEBAR = 1080;
const TINGGI = 1920;
const LEBAR_TEKS = 860;
const UKURAN_SUDUT = 330;
const JARAK_SUDUT = 48;

/**
 * Loads a decoration in the given color. The files have no width and height,
 * which Firefox needs before it draws an SVG on a canvas.
 * @param {string} berkas
 * @param {string} warna
 * @param {number} lebar
 * @param {number} tinggi
 */
async function muatHiasan(berkas, warna, lebar, tinggi) {
  const respons = await fetch(new URL(`assets/${berkas}.svg`, document.baseURI));
  if (!respons.ok) throw new Error(`Hiasan ${berkas} gagal dimuat.`);
  const svg = new DOMParser().parseFromString(await respons.text(), 'image/svg+xml');
  svg.documentElement.setAttribute('width', String(lebar));
  svg.documentElement.setAttribute('height', String(tinggi));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const gambar = new Image();
    gambar.src = url;
    await gambar.decode();
    const canvas = document.createElement('canvas');
    canvas.width = lebar;
    canvas.height = tinggi;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.drawImage(gambar, 0, 0, lebar, tinggi);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = warna;
    ctx.fillRect(0, 0, lebar, tinggi);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof tokenWarna>} w
 */
function gambarLatar(ctx, w) {
  const gradien = w.sampulGelap
    ? ctx.createRadialGradient(LEBAR / 2, TINGGI * 0.3, 0, LEBAR / 2, TINGGI * 0.3, TINGGI * 0.75)
    : ctx.createLinearGradient(0, 0, LEBAR * 0.5, TINGGI);
  gradien.addColorStop(0, w.sampul1);
  gradien.addColorStop(1, w.sampul2);
  ctx.fillStyle = gradien;
  ctx.fillRect(0, 0, LEBAR, TINGGI);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} warna
 * @param {boolean} adaSudut
 */
function gambarBingkai(ctx, warna, adaSudut) {
  if (adaSudut) return;
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, LEBAR - 120, TINGGI - 120);
  ctx.strokeRect(78, 78, LEBAR - 156, TINGGI - 156);
  ctx.restore();
}

/**
 * Writes one centered line and shrinks it until it fits.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} isi
 * @param {number} y baseline
 * @param {{ keluarga: string, ukuran: number, gaya?: string, berat?: number }} huruf
 */
function tulisBaris(ctx, isi, y, { keluarga, ukuran, gaya = 'normal', berat = 400 }) {
  let px = ukuran;
  do {
    ctx.font = `${gaya} ${berat} ${px}px "${keluarga}", serif`;
    px -= 4;
  } while (px > 24 && ctx.measureText(isi).width > LEBAR_TEKS);
  ctx.fillText(isi, LEBAR / 2, y);
}

/**
 * @param {Invitation} inv
 * @param {Document} dokumenFont document that has the template fonts loaded
 * @returns {Promise<Blob>} PNG image
 */
export async function gambarStory(inv, dokumenFont) {
  const tp = denganFont(cariTemplat(inv.tema), inv.font);
  const w = tokenWarna(tp);
  const t = kamus(inv.bahasa);
  const gaya = tp.font.namaMiring ? 'italic' : 'normal';
  await Promise.all([
    dokumenFont.fonts.load(`${gaya} 400 100px "${tp.font.nama}"`),
    dokumenFont.fonts.load(`400 40px "${tp.font.judul}"`),
    dokumenFont.fonts.load(`400 40px "${tp.font.badan}"`),
  ]);

  const adaSudut = tp.sudut !== 'none';
  const [ornamen, sudut] = await Promise.all([
    muatHiasan(tp.ornamen === 'klasik' ? 'ornamen' : `ornamen-${tp.ornamen}`, w.sampulTeks, 480, 80),
    adaSudut ? muatHiasan(`sudut-${tp.sudut}`, w.sampulTeks, UKURAN_SUDUT, UKURAN_SUDUT) : null,
  ]);

  // Fonts belong to a document, so the canvas has to come from the document that loaded them.
  const canvas = dokumenFont.createElement('canvas');
  canvas.width = LEBAR;
  canvas.height = TINGGI;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  gambarLatar(ctx, w);
  gambarBingkai(ctx, w.sampulTeks, adaSudut);
  if (sudut) {
    ctx.drawImage(sudut, JARAK_SUDUT, JARAK_SUDUT);
    ctx.save();
    ctx.translate(LEBAR - JARAK_SUDUT, TINGGI - JARAK_SUDUT);
    ctx.rotate(Math.PI);
    ctx.drawImage(sudut, 0, 0);
    ctx.restore();
  }

  ctx.fillStyle = w.sampulTeks;
  ctx.textAlign = 'center';
  const skala = Math.min(1.4, FONT[tp.font.nama]?.skala ?? 1);
  const mempelai = inv.urutan === 'wanita-pria' ? /** @type {const} */ (['wanita', 'pria']) : /** @type {const} */ (['pria', 'wanita']);
  const nama = { keluarga: tp.font.nama, ukuran: Math.round(170 * skala), gaya };
  tulisBaris(ctx, t.judulHalaman, 560, { keluarga: tp.font.badan, ukuran: 44 });
  ctx.drawImage(ornamen, (LEBAR - 480) / 2, 620);
  tulisBaris(ctx, namaPendek(inv[mempelai[0]], t[mempelai[0]]), 900, nama);
  tulisBaris(ctx, '&', 1040, { ...nama, ukuran: 100 });
  tulisBaris(ctx, namaPendek(inv[mempelai[1]], t[mempelai[1]]), 1210, nama);
  const acara = inv.acara.find((a) => a.tanggal);
  if (acara) {
    tulisBaris(ctx, formatTanggal(acara.tanggal, inv.bahasa), 1360, { keluarga: tp.font.judul, ukuran: 54 });
    if (acara.tempat) tulisBaris(ctx, acara.tempat, 1440, { keluarga: tp.font.badan, ukuran: 40 });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Gambar gagal dibuat.'))), 'image/png');
  });
}
