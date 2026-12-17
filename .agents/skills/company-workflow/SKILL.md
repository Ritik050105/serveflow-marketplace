---
name: company-workflow
description: >-
  Workspace workflow defining the Color Theory Committee (Advisor, Picker, Reviewer, Finalizer) and Company Delivery Hierarchy (Junior UI Stylist, Specialist Engineers, Fullstack Advisor, QA Analyst, Product CEO, Customer Advocate) for ServeFlow.
---

# ServeFlow Company-Style Multi-Agent Pipeline

1. **Research Samples**: Run `browser` / web research on real-world on-demand home service marketplaces for palette and dynamic CTA samples.
2. **Color Consensus**: Run `color-theory-advisor`, `color-picker`, `color-reviewer`, and `color-finalizer` in discussion via `send_message` to lock the final HEX palette.
3. **Implementation**: Assign disjoint scopes to `backend-engineer`, `web-frontend-engineer`, `mobile-engineer`, and `junior-ui-stylist`.
4. **Escalating Review**:
   - `fullstack-advisor` + `qa-analyst` inspect and align via `send_message`.
   - `product-ceo` reviews strategic alignment & completeness.
   - `customer-advocate` validates real user journeys across every login (`CUSTOMER`, `PROVIDER`, `ADMIN`, logged-out).
