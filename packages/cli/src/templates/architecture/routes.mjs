// Explicit task routes list exactly the guidance bodies they require.
export const TEMPLATE_ROUTES = Object.freeze({
  "IF-RESERVE": Object.freeze({
    task: "Implement the reservation interface with its declared retry and idempotency context.",
    kinds: Object.freeze([
      "interface",
      "runtime-scenario",
      "crosscutting-concept",
    ]),
  }),
});
