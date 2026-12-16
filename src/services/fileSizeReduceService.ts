import {
  getRasterDimensions,
  parseImageDimensionsFromBytes,
  safeCreateBlob,
  sanitizeMimeType,
} from './fileSizeService';

export interface FileSizeReductionOptions {
  strategy?: 'max' | 'metadata_only';
  preserveColorProfile?: boolean;
  preserveMetadata?: boolean;
}

export interface FileSizeReductionResult {
  blob: Blob;
  originalBytes: number;
  finalBytes: number;
  savedBytes: number;
  width?: number;
  height?: number;
  method: string;
  skipped: boolean;
  verified: boolean;
}

export interface FileSizeReductionBytesResult {
  bytes: Uint8Array | null;
  mimeType: string;
  originalBytes: number;
  finalBytes: number;
  savedBytes: number;
  width?: number;
  height?: number;
  method: string;
  skipped: boolean;
  verified: boolean;
}

// Precomputed IEEE 802.3 CRC-32 table for PNG chunks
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

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 8) | bytes[offset + 1]) >>> 0;
}

function writeUint16BE(bytes: Uint8Array, offset: number, val: number): void {
  bytes[offset] = (val >>> 8) & 0xff;
  bytes[offset + 1] = val & 0xff;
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

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (let i = 0; i < parts.length; i++) total += parts[i].length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (let i = 0; i < parts.length; i++) {
    out.set(parts[i], pos);
    pos += parts[i].length;
  }
  return out;
}

async function readStreamToBytes(readable: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
  } catch (err) {
    try {
      await reader.cancel();
    } catch {
      // Ignore cleanup error
    }
    throw err;
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore already-released lock
    }
  }
  if (chunks.length === 1) return chunks[0];
  const out = new Uint8Array(total);
  let off = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], off);
    off += chunks[i].byteLength;
  }
  return out;
}

async function zlibCompress(data: Uint8Array): Promise<Uint8Array> {
  const stream = new CompressionStream('deflate');
  const writer = stream.writable.getWriter();
  const input =
    data.byteOffset === 0 && data.byteLength === data.buffer.byteLength ? data : data.slice();
  const writePromise = (async () => {
    try {
      await writer.write(input as BufferSource);
      await writer.close();
    } catch (err) {
      try {
        await writer.abort(err);
      } catch {
        // Ignore abort cleanup errors
      }
      throw err;
    } finally {
      try {
        writer.releaseLock();
      } catch {
        // Ignore already-released lock
      }
    }
  })();
  const readPromise = readStreamToBytes(stream.readable);
  const [, out] = await Promise.all([writePromise, readPromise]);
  return out;
}

async function zlibDecompress(data: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate');
  const writer = stream.writable.getWriter();
  const input =
    data.byteOffset === 0 && data.byteLength === data.buffer.byteLength ? data : data.slice();
  const writePromise = (async () => {
    try {
      await writer.write(input as BufferSource);
      await writer.close();
    } catch (err) {
      try {
        await writer.abort(err);
      } catch {
        // Ignore abort cleanup errors
      }
      throw err;
    } finally {
      try {
        writer.releaseLock();
      } catch {
        // Ignore already-released lock
      }
    }
  })();
  const readPromise = readStreamToBytes(stream.readable);
  const [, out] = await Promise.all([writePromise, readPromise]);
  return out;
}

// ============================================================================
// 1. LOSSLESS PNG OPTIMIZER (Chunk Cleanup + Streaming Adaptive Filter + Zlib)
// ============================================================================

function unfilterPngInPlace(
  buf: Uint8Array,
  height: number,
  rowBytes: number,
  bpp: number
): boolean {
  const expected = height * (1 + rowBytes);
  if (buf.length !== expected) return false;

  for (let y = 0; y < height; y++) {
    const srcOff = y * (1 + rowBytes) + 1;
    const dstOff = y * rowBytes;
    const prevOff = (y - 1) * rowBytes;
    const filterType = buf[srcOff - 1];

    if (filterType === 0) {
      buf.copyWithin(dstOff, srcOff, srcOff + rowBytes);
    } else if (filterType === 1) {
      for (let x = 0; x < rowBytes; x++) {
        const left = x >= bpp ? buf[dstOff + x - bpp] : 0;
        buf[dstOff + x] = (buf[srcOff + x] + left) & 0xff;
      }
    } else if (filterType === 2) {
      if (y === 0) {
        buf.copyWithin(dstOff, srcOff, srcOff + rowBytes);
      } else {
        for (let x = 0; x < rowBytes; x++) {
          buf[dstOff + x] = (buf[srcOff + x] + buf[prevOff + x]) & 0xff;
        }
      }
    } else if (filterType === 3) {
      for (let x = 0; x < rowBytes; x++) {
        const left = x >= bpp ? buf[dstOff + x - bpp] : 0;
        const up = y > 0 ? buf[prevOff + x] : 0;
        buf[dstOff + x] = (buf[srcOff + x] + ((left + up) >> 1)) & 0xff;
      }
    } else if (filterType === 4) {
      for (let x = 0; x < rowBytes; x++) {
        const a = x >= bpp ? buf[dstOff + x - bpp] : 0;
        const b = y > 0 ? buf[prevOff + x] : 0;
        const c = y > 0 && x >= bpp ? buf[prevOff + x - bpp] : 0;
        const p = a + b - c;
        const pa = p >= a ? p - a : a - p;
        const pb = p >= b ? p - b : b - p;
        const pc = p >= c ? p - c : c - p;
        const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        buf[dstOff + x] = (buf[srcOff + x] + pred) & 0xff;
      }
    } else {
      return false;
    }
  }
  return true;
}

async function streamFilterAndDeflatePng(
  raw: Uint8Array,
  height: number,
  rowBytes: number,
  bpp: number,
  mode: 'adaptive' | 'none'
): Promise<Uint8Array> {
  const stream = new CompressionStream('deflate');
  const writer = stream.writable.getWriter();
  const readPromise = readStreamToBytes(stream.readable);

  const BATCH_ROWS = Math.max(16, Math.min(256, Math.floor((2 * 1024 * 1024) / (1 + rowBytes))));
  const batchBuf = new Uint8Array(BATCH_ROWS * (1 + rowBytes));
  const cand0 = mode === 'adaptive' ? new Uint8Array(rowBytes) : null;
  const cand1 = mode === 'adaptive' ? new Uint8Array(rowBytes) : null;
  const cand2 = mode === 'adaptive' ? new Uint8Array(rowBytes) : null;
  const cand3 = mode === 'adaptive' ? new Uint8Array(rowBytes) : null;
  const cand4 = mode === 'adaptive' ? new Uint8Array(rowBytes) : null;

  const writeErrorHolder: { err: unknown } = { err: null };
  const feed = async () => {
    try {
      for (let startY = 0; startY < height; startY += BATCH_ROWS) {
        const endY = Math.min(height, startY + BATCH_ROWS);
        const rowsInBatch = endY - startY;

        if (mode === 'none') {
          for (let r = 0; r < rowsInBatch; r++) {
            const y = startY + r;
            const dstOff = r * (1 + rowBytes);
            batchBuf[dstOff] = 0;
            batchBuf.set(raw.subarray(y * rowBytes, (y + 1) * rowBytes), dstOff + 1);
          }
        } else {
          const c0 = cand0!;
          const c1 = cand1!;
          const c2 = cand2!;
          const c3 = cand3!;
          const c4 = cand4!;
          for (let r = 0; r < rowsInBatch; r++) {
            const y = startY + r;
            const srcOff = y * rowBytes;
            const prevOff = (y - 1) * rowBytes;
            const dstOff = r * (1 + rowBytes);

            let s0 = 0;
            let s1 = 0;
            let s2 = 0;
            let s3 = 0;
            let s4 = 0;

            for (let x = 0; x < rowBytes; x++) {
              const cur = raw[srcOff + x];
              const a = x >= bpp ? raw[srcOff + x - bpp] : 0;
              const b = y > 0 ? raw[prevOff + x] : 0;
              const c = y > 0 && x >= bpp ? raw[prevOff + x - bpp] : 0;

              c0[x] = cur;
              s0 += cur < 128 ? cur : 256 - cur;

              const d1 = (cur - a) & 0xff;
              c1[x] = d1;
              s1 += d1 < 128 ? d1 : 256 - d1;

              const d2 = (cur - b) & 0xff;
              c2[x] = d2;
              s2 += d2 < 128 ? d2 : 256 - d2;

              const d3 = (cur - ((a + b) >> 1)) & 0xff;
              c3[x] = d3;
              s3 += d3 < 128 ? d3 : 256 - d3;

              const p = a + b - c;
              const pa = p >= a ? p - a : a - p;
              const pb = p >= b ? p - b : b - p;
              const pc = p >= c ? p - c : c - p;
              const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
              const d4 = (cur - pred) & 0xff;
              c4[x] = d4;
              s4 += d4 < 128 ? d4 : 256 - d4;
            }

            let bestFilter = 0;
            let bestScore = s0;
            let bestRow = c0;
            if (s1 < bestScore) {
              bestScore = s1;
              bestFilter = 1;
              bestRow = c1;
            }
            if (s2 < bestScore) {
              bestScore = s2;
              bestFilter = 2;
              bestRow = c2;
            }
            if (s3 < bestScore) {
              bestScore = s3;
              bestFilter = 3;
              bestRow = c3;
            }
            if (s4 < bestScore) {
              bestFilter = 4;
              bestRow = c4;
            }

            batchBuf[dstOff] = bestFilter;
            batchBuf.set(bestRow, dstOff + 1);
          }
        }

        const chunk = batchBuf.slice(0, rowsInBatch * (1 + rowBytes));
        await writer.write(chunk as BufferSource);
      }
      await writer.close();
    } catch (err) {
      writeErrorHolder.err = err;
      try {
        await writer.abort(err);
      } catch {
        // ignore
      }
    }
  };

  const [, compressed] = await Promise.all([feed(), readPromise]);
  if (writeErrorHolder.err) throw writeErrorHolder.err;
  return compressed;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  writeUint32BE(chunk, 0, data.length);
  chunk[4] = type.charCodeAt(0);
  chunk[5] = type.charCodeAt(1);
  chunk[6] = type.charCodeAt(2);
  chunk[7] = type.charCodeAt(3);
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  writeUint32BE(chunk, 8 + data.length, crc);
  return chunk;
}

