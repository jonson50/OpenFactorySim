# @openfactorysim/core

ES modules, ES2022. All times use the same unit, conventionally seconds.

```ts
import { Simulation } from "@openfactorysim/core";
const sim = new Simulation(60, 42);
const results: number[] = [];
sim.schedule(5, () => results.push(sim.now));
sim.run(); // results contains 5, sim.now is 60
```

- `new Simulation(duration, seed = 42, limit = 100000)` starts at zero. Use a finite nonnegative duration, unsigned 32-bit seed and positive safe integer event limit per timestamp.
- `schedule(absoluteTime, action, priority = 0)` returns a unique opaque symbol. Only finite times at or after `now` and finite priorities are valid. Among pending events, earlier times, smaller priorities and earlier insertions win in that order. Callbacks can schedule work for the current time. `cancel(symbol)` returns true only for pending events.
- `run()` starts or resumes synchronous execution through the inclusive horizon, advancing to duration on exhaustion. Later events stay pending. Call `pause()` inside an event to return after it. Use `step()` for interactive control. It returns false without advancing if no eligible event remains.
- Recursive execution and reset during a callback throw. Callback exceptions propagate after consuming the event. The same-time guard throws before consuming the excess event, including across steps.
- The duration is read-only. Advancing to a later horizon starts a fresh event budget there. Repeating `run()` at the same time preserves the count. Actions run synchronously as plain functions without a calendar receiver. Use a closure or bind methods that need a receiver.
- `reset()` clears events, clock, counters and random stream. Schedule initial events again and clear any caller-owned data before replay.
- `entity(attributes)` returns an `Entity<T>` with a run-local sequential id, createdAt and the supplied attributes by reference. Keep mutable inputs separate between runs.
- `sim.random` or `new Random(seed)` provides constant(value), uniform(min,max) and exponential(mean). Use finite inputs, ordered bounds with finite span and a positive mean. Constant consumes no draws. Each other call consumes one Mulberry32 draw. For reproducibility keep callback order, runtime and seed fixed. This generator is for simulation only.

## Production lines

`validateProductionModel(value)` checks a parsed v1 document and narrows it to `ProductionModel` or throws. `runProductionLine(value)` performs the same checks, runs a fresh seeded simulation through the inclusive horizon and returns a `ProductionResult`. No state carries over between calls.

```ts
import { runProductionLine } from "@openfactorysim/core";
import line from "./line.json" with { type: "json" };

const result = runProductionLine(line);
console.log(result.created, result.completed.length, result.wip.length);
```

Each item appears once in either `completed` (id, createdAt, completedAt, cycleTime) or `wip` (id, createdAt, componentId). Cycle time includes all waiting since creation. The result also reports duration in seconds and `components` keyed by ID.

- Source creates the first item at zero. It holds at most one item and samples the next interval on successful transfer. It reports created count and blockedTime in seconds.
- Queue holds up to capacity in FIFO order. It reports final length and meanLength, the integral of length divided by duration.
- Processor starts immediately on acceptance. Each parallel slot is busy during service, blocked while holding completed work or starved while empty. busyTime, blockedTime and starvedTime are slot-seconds. Utilization is busyTime divided by capacity times duration, with both factors in the denominator.
- Sink accepts immediately and reports its completed count.

Mean length and utilization are zero at zero duration. Pending transfers run before service completions, then arrivals, with insertion order breaking ties. Use representable intervals that advance the clock. An interval rounded to zero movement throws.

### Interactive execution

`createProductionLine(model)` returns a fresh validated session. Keep its input unchanged during execution. Call `advance(n)` with a positive safe integer to execute up to n events. It returns true when exhaustion is observed and time has advanced to the horizon. If a batch ends exactly on the last event, the next advance observes exhaustion. Use `snapshot()` to read a detached ProductionResult through the current time, including transfers still pending at a shared timestamp. Use `finish()` to run through the horizon and return the final result.

`createProductionMonitor(model)` uses the same validation, event order and `advance(n)` rules. Its `snapshot()` returns duration, created, completed and wip counts, meanCycleTime (zero before the first completion), and components. The running mean can differ from a sum divided by count by floating-point rounding. Use the detailed session when individual item histories are needed.

If an event throws during production execution, discard that session. Further execution and snapshots throw because a transfer may have partially updated stations. Invalid batch sizes are rejected before execution and leave the session usable. Statistics that overflow the finite numeric range raise a RangeError.
