import { signal } from "@angular/core";
import type { ProductionModel } from "@openfactorysim/core";
import type { Command, Reply, Snapshot } from "./protocol";
export class Player {
  readonly result = signal<Snapshot | null>(null);
  readonly history = signal<{ x: number; y: number }[]>([]);
  readonly running = signal(false);
  readonly error = signal("");
  readonly pending = signal(false);
  speed = 1;
  private worker?: Worker;
  private timer?: number;
  pause() {
    this.running.set(false);
    window.clearTimeout(this.timer);
  }
  reset() {
    this.pause();
    this.worker?.terminate();
    this.worker = undefined;
    this.result.set(null);
    this.history.set([]);
    this.error.set("");
    this.pending.set(false);
  }
  play(model: ProductionModel, step = false) {
    if (this.pending()) return;
    if (this.result()?.done) this.reset();
    this.running.set(!step);
    const fresh = !this.worker;
    try {
      const worker = (this.worker ??= new Worker(
        new URL("./simulation.worker", import.meta.url),
        { type: "module" },
      ));
      worker.onerror = () => {
        if (worker === this.worker)
          this.fail("Simulation worker failed to load");
      };
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (worker !== this.worker) return;
        this.pending.set(false);
        if ("error" in data) {
          this.fail(data.error);
          return;
        }
        this.result.set(data);
        this.history.update((points) => [
          ...points.slice(-299),
          { x: data.time, y: data.completed },
        ]);
        if (data.done) this.pause();
        if (this.running())
          this.timer = window.setTimeout(() => this.play(model), 90);
      };
      this.pending.set(true);
      worker.postMessage({
        model: fresh ? model : undefined,
        events: step ? 1 : 80 * this.speed,
      } satisfies Command);
    } catch (e) {
      this.fail(String(e));
    }
  }
  private fail(message: string) {
    this.reset();
    this.error.set(message);
  }
}
