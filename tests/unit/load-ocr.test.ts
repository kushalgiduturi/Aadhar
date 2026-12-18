import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FakeTesseractWorker = { recognize: () => Promise<{ data: { text: string } }>; terminate: () => Promise<void> };

// Each scenario sets how the mocked createWorker behaves after it has spawned its Web Worker.
let behaviour: (spawned: Worker) => Promise<FakeTesseractWorker> = () => new Promise(() => undefined);

vi.mock("tesseract.js", () => ({
  // Like tesseract.js: the Web Worker is constructed synchronously, before the first await.
  createWorker: () => behaviour(new Worker("/vendor/tesseract/worker.min.js")),
}));

class FakeWorker {
  static instances: FakeWorker[] = [];
  terminate = vi.fn();
  constructor(public url: string) {
    FakeWorker.instances.push(this);
  }
}

const canvas = {} as HTMLCanvasElement;
let originalWorker: typeof globalThis.Worker | undefined;

beforeEach(() => {
  FakeWorker.instances = [];
  originalWorker = globalThis.Worker;
  globalThis.Worker = FakeWorker as unknown as typeof globalThis.Worker;
});

afterEach(() => {
  globalThis.Worker = originalWorker as typeof globalThis.Worker;
});

describe("recognizeCanvas worker clean-up", () => {
  it("terminates the spawned worker when start-up fails", async () => {
    behaviour = () => Promise.reject(new Error("core failed to load"));
    const { recognizeCanvas } = await import("@/lib/validation/adapters/load-ocr");
    await expect(recognizeCanvas(canvas, new AbortController().signal)).rejects.toThrow();
    expect(FakeWorker.instances).toHaveLength(1);
    expect(FakeWorker.instances[0]?.terminate).toHaveBeenCalledTimes(1);
    expect(globalThis.Worker).toBe(FakeWorker);
  });

  it("terminates the spawned worker when start-up hangs and the signal aborts", async () => {
    behaviour = () => new Promise(() => undefined);
    const { recognizeCanvas } = await import("@/lib/validation/adapters/load-ocr");
    const ac = new AbortController();
    const run = recognizeCanvas(canvas, ac.signal);
    await new Promise((r) => setTimeout(r, 0));
    ac.abort();
    await expect(run).rejects.toMatchObject({ name: "AbortError" });
    expect(FakeWorker.instances).toHaveLength(1);
    expect(FakeWorker.instances[0]?.terminate).toHaveBeenCalledTimes(1);
    expect(globalThis.Worker).toBe(FakeWorker);
  });

  it("returns the text and terminates the worker after use", async () => {
    behaviour = (spawned) =>
      Promise.resolve({
        recognize: async () => ({ data: { text: "ELECTRICITY BILL" } }),
        terminate: async () => spawned.terminate(),
      });
    const { recognizeCanvas } = await import("@/lib/validation/adapters/load-ocr");
    await expect(recognizeCanvas(canvas, new AbortController().signal)).resolves.toBe("ELECTRICITY BILL");
    expect(FakeWorker.instances).toHaveLength(1);
    expect(FakeWorker.instances[0]?.terminate).toHaveBeenCalled();
    expect(globalThis.Worker).toBe(FakeWorker);
  });
});
