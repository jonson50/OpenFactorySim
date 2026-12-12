import { Calendar } from "./calendar.js";
import { Random } from "./random.js";
export { Random };

export interface Entity<T extends object> {
  readonly id: number;
  readonly createdAt: number;
  readonly attributes: T;
}

export class Simulation {
  #time = 0;
  #calendar = new Calendar();
  #sequence = 0;
  #entities = 0;
  #executing = false;
  #paused = false;
  #count = 0;
  #random: Random;
  constructor(
    readonly duration: number,
    private readonly seed = 42,
    private readonly limit = 100000,
  ) {
    if (!Number.isFinite(duration) || duration < 0)
      throw new RangeError("Invalid duration");
    if (!Number.isSafeInteger(limit) || limit < 1)
      throw new RangeError("Invalid event limit");
    this.#random = new Random(seed);
  }
  get now() {
    return this.#time;
  }
  get random() {
    return this.#random;
  }
  entity<T extends object>(attributes: T): Entity<T> {
    return { id: ++this.#entities, createdAt: this.now, attributes };
  }
  schedule(time: number, action: () => void, priority = 0): symbol {
    if (!Number.isFinite(time) || time < this.now || !Number.isFinite(priority))
      throw new RangeError("Invalid event time or priority");
    const id = Symbol();
    this.#calendar.push({
      id,
      time,
      action,
      priority,
      sequence: this.#sequence++,
    });
    return id;
  }
  cancel(id: symbol) {
    return this.#calendar.cancel(id);
  }
  pause() {
    this.#paused = true;
  }
  #assertIdle() {
    if (this.#executing)
      throw new Error("Cannot advance or reset inside an event");
  }
  step(): boolean {
    this.#assertIdle();
    const next = this.#calendar.peek();
    if (!next || next.time > this.duration) return false;
    if (next.time !== this.now) this.#count = 0;
    if (this.#count >= this.limit)
      throw new Error("Same-time event limit exceeded");
    this.#count++;
    this.#calendar.pop();
    this.#time = next.time;
    this.#executing = true;
    try {
      next.action();
    } finally {
      this.#executing = false;
    }
    return true;
  }
  run() {
    this.#assertIdle();
    this.#paused = false;
    while (!this.#paused) {
      if (!this.step()) {
        this.#time = this.duration;
        return;
      }
    }
  }
  reset() {
    this.#assertIdle();
    this.#calendar = new Calendar();
    this.#time = this.#sequence = this.#entities = this.#count = 0;
    this.#paused = false;
    this.#random = new Random(this.seed);
  }
}
