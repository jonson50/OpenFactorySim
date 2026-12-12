# 002 · Deterministic execution (accepted)

Simultaneous operations need a total order. Use a binary min-heap ordered by absolute time, priority and insertion sequence. [ADR 004](004-kernel-review.md) replaces the original live symbol set and lazy callback retention with a pending action map and periodic heap compaction.

Run synchronously through an inclusive horizon. Count executions per timestamp even across pauses to bound zero-delay cycles. Reset replaces the calendar and seeded Mulberry32 stream. Callback side effects remain the caller's responsibility. IEEE 754 arithmetic can separate mathematically identical timestamps. Use integer ticks when exact ties matter.
