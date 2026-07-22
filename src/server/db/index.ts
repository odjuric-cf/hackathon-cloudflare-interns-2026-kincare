import type { D1Database } from '@cloudflare/workers-types';

export interface Bindings {
  DB: D1Database;
  RECORDINGS: R2Bucket;
  EXPORTS: R2Bucket;
  AI: Ai;
  ASSETS: Fetcher;
  ENVIRONMENT: string;
}

export function getDb(env: Bindings) {
  return env.DB;
}