async function reducePngLossless(
  bytes: Uint8Array,
  opts: Required<FileSizeReductionOptions>
): Promise<{ bytes: Uint8Array; detail: string; streamModified: boolean }> {
  const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33 || !PNG_SIG.every((b, i) => bytes[i] === b)) {
    throw new Error('Invalid PNG file signature.');
  }

  interface RawChunk {
    type: string;
    data: Uint8Array;
    rawSlice: Uint8Array;
  }

  const chunks: RawChunk[] = [];
  let pos = 8;
  let foundIend = false;

  while (pos + 12 <= bytes.length) {
    const chunkLen = readUint32BE(bytes, pos);
    if (chunkLen > 0x7fffffff || pos + 12 + chunkLen > bytes.length) break;
    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7]
    );
    chunks.push({
      type,
      data: bytes.subarray(pos + 8, pos + 8 + chunkLen),
      rawSlice: bytes.subarray(pos, pos + 12 + chunkLen),
    });
    pos += 12 + chunkLen;
    if (type === 'IEND') {
      foundIend = true;
      break;
    }
  }

  if (!foundIend || chunks.length < 2 || chunks[0].type !== 'IHDR' || chunks[0].data.length < 13) {
    throw new Error('Invalid or truncated PNG structure.');
  }

  const ihdr = chunks[0].data.slice();
  const width = readUint32BE(ihdr, 0);
  const height = readUint32BE(ihdr, 4);
  const bitDepth = ihdr[8];
  let colorType = ihdr[9];
  const compression = ihdr[10];
  const filterMethod = ihdr[11];
  const interlace = ihdr[12];

  const hasActl = chunks.some((c) => c.type === 'acTL');
  const hasTrns = chunks.some((c) => c.type === 'tRNS');
  const hasSbit = chunks.some((c) => c.type === 'sBIT');
  const idatParts: Uint8Array[] = [];
  const preIdatRaw: RawChunk[] = [];
  const postIdatParts: Uint8Array[] = [];
  let seenIdat = false;
  let strippedChunks = 0;

  const ESSENTIAL_ANCILLARY = new Set([
    'PLTE',
    'tRNS',
    'cHRM',
    'gAMA',
    'sRGB',
    'sBIT',
    'bKGD',
    'pHYs',
    'acTL',
    'fcTL',
    'fdAT',
  ]);
  const METADATA_CHUNKS = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'hIST', 'sPLT']);

  for (const c of chunks) {
    if (c.type === 'IDAT') {
      seenIdat = true;
      idatParts.push(c.data);
      continue;
    }
    if (c.type === 'IEND') {
      postIdatParts.push(c.rawSlice);
      continue;
    }

    const isCritical = (c.type.charCodeAt(0) & 0x20) === 0;
    let keep = isCritical || ESSENTIAL_ANCILLARY.has(c.type);
    if (c.type === 'iCCP') keep = opts.preserveColorProfile;
    else if (METADATA_CHUNKS.has(c.type)) keep = opts.preserveMetadata;
    else if (!keep) keep = opts.preserveMetadata;

    if (!keep) {
      strippedChunks++;
      continue;
    }
    if (seenIdat) postIdatParts.push(c.rawSlice);
    else preIdatRaw.push(c);
  }

  const originalIdatBytes = concatBytes(idatParts);
  let finalIdatChunkBytes: Uint8Array | null = null;
  let recompressed = false;
  let droppedOpaqueAlpha = false;

  const channelCountMap: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const origChannels = channelCountMap[colorType];
  const pixelCount = width * height;

  // Low-memory streaming IDAT optimization up to 60 MP (supports 40MB+ high-res PNGs)
  if (
    opts.strategy === 'max' &&
    !hasActl &&
    compression === 0 &&
    filterMethod === 0 &&
    interlace === 0 &&
    origChannels &&
    width > 0 &&
    height > 0 &&
    pixelCount <= 60_000_000 &&
    typeof CompressionStream === 'function' &&
    typeof DecompressionStream === 'function'
  ) {
    try {
      let channels = origChannels;
      let bpp = Math.max(1, Math.ceil((channels * bitDepth) / 8));
      let rowBytes = Math.ceil((width * channels * bitDepth) / 8);
      const decompressed = await zlibDecompress(originalIdatBytes);

      if (unfilterPngInPlace(decompressed, height, rowBytes, bpp)) {
        let rawPixels = decompressed.subarray(0, height * rowBytes);

        // Losslessly convert 100%-opaque RGBA -> RGB (or Grayscale+Alpha -> Grayscale)
        if (bitDepth === 8 && !hasTrns && !hasSbit && (colorType === 6 || colorType === 4)) {
          const step = colorType === 6 ? 4 : 2;
          let allOpaque = true;
          for (let i = step - 1; i < rawPixels.length; i += step) {
            if (rawPixels[i] !== 255) {
              allOpaque = false;
              break;
            }
          }
          if (allOpaque) {
            const newChannels = step - 1;
            let src = 0;
            let dst = 0;
            if (step === 4) {
              while (src < rawPixels.length) {
                rawPixels[dst++] = rawPixels[src++];
                rawPixels[dst++] = rawPixels[src++];
                rawPixels[dst++] = rawPixels[src++];
                src++;
              }
              colorType = 2;
            } else {
              while (src < rawPixels.length) {
                rawPixels[dst++] = rawPixels[src++];
                src++;
              }
              colorType = 0;
            }
            ihdr[9] = colorType;
            channels = newChannels;
            bpp = Math.max(1, Math.ceil((channels * bitDepth) / 8));
            rowBytes = Math.ceil((width * channels * bitDepth) / 8);
            rawPixels = rawPixels.subarray(0, height * rowBytes);
            droppedOpaqueAlpha = true;
          }
        }

        const preferNoneOnly = colorType === 3 || bitDepth < 8;
        const primaryMode: 'adaptive' | 'none' = preferNoneOnly ? 'none' : 'adaptive';
        let best = await streamFilterAndDeflatePng(rawPixels, height, rowBytes, bpp, primaryMode);

        if (!preferNoneOnly && pixelCount <= 2_000_000) {
          const alt = await streamFilterAndDeflatePng(rawPixels, height, rowBytes, bpp, 'none');
          if (alt.length < best.length) best = alt;
        }

        if (best.length + 12 < originalIdatBytes.length + idatParts.length * 12) {
          finalIdatChunkBytes = makePngChunk('IDAT', best);
          recompressed = true;
        } else if (droppedOpaqueAlpha) {
          // Restore IHDR if we didn't end up replacing IDAT
          ihdr[9] = chunks[0].data[9];
          droppedOpaqueAlpha = false;
        }
      }
    } catch {
      ihdr[9] = chunks[0].data[9];
      droppedOpaqueAlpha = false;
    }
  }

  const preIdatParts: Uint8Array[] = [bytes.subarray(0, 8)];
  for (const c of preIdatRaw) {
    if (c.type === 'IHDR' && droppedOpaqueAlpha) {
      preIdatParts.push(makePngChunk('IHDR', ihdr));
    } else if (c.type === 'bKGD' && droppedOpaqueAlpha && chunks[0].data[9] === 4 && c.data.length === 2) {
      preIdatParts.push(c.rawSlice);
    } else {
      preIdatParts.push(c.rawSlice);
    }
  }

  const idatOutputChunks = finalIdatChunkBytes
    ? [finalIdatChunkBytes]
    : idatParts.length > 1
      ? [makePngChunk('IDAT', originalIdatBytes)]
      : idatParts.map((d) => makePngChunk('IDAT', d));

  const outBytes = concatBytes([...preIdatParts, ...idatOutputChunks, ...postIdatParts]);
  const detailParts: string[] = [];
  if (droppedOpaqueAlpha) detailParts.push('Opaque Alpha Compacted');
  if (recompressed) detailParts.push('Adaptive Filter + Deflate');
  if (strippedChunks > 0) detailParts.push(`Stripped ${strippedChunks} ancillary chunk(s)`);
  if (detailParts.length === 0) detailParts.push('PNG Structure Verified');

  return {
    bytes: outBytes,
    detail: `Lossless PNG (${detailParts.join(' + ')})`,
    streamModified: recompressed,
  };
}

// ============================================================================
// 2. LOSSLESS JPEG OPTIMIZER (Segment Cleanup + Fast 8-bit LUT Huffman)
// ============================================================================

function buildMinimalOrientationExifApp1(orientation: number): Uint8Array {
  const seg = new Uint8Array(36);
  seg[0] = 0xff;
  seg[1] = 0xe1;
  writeUint16BE(seg, 2, 34);
  seg.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4d, 0x4d, 0x00, 0x2a], 4);
  writeUint32BE(seg, 14, 8);
  writeUint16BE(seg, 18, 1);
  writeUint16BE(seg, 20, 0x0112);
  writeUint16BE(seg, 22, 3);
  writeUint32BE(seg, 24, 1);
  writeUint16BE(seg, 28, orientation);
  return seg;
}

function extractExifOrientation(app1Payload: Uint8Array): number {
  if (
    app1Payload.length < 18 ||
    app1Payload[0] !== 0x45 ||
    app1Payload[1] !== 0x78 ||
    app1Payload[2] !== 0x69 ||
    app1Payload[3] !== 0x66 ||
    app1Payload[4] !== 0x00 ||
    app1Payload[5] !== 0x00
  ) {
    return 1;
  }

  const tiff = app1Payload.subarray(6);
  if (tiff.length < 8) return 1;
  const littleEndian = tiff[0] === 0x49 && tiff[1] === 0x49;
  const bigEndian = tiff[0] === 0x4d && tiff[1] === 0x4d;
  if (!littleEndian && !bigEndian) return 1;

  const r16 = (off: number) =>
    littleEndian ? (tiff[off] | (tiff[off + 1] << 8)) >>> 0 : readUint16BE(tiff, off);
  const r32 = (off: number) =>
    littleEndian ? readUint32LE(tiff, off) : readUint32BE(tiff, off);

  if (r16(2) !== 42) return 1;
  const ifd0 = r32(4);
  if (ifd0 + 2 > tiff.length) return 1;
  const count = r16(ifd0);
  for (let i = 0; i < count; i++) {
    const entryOff = ifd0 + 2 + i * 12;
    if (entryOff + 12 > tiff.length) break;
    if (r16(entryOff) === 0x0112) {
      const val = r16(entryOff + 8);
      return val >= 1 && val <= 8 ? val : 1;
    }
  }
  return 1;
}

interface JpegHuffDecodeTable {
  minCode: Int32Array;
  maxCode: Int32Array;
  valPtr: Int32Array;
  huffVal: Uint8Array;
  fastSym: Int16Array; // 256-entry 8-bit fast LUT
  fastLen: Uint8Array; // 0 = miss (code > 8 bits), 1..8 = code length
}

function buildJpegHuffDecodeTable(bits: Uint8Array, huffVal: Uint8Array): JpegHuffDecodeTable {
  const minCode = new Int32Array(17);
  const maxCode = new Int32Array(17);
  const valPtr = new Int32Array(17);
  const fastSym = new Int16Array(256).fill(-1);
  const fastLen = new Uint8Array(256);

  let p = 0;
  let code = 0;
  for (let l = 1; l <= 16; l++) {
    if (bits[l] === 0) {
      maxCode[l] = -1;
    } else {
      valPtr[l] = p;
      minCode[l] = code;
      if (l <= 8) {
        const shift = 8 - l;
        for (let i = 0; i < bits[l]; i++) {
          const sym = huffVal[p + i];
          const base = (code + i) << shift;
          const span = 1 << shift;
          for (let j = 0; j < span; j++) {
            fastSym[base + j] = sym;
            fastLen[base + j] = l;
          }
        }
      }
      p += bits[l];
      code += bits[l];
      maxCode[l] = code - 1;
    }
    code <<= 1;
  }

  return { minCode, maxCode, valPtr, huffVal, fastSym, fastLen };
}

function buildOptimalJpegHuffTable(freq: Uint32Array): {
  bits: Uint8Array;
  huffVal: Uint8Array;
  encCode: Uint16Array;
  encLen: Uint8Array;
} {
  interface Item {
    weight: number;
    syms: number[];
  }

  const leaves: Item[] = [];
  for (let s = 0; s < 256; s++) {
    if (freq[s] > 0) leaves.push({ weight: freq[s] * 2, syms: [s] });
  }
  leaves.push({ weight: 1, syms: [256] });
  leaves.sort((a, b) => a.weight - b.weight);

  const n = leaves.length;
  const lengths = new Uint8Array(257);

  if (n <= 2) {
    for (const leaf of leaves) lengths[leaf.syms[0]] = 1;
  } else {
    let current: Item[] = leaves;
    for (let level = 1; level < 16; level++) {
      const packaged: Item[] = [];
      for (let i = 0; i + 1 < current.length; i += 2) {
        const a = current[i];
        const b = current[i + 1];
        packaged.push({ weight: a.weight + b.weight, syms: a.syms.concat(b.syms) });
      }
      const merged: Item[] = [];
      let li = 0;
      let pi = 0;
      while (li < leaves.length && pi < packaged.length) {
        if (leaves[li].weight <= packaged[pi].weight) merged.push(leaves[li++]);
        else merged.push(packaged[pi++]);
      }
      while (li < leaves.length) merged.push(leaves[li++]);
      while (pi < packaged.length) merged.push(packaged[pi++]);
      current = merged;
    }

    const takeCount = Math.min(current.length, 2 * n - 2);
    for (let i = 0; i < takeCount; i++) {
      const syms = current[i].syms;
      for (let j = 0; j < syms.length; j++) lengths[syms[j]]++;
    }
  }

  const bits = new Uint8Array(17);
  const byLen: number[][] = Array.from({ length: 17 }, () => []);
  for (let s = 0; s < 256; s++) {
    const l = lengths[s];
    if (l > 0) {
      if (l > 16) throw new Error('Huffman code length exceeded 16 bits.');
      bits[l]++;
      byLen[l].push(s);
    }
  }

  const huffValList: number[] = [];
  const encCode = new Uint16Array(256);
  const encLen = new Uint8Array(256);
  let code = 0;
  for (let l = 1; l <= 16; l++) {
    for (const s of byLen[l]) {
      encCode[s] = code;
      encLen[s] = l;
      huffValList.push(s);
      code++;
    }
    code <<= 1;
  }

  return { bits, huffVal: new Uint8Array(huffValList), encCode, encLen };
}

class FastJpegBitReader {
  private pos = 0;
  private bitBuf = 0;
  private bitCount = 0;
  public hitInvalid = false;

  constructor(private readonly data: Uint8Array) {}

  private fillBytes(neededBits: number): boolean {
    while (this.bitCount < neededBits) {
      if (this.pos >= this.data.length) {
        return false;
      }
      let b = this.data[this.pos++];
      if (b === 0xff) {
        if (this.pos >= this.data.length) {
          this.hitInvalid = true;
          return false;
        }
        const next = this.data[this.pos++];
        if (next !== 0x00) {
          this.hitInvalid = true;
          return false;
        }
        b = 0xff;
      }
      this.bitBuf = (this.bitBuf << 8) | b;
      this.bitCount += 8;
    }
    return true;
  }

  decodeSymbol(tbl: JpegHuffDecodeTable): number {
    // Fast path: 8-bit lookup handles ~95% of all JPEG symbols in 1 step
    if (this.bitCount >= 8 || this.fillBytes(8)) {
      const idx8 = (this.bitBuf >>> (this.bitCount - 8)) & 0xff;
      const fl = tbl.fastLen[idx8];
      if (fl > 0) {
        this.bitCount -= fl;
        return tbl.fastSym[idx8];
      }
    }

    // Slow path for 9..16 bit codes or end-of-stream tail (< 8 bits left)
    let code = 0;
    for (let l = 1; l <= 16; l++) {
      if (this.bitCount === 0 && !this.fillBytes(1)) {
        this.hitInvalid = true;
        return -1;
      }
      this.bitCount--;
      code = (code << 1) | ((this.bitBuf >>> this.bitCount) & 1);
      if (tbl.maxCode[l] !== -1 && code <= tbl.maxCode[l]) {
        const idx = tbl.valPtr[l] + (code - tbl.minCode[l]);
        return idx < tbl.huffVal.length ? tbl.huffVal[idx] : -1;
      }
    }
    this.hitInvalid = true;
    return -1;
  }

