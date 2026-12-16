# Epic #129 release isolation

Repository: `juangcarmona/arcshape` (ID `1421716074`). Decision recorded 2026-12-15 under the already accepted R3 release policy.

The current publisher runs from reviewed Version Packages commits on `main` or explicit protected recovery dispatch. `.changeset/pre.json` suppresses automatic stable publication; it does not create an operational prerelease publisher, and recovery dispatch explicitly selects stable mode. No new channel or approval bypass is introduced.

The baseline security repair in #145 and accepted product-definition PR #144 are merged. Complete, independently reviewed components may merge to `main` after their required checks. Incomplete public surfaces remain isolated. The owner reaffirmed component delivery on 2026-12-16; the earlier blanket feature-merge restriction in this delivery note exceeded the epic and accepted product requirements and is superseded.

Named source/API admission permits dependent implementation and candidate integration. Main-branch integration additionally requires a complete component, independent review and required CI. Main integration does not establish publication or stable eligibility. Existing protected publication approvals remain in force; do not merge Version Packages or dispatch publication before stable qualification.

The final candidate must retain exact source and packed-package provenance and satisfy #142's applicable automated qualification, with real human comprehension results recorded separately. Under accepted Q2, #143 cannot declare stable eligibility until the six-reader protocol passes or the owner explicitly accepts a product-policy revision. Pending or failed evidence remains visible; no automatic test substitutes for readers.

Complete implementations can be reviewed and combined on an isolated candidate branch while these gates remain pending. The final rollout work owns the canonical adopter guide, exact candidate replay, release notes and eligibility record. No version, publication, public deployment or real-adopter acceptance is claimed by this record.
