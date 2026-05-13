import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { env } from './infrastructure/config/env';

const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
export const integrationQueue = new Queue('integration-events', { connection });

export const worker = new Worker(
  'integration-events',
  async (job) => {
    console.log(JSON.stringify({ level: 'info', message: 'processed integration event', jobId: job.id, name: job.name }));
    return { ok: true };
  },
  { connection }
);

worker.on('failed', (job, error) => {
  console.error(JSON.stringify({ level: 'error', message: 'integration job failed', jobId: job?.id, error: error.message }));
});
