# Engineering Notes

- **AI Tools Used**: Google Antigravity (Gemini) for architecture planning, Express/Prisma APIs, Next.js Admin Panel, Expo mobile UI, and Vitest test suite. ChatGPT (Codex) reviewed setup and added the missing database migration.
- **Bug 1 — Vitest `vi.mock` Hoisting**: Initial API tests threw `Cannot access 'mockPrisma' before initialization` because Vitest hoists `vi.mock()`; caught on first run and fixed using `vi.hoisted()`.
- **Bug 2 — Partial Slot Overlaps & Accept Races**: Naive string equality on `timeSlot` misses overlapping ranges (`09:00-11:00` vs `10:00-12:00`); fixed via minute-interval overlap math (`slotsOverlap`) and transactional `FOR UPDATE` locking.
