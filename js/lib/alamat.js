/** @param {string} halaman file name next to index.html */
function alamat(halaman) {
  const url = new URL(halaman, location.href);
  url.hash = '';
  url.search = '';
  return url.href;
}

export const BASIS_UNDANGAN = alamat('undangan.html');
export const BASIS_TAMU = alamat('tamu.html');
export const KUNCI_DRAF = 'undangan-digital:draf:v1';
