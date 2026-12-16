export type ExportColorMode = 'RGB' | 'sRGB';

let cachedSrgbProfile: Uint8Array | null = null;

function writeAscii(buf: Uint8Array, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    buf[offset + i] = str.charCodeAt(i) & 0x7f;
  }
}

function writeUint32BE(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val >>> 0, false);
}

function writeUint16BE(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val & 0xffff, false);
}

function writeS15Fixed16(view: DataView, offset: number, val: number) {
  view.setInt32(offset, Math.round(val * 65536), false);
}

function buildXyzTag(x: number, y: number, z: number): Uint8Array {
  const buf = new Uint8Array(20);
  const view = new DataView(buf.buffer);
  writeAscii(buf, 0, 'XYZ ');
  writeUint32BE(view, 4, 0);
  writeS15Fixed16(view, 8, x);
  writeS15Fixed16(view, 12, y);
  writeS15Fixed16(view, 16, z);
  return buf;
}

function buildTextTag(text: string): Uint8Array {
  const rawLen = text.length + 1; // null-terminated ASCII
  const paddedLen = Math.ceil((8 + rawLen) / 4) * 4;
  const buf = new Uint8Array(paddedLen);
  const view = new DataView(buf.buffer);
  writeAscii(buf, 0, 'text');
  writeUint32BE(view, 4, 0);
  writeAscii(buf, 8, text);
  buf[8 + text.length] = 0;
  return buf;
}

function buildDescTag(description: string): Uint8Array {
  const asciiCount = description.length + 1;
  // Standard ICC v2 'desc' type:
  // 4 bytes 'desc' + 4 bytes reserved + 4 bytes asciiCount + ascii bytes
  // + 4 bytes unicodeCode + 4 bytes unicodeCount + 2 bytes scriptCode + 1 byte macCount + 67 bytes macName
  const totalUnpadded = 12 + asciiCount + 4 + 4 + 2 + 1 + 67;
  const paddedLen = Math.ceil(totalUnpadded / 4) * 4;
  const buf = new Uint8Array(paddedLen);
  const view = new DataView(buf.buffer);
  writeAscii(buf, 0, 'desc');
  writeUint32BE(view, 4, 0);
  writeUint32BE(view, 8, asciiCount);
  writeAscii(buf, 12, description);
  buf[12 + description.length] = 0;
  return buf;
}

function buildSrgbCurvTag(points = 1024): Uint8Array {
  const totalLen = 12 + points * 2;
  const paddedLen = Math.ceil(totalLen / 4) * 4;
  const buf = new Uint8Array(paddedLen);
  const view = new DataView(buf.buffer);
  writeAscii(buf, 0, 'curv');
  writeUint32BE(view, 4, 0);
  writeUint32BE(view, 8, points);
  for (let i = 0; i < points; i++) {
    const v = i / (points - 1);
    const linear = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const u16 = Math.max(0, Math.min(65535, Math.round(linear * 65535)));
    writeUint16BE(view, 12 + i * 2, u16);
  }
  return buf;
}

/**
 * Generates a standard ICC v2.1.0 sRGB IEC61966-2.1 color profile.
 */
