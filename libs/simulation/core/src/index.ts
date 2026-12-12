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
  readonly #duration: number;
  readonly #seed: number;
  readonly #limit: number;
  constructor(duration: number, seed = 42, limit = 100000) {
    if (!Number.isFinite(duration) || duration < 0)
      throw new RangeError("Invalid duration");
    if (!Number.isSafeInteger(limit) || limit < 1)
      throw new RangeError("Invalid event limit");
    this.#duration = duration;
    this.#seed = seed;
    this.#limit = limit;
    this.#random = new Random(seed);
  }
  get duration() {
    return this.#duration;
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
  #advanceTo(time: number) {
    if (time !== this.#time) this.#count = 0;
    this.#time = time;
  }
  step(): boolean {
    this.#assertIdle();
    const next = this.#calendar.peek();
    if (!next || next.time > this.#duration) return false;
    this.#advanceTo(next.time);
    if (this.#count >= this.#limit)
      throw new Error("Same-time event limit exceeded");
    this.#count++;
    const action = this.#calendar.pop();
    this.#executing = true;
    try {
      action();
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
        this.#advanceTo(this.#duration);
        return;
      }
    }
  }
  reset() {
    this.#assertIdle();
    this.#calendar = new Calendar();
    this.#time = this.#sequence = this.#entities = this.#count = 0;
    this.#paused = false;
    this.#random = new Random(this.#seed);
  }
}
