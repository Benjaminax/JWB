import { parentPort, workerData } from 'worker_threads';
import { runFullCodeScan } from '../index.js';
import type { ScanOptions } from '../index.js';

if (parentPort) {
  parentPort.on('message', async (message: { type: 'START_SCAN'; options: ScanOptions }) => {
    if (message.type === 'START_SCAN') {
      try {
        const { options } = message;

        const result = await runFullCodeScan({
          ...options,
          onProgress: (stage, msg) => {
            parentPort?.postMessage({
              type: 'PROGRESS',
              stage,
              message: msg,
            });
          },
        });

        parentPort?.postMessage({
          type: 'COMPLETE',
          result,
        });
      } catch (err: any) {
        parentPort?.postMessage({
          type: 'ERROR',
          error: err?.message || 'Scan execution failed in worker thread',
          stack: err?.stack,
        });
      }
    }
  });
}
