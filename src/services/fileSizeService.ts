export {
  reduceFileSizeLossless,
  type FileSizeReductionOptions,
  type FileSizeReductionResult,
} from './fileSizeReduceService';

export interface FileSizeExpansionOptions {
  targetBytes: number;
  skipIfAlreadyLargerOrEqual?: boolean;
  maxAllowedBytes?: number; // Strictly under 30MB by default
}

export interface FileSizeExpansionResult {
  blob: Blob;
  originalBytes: number;
  finalBytes: number;
  addedBytes: number;
  width?: number;
  height?: number;
  method: string;
  skipped: boolean;
  verified: boolean;
}

export const STRICT_MAX_UNDER_30MB_BYTES = 29 * 1024 * 1024 + 900 * 1024; // ~29.88 MB (strictly < 30MB)
export const MIN_1MB_BYTES = 1024 * 1024;

// Precomputed IEEE 802.3 CRC-32 table for valid PNG chunks
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array, initial = 0xffffffff): number {
  let c = initial >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function writeUint32BE(bytes: Uint8Array, offset: number, val: number): void {
  bytes[offset] = (val >>> 24) & 0xff;
  bytes[offset + 1] = (val >>> 16) & 0xff;
  bytes[offset + 2] = (val >>> 8) & 0xff;
  bytes[offset + 3] = val & 0xff;
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function writeUint32LE(bytes: Uint8Array, offset: number, val: number): void {
  bytes[offset] = val & 0xff;
  bytes[offset + 1] = (val >>> 8) & 0xff;
  bytes[offset + 2] = (val >>> 16) & 0xff;
  bytes[offset + 3] = (val >>> 24) & 0xff;
}

export function sanitizeMimeType(rawType?: string): string {
  const trimmed = typeof rawType === 'string' ? rawType.trim() : '';
  if (
    trimmed &&
    /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return 'application/octet-stream';
}

export function safeCreateBlob(data: Uint8Array, rawType?: string): Blob {
  const cleanType = sanitizeMimeType(rawType);
  const tight =
    data.byteOffset === 0 && data.byteLength === data.buffer.byteLength
      ? data
      : data.slice();

  try {
    return new Blob([tight as BlobPart], { type: cleanType });
  } catch {
    try {
      const fresh = new Uint8Array(tight.byteLength);
      fresh.set(tight);
      return new Blob([fresh.buffer], { type: 'application/octet-stream' });
    } catch (err: any) {
      throw new Error(
        `Could not create output file (${(tight.byteLength / (1024 * 1024)).toFixed(1)} MB): ${err?.message || 'memory limit exceeded'}.`
      );
    }
  }
}

export function parseImageDimensionsFromBytes(
  bytes: Uint8Array,
  ext: string
): { width: number; height: number } | null {
  const e = ext.toLowerCase();
  if (e === 'png') {
    if (
      bytes.length >= 24 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[12] === 0x49 &&
      bytes[13] === 0x48 &&
      bytes[14] === 0x44 &&
      bytes[15] === 0x52
    ) {
      const w = readUint32BE(bytes, 16);
      const h = readUint32BE(bytes, 20);
      return w > 0 && h > 0 ? { width: w, height: h } : null;
    }
    return null;
  }

  if (e === 'gif') {
    if (
      bytes.length >= 10 &&
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46
    ) {
      const w = bytes[6] | (bytes[7] << 8);
      const h = bytes[8] | (bytes[9] << 8);
      return w > 0 && h > 0 ? { width: w, height: h } : null;
    }
    return null;
  }

  if (e === 'webp') {
    if (
      bytes.length >= 30 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      const fourCC = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
      if (fourCC === 'VP8X' && bytes.length >= 30) {
        const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
        const h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
        return w > 0 && h > 0 ? { width: w, height: h } : null;
      }
      if (fourCC === 'VP8 ' && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
        const w = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
        const h = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
        return w > 0 && h > 0 ? { width: w, height: h } : null;
      }
      if (fourCC === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
        const bits = readUint32LE(bytes, 21);
        const w = (bits & 0x3fff) + 1;
        const h = ((bits >>> 14) & 0x3fff) + 1;
        return w > 0 && h > 0 ? { width: w, height: h } : null;
      }
    }
    return null;
  }

  if (e === 'jpg' || e === 'jpeg') {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let pos = 2;
    while (pos < bytes.length - 1) {
      if (bytes[pos] !== 0xff) break;
      while (pos < bytes.length && bytes[pos] === 0xff) pos++;
      if (pos >= bytes.length) break;
      const marker = bytes[pos++];
      if (marker === 0x00) continue;
      if (marker === 0xd9 || marker === 0xda) break;
      if ((marker >= 0xd0 && marker <= 0xd8) || marker === 0x01) continue;
      if (pos + 2 > bytes.length) break;
      const segLen = (bytes[pos] << 8) | bytes[pos + 1];
      if (segLen < 2 || pos + segLen > bytes.length) break;
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc &&
        segLen >= 7
      ) {
        const h = (bytes[pos + 3] << 8) | bytes[pos + 4];
        const w = (bytes[pos + 5] << 8) | bytes[pos + 6];
        return w > 0 && h > 0 ? { width: w, height: h } : null;
      }
      pos += segLen;
    }
    return null;
  }

  if (e === 'psd' || e === 'psb') {
    if (
      bytes.length >= 26 &&
      bytes[0] === 0x38 &&
      bytes[1] === 0x42 &&
      bytes[2] === 0x50 &&
      bytes[3] === 0x53
    ) {
      const h = readUint32BE(bytes, 14);
      const w = readUint32BE(bytes, 18);
      return w > 0 && h > 0 ? { width: w, height: h } : null;
    }
  }

  return null;
}

export async function getRasterDimensions(
  blob: Blob
): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      const dims = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return dims;
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  if (typeof Image === 'undefined' || typeof URL === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const dims = {
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Lossless JPEG expansion:
 * Walks the JPEG marker stream safely and inserts valid COM (0xFFFE) segments
 * immediately BEFORE SOS (0xFFDA). Zero re-encoding, bit-exact pixels & dimensions.
 */
function expandJpegLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Invalid JPEG file signature.');
  }

  let pos = 2;
  let sosOffset = -1;

  while (pos < bytes.length - 1) {
    if (bytes[pos] !== 0xff) {
      break;
    }
    while (pos < bytes.length && bytes[pos] === 0xff) {
      pos++;
    }
    if (pos >= bytes.length) break;

    const marker = bytes[pos];
    pos++;

    if (marker === 0x00) continue;
    if (marker === 0xd9) break; // EOI
    if (marker === 0xda) {
      // SOS (Start of Scan): insert padding right before this marker
      sosOffset = pos - 2;
      break;
    }
    // Standalone markers without length
    if ((marker >= 0xd0 && marker <= 0xd8) || marker === 0x01) {
      continue;
    }
    if (pos + 2 > bytes.length) break;
    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > bytes.length) break;
    pos += segLen;
  }

  if (sosOffset === -1) {
    throw new Error('Could not locate JPEG Start of Scan (SOS) marker.');
  }

  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  // Each COM segment: [FF, FE, lenHi, lenLo, ...payload]
  // Max payload per segment = 65530 (total segment overhead = 4 bytes, segLen field = payload + 2)
  const MAX_PAYLOAD = 65530;
  const chunks: Uint8Array[] = [];
  let remaining = needed;

  while (remaining > 0) {
    // Remaining must cover 4-byte segment overhead + payload
    const payloadLen =
      remaining <= 4
        ? 16
        : Math.min(MAX_PAYLOAD, remaining - 4);
    const segLenField = payloadLen + 2;
    const seg = new Uint8Array(4 + payloadLen);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLenField >> 8) & 0xff;
    seg[3] = segLenField & 0xff;
    seg.fill(0x20, 4); // Clean ASCII spaces (0x20)
    chunks.push(seg);
    remaining -= seg.length;
  }

  const totalInsertLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(bytes.length + totalInsertLen);
  result.set(bytes.subarray(0, sosOffset), 0);

  let writePos = sosOffset;
  for (const chunk of chunks) {
    result.set(chunk, writePos);
    writePos += chunk.length;
  }
  result.set(bytes.subarray(sosOffset), writePos);
  return result;
}

