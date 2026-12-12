import { createProductionMonitor } from "@openfactorysim/core";
import type { Command, Reply } from "./protocol";
let line: ReturnType<typeof createProductionMonitor> | undefined;
function advance({ model, events }: Command): Reply {
  try {
    if (model) line = createProductionMonitor(model);
    if (!line) throw new Error("Load a model first");
    const done = line.advance(events);
    const { duration, meanCycleTime, ...stats } = line.snapshot();
    return { ...stats, done, time: duration, cycle: meanCycleTime };
  } catch (e) {
    line = undefined;
    return { error: String(e) };
  }
}
self.onmessage = ({ data }: MessageEvent<Command>) =>
  self.postMessage(advance(data));
