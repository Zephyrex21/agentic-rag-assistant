/**
 * Present actual incoming SSE deltas at a readable cadence. Network bursts
 * can contain hundreds of tokens in one read; React would batch those into
 * a single paint. Never invent text or wait for the final answer to start.
 */
export function createStreamPresenter(onText: (text: string) => void) {
  const interval = 30;
  let pending = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let draining = false;
  let deadline = 0;
  let stopped = false;
  let resolveDrain: (() => void) | undefined;

  function settle() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    resolveDrain?.();
    resolveDrain = undefined;
  }

  function tick() {
    timer = undefined;
    if (stopped) return;
    if (pending) {
      // Start with a natural cadence; accelerate on large bursts, and
      // bound the remaining drain after the final event to about 1.4 s.
      const framesLeft = draining ? Math.max(1, Math.ceil((deadline - Date.now()) / interval)) : 65;
      let count = Math.max(9, Math.ceil(pending.length / framesLeft));
      // Do not cut a UTF-16 surrogate pair in half.
      if (count < pending.length && /[\uD800-\uDBFF]/.test(pending[count - 1])) count++;
      const text = pending.slice(0, count);
      pending = pending.slice(count);
      onText(text);
    }
    if (pending || !draining) {
      // Only keep ticking while there is actual work; never spin on idle.
      if (pending) timer = setTimeout(tick, interval);
      else if (draining) settle();
    } else settle();
  }

  return {
    push(text: string) {
      if (stopped || draining || !text) return;
      pending += text;
      // A single timer keeps all deltas in order and gives React a paint
      // opportunity even when the entire provider response arrives at once.
      if (timer === undefined) timer = setTimeout(tick, interval);
    },
    finish(): Promise<void> {
      draining = true;
      deadline = Date.now() + 1400;
      if (!pending || stopped) {
        settle();
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        resolveDrain = resolve;
        if (timer === undefined) timer = setTimeout(tick, interval);
      });
    },
    cancel() {
      stopped = true;
      pending = '';
      settle();
    },
  };
}
