---
name: company-workflow
description: >-
  Workspace workflow defining the full company hierarchy including Department Managers, Department HR, HR Leader, and Manager Leader backed by global book-trained role dossiers in C:\Users\ritik\.gemini\config\agent-playbooks\roles\.
---

# Mender Full Company-Style Multi-Agent Hierarchy

Read and execute the global persistent playbook library at `C:\Users\ritik\.gemini\config\agent-playbooks\INDEX.md` and `C:\Users\ritik\.gemini\config\skills\company-workflow\SKILL.md`, ensuring every invoked role reads its individual dossier (`C:\Users\ritik\.gemini\config\agent-playbooks\roles\<role>.md`):

## Executive Leadership (Overseeing All Departments)
- **`manager-leader`** (Chief Operating Officer / Head of Managers): Coordinates all department managers, enforces cross-team SLAs, resolves blockers, and approves readiness before CEO sign-off.
- **`hr-leader`** (Chief People Officer / Head of HR): Oversees all department HR coordinators, audits role staffing/accountability, enforces mandatory QA/UX testing gates, and tracks missed duties.

## Department Structure (ICs → Department Manager → Department HR)
1. **Research Department**
   - ICs: `market-sample-researcher`, `ux-researcher`, `photo-asset-curator`
   - Manager: `research-manager` · HR: `research-hr`
2. **Color Committee Department**
   - ICs: `color-theory-advisor` → `color-picker` → `color-reviewer` → `color-finalizer`
   - Manager: `color-manager` · HR: `color-hr`
3. **UI/UX & Design Department**
   - ICs: `junior-ui-stylist`, `background-designer`, `ui-ux-director`, `image-generator`
   - Manager: `ui-ux-manager` (MUST verify popups, viewport anchoring, mobile sheets, transitions & zero clipped elements) · HR: `ui-ux-hr`
4. **Engineering Department**
   - ICs: `backend-engineer`, `web-frontend-engineer`, `mobile-engineer`, `vp-engineering`
   - Manager: `engineering-manager` · HR: `engineering-hr`
5. **QA, Security & Governance Department**
   - ICs: `fullstack-advisor`, `qa-analyst`, `security-reviewer`, `product-manager`
   - Manager: `qa-security-manager` · HR: `qa-hr`

## Mandatory Escalation & Sign-Off Flow
`Department ICs` → `Department Manager` + `Department HR` → **`manager-leader`** + **`hr-leader`** → **`product-ceo`** → **`customer-advocate`**.

No UI change ships without `ui-ux-manager` + `qa-analyst` confirming:
- Modals/drawers stay anchored strictly to the visible viewport (`position: fixed`, zero ancestor `transform` / `will-change: transform` containing blocks).
- All 3 themes (`alabaster`, `midnight`, `blueprint`), desktop/laptop/mobile layouts, and page transitions render smoothly without lag or clipping.
