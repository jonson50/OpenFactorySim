import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import type { Placement } from "./floor";

export function equipment(scene: Scene, type: Placement["type"], id: string) {
  const root = new Mesh(id, scene);
  const steel = "#50697c",
    dark = "#223b50",
    white = "#e8f2f5",
    amber = "#ffad38",
    teal = "#18ad99";
  function paint(part: Mesh, color: string, x: number, y: number, z: number) {
    let material = scene.getMaterialByName(color);
    if (!material) {
      const finish = new StandardMaterial(color, scene);
      finish.diffuseColor = Color3.FromHexString(color);
      finish.specularColor = new Color3(0.12, 0.12, 0.12);
      material = finish;
    }
    part.material = material;
    part.parent = root;
    part.position.set(x, y - 1, z);
    return part;
  }
  function box(
    color: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) {
    return paint(
      CreateBox(id, { width: w, height: h, depth: d }, scene),
      color,
      x,
      y,
      z,
    );
  }
  const pad = box(dark, 2.95, 0.09, 2.3, 0, 0.045, 0);
  box(steel, 2.7, 0.28, 1.94, 0, 0.24, 0);
  const packages: Mesh[] = [];
  if (type === "processor") {
    box(white, 2.46, 1.84, 1.78, 0, 1.26, 0);
    box(teal, 2.52, 0.18, 1.84, 0, 2.2, 0);
    box(dark, 1.55, 1.26, 0.08, -0.28, 1.35, -0.91);
    box(steel, 1.37, 0.96, 0.1, -0.28, 1.35, -0.94);
    box(dark, 0.4, 0.7, 0.14, 0.83, 1.48, -0.96);
    box(teal, 0.28, 0.22, 0.15, 0.83, 1.61, -0.97);
    box(amber, 0.18, 0.1, 0.15, 0.83, 1.32, -0.97);
    for (let i = 0; i < 5; i++)
      box(steel, 0.04, 0.55, 0.09, 1.23, 1.57, i * 0.2 - 0.4);
    packages.push(box(amber, 1.1, 0.2, 0.16, -0.28, 1.62, -1));
  } else if (type === "queue") {
    for (const z of [-0.86, 0.86]) box(teal, 2.65, 0.32, 0.12, 0, 0.75, z);
    for (let i = 0; i < 11; i++) {
      const roller = CreateCylinder(
        id,
        { height: 1.6, diameter: 0.2, tessellation: 12 },
        scene,
      );
      paint(roller, white, (i - 5) * 0.24, 0.72, 0).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 6; i++)
      packages.push(
        box(
          amber,
          0.74,
          0.58,
          1.18,
          ((i % 3) - 1) * 0.84,
          1.12 + Math.floor(i / 3) * 0.61,
          0,
        ),
      );
  } else if (type === "source") {
    box(teal, 1.95, 0.86, 1.64, 0, 0.77, 0);
    paint(
      CreateCylinder(
        id,
        {
          height: 1.08,
          diameterTop: 2.16,
          diameterBottom: 0.95,
          tessellation: 8,
        },
        scene,
      ),
      white,
      0,
      1.71,
      0,
    );
    paint(
      CreateCylinder(
        id,
        { height: 0.12, diameter: 2.24, tessellation: 8 },
        scene,
      ),
      teal,
      0,
      2.27,
      0,
    );
    paint(
      CreateCylinder(
        id,
        { height: 0.13, diameter: 1.93, tessellation: 8 },
        scene,
      ),
      dark,
      0,
      2.28,
      0,
    );
    packages.push(box(amber, 0.64, 0.44, 0.64, 0, 2.36, 0));
  } else {
    for (const z of [-0.82, 0.82]) box(steel, 2.48, 1.04, 0.12, 0, 0.88, z);
    for (const x of [-1.18, 1.18]) box(steel, 0.12, 1, 1.62, x, 0.88, 0);
    for (const z of [-0.82, 0.82]) box(amber, 2.54, 0.12, 0.17, 0, 1.42, z);
    for (let i = 0; i < 3; i++)
      packages.push(box(white, 0.65, 0.82, 1.18, (i - 1) * 0.72, 1.33, 0));
  }
  let previous = 0;
  const rest = packages[0].position.y;
  return {
    root,
    pad,
    update(value: number) {
      packages.forEach((part, i) =>
        part.setEnabled(type === "processor" || value > i),
      );
      if (value !== previous)
        packages[0].position.y =
          rest + (value === 0 ? 0 : type === "processor" ? -0.58 : 0.34);
      previous = value;
    },
    animate(blend: number) {
      packages[0].position.y += (rest - packages[0].position.y) * blend;
    },
  };
}
