# Phase 5 — Bounded agentic intelligence

The new product identity is Agentic Knowledge Engine. Existing repository and deployment URLs, storage keys, and authentication are unchanged.

The planner can invoke a deterministic calculator for numeric questions after retrieving passages. Supported binary operations: add, subtract, multiply, divide, percentage change (left baseline), and percent of. Invalid operands, out-of-range results and division by zero are rejected. No executable expression evaluation or separate provider call is used.

Operands must occur as numeric tokens in retrieved passages or the user's question, with at least one document operand. Numeric token matching is a structural guard, not semantic validation of the relationship or units. The generator receives the result only if those operands remain in the fitted evidence context; it receives original source numbering and is instructed to cite passages and explain the operation. Calculations are not synthetic source records. The verifier is instructed to check the derived arithmetic, cited operands and units. Results have up to 12 significant digits, not arbitrary precision.

The planner's actual tool-call limit is enforced across turns. Identically normalized searches are skipped; distinct searches remain available. The three-call default may constrain some complex questions, but reduces runaway tool usage. No provider quota or account settings were changed.

Offline tests: `node --test test/agenticIntelligence.test.js`, `npm run test:agenticloop`, `npm run test:agenttools`, and `npm run test:prompt`. These establish control flow and numeric safety, not live model tool selection or end-to-end accuracy.
