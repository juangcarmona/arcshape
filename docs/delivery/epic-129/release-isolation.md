# Epic #129 release isolation

Repository: `juangcarmona/arcshape` (ID `1421716074`). Decision recorded 2026-12-15 under the already accepted R3 release policy.

The current publisher runs from reviewed Version Packages commits on `main` or explicit protected recovery dispatch. `.changeset/pre.json` suppresses automatic stable publication; it does not create an operational prerelease publisher, and recovery dispatch explicitly selects stable mode. No new channel or approval bypass is introduced.

The baseline security repair in #145 is already merged. Product-definition PR #144 changes documentation and can merge after its required checks. Feature PRs #147, #148 and #149, and later epic implementations, remain on isolated feature/candidate branches while the complete candidate lacks qualification and stable-release eligibility. They must not be merged into the release line merely because an individual source slice passes review.

Named source/API admission permits dependent implementation and isolated candidate integration. It does not imply main-branch integration, publication or stable eligibility. Existing protected publication approvals remain in force.

The final candidate must retain exact source and packed-package provenance and satisfy #142's applicable automated qualification, with real human comprehension results recorded separately. Under accepted Q2, #143 cannot declare stable eligibility until the six-reader protocol passes or the owner explicitly accepts a product-policy revision. Pending or failed evidence remains visible; no automatic test substitutes for readers.

Complete implementations can be reviewed and combined on an isolated candidate branch while these gates remain pending. The final rollout work owns the canonical adopter guide, exact candidate replay, release notes and eligibility record. No version, publication, public deployment or real-adopter acceptance is claimed by this record.
