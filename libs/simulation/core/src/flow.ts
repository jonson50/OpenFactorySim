import { Simulation, type Entity } from "./simulation.js";
import {
  validateProductionModel,
  type Component,
  type Distribution,
} from "./model.js";

type Item = Entity<Record<string, never>>;
type Completion = {
  id: number;
  createdAt: number;
  completedAt: number;
  cycleTime: number;
};
type Wip = { id: number; createdAt: number; componentId: string };
type Stats =
  | { type: "source"; created: number; blockedTime: number }
  | { type: "queue"; meanLength: number; length: number }
  | {
      type: "processor";
      busyTime: number;
      blockedTime: number;
      starvedTime: number;
      utilization: number;
    }
  | { type: "sink"; completed: number };

export interface ProductionResult {
  duration: number;
  created: number;
  completed: Completion[];
  wip: Wip[];
  components: Record<string, Stats>;
}

function after(
  sim: Simulation,
  d: Distribution,
  action: () => void,
  priority: number,
) {
  const delay =
    d.type === "constant"
      ? d.value
      : d.type === "uniform"
        ? sim.random.uniform(d.min, d.max)
        : sim.random.exponential(d.mean);
  const time = sim.now + delay;
  if (time <= sim.now)
    throw new RangeError("Interval too small to advance virtual time");
  if (time <= sim.duration) sim.schedule(time, action, priority);
}

interface Input {
  available(): boolean;
  accept(item: Item): void;
  onSpace?: () => void;
}
interface Output {
  ready: Item[];
  release(): Item;
  onReady?: () => void;
}

// Retry only when an item becomes ready or a destination releases space.
function connect(sim: Simulation, output: Output, input: Input) {
  function wake() {
    if (!output.ready.length || !input.available()) return;
    sim.schedule(
      sim.now,
      () => {
        while (output.ready.length && input.available()) {
          input.accept(output.release());
        }
      },
      -2,
    );
  }
  output.onReady = input.onSpace = wake;
}

interface Station {
  input?: Input;
  output?: Output;
  items(): Iterable<Item>;
  stats(): Stats;
}

class Source implements Station {
  private created = 0;
  private blockedTime = 0;
  readonly output: Output;
  constructor(
    private sim: Simulation,
    interval: Distribution,
  ) {
    const arrive = () => {
      this.created++;
      this.since = sim.now;
      this.output.ready.push(sim.entity({}));
      this.output.onReady!();
    };
    this.output = {
      ready: [],
      release: () => {
        this.blockedTime += sim.now - this.since;
        after(sim, interval, arrive, 0);
        return this.output.ready.shift()!;
      },
    };
    sim.schedule(0, arrive);
  }
  private since = 0;
  items() {
    return this.output.ready;
  }
  stats(): Stats {
    return {
      type: "source",
      created: this.created,
      blockedTime:
        this.blockedTime +
        (this.output.ready.length ? this.sim.now - this.since : 0),
    };
  }
}

class Queue implements Station {
  private area = 0;
  private last = 0;
  readonly input: Input;
  readonly output: Output;
  constructor(
    private sim: Simulation,
    capacity: number,
  ) {
    const count = (length: number) => {
      this.area += (sim.now - this.last) * length;
      this.last = sim.now;
    };
    this.input = {
      available: () => this.output.ready.length < capacity,
      accept: (item) => {
        count(this.output.ready.length);
        this.output.ready.push(item);
        this.output.onReady!();
      },
    };
    this.output = {
      ready: [],
      release: () => {
        count(this.output.ready.length);
        const item = this.output.ready.shift()!;
        this.input.onSpace!();
        return item;
      },
    };
  }
  items() {
    return this.output.ready;
  }
  stats(): Stats {
    const length = this.output.ready.length;
    const area = this.area + (this.sim.now - this.last) * length;
    return {
      type: "queue",
      length,
      meanLength: this.sim.now ? area / this.sim.now : 0,
    };
  }
}

