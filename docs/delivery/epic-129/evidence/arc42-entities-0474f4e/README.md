# First arc42 entity walkthrough

Runtime source: `0474f4e5de2c9f95ecdf1b10d7651c7cae844cde`. Issues #174/#175; integration #139/#140. This is the first native-node slice; broader profiles, Mermaid/groups/edges and C4 navigation remain open.

The original section05 container figure binds CLI to BLK-CLI and maintainer to STK-MAINTAINER through VIEW-CLI-CONTAINERS. All 60 original diagram assets retain their baseline bytes. Selecting a figure exposes canonical knowledge and an authored-view Explorer link; return restores diagram focus, selection and theme.

## Captures

![Existing arc42 diagram](chromium-1440-diagram.png)

![Canonical CLI knowledge](chromium-1440-cli-details.png)

![Same authored-view scope in Explorer](chromium-1440-explorer.png)

![Return to the original diagram](chromium-1440-returned.png)

## Verification

- Exact-source interactive build and four journeys passed: Chromium156.0.8078.4 / Firefox157.0, 1440x900 / 1920x1080. The assertions include actual native click/clear, returned SVG selection, history, dark return, file URLs, non-root static hosting and no page errors/external runtime requests.
- Both engines also passed the actual self-contained local-file snapshot with and without JavaScript (four smoke rows).
- Independent Sol review passed 21 targeted tests and visually inspected the journey. The broader development-tree regression run passed 77 tests in nine files.
- Schema generation, formatting, lint, typecheck, architecture validation, strict OpenSpec validation and all658 PDaC citations across70 documents passed. Canonical product text is unchanged.
- `npm run verify` was interrupted with exit143 before a full result. CI remains required before merge. Owner visual acceptance, remaining performance qualification, merge and release are separate pending states.

The receipt retains command/environment, exact source, browser versions, raw-log hashes and all36 screenshot hashes. Four representative captures are committed here; the full matrix remains in the original local evidence directory recorded by the receipt. The build inventory records all163 generated file hashes. Original paths in the receipt describe this run and can be replaced when reproducing it.
