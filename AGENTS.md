# ServeFlow Repository Agent Guidelines

This workspace uses a persistent company-hierarchy multi-agent workflow (`.agents/skills/company-workflow/SKILL.md`):
- **Research & Color Team**: `browser` (samples), `color-theory-advisor`, `color-picker`, `color-reviewer`, `color-finalizer`.
- **Engineering Team**: `backend-engineer`, `web-frontend-engineer`, `mobile-engineer`, `junior-ui-stylist`.
- **Review & Sign-Off Chain**: `fullstack-advisor` + `qa-analyst` → `product-ceo` → `customer-advocate`.

Always verify `/backend` with `npx tsc --noEmit` & `npm test`, `/admin` with `npx tsc --noEmit` & `npm run build`, and `/mobile` with `npm run typecheck`.
