import { test, expect } from "vitest";
import { Simulation, Random } from "./src/index.ts";
test("a failing event is consumed and the next event can still run", () => {
  const sim = new Simulation(2);
  const failed = sim.schedule(1, () => {
    throw new Error("event failure");
  });
  sim.schedule(2, () => sim.pause());
  expect(() => sim.run()).toThrow("event failure");
  expect(sim.now).toBe(1);
  expect(sim.cancel(failed)).toBe(false);
  sim.run();
  expect(sim.now).toBe(2);
});
test("same-time cancellation and a fresh budget at each timestamp", () => {
  const sim = new Simulation(1, 0, 1);
  const trace = [];
  const pending = sim.schedule(0, () => trace.push("cancelled"));
  sim.schedule(0, () => sim.cancel(pending), -1);
  sim.schedule(1, () => trace.push("end"));
  sim.run();
  expect(trace).toEqual(["end"]);
});
const noop = () => {};
test("chronology, priorities, FIFO and newly scheduled events", () => {
  const s = new Simulation(5),
    trace = [];
  s.schedule(5, () => trace.push("end"));
  s.schedule(2, () => {
    trace.push("a");
    s.schedule(2, () => trace.push("c"));
  });
  s.schedule(2, () => trace.push("b"));
  s.schedule(2, () => trace.push("first"), -1);
  s.schedule(6, () => trace.push("late"));
  s.run();
  expect(trace).toEqual(["first", "a", "b", "c", "end"]);
  expect(s.now).toBe(5);
  expect(s.step()).toBe(false);
});
test("many events agree with sorted reference", () => {
  const s = new Simulation(100),
    trace = [];
  const events = Array.from({ length: 2000 }, (_, i) => ({
    i,
    t: (i * 37) % 101,
    p: i % 7,
  }));
  for (const e of events) s.schedule(e.t, () => trace.push(e), e.p);
  s.run();
  expect(trace).toEqual(
    events.sort((a, b) => a.t - b.t || a.p - b.p || a.i - b.i),
  );
});
test("cancellation is local, idempotent and skips dead entries", () => {
  const a = new Simulation(3),
    b = new Simulation(3);
  const id = a.schedule(1, () => {
    throw Error();
  });
  b.schedule(1, noop);
  expect(b.cancel(id)).toBe(false);
  expect(a.cancel(id)).toBe(true);
  expect(a.cancel(id)).toBe(false);
  expect(a.step()).toBe(false);
  expect(b.now).toBe(0);
  expect(b.step()).toBe(true);
});
test("empty run advances to horizon and reset drops work", () => {
  const s = new Simulation(9);
  s.run();
  expect(s.now).toBe(9);
  s.reset();
  s.schedule(0, () => {
    throw Error();
  });
  s.reset();
  expect(s.now).toBe(0);
  expect(s.step()).toBe(false);
});
test("pause, step, resume and reject reentrancy", () => {
  const s = new Simulation(10);
  s.schedule(2, () => {
    expect(() => s.reset()).toThrow();
    expect(() => s.run()).toThrow();
    s.pause();
  });
  s.schedule(4, noop);
  s.run();
  expect(s.now).toBe(2);
  expect(s.step()).toBe(true);
  expect(s.now).toBe(4);
  s.run();
  expect(s.now).toBe(10);
});
test("reject invalid times and priorities", () => {
  const s = new Simulation(10);
  s.schedule(4, noop);
  s.step();
  for (const x of [-1, NaN, Infinity, -Infinity]) {
    expect(() => new Simulation(x)).toThrow();
    expect(() => s.schedule(x, noop)).toThrow();
  }
  expect(() => s.schedule(3, noop)).toThrow();
  expect(() => s.schedule(4, noop, NaN)).toThrow();
  expect(s.now).toBe(4);
});
test("zero delay guard spans steps", () => {
  const s = new Simulation(0, 42, 2);
  const again = () => s.schedule(0, again);
  again();
  s.step();
  s.step();
  expect(() => s.run()).toThrow(/limit/);
});
test("typed entities and random sequences are local and replay on reset", () => {
  const a = new Simulation(5, 9),
    b = new Simulation(5, 9);
  function trace(s) {
    const out = [];
    s.schedule(3, () =>
      out.push(
        s.entity({ weight: s.random.uniform(1, 10) }),
        s.entity({ weight: s.random.exponential(2) }),
      ),
    );
    s.run();
    return out;
  }
  const first = trace(a);
  expect(first[0].createdAt).toBe(3);
  expect(first[0].id).not.toBe(first[1].id);
  expect(trace(b)).toEqual(first);
  a.reset();
  expect(trace(a)).toEqual(first);
  expect(trace(new Simulation(5, 10))).not.toEqual(first);
});
test("distribution bounds and validation", () => {
  const r = new Random(0);
  expect(r.constant(5)).toBe(5);
  expect(r.uniform(2, 2)).toBe(2);
  expect(() => r.uniform(2, 1)).toThrow();
  expect(() => r.constant(Infinity)).toThrow();
  expect(() => r.exponential(0)).toThrow();
  expect(() => new Random(-1)).toThrow();
  for (let i = 0; i < 100; i++) {
    expect(r.exponential(2)).toBeGreaterThan(0);
    const x = r.uniform(-3, 4);
    expect(x >= -3 && x < 4).toBe(true);
  }
});
