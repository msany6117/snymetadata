import {
  expandFileSizeLossless,
  safeCreateBlob,
  type FileSizeExpansionOptions,
} from './fileSizeService';
import {
  reduceFileSizeLossless,
  type FileSizeReductionOptions,
} from './fileSizeReduceService';
import type {
  FileSizeWorkerRequest,
  FileSizeWorkerResponse,
} from '../workers/fileSizeWorker';

export interface ProcessedFileSizeOutput {
  blob: Blob;
  originalBytes: number;
  finalBytes: number;
  width?: number;
  height?: number;
  method: string;
  skipped: boolean;
  verified: boolean;
}

interface PendingJob {
  resolve: (val: ProcessedFileSizeOutput) => void;
  reject: (err: Error) => void;
  file: File;
}

interface WorkerSlot {
  worker: Worker;
  busy: boolean;
  pending: Map<number, PendingJob>;
}

export class FileSizeWorkerPool {
  private slots: WorkerSlot[] = [];
  private nextId = 1;
  private workerSupported = typeof Worker !== 'undefined';
  private maxWorkers: number;

  constructor(maxWorkers = 2) {
    this.maxWorkers = maxWorkers;
  }

  private createSlot(): WorkerSlot | null {
    if (!this.workerSupported) return null;
    try {
      const worker = new Worker(
        new URL('../workers/fileSizeWorker.ts', import.meta.url),
        { type: 'module' }
      );
      const slot: WorkerSlot = { worker, busy: false, pending: new Map() };
      worker.onmessage = (event: MessageEvent<FileSizeWorkerResponse>) => {
        const msg = event?.data;
        if (!msg || typeof msg !== 'object' || typeof msg.id !== 'number') return;
        const job = slot.pending.get(msg.id);
        if (!job) return;
        slot.pending.delete(msg.id);
        slot.busy = slot.pending.size > 0;

        if (!msg.ok) {
          job.reject(new Error(msg.error || 'Could not process file.'));
          return;
        }
        try {
          const blob =
            msg.buffer != null
              ? safeCreateBlob(new Uint8Array(msg.buffer), msg.mimeType)
              : job.file;
          job.resolve({
            blob,
            originalBytes: msg.originalBytes ?? job.file.size,
            finalBytes: msg.finalBytes ?? blob.size,
            width: msg.width,
            height: msg.height,
            method: msg.method || 'Processed',
            skipped: Boolean(msg.skipped),
            verified: Boolean(msg.verified),
          });
        } catch (err: any) {
          job.reject(new Error(err?.message || 'Could not construct output file.'));
        }
      };

      worker.onerror = (err) => {
        // Reject pending jobs on this crashed slot and remove slot
        for (const [, job] of slot.pending) {
          job.reject(new Error(err?.message || 'Background worker error.'));
        }
        slot.pending.clear();
        this.slots = this.slots.filter((s) => s !== slot);
        try {
          worker.terminate();
        } catch {
          // ignore
        }
      };

      this.slots.push(slot);
      return slot;
    } catch {
      this.workerSupported = false;
      return null;
    }
  }

  private acquireSlot(): WorkerSlot | null {
    if (!this.workerSupported) return null;
    const idle = this.slots.find((s) => !s.busy);
    if (idle) return idle;
    if (this.slots.length < this.maxWorkers) {
      return this.createSlot();
    }
    // Pick least loaded slot
    let best = this.slots[0];
    for (const s of this.slots) {
      if (s.pending.size < best.pending.size) best = s;
    }
    return best || null;
  }

  async runExpand(
    file: File,
    options: FileSizeExpansionOptions
  ): Promise<ProcessedFileSizeOutput> {
    const slot = this.acquireSlot();
    if (!slot) {
      return expandFileSizeLossless(file, options);
    }

    const id = this.nextId++;
    return new Promise<ProcessedFileSizeOutput>((resolve, reject) => {
      slot.busy = true;
      slot.pending.set(id, { resolve, reject, file });
      const req: FileSizeWorkerRequest = { id, mode: 'expand', file, options };
      try {
        slot.worker.postMessage(req);
      } catch {
        slot.pending.delete(id);
        slot.busy = slot.pending.size > 0;
        expandFileSizeLossless(file, options).then(resolve, reject);
      }
    });
  }

  async runReduce(
    file: File,
    options: FileSizeReductionOptions
  ): Promise<ProcessedFileSizeOutput> {
    const slot = this.acquireSlot();
    if (!slot) {
      return reduceFileSizeLossless(file, options);
    }

    const id = this.nextId++;
    return new Promise<ProcessedFileSizeOutput>((resolve, reject) => {
      slot.busy = true;
      slot.pending.set(id, { resolve, reject, file });
      const req: FileSizeWorkerRequest = { id, mode: 'reduce', file, options };
      try {
        slot.worker.postMessage(req);
      } catch {
        slot.pending.delete(id);
        slot.busy = slot.pending.size > 0;
        reduceFileSizeLossless(file, options).then(resolve, reject);
      }
    });
  }

  dispose(): void {
    for (const slot of this.slots) {
      for (const [, job] of slot.pending) {
        job.reject(new Error('Processing cancelled.'));
      }
      slot.pending.clear();
      try {
        slot.worker.terminate();
      } catch {
        // ignore
      }
    }
    this.slots = [];
  }
}
