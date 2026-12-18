// Browser-only tesseract.js adapter. Loaded lazily from extractFacts. Worker, wasm cores and
// language data are all self-hosted under /vendor/tesseract/; nothing is cached or sent anywhere.
export const TESSERACT_PATHS = {
  workerPath: "/vendor/tesseract/worker.min.js",
  corePath: "/vendor/tesseract/core",
  langPath: "/vendor/tesseract/lang",
} as const;

const LANGS = ["eng", "hin"];
/** OEM 1: LSTM only, which matches the 4.0.0_best_int language data we ship. */
const OEM_LSTM_ONLY = 1;

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError");
}

/**
 * Calls fn with globalThis.Worker wrapped so every Worker constructed during the call is recorded.
 * The wrap lasts only for this synchronous call and the original is always restored, so no other
 * code's workers are affected.
 */
function captureWorkers<T>(fn: () => T): { result: T; spawned: Worker[] } {
  const spawned: Worker[] = [];
  const Original = globalThis.Worker;
  if (typeof Original !== "function") return { result: fn(), spawned };
  const Capturing = function (...args: ConstructorParameters<typeof Worker>) {
    const w = new Original(...args);
    spawned.push(w);
    return w;
  } as unknown as typeof Worker;
  Capturing.prototype = Original.prototype;
  globalThis.Worker = Capturing;
  try {
    return { result: fn(), spawned };
  } finally {
    globalThis.Worker = Original;
  }
}

/** Runs OCR (English and Hindi) on the canvas. The worker is always terminated, also on abort. */
export async function recognizeCanvas(canvas: HTMLCanvasElement, signal: AbortSignal): Promise<string> {
  if (signal.aborted) throw abortError();
  // tesseract.js is CommonJS: depending on the bundler's interop its API is on the namespace or on `default`.
  const mod = (await import("tesseract.js")) as typeof import("tesseract.js") & { default?: typeof import("tesseract.js") };
  const createWorker = mod.createWorker ?? mod.default?.createWorker;
  if (typeof createWorker !== "function") throw new Error("tesseract.js failed to load");
  // Without an errorHandler, a failed start (for example missing language data) throws inside
  // tesseract.js and createWorker never settles. With one, we fail fast instead of waiting for the timeout.
  let onEngineError: () => void = () => undefined;
  // createWorker spawns its Web Worker synchronously, before its first await. Capturing it lets us
  // terminate it even when start-up fails and tesseract.js never hands the worker back.
  const { result: creating, spawned } = captureWorkers(() =>
    createWorker(LANGS, OEM_LSTM_ONLY, {
      ...TESSERACT_PATHS,
      workerBlobURL: false,
      cacheMethod: "none",
      gzip: true,
      errorHandler: () => onEngineError(),
    }),
  );
  let killed = false;
  const killSpawned = () => {
    if (killed) return;
    killed = true;
    for (const w of spawned) w.terminate();
  };
  // If we stop waiting (abort, timeout or engine error) while the worker is still starting, kill it.
  const worker = await new Promise<Awaited<typeof creating>>((resolve, reject) => {
    const stop = () => {
      killSpawned();
      reject(abortError());
    };
    onEngineError = () => {
      signal.removeEventListener("abort", stop);
      killSpawned();
      reject(new Error("OCR engine failed to start"));
    };
    signal.addEventListener("abort", stop, { once: true });
    creating.then(
      (w) => {
        signal.removeEventListener("abort", stop);
        resolve(w);
      },
      (err: unknown) => {
        signal.removeEventListener("abort", stop);
        killSpawned();
        reject(err);
      },
    );
  });
  // From here on a failed job rejects worker.recognize itself.
  onEngineError = () => undefined;
  const onAbort = () => {
    void worker.terminate().catch(() => undefined);
    killSpawned();
  };
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    if (signal.aborted) throw abortError();
    const { data } = await worker.recognize(canvas);
    if (signal.aborted) throw abortError();
    return data.text;
  } finally {
    signal.removeEventListener("abort", onAbort);
    await worker.terminate().catch(() => undefined);
    killSpawned();
  }
}
