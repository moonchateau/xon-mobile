/** Simulated latency for fake services. Set to 0 in tests via `setSimulatedDelayScale(0)`. */
let scale = 1;

export function setSimulatedDelayScale(s: number) {
  scale = s;
}

export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms * scale));
