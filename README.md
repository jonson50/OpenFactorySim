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

## Browser studio

Run `npm start` after installation and open [the studio](http://localhost:4200). The sample is ready to run. Pause stops after the current worker batch. Step executes a single event. Speed scales events per batch. Reset clears results. The dashboard shows cumulative output over simulated seconds, WIP and station statistics.

Choose **Projects → New project** for an empty canvas. Click a component to add it, drag stations to move them and select a station to configure its output. Connect each source to a sink, optionally through queues and processors. Editing the logic resets the run.

Use **Save project** to keep a draft and its layout in this browser. Reopen or delete saved projects in **Projects**. Export JSON saves a valid v1 model without positions. Import JSON opens an independent copy. Save changes before reloading the page.

Open **3D scene** in a WebGL browser. Drag to orbit, right-drag to pan and scroll to zoom. **Fit view** frames the line. Choose **Place on floor** and click the grid to add a station. Select equipment or its label to edit properties and connections. Choose **Move**, **Rotate** or **Scale** and drag the gizmo, or enter coordinates, yaw in degrees and uniform scale directly. Y measures elevation above the floor.

The diagram and scene share the same stations and keep independent layouts. Both layouts save locally. Transform edits preserve the run. Labels show worker statistics, and the equipment animates changes between snapshots. Queue racks show up to six boxes. Read the label for the exact count.

`npm run build` builds both projects. Serve `dist/web/browser` over HTTP on localhost or HTTPS. Run `npm run e2e` after building to exercise the production bundle in local Chrome. CI uses Playwright Chromium.

## Explore

- [API and replay semantics](docs/simulation/api.md) and [implementation](libs/simulation/core/src/index.ts)
- [Architecture and decisions](docs/architecture/README.md)
- [Model v1](docs/simulation/model.md) and [runnable fixture](examples/line.json)
- [Roadmap](docs/roadmap/README.md), [contributing](CONTRIBUTING.md) and [conduct](CODE_OF_CONDUCT.md)

Original code is licensed under [Apache-2.0](LICENSE).
