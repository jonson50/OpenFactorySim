import { validateProductionModel } from "../libs/simulation/core/src/index.ts";
import Ajv from "ajv";
import { test, expect } from "vitest";
import schema from "../docs/simulation/model.schema.json" with { type: "json" };
import line from "./line.json" with { type: "json" };
test("versioned logic-only model", () => {
  const valid = new Ajv().compile(schema);
  expect(valid(line)).toBe(true);
  validateProductionModel(line);
  for (const patch of [
    { schemaVersion: 2 },
    { scene: {} },
    { configuration: { ...line.configuration, duration: -1 } },
    { components: [{ id: "q", type: "queue", properties: { capacity: 0 } }] },
    { components: [{ ...line.components[0], callback: "run()" }] },
  ]) {
    expect(valid({ ...line, ...patch })).toBe(false);
    expect(() => validateProductionModel({ ...line, ...patch })).toThrow();
  }
});
