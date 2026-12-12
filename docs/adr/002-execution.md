# 002 · Deterministic execution (accepted)

Simultaneous operations need a total order. Use a binary min-heap ordered by absolute time, priority and insertion sequence. Push and removal cost O(log n). A live symbol set allows average O(1) cancellation. Dead entries retain closures until they reach the root or reset. Monitor memory on cancellation-heavy workloads.

Run synchronously through an inclusive horizon. Count executions per timestamp even across pauses to bound zero-delay cycles. Reset replaces the calendar and seeded Mulberry32 stream. Callback side effects remain the caller's responsibility. IEEE 754 arithmetic can separate mathematically identical timestamps. Use integer ticks when exact ties matter.
