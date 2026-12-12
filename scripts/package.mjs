import { copyFileSync } from "node:fs";
for (const [file, target] of [
  ["libs/simulation/core/package.json", "package.json"],
  ["LICENSE", "LICENSE"],
  ["docs/simulation/api.md", "README.md"],
])
  copyFileSync(file, "dist/core/" + target);
