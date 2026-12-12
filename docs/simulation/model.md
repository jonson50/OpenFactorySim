# Model v1

The normative shape is [JSON Schema draft 7](model.schema.json). A document describes logic only. Keep scene data in a separate document keyed by component ID. Never embed callbacks. Configuration uses seconds, an inclusive nonnegative duration and a uint32 seed. Positive intervals use constant value, uniform min and max, or exponential mean.

Each edge runs from the implicit single output of source, queue or processor to the implicit single input of queue, processor or sink. Capacity counts slots. A future loader must also check unique IDs, references, port direction, safe numeric ranges and min <= max before constructing a network. Schema validation alone does not establish those invariants. The kernel does not load networks in milestone 1.
