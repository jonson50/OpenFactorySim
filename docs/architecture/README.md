# Architecture

```mermaid
flowchart LR
  Web[Angular studio] <-->|Commands and snapshots| Worker[Web Worker]
  Web <-->|Drafts and layouts| Local[IndexedDB]
  Web -->|Layout and projected statistics| Scene[Babylon.js scene]
  Scene -->|Selection, placement and transforms| Web
  Worker --> Flow
  Example[Headless example] --> Flow[Validated production line]
  Flow --> Ports[Connected stations]
  Ports --> API[Simulation]
  API --> Calendar[Heap of ordering keys and map of pending actions]
  API --> Random[Per-run random stream]
  API --> Entities[Typed entity records]
  Fixture[Model fixture] --> Validator[Development schema test]
```

The example imports the compiled ESM entry point. The simulation owns time and event execution. Callers own their input data and result collection. No wall time or shared service participates. The schema test runs independently of the runtime.

Nx project simulation-core has scope:simulation and layer:core. ESLint restricts core dependencies to core projects and relative imports. The compiler supplies ES2022 types only. The flow module depends on the kernel and uses the model validator before wiring ports. A [worker](../adr/006-web.md) owns browser execution, with serializable commands and snapshots between the worker and UI.

See [workspace](../adr/001-workspace.md), [execution](../adr/002-execution.md), [models](../adr/003-model.md), [kernel review and cancellation](../adr/004-kernel-review.md), [industrial flow](../adr/005-industrial-flow.md) and [factory scene](../adr/007-scene.md).

The worker uses [aggregate production monitoring](../adr/008-production-monitor.md) to avoid retaining completed items.
