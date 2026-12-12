# OpenFactorySim

OpenFactorySim is a discrete-event simulation kernel for industrial models. The portable TypeScript engine runs connected sources, queues, processors and sinks from a versioned JSON model.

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

The [example](examples/headless.mjs) runs an eight-hour shift with 20-second arrivals, 100 waiting places and one 30-second processor. The sink receives 960 items. Of 1,061 created, 100 remain queued and one is in service. The example command rebuilds before execution.

Run `npx nx build simulation-core` for the standalone package or `npx nx test simulation-core` for the kernel and schema tests. The checked-in .env shortens Nx socket paths for Windows. If necessary set NX_SOCKET_DIR to a short absolute private directory.

## Explore

- [API and replay semantics](docs/simulation/api.md) and [implementation](libs/simulation/core/src/index.ts)
- [Architecture and decisions](docs/architecture/README.md)
- [Model v1](docs/simulation/model.md) and [runnable fixture](examples/line.json)
- [Roadmap](docs/roadmap/README.md), [contributing](CONTRIBUTING.md) and [conduct](CODE_OF_CONDUCT.md)

Original code is licensed under [Apache-2.0](LICENSE).
