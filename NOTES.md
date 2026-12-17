# Engineering Notes

- **AI Tools Used**: Google Antigravity (Gemini) for architecture planning, Express/Prisma APIs, Next.js Admin Panel, Expo mobile UI, and Vitest test suite.
- **Bug 1 — Vitest `vi.mock` Hoisting**: Initial API tests threw `Cannot access 'mockPrisma' before initialization` because Vitest hoists `vi.mock()`; caught on first run and fixed using `vi.hoisted()`.
- **Bug 2 — Partial Slot Overlaps & Accept Races**: Naive string equality on `timeSlot` misses overlapping ranges (`09:00-11:00` vs `10:00-12:00`); fixed via minute-interval overlap math (`slotsOverlap`) and transactional `FOR UPDATE` locking.
- **Bug 3 — Date Timezone Drift**: Raw `DateTime` values can shift across mobile/server timezones; normalized `scheduledDate` to `YYYY-MM-DD` strings with UTC validation.
- **Bug 4 — Transitive Dependency Resolution in Mobile**: `tsc --noEmit` caught missing top-level `expo-constants` module declarations in `mobile/src/lib/api.ts`; installed `expo-constants` explicitly via `npx expo install`.
