---
title: Public ProductShape marker observation boundary
status: analysis-only
issues: [135, 136]
provider: '@prodshape/cli@0.26.0'
---

# Public ProductShape marker observation boundary

Root exercised only the public `prodshape citations verify <target> --root <fixture> --format json` operation at the qualified installed0.26.0 version. The owned temporary fixture copied the current product baseline and configuration, then wrote14 separately named consumer examples. No private ProductShape parser or schema source was imported. Raw observations are in /tmp/root-136-pdac-namespace-results.json; the fixture path is recorded there.

## Observed behavior

The public report returned12 citations:11 current and one unresolved invalid digest (PRODUCT042). A canonical citation, a marker preceded by prose in a comment, multiline/tabbed comment, blockquote, HTML div, HTML script text, fenced code, inline code and escaped comment text were all recognized. The scope declaration and pdac:citeBAD prefix were not citations. Thus this public provider does not apply the native ArcShape live-HTML-comment selection rule. Its public records include source, line, ID, digest, form and state, but no character column; same-line filtering cannot safely be inferred from those fields alone.

## Consumer implications requiring explicit qualification

#135 preserves the public report and vocabulary exactly. It must not silently introduce a private replacement grammar or discard provider observations. #136's separate live-comment namespace presence check decides whether unrequested product verification is required; that detector must use the shared Markdown→HTML comment boundary, not grep examples. An explicit provider check still has the public provider's actual raw-target semantics and must not be described as if it used native-comment-only parsing.

Do not silently rewrite provider state or claim examples were ignored by an operation that reported them. If a future feature needs exact per-live-marker verification and the public operation cannot express it, specify and qualify a supported public seam before implementing it. Do not write temporary consumer projections during read-only validation, filter by ambiguous source/line alone, inspect private parser internals or copy the PDaC grammar into ArcShape. Keep raw report and actual selected-check coverage visible. This note records an integration boundary, not a change to native citation grammar, current product authority or accepted validation exit policy.