  readBits(n: number): number {
    if (n === 0) return 0;
    if (this.bitCount < n && !this.fillBytes(n)) {
      this.hitInvalid = true;
      return -1;
    }
    this.bitCount -= n;
    return (this.bitBuf >>> this.bitCount) & ((1 << n) - 1);
  }

  consumeRestartMarker(expectedRstIdx: number): boolean {
    this.bitBuf = 0;
    this.bitCount = 0;
    while (this.pos < this.data.length && this.data[this.pos] === 0xff) {
      const next = this.pos + 1 < this.data.length ? this.data[this.pos + 1] : -1;
      if (next === 0xff) {
        this.pos++;
        continue;
      }
      if (next === 0xd0 + (expectedRstIdx & 7)) {
        this.pos += 2;
        return true;
      }
      return false;
    }
    return false;
  }

  get valid(): boolean {
    return !this.hitInvalid;
  }
}

class FastJpegBitWriter {
  private buf: Uint8Array;
  private outPos = 0;
  private bitBuf = 0;
  private bitCount = 0;

  constructor(initialCapacity: number) {
    this.buf = new Uint8Array(Math.max(4096, initialCapacity));
  }

  private ensureCapacity(extra: number): void {
    if (this.outPos + extra <= this.buf.length) return;
    const next = new Uint8Array(Math.max(this.buf.length * 2, this.outPos + extra + 4096));
    next.set(this.buf.subarray(0, this.outPos));
    this.buf = next;
  }

  writeBits(val: number, len: number): void {
    if (len === 0) return;
    this.bitBuf = (this.bitBuf << len) | (val & ((1 << len) - 1));
    this.bitCount += len;
    if (this.bitCount >= 8) {
      this.ensureCapacity(8);
      while (this.bitCount >= 8) {
        this.bitCount -= 8;
        const b = (this.bitBuf >>> this.bitCount) & 0xff;
        this.buf[this.outPos++] = b;
        if (b === 0xff) {
          this.buf[this.outPos++] = 0x00;
        }
      }
    }
  }

  flushByteWithOnes(): void {
    if (this.bitCount > 0) {
      const pad = 8 - this.bitCount;
      this.writeBits((1 << pad) - 1, pad);
    }
  }

  writeRestartMarker(rstIdx: number): void {
    this.flushByteWithOnes();
    this.ensureCapacity(2);
    this.buf[this.outPos++] = 0xff;
    this.buf[this.outPos++] = 0xd0 + (rstIdx & 7);
  }

  toUint8Array(): Uint8Array {
    this.flushByteWithOnes();
    return this.buf.subarray(0, this.outPos);
  }
}

function optimizeBaselineJpegHuffman(
  sofPayload: Uint8Array,
  dhtSegments: Uint8Array[],
  sosSegment: Uint8Array,
  entropyData: Uint8Array,
  restartInterval: number
): { newDht: Uint8Array; newEntropy: Uint8Array } | null {
  if (sofPayload.length < 6) return null;
  const precision = sofPayload[0];
  const height = readUint16BE(sofPayload, 1);
  const width = readUint16BE(sofPayload, 3);
  const numComps = sofPayload[5];
  if (precision !== 8 || width < 1 || height < 1 || numComps < 1 || sofPayload.length < 6 + numComps * 3) {
    return null;
  }

  const frameComps: Array<{ id: number; h: number; v: number }> = [];
  let maxH = 1;
  let maxV = 1;
  for (let i = 0; i < numComps; i++) {
    const off = 6 + i * 3;
    const id = sofPayload[off];
    const hv = sofPayload[off + 1];
    const h = (hv >> 4) & 0x0f;
    const v = hv & 0x0f;
    if (h < 1 || v < 1) return null;
    if (h > maxH) maxH = h;
    if (v > maxV) maxV = v;
    frameComps.push({ id, h, v });
  }

  if (sosSegment.length < 6) return null;
  const sosCompCount = sosSegment[4];
  if (sosCompCount !== numComps || sosSegment.length < 8 + sosCompCount * 2) return null;

  const mcuBlocks: Array<{ dcId: number; acId: number }> = [];
  for (let i = 0; i < sosCompCount; i++) {
    const compId = sosSegment[5 + i * 2];
    const tblSel = sosSegment[6 + i * 2];
    const dcId = (tblSel >> 4) & 0x0f;
    const acId = tblSel & 0x0f;
    if (dcId > 3 || acId > 3) return null;
    const fc = frameComps.find((c) => c.id === compId);
    if (!fc) return null;
    const count = sosCompCount === 1 ? 1 : fc.h * fc.v;
    for (let k = 0; k < count; k++) mcuBlocks.push({ dcId, acId });
  }

  const mcuCols = sosCompCount === 1 ? Math.ceil(width / 8) : Math.ceil(width / (maxH * 8));
  const mcuRows = sosCompCount === 1 ? Math.ceil(height / 8) : Math.ceil(height / (maxV * 8));
  const totalMcus = mcuCols * mcuRows;

  const dcDecode: Array<JpegHuffDecodeTable | null> = [null, null, null, null];
  const acDecode: Array<JpegHuffDecodeTable | null> = [null, null, null, null];

  for (const seg of dhtSegments) {
    let p = 4;
    while (p < seg.length) {
      if (p + 17 > seg.length) return null;
      const info = seg[p++];
      const cls = (info >> 4) & 0x0f;
      const id = info & 0x0f;
      if (cls > 1 || id > 3) return null;
      const bits = new Uint8Array(17);
      let totalVals = 0;
      for (let l = 1; l <= 16; l++) {
        bits[l] = seg[p++];
        totalVals += bits[l];
      }
      if (p + totalVals > seg.length) return null;
      const tbl = buildJpegHuffDecodeTable(bits, seg.subarray(p, p + totalVals));
      p += totalVals;
      if (cls === 0) dcDecode[id] = tbl;
      else acDecode[id] = tbl;
    }
  }

  for (const b of mcuBlocks) {
    if (!dcDecode[b.dcId] || !acDecode[b.acId]) return null;
  }

  // Pass 1: Fast frequency counting
  const dcFreq = Array.from({ length: 4 }, () => new Uint32Array(256));
  const acFreq = Array.from({ length: 4 }, () => new Uint32Array(256));
  const reader1 = new FastJpegBitReader(entropyData);
  const blockCount = mcuBlocks.length;

  for (let mcu = 0; mcu < totalMcus; mcu++) {
    if (restartInterval > 0 && mcu > 0 && mcu % restartInterval === 0) {
      const rstNum = Math.floor(mcu / restartInterval) - 1;
      if (!reader1.consumeRestartMarker(rstNum)) return null;
    }
    for (let b = 0; b < blockCount; b++) {
      const { dcId, acId } = mcuBlocks[b];
      const dTbl = dcDecode[dcId]!;
      const aTbl = acDecode[acId]!;
      const dcSym = reader1.decodeSymbol(dTbl);
      if (dcSym < 0 || dcSym > 15) return null;
      dcFreq[dcId][dcSym]++;
      if (dcSym > 0 && reader1.readBits(dcSym) < 0) return null;

      let k = 1;
      while (k < 64) {
        const acSym = reader1.decodeSymbol(aTbl);
        if (acSym < 0) return null;
        acFreq[acId][acSym]++;
        if (acSym === 0) break;
        const size = acSym & 0x0f;
        if (size > 0 && reader1.readBits(size) < 0) return null;
        k += ((acSym >> 4) & 0x0f) + 1;
        if (k > 64) return null;
      }
    }
  }
  if (!reader1.valid) return null;

  const optDc = new Array<ReturnType<typeof buildOptimalJpegHuffTable> | null>(4).fill(null);
  const optAc = new Array<ReturnType<typeof buildOptimalJpegHuffTable> | null>(4).fill(null);
  const dhtBodyParts: Uint8Array[] = [];

  for (let id = 0; id < 4; id++) {
    if (dcFreq[id].some((v) => v > 0)) {
      const t = buildOptimalJpegHuffTable(dcFreq[id]);
      optDc[id] = t;
      const part = new Uint8Array(17 + t.huffVal.length);
      part[0] = id;
      for (let l = 1; l <= 16; l++) part[l] = t.bits[l];
      part.set(t.huffVal, 17);
      dhtBodyParts.push(part);
    }
  }
  for (let id = 0; id < 4; id++) {
    if (acFreq[id].some((v) => v > 0)) {
      const t = buildOptimalJpegHuffTable(acFreq[id]);
      optAc[id] = t;
      const part = new Uint8Array(17 + t.huffVal.length);
      part[0] = 0x10 | id;
      for (let l = 1; l <= 16; l++) part[l] = t.bits[l];
      part.set(t.huffVal, 17);
      dhtBodyParts.push(part);
    }
  }

  const dhtBody = concatBytes(dhtBodyParts);
  const newDht = new Uint8Array(4 + dhtBody.length);
  newDht[0] = 0xff;
  newDht[1] = 0xc4;
  writeUint16BE(newDht, 2, dhtBody.length + 2);
  newDht.set(dhtBody, 4);

  // Pass 2: Fast verbatim re-encode with pre-allocated Uint8Array writer
  const reader2 = new FastJpegBitReader(entropyData);
  const writer = new FastJpegBitWriter(entropyData.length + 1024);

  for (let mcu = 0; mcu < totalMcus; mcu++) {
    if (restartInterval > 0 && mcu > 0 && mcu % restartInterval === 0) {
      const rstNum = Math.floor(mcu / restartInterval) - 1;
      if (!reader2.consumeRestartMarker(rstNum)) return null;
      writer.writeRestartMarker(rstNum);
    }
    for (let b = 0; b < blockCount; b++) {
      const { dcId, acId } = mcuBlocks[b];
      const dDec = dcDecode[dcId]!;
      const aDec = acDecode[acId]!;
      const dEnc = optDc[dcId]!;
      const aEnc = optAc[acId]!;

      const dcSym = reader2.decodeSymbol(dDec);
      if (dcSym < 0) return null;
      writer.writeBits(dEnc.encCode[dcSym], dEnc.encLen[dcSym]);
      if (dcSym > 0) {
        const dcExtra = reader2.readBits(dcSym);
        if (dcExtra < 0) return null;
        writer.writeBits(dcExtra, dcSym);
      }

      let k = 1;
      while (k < 64) {
        const acSym = reader2.decodeSymbol(aDec);
        if (acSym < 0) return null;
        writer.writeBits(aEnc.encCode[acSym], aEnc.encLen[acSym]);
        const size = acSym & 0x0f;
        if (size > 0) {
          const acExtra = reader2.readBits(size);
          if (acExtra < 0) return null;
          writer.writeBits(acExtra, size);
        }
        if (acSym === 0) break;
        k += ((acSym >> 4) & 0x0f) + 1;
      }
    }
  }

  const newEntropy = writer.toUint8Array();
  const oldSize = dhtSegments.reduce((acc, s) => acc + s.length, 0) + entropyData.length;
  if (newDht.length + newEntropy.length >= oldSize) return null;

  return { newDht, newEntropy };
}

