import type { TriggerInterface } from '../interfaces/trigger.interface';

export function immediate(): TriggerInterface {
  return {
    triggerSubscribe(_element, fire) {
      let cancelled = false;

      queueMicrotask(() => {
        if (!cancelled) {
          fire();
        }
      });

      return () => {
        cancelled = true;
      };
    },
  };
}
