import { describe, expect, it, vi } from 'vitest';
import { immediate } from '../../../src/core/triggers/immediate';

describe('immediate', () => {
  it('fires on a microtask, not synchronously', () => {
    const fire = vi.fn();
    immediate().triggerSubscribe(document.createElement('div'), fire);

    expect(fire).not.toHaveBeenCalled();
  });

  it('fires after the microtask runs', async () => {
    const fire = vi.fn();
    immediate().triggerSubscribe(document.createElement('div'), fire);

    await Promise.resolve();

    expect(fire).toHaveBeenCalledOnce();
  });

  it('cancels before the microtask runs when cleanup is called first', async () => {
    const fire = vi.fn();
    const cleanup = immediate().triggerSubscribe(document.createElement('div'), fire);

    cleanup();
    await Promise.resolve();

    expect(fire).not.toHaveBeenCalled();
  });

  it('cleanup is safe to call again after firing', async () => {
    const fire = vi.fn();
    const cleanup = immediate().triggerSubscribe(document.createElement('div'), fire);

    await Promise.resolve();
    expect(() => cleanup()).not.toThrow();
  });
});
