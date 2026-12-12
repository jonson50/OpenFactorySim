# 008 · Aggregate production monitoring (accepted)

## Context

The worker in [ADR 006](006-web.md) copied every completion and enumerated unfinished items on every batch. Fixed-size batches made cumulative reporting work quadratic in the number of items on a direct line.

## Decision

Share station construction and event execution between detailed and aggregate sessions. The worker uses the aggregate session. Each sink feeds one running mean and count in completion order. WIP equals creations minus completions because [ADR 005](005-industrial-flow.md) permits no loss or duplication. Compare both sessions after individual events, including pending transfers. Keep the existing worker messages and v1 JSON unchanged.

A production event failure invalidates its session because station mutations cannot be rolled back. This leaves the kernel's callback recovery semantics intact.

## Consequences

Aggregate snapshots take time and space proportional to station count. Live items and scheduled events still require memory. Completed items are discarded, so individual results require a detailed run. The online mean avoids overflowing a sum of large cycle times and may round differently.
