import { el } from './lib/dom.js';
import { LAGU, LAGU_SENDIRI, TANPA_LAGU, kreditLagu, sumberMusik } from './lib/lagu.js';
import { safeUrl } from './lib/schema.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

const PETUNJUK_TAUTAN = 'Gunakan tautan langsung ke berkas MP3 yang boleh Anda pakai. Tautan YouTube atau Spotify tidak bisa diputar.';

function sumberTerpilih() {
  return sumberMusik({
    lagu: /** @type {HTMLSelectElement} */ ($('lagu')).value,
    musik: safeUrl(/** @type {HTMLInputElement} */ ($('musik')).value),
  });
}

export function renderPilihanLagu() {
  $('lagu').replaceChildren(
    ...LAGU.map(({ id, judul, suasana }) => el('option', { attrs: { value: id }, text: `${judul}: ${suasana}` })),
    el('option', { attrs: { value: LAGU_SENDIRI }, text: 'Lagu sendiri (tautan MP3)' }),
    el('option', { attrs: { value: TANPA_LAGU }, text: 'Tanpa musik' }),
  );
}

async function putar() {
  const audio = /** @type {HTMLAudioElement} */ ($('contoh-lagu'));
  const sumber = sumberTerpilih();
  if (!sumber) return;
  audio.src = sumber;
  try {
    await audio.play();
  } catch (error) {
    // Switching songs aborts the previous play() call; only a real failure needs a message.
    if (/** @type {DOMException} */ (error).name === 'AbortError') return;
    $('status-lagu').textContent = 'Lagu tidak bisa diputar. Periksa tautannya.';
  }
}

export function perbaruiInfoLagu() {
  const lagu = /** @type {HTMLSelectElement} */ ($('lagu')).value;
  const sendiri = lagu === LAGU_SENDIRI;
  const url = /** @type {HTMLInputElement} */ ($('musik')).value.trim();
  const salah = sendiri && !safeUrl(url);
  $('isian-musik').hidden = !sendiri;
  $('info-musik').textContent = salah && url ? 'Tautan harus diawali https:// dan lengkap.' : PETUNJUK_TAUTAN;
  $('info-musik').classList.toggle('peringatan', salah && Boolean(url));
  $('musik').setAttribute('aria-invalid', String(salah && Boolean(url)));
  const adaSumber = Boolean(sumberTerpilih());
  /** @type {HTMLButtonElement} */ ($('dengar-lagu')).disabled = !adaSumber;
  if (!adaSumber) /** @type {HTMLAudioElement} */ ($('contoh-lagu')).pause();
  const kredit = kreditLagu(lagu);
  $('kredit-lagu').textContent = kredit ? `Rekaman: ${kredit}.` : '';
}

export function pasangLagu() {
  const audio = /** @type {HTMLAudioElement} */ ($('contoh-lagu'));
  const tombol = $('dengar-lagu');
  const perbaruiTombol = () => { tombol.textContent = audio.paused ? 'Dengarkan' : 'Berhenti'; };
  audio.addEventListener('play', () => {
    $('status-lagu').textContent = '';
    perbaruiTombol();
  });
  audio.addEventListener('pause', perbaruiTombol);
  audio.addEventListener('ended', perbaruiTombol);
  tombol.addEventListener('click', () => {
    if (audio.paused) putar();
    else audio.pause();
  });
  $('lagu').addEventListener('change', () => {
    const sedangPutar = !audio.paused;
    audio.pause();
    $('status-lagu').textContent = '';
    perbaruiInfoLagu();
    if (sedangPutar) putar();
  });
}
