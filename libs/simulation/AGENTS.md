# Simulation

Read docs/simulation/api.md and ADR 002. Keep the kernel free of platform, rendering, application and network dependencies. Only use virtual time and per-run random streams. For calendar changes compare against a sorted reference and test ties, cancellation, limits and reset. Keep callbacks out of model files.
