/**
 * How often admin pages refetch while background jobs run. Version release,
 * assembly uploads, orthology processing and bundle extraction all poll at
 * this cadence, so progress feedback stays consistent across the pages.
 */
export const POLL_INTERVAL_MS = 5000;
