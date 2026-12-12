import nx from "@nx/eslint-plugin";
import ts from "typescript-eslint";
import js from "@eslint/js";
export default [
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ["apps/web/src/**/*.ts"],
    ignores: ["apps/web/src/simulation.worker.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@openfactorysim/core",
              allowImportNames: ["validateProductionModel"],
              allowTypeImports: true,
              message: "Run simulations in simulation.worker.ts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["libs/simulation/**/*.ts"],
    rules: {
      "@nx/enforce-module-boundaries": [
        "error",
        {
          enforceBuildableLibDependency: true,
          depConstraints: [
            {
              sourceTag: "layer:core",
              onlyDependOnLibsWithTags: ["layer:core"],
              bannedExternalImports: ["*"],
            },
          ],
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!\\.)",
              message: "Core accepts only relative imports.",
            },
          ],
        },
      ],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random" },
      ],
    },
    plugins: { "@nx": nx },
  },
];
