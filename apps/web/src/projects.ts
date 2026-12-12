import type { ProductionModel } from "@openfactorysim/core";
import type { Pose } from "./floor";
export interface Project {
  id: string;
  model: ProductionModel;
  positions: { x: number; y: number }[];
  poses?: Pose[];
}
export function layout(model: ProductionModel) {
  return model.components.map((_, i) => ({
    x: 52 + (i % 4) * 206,
    y: 94 + Math.floor(i / 4) * 176,
  }));
}
export function projects(change?: Project | string): Promise<Project[]> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("openfactorysim", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("projects", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("projects", change ? "readwrite" : "readonly");
      const store = tx.objectStore("projects");
      if (typeof change === "string") store.delete(change);
      else if (change) store.put(change);
      const list = store.getAll();
      tx.oncomplete = () => resolve(list.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}