/**
 * Lossless PNG expansion:
 * Walks PNG chunks cleanly, verifies IEND, and inserts a valid CRC-32-verified
 * ancillary `tEXt` chunk right before `IEND`. Exact IHDR/IDAT pixels & alpha preserved.
 */
function expandPngLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33 || !PNG_SIG.every((b, i) => bytes[i] === b)) {
    throw new Error('Invalid PNG file signature.');
  }

  let pos = 8;
  let iendOffset = -1;

  while (pos + 12 <= bytes.length) {
    const chunkLen = readUint32BE(bytes, pos);
    const t0 = bytes[pos + 4];
    const t1 = bytes[pos + 5];
    const t2 = bytes[pos + 6];
    const t3 = bytes[pos + 7];
    // 'IEND' = 0x49 0x45 0x4E 0x44
    if (t0 === 0x49 && t1 === 0x45 && t2 === 0x4e && t3 === 0x44) {
      iendOffset = pos;
      break;
    }
    if (chunkLen > 0x7fffffff || chunkLen > bytes.length - pos - 12) break;
    pos = pos + 12 + chunkLen;
  }

  if (iendOffset === -1) {
    throw new Error('Could not locate PNG IEND chunk.');
  }

  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  // Build tEXt chunk: [len(4)][tEXt(4)]["Comment\0"(8) + spaces...][CRC32(4)]
  const prefix = new TextEncoder().encode('Comment\0');
  const overhead = 12 + prefix.length;
  const spaceCount = Math.max(16, needed - overhead);
  const dataLen = prefix.length + spaceCount;

  const chunk = new Uint8Array(12 + dataLen);
  writeUint32BE(chunk, 0, dataLen);
  chunk[4] = 0x74; // 't'
  chunk[5] = 0x45; // 'E'
  chunk[6] = 0x58; // 'X'
  chunk[7] = 0x74; // 't'
  chunk.set(prefix, 8);
  chunk.fill(0x20, 8 + prefix.length, 8 + dataLen);

  // PNG CRC covers chunk type (bytes 4..7) + chunk data (bytes 8..8+dataLen)
  const crc = crc32(chunk.subarray(4, 8 + dataLen));
  writeUint32BE(chunk, 8 + dataLen, crc);

  const result = new Uint8Array(bytes.length + chunk.length);
  result.set(bytes.subarray(0, iendOffset), 0);
  result.set(chunk, iendOffset);
  result.set(bytes.subarray(iendOffset), iendOffset + chunk.length);
  return result;
}

