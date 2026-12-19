# Usability review with a realistic architecture

The owner requested three small adversarial reviews after finding large controls,
wasted tool space, an ambiguous grey diagram area and an unrepresentative CLI
example. This is a review of the existing first Component vertical, not approval
of another notation family or a release.

## Independent review inputs

- Luna reviewed controls and desktop composition using the actual reader DOM and
  1440×900 captures: inspector width, stacked tool strips, scattered actions and
  duplicated context.
- Sol reviewed canvas boundaries and live interaction using screenshots, computed
  styles, actual drag/scroll behavior and SVG routes.
- A separate reviewer audited a fictional shop against the canonical registry,
  relation semantics, palette and admitted Component projection.

[Taste Skill](https://github.com/Leonxlnx/taste-skill), installed at revision
`bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`, supplied workspace critique guidance:
keep evidence and tools near the selection, use a short inspector, and preserve
native scroll, keyboard behavior and focus return. It does not replace the
owner's semantic palette, architecture contracts or installed repository workflow.

## Findings and disposition

| Finding | Evidence or consequence | Disposition |
| --- | --- | --- |
| Inspector expands unnecessarily | Original 1440px probe: 521px inspector and 496px selector beside a 597px viewport | Bound the formal workspace to natural drawing plus inspector; keep its minimum width before shrinking the drawing. |
| Separate full-width tool strips | Original Explorer probe: 67px options strip plus 47px camera strip | Group frequent controls, bound camera intrinsic width and disclose secondary display settings. |
| Reset and camera actions are scattered | Reset was separated from the controls it resets | Move reset beside view controls; group formal Focus, zoom, Fit and readout at the drawing. |
| Global header has unused horizontal space | Header itself measured 49px high | Keep its quiet navigation; do not fill space with invented controls. Tool-strip height was the actionable issue. |
| A tabular catalog could improve comparison | Alternative preference, not a measured failure | Defer; retain the compact catalog and existing navigation semantics. |
| SVG and inspector look like one grey camera | SVG transparent inside the grey workspace | Give the exact SVG its own surface and border; retain grey knowledge panel. |
| Pan and scroll affordances are unclear | Dragging SVG changes viewBox; scrolling reads the document | Show grab/grabbing only on the initialized canvas and a short interaction hint. Do not pan the inspector or intercept the wheel. |
| Camera state is implicit | Controls had no percentage | Display camera percentage; preserve Fit, deliberate zoom and source return. |
| Inspector chooser resembles a static title | Transparent unlabelled select | Add visible label and normal control border without duplicating canonical headings. |
| Hover, focus and selection are too similar | Same outline thickness/state | Distinguish their interaction outlines while preserving semantic colour and neutral formal connectors. |
| CLI example exercises little semantic variety | Six structural components plus one interface | Add a fictional shop with services, broker, persistence, actors, contracts, runtime, proposal, quality and risk. |
| Colour cannot substitute for architectural meaning | Building blocks share a semantic family | Preserve structural colour; use other canonical families where their meanings apply. |
| A usage arrow is not event delivery | Consumer depends on broker; event travels in reverse | State dependency meaning in the view and chronological delivery in the runtime record. |
| Existing Component subset excludes actors/physical nodes | Projection admits component/interface roles only | Keep actors in context/map; draw software stores as logical components; do not introduce new glyph families. |
| Fictional guarantees could be mistaken for observed behavior | Outbox, retries and quality need qualification | Explicitly label the example and exclusions; ADR remains proposed and quality remains an unmeasured target. |

## Findings discovered by the example

The shop exposed collinear usages and shared arrowheads that the single-interface
CLI example did not reveal. Per-connector geometric attachments now separate
fan-in/fan-out routes. These anchors are layout inputs, not new UML port entities.
Independent final SVG inspection found zero shared segments and zero diagonal
segments in the two shop views and the ArcShape view. Interface endpoints remain
on their circles. This qualifies those examples, not arbitrary future fan-in.

The follow-up review also caught a grab cursor on static fallback and a font-size
regression near the two-column breakpoint. Static drawings remain passive;
780/810/860px checks preserve an unobscured inspector and readable labels.

## Remaining refinement under #140

The full 30-member shop overview fits all members but reduces metadata to about
10px at 1600×1000. Existing Reset camera restores a readable scale (measured above
12px) and pan/zoom remain available. This is not a claim that the initial dense
overview is optimally readable. A bounded follow-up should make overview versus
reading scale explicit, preserve membership and source identities, and verify
initial reading/discovery with the owner before changing default framing.

Actual checks, source-bound screenshots and remaining acceptance boundaries are
recorded in [the evidence](evidence/usability-store/README.md). The owner review
before another family remains open. No version, tag or release is authorized.
