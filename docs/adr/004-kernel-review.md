# 004 · Kernel review and cancellation (accepted)

## Context

The milestone 1 review found three execution defects. After a single event at time 1 with limit 1, an idle advance to time 5 left no budget for a new event at 5. JavaScript could overwrite the TypeScript read-only duration and cause the next run to move time backwards. Calling a function as a property of the event also exposed the heap record as its receiver.

Cancellation removed a live ID while the heap still held the callback and everything it captured. A single earlier event could keep arbitrarily many cancelled entries in memory.

## Decision

Keep the existing core boundary and ordering from [ADR 002](002-execution.md). Simulation owns private run configuration and resets the count on every change of virtual time, including idle advances. Calendar owns ordering keys and a symbol-to-action map. Removing the map entry releases the calendar's callback reference immediately. Simulation calls the returned function directly.

When at least 64 keys remain and more than half are dead, filter the heap and rebuild it bottom up using the original sequence numbers. The threshold is a tuning choice to avoid repeated small rebuilds. Check after both cancellation and live removal because either can increase the dead fraction.

## Evidence and consequences

On Node 24.16.0 with exposed GC, keep one event at zero and immediately cancel each insertion at times 1 through 100,000. Each callback captured a separate array of 32 numbers. Measure heap usage after forced GC before and after the loop. The original calendar retained 100,001 keys and about 47.5 MiB of additional heap. The revised calendar retained 20 keys and about 0.12 MiB. These are single-run observations. Tests check storage bounds and sorted survivor order without relying on GC or timing.

Insertion and ordinary root removal cost O(log n). Cancellation has amortized expected O(1) cost. A rebuild takes O(n) time and temporary space, and a peek can still discard several dead roots. No latency guarantee follows from the memory result.

Run and step replay tests cover dynamic ties and seeded draws. The package still exports only the kernel entry point, with relative imports and no runtime dependencies. JavaScript consumers relying on enumerable configuration fields or the former callback receiver must adapt. Caller-owned side effects and floating-point timestamp differences remain outside the replay guarantee.