class Processor implements Station {
  private active = new Set<Item>();
  private starvedTime = 0;
  private busyTime = 0;
  private blockedTime = 0;
  private last = 0;
  readonly input: Input;
  readonly output: Output;
  private integrate() {
    const dt = this.sim.now - this.last;
    this.busyTime += dt * this.active.size;
    this.starvedTime +=
      dt * (this.capacity - this.active.size - this.output.ready.length);
    this.blockedTime += dt * this.output.ready.length;
    this.last = this.sim.now;
  }
  constructor(
    private sim: Simulation,
    private capacity: number,
    processing: Distribution,
  ) {
    this.input = {
      available: () => this.active.size + this.output.ready.length < capacity,
      accept: (item) => {
        this.integrate();
        this.active.add(item);
        after(
          sim,
          processing,
          () => {
            this.integrate();
            this.active.delete(item);
            this.output.ready.push(item);
            this.output.onReady!();
          },
          -1,
        );
      },
    };
    this.output = {
      ready: [],
      release: () => {
        this.integrate();
        const item = this.output.ready.shift()!;
        this.input.onSpace!();
        return item;
      },
    };
  }
  *items() {
    yield* this.active;
    yield* this.output.ready;
  }
  stats(): Stats {
    const dt = this.sim.now - this.last;
    const busyTime = this.busyTime + dt * this.active.size;
    const total = this.capacity * this.sim.now;
    return {
      type: "processor",
      busyTime,
      blockedTime: this.blockedTime + dt * this.output.ready.length,
      starvedTime:
        this.starvedTime +
        dt * (this.capacity - this.active.size - this.output.ready.length),
      utilization: total ? busyTime / total : 0,
    };
  }
}

class Sink implements Station {
  private completed = 0;
  readonly input: Input;
  constructor(sim: Simulation, records: Completion[]) {
    this.input = {
      available: () => true,
      accept: ({ id, createdAt }) => {
        this.completed++;
        records.push({
          id,
          createdAt,
          completedAt: sim.now,
          cycleTime: sim.now - createdAt,
        });
      },
    };
  }
  items() {
    return [];
  }
  stats(): Stats {
    return { type: "sink", completed: this.completed };
  }
}

function station(
  sim: Simulation,
  c: Component,
  records: Completion[],
): Station {
  switch (c.type) {
    case "source":
      return new Source(sim, c.properties.arrivalInterval);
    case "queue":
      return new Queue(sim, c.properties.capacity);
    case "processor":
      return new Processor(
        sim,
        c.properties.capacity,
        c.properties.processingTime,
      );
    case "sink":
      return new Sink(sim, records);
  }
}

export function createProductionLine(model: unknown) {
  validateProductionModel(model);
  const { duration, randomSeed } = model.configuration;
  const sim = new Simulation(duration, randomSeed);
  const completed: Completion[] = [];
  const stations = new Map(
    model.components.map((c) => [c.id, station(sim, c, completed)]),
  );
  for (const { source, target } of model.connections) {
    connect(sim, stations.get(source)!.output!, stations.get(target)!.input!);
  }
  function snapshot(): ProductionResult {
    const wip: Wip[] = [];
    let created = 0;
    const components = Object.fromEntries(
      Array.from(stations, ([componentId, node]) => {
        for (const { id, createdAt } of node.items())
          wip.push({ id, createdAt, componentId });
        const stats = node.stats();
        if (stats.type === "source") created += stats.created;
        return [componentId, stats] as const;
      }),
    );
    return {
      duration: sim.now,
      created,
      completed: completed.map((item) => ({ ...item })),
      wip,
      components,
    };
  }
  return {
    snapshot,
    advance(events: number) {
      if (!Number.isSafeInteger(events) || events < 1)
        throw new RangeError("Invalid batch size");
      for (let i = 0; i < events; i++) {
        if (!sim.step()) {
          sim.run();
          return true;
        }
      }
      return false;
    },
    finish() {
      sim.run();
      return snapshot();
    },
  };
}

export function runProductionLine(model: unknown): ProductionResult {
  return createProductionLine(model).finish();
}
