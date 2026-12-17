/** `fetch` that gives up: without a timeout, a wrong address keeps the app waiting for a minute or more. */
import type { FetchLike } from '@xon/shared/client';

const TIMEOUT_MS = 12000;

export const fetchWithTimeout: FetchLike = async (url, init) => {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: abort.signal });
    // Within the timeout too: the answer can stall halfway
    const text = await res.text();
    return { status: res.status, text: async () => text };
  } finally {
    clearTimeout(timer);
  }
};
