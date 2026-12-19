# Disposable layout comparison

These adapters are experiments, not production modules or an additional architecture model. The nine visible gallery variants use the same canonical shop projection as the initial source snapshot `0ddd0a60f9c059e6e9dab079f3083baf2f29c7bb`. The later enrichment changed explanations and inspector targets, not this glyph/connector fact set.

From the repository root, with the existing workspace dependencies installed:

```sh
node docs/delivery/epic-129/evidence/purpose-led-reading/layout-probe/reproduce.mjs
# Pass the actual private output directory printed by the probe:
python3 docs/delivery/epic-129/evidence/purpose-led-reading/layout-probe/verify.py /path/printed/by/probe
```

Label measurement needs the same working Chromium environment as the site's existing SVG build. On the recorded host that additionally used `GITHUB_ACTIONS=true` and `LD_LIBRARY_PATH=/home/juan/.cache/arcshape-browser-libs/extracted/usr/lib/x86_64-linux-gnu`. The script uses system `patch`, copies the existing ELK adapter into the output directory and links the existing workspace dependencies. It does not modify production sources or install a package.

The script produces 18 SVG/layout JSON pairs: three scopes × two directions × baseline/provider-partition/compound. The gallery exposes only compact RIGHT, baseline DOWN and provider-partition RIGHT for each scope. Component and connector choices open their canonical source documents in a sibling `/shop` preview; serve this `index.html` under `/experiments` beside the generated shop to exercise those links.

`measurements.json` and `verification.json` retain the original experiment. `reproduction-verification.json` records the successful repeat using final source `4c29cfc`, adding diagonal detection. Geometry checks report intersections and endpoint errors; they do not prove readability or UML completeness. Compound output has invalid endpoints/overlaps and is deliberately rejected. Baseline/provider-partition outputs pass the recorded geometric checks. Partitioning derives layout ranks from existing usage/provider ownership, not new authored grouping semantics.

The HTML is a captured comparison artifact. Adapters are kept as patch files so a later incompatible baseline fails explicitly. No candidate becomes the default through this evidence folder.

The 2026-12-19 integration fix allocates a private unique output directory and
creates SVG/JSON files exclusively. An optional argument is a directory prefix.
Use the printed path for verification. The recorded hashes describe the original
experiment; these patches still require their matching historical layout baseline.
