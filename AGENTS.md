# Mender / ServeFlow Repository Agent Guidelines

This workspace uses the full company-hierarchy multi-agent workflow (`.agents/skills/company-workflow/SKILL.md`):

- **Executive Heads**: `manager-leader` (Head of all Managers) and `hr-leader` (Head of all HR).
- **Research Dept**: `market-sample-researcher`, `ux-researcher`, `photo-asset-curator` → `research-manager` + `research-hr`.
- **Color Committee Dept**: `color-theory-advisor`, `color-picker`, `color-reviewer`, `color-finalizer` → `color-manager` + `color-hr`.
- **UI/UX & Design Dept**: `junior-ui-stylist`, `background-designer`, `ui-ux-director`, `image-generator` → `ui-ux-manager` + `ui-ux-hr`.
- **Engineering Dept**: `vp-engineering`, `backend-engineer`, `web-frontend-engineer`, `mobile-engineer` → `engineering-manager` + `engineering-hr`.
- **QA & Security Dept**: `fullstack-advisor`, `qa-analyst`, `security-reviewer`, `product-manager` → `qa-security-manager` + `qa-hr`.
- **Final Sign-Off**: `manager-leader` + `hr-leader` → `product-ceo` → `customer-advocate`.

Always verify:
- `/backend` with `npx tsc --noEmit` & `npm test`
- `/admin` with `npx tsc --noEmit` & `npm run build`
- `/mobile` with `npm run typecheck`
- Fixed modals/drawers are NEVER trapped inside an ancestor retaining `transform` or `will-change: transform` (`animation-fill-mode: backwards` only on entrance animations).
