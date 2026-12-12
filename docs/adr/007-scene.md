# 007 · Snapshot-driven factory scene (accepted)

## Context

The studio needs an interactive floor layout. Model v1 has no spatial semantics. Worker batches can span many events.

## Decision

Load Babylon.js core 9.39.0 (Apache-2.0, no declared peers) only when the Angular studio opens the 3D scene. The scene owns meshes, camera, picking, gizmos and frame timing. Its inputs are station identities, connections, poses and display values. It emits selection, placement and pose edits. The studio routes logical edits through the same commands as the diagram.

Store optional poses in component order in IndexedDB alongside independent diagram positions. Coordinates use scene units with Y as elevation above the floor, yaw in degrees and uniform scale. Older projects and JSON imports start on a four-column grid. JSON and worker contracts stay unchanged.

Project aggregate worker statistics by station ID. Animate changes in observed counters and busy time, and display queue occupancy with up to six boxes. Worker snapshots remain authoritative. Frame time only smooths visual changes.

## Consequences

Placement and removal edit the model and reset execution. Moving, rotating and scaling have no effect on simulation time, capacity or routing. The scene does not model collisions, travel times or individual transfers between samples. A diagram remains available without WebGL. Each view opening creates a fresh camera and disposes rendering resources on exit.