/**
 * Lossless WebP expansion:
 * Upgrades simple VP8/VP8L to valid extended VP8X container (preserving exact canvas
 * dimensions and alpha flag) or updates existing VP8X, then appends a compliant `XMP ` chunk.
 */
function expandWebpLossless(
  bytes: Uint8Array,
  targetBytes: number,
  dims: { width: number; height: number } | null
): Uint8Array {
  if (bytes.length < 20) {
    throw new Error('Invalid WebP RIFF container.');
  }
  const isRiff =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46;
  const isWebp =
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isRiff || !isWebp) {
    throw new Error('Invalid WebP RIFF container.');
  }

  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  const firstFourCC = String.fromCharCode(
    bytes[12],
    bytes[13],
    bytes[14],
    bytes[15]
  );

  const xmpStart = '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/">';
  const xmpEnd = '</x:xmpmeta><?xpacket end="w"?>';
  const enc = new TextEncoder();
  const xmpStartBytes = enc.encode(xmpStart);
  const xmpEndBytes = enc.encode(xmpEnd);

  const hasVp8x = firstFourCC === 'VP8X';
  const extraHeaderBytes = hasVp8x ? 0 : 18; // New VP8X chunk (8 + 10)
  const chunkHeaderOverhead = 8; // 'XMP ' + 4-byte LE size
  const minXmpLen = xmpStartBytes.length + xmpEndBytes.length;
  let xmpPayloadLen = Math.max(
    minXmpLen + 16,
    needed - extraHeaderBytes - chunkHeaderOverhead
  );
  // Ensure even length for clean RIFF alignment
  if (xmpPayloadLen % 2 !== 0) xmpPayloadLen++;

  const xmpChunk = new Uint8Array(8 + xmpPayloadLen);
  xmpChunk[0] = 0x58; // 'X'
  xmpChunk[1] = 0x4d; // 'M'
  xmpChunk[2] = 0x50; // 'P'
  xmpChunk[3] = 0x20; // ' '
  writeUint32LE(xmpChunk, 4, xmpPayloadLen);
  xmpChunk.set(xmpStartBytes, 8);
  xmpChunk.fill(
    0x20,
    8 + xmpStartBytes.length,
    8 + xmpPayloadLen - xmpEndBytes.length
  );
  xmpChunk.set(xmpEndBytes, 8 + xmpPayloadLen - xmpEndBytes.length);

  if (hasVp8x) {
    if (bytes.length < 21) {
      throw new Error('Invalid truncated WebP VP8X header.');
    }
    const result = new Uint8Array(bytes.length + xmpChunk.length);
    result.set(bytes, 0);
    // Set XMP flag bit (0x04) in VP8X flags byte at offset 20
    result[20] = result[20] | 0x04;
    result.set(xmpChunk, bytes.length);
    writeUint32LE(result, 4, result.length - 8);
    return result;
  }

  if (!dims || dims.width < 1 || dims.height < 1) {
    throw new Error('Could not determine WebP dimensions for safe VP8X header.');
  }

  // Detect alpha in VP8L header if present
  let hasAlpha = false;
  if (firstFourCC === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
    hasAlpha = (bytes[24] & 0x10) !== 0;
  }

  const vp8xChunk = new Uint8Array(18);
  vp8xChunk[0] = 0x56; // 'V'
  vp8xChunk[1] = 0x50; // 'P'
  vp8xChunk[2] = 0x38; // '8'
  vp8xChunk[3] = 0x58; // 'X'
  writeUint32LE(vp8xChunk, 4, 10);
  vp8xChunk[8] = (hasAlpha ? 0x10 : 0x00) | 0x04; // Alpha + XMP bit
  // 24-bit LE width - 1
  const wm1 = dims.width - 1;
  vp8xChunk[12] = wm1 & 0xff;
  vp8xChunk[13] = (wm1 >> 8) & 0xff;
  vp8xChunk[14] = (wm1 >> 16) & 0xff;
  // 24-bit LE height - 1
  const hm1 = dims.height - 1;
  vp8xChunk[15] = hm1 & 0xff;
  vp8xChunk[16] = (hm1 >> 8) & 0xff;
  vp8xChunk[17] = (hm1 >> 16) & 0xff;

  const bodyChunks = bytes.subarray(12);
  const result = new Uint8Array(12 + vp8xChunk.length + bodyChunks.length + xmpChunk.length);
  result.set(bytes.subarray(0, 12), 0);
  result.set(vp8xChunk, 12);
  result.set(bodyChunks, 12 + vp8xChunk.length);
  result.set(xmpChunk, 12 + vp8xChunk.length + bodyChunks.length);
  writeUint32LE(result, 4, result.length - 8);
  return result;
}

/**
 * Lossless GIF expansion:
 * Inserts a standard GIF Comment Extension block (21 FE ...) right before GIF trailer (3B).
 */
function expandGifLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  if (
    bytes.length < 14 ||
    bytes[0] !== 0x47 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46
  ) {
    throw new Error('Invalid GIF signature.');
  }

  let insertPos = bytes.length;
  if (bytes[bytes.length - 1] === 0x3b) {
    insertPos = bytes.length - 1;
  } else {
    throw new Error('Could not locate GIF trailer byte.');
  }

  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  // Build Comment Extension: [0x21, 0xFE, ...(sub-block len <= 255 + data), 0x00]
  const blocks: Uint8Array[] = [new Uint8Array([0x21, 0xfe])];
  let remaining = Math.max(4, needed - 3);
  while (remaining > 0) {
    const subLen = Math.min(255, Math.max(1, remaining - 1));
    const sub = new Uint8Array(1 + subLen);
    sub[0] = subLen;
    sub.fill(0x20, 1);
    blocks.push(sub);
    remaining -= sub.length;
  }
  blocks.push(new Uint8Array([0x00]));

  const insertLen = blocks.reduce((acc, b) => acc + b.length, 0);
  const result = new Uint8Array(bytes.length + insertLen);
  result.set(bytes.subarray(0, insertPos), 0);
  let pos = insertPos;
  for (const b of blocks) {
    result.set(b, pos);
    pos += b.length;
  }
  result.set(bytes.subarray(insertPos), pos);
  return result;
}

/**
 * Lossless PostScript / EPS expansion (supports both ASCII EPS and DOS Binary EPSF):
 * Inserts standard `% ...` PostScript comment lines cleanly before %%Trailer / %%EOF.
 */
function expandEpsLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  // Check for DOS Binary EPSF header: C5 D0 D3 C6
  const isDosBinary =
    bytes.length >= 30 &&
    bytes[0] === 0xc5 &&
    bytes[1] === 0xd0 &&
    bytes[2] === 0xd3 &&
    bytes[3] === 0xc6;

  let psStart = 0;
  let psEnd = bytes.length;
  if (isDosBinary) {
    const off = readUint32LE(bytes, 4);
    const psLen = readUint32LE(bytes, 8);
    if (off < bytes.length && psLen > 0) {
      psStart = off;
      psEnd = Math.min(bytes.length, off + psLen);
    }
  }

  const enc = new TextEncoder();
  const trailerMarker = enc.encode('%%Trailer');
  const eofMarker = enc.encode('%%EOF');

  const findMarkerInPs = (marker: Uint8Array): number => {
    const searchStart = Math.max(psStart, psEnd - 8192);
    for (let i = psEnd - marker.byteLength; i >= searchStart; i--) {
      let match = true;
      for (let j = 0; j < marker.byteLength; j++) {
        if (bytes[i + j] !== marker[j]) {
          match = false;
          break;
        }
      }
      if (match) return i;
    }
    return -1;
  };

  let insertPos = psEnd;
  const trailerIdx = findMarkerInPs(trailerMarker);
  if (trailerIdx !== -1) {
    insertPos = trailerIdx;
  } else {
    const eofIdx = findMarkerInPs(eofMarker);
    if (eofIdx !== -1) {
      insertPos = eofIdx;
    }
  }

  const lineStr =
    '% 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789\n';
  const headerStr = '\n% SNYMETADATA Lossless Size Buffer\n';
  const lineBytes = enc.encode(lineStr);
  const headerBytes = enc.encode(headerStr);
  const remainingForLines = Math.max(lineBytes.length, needed - headerBytes.length);
  const repeatCount = Math.ceil(remainingForLines / lineBytes.length);

  const paddingBytes = new Uint8Array(
    headerBytes.length + repeatCount * lineBytes.length
  );
  paddingBytes.set(headerBytes, 0);
  for (let i = 0; i < repeatCount; i++) {
    paddingBytes.set(lineBytes, headerBytes.length + i * lineBytes.length);
  }

  const result = new Uint8Array(bytes.length + paddingBytes.length);
  result.set(bytes.subarray(0, insertPos), 0);
  result.set(paddingBytes, insertPos);
  result.set(bytes.subarray(insertPos), insertPos + paddingBytes.length);

  // If DOS Binary EPSF, update PS length and shift any WMF/TIFF preview offsets after PS
  if (isDosBinary) {
    const oldPsLen = readUint32LE(bytes, 8);
    writeUint32LE(result, 8, oldPsLen + paddingBytes.length);
    const wmfOff = readUint32LE(bytes, 12);
    if (wmfOff >= psEnd && wmfOff > 0) {
      writeUint32LE(result, 12, wmfOff + paddingBytes.length);
    }
    const tiffOff = readUint32LE(bytes, 20);
    if (tiffOff >= psEnd && tiffOff > 0) {
      writeUint32LE(result, 20, tiffOff + paddingBytes.length);
    }
  }

  return result;
}

/**
 * Lossless PDF / PDF-based AI expansion:
 * Uses an ISO 32000-compliant Incremental Update so all existing object byte offsets
 * remain 100% intact and %%EOF stays within the final bytes.
 */
function expandPdfLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  const dec = new TextDecoder('latin1');
  const tailStart = Math.max(0, bytes.length - 8192);
  const tailText = dec.decode(bytes.subarray(tailStart));

  const startXrefMatches = [...tailText.matchAll(/startxref\s+(\d+)\s+%%EOF/g)];
  if (startXrefMatches.length === 0) {
    throw new Error('Could not locate PDF startxref / %%EOF marker.');
  }
  const lastStartXref = startXrefMatches[startXrefMatches.length - 1];
  const prevXrefOffset = parseInt(lastStartXref[1], 10);

  // Classic trailer vs PDF 1.5+ /Type /XRef stream check
  const trailerMatches = [...tailText.matchAll(/trailer\s*<<([\s\S]*?)>>/g)];
  const enc = new TextEncoder();

  const lineStr =
    '% 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789\n';
  const headerStr = '\n% SNYMETADATA Lossless Size Buffer\n';
  const lineBytes = enc.encode(lineStr);
  const headerBytes = enc.encode(headerStr);

  if (trailerMatches.length > 0) {
    const trailerBody = trailerMatches[trailerMatches.length - 1][1];
    const sizeMatch = trailerBody.match(/\/Size\s+(\d+)/);
    const rootMatch = trailerBody.match(/\/Root\s+(\d+\s+\d+\s+R)/);
    if (sizeMatch && rootMatch) {
      const sizeVal = sizeMatch[1];
      const rootRef = rootMatch[1];
      const infoMatch = trailerBody.match(/\/Info\s+(\d+\s+\d+\s+R)/);
      const infoPart = infoMatch ? ` /Info ${infoMatch[1]}` : '';

      const dummyFooterSample = `\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size ${sizeVal} /Root ${rootRef}${infoPart} /Prev ${prevXrefOffset} >>\nstartxref\n99999999\n%%EOF\n`;
      const commentNeeded = Math.max(
        lineBytes.length,
        needed - headerBytes.length - dummyFooterSample.length
      );
      const repeatCount = Math.ceil(commentNeeded / lineBytes.length);
      const padLen = headerBytes.length + repeatCount * lineBytes.length;

      const newXrefOffset = bytes.length + padLen + 1; // +1 for leading \n before xref
      const footerStr = `\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size ${sizeVal} /Root ${rootRef}${infoPart} /Prev ${prevXrefOffset} >>\nstartxref\n${newXrefOffset}\n%%EOF\n`;
      const footerBytes = enc.encode(footerStr);

      const result = new Uint8Array(bytes.length + padLen + footerBytes.length);
      result.set(bytes, 0);
      result.set(headerBytes, bytes.length);
      for (let i = 0; i < repeatCount; i++) {
        result.set(
          lineBytes,
          bytes.length + headerBytes.length + i * lineBytes.length
        );
      }
      result.set(footerBytes, bytes.length + padLen);
      return result;
    }
  }

  // Fallback for PDF 1.5+ /Type /XRef streams: parse /Size & /Root from the XRef stream near prevXrefOffset
  if (!Number.isFinite(prevXrefOffset) || prevXrefOffset < 0 || prevXrefOffset >= bytes.length) {
    throw new Error('Invalid PDF cross-reference offset.');
  }
  const xrefWindowStart = prevXrefOffset;
  const xrefWindowEnd = Math.min(bytes.length, xrefWindowStart + 4096);
  const xrefText = dec.decode(bytes.subarray(xrefWindowStart, xrefWindowEnd));
  const sizeMatch = xrefText.match(/\/Size\s+(\d+)/);
  const rootMatch = xrefText.match(/\/Root\s+(\d+\s+\d+\s+R)/);

  if (!sizeMatch || !rootMatch) {
    throw new Error('Could not parse PDF /XRef dictionary for safe incremental padding.');
  }

  const prevSize = parseInt(sizeMatch[1], 10);
  if (!Number.isFinite(prevSize) || prevSize <= 0) {
    throw new Error('Invalid PDF /Size value in /XRef dictionary.');
  }
  const rootRef = rootMatch[1];
  const newXrefObjNum = prevSize;
  const nextSize = prevSize + 1;

  const repeatCount = Math.ceil(
    Math.max(lineBytes.length, needed - headerBytes.length - 220) / lineBytes.length
  );
  const padLen = headerBytes.length + repeatCount * lineBytes.length;
  const newObjOffset = bytes.length + padLen + 1; // after leading '\n'

  // Minimal 1-entry cross-reference stream (W [1 4 1] => 6-byte entry for the new XRef object itself)
  const entry = new Uint8Array(6);
  entry[0] = 1; // type 1: uncompressed object at byte offset
  writeUint32BE(entry, 1, newObjOffset);
  entry[5] = 0;

  const streamPrefix = enc.encode(
    `\n${newXrefObjNum} 0 obj\n<< /Type /XRef /Size ${nextSize} /Root ${rootRef} /Prev ${prevXrefOffset} /Index [${newXrefObjNum} 1] /W [1 4 1] /Length 6 >>\nstream\n`
  );
  const streamSuffix = enc.encode(
    `\nendstream\nendobj\nstartxref\n${newObjOffset}\n%%EOF\n`
  );

  const result = new Uint8Array(
    bytes.length + padLen + streamPrefix.length + entry.length + streamSuffix.length
  );
  result.set(bytes, 0);
  result.set(headerBytes, bytes.length);
  for (let i = 0; i < repeatCount; i++) {
    result.set(
      lineBytes,
      bytes.length + headerBytes.length + i * lineBytes.length
    );
  }
  let pos = bytes.length + padLen;
  result.set(streamPrefix, pos);
  pos += streamPrefix.length;
  result.set(entry, pos);
  pos += entry.length;
  result.set(streamSuffix, pos);
  return result;
}

/**
 * Lossless SVG expansion:
 * Inserts a valid XML comment before </svg>, keeping all vector paths & viewBox untouched.
 */
function expandSvgLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  const dec = new TextDecoder('utf-8');
  const text = dec.decode(bytes);
  const closeIdx = text.lastIndexOf('</svg>');
  if (closeIdx === -1) {
    throw new Error('Invalid SVG file: missing </svg> closing tag.');
  }

  const enc = new TextEncoder();
  const prefix = '\n<!-- SNYMETADATA Lossless Size Buffer ';
  const suffix = ' -->\n';
  const spaceLen = Math.max(16, needed - prefix.length - suffix.length);
  const comment = prefix + ' '.repeat(spaceLen) + suffix;
  const newText = text.slice(0, closeIdx) + comment + text.slice(closeIdx);
  return enc.encode(newText);
}

/**
 * Lossless PSD/PSB expansion:
 * Appends neutral trailing zero buffer after Image Data (same safe pattern used by Freepik PSD packaging).
 */
function expandPsdLossless(bytes: Uint8Array, targetBytes: number): Uint8Array {
  if (
    bytes.length < 26 ||
    bytes[0] !== 0x38 ||
    bytes[1] !== 0x42 ||
    bytes[2] !== 0x50 ||
    bytes[3] !== 0x53
  ) {
    throw new Error('Invalid PSD/PSB signature.');
  }
  const needed = targetBytes - bytes.byteLength;
  if (needed <= 0) return bytes;

  const result = new Uint8Array(bytes.byteLength + needed);
  result.set(bytes, 0);
  return result;
}

export interface FileSizeExpansionBytesResult {
  bytes: Uint8Array | null;
  mimeType: string;
  originalBytes: number;
  finalBytes: number;
  addedBytes: number;
  width?: number;
  height?: number;
  method: string;
  skipped: boolean;
  verified: boolean;
}

export async function expandFileSizeLosslessBytes(
  file: File,
  options: FileSizeExpansionOptions
): Promise<FileSizeExpansionBytesResult> {
  const maxAllowed = Math.min(
    options.maxAllowedBytes ?? STRICT_MAX_UNDER_30MB_BYTES,
    STRICT_MAX_UNDER_30MB_BYTES
  );
  const safeTargetInput = Number.isFinite(options.targetBytes) ? options.targetBytes : MIN_1MB_BYTES;
  const clampedTarget = Math.max(
    MIN_1MB_BYTES,
    Math.min(maxAllowed, Math.round(safeTargetInput))
  );

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const isRaster = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext);

  if (options.skipIfAlreadyLargerOrEqual !== false && file.size >= clampedTarget) {
    if (file.size >= 30 * 1024 * 1024) {
      throw new Error(
        `Original file is already ${(file.size / (1024 * 1024)).toFixed(2)} MB (30 MB or larger).`
      );
    }
    const headSlice = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
    const origDims = isRaster ? parseImageDimensionsFromBytes(headSlice, ext) : null;
    return {
      bytes: null,
      mimeType: sanitizeMimeType(file.type),
      originalBytes: file.size,
      finalBytes: file.size,
      addedBytes: 0,
      width: origDims?.width,
      height: origDims?.height,
      method: 'Already within target range (untouched)',
      skipped: true,
      verified: true,
    };
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let origDims: { width: number; height: number } | null = isRaster
    ? parseImageDimensionsFromBytes(bytes, ext)
    : null;
  if (isRaster && !origDims) {
    origDims = await getRasterDimensions(file);
  }

  let outputBytes: Uint8Array;
  let method = '';

  if (ext === 'jpg' || ext === 'jpeg') {
    outputBytes = expandJpegLossless(bytes, clampedTarget);
    method = 'Lossless JPEG COM Segment';
  } else if (ext === 'png') {
    outputBytes = expandPngLossless(bytes, clampedTarget);
    method = 'Lossless PNG tEXt Chunk (CRC-32)';
  } else if (ext === 'webp') {
    outputBytes = expandWebpLossless(bytes, clampedTarget, origDims);
    method = 'Lossless WebP XMP/VP8X Chunk';
  } else if (ext === 'gif') {
    outputBytes = expandGifLossless(bytes, clampedTarget);
    method = 'Lossless GIF Comment Block';
  } else if (ext === 'eps' || ext === 'ps') {
    outputBytes = expandEpsLossless(bytes, clampedTarget);
    method = 'Lossless PostScript Comment Buffer';
  } else if (ext === 'ai') {
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 16));
    if (head.includes('%PDF-')) {
      outputBytes = expandPdfLossless(bytes, clampedTarget);
      method = 'Lossless PDF/AI Incremental Update';
    } else {
      outputBytes = expandEpsLossless(bytes, clampedTarget);
      method = 'Lossless PostScript AI Comment Buffer';
    }
  } else if (ext === 'pdf') {
    outputBytes = expandPdfLossless(bytes, clampedTarget);
    method = 'Lossless PDF Incremental Update';
  } else if (ext === 'svg') {
    outputBytes = expandSvgLossless(bytes, clampedTarget);
    method = 'Lossless SVG XML Comment';
  } else if (ext === 'psd' || ext === 'psb') {
    outputBytes = expandPsdLossless(bytes, clampedTarget);
    method = 'Lossless PSD Trailing Buffer';
  } else {
    throw new Error(
      `Unsupported format (.${ext || 'unknown'}). Supported: JPG, JPEG, PNG, WebP, GIF, EPS, AI, PDF, PSD, SVG.`
    );
  }

  if (outputBytes.byteLength >= 30 * 1024 * 1024) {
    throw new Error('Output exceeded strict < 30 MB limit.');
  }

  // Fast header verification (0.05ms, zero bitmap memory); falls back to decode only if header parse null
  let verified = true;
  if (isRaster && origDims) {
    const nextHeaderDims = parseImageDimensionsFromBytes(outputBytes, ext);
    if (nextHeaderDims) {
      if (
        nextHeaderDims.width !== origDims.width ||
        nextHeaderDims.height !== origDims.height
      ) {
        verified = false;
        throw new Error(
          'Integrity check failed after lossless expansion; original file kept safe.'
        );
      }
    } else {
      const checkBlob = safeCreateBlob(outputBytes, file.type);
      const nextDims = await getRasterDimensions(checkBlob);
      if (
        !nextDims ||
        nextDims.width !== origDims.width ||
        nextDims.height !== origDims.height
      ) {
        verified = false;
        throw new Error(
          'Integrity check failed after lossless expansion; original file kept safe.'
        );
      }
    }
  }

  const tightBytes =
    outputBytes.byteOffset === 0 && outputBytes.byteLength === outputBytes.buffer.byteLength
      ? outputBytes
      : outputBytes.slice();

  return {
    bytes: tightBytes,
    mimeType: sanitizeMimeType(file.type),
    originalBytes: file.size,
    finalBytes: tightBytes.byteLength,
    addedBytes: Math.max(0, tightBytes.byteLength - file.size),
    width: origDims?.width,
    height: origDims?.height,
    method,
    skipped: false,
    verified,
  };
}

