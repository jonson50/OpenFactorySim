import { runProductionLine } from "../dist/core/index.js";
import line from "./line.json" with { type: "json" };

const { duration, created, completed, wip, components } =
  runProductionLine(line);
if (created !== completed.length + wip.length)
  throw new Error("Material imbalance");
const totalCycle = completed.reduce((sum, item) => sum + item.cycleTime, 0);
console.log(line.name, {
  seconds: duration,
  created,
  completed: completed.length,
  unfinished: wip.length,
  meanCompletedCycleSeconds: completed.length
    ? totalCycle / completed.length
    : null,
});
console.log(components);
