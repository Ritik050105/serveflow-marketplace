---
name: company-workflow
description: >-
  Workspace workflow defining the full 20-role company hierarchy backed by global book-trained role dossiers in C:\Users\ritik\.gemini\config\agent-playbooks\roles\.
---

# ServeFlow / HomeCraft Company-Style Multi-Agent Pipeline

Read and execute the global persistent playbook library at `C:\Users\ritik\.gemini\config\agent-playbooks\INDEX.md` and `C:\Users\ritik\.gemini\config\skills\company-workflow\SKILL.md`, ensuring every invoked role reads its individual dossier (`C:\Users\ritik\.gemini\config\agent-playbooks\roles\<role>.md`):

1. **Tier 1 (Research)**: `market-sample-researcher`, `ux-researcher`, `photo-asset-curator`.
2. **Tier 2 (Color Committee)**: `color-theory-advisor` → `color-picker` → `color-reviewer` → `color-finalizer` via `send_message` to lock `PALETTE_SPEC`.
3. **Tier 3 (Design & Engineering)**: `junior-ui-stylist`, `background-designer`, `ui-ux-director`, `vp-engineering`, `backend-engineer`, `web-frontend-engineer`, `mobile-engineer`, `image-generator`.
4. **Tier 4 (Governance)**: `fullstack-advisor`, `qa-analyst`, `security-reviewer`, `product-manager`.
5. **Tier 5 (Sign-Off)**: `product-ceo` → `customer-advocate`.
