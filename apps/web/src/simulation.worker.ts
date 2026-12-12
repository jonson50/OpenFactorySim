import { createProductionLine } from "@openfactorysim/core";
import type { Command, Reply } from "./protocol";
let line: ReturnType<typeof createProductionLine> | undefined;
function advance({ model, events }: Command): Reply {
  try {
    if (model) line = createProductionLine(model);
    if (!line) throw new Error("Load a model first");
    const done = line.advance(events);
    const { duration, created, completed, wip, components } = line.snapshot();
    return {
      done,
      time: duration,
      created,
      completed: completed.length,
      wip: wip.length,
      components,
      cycle:
        completed.reduce((sum, c) => sum + c.cycleTime, 0) /
        (completed.length || 1),
    };
  } catch (e) {
    line = undefined;
    return { error: String(e) };
  }
}
self.onmessage = ({ data }: MessageEvent<Command>) =>
  self.postMessage(advance(data));
