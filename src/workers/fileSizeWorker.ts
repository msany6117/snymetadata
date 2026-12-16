import {
  expandFileSizeLosslessBytes,
  type FileSizeExpansionOptions,
} from '../services/fileSizeService';
import {
  reduceFileSizeLosslessBytes,
  type FileSizeReductionOptions,
} from '../services/fileSizeReduceService';

export type FileSizeWorkerRequest =
  | {
      id: number;
      mode: 'expand';
      file: File;
      options: FileSizeExpansionOptions;
    }
  | {
      id: number;
      mode: 'reduce';
      file: File;
      options: FileSizeReductionOptions;
    };

export interface FileSizeWorkerResponse {
  id: number;
  ok: boolean;
  error?: string;
  buffer?: ArrayBuffer | null;
  mimeType?: string;
  originalBytes?: number;
  finalBytes?: number;
  deltaBytes?: number;
  width?: number;
  height?: number;
  method?: string;
  skipped?: boolean;
  verified?: boolean;
}

self.onmessage = async (event: MessageEvent<FileSizeWorkerRequest>) => {
  const req = event.data;
  try {
    if (req.mode === 'expand') {
      const res = await expandFileSizeLosslessBytes(req.file, req.options);
      const transferBuf = res.bytes ? (res.bytes.buffer as ArrayBuffer) : null;
      const msg: FileSizeWorkerResponse = {
        id: req.id,
        ok: true,
        buffer: transferBuf,
        mimeType: res.mimeType,
        originalBytes: res.originalBytes,
        finalBytes: res.finalBytes,
        deltaBytes: res.addedBytes,
        width: res.width,
        height: res.height,
        method: res.method,
        skipped: res.skipped,
        verified: res.verified,
      };
      if (transferBuf) {
        (self as unknown as Worker).postMessage(msg, [transferBuf]);
      } else {
        (self as unknown as Worker).postMessage(msg);
      }
    } else {
      const res = await reduceFileSizeLosslessBytes(req.file, req.options);
      const transferBuf = res.bytes ? (res.bytes.buffer as ArrayBuffer) : null;
      const msg: FileSizeWorkerResponse = {
        id: req.id,
        ok: true,
        buffer: transferBuf,
        mimeType: res.mimeType,
        originalBytes: res.originalBytes,
        finalBytes: res.finalBytes,
        deltaBytes: res.savedBytes,
        width: res.width,
        height: res.height,
        method: res.method,
        skipped: res.skipped,
        verified: res.verified,
      };
      if (transferBuf) {
        (self as unknown as Worker).postMessage(msg, [transferBuf]);
      } else {
        (self as unknown as Worker).postMessage(msg);
      }
    }
  } catch (err: any) {
    const msg: FileSizeWorkerResponse = {
      id: req.id,
      ok: false,
      error: err?.message || 'Could not process file.',
    };
    (self as unknown as Worker).postMessage(msg);
  }
};
