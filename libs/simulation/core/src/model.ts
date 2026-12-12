export type Distribution =
  | { type: "constant"; value: number }
  | { type: "uniform"; min: number; max: number }
  | { type: "exponential"; mean: number };

export type Component = { id: string } & (
  | { type: "source"; properties: { arrivalInterval: Distribution } }
  | { type: "queue"; properties: { capacity: number } }
  | {
      type: "processor";
      properties: { capacity: number; processingTime: Distribution };
    }
  | { type: "sink"; properties: Record<string, never> }
);

export interface ProductionModel {
  schemaVersion: 1;
  name: string;
  configuration: { duration: number; timeUnit: "seconds"; randomSeed: number };
  components: Component[];
  connections: { source: string; target: string }[];
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error("Invalid production model: " + message);
}

function fields<K extends string>(
  value: unknown,
  ...keys: K[]
): asserts value is Record<K, unknown> {
  check(
    typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((k) => Object.hasOwn(value, k)),
    "expected fields " + keys.join(", "),
  );
}

function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function distribution(d: unknown) {
  check(typeof d === "object" && d !== null && "type" in d, "distribution");
  switch (d.type) {
    case "constant":
      fields(d, "type", "value");
      check(positive(d.value), "constant interval");
      break;
    case "uniform":
      fields(d, "type", "min", "max");
      check(
        positive(d.min) && positive(d.max) && d.min <= d.max,
        "uniform bounds",
      );
      break;
    case "exponential":
      fields(d, "type", "mean");
      check(positive(d.mean), "exponential mean");
      break;
    default:
      throw new Error("Unknown distribution");
  }
}

export function validateProductionModel(
  model: unknown,
): asserts model is ProductionModel {
  fields(
    model,
    "schemaVersion",
    "name",
    "configuration",
    "components",
    "connections",
  );
  check(
    model.schemaVersion === 1 &&
      typeof model.name === "string" &&
      model.name.length,
    "version or name",
  );
  const config = model.configuration;
  fields(config, "duration", "timeUnit", "randomSeed");
  check(
    config.timeUnit === "seconds" &&
      (config.duration === 0 || positive(config.duration)) &&
      typeof config.randomSeed === "number" &&
      Number.isInteger(config.randomSeed) &&
      config.randomSeed >= 0 &&
      config.randomSeed <= 0xffffffff,
    "configuration",
  );
  check(
    Array.isArray(model.components) &&
      model.components.length &&
      Array.isArray(model.connections),
    "components and connections",
  );
  const types = new Map<string, string>();
  for (const c of model.components) {
    fields(c, "id", "type", "properties");
    check(
      typeof c.id === "string" &&
        /^[a-zA-Z0-9_-]+$/.test(c.id) &&
        !types.has(c.id),
      "component ID",
    );
    const p = c.properties;
    switch (c.type) {
      case "source":
        fields(p, "arrivalInterval");
        distribution(p.arrivalInterval);
        break;
      case "queue":
      case "processor":
        if (c.type === "processor") {
          fields(p, "capacity", "processingTime");
          distribution(p.processingTime);
        } else fields(p, "capacity");
        check(
          positive(p.capacity) && Number.isSafeInteger(p.capacity),
          "capacity",
        );
        break;
      case "sink":
        fields(p);
        break;
      default:
        throw new Error("Unknown component type");
    }
    types.set(c.id, c.type);
  }
  const next = new Map<string, string>();
  const inputs = new Set<string>();
  for (const edge of model.connections) {
    fields(edge, "source", "target");
    const { source, target } = edge;
    check(
      typeof source === "string" &&
        types.has(source) &&
        types.get(source) !== "sink" &&
        !next.has(source),
      "output port " + String(source),
    );
    check(
      typeof target === "string" &&
        types.has(target) &&
        types.get(target) !== "source" &&
        !inputs.has(target),
      "input port " + String(target),
    );
    next.set(source, target);
    inputs.add(target);
  }
  // With single-use ports a path from a source cannot enter a cycle.
  let visited = 0;
  for (const [id, type] of types) {
    if (type !== "source") continue;
    let current = id;
    while (types.get(current) !== "sink") {
      const target = next.get(current);
      check(target, "unconnected output " + current);
      current = target;
      visited++;
    }
    visited++;
  }
  check(visited === types.size, "cycle or disconnected component");
}
