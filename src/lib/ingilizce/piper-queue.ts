type Priority = "foreground" | "prefetch";
type Entry<T> = {
  key: string;
  run: () => Promise<T>;
  signal?: AbortSignal;
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
};

function cancelled(): DOMException {
  return new DOMException("Speech request cancelled.", "AbortError");
}

// Keep the running inference and at most one request of each priority.
export function createPiperQueue<T>() {
  let active: Entry<T> | undefined;
  let foreground: Entry<T> | undefined;
  let prefetch: Entry<T> | undefined;

  function drain(): void {
    if (active) return;
    while (foreground || prefetch) {
      const entry = (foreground ?? prefetch)!;
      if (foreground) foreground = undefined;
      else prefetch = undefined;
      if (entry.signal?.aborted) {
        entry.reject(cancelled());
        continue;
      }
      active = entry;
      void Promise.resolve().then(entry.run).then(entry.resolve, entry.reject).finally(() => {
        active = undefined;
        drain();
      });
      break;
    }
  }

  return (key: string, priority: Priority, run: () => Promise<T>, signal?: AbortSignal): Promise<T> => {
    if (signal?.aborted) return Promise.reject(cancelled());
    if (active?.key === key) return active.promise;
    if (foreground?.key === key) {
      if (priority === "foreground") foreground.signal = signal;
      return foreground.promise;
    }
    if (prefetch?.key === key && priority === "foreground") {
      foreground?.reject(cancelled());
      foreground = prefetch;
      foreground.signal = signal;
      prefetch = undefined;
      return foreground.promise;
    }
    if (prefetch?.key === key && !prefetch.signal?.aborted) return prefetch.promise;
    let resolve!: Entry<T>['resolve'];
    let reject!: Entry<T>['reject'];
    const promise = new Promise<T>((accept, decline) => {
      resolve = accept;
      reject = decline;
    });
    const entry = { key, run, signal, promise, resolve, reject };
    if (priority === "foreground") {
      foreground?.reject(cancelled());
      foreground = entry;
    } else {
      prefetch?.reject(cancelled());
      prefetch = entry;
    }
    drain();
    return promise;
  };
}
