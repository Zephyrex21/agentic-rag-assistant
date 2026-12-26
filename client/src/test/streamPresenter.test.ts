import { describe, expect, it, vi } from 'vitest';
import { createStreamPresenter } from '../lib/streamPresenter';
import { consumeSseStream } from '../lib/api';

describe('stream presentation', () => {
  it('reveals burst text progressively and preserves the exact final string', async () => {
    vi.useFakeTimers();
    try {
      const parts: string[] = [];
      const presenter = createStreamPresenter(text => parts.push(text));
      const content = 'A real streamed answer 🚀 '.repeat(50);
      presenter.push(content);
      const done = presenter.finish();
      await vi.advanceTimersByTimeAsync(30);
      expect(parts.join('')).not.toBe(content);
      expect(parts.join('').length).toBeGreaterThan(0);
      await vi.advanceTimersByTimeAsync(1500);
      await done;
      expect(parts.join('')).toBe(content);
      expect(parts.length).toBeGreaterThan(1);
      expect(parts.every(p => !/[\uD800-\uDBFF]$/.test(p))).toBe(true);
    } finally { vi.useRealTimers(); }
  });
  it('does not delay the first delta until the final event', async () => {
    vi.useFakeTimers();
    try {
      const onText = vi.fn();
      const presenter = createStreamPresenter(onText);
      presenter.push('Hello');
      await vi.advanceTimersByTimeAsync(30);
      expect(onText).toHaveBeenCalledWith('Hello');
      presenter.push(' world');
      presenter.cancel();
      await vi.advanceTimersByTimeAsync(150);
      expect(onText).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
});

it('publishes chunks before done and then verification, even in one network packet', async () => {
  vi.useFakeTimers();
  try {
    const text = 'A complete answer with actual streamed chunks. '.repeat(12);
    const packet = ': connected\r\n\r\n' +
      'event: chunk\r\ndata: ' + JSON.stringify({text}) + '\r\n\r\n' +
      'event: done\r\ndata: ' + JSON.stringify({answer:text,sources:[]}) + '\r\n\r\n' +
      'event: verified\r\ndata: {"verified":true}\r\n\r\n';
    const order: string[] = [];
    let visible = '';
    const reading = consumeSseStream(new Response(packet), {
      onChunk: chunk => {visible += chunk; order.push('chunk');},
      onDone: () => order.push('done'),
      onVerified: () => order.push('verified'),
    });
    await vi.advanceTimersByTimeAsync(60);
    expect(visible.length).toBeGreaterThan(0);
    expect(visible).not.toBe(text);
    expect(order).not.toContain('done');
    await vi.runAllTimersAsync();
    await reading;
    expect(visible).toBe(text);
    expect(order.slice(-2)).toEqual(['done','verified']);
  } finally { vi.useRealTimers(); }
});
