# OpenFactorySim

OpenFactorySim is a discrete-event simulation kernel for industrial models. The first two milestones provide a portable TypeScript engine and development workspace. The web editor and industrial components are planned.

## Run locally

Use Node 24.16.0 and npm 12.0.2. With mise installed, run `mise install` in a trusted checkout and activate the tools in your shell. Alternatively install the pinned versions directly. No global Nx installation is required.

```sh
npm ci
npm run format:check
npm run lint
npm test
npm run build
npm run example
npm pack ./dist/core --dry-run
```

The [example](examples/headless.mjs) schedules an arrival at time zero. Each arrival samples a mass and schedules the next arrival. Seed 42 produces seven records through time 10. Change the seed or duration to explore other traces. The example command rebuilds before execution.

Run `npx nx build simulation-core` for the standalone package or `npx nx test simulation-core` for the kernel and schema tests. The checked-in .env shortens Nx socket paths for Windows. If necessary set NX_SOCKET_DIR to a short absolute private directory.

## Explore

- [API and replay semantics](docs/simulation/api.md) and [implementation](libs/simulation/core/src/index.ts)
- [Architecture and decisions](docs/architecture/README.md)
- [Model v1](docs/simulation/model.md) and [schema fixture](examples/line.json) for future production lines
- [Roadmap](docs/roadmap/README.md), [contributing](CONTRIBUTING.md) and [conduct](CODE_OF_CONDUCT.md)

Original code is licensed under [Apache-2.0](LICENSE).
