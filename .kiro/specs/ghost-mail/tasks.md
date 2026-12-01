# Implementation Plan

- [ ] 1. Project setup
  - Create a Vite + TypeScript (strict) project at the repo root with `vitest` and `fast-check`.
  - Scripts: `dev`, `build`, `test` (`vitest run`). Vite `base: '/ghost-mail/'`.
  - Add `.github/workflows/deploy.yml` that runs tests, builds and deploys `dist/` to GitHub Pages.
  - _Requirements: 5_

- [ ] 2. Types and parser
  - [ ] 2.1 Create `src/detectors/types.ts` with `Finding`, `Link`, `Message`, `Verdict`.
  - [ ] 2.2 Implement `src/detectors/parse.ts` (headers, body, HTML anchors, bare URLs, attachments). Must never throw.
  - [ ] 2.3 Property test P1 (parser totality) + unit tests for a full email and an SMS.
  - _Requirements: 2.1–2.5_

- [ ] 3. Lookalike detector
  - [ ] 3.1 Implement skeleton mapping, punycode handling and the known-domain list in `lookalike.ts`.
  - [ ] 3.2 Property tests P2 and P3.
  - _Requirements: 3.1_

- [ ] 4. Link, sender and authentication detectors
  - [ ] 4.1 `links.ts`: visible-text domain vs href domain.
  - [ ] 4.2 `sender.ts`: brand display name vs domain; Reply-To mismatch.
  - [ ] 4.3 `auth.ts`: spf/dkim/dmarc fail.
  - [ ] 4.4 Unit tests for each.
  - _Requirements: 3.2, 3.3, 3.4_

- [ ] 5. Language and attachment detectors
  - [ ] 5.1 `language.ts`: urgency, threat, credentials, gift cards, prizes (each once, with evidence).
  - [ ] 5.2 `attachments.ts`: dangerous and double extensions.
  - [ ] 5.3 Property test P6 + unit tests.
  - _Requirements: 3.5, 3.6_

- [ ] 6. Domain age (async)
  - [ ] 6.1 `domainAge.ts`: RDAP lookup for sender + link domains, 4 s timeout via AbortController, cache per domain, silent skip on error.
  - [ ] 6.2 Unit test with a mocked `fetch`.
  - _Requirements: 3.7_

- [ ] 7. Scoring and pipeline
  - [ ] 7.1 `score.ts` and `analyse.ts` (runs all detectors, de-duplicates findings).
  - [ ] 7.2 Property tests P4 and P5.
  - _Requirements: 4_

- [ ] 8. GhostOS 95 interface
  - [ ] 8.1 `styles.css`: desktop, beveled windows, taskbar, CRT scanlines, spooky palette, responsive ≥ 360 px.
  - [ ] 8.2 `ui/boo.ts`: original inline-SVG ghost with idle float animation and speech bubble.
  - [ ] 8.3 `ui/render.ts`: progress window, verdict, findings list using `textContent` only. Property test P7.
  - [ ] 8.4 `main.ts`: paste, file drop/select, 200 KB limit, sample buttons, keyboard access, privacy note.
  - _Requirements: 1, 5_

- [ ] 9. Samples and polish
  - [ ] 9.1 Three fictional samples in `src/samples/` (safe holiday note from a friend; suspicious "package held" SMS; possessed fake-bank email with lookalike domain, mismatched link, failed DMARC and `invoice.pdf.exe`).
  - [ ] 9.2 `npm test` and `npm run build` pass with zero TypeScript errors.
  - _Requirements: 1.4_
