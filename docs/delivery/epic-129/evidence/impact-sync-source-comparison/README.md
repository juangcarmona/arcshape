# Impact query source comparison

The same public source CLI command ran against the same unchanged S fixture,
first with `b36932d48bfe14b97cdc618deabf6beeecb4e6fb`, then with
`06e21d07755087a0d8a67698e7db6f5dc439e606`. After one warmup each, three paired
fresh-process samples gave medians of 5.43 and 3.39 seconds. Every response was
byte-identical. Source inventories and index bytes, size and modification time
were unchanged.

The candidate extends the CLI's checked synchronous reader to the extra citation
reads made by impact analysis. The library remains asynchronous by default.
Sol accepted the source and its file-identity test correction at
`98e6e436c8b6bae7069d47d5a3c170c76c307eae`.

[evidence.json](evidence.json) records commands, source revisions, order, timings
and output digests. The neighboring files retain raw responses and before/after
inventories. These are three local diagnostic samples, measured in seconds;
they establish neither p95 nor the required installed-package S/L protocol.
The candidate remains above the accepted latency target.
