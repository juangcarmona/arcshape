# Citation parser source comparison

The same public source CLI impact command ran against the same unchanged S
fixture at baseline `85d4d68db0954a3b3fdc436a54cd5d714528c127` and reviewed
candidate `1e064bed3e12358669992f7e075be6963f907180`. After one warmup each,
three paired fresh-process samples gave medians of 3.18 and 2.46 seconds.
All eight responses were byte-identical; source and index hashes, index size
and modification time were unchanged.

The parser now avoids rendering when its existing syntax-aware lexer discovers
no native citation candidates. Candidate-bearing processing remains unchanged;
async rendering still produces the existing error. Candidate-free custom global
rendering hooks no longer execute. No repository consumer depends on those side
effects; Sol accepted this scope and independently passed the two new regressions.
The author passed 59 parser/verifier tests.

[evidence.json](evidence.json), raw outputs and inventories retain the exact
observations. The installed L diagnostic finished before this comparison began.
These are local diagnostic samples, not p95, installed S/L qualification or an
additive improvement claim. The latency target remains unmet by this evidence.
