---
name: company-workflow
description: >-
  Workspace workflow defining the full company hierarchy (Research, Color Committee, Design Studio, Engineering Org, QA/Security/PM, CEO, and Customer Advocate) for ServeFlow.
---

# ServeFlow Company-Style Multi-Agent Pipeline

1. **Research**: `browser` (real-world samples) + `ux-researcher` (missing pages, role journeys, friction audit).
2. **Color Consensus**: `color-theory-advisor` → `color-picker` → `color-reviewer` → `color-finalizer` via `send_message` to lock `PALETTE_SPEC`.
3. **Design & Build**: `ui-ux-director` + `vp-engineering` direct `junior-ui-stylist`, `backend-engineer`, `web-frontend-engineer`, `mobile-engineer`, and `image-generator`.
4. **Governance & Sign-Off**: `fullstack-advisor` + `qa-analyst` + `security-reviewer` + `product-manager` → `product-ceo` → `customer-advocate`.
