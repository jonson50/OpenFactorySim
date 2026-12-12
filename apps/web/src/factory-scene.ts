import "@babylonjs/core/Rendering/outlineRenderer";
import "@babylonjs/core/Culling/ray";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3, Matrix, Quaternion } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { GizmoManager } from "@babylonjs/core/Gizmos/gizmoManager";
import { PointerEventTypes } from "@babylonjs/core/Events/pointerEvents";
import { equipment } from "./equipment";
import { poseAt, type Pose, type Tool, type Placement } from "./floor";

type Station = { id: string; type: Placement["type"] };
export function createScene(
  canvas: HTMLCanvasElement,
  pick: (index: number) => void,
  place: (pose: Pose) => void,
  commit: (pose: Pose) => void,
) {
  const engine = new Engine(canvas, true);
  const scene = new Scene(engine);
  scene.clearColor = Color4.FromHexString("#eaf1f5ff");
  const camera = new ArcRotateCamera("orbit", 0, 1, 18, Vector3.Zero(), scene);
  camera.lowerRadiusLimit = 3;
  camera.upperBetaLimit = 1.52;
  camera.lowerBetaLimit = 0.03;
  camera.minZ = 0.05;
  camera.wheelDeltaPercentage = 0.01;
  camera.panningSensibility = 85;
  camera.attachControl(canvas, false);
  new HemisphericLight("fill", Vector3.Up(), scene).intensity = 0.85;
  new DirectionalLight("sun", new Vector3(-0.5, -1, 0.6), scene).intensity =
    0.65;
  const ground = CreateGround("floor", { width: 200, height: 200 }, scene);
  ground.isVisible = false;
  const lines: Vector3[][] = [];
  for (let i = -100; i <= 100; i++) {
    lines.push(
      [new Vector3(i, 0, -100), new Vector3(i, 0, 100)],
      [new Vector3(-100, 0, i), new Vector3(100, 0, i)],
    );
  }
  const grid = CreateLineSystem("grid", { lines }, scene);
  grid.color = Color3.FromHexString("#d5e0e8");
  grid.isPickable = false;
  let machines: ReturnType<typeof equipment>[] = [];
  let links: ReturnType<typeof CreateLineSystem>[] = [];
  let labels: HTMLElement[] = [];
  let placing = false;
  let selected = -1;
  const manager = new GizmoManager(scene);
  manager.usePointerToAttachGizmos = false;
  manager.positionGizmoEnabled = true;
  manager.rotationGizmoEnabled = true;
  manager.scaleGizmoEnabled = true;
  const { positionGizmo, rotationGizmo, scaleGizmo } = manager.gizmos;
  rotationGizmo!.xGizmo.isEnabled = false;
  rotationGizmo!.zGizmo.isEnabled = false;
  for (const axis of [
    scaleGizmo!.xGizmo,
    scaleGizmo!.yGizmo,
    scaleGizmo!.zGizmo,
  ])
    axis.uniformScaling = true;
  function save() {
    const root = machines[selected]?.root;
    if (!root) return;
    const scale = Math.min(5, Math.max(0.25, root.scaling.x));
    root.scaling.setAll(scale);
    const { x, y, z } = root.position;
    commit({
      x,
      y: Math.max(0, y - scale),
      z,
      yaw: (root.rotationQuaternion!.toEulerAngles().y * 180) / Math.PI,
      scale,
    });
  }
  positionGizmo!.onDragEndObservable.add(save);
  rotationGizmo!.onDragEndObservable.add(save);
  scaleGizmo!.onDragEndObservable.add(save);
  scene.onPointerObservable.add(({ pickInfo, event }) => {
    if (event.button !== 0) return;
    if (placing) {
      const hit = scene.pick(
        scene.pointerX,
        scene.pointerY,
        (m) => m === ground,
      );
      if (hit.pickedPoint) place(poseAt(hit.pickedPoint.x, hit.pickedPoint.z));
    } else {
      pick(machines.findIndex((m) => m.root === pickInfo?.pickedMesh?.parent));
    }
  }, PointerEventTypes.POINTERTAP);

  function fit() {
    const center = Vector3.Zero();
    for (const { root } of machines) center.addInPlace(root.position);
    center.scaleInPlace(1 / (machines.length || 1));
    let extent = 2;
    for (const { root } of machines)
      extent = Math.max(
        extent,
        Vector3.Distance(center, root.position) + 2 * root.scaling.x,
      );
    camera.setTarget(center);
    camera.alpha = -1.24;
    camera.beta = 0.98;
    const aspect = engine.getAspectRatio(camera);
    camera.radius = Math.max(9, extent * (0.65 + 2.65 / aspect));
  }
  const observer = new ResizeObserver(() => engine.resize());
  observer.observe(canvas);
  engine.runRenderLoop(() => {
    const blend = 1 - Math.exp(-engine.getDeltaTime() / 120);
    for (const machine of machines) machine.animate(blend);
    scene.render();
    const viewport = camera.viewport.toGlobal(
      canvas.clientWidth,
      canvas.clientHeight,
    );
    labels.forEach((label, i) => {
      const root = machines[i]?.root;
      if (!root) return;
      const point = Vector3.Project(
        root.position,
        Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),
        viewport,
      );
      label.hidden = point.z < 0 || point.z > 1;
      label.style.transform = `translate(${point.x}px,${point.y}px) translateX(-50%) translateY(${(2.1 * root.scaling.x * canvas.clientHeight) / Vector3.Distance(camera.position, root.position)}px)`;
    });
  });
  return {
    fit,
    populate(
      stations: Station[],
      connections: { source: string; target: string }[],
    ) {
      manager.attachToMesh(null);
      machines.forEach((m) => m.root.dispose());
      links.forEach((l) => l.dispose());
      machines = stations.map((s) => equipment(scene, s.type, s.id));
      const roots = new Map(machines.map((m) => [m.root.name, m.root]));
      links = connections.map(({ source, target }) => {
        const a = roots.get(source)!,
          b = roots.get(target)!;
        const link = CreateLineSystem(
          "flow",
          {
            lines: [
              [Vector3.Zero(), Vector3.Right()],
              [
                new Vector3(0.46, 0, 0.14),
                new Vector3(0.55, 0, 0),
                new Vector3(0.46, 0, -0.14),
              ],
            ],
          },
          scene,
        );
        link.color = Color3.FromHexString("#007d71");
        link.isPickable = false;
        link.onBeforeRenderObservable.add(() => {
          const delta = b.position.subtract(a.position);
          link.position.copyFrom(a.position);
          link.scaling.x = delta.length();
          link.rotation.z = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
          link.rotation.y = -Math.atan2(delta.z, delta.x);
        });
        link.alwaysSelectAsActiveMesh = true;
        return link;
      });
    },
    layout(poses: Pose[]) {
      poses.forEach(({ x, y, z, yaw, scale }, i) => {
        const root = machines[i].root;
        root.position.set(x, y + scale, z);
        root.rotationQuaternion = Quaternion.RotationYawPitchRoll(
          (yaw * Math.PI) / 180,
          0,
          0,
        );
        root.scaling.setAll(scale);
      });
    },
    select(index: number, tool: Tool, placement: boolean) {
      selected = index;
      placing = placement;
      machines.forEach(({ pad }, i) => {
        pad.renderOverlay = i === index;
        pad.overlayColor = Color3.Teal();
        pad.overlayAlpha = 0.9;
      });
      manager.positionGizmoEnabled = !placing && tool === "Move";
      manager.rotationGizmoEnabled = !placing && tool === "Rotate";
      manager.scaleGizmoEnabled = !placing && tool === "Scale";
      manager.attachToMesh(machines[index]?.root ?? null);
    },
    display(elements: HTMLElement[], values: number[]) {
      labels = elements;
      machines.forEach((m, i) => m.update(values[i]));
    },
    dispose() {
      observer.disconnect();
      engine.stopRenderLoop();
      manager.dispose();
      scene.dispose();
      engine.dispose();
    },
  };
}