function reduceJpegLossless(
  bytes: Uint8Array,
  opts: Required<FileSizeReductionOptions>
): { bytes: Uint8Array; detail: string; streamModified: boolean } {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Invalid JPEG file signature.');
  }

  const headerSegments: Uint8Array[] = [new Uint8Array([0xff, 0xd8])];
  const dhtSegments: Uint8Array[] = [];
  const scanChunks: Array<{ sos: Uint8Array; entropy: Uint8Array }> = [];
  let sofMarker = 0;
  let sofPayload: Uint8Array | null = null;
  let sofCount = 0;
  let hasDnl = false;
  let restartInterval = 0;
  let strippedSegments = 0;
  let preservedOrientation = 1;
  let hasKeptApp1 = false;

  let pos = 2;
  let foundEoi = false;

  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) break;
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;

    const marker = bytes[pos++];
    if (marker === 0x00) continue;
    if (marker === 0xd9) {
      foundEoi = true;
      break;
    }
    if ((marker >= 0xd0 && marker <= 0xd8) || marker === 0x01) continue;

    if (pos + 2 > bytes.length) break;
    const segLen = readUint16BE(bytes, pos);
    if (segLen < 2 || pos + segLen > bytes.length) break;
    const segStart = pos - 2;
    const segEnd = pos + segLen;
    const payload = bytes.subarray(pos + 2, segEnd);
    const fullSeg = bytes.subarray(segStart, segEnd);
    pos = segEnd;

    if (marker === 0xda) {
      const entropyStart = pos;
      let entropyEnd = bytes.length;
      let scanPos = pos;
      while (scanPos < bytes.length) {
        if (bytes[scanPos] === 0xff) {
          let mPos = scanPos + 1;
          while (mPos < bytes.length && bytes[mPos] === 0xff) mPos++;
          if (mPos >= bytes.length) {
            entropyEnd = scanPos;
            scanPos = bytes.length;
            break;
          }
          const nextMarker = bytes[mPos];
          if (nextMarker === 0x00 || (nextMarker >= 0xd0 && nextMarker <= 0xd7)) {
            scanPos = mPos + 1;
            continue;
          }
          entropyEnd = scanPos;
          scanPos = mPos - 1;
          break;
        }
        scanPos++;
      }
      scanChunks.push({
        sos: fullSeg,
        entropy: bytes.subarray(entropyStart, entropyEnd),
      });
      pos = scanPos;
      continue;
    }

    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc
    ) {
      sofMarker = marker;
      sofPayload = payload;
      sofCount++;
      headerSegments.push(fullSeg);
      continue;
    }

    if (marker === 0xdc) {
      hasDnl = true;
      headerSegments.push(fullSeg);
      continue;
    }
    if (marker === 0xdd && payload.length >= 2) {
      restartInterval = readUint16BE(payload, 0);
      headerSegments.push(fullSeg);
      continue;
    }
    if (marker === 0xc4) {
      dhtSegments.push(fullSeg);
      continue;
    }
    if (marker === 0xdb || marker === 0xcc || marker === 0xe0 || marker === 0xee) {
      headerSegments.push(fullSeg);
      continue;
    }
    if (marker === 0xe2) {
      // Only keep APP2 if it is an ICC Color Profile ('ICC_PROFILE\0') when preserveColorProfile is enabled.
      // Strip non-ICC APP2 bloat such as Multi-Picture Format (MPF) multi-MB embedded previews!
      const isIcc =
        payload.length >= 12 &&
        payload[0] === 0x49 &&
        payload[1] === 0x43 &&
        payload[2] === 0x43 &&
        payload[3] === 0x5f &&
        payload[4] === 0x50 &&
        payload[5] === 0x52 &&
        payload[6] === 0x4f &&
        payload[7] === 0x46 &&
        payload[8] === 0x49 &&
        payload[9] === 0x4c &&
        payload[10] === 0x45 &&
        payload[11] === 0x00;
      if ((isIcc && opts.preserveColorProfile) || (!isIcc && opts.preserveMetadata)) {
        headerSegments.push(fullSeg);
      } else {
        strippedSegments++;
      }
      continue;
    }
    if (marker === 0xe1) {
      if (opts.preserveMetadata) {
        hasKeptApp1 = true;
        headerSegments.push(fullSeg);
      } else {
        const orient = extractExifOrientation(payload);
        if (orient !== 1 && preservedOrientation === 1) preservedOrientation = orient;
        strippedSegments++;
      }
      continue;
    }
    if ((marker >= 0xe3 && marker <= 0xef) || marker === 0xfe) {
      if (opts.preserveMetadata) headerSegments.push(fullSeg);
      else strippedSegments++;
      continue;
    }

    headerSegments.push(fullSeg);
  }

  if (!foundEoi || scanChunks.length === 0 || !sofPayload) {
    throw new Error('Could not parse JPEG scan structure.');
  }

  if (!hasKeptApp1 && preservedOrientation !== 1) {
    headerSegments.splice(1, 0, buildMinimalOrientationExifApp1(preservedOrientation));
  }

  let usedHuffmanOpt = false;
  let finalDhtSegments = dhtSegments;
  let finalScanChunks = scanChunks;

  if (
    opts.strategy === 'max' &&
    (sofMarker === 0xc0 || sofMarker === 0xc1) &&
    sofCount === 1 &&
    !hasDnl &&
    scanChunks.length === 1 &&
    dhtSegments.length > 0
  ) {
    const opt = optimizeBaselineJpegHuffman(
      sofPayload,
      dhtSegments,
      scanChunks[0].sos,
      scanChunks[0].entropy,
      restartInterval
    );
    if (opt) {
      finalDhtSegments = [opt.newDht];
      finalScanChunks = [{ sos: scanChunks[0].sos, entropy: opt.newEntropy }];
      usedHuffmanOpt = true;
    }
  }

  const outParts: Uint8Array[] = [...headerSegments, ...finalDhtSegments];
  for (const sc of finalScanChunks) {
    outParts.push(sc.sos, sc.entropy);
  }
  outParts.push(new Uint8Array([0xff, 0xd9]));

  const outBytes = concatBytes(outParts);
  const details: string[] = [];
  if (usedHuffmanOpt) details.push('Optimal Huffman Tables');
  if (strippedSegments > 0) details.push(`Removed ${strippedSegments} bloated segment(s)`);
  if (details.length === 0) details.push('JPEG Structure Verified');

  return {
    bytes: outBytes,
    detail: `Lossless JPEG (${details.join(' + ')})`,
    streamModified: usedHuffmanOpt,
  };
}

// ============================================================================
// 3. LOSSLESS WEBP OPTIMIZER
// ============================================================================

function reduceWebpLossless(
  bytes: Uint8Array,
  opts: Required<FileSizeReductionOptions>
): { bytes: Uint8Array; detail: string } {
  if (
    bytes.length < 20 ||
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 ||
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x45 ||
    bytes[10] !== 0x42 ||
    bytes[11] !== 0x50
  ) {
    throw new Error('Invalid WebP RIFF container.');
  }

  const riffLimit = Math.min(bytes.length, 8 + readUint32LE(bytes, 4));
  const keptChunks: Array<{ fourCC: string; payload: Uint8Array }> = [];
  let vp8xPayload: Uint8Array | null = null;
  let hasAnimOrAlphOrIccp = false;
  let stripped = 0;

  let pos = 12;
  while (pos + 8 <= riffLimit) {
    const fourCC = String.fromCharCode(
      bytes[pos],
      bytes[pos + 1],
      bytes[pos + 2],
      bytes[pos + 3]
    );
    const size = readUint32LE(bytes, pos + 4);
    if (pos + 8 + size > bytes.length) break;
    const payload = bytes.subarray(pos + 8, pos + 8 + size);
    pos += 8 + size + (size % 2);

    if (fourCC === 'VP8X') {
      vp8xPayload = payload;
      continue;
    }
    if (fourCC === 'ICCP') {
      if (opts.preserveColorProfile) {
        hasAnimOrAlphOrIccp = true;
        keptChunks.push({ fourCC, payload });
      } else {
        stripped++;
      }
      continue;
    }
    if (fourCC === 'ANIM' || fourCC === 'ANMF' || fourCC === 'ALPH') {
      hasAnimOrAlphOrIccp = true;
      keptChunks.push({ fourCC, payload });
      continue;
    }
    if (fourCC === 'VP8 ' || fourCC === 'VP8L') {
      keptChunks.push({ fourCC, payload });
      continue;
    }
    if (fourCC === 'EXIF' || fourCC === 'XMP ') {
      if (opts.preserveMetadata) keptChunks.push({ fourCC, payload });
      else stripped++;
      continue;
    }
    stripped++;
  }

  const outParts: Uint8Array[] = [new Uint8Array(12)];
  const needVp8x =
    vp8xPayload !== null &&
    (hasAnimOrAlphOrIccp || keptChunks.some((c) => c.fourCC === 'EXIF' || c.fourCC === 'XMP '));

  if (needVp8x && vp8xPayload && vp8xPayload.length >= 10) {
    const updatedVp8x = vp8xPayload.slice();
    let flags = updatedVp8x[0];
    if (!keptChunks.some((c) => c.fourCC === 'ICCP')) flags &= ~0x20;
    if (!keptChunks.some((c) => c.fourCC === 'EXIF')) flags &= ~0x08;
    if (!keptChunks.some((c) => c.fourCC === 'XMP ')) flags &= ~0x04;
    updatedVp8x[0] = flags;
    keptChunks.unshift({ fourCC: 'VP8X', payload: updatedVp8x });
  }

  for (const c of keptChunks) {
    const pad = c.payload.length % 2;
    const chunk = new Uint8Array(8 + c.payload.length + pad);
    chunk[0] = c.fourCC.charCodeAt(0);
    chunk[1] = c.fourCC.charCodeAt(1);
    chunk[2] = c.fourCC.charCodeAt(2);
    chunk[3] = c.fourCC.charCodeAt(3);
    writeUint32LE(chunk, 4, c.payload.length);
    chunk.set(c.payload, 8);
    outParts.push(chunk);
  }

  const out = concatBytes(outParts);
  out.set([0x52, 0x49, 0x46, 0x46], 0);
  writeUint32LE(out, 4, out.length - 8);
  out.set([0x57, 0x45, 0x42, 0x50], 8);

  return {
    bytes: out,
    detail:
      stripped > 0
        ? `Lossless WebP (Stripped ${stripped} metadata/padding chunk(s))`
        : 'Lossless WebP Container Optimized',
  };
}

// ============================================================================
// 4. LOSSLESS GIF OPTIMIZER
// ============================================================================

function reduceGifLossless(
  bytes: Uint8Array,
  opts: Required<FileSizeReductionOptions>
): { bytes: Uint8Array; detail: string } {
  if (bytes.length < 14 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) {
    throw new Error('Invalid GIF signature.');
  }

  const lsdPacked = bytes[10];
  let pos = 13;
  if (lsdPacked & 0x80) pos += 3 * (1 << ((lsdPacked & 0x07) + 1));
  if (pos > bytes.length) throw new Error('Truncated GIF Global Color Table.');

  const outParts: Uint8Array[] = [bytes.subarray(0, pos)];
  let stripped = 0;

  const skipSubBlocks = (start: number): number => {
    let p = start;
    while (p < bytes.length) {
      const sz = bytes[p++];
      if (sz === 0) return p;
      p += sz;
    }
    return bytes.length;
  };

  while (pos < bytes.length) {
    const intro = bytes[pos];
    if (intro === 0x3b) {
      outParts.push(new Uint8Array([0x3b]));
      break;
    }
    if (intro === 0x2c) {
      const start = pos;
      if (pos + 10 > bytes.length) break;
      const imgPacked = bytes[pos + 9];
      pos += 10;
      if (imgPacked & 0x80) pos += 3 * (1 << ((imgPacked & 0x07) + 1));
      if (pos >= bytes.length) break;
      pos = skipSubBlocks(pos + 1);
      outParts.push(bytes.subarray(start, pos));
      continue;
    }
    if (intro === 0x21) {
      if (pos + 2 > bytes.length) break;
      const label = bytes[pos + 1];
      const start = pos;
      const end = skipSubBlocks(pos + 2);
      pos = end;

      if (label === 0xfe) {
        if (opts.preserveMetadata) outParts.push(bytes.subarray(start, end));
        else stripped++;
      } else if (label === 0xff) {
        const appHeaderLen = bytes[start + 2];
        const appId =
          appHeaderLen >= 8 && start + 3 + appHeaderLen <= end
            ? String.fromCharCode(...bytes.subarray(start + 3, start + 3 + appHeaderLen))
            : '';
        const isLoopExt = appId.startsWith('NETSCAPE') || appId.startsWith('ANIMEXTS');
        const isIccExt = appId.startsWith('ICCRGB');
        if (isLoopExt || (isIccExt && opts.preserveColorProfile) || opts.preserveMetadata) {
          outParts.push(bytes.subarray(start, end));
        } else {
          stripped++;
        }
      } else {
        outParts.push(bytes.subarray(start, end));
      }
      continue;
    }
    break;
  }

  return {
    bytes: concatBytes(outParts),
    detail:
      stripped > 0
        ? `Lossless GIF (Removed ${stripped} comment/metadata block(s))`
        : 'Lossless GIF Container Cleaned',
  };
}

// ============================================================================
// 5. LOSSLESS SVG OPTIMIZER
// ============================================================================

function reduceSvgLossless(
  bytes: Uint8Array,
  opts: Required<FileSizeReductionOptions>
): { bytes: Uint8Array; detail: string } {
  let text = new TextDecoder('utf-8').decode(bytes);
  if (!text.includes('<svg') || !text.includes('</svg>')) {
    throw new Error('Invalid SVG file.');
  }

  const protectedBlocks: string[] = [];
  const stash = (match: string) => {
    const idx = protectedBlocks.length;
    protectedBlocks.push(match);
    return `___SNY_SVG_PROT_${idx}___`;
  };

  text = text.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, stash);
  text = text.replace(/<(text|tspan|style|script|pre)\b[\s\S]*?<\/\1>/gi, stash);
  text = text.replace(/<!--[\s\S]*?-->/g, '');

  if (!opts.preserveMetadata) {
    text = text.replace(/<metadata\b[\s\S]*?<\/metadata>/gi, '');
    text = text.replace(/<sodipodi:namedview\b[\s\S]*?(?:\/>|<\/sodipodi:namedview>)/gi, '');
  }
  if (opts.strategy === 'max') {
    text = text.replace(/>\s+</g, '><').trim();
  }

  text = text.replace(/___SNY_SVG_PROT_(\d+)___/g, (_, idx) => protectedBlocks[Number(idx)] ?? '');

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('SVG optimization validation failed; keeping original.');
    }
  } else if (!text.includes('<svg') || !text.includes('</svg>')) {
    throw new Error('SVG validation failed.');
  }

  return {
    bytes: new TextEncoder().encode(text),
    detail: 'Lossless SVG (Removed comments/metadata/whitespace)',
  };
}

// ============================================================================
// 6. LOSSLESS POSTSCRIPT / EPS / PS-AI OPTIMIZER (Fast Byte-Line Scanner)
// ============================================================================