export function getSrgbIccProfile(): Uint8Array {
  if (cachedSrgbProfile) return cachedSrgbProfile;

  const descTag = buildDescTag('sRGB IEC61966-2.1');
  const cprtTag = buildTextTag('Public Domain');
  const wtptTag = buildXyzTag(0.9504547119140625, 1.0, 1.08905029296875); // D65
  const bkptTag = buildXyzTag(0, 0, 0);
  const rXyzTag = buildXyzTag(0.436065673828125, 0.2224884033203125, 0.013916015625);
  const gXyzTag = buildXyzTag(0.3851470947265625, 0.7168731689453125, 0.097076416015625);
  const bXyzTag = buildXyzTag(0.14306640625, 0.06060791015625, 0.7140960693359375);
  const curvTag = buildSrgbCurvTag(1024);

  const uniqueBlocks: { sigs: string[]; data: Uint8Array }[] = [
    { sigs: ['desc'], data: descTag },
    { sigs: ['cprt'], data: cprtTag },
    { sigs: ['wtpt'], data: wtptTag },
    { sigs: ['bkpt'], data: bkptTag },
    { sigs: ['rXYZ'], data: rXyzTag },
    { sigs: ['gXYZ'], data: gXyzTag },
    { sigs: ['bXYZ'], data: bXyzTag },
    { sigs: ['rTRC', 'gTRC', 'bTRC'], data: curvTag },
  ];

  const tagCount = 10;
  const headerSize = 128;
  const tagTableSize = 4 + tagCount * 12;
  let dataOffset = headerSize + tagTableSize;

  const entries: { sig: string; offset: number; size: number }[] = [];
  for (const block of uniqueBlocks) {
    for (const sig of block.sigs) {
      entries.push({ sig, offset: dataOffset, size: block.data.byteLength });
    }
    dataOffset += block.data.byteLength;
  }

  const totalSize = dataOffset;
  const profile = new Uint8Array(totalSize);
  const view = new DataView(profile.buffer);

  // ICC 128-byte Header
  writeUint32BE(view, 0, totalSize); // Profile size
  writeAscii(profile, 4, '\0\0\0\0'); // Preferred CMM type
  writeUint32BE(view, 8, 0x02100000); // Version 2.1.0
  writeAscii(profile, 12, 'mntr'); // Profile/Device class: Display
  writeAscii(profile, 16, 'RGB '); // Color space of data
  writeAscii(profile, 20, 'XYZ '); // PCS
  // Date/Time: 2024-01-01 00:00:00
  writeUint16BE(view, 24, 2024);
  writeUint16BE(view, 26, 1);
  writeUint16BE(view, 28, 1);
  writeUint16BE(view, 30, 0);
  writeUint16BE(view, 32, 0);
  writeUint16BE(view, 34, 0);
  writeAscii(profile, 36, 'acsp'); // Profile file signature
  writeAscii(profile, 40, 'APPL'); // Primary platform
  writeUint32BE(view, 44, 0); // Profile flags
  writeUint32BE(view, 48, 0); // Device manufacturer
  writeUint32BE(view, 52, 0); // Device model
  writeUint32BE(view, 56, 0); // Device attributes hi
  writeUint32BE(view, 60, 0); // Device attributes lo
  writeUint32BE(view, 64, 0); // Rendering intent: Perceptual
  // PCS illuminant (D50)
  writeS15Fixed16(view, 68, 0.964202880859375);
  writeS15Fixed16(view, 72, 1.0);
  writeS15Fixed16(view, 76, 0.8249053955078125);

  // Tag Table
  writeUint32BE(view, 128, tagCount);
  for (let i = 0; i < entries.length; i++) {
    const entryOffset = 132 + i * 12;
    writeAscii(profile, entryOffset, entries[i].sig);
    writeUint32BE(view, entryOffset + 4, entries[i].offset);
    writeUint32BE(view, entryOffset + 8, entries[i].size);
  }

  // Tag Data
  let writePos = headerSize + tagTableSize;
  for (const block of uniqueBlocks) {
    profile.set(block.data, writePos);
    writePos += block.data.byteLength;
  }

  cachedSrgbProfile = profile;
  return profile;
}

/**
 * Embeds the sRGB IEC61966-2.1 ICC profile into a JPEG Blob via an APP2 ICC_PROFILE segment.
 */
export async function injectJpegSrgbIcc(jpegBlob: Blob): Promise<Blob> {
  try {
    const arrayBuffer = await jpegBlob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      return jpegBlob;
    }

    const icc = getSrgbIccProfile();
    // APP2 segment: FF E2 + 2-byte length + "ICC_PROFILE\0" (12) + seq (1) + count (1) + icc
    const payloadLen = 2 + 12 + 2 + icc.length;
    const app2 = new Uint8Array(2 + payloadLen);
    app2[0] = 0xff;
    app2[1] = 0xe2;
    app2[2] = (payloadLen >> 8) & 0xff;
    app2[3] = payloadLen & 0xff;
    writeAscii(app2, 4, 'ICC_PROFILE');
    app2[15] = 0x00;
    app2[16] = 0x01; // Sequence 1
    app2[17] = 0x01; // Total chunks 1
    app2.set(icc, 18);

    // Insert right after APP0 (if present) so JFIF remains first segment after SOI
    let insertPos = 2;
    if (bytes.length >= 6 && bytes[2] === 0xff && bytes[3] === 0xe0) {
      const app0Len = (bytes[4] << 8) | bytes[5];
      if (app0Len >= 2 && 4 + app0Len <= bytes.length) {
        insertPos = 4 + app0Len;
      }
    }

    const result = new Uint8Array(bytes.length + app2.length);
    result.set(bytes.subarray(0, insertPos), 0);
    result.set(app2, insertPos);
    result.set(bytes.subarray(insertPos), insertPos + app2.length);
    return new Blob([result], { type: 'image/jpeg' });
  } catch (e) {
    console.warn('Failed to inject sRGB ICC profile into JPEG:', e);
    return jpegBlob;
  }
}
