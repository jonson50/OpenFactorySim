import { bootstrapApplication } from "@angular/platform-browser";
import { Component, computed, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DecimalPipe } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatMenuModule } from "@angular/material/menu";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { CdkDrag } from "@angular/cdk/drag-drop";
import {
  validateProductionModel,
  type Component as Station,
  type ProductionModel,
  type Distribution,
} from "@openfactorysim/core";
import fixture from "../../../examples/line.json";
import { Symbols } from "./symbols";
import { Player } from "./player";
import { Dashboard } from "./dashboard";
import { FloorEditor } from "./floor-editor";
import { floorLayout, type Pose } from "./floor";
import { projects, layout, type Project } from "./projects";

validateProductionModel(fixture);
const sample: ProductionModel = fixture;
@Component({
  selector: "ofs-app",
  imports: [
    Symbols,
    FormsModule,
    DecimalPipe,
    MatButtonModule,
    MatMenuModule,
    MatProgressBarModule,
    CdkDrag,
    Dashboard,
    FloorEditor,
  ],
  templateUrl: "./app.component.html",
})
class App {
  player = new Player();
  defaultLayout = layout;
  height = computed(() =>
    this.positions().reduce((height, p) => Math.max(height, p.y + 180), 310),
  );
  model = signal(structuredClone(sample));
  positions = signal(layout(sample));
  spatial = signal(false);
  poses = signal(floorLayout(sample));
  selected = signal(2);
  station = computed(() => this.model().components[this.selected()]);
  interval = computed(() => {
    const c = this.station();
    return c?.type === "processor"
      ? c.properties.processingTime
      : c?.type === "source"
        ? c.properties.arrivalInterval
        : null;
  });
  edges = computed(() => {
    const { components, connections } = this.model();
    const positions = this.positions();
    const points = new Map(components.map((c, i) => [c.id, positions[i]]));
    return connections.map(({ source, target }) => {
      const a = points.get(source)!;
      const b = points.get(target)!;
      return (
        "M" +
        (a.x + 120) +
        " " +
        (a.y + 52) +
        " C" +
        (a.x + 172) +
        " " +
        (a.y + 52) +
        " " +
        (b.x - 52) +
        " " +
        (b.y + 52) +
        " " +
        (b.x - 5) +
        " " +
        (b.y + 52)
      );
    });
  });
  output = computed(
    () =>
      this.model().connections.find((e) => e.source === this.station()?.id)
        ?.target ?? "",
  );
  library = signal<Project[]>([]);
  dirty = signal(false);
  notice = signal("");
  id = crypto.randomUUID() as string;
  types = ["source", "queue", "processor", "sink"] as const;
  constructor() {
    void this.sync();
  }
  async sync(change?: Project | string) {
    try {
      this.library.set(await projects(change));
      return true;
    } catch {
      this.notice.set("Local storage unavailable. Export your model as JSON.");
      return false;
    }
  }
  async save() {
    if (!this.model().name.trim()) {
      this.notice.set("Enter a project name");
      return;
    }
    const project = {
      id: this.id,
      model: this.model(),
      positions: this.positions(),
      poses: this.poses(),
    };
    if (
      (await this.sync(project)) &&
      project.model === this.model() &&
      project.positions === this.positions() &&
      project.poses === this.poses()
    ) {
      this.dirty.set(false);
      this.notice.set("Saved locally");
    }
  }
  async remove(p: Project) {
    if (
      confirm("Delete " + p.model.name + " from this browser?") &&
      (await this.sync(p.id)) &&
      this.id === p.id
    ) {
      this.id = crypto.randomUUID();
      this.dirty.set(true);
      this.notice.set("Local copy deleted");
    }
  }
  load(model: ProductionModel, p?: Project) {
    if (this.dirty() && !confirm("Discard unsaved changes?")) return;
    this.player.reset();
    this.id = p?.id ?? crypto.randomUUID();
    this.model.set(structuredClone(model));
    this.positions.set(p?.positions ?? layout(model));
    this.poses.set(p?.poses ?? floorLayout(model));
    this.selected.set(0);
    this.notice.set("");
    this.dirty.set(false);
  }
  blank() {
    this.load({
      ...sample,
      name: "Untitled line",
      components: [],
      connections: [],
    });
  }
  async importFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const model: unknown = JSON.parse(await file.text());
      validateProductionModel(model);
      this.load(model);
    } catch (e) {
      this.notice.set(String(e));
    }
  }
  download() {
    try {
      validateProductionModel(this.model());
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(this.model(), null, 2)], {
          type: "application/json",
        }),
      );
      a.download = this.model().name + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      this.notice.set(String(e));
    }
  }
  edit(change: (m: ProductionModel) => void) {
    const model = structuredClone(this.model());
    change(model);
    this.model.set(model);
    this.player.reset();
    this.changed();
  }
  changed() {
    this.dirty.set(true);
    this.notice.set("");
  }
  rename(name: string) {
    this.edit((m) => (m.name = name));
  }
  config(key: "duration" | "randomSeed", value: number) {
    this.edit((m) => (m.configuration[key] = value));
  }
  add(type: Station["type"], placement?: Pose) {
    const template = sample.components.find((c) => c.type === type)!;
    let id: string = type,
      i = 1;
    const ids = new Set(this.model().components.map((c) => c.id));
    while (ids.has(id)) id = type + "-" + ++i;
    this.edit((m) => m.components.push({ ...structuredClone(template), id }));
    const points = layout(this.model());
    const point = points.at(-1)!;
    while (
      this.positions().some(
        (p) => Math.abs(p.x - point.x) < 130 && Math.abs(p.y - point.y) < 150,
      )
    )
      point.y += 176;
    this.positions.update((ps) => [...ps, point]);
    const pose = placement ?? floorLayout(this.model()).at(-1)!;
    if (!placement) {
      while (
        this.poses().some(
          (p) => Math.abs(p.x - pose.x) < 3 && Math.abs(p.z - pose.z) < 3,
        )
      )
        pose.z -= 4;
    }
    this.poses.update((ps) => [...ps, pose]);
    this.selected.set(points.length - 1);
  }
  transform(pose: Pose) {
    this.poses.update((ps) =>
      ps.map((p, i) => (i === this.selected() ? pose : p)),
    );
    this.changed();
  }
  move(index: number, point: { x: number; y: number }) {
    this.positions.update((ps) => ps.map((p, i) => (index === i ? point : p)));
    this.changed();
  }
  deleteStation() {
    const i = this.selected();
    this.edit((m) => {
      const [c] = m.components.splice(i, 1);
      m.connections = m.connections.filter(
        (e) => e.source !== c.id && e.target !== c.id,
      );
    });
    this.positions.update((ps) => ps.filter((_, index) => index !== i));
    this.poses.update((ps) => ps.filter((_, index) => index !== i));
    this.selected.set(0);
  }
  connect(target: string) {
    const source = this.station().id;
    this.edit((m) => {
      m.connections = m.connections.filter((e) => e.source !== source);
      if (target) m.connections.push({ source, target });
    });
  }
  occupied = computed(() => {
    const source = this.station()?.id;
    return new Set(
      this.model()
        .connections.filter((e) => e.source !== source)
        .map((e) => e.target),
    );
  });
  capacity(value: number) {
    this.edit((m) => {
      const c = m.components[this.selected()];
      if (c.type === "processor" || c.type === "queue")
        c.properties.capacity = value;
    });
  }
  distribution(d: Distribution) {
    this.edit((m) => {
      const c = m.components[this.selected()];
      if (c.type === "processor") c.properties.processingTime = d;
      else if (c.type === "source") c.properties.arrivalInterval = d;
    });
  }
  kind(type: string) {
    this.distribution(
      type === "constant"
        ? { type, value: 20 }
        : type === "uniform"
          ? { type, min: 10, max: 30 }
          : { type: "exponential", mean: 20 },
    );
  }
  run(step = false) {
    this.notice.set("");
    this.player.play(this.model(), step);
  }
  ngOnDestroy() {
    this.player.reset();
  }
}
bootstrapApplication(App);
