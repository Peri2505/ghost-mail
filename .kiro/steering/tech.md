---
inclusion: always
---
# Tech stack and constraints

- **Language:** TypeScript (strict mode). No `any`.
- **Build:** Vite, vanilla TypeScript + DOM. No UI framework, no backend.
- **Tests:** Vitest for unit tests, **fast-check** for property-based tests.
  Every detector in `src/detectors/` has a matching `*.test.ts` with at least one property test.
- **Deploy:** static site on GitHub Pages via GitHub Actions (`vite build` → `dist/`). Vite `base` must be `/ghost-mail/`.
- **Network:** only `https://rdap.org/domain/<domain>` for domain age, with a 4 s timeout.
  If it fails, the app still works and skips that check.
- **No dependencies** beyond vite, typescript, vitest, fast-check unless clearly necessary.
- Commands: `npm run dev`, `npm test` (vitest run), `npm run build`.
