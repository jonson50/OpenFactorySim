import type { ProductionModel, ProductionResult } from "@openfactorysim/core";
export type Command = { model?: ProductionModel; events: number };
export type Snapshot = {
  time: number;
  created: number;
  completed: number;
  wip: number;
  cycle: number;
  components: ProductionResult["components"];
  done: boolean;
};
export type Reply = Snapshot | { error: string };
