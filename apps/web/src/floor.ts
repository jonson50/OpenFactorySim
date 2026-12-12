import type { ProductionModel, Component } from "@openfactorysim/core";
import type { Snapshot } from "./protocol";

export type Pose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};
export type Placement = { type: Component["type"]; pose: Pose };
export type Tool = "Select" | "Move" | "Rotate" | "Scale";
export function poseAt(x: number, z: number): Pose {
  return { x, y: 0, z, yaw: 0, scale: 1 };
}
export function floorLayout(model: ProductionModel) {
  return model.components.map((_, i) =>
    poseAt((i % 4) * 4, -Math.floor(i / 4) * 4),
  );
}
export function indicators(model: ProductionModel, snapshot: Snapshot | null) {
  return model.components.map(({ id }) => {
    const stats = snapshot?.components[id];
    if (!stats) return { label: id, value: 0 };
    switch (stats.type) {
      case "processor":
        return {
          label: `${id} · ${Math.round(stats.utilization * 100)}% busy`,
          value: stats.busyTime,
        };
      case "queue":
        return {
          label: `${id} · ${stats.length} waiting`,
          value: stats.length,
        };
      case "source":
        return { label: `${id} · ${stats.created} in`, value: stats.created };
      case "sink":
        return {
          label: `${id} · ${stats.completed} out`,
          value: stats.completed,
        };
    }
  });
}
