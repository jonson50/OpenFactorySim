# Headless architecture

```mermaid
flowchart LR
  Example[Headless example] --> API[Simulation]
  API --> Calendar[Heap of ordering keys and map of pending actions]
  API --> Random[Per-run random stream]
  API --> Entities[Typed entity records]
  Fixture[Model fixture] --> Validator[Development schema test]
```

The example imports the compiled ESM entry point. The simulation owns time and event execution. Callers own their input data and result collection. No wall time or shared service participates. The schema test runs independently of the runtime.

Nx project simulation-core has scope:simulation and layer:core. ESLint restricts core dependencies to core projects and relative imports. The compiler supplies ES2022 types only. Future component libraries will depend on the kernel. A worker will own execution, with serializable commands and snapshots between the worker and UI.

See [workspace](../adr/001-workspace.md), [execution](../adr/002-execution.md), [models](../adr/003-model.md) and [kernel review and cancellation](../adr/004-kernel-review.md).
