# ServeFlow Repository Agent Guidelines

This workspace uses the full company-hierarchy multi-agent workflow (`.agents/skills/company-workflow/SKILL.md`):
- **Research**: `browser` (samples), `ux-researcher`, `photo-asset-curator`.
- **Color Committee**: `color-theory-advisor`, `color-picker`, `color-reviewer`, `color-finalizer`.
- **Design & Engineering**: `ui-ux-director`, `background-designer`, `vp-engineering`, `junior-ui-stylist`, `backend-engineer`, `web-frontend-engineer`, `mobile-engineer`, `image-generator`.
- **Governance & Sign-Off**: `fullstack-advisor`, `qa-analyst`, `security-reviewer`, `product-manager` → `product-ceo` → `customer-advocate`.

Always verify `/backend` with `npx tsc --noEmit` & `npm test`, `/admin` with `npx tsc --noEmit` & `npm run build`, and `/mobile` with `npm run typecheck`.
