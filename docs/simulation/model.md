# Model v1

The normative shape is [JSON Schema draft 7](model.schema.json). A document describes logic only. Keep scene data in a separate document keyed by component ID. Never embed callbacks. Configuration uses seconds, an inclusive nonnegative duration and a uint32 seed. Positive intervals use constant value, uniform min and max, or exponential mean.

Each connection binds the single output of a source, queue or processor to the single input of a queue, processor or sink. Every port must be connected exactly once. Components must form one or more independent source-to-sink paths. Cycles, branches and merges are invalid.

The runtime checks the closed v1 shape, unique IDs, references, port direction, finite times, ordered uniform bounds and positive safe integer capacities. Queue capacity counts waiting items. Processor capacity counts parallel slots including blocked items. See [flow semantics](api.md#production-lines) and the [production line](../../examples/line.json).
