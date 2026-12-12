import {
  Component,
  computed,
  effect,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from "@angular/core";
import type { ProductionModel } from "@openfactorysim/core";
import type { Snapshot } from "./protocol";
import { createScene } from "./factory-scene";
import {
  indicators,
  floorLayout,
  type Pose,
  type Placement,
  type Tool,
} from "./floor";

@Component({
  selector: "ofs-floor",
  template: `
    <div class="tools flex flex-wrap items-center gap-2" [hidden]="failed()">
      @for (tool of tools; track tool) {
        <button
          [attr.aria-pressed]="!placing() && mode() === tool"
          (click)="placing.set(null); mode.set(tool)"
        >
          {{ tool }}
        </button>
      }
      <select
        aria-label="Place on floor"
        [value]="placing() ?? ''"
        (change)="choose($event)"
      >
        <option value="">Place on floor…</option>
        @for (type of types; track type) {
          <option [value]="type">{{ type }}</option>
        }
      </select>
      <button class="ml-auto" (click)="scene()?.fit()">Fit view</button>
    </div>
    @if (failed()) {
      <p role="alert">3D unavailable. Enable WebGL or use Diagram.</p>
    }
    <div
      class="viewport"
      [hidden]="failed()"
      [class.placing]="placing()"
      (keydown.escape)="placing.set(null)"
    >
      <canvas #surface tabindex="0" aria-label="Factory floor"></canvas>
      @for (item of readings(); track $index) {
        <button
          #tag
          class="tag"
          [attr.aria-pressed]="selected() === $index"
          (click)="pick.emit($index)"
        >
          {{ item.label }}
        </button>
      }
    </div>
    <div class="tools flex flex-wrap items-center gap-3">
      @if (placing(); as type) {
        Click the floor to place a {{ type }}.
        <button (click)="placing.set(null)">Cancel</button>
      } @else if (poses()[selected()]; as p) {
        @for (key of axes; track key) {
          <label
            >{{ key }}
            <input
              type="number"
              step="0.1"
              [value]="+p[key].toFixed(3)"
              (change)="adjust(key, $event)"
          /></label>
        }
        <button (click)="resetPose()">Reset transform</button>
      } @else {
        Select equipment or place a station on the floor.
      }
    </div>
    <p class="hint">
      Drag to orbit · Right-drag to pan · Scroll to zoom · Rotation in degrees
    </p>
  `,
  styles: [
    `
      :host {
        display: block;
        background: #eaf1f5;
        margin-top: 12px;
      }
      .tools {
        padding: 12px 20px;
        font-size: 13px;
      }
      .tools button,
      .tag {
        background: white;
        border: 1px solid #c9d7e0;
        border-radius: 6px;
        padding: 7px 10px;
      }
      .tools button[aria-pressed="true"],
      .tag[aria-pressed="true"] {
        background: var(--accent);
        color: white;
      }
      .viewport {
        position: relative;
        overflow: hidden;
      }
      canvas {
        display: block;
        width: 100%;
        height: clamp(340px, 49vh, 660px);
        touch-action: none;
        cursor: grab;
      }
      .placing canvas {
        cursor: crosshair;
      }
      .placing .tag {
        pointer-events: none;
      }
      .tag {
        position: absolute;
        top: 0;
        left: 0;
        max-width: 180px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 2px 6px #19304418;
      }
      label {
        text-transform: capitalize;
      }
      input {
        width: 74px;
        padding: 5px;
      }
    `,
  ],
})
export class FloorEditor {
  model = input.required<ProductionModel>();
  poses = input.required<Pose[]>();
  selected = input.required<number>();
  snapshot = input.required<Snapshot | null>();
  pick = output<number>();
  place = output<Placement>();
  changePose = output<Pose>();
  surface = viewChild.required<ElementRef<HTMLCanvasElement>>("surface");
  tags = viewChildren<ElementRef<HTMLElement>>("tag");
  scene = signal<ReturnType<typeof createScene> | null>(null);
  failed = signal(false);
  tools: Tool[] = ["Select", "Move", "Rotate", "Scale"];
  types = ["source", "queue", "processor", "sink"] as const;
  axes = ["x", "y", "z", "yaw", "scale"] as const;
  mode = signal<Tool>("Select");
  placing = signal<Placement["type"] | null>(null);
  readings = computed(() => indicators(this.model(), this.snapshot()));
  topology = computed(
    () => ({
      stations: this.model().components.map(({ id, type }) => ({ id, type })),
      connections: this.model().connections,
    }),
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );
  constructor() {
    effect(() => {
      const scene = this.scene();
      if (!scene) return;
      const { stations, connections } = this.topology();
      scene.populate(stations, connections);
    });
    effect(() => {
      const scene = this.scene();
      if (!scene) return;
      this.topology();
      scene.layout(this.poses());
    });
    effect(() => {
      const scene = this.scene();
      if (!scene) return;
      this.topology();
      scene.select(this.selected(), this.mode(), !!this.placing());
    });
    effect(() =>
      this.scene()?.display(
        this.tags().map((t) => t.nativeElement),
        this.readings().map((r) => r.value),
      ),
    );
    effect(() => {
      const scene = this.scene();
      if (!scene) return;
      this.topology();
      scene.fit();
    });
  }
  ngAfterViewInit() {
    try {
      this.scene.set(
        createScene(
          this.surface().nativeElement,
          (i) => this.pick.emit(i),
          (pose) => {
            const type = this.placing();
            if (type) this.place.emit({ type, pose });
            this.placing.set(null);
          },
          (pose) => this.changePose.emit(pose),
        ),
      );
    } catch (error) {
      console.error(error);
      this.failed.set(true);
    }
  }
  choose(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.placing.set(this.types.find((t) => t === value) ?? null);
  }
  adjust(key: keyof Pose, event: Event) {
    const field = event.target as HTMLInputElement;
    const p = this.poses()[this.selected()];
    const value = field.valueAsNumber;
    if (
      !Number.isFinite(value) ||
      Math.abs(value) > 10000 ||
      (key === "scale" && (value < 0.25 || value > 5)) ||
      (key === "y" && value < 0)
    ) {
      field.value = String(p[key]);
      return;
    }
    this.changePose.emit({ ...p, [key]: value });
  }
  resetPose() {
    this.changePose.emit(floorLayout(this.model())[this.selected()]);
  }
  ngOnDestroy() {
    this.scene()?.dispose();
  }
}
