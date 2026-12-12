# 005 · Industrial flow (accepted)

## Context

Model v1 names endpoints without routing policies. The kernel provides ordering and virtual time. Industrial components need a shared rule for ownership when a destination fills.

## Decision

Keep the v1 data contract and expose validation and synchronous execution from the core package. Internal stations compose explicit, single-use ports over a fresh Simulation. Validate every path before scheduling. Permit independent source-to-sink chains. Reserve merges, branches and routing for a later milestone.

A source creates one item at zero and restarts its interval after handoff. A completed processor item keeps its slot until accepted. Each connection wakes on readiness or released space. At a shared timestamp, pending transfers have priority -2, service completions -1 and arrivals 0. Kernel insertion order resolves remaining ties. Queue order follows acceptance and processor output order follows completion.

## Consequences

Blocking propagates upstream without polling or discarded arrivals. Starvation measures unused processor slots. Time integrals include the tail through the inclusive horizon. Only sink entries contribute cycle times. Per-item results allow conservation checks and require memory proportional to the number created. Replay depends on component order for simultaneous source events and shared seeded draws.