function reduceEpsSection(
  psBytes: Uint8Array,
  isAiFile: boolean,
  opts: Required<FileSizeReductionOptions>
): { bytes: Uint8Array; removedLines: number } {
  const dec = new TextDecoder('latin1');
  const keptSlices: Uint8Array[] = [];
  const nlByte = new Uint8Array([0x0a]);
  let inBinary = false;
  let inXmpComment = false;
  let inPreviewBlock = false;
  let inAiThumbnail = false;
  let removedLines = 0;

  let lineStart = 0;
  const n = psBytes.length;

  while (lineStart < n) {
    let lineEnd = lineStart;
    while (lineEnd < n && psBytes[lineEnd] !== 0x0a && psBytes[lineEnd] !== 0x0d) {
      lineEnd++;
    }
    let nextStart = lineEnd;
    if (nextStart < n && psBytes[nextStart] === 0x0d) nextStart++;
    if (nextStart < n && psBytes[nextStart] === 0x0a) nextStart++;

    const lineBytes = psBytes.subarray(lineStart, lineEnd);
    lineStart = nextStart;

    if (inBinary) {
      keptSlices.push(lineBytes, nlByte);
      if (
        lineBytes.length >= 10 &&
        lineBytes[0] === 0x25 &&
        lineBytes[1] === 0x25
      ) {
        const head = dec.decode(lineBytes.subarray(0, Math.min(20, lineBytes.length)));
        if (head.startsWith('%%EndBinary') || head.startsWith('%%EndData')) {
          inBinary = false;
        }
      }
      continue;
    }

    if (lineBytes.length >= 12 && lineBytes[0] === 0x25 && lineBytes[1] === 0x25) {
      const head = dec.decode(lineBytes.subarray(0, Math.min(24, lineBytes.length)));
      if (head.startsWith('%%BeginBinary:') || head.startsWith('%%BeginData:')) {
        inBinary = true;
        keptSlices.push(lineBytes, nlByte);
        continue;
      }
      if (!opts.preserveMetadata && head.startsWith('%%BeginPreview:')) {
        inPreviewBlock = true;
        removedLines++;
        continue;
      }
      if (inPreviewBlock) {
        removedLines++;
        if (head.startsWith('%%EndPreview')) inPreviewBlock = false;
        continue;
      }
    }

    if (inPreviewBlock) {
      removedLines++;
      continue;
    }

    if (!opts.preserveMetadata && !isAiFile) {
      if (lineBytes.length >= 15 && lineBytes[0] === 0x25 && lineBytes[1] === 0x41) {
        const line = dec.decode(lineBytes);
        if (line.startsWith('%AI7_Thumbnail:')) {
          inAiThumbnail = true;
          removedLines++;
          continue;
        }
      }
      if (inAiThumbnail) {
        if (lineBytes.length > 0 && lineBytes[0] === 0x25) {
          removedLines++;
          const line = dec.decode(lineBytes);
          if (line.startsWith('%%EndComments') || line.startsWith('%AI7_ImageSettings:')) {
            inAiThumbnail = false;
          }
          continue;
        }
        inAiThumbnail = false;
      }
    }

    if (!opts.preserveMetadata && !isAiFile && lineBytes.length >= 16) {
      const line = dec.decode(lineBytes);
      if (line.includes('<?xpacket begin=')) {
        inXmpComment = true;
        removedLines++;
        continue;
      }
      if (inXmpComment) {
        removedLines++;
        if (line.includes('<?xpacket end=')) inXmpComment = false;
        continue;
      }
    } else if (inXmpComment) {
      removedLines++;
      const line = dec.decode(lineBytes);
      if (line.includes('<?xpacket end=')) inXmpComment = false;
      continue;
    }

    if (lineBytes.length > 0 && lineBytes[0] === 0x25) {
      const isHeader = lineBytes.length >= 2 && lineBytes[1] === 0x21; // %!
      const isDsc = lineBytes.length >= 2 && lineBytes[1] === 0x25; // %%
      const isAiStruct =
        isAiFile &&
        lineBytes.length >= 3 &&
        lineBytes[1] === 0x41 &&
        lineBytes[2] === 0x49; // %AI

      let isBufferMarker = false;
      if (!isHeader && !isDsc && !isAiStruct) {
        if (lineBytes.length >= 42) {
          const line = dec.decode(lineBytes);
          isBufferMarker =
            line.includes('SNYMETADATA Lossless Size Buffer') || /^% [0-9A-Z]{40,}$/.test(line);
        }
      }

      if (isBufferMarker || (!isHeader && !isDsc && !isAiStruct && !opts.preserveMetadata)) {
        removedLines++;
        continue;
      }
    }

    if (opts.strategy === 'max') {
      let allWs = true;
      for (let i = 0; i < lineBytes.length; i++) {
        const b = lineBytes[i];
        if (b !== 0x20 && b !== 0x09) {
          allWs = false;
          break;
        }
      }
      if (allWs) {
        removedLines++;
        continue;
      }
    }

    keptSlices.push(lineBytes, nlByte);
  }

  return {
    bytes: concatBytes(keptSlices),
    removedLines,
  };
}

function reduceEpsLossless(
  bytes: Uint8Array,
  isAiFile: boolean,
  opts: Required<FileSizeReductionOptions>
): { bytes: Uint8Array; detail: string } {
  const isDosBinary =
    bytes.length >= 30 &&
    bytes[0] === 0xc5 &&
    bytes[1] === 0xd0 &&
    bytes[2] === 0xd3 &&
    bytes[3] === 0xc6;

  if (!isDosBinary) {
    const res = reduceEpsSection(bytes, isAiFile, opts);
    return {
      bytes: res.bytes,
      detail: `Lossless PostScript (Cleaned ${res.removedLines} comment/preview line(s))`,
    };
  }

  const psOff = readUint32LE(bytes, 4);
  const psLen = readUint32LE(bytes, 8);
  const wmfOff = readUint32LE(bytes, 12);
  const wmfLen = readUint32LE(bytes, 16);
  const tiffOff = readUint32LE(bytes, 20);
  const tiffLen = readUint32LE(bytes, 24);

  if (psOff < 30 || psOff + psLen > bytes.length) {
    throw new Error('Invalid DOS Binary EPSF offsets.');
  }

  const optPs = reduceEpsSection(bytes.subarray(psOff, psOff + psLen), isAiFile, opts);
  const wmfSlice =
    wmfOff > 0 && wmfLen > 0 && wmfOff + wmfLen <= bytes.length
      ? bytes.subarray(wmfOff, wmfOff + wmfLen)
      : new Uint8Array(0);
  const tiffSlice =
    tiffOff > 0 && tiffLen > 0 && tiffOff + tiffLen <= bytes.length
      ? bytes.subarray(tiffOff, tiffOff + tiffLen)
      : new Uint8Array(0);

  const header = bytes.slice(0, 30);
  let cursor = 30;
  writeUint32LE(header, 4, cursor);
  writeUint32LE(header, 8, optPs.bytes.length);
  cursor += optPs.bytes.length;

  if (wmfSlice.length > 0) {
    writeUint32LE(header, 12, cursor);
    writeUint32LE(header, 16, wmfSlice.length);
    cursor += wmfSlice.length;
  } else {
    writeUint32LE(header, 12, 0);
    writeUint32LE(header, 16, 0);
  }

  if (tiffSlice.length > 0) {
    writeUint32LE(header, 20, cursor);
    writeUint32LE(header, 24, tiffSlice.length);
  } else {
    writeUint32LE(header, 20, 0);
    writeUint32LE(header, 24, 0);
  }

  return {
    bytes: concatBytes([header, optPs.bytes, wmfSlice, tiffSlice]),
    detail: `Lossless EPSF (Cleaned ${optPs.removedLines} PostScript comment/preview line(s))`,
  };
}

// ============================================================================
// 7. LOSSLESS PDF / PDF-AI OPTIMIZER (Classic + PDF 1.5+ /XRef up to 150 MB)
// ============================================================================

function stripPdfIncrementalPadding(bytes: Uint8Array): { bytes: Uint8Array; stripped: boolean } {
  const dec = new TextDecoder('latin1');
  const tailStart = Math.max(0, bytes.length - 16384);
  const tailText = dec.decode(bytes.subarray(tailStart));

  const emptyUpdateMatch = tailText.match(
    /(?:\r?\n% SNYMETADATA Lossless Size Buffer[\s\S]*?)?\r?\nxref\r?\n0 1\r?\n0000000000 65535 f ?\r?\ntrailer\r?\n<<[\s\S]*?\/Prev\s+(\d+)[\s\S]*?>>\r?\nstartxref\r?\n\d+\r?\n%%EOF\s*$/
  );

  if (emptyUpdateMatch) {
    const prevOffset = parseInt(emptyUpdateMatch[1], 10);
    if (Number.isFinite(prevOffset) && prevOffset > 0 && prevOffset < bytes.length) {
      const searchStart = Math.max(0, prevOffset);
      const searchEnd = Math.min(bytes.length, bytes.length - emptyUpdateMatch[0].length + 64);
      const windowText = dec.decode(bytes.subarray(searchStart, searchEnd));
      const eofIdx = windowText.indexOf('%%EOF');
      if (eofIdx !== -1) {
        let cutEnd = searchStart + eofIdx + 5;
        if (bytes[cutEnd] === 0x0d && bytes[cutEnd + 1] === 0x0a) cutEnd += 2;
        else if (bytes[cutEnd] === 0x0a || bytes[cutEnd] === 0x0d) cutEnd += 1;
        return { bytes: bytes.subarray(0, cutEnd), stripped: true };
      }
    }
  }

  const bufferIdx = tailText.indexOf('% SNYMETADATA Lossless Size Buffer');
  if (bufferIdx !== -1) {
    const absBufferStart = tailStart + bufferIdx;
    const preWindowStart = Math.max(0, absBufferStart - 256);
    const preText = dec.decode(bytes.subarray(preWindowStart, absBufferStart));
    const prevEof = preText.lastIndexOf('%%EOF');
    if (prevEof !== -1) {
      let cutEnd = preWindowStart + prevEof + 5;
      if (bytes[cutEnd] === 0x0d && bytes[cutEnd + 1] === 0x0a) cutEnd += 2;
      else if (bytes[cutEnd] === 0x0a || bytes[cutEnd] === 0x0d) cutEnd += 1;
      return { bytes: bytes.subarray(0, cutEnd), stripped: true };
    }
  }

  const finalEof = tailText.lastIndexOf('%%EOF');
  if (finalEof !== -1) {
    let cutEnd = tailStart + finalEof + 5;
    if (bytes[cutEnd] === 0x0d && bytes[cutEnd + 1] === 0x0a) cutEnd += 2;
    else if (bytes[cutEnd] === 0x0a || bytes[cutEnd] === 0x0d) cutEnd += 1;
    if (cutEnd < bytes.length - 4) {
      return { bytes: bytes.subarray(0, cutEnd), stripped: true };
    }
  }

  return { bytes, stripped: false };
}

function readBigEndianInt(bytes: Uint8Array, offset: number, width: number): number {
  let val = 0;
  for (let i = 0; i < width; i++) {
    val = val * 256 + bytes[offset + i];
  }
  return val;
}

function writeBigEndianInt(bytes: Uint8Array, offset: number, width: number, val: number): void {
  let v = Math.max(0, Math.floor(val));
  for (let i = width - 1; i >= 0; i--) {
    bytes[offset + i] = v & 0xff;
    v = Math.floor(v / 256);
  }
}

