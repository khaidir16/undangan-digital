// The whole invitation lives in the link: JSON, compressed with deflate-raw, then base64url.
// The first character marks the format so older browsers can still create plain links.

const DEFLATE_PREFIX = 'z';
const PLAIN_PREFIX = 'p';

export const MAX_ENCODED_LENGTH = 30000;
export const MAX_DECODED_BYTES = 64 * 1024;

const PESAN_TIDAK_VALID = 'Tautan undangan tidak valid.';
const PESAN_RUSAK = 'Tautan undangan rusak atau terpotong. Minta tautan baru kepada pengirim.';
const PESAN_TERLALU_BESAR = 'Data undangan terlalu besar.';
const PESAN_TERLALU_PANJANG = 'Isi undangan terlalu panjang untuk satu tautan. Kurangi teks, foto, atau tautannya.';

export class LinkError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'LinkError';
  }
}

/** @returns {boolean} whether this browser supports the deflate-raw format */
function hasCompression() {
  try {
    new CompressionStream('deflate-raw');
    new DecompressionStream('deflate-raw');
    return true;
  } catch {
    // Missing constructors (old browsers) or no deflate-raw support (Chrome 80–102).
    return false;
  }
}

/**
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function bytesToBase64Url(bytes) {
  const CHUNK = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * @param {string} text
 * @returns {Uint8Array}
 */
function base64UrlToBytes(text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new LinkError(PESAN_RUSAK);
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  try {
    return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  } catch {
    throw new LinkError(PESAN_RUSAK);
  }
}

/**
 * Reads a stream to the end, but stops once it exceeds maxBytes so a crafted link cannot exhaust memory.
 * @param {ReadableStream<Uint8Array>} stream
 * @param {number} maxBytes
 * @returns {Promise<Uint8Array>}
 */
async function readLimited(stream, maxBytes) {
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel();
      throw new LinkError(PESAN_TERLALU_BESAR);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/**
 * @param {Uint8Array} bytes
 * @param {TransformStream<Uint8Array, Uint8Array>} transformer
 * @param {number} maxBytes
 * @returns {Promise<Uint8Array>}
 */
function pipeBytes(bytes, transformer, maxBytes) {
  return readLimited(new Blob([bytes]).stream().pipeThrough(transformer), maxBytes);
}

/**
 * Applies the limits of decodeData, so a link that cannot be opened is never handed out.
 * @param {unknown} data JSON-serializable value
 * @returns {Promise<string>}
 */
export async function encodeData(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (bytes.length > MAX_DECODED_BYTES) throw new LinkError(PESAN_TERLALU_PANJANG);
  const encoded = hasCompression()
    ? DEFLATE_PREFIX + bytesToBase64Url(await pipeBytes(bytes, new CompressionStream('deflate-raw'), Infinity))
    : PLAIN_PREFIX + bytesToBase64Url(bytes);
  if (encoded.length > MAX_ENCODED_LENGTH) throw new LinkError(PESAN_TERLALU_PANJANG);
  return encoded;
}

/**
 * @param {unknown} encoded
 * @returns {Promise<unknown>} parsed JSON, still untrusted
 */
export async function decodeData(encoded) {
  if (typeof encoded !== 'string' || encoded.length < 2 || encoded.length > MAX_ENCODED_LENGTH) {
    throw new LinkError(PESAN_TIDAK_VALID);
  }
  const prefix = encoded[0];
  if (prefix !== DEFLATE_PREFIX && prefix !== PLAIN_PREFIX) throw new LinkError(PESAN_TIDAK_VALID);

  const payload = base64UrlToBytes(encoded.slice(1));
  let bytes = payload;
  if (prefix === PLAIN_PREFIX && payload.length > MAX_DECODED_BYTES) throw new LinkError(PESAN_TERLALU_BESAR);
  if (prefix === DEFLATE_PREFIX) {
    if (!hasCompression()) {
      throw new LinkError('Peramban ini belum bisa membuka undangan. Perbarui peramban (Chrome, Safari, atau Firefox) Anda.');
    }
    try {
      bytes = await pipeBytes(payload, new DecompressionStream('deflate-raw'), MAX_DECODED_BYTES);
    } catch (error) {
      if (error instanceof LinkError) throw error;
      throw new LinkError(PESAN_RUSAK);
    }
  }

  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new LinkError(PESAN_RUSAK);
  }
}
