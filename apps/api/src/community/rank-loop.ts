import { setTimeout as delay } from 'node:timers/promises';
export async function rankLoop(
  signal: AbortSignal,
  deliver: () => Promise<number>,
  wait: (ms: number) => Promise<void> = (ms: number) => delay(ms, undefined, { signal })
) {
  while (!signal.aborted) {
    try {
      await deliver();
    } catch {
      console.error(JSON.stringify({ event: 'discussion.delivery.failed' }));
    }
    if (!signal.aborted)
      await wait(5000).catch((e: unknown) => {
        if (!signal.aborted) throw e;
      });
  }
}