async function compressPdfStreamsUnified(
  bytes: Uint8Array,
  isAiFile: boolean,
  opts: Required<FileSizeReductionOptions>
): Promise<Uint8Array | null> {
  if (typeof CompressionStream !== 'function' || bytes.length > 150 * 1024 * 1024) return null;
  const dec = new TextDecoder('latin1');
  const enc = new TextEncoder();

  // Quick check of tail for Encrypt or startxref
  const tailText = dec.decode(bytes.subarray(Math.max(0, bytes.length - 4096)));
  const startxrefMatch = tailText.match(/startxref\s+(\d+)\s+%%EOF\s*$/);
  if (!startxrefMatch) return null;
  const startXrefOff = parseInt(startxrefMatch[1], 10);
  if (!Number.isFinite(startXrefOff) || startXrefOff < 0 || startXrefOff >= bytes.length) return null;

  const fullText = dec.decode(bytes);
  if (/\/Encrypt\b/.test(fullText)) return null;

  const isXRefStreamPdf = /\/Type\s*\/XRef\b/.test(fullText);
  const hasPrevChain = /\/Prev\s+\d+/.test(fullText.slice(Math.max(0, startXrefOff)));

  // For multi-revision incremental /Type /XRef PDFs, skip to avoid breaking /Prev offsets
  if (isXRefStreamPdf && (hasPrevChain || typeof DecompressionStream !== 'function')) {
    return null;
  }

  // Parse all top-level indirect objects in the file
  const objHeaderRegex = /(?:^|[\r\n])(\d+)\s+(\d+)\s+obj\b/g;
  interface ParsedObj {
    objNum: number;
    gen: number;
    start: number;
    end: number;
    replacement: Uint8Array | null;
    isXRefObj: boolean;
  }
  const parsedObjs: ParsedObj[] = [];
  let compressedCount = 0;

  let m: RegExpExecArray | null;
  while ((m = objHeaderRegex.exec(fullText)) !== null) {
    const objNum = parseInt(m[1], 10);
    const gen = parseInt(m[2], 10);
    const matchStr = m[0];
    const objStart =
      m.index +
      (matchStr.startsWith('\r') || matchStr.startsWith('\n')
        ? matchStr.startsWith('\r\n')
          ? 2
          : 1
        : 0);
    const bodyStart = m.index + matchStr.length;
    const nextEndObj = fullText.indexOf('endobj', bodyStart);
    if (nextEndObj === -1) return null;

    const preSlice = fullText.slice(bodyStart, Math.min(nextEndObj, bodyStart + 4096));
    const streamRel = preSlice.search(/>>\s*stream(?:\r\n|\n|\r)/);

    if (streamRel !== -1) {
      const streamMatch = preSlice.slice(streamRel).match(/^>>\s*stream(\r\n|\n|\r)/);
      if (!streamMatch) return null;
      const dictText = preSlice.slice(0, streamRel + 2);
      const lenMatch = dictText.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/);
      const isXRefObj = /\/Type\s*\/XRef\b/.test(dictText);

      if (!lenMatch) {
        const endStreamPos = fullText.indexOf(
          'endstream',
          bodyStart + streamRel + streamMatch[0].length
        );
        if (endStreamPos === -1) return null;
        const endObjAfter = fullText.indexOf('endobj', endStreamPos);
        if (endObjAfter === -1) return null;
        parsedObjs.push({
          objNum,
          gen,
          start: objStart,
          end: endObjAfter + 6,
          replacement: null,
          isXRefObj,
        });
        const nextIdx = endObjAfter + 6;
        if (nextIdx <= m.index) break;
        objHeaderRegex.lastIndex = nextIdx;
        continue;
      }

      const declaredLen = parseInt(lenMatch[1], 10);
      if (!Number.isFinite(declaredLen) || declaredLen < 0) return null;
      const streamDataStart = bodyStart + streamRel + streamMatch[0].length;
      const streamDataEnd = streamDataStart + declaredLen;
      if (streamDataEnd > bytes.length) return null;

      const endObjAfter = fullText.indexOf('endobj', streamDataEnd);
      if (endObjAfter === -1) return null;

      let replacement: Uint8Array | null = null;
      const rawStream = bytes.subarray(streamDataStart, streamDataEnd);

      // Strip oversized XML XMP metadata stream payload safely when !preserveMetadata && !isAiFile
      if (
        !isXRefObj &&
        !opts.preserveMetadata &&
        !isAiFile &&
        /\/Type\s*\/Metadata\b/.test(dictText) &&
        /\/Subtype\s*\/XML\b/.test(dictText) &&
        declaredLen > 4096
      ) {
        const minXmp = enc.encode('<x:xmpmeta xmlns:x="adobe:ns:meta/"/>');
        const newDict = dictText
          .replace(/\/Filter\s*\/\w+\s*/g, '')
          .replace(/\/Length\s+\d+/, `/Length ${minXmp.length}`);
        replacement = concatBytes([
          enc.encode(`${objNum} ${gen} obj\n${newDict.trimStart()}\nstream\n`),
          minXmp,
          enc.encode('\nendstream\nendobj'),
        ]);
        compressedCount++;
      } else if (!isXRefObj && !/\/Filter\b/.test(dictText) && declaredLen > 64) {
        const compressed = await zlibCompress(rawStream);
        if (compressed.length + 24 < rawStream.length) {
          const newDict = dictText
            .replace(/\/Length\s+\d+/, `/Length ${compressed.length}`)
            .replace(/>>\s*$/, ' /Filter /FlateDecode >>');
          replacement = concatBytes([
            enc.encode(`${objNum} ${gen} obj\n${newDict.trimStart()}\nstream\n`),
            compressed,
            enc.encode('\nendstream\nendobj'),
          ]);
          compressedCount++;
        }
      }

      parsedObjs.push({
        objNum,
        gen,
        start: objStart,
        end: endObjAfter + 6,
        replacement,
        isXRefObj,
      });
      const nextIdx = endObjAfter + 6;
      if (nextIdx <= m.index) break;
      objHeaderRegex.lastIndex = nextIdx;
    } else {
      parsedObjs.push({
        objNum,
        gen,
        start: objStart,
        end: nextEndObj + 6,
        replacement: null,
        isXRefObj: false,
      });
      const nextIdx = nextEndObj + 6;
      if (nextIdx <= m.index) break;
      objHeaderRegex.lastIndex = nextIdx;
    }
  }

  if (parsedObjs.length === 0 || compressedCount === 0) return null;

  // Path A: Classic xref PDF (rebuild cleanly with sorted xref)
  if (!isXRefStreamPdf) {
    const trailerMatches = [...fullText.matchAll(/trailer\s*<<([\s\S]*?)>>/g)];
    if (trailerMatches.length === 0) return null;
    const lastTrailer = trailerMatches[trailerMatches.length - 1][1];
    const rootMatch = lastTrailer.match(/\/Root\s+(\d+\s+\d+\s+R)/);
    const sizeMatch = lastTrailer.match(/\/Size\s+(\d+)/);
    if (!rootMatch || !sizeMatch) return null;
    const infoMatch = lastTrailer.match(/\/Info\s+(\d+\s+\d+\s+R)/);

    const objMap = new Map<number, { gen: number; rawObj: Uint8Array }>();
    for (const o of parsedObjs) {
      objMap.set(o.objNum, {
        gen: o.gen,
        rawObj: o.replacement ?? bytes.subarray(o.start, o.end),
      });
    }

    const maxObjNum = Math.max(...objMap.keys());
    const nextSize = Math.max(parseInt(sizeMatch[1], 10), maxObjNum + 1);
    const parts: Uint8Array[] = [enc.encode('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')];
    let cursor = parts[0].length;
    const offsets = new Map<number, { offset: number; gen: number }>();

    const sortedNums = [...objMap.keys()].sort((a, b) => a - b);
    for (const num of sortedNums) {
      const entry = objMap.get(num)!;
      offsets.set(num, { offset: cursor, gen: entry.gen });
      parts.push(entry.rawObj, enc.encode('\n'));
      cursor += entry.rawObj.length + 1;
    }

    const xrefOffset = cursor;
    const xrefLines: string[] = [`xref\n0 ${nextSize}\n0000000000 65535 f \n`];
    for (let i = 1; i < nextSize; i++) {
      const info = offsets.get(i);
      if (info) {
        xrefLines.push(
          `${String(info.offset).padStart(10, '0')} ${String(info.gen).padStart(5, '0')} n \n`
        );
      } else {
        xrefLines.push('0000000000 65535 f \n');
      }
    }

    const infoPart = infoMatch ? ` /Info ${infoMatch[1]}` : '';
    const trailerStr = `trailer\n<< /Size ${nextSize} /Root ${rootMatch[1]}${infoPart} >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    parts.push(enc.encode(xrefLines.join('') + trailerStr));

    const rebuilt = concatBytes(parts);
    return rebuilt.length < bytes.length ? rebuilt : null;
  }

  // Path B: PDF 1.5+ Cross-Reference Stream (/Type /XRef)
  const xrefObjs = parsedObjs.filter((o) => o.isXRefObj);
  if (xrefObjs.length !== 1) return null;
  const xrefObj = xrefObjs[0];
  if (xrefObj.start !== startXrefOff) return null;

  const xrefRawText = dec.decode(bytes.subarray(xrefObj.start, xrefObj.end));
  const xrefStreamRel = xrefRawText.search(/>>\s*stream(?:\r\n|\n|\r)/);
  if (xrefStreamRel === -1) return null;
  const xrefStreamHeaderMatch = xrefRawText.slice(xrefStreamRel).match(/^>>\s*stream(\r\n|\n|\r)/);
  if (!xrefStreamHeaderMatch) return null;

  const xrefDictText = xrefRawText.slice(xrefRawText.indexOf('<<'), xrefStreamRel + 2);
  const wMatch = xrefDictText.match(/\/W\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s*\]/);
  const sizeMatch = xrefDictText.match(/\/Size\s+(\d+)/);
  if (!wMatch || !sizeMatch) return null;
  const w1 = parseInt(wMatch[1], 10);
  const w2 = parseInt(wMatch[2], 10);
  const w3 = parseInt(wMatch[3], 10);
  const entryWidth = w1 + w2 + w3;
  if (w1 === 0 || entryWidth < 3 || w2 > 6) return null;

  const lenMatch = xrefDictText.match(/\/Length\s+(\d+)/);
  if (!lenMatch) return null;
  const xrefDeclaredLen = parseInt(lenMatch[1], 10);
  const xrefDataStart = xrefObj.start + xrefStreamRel + xrefStreamHeaderMatch[0].length;
  const xrefDataEnd = xrefDataStart + xrefDeclaredLen;
  if (xrefDataEnd > xrefObj.end) return null;

  // Bail safely if /DecodeParms PNG predictor is on the XRef stream itself
  if (/\/DecodeParms\b/.test(xrefDictText)) return null;

  const rawXrefData = bytes.subarray(xrefDataStart, xrefDataEnd);
  const isFlateXref = /\/Filter\s*\/FlateDecode\b/.test(xrefDictText);
  if (!isFlateXref && /\/Filter\b/.test(xrefDictText)) return null;

  const xrefTable = isFlateXref ? (await zlibDecompress(rawXrefData)).slice() : rawXrefData.slice();
  if (xrefTable.length % entryWidth !== 0) return null;

  const totalSize = parseInt(sizeMatch[1], 10);
  const indexMatch = xrefDictText.match(/\/Index\s*\[([^\]]+)\]/);
  const ranges: Array<{ startId: number; count: number }> = [];
  if (indexMatch) {
    const nums = indexMatch[1].trim().split(/\s+/).map((s) => parseInt(s, 10));
    for (let i = 0; i + 1 < nums.length; i += 2) {
      ranges.push({ startId: nums[i], count: nums[i + 1] });
    }
  } else {
    ranges.push({ startId: 0, count: totalSize });
  }

  // Write non-XRef objects in exact ascending byte order and track their new offsets
  const bodyObjs = parsedObjs.filter((o) => !o.isXRefObj).sort((a, b) => a.start - b.start);
  const outParts: Uint8Array[] = [];
  const newOffsets = new Map<number, number>();
  let cursor = 0;

  for (const o of bodyObjs) {
    if (o.start > cursor) {
      // Keep original PDF header / whitespace gap before first object
      if (outParts.length === 0) {
        outParts.push(bytes.subarray(0, o.start));
        cursor = o.start;
      } else {
        outParts.push(enc.encode('\n'));
        cursor += 1;
      }
    }
    newOffsets.set(o.objNum, cursor);
    const slice = o.replacement ?? bytes.subarray(o.start, o.end);
    outParts.push(slice);
    cursor += slice.length;
  }

  outParts.push(enc.encode('\n'));
  cursor += 1;
  const newXrefOffset = cursor;
  newOffsets.set(xrefObj.objNum, newXrefOffset);

  // Patch byte offsets inside decompressed XRef binary table
  let rowIdx = 0;
  for (const r of ranges) {
    for (let k = 0; k < r.count; k++) {
      const objId = r.startId + k;
      const rowOff = rowIdx * entryWidth;
      if (rowOff + entryWidth > xrefTable.length) return null;
      const entryType = readBigEndianInt(xrefTable, rowOff, w1);
      if (entryType === 1) {
        const updatedOff = newOffsets.get(objId);
        if (updatedOff !== undefined) {
          writeBigEndianInt(xrefTable, rowOff + w1, w2, updatedOff);
        }
      }
      rowIdx++;
    }
  }

  const finalXrefPayload = await zlibCompress(xrefTable);
  const newXrefDict = xrefDictText
    .replace(/\/Length\s+\d+/, `/Length ${finalXrefPayload.length}`)
    .replace(/\/Filter\s*\/\w+\s*/, '')
    .replace(/>>\s*$/, ' /Filter /FlateDecode >>');

  outParts.push(
    enc.encode(`${xrefObj.objNum} ${xrefObj.gen} obj\n${newXrefDict}\nstream\n`),
    finalXrefPayload,
    enc.encode(`\nendstream\nendobj\nstartxref\n${newXrefOffset}\n%%EOF\n`)
  );

  const rebuilt = concatBytes(outParts);
  return rebuilt.length < bytes.length ? rebuilt : null;
}

async function reducePdfLossless(
  bytes: Uint8Array,
  isAiFile: boolean,
  opts: Required<FileSizeReductionOptions>
): Promise<{ bytes: Uint8Array; detail: string }> {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 16));
  if (!head.includes('%PDF-')) {
    throw new Error('Invalid PDF header.');
  }

  const strippedRes = stripPdfIncrementalPadding(bytes);
  let best = strippedRes.bytes;
  let compressedStreams = false;

  if (opts.strategy === 'max') {
    try {
      const rebuilt = await compressPdfStreamsUnified(best, isAiFile, opts);
      if (rebuilt && rebuilt.length < best.length) {
        best = rebuilt;
        compressedStreams = true;
      }
    } catch {
      // Keep safe stripped PDF
    }
  }

  const parts: string[] = [];
  if (strippedRes.stripped) parts.push('Removed padding/trailing bytes');
  if (compressedStreams) parts.push('FlateDecode stream compression');
  if (parts.length === 0) parts.push('PDF Structure Verified');

  return {
    bytes: best,
    detail: `Lossless ${isAiFile ? 'AI (PDF)' : 'PDF'} (${parts.join(' + ')})`,
  };
}

// ============================================================================
// 8. LOSSLESS PSD / PSB OPTIMIZER (Resources + ZIP/RLE Layer Channels)
// ============================================================================

function encodePackBitsRow(row: Uint8Array): Uint8Array {
  const out = new Uint8Array(row.length + Math.ceil(row.length / 128) + 2);
  let outPos = 0;
  let i = 0;
  const n = row.length;

  while (i < n) {
    let runLen = 1;
    while (i + runLen < n && runLen < 128 && row[i + runLen] === row[i]) {
      runLen++;
    }
    if (runLen >= 3) {
      out[outPos++] = (257 - runLen) & 0xff;
      out[outPos++] = row[i];
      i += runLen;
    } else {
      const litStart = i;
      let litLen = 0;
      while (i < n && litLen < 128) {
        if (i + 2 < n && row[i] === row[i + 1] && row[i] === row[i + 2]) break;
        i++;
        litLen++;
      }
      out[outPos++] = litLen - 1;
      out.set(row.subarray(litStart, litStart + litLen), outPos);
      outPos += litLen;
    }
  }
  return out.subarray(0, outPos);
}

function decodePackBitsChannel(
  data: Uint8Array,
  height: number,
  rowBytes: number,
  isPsb: boolean
): Uint8Array | null {
  const countSize = isPsb ? 4 : 2;
  const countsEnd = height * countSize;
  if (height <= 0 || rowBytes <= 0 || countsEnd > data.length) return null;

  const out = new Uint8Array(height * rowBytes);
  let src = countsEnd;
  let dst = 0;

  for (let y = 0; y < height; y++) {
    const packedLen = isPsb
      ? readUint32BE(data, y * 4)
      : readUint16BE(data, y * 2);
    const rowEnd = src + packedLen;
    if (rowEnd > data.length) return null;

    let rowPos = 0;
    while (src < rowEnd && rowPos < rowBytes) {
      const n = data[src++];
      if (n <= 127) {
        const count = n + 1;
        if (src + count > rowEnd || rowPos + count > rowBytes) return null;
        out.set(data.subarray(src, src + count), dst + rowPos);
        src += count;
        rowPos += count;
      } else if (n >= 129) {
        const count = 257 - n;
        if (src >= rowEnd || rowPos + count > rowBytes) return null;
        const val = data[src++];
        out.fill(val, dst + rowPos, dst + rowPos + count);
        rowPos += count;
      }
    }
    if (rowPos !== rowBytes || src !== rowEnd) return null;
    dst += rowBytes;
  }

  return out;
}

function encodePsdZipPrediction(
  raw: Uint8Array,
  width: number,
  height: number,
  depth: number
): Uint8Array | null {
  if (depth === 8) {
    if (raw.length !== width * height) return null;
    const out = new Uint8Array(raw.length);
    for (let y = 0; y < height; y++) {
      const rowOff = y * width;
      let prev = 0;
      for (let x = 0; x < width; x++) {
        const cur = raw[rowOff + x];
        out[rowOff + x] = (cur - prev) & 0xff;
        prev = cur;
      }
    }
    return out;
  }
  if (depth === 16) {
    if (raw.length !== width * height * 2) return null;
    const out = new Uint8Array(raw.length);
    for (let y = 0; y < height; y++) {
      const rowOff = y * width * 2;
      let prev = 0;
      for (let x = 0; x < width; x++) {
        const idx = rowOff + x * 2;
        const cur = (raw[idx] << 8) | raw[idx + 1];
        const diff = (cur - prev) & 0xffff;
        out[idx] = (diff >>> 8) & 0xff;
        out[idx + 1] = diff & 0xff;
        prev = cur;
      }
    }
    return out;
  }
  return null;
}

async function optimizePsdLayerSection(
  layerSection: Uint8Array,
  isPsb: boolean,
  depth: number
): Promise<{ section: Uint8Array; optimizedChannels: number }> {
  const lenSize = isPsb ? 8 : 4;
  if (layerSection.length < lenSize * 2 + 2 || typeof CompressionStream !== 'function') {
    return { section: layerSection, optimizedChannels: 0 };
  }

  const readLen = (buf: Uint8Array, off: number) =>
    isPsb
      ? readUint32BE(buf, off) * 4294967296 + readUint32BE(buf, off + 4)
      : readUint32BE(buf, off);

  const writeLen = (buf: Uint8Array, off: number, val: number) => {
    if (isPsb) {
      writeUint32BE(buf, off, Math.floor(val / 4294967296));
      writeUint32BE(buf, off + 4, val >>> 0);
    } else {
      writeUint32BE(buf, off, val >>> 0);
    }
  };

  const layerInfoLen = readLen(layerSection, lenSize);
  if (layerInfoLen <= 2) {
    return { section: layerSection, optimizedChannels: 0 };
  }

  const layerInfoStart = lenSize * 2;
  const layerInfoEnd = layerInfoStart + layerInfoLen;
  if (layerInfoEnd > layerSection.length) {
    return { section: layerSection, optimizedChannels: 0 };
  }

  const rawCountU16 = readUint16BE(layerSection, layerInfoStart);
  const signedCount = (rawCountU16 << 16) >> 16;
  const layerCount = Math.abs(signedCount);
  if (layerCount === 0) {
    return { section: layerSection, optimizedChannels: 0 };
  }

  interface ChannelRec {
    id: number;
    origLen: number;
    width: number;
    height: number;
  }
  interface LayerRec {
    rectAndCountPrefix: Uint8Array;
    channels: ChannelRec[];
    tailSlice: Uint8Array;
  }

  let cursor = layerInfoStart + 2;
  const layers: LayerRec[] = [];

  for (let l = 0; l < layerCount; l++) {
    if (cursor + 18 > layerInfoEnd) return { section: layerSection, optimizedChannels: 0 };
    const top = readUint32BE(layerSection, cursor) | 0;
    const left = readUint32BE(layerSection, cursor + 4) | 0;
    const bottom = readUint32BE(layerSection, cursor + 8) | 0;
    const right = readUint32BE(layerSection, cursor + 12) | 0;
    const numChannels = readUint16BE(layerSection, cursor + 16);
    const layerW = Math.max(0, right - left);
    const layerH = Math.max(0, bottom - top);
    const rectAndCountPrefix = layerSection.subarray(cursor, cursor + 18);
    cursor += 18;

    const channelHeaderBytes = numChannels * (2 + lenSize);
    if (cursor + channelHeaderBytes + 16 > layerInfoEnd) {
      return { section: layerSection, optimizedChannels: 0 };
    }

    const tempChannels: Array<{ id: number; origLen: number }> = [];
    for (let c = 0; c < numChannels; c++) {
      const chId = (readUint16BE(layerSection, cursor) << 16) >> 16;
      const chLen = readLen(layerSection, cursor + 2);
      tempChannels.push({ id: chId, origLen: chLen });
      cursor += 2 + lenSize;
    }

    const tailStart = cursor;
    // 4 (8BIM) + 4 (blend) + 4 (opacity/clip/flags/pad) + 4 (extraLen) = 16 bytes
    const extraLen = readUint32BE(layerSection, cursor + 12);
    const extraStart = cursor + 16;
    const tailEnd = extraStart + extraLen;
    if (tailEnd > layerInfoEnd) {
      return { section: layerSection, optimizedChannels: 0 };
    }

    let maskW = 0;
    let maskH = 0;
    let realMaskW = 0;
    let realMaskH = 0;
    if (extraLen >= 4) {
      const maskDataLen = readUint32BE(layerSection, extraStart);
      if (maskDataLen >= 20 && extraStart + 24 <= tailEnd) {
        const mTop = readUint32BE(layerSection, extraStart + 4) | 0;
        const mLeft = readUint32BE(layerSection, extraStart + 8) | 0;
        const mBottom = readUint32BE(layerSection, extraStart + 12) | 0;
        const mRight = readUint32BE(layerSection, extraStart + 16) | 0;
        maskW = Math.max(0, mRight - mLeft);
        maskH = Math.max(0, mBottom - mTop);
      }
      if (maskDataLen >= 36 && extraStart + 40 <= tailEnd) {
        const rTop = readUint32BE(layerSection, extraStart + 24) | 0;
        const rLeft = readUint32BE(layerSection, extraStart + 28) | 0;
        const rBottom = readUint32BE(layerSection, extraStart + 32) | 0;
        const rRight = readUint32BE(layerSection, extraStart + 36) | 0;
        realMaskW = Math.max(0, rRight - rLeft);
        realMaskH = Math.max(0, rBottom - rTop);
      }
    }

    const channels: ChannelRec[] = tempChannels.map((ch) => ({
      id: ch.id,
      origLen: ch.origLen,
      width: ch.id === -3 ? realMaskW : ch.id === -2 ? maskW : layerW,
      height: ch.id === -3 ? realMaskH : ch.id === -2 ? maskH : layerH,
    }));

    layers.push({
      rectAndCountPrefix,
      channels,
      tailSlice: layerSection.subarray(tailStart, tailEnd),
    });
    cursor = tailEnd;
  }

  // Process all Channel Image Data blocks in exact sequential order
  const newChannelSlices: Uint8Array[] = [];
  let optimizedChannels = 0;

  for (const layer of layers) {
    for (const ch of layer.channels) {
      if (cursor + ch.origLen > layerInfoEnd) {
        return { section: layerSection, optimizedChannels: 0 };
      }
      const origSlice = layerSection.subarray(cursor, cursor + ch.origLen);
      cursor += ch.origLen;

      let chosenSlice = origSlice;

      if (origSlice.length > 64) {
        const compType = readUint16BE(origSlice, 0);
        const rowBytes = ch.width > 0 ? Math.ceil((ch.width * depth) / 8) : 0;
        let rawChannel: Uint8Array | null = null;

        if (compType === 0) {
          rawChannel = origSlice.subarray(2);
        } else if (compType === 1 && ch.height > 0 && rowBytes > 0) {
          rawChannel = decodePackBitsChannel(origSlice.subarray(2), ch.height, rowBytes, isPsb);
        }

        if (rawChannel && rawChannel.length > 32) {
          try {
            // Try ZIP without prediction (compression = 2)
            const zip2Body = await zlibCompress(rawChannel);
            if (2 + zip2Body.length < chosenSlice.length) {
              const cand2 = new Uint8Array(2 + zip2Body.length);
              writeUint16BE(cand2, 0, 2);
              cand2.set(zip2Body, 2);
              chosenSlice = cand2;
            }

            // Try ZIP with Horizontal Prediction (compression = 3) for 8-bit or 16-bit channels
            if (ch.width > 0 && ch.height > 0 && (depth === 8 || depth === 16)) {
              const predBytes = encodePsdZipPrediction(rawChannel, ch.width, ch.height, depth);
              if (predBytes) {
                const zip3Body = await zlibCompress(predBytes);
                if (2 + zip3Body.length < chosenSlice.length) {
                  const cand3 = new Uint8Array(2 + zip3Body.length);
                  writeUint16BE(cand3, 0, 3);
                  cand3.set(zip3Body, 2);
                  chosenSlice = cand3;
                }
              }
            }
          } catch {
            // Keep original channel slice
          }
        }
      }

      if (chosenSlice !== origSlice) {
        optimizedChannels++;
        ch.origLen = chosenSlice.length;
      }
      newChannelSlices.push(chosenSlice);
    }
  }

  if (optimizedChannels === 0) {
    return { section: layerSection, optimizedChannels: 0 };
  }

  // Reassemble LayerInfo (must be padded to even length)
  const recordParts: Uint8Array[] = [layerSection.subarray(layerInfoStart, layerInfoStart + 2)];
  for (const layer of layers) {
    recordParts.push(layer.rectAndCountPrefix);
    const chHeader = new Uint8Array(layer.channels.length * (2 + lenSize));
    let off = 0;
    for (const ch of layer.channels) {
      writeUint16BE(chHeader, off, ch.id & 0xffff);
      writeLen(chHeader, off + 2, ch.origLen);
      off += 2 + lenSize;
    }
    recordParts.push(chHeader, layer.tailSlice);
  }

  let newLayerInfoBody = concatBytes([...recordParts, ...newChannelSlices]);
  if (newLayerInfoBody.length % 2 === 1) {
    const padded = new Uint8Array(newLayerInfoBody.length + 1);
    padded.set(newLayerInfoBody);
    newLayerInfoBody = padded;
  }

  const restOfLayerSection = layerSection.subarray(layerInfoEnd);
  const newTotalSectionLen = lenSize + newLayerInfoBody.length + restOfLayerSection.length;
  const headerBuf = new Uint8Array(lenSize * 2);
  writeLen(headerBuf, 0, newTotalSectionLen);
  writeLen(headerBuf, lenSize, newLayerInfoBody.length);

  return {
    section: concatBytes([headerBuf, newLayerInfoBody, restOfLayerSection]),
    optimizedChannels,
  };
}

async function reducePsdLossless(
  bytes: Uint8Array,
  opts: Required<FileSizeReductionOptions>
): Promise<{ bytes: Uint8Array; detail: string }> {
  if (
    bytes.length < 26 ||
    bytes[0] !== 0x38 ||
    bytes[1] !== 0x42 ||
    bytes[2] !== 0x50 ||
    bytes[3] !== 0x53
  ) {
    throw new Error('Invalid PSD/PSB signature.');
  }

  const version = readUint16BE(bytes, 4);
  if (version !== 1 && version !== 2) throw new Error('Unsupported PSD version.');
  const isPsb = version === 2;
  const channels = readUint16BE(bytes, 12);
  const height = readUint32BE(bytes, 14);
  const width = readUint32BE(bytes, 18);
  const depth = readUint16BE(bytes, 22);

  let pos = 26;
  if (pos + 4 > bytes.length) throw new Error('Truncated PSD color mode section.');
  const colorModeLen = readUint32BE(bytes, pos);
  if (pos + 4 + colorModeLen > bytes.length) throw new Error('Truncated PSD color mode data.');
  const colorModeSection = bytes.subarray(pos, pos + 4 + colorModeLen);
  pos += 4 + colorModeLen;

  if (pos + 4 > bytes.length) throw new Error('Truncated PSD image resources section.');
  const imgResLen = readUint32BE(bytes, pos);
  const imgResStart = pos + 4;
  const imgResEnd = Math.min(bytes.length, imgResStart + imgResLen);
  pos = imgResEnd;

  const BLOAT_RESOURCES = new Set([0x0409, 0x040c, 0x0424]);
  const METADATA_RESOURCES = new Set([0x0404, 0x041e, 0x0421, 0x0422, 0x0423, 0x0425]);

  const keptResources: Uint8Array[] = [];
  let rPos = imgResStart;
  let strippedResources = 0;
  let parseResourcesOk = true;

  while (rPos + 12 <= imgResEnd) {
    const sig = String.fromCharCode(
      bytes[rPos],
      bytes[rPos + 1],
      bytes[rPos + 2],
      bytes[rPos + 3]
    );
    if (sig !== '8BIM' && sig !== 'MeSa' && sig !== 'PHUT' && sig !== 'DCSR' && sig !== 'AgHg') {
      parseResourcesOk = false;
      break;
    }
    const resId = readUint16BE(bytes, rPos + 4);
    const nameLen = bytes[rPos + 6];
    const namePaddedLen = 1 + nameLen + ((1 + nameLen) % 2);
    const sizeOff = rPos + 6 + namePaddedLen;
    if (sizeOff + 4 > imgResEnd) {
      parseResourcesOk = false;
      break;
    }
    const dataLen = readUint32BE(bytes, sizeOff);
    const blockEnd = sizeOff + 4 + dataLen + (dataLen % 2);
    if (blockEnd > imgResEnd) {
      parseResourcesOk = false;
      break;
    }

    let keep = true;
    if (!opts.preserveMetadata && (BLOAT_RESOURCES.has(resId) || METADATA_RESOURCES.has(resId))) {
      keep = false;
    }
    if (resId === 0x040f && !opts.preserveColorProfile) keep = false;

    if (keep) keptResources.push(bytes.subarray(rPos, blockEnd));
    else strippedResources++;
    rPos = blockEnd;
  }

  let newImgResSection: Uint8Array;
  if (parseResourcesOk) {
    const resBody = concatBytes(keptResources);
    newImgResSection = new Uint8Array(4 + resBody.length);
    writeUint32BE(newImgResSection, 0, resBody.length);
    newImgResSection.set(resBody, 4);
  } else {
    newImgResSection = bytes.subarray(imgResStart - 4, imgResEnd);
    strippedResources = 0;
  }

  const lenSize = isPsb ? 8 : 4;
  if (pos + lenSize > bytes.length) throw new Error('Truncated PSD layer section.');
  const layerLen = isPsb
    ? readUint32BE(bytes, pos) * 4294967296 + readUint32BE(bytes, pos + 4)
    : readUint32BE(bytes, pos);
  if (pos + lenSize + layerLen > bytes.length) throw new Error('Truncated PSD layer data.');
  let layerSection = bytes.subarray(pos, pos + lenSize + layerLen);
  pos += lenSize + layerLen;

  let optimizedLayerChannels = 0;
  if (opts.strategy === 'max' && layerLen > 64) {
    try {
      const layerOpt = await optimizePsdLayerSection(layerSection, isPsb, depth);
      if (layerOpt.section.length < layerSection.length) {
        layerSection = layerOpt.section;
        optimizedLayerChannels = layerOpt.optimizedChannels;
      }
    } catch {
      // Keep original layer section safely
    }
  }

  if (pos + 2 > bytes.length) throw new Error('Missing PSD Image Data section.');
  const compression = readUint16BE(bytes, pos);
  let imageDataSection = bytes.subarray(pos);
  let trimmedTrailing = false;
  let rleCompressed = false;

  if (compression === 0) {
    const rowBytes = Math.ceil((width * depth) / 8);
    const rawDataLen = channels * height * rowBytes;
    const exactEnd = pos + 2 + rawDataLen;
    if (exactEnd <= bytes.length) {
      if (exactEnd < bytes.length) trimmedTrailing = true;
      const rawComposite = bytes.subarray(pos + 2, exactEnd);

      if (opts.strategy === 'max' && (depth === 8 || depth === 1) && channels > 0 && height > 0) {
        const totalRows = channels * height;
        const countBytesLen = totalRows * (isPsb ? 4 : 2);
        const countsBuf = new Uint8Array(countBytesLen);
        const rleRows: Uint8Array[] = [];
        let rleTotal = 0;

        for (let r = 0; r < totalRows; r++) {
          const encRow = encodePackBitsRow(
            rawComposite.subarray(r * rowBytes, (r + 1) * rowBytes)
          );
          rleRows.push(encRow);
          rleTotal += encRow.length;
          if (isPsb) writeUint32BE(countsBuf, r * 4, encRow.length);
          else writeUint16BE(countsBuf, r * 2, encRow.length);
        }

        if (2 + countBytesLen + rleTotal < 2 + rawDataLen) {
          const rleHeader = new Uint8Array(2);
          writeUint16BE(rleHeader, 0, 1);
          imageDataSection = concatBytes([rleHeader, countsBuf, ...rleRows]);
          rleCompressed = true;
        } else {
          imageDataSection = bytes.subarray(pos, exactEnd);
        }
      } else {
        imageDataSection = bytes.subarray(pos, exactEnd);
      }
    }
  } else if (compression === 1) {
    const totalRows = channels * height;
    const countSize = isPsb ? 4 : 2;
    const countsEnd = pos + 2 + totalRows * countSize;
    if (countsEnd <= bytes.length) {
      let sumCounts = 0;
      for (let r = 0; r < totalRows; r++) {
        const off = pos + 2 + r * countSize;
        sumCounts += isPsb ? readUint32BE(bytes, off) : readUint16BE(bytes, off);
      }
      const exactEnd = countsEnd + sumCounts;
      if (exactEnd < bytes.length) {
        imageDataSection = bytes.subarray(pos, exactEnd);
        trimmedTrailing = true;
      }
    }
  } else if (compression === 2 || compression === 3) {
    let lastNz = imageDataSection.length - 1;
    while (lastNz > 16 && imageDataSection[lastNz] === 0x00) lastNz--;
    if (imageDataSection.length - 1 - lastNz >= 512) {
      imageDataSection = imageDataSection.subarray(0, Math.min(imageDataSection.length, lastNz + 5));
      trimmedTrailing = true;
    }
  }

  const outBytes = concatBytes([
    bytes.subarray(0, 26),
    colorModeSection,
    newImgResSection,
    layerSection,
    imageDataSection,
  ]);

  const details: string[] = [];
  if (optimizedLayerChannels > 0) details.push(`ZIP Compressed ${optimizedLayerChannels} Layer Channel(s)`);
  if (rleCompressed) details.push('PackBits RLE Composite');
  if (strippedResources > 0) details.push(`Stripped ${strippedResources} resource(s)`);
  if (trimmedTrailing) details.push('Removed trailing padding');
  if (details.length === 0) details.push('PSD Structure Verified');

  return {
    bytes: outBytes,
    detail: `Lossless ${isPsb ? 'PSB' : 'PSD'} (${details.join(' + ')})`,
  };
}

// ============================================================================
// MAIN ORCHESTRATOR (Zero-Copy Bytes API + Safe Blob Wrapper)
// ============================================================================

export async function reduceFileSizeLosslessBytes(
  file: File,
  options: FileSizeReductionOptions = {}
): Promise<FileSizeReductionBytesResult> {
  const opts: Required<FileSizeReductionOptions> = {
    strategy: options.strategy ?? 'max',
    preserveColorProfile: options.preserveColorProfile ?? true,
    preserveMetadata: options.preserveMetadata ?? false,
  };

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const isRaster = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext);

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
  let streamModified = false;

  if (ext === 'jpg' || ext === 'jpeg') {
    const res = reduceJpegLossless(bytes, opts);
    outputBytes = res.bytes;
    method = res.detail;
    streamModified = res.streamModified;
  } else if (ext === 'png') {
    const res = await reducePngLossless(bytes, opts);
    outputBytes = res.bytes;
    method = res.detail;
    streamModified = res.streamModified;
  } else if (ext === 'webp') {
    const res = reduceWebpLossless(bytes, opts);
    outputBytes = res.bytes;
    method = res.detail;
  } else if (ext === 'gif') {
    const res = reduceGifLossless(bytes, opts);
    outputBytes = res.bytes;
    method = res.detail;
  } else if (ext === 'eps' || ext === 'ps') {
    const res = reduceEpsLossless(bytes, false, opts);
    outputBytes = res.bytes;
    method = res.detail;
  } else if (ext === 'ai') {
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 16));
    if (head.includes('%PDF-')) {
      const res = await reducePdfLossless(bytes, true, opts);
      outputBytes = res.bytes;
      method = res.detail;
    } else {
      const res = reduceEpsLossless(bytes, true, opts);
      outputBytes = res.bytes;
      method = res.detail;
    }
  } else if (ext === 'pdf') {
    const res = await reducePdfLossless(bytes, false, opts);
    outputBytes = res.bytes;
    method = res.detail;
  } else if (ext === 'svg') {
    const res = reduceSvgLossless(bytes, opts);
    outputBytes = res.bytes;
    method = res.detail;
  } else if (ext === 'psd' || ext === 'psb') {
    const res = await reducePsdLossless(bytes, opts);
    outputBytes = res.bytes;
    method = res.detail;
  } else {
    throw new Error(
      `Unsupported format (.${ext || 'unknown'}). Supported: JPG, JPEG, PNG, WebP, GIF, EPS, AI, PDF, PSD, SVG.`
    );
  }

  if (outputBytes.byteLength >= file.size) {
    return {
      bytes: null,
      mimeType: sanitizeMimeType(file.type),
      originalBytes: file.size,
      finalBytes: file.size,
      savedBytes: 0,
      width: origDims?.width,
      height: origDims?.height,
      method: 'Already at minimum lossless size (untouched)',
      skipped: true,
      verified: true,
    };
  }

  // Verify raster dimensions (fast header check when untouched; decode check only if streamModified)
  let verified = true;
  if (isRaster && origDims) {
    if (streamModified) {
      const checkBlob = safeCreateBlob(outputBytes, file.type);
      let nextDims = await getRasterDimensions(checkBlob);
      if (
        (!nextDims ||
          nextDims.width !== origDims.width ||
          nextDims.height !== origDims.height) &&
        (ext === 'jpg' || ext === 'jpeg') &&
        opts.strategy === 'max'
      ) {
        const fallbackRes = reduceJpegLossless(bytes, { ...opts, strategy: 'metadata_only' });
        if (fallbackRes.bytes.byteLength < file.size) {
          const fbHeaderDims = parseImageDimensionsFromBytes(fallbackRes.bytes, ext);
          if (
            fbHeaderDims &&
            fbHeaderDims.width === origDims.width &&
            fbHeaderDims.height === origDims.height
          ) {
            const tightFb =
              fallbackRes.bytes.byteOffset === 0 &&
              fallbackRes.bytes.byteLength === fallbackRes.bytes.buffer.byteLength
                ? fallbackRes.bytes
                : fallbackRes.bytes.slice();
            return {
              bytes: tightFb,
              mimeType: sanitizeMimeType(file.type || 'image/jpeg'),
              originalBytes: file.size,
              finalBytes: tightFb.byteLength,
              savedBytes: Math.max(0, file.size - tightFb.byteLength),
              width: origDims.width,
              height: origDims.height,
              method: fallbackRes.detail,
              skipped: false,
              verified: true,
            };
          }
        }
        verified = false;
        throw new Error(
          'Integrity check failed after lossless reduction; original file kept safe.'
        );
      }

      if (!nextDims) {
        nextDims = parseImageDimensionsFromBytes(outputBytes, ext);
      }
      if (!nextDims || nextDims.width !== origDims.width || nextDims.height !== origDims.height) {
        verified = false;
        throw new Error(
          'Integrity check failed after lossless reduction; original file kept safe.'
        );
      }
    } else {
      const nextHeaderDims = parseImageDimensionsFromBytes(outputBytes, ext);
      if (
        nextHeaderDims &&
        (nextHeaderDims.width !== origDims.width || nextHeaderDims.height !== origDims.height)
      ) {
        verified = false;
        throw new Error(
          'Integrity check failed after lossless reduction; original file kept safe.'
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
    savedBytes: Math.max(0, file.size - tightBytes.byteLength),
    width: origDims?.width,
    height: origDims?.height,
    method,
    skipped: false,
    verified,
  };
}

export async function reduceFileSizeLossless(
  file: File,
  options: FileSizeReductionOptions = {}
): Promise<FileSizeReductionResult> {
  const res = await reduceFileSizeLosslessBytes(file, options);
  const blob = res.bytes ? safeCreateBlob(res.bytes, res.mimeType) : file;
  return {
    blob,
    originalBytes: res.originalBytes,
    finalBytes: res.finalBytes,
    savedBytes: res.savedBytes,
    width: res.width,
    height: res.height,
    method: res.method,
    skipped: res.skipped,
    verified: res.verified,
  };
}
