import { expect, test } from "vitest";
import { createProductionLine, runProductionLine } from "./src/index.ts";
import fixture from "../../../examples/line.json" with { type: "json" };

function line(duration = 7) {
  const model = globalThis.structuredClone(fixture);
  model.configuration.duration = duration;
  model.components[0].properties.arrivalInterval.value = 1;
  model.components[1].properties.capacity = 1;
  model.components[2].properties.processingTime.value = 3;
  return model;
}

test("FIFO backpressure conserves items and integrates the final interval", () => {
  const result = runProductionLine(line());
  expect(result.created).toBe(5);
  expect(result.completed.map((x) => [x.id, x.cycleTime])).toEqual([
    [1, 3],
    [2, 5],
  ]);
  expect(result.wip.map((x) => [x.id, x.componentId]).sort()).toEqual([
    [3, "processor"],
    [4, "queue"],
    [5, "source"],
  ]);
  expect(result.components.source.blockedTime).toBe(3);
  expect(result.components.queue.meanLength).toBeCloseTo(6 / 7);
  expect(result.components.processor.utilization).toBe(1);
});

test("finished work retains its slot until the next processor is available", () => {
  const model = line(6);
  model.components[1] = {
    type: "processor",
    id: "queue",
    properties: { capacity: 1, processingTime: { type: "constant", value: 1 } },
  };
  const result = runProductionLine(model);
  expect(result.components.queue).toMatchObject({
    busyTime: 3,
    blockedTime: 3,
    starvedTime: 0,
  });
  expect(result.components.processor.starvedTime).toBe(1);
  expect(result.completed.map((x) => x.cycleTime)).toEqual([4]);
  expect(result.created).toBe(result.completed.length + result.wip.length);
});

test("two slots integrate idle time and release before simultaneous arrivals", () => {
  const model = line(4);
  model.components[2].properties.capacity = 2;
  model.components[2].properties.processingTime.value = 2;
  const result = runProductionLine(model);
  expect(result.components.processor).toMatchObject({
    busyTime: 7,
    starvedTime: 1,
    utilization: 7 / 8,
  });
  expect(result.components.queue.meanLength).toBe(0);
  expect(result.completed.map((x) => x.id)).toEqual([1, 2, 3]);
});

test("zero horizon and seeded distribution replay", () => {
  const model = line(0);
  expect(runProductionLine(model)).toMatchObject({
    created: 1,
    completed: [],
    components: { processor: { utilization: 0 }, queue: { meanLength: 0 } },
  });
  model.configuration.duration = 100;
  model.components[0].properties.arrivalInterval = {
    type: "uniform",
    min: 1,
    max: 4,
  };
  model.components[2].properties.processingTime = {
    type: "exponential",
    mean: 2,
  };
  const result = runProductionLine(model);
  expect(runProductionLine(model)).toEqual(result);
  expect(result.created).toBe(result.completed.length + result.wip.length);
  model.configuration.randomSeed++;
  expect(runProductionLine(model)).not.toEqual(result);
});

test("rejects invalid networks and unsafe parameters before running", () => {
  for (const mutate of [
    (m) => (m.components[1].id = "source"),
    (m) => (m.connections[0].target = "missing"),
    (m) => (m.connections[0].target = "source"),
    (m) => m.connections.push({ source: "sink", target: "queue" }),
    (m) => m.connections.push({ source: "source", target: "sink" }),
    (m) => m.connections.pop(),
    (m) => {
      m.connections[0].target = "sink";
      m.connections[2].target = "queue";
    },
    (m) => (m.components[2].properties.capacity = 2 ** 53),
    (m) => (m.components[1].properties.capacity = 0),
    (m) => (m.components[0].properties.arrivalInterval.value = Infinity),
    (m) =>
      (m.components[2].properties.processingTime = {
        type: "uniform",
        min: 2,
        max: 1,
      }),
  ]) {
    const model = line();
    mutate(model);
    expect(() => runProductionLine(model)).toThrow();
  }
});

test("full shift fixture", () => {
  const result = runProductionLine(fixture);
  expect(result.completed).toHaveLength(960);
  expect(result.wip).toHaveLength(101);
  expect(result.created).toBe(1061);
});

test("idle tail contributes to starvation and unfinished work has no cycle time", () => {
  const model = line(9);
  model.components[0].properties.arrivalInterval.value = 10;
  const result = runProductionLine(model);
  expect(result.components.processor).toMatchObject({
    starvedTime: 6,
    busyTime: 3,
    utilization: 1 / 3,
  });
  expect(result.wip).toEqual([]);
  const blocked = runProductionLine(line(5));
  expect(blocked.components.source.blockedTime).toBe(2);
  expect(blocked.wip).toContainEqual({
    id: 4,
    createdAt: 4,
    componentId: "source",
  });
});

test("parallel independent lines use the declared ports regardless of edge order", () => {
  const model = line(5);
  model.components.push(
    { ...model.components[0], id: "second" },
    { ...model.components[3], id: "__proto__" },
  );
  model.connections.unshift({ source: "second", target: "__proto__" });
  const result = runProductionLine(model);
  expect(result.components.__proto__.completed).toBe(6);
  expect(result.components.sink.completed).toBe(1);
  expect(
    new Set([...result.completed, ...result.wip].map((item) => item.id)).size,
  ).toBe(result.created);
  model.connections.reverse();
  expect(runProductionLine(model)).toEqual(result);
});

test("interactive batches preserve snapshots and match headless replay", () => {
  const model = line(7.5);
  const session = createProductionLine(model);
  expect(session.advance(1)).toBe(false);
  const first = session.snapshot();
  expect(first).toMatchObject({ duration: 0, created: 1, completed: [] });
  while (!session.advance(3)) {
    const { created, completed, wip } = session.snapshot();
    expect(created).toBe(completed.length + wip.length);
  }
  expect(first.completed).toEqual([]);
  expect(session.snapshot()).toEqual(runProductionLine(model));
});
