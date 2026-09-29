import { scanQueue } from '../../backend/scanner/worker/scanQueue.js';

console.log('================================================================');
console.log('  BACKGROUND WORKER QUEUE & CONCURRENCY VALIDATION');
console.log('================================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` -> ${detail}` : ''}`);
    process.exitCode = 1;
  }
}

async function runWorkerTests() {
  console.log('1. Testing Scan Job Enqueueing:');
  const job1 = scanQueue.enqueue({
    repoInput: './backend/scanner',
    userId: 'test-user-1',
  });

  assert(job1.id.length > 0, 'Job ID generated');
  assert(job1.status === 'queued' || job1.status === 'running', 'Initial job state is queued/running');
  assert(scanQueue.getJob(job1.id) !== undefined, 'Job retrievable from registry by ID');

  console.log('\n2. Testing Real-time Progress Event Streaming:');
  let progressCount = 0;
  const progressPromise = new Promise<void>((resolve) => {
    const onProgress = (j: any) => {
      if (j.id === job1.id) {
        progressCount++;
        if (progressCount >= 2) resolve();
      }
    };
    scanQueue.on('progress', onProgress);
  });

  console.log('\n3. Testing Concurrent Multi-Job Execution:');
  const job2 = scanQueue.enqueue({
    repoInput: './backend/scanner/engines',
    userId: 'test-user-2',
  });

  const job3 = scanQueue.enqueue({
    repoInput: './backend/scanner/ast',
    userId: 'test-user-3',
  });

  assert(job2.id !== job1.id && job3.id !== job2.id, 'Concurrent jobs have distinct IDs');

  console.log('   Waiting for worker pool to process concurrent jobs...');

  const waitForJob = (jobId: string) => {
    return new Promise<void>((resolve, reject) => {
      const check = () => {
        const j = scanQueue.getJob(jobId);
        if (j?.status === 'completed') {
          resolve();
        } else if (j?.status === 'failed') {
          reject(new Error(j.error));
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  };

  await Promise.all([
    waitForJob(job1.id),
    waitForJob(job2.id),
    waitForJob(job3.id),
  ]);

  const completed1 = scanQueue.getJob(job1.id);
  const completed2 = scanQueue.getJob(job2.id);
  const completed3 = scanQueue.getJob(job3.id);

  assert(completed1?.status === 'completed', 'Job 1 completed via background worker');
  assert(completed2?.status === 'completed', 'Job 2 completed via background worker');
  assert(completed3?.status === 'completed', 'Job 3 completed via background worker');

  assert(typeof completed1?.result?.overallScore === 'number', 'Job 1 produced valid ScanResult with overallScore');
  assert(typeof completed2?.result?.overallScore === 'number', 'Job 2 produced valid ScanResult with overallScore');
  assert(typeof completed3?.result?.overallScore === 'number', 'Job 3 produced valid ScanResult with overallScore');

  console.log('\n================================================================');
  console.log(`  WORKER QUEUE TESTS SUMMARY: ${passedTests} / ${totalTests} CHECKS PASSED`);
  console.log('================================================================\n');
}

runWorkerTests().catch((err) => {
  console.error('Worker test failed:', err);
  process.exit(1);
});
