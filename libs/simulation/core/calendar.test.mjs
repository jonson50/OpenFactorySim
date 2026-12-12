import { test, expect } from "vitest";
import { Calendar } from "./src/calendar.ts";

test("cancelling future work behind a live root bounds stored entries", () => {
  const calendar = new Calendar();
  for (let i = 0; i <= 10000; i++) {
    const id = Symbol();
    calendar.push({ id, time: i, priority: 0, sequence: i, action: () => i });
    if (i) calendar.cancel(id);
  }
  // Inspect storage directly so this regression needs no timing or GC assumptions.
  expect(calendar.heap.length).toBeLessThan(100);
});