/**
 * Expands a ready stock file's byte size cleanly without modifying dimensions, visual pixels,
 * compression quality, color space, or breaking format structure.
 */
export async function expandFileSizeLossless(
  file: File,
  options: FileSizeExpansionOptions
): Promise<FileSizeExpansionResult> {
  const res = await expandFileSizeLosslessBytes(file, options);
  const blob = res.bytes ? safeCreateBlob(res.bytes, res.mimeType) : file;
  return {
    blob,
    originalBytes: res.originalBytes,
    finalBytes: res.finalBytes,
    addedBytes: res.addedBytes,
    width: res.width,
    height: res.height,
    method: res.method,
    skipped: res.skipped,
    verified: res.verified,
  };
}

function writeUint16LE(bytes: Uint8Array, offset: number, val: number): void {
  bytes[offset] = val & 0xff;
  bytes[offset + 1] = (val >>> 8) & 0xff;
}

function writeUint64LE(bytes: Uint8Array, offset: number, val: number): void {
  const low = val >>> 0;
  const high = Math.floor(val / 4294967296) >>> 0;
  writeUint32LE(bytes, offset, low);
  writeUint32LE(bytes, offset + 4, high);
}

async function computeBlobCrc32(blob: Blob): Promise<number> {
  let c = 0xffffffff;
  if (typeof blob.stream === 'function') {
    const reader = blob.stream().getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          for (let i = 0; i < value.length; i++) {
            c = CRC32_TABLE[(c ^ value[i]) & 0xff] ^ (c >>> 8);
          }
        }
      }
      return (c ^ 0xffffffff) >>> 0;
    } catch (err) {
      try {
        await reader.cancel();
      } catch {
        // Ignore cancellation cleanup errors
      }
      throw err;
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // Ignore already-released reader locks
      }
    }
  }

  const CHUNK = 4 * 1024 * 1024;
  for (let off = 0; off < blob.size; off += CHUNK) {
    const sliceBuf = new Uint8Array(await blob.slice(off, Math.min(blob.size, off + CHUNK)).arrayBuffer());
    for (let i = 0; i < sliceBuf.length; i++) {
      c = CRC32_TABLE[(c ^ sliceBuf[i]) & 0xff] ^ (c >>> 8);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Builds a single spec-compliant STORE ZIP/ZIP64 Blob from any number of Blobs
 * without copying file payloads into JS heap, preventing multi-part splits and
 * "Can't construct the Blob" / out-of-memory errors on large (1 GB - 4 GB+) batches.
 */
export async function buildSingleStoreZipBlob(
  entries: Array<{ path: string; blob: Blob }>,
  onProgress?: (completed: number, total: number) => void
): Promise<Blob> {
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const blobParts: BlobPart[] = [];
  const cdRecords: Uint8Array[] = [];
  let offset = 0;
  let cdSize = 0;

  for (let idx = 0; idx < entries.length; idx++) {
    const { path, blob } = entries[idx];
    const cleanPath = path.replace(/^\/+/, '');
    const nameBytes = enc.encode(cleanPath);
    const size = blob.size;
    const crc = await computeBlobCrc32(blob);

    const needsZip64Size = size >= 0xffffffff;
    const localExtraLen = needsZip64Size ? 20 : 0;
    const localHeader = new Uint8Array(30 + nameBytes.length + localExtraLen);

    writeUint32LE(localHeader, 0, 0x04034b50); // Local File Header signature
    writeUint16LE(localHeader, 4, needsZip64Size ? 45 : 20); // Version needed
    writeUint16LE(localHeader, 6, 0x0800); // UTF-8 filename flag
    writeUint16LE(localHeader, 8, 0); // STORE
    writeUint16LE(localHeader, 10, dosTime);
    writeUint16LE(localHeader, 12, dosDate);
    writeUint32LE(localHeader, 14, crc);
    writeUint32LE(localHeader, 18, needsZip64Size ? 0xffffffff : size);
    writeUint32LE(localHeader, 22, needsZip64Size ? 0xffffffff : size);
    writeUint16LE(localHeader, 26, nameBytes.length);
    writeUint16LE(localHeader, 28, localExtraLen);
    localHeader.set(nameBytes, 30);

    if (needsZip64Size) {
      const exOff = 30 + nameBytes.length;
      writeUint16LE(localHeader, exOff, 0x0001);
      writeUint16LE(localHeader, exOff + 2, 16);
      writeUint64LE(localHeader, exOff + 4, size);
      writeUint64LE(localHeader, exOff + 12, size);
    }

    const localOffset = offset;
    blobParts.push(localHeader as BlobPart, blob);
    offset += localHeader.length + size;

    const needsZip64Offset = localOffset >= 0xffffffff;
    const cdExtraDataLen = (needsZip64Size ? 16 : 0) + (needsZip64Offset ? 8 : 0);
    const cdExtraLen = cdExtraDataLen > 0 ? 4 + cdExtraDataLen : 0;
    const cd = new Uint8Array(46 + nameBytes.length + cdExtraLen);

    writeUint32LE(cd, 0, 0x02014b50); // Central Directory Header signature
    writeUint16LE(cd, 4, 45); // Version made by
    writeUint16LE(cd, 6, needsZip64Size || needsZip64Offset ? 45 : 20);
    writeUint16LE(cd, 8, 0x0800); // UTF-8 filename flag
    writeUint16LE(cd, 10, 0); // STORE
    writeUint16LE(cd, 12, dosTime);
    writeUint16LE(cd, 14, dosDate);
    writeUint32LE(cd, 16, crc);
    writeUint32LE(cd, 20, needsZip64Size ? 0xffffffff : size);
    writeUint32LE(cd, 24, needsZip64Size ? 0xffffffff : size);
    writeUint16LE(cd, 28, nameBytes.length);
    writeUint16LE(cd, 30, cdExtraLen);
    writeUint16LE(cd, 32, 0); // Comment length
    writeUint16LE(cd, 34, 0); // Disk number start
    writeUint16LE(cd, 36, 0); // Internal attrs
    writeUint32LE(cd, 38, 0); // External attrs
    writeUint32LE(cd, 42, needsZip64Offset ? 0xffffffff : localOffset);
    cd.set(nameBytes, 46);

    if (cdExtraLen > 0) {
      let exOff = 46 + nameBytes.length;
      writeUint16LE(cd, exOff, 0x0001);
      writeUint16LE(cd, exOff + 2, cdExtraDataLen);
      exOff += 4;
      if (needsZip64Size) {
        writeUint64LE(cd, exOff, size);
        writeUint64LE(cd, exOff + 8, size);
        exOff += 16;
      }
      if (needsZip64Offset) {
        writeUint64LE(cd, exOff, localOffset);
      }
    }

    cdRecords.push(cd);
    cdSize += cd.length;

    if (onProgress) onProgress(idx + 1, entries.length);
    // Brief yield every file so UI stays smooth while hashing multi-GB batches
    await new Promise((r) => setTimeout(r, 0));
  }

  for (const cd of cdRecords) {
    blobParts.push(cd as BlobPart);
  }

  const cdOffset = offset;
  const count = entries.length;
  const needsZip64Eocd =
    count >= 0xffff || cdSize >= 0xffffffff || cdOffset >= 0xffffffff;

  if (needsZip64Eocd) {
    const zip64EocdOffset = cdOffset + cdSize;
    const z64Eocd = new Uint8Array(56);
    writeUint32LE(z64Eocd, 0, 0x06064b50); // Zip64 EOCD signature
    writeUint64LE(z64Eocd, 4, 44); // Remaining size
    writeUint16LE(z64Eocd, 12, 45);
    writeUint16LE(z64Eocd, 14, 45);
    writeUint32LE(z64Eocd, 16, 0);
    writeUint32LE(z64Eocd, 20, 0);
    writeUint64LE(z64Eocd, 24, count);
    writeUint64LE(z64Eocd, 32, count);
    writeUint64LE(z64Eocd, 40, cdSize);
    writeUint64LE(z64Eocd, 48, cdOffset);

    const z64Loc = new Uint8Array(20);
    writeUint32LE(z64Loc, 0, 0x07064b50); // Zip64 EOCD Locator signature
    writeUint32LE(z64Loc, 4, 0);
    writeUint64LE(z64Loc, 8, zip64EocdOffset);
    writeUint32LE(z64Loc, 16, 1);

    blobParts.push(z64Eocd as BlobPart, z64Loc as BlobPart);
  }

  const eocd = new Uint8Array(22);
  writeUint32LE(eocd, 0, 0x06054b50); // EOCD signature
  writeUint16LE(eocd, 4, 0);
  writeUint16LE(eocd, 6, 0);
  writeUint16LE(eocd, 8, count >= 0xffff ? 0xffff : count);
  writeUint16LE(eocd, 10, count >= 0xffff ? 0xffff : count);
  writeUint32LE(eocd, 12, cdSize >= 0xffffffff ? 0xffffffff : cdSize);
  writeUint32LE(eocd, 16, cdOffset >= 0xffffffff ? 0xffffffff : cdOffset);
  writeUint16LE(eocd, 20, 0);
  blobParts.push(eocd as BlobPart);

  return new Blob(blobParts, { type: 'application/zip' });
}
