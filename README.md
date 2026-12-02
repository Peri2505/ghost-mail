# Ghost Mail 👻

A browser-only scam checker with a resurrected 90s desktop interface. Paste a suspicious email or text message and let **Boo** — a friendly ghost — scan it for red flags and give a verdict: **SAFE**, **SUSPICIOUS**, or **POSSESSED**.

**[🔮 Live demo → peri2505.github.io/ghost-mail](https://peri2505.github.io/ghost-mail/)**

Works with real emails: download a message as `.eml` (Gmail: ⋮ → Download message) and open it — quoted-printable, base64 and multipart messages are decoded.

No account, no install, no server. Everything runs in your browser. The message never leaves your device.

---

## What it checks

- **Lookalike domains** — homoglyphs, Cyrillic/Greek substitutions, digit swaps, punycode IDNs (`paypa1.com`, `rnicrosoft.com`, `аpple.com`)
- **Link mismatches** — visible text shows one domain, the href goes somewhere else
- **Sender spoofing** — brand name in display name but wrong sending domain; Reply-To pointing elsewhere
- **Authentication failures** — SPF, DKIM, DMARC `fail` results from email headers; ARC-aware, so mail forwarded through a list/group isn't treated as forged
- **Scam language** — urgency, threats, credential requests, small fee payments, gift-card asks, prize claims
- **Cold sales spam** — SEO / "Google ranking" pitches sent from free email accounts, plus fake "final follow-up" pressure
- **Dangerous attachments** — `.exe .scr .js .vbs .bat .cmd .iso .html .docm .xlsm` and double extensions like `invoice.pdf.exe`
- **Domain age** — optional RDAP lookup flags domains registered less than 30 days ago

The GhostOS 95 **Start menu** (bottom left) has an About window, a "How Boo checks messages" guide, sample shortcuts and a link to this repo — all keyboard accessible (arrow keys, Enter, Esc). The window buttons work too: minimize to the taskbar, maximize (or double-click the title bar), and close — a desktop icon brings Ghost Mail back.

---

## Running locally

```bash
npm install
npm run dev      # Vite dev server at http://localhost:5173/ghost-mail/
npm test         # Vitest (121 tests, ~1 s)
npm run build    # TypeScript check + Vite production build → dist/
```

Requires Node 18+.

---

## Built with Kiro

This project was built spec-first using [Kiro](https://kiro.dev), an agentic IDE. All design decisions are captured in the `.kiro/` directory.

### Spec (`.kiro/specs/ghost-mail/`)

| File | Purpose |
|---|---|
| `requirements.md` | Five user-facing requirements covering input, parsing, detectors, verdict, and UX |
| `design.md` | Architecture diagram, data types, lookalike algorithm, scoring formula, and all seven property-based test definitions (P1–P7) |
| `tasks.md` | Nine implementation tasks that Kiro executed in order |

### Steering docs (`.kiro/steering/`)

| File | Scope | Key rules |
|---|---|---|
| `security.md` | `src/**/*.ts` | Never use `innerHTML`; treat message content as attacker-controlled; cap input at 200 KB; no nested regex quantifiers on user data |
| `structure.md` | Always | One file per detector; detectors return `Finding[]`; no DOM access outside `ui/`; kebab-case files, camelCase functions, PascalCase types |
| `tech.md` | Always | Strict TypeScript, no `any`; Vite + Vitest + fast-check only; RDAP is the only network call |
| `product.md` | Always | Privacy-first; explain every finding in plain language; spooky-but-trustworthy tone; Kiroween 2026 |

### Hooks (`.kiro/hooks/`)

| Hook | Trigger | Effect |
|---|---|---|
| `test-on-save.json` | File save | Runs the relevant test file so failures surface immediately |
| `security-review.json` | File save | Checks that new `src/` code follows the security steering rules |
| `sample-guard.json` | File save | Warns if samples reference real brand assets or non-fictional senders |

### Property-based tests (fast-check)

| ID | What it proves |
|---|---|
| **P1** Parser totality | `parse(s)` returns a `Message` and never throws for any string (1 000 runs) |
| **P2** Lookalike detection | Any known domain with confusable substitutions applied is flagged (200 runs) |
| **P3** No self-flag | Any domain exactly in the known list produces zero findings (40 runs) |
| **P4** Score monotonicity | `score(F ∪ {f}) ≥ score(F)` for any findings list and extra finding (500 runs) |
| **P5** Determinism | Two sync pipeline runs on the same input produce identical findings (300 runs) |
| **P6** Double extension | Any `name.pdf.<dangerous-ext>` is flagged as a double-extension attachment (200 runs) |
| **P7** Rendering safety | Evidence rendered with `textContent` equals the raw string and creates no DOM elements (1 000 runs) |

---

## Project layout

```
src/
  main.ts              UI wiring (paste, file drop, samples, 200 KB guard)
  styles.css           GhostOS 95 (beveled windows, CRT scanlines, spooky palette, ≥360 px)
  ui/
    boo.ts             Inline SVG ghost character with float animation
    render.ts          Progress window, verdict, findings list (textContent only)
  detectors/
    types.ts           Finding, Link, Message, Verdict
    parse.ts           RFC 5322 parser → Message (never throws)
    lookalike.ts       Homoglyph / punycode / brand lookalike domains
    links.ts           Link text vs real destination mismatch
    sender.ts          Display name vs sender domain; Reply-To mismatch
    auth.ts            SPF / DKIM / DMARC failures
    language.ts        Urgency, credentials, gift cards, threats, prizes
    attachments.ts     Dangerous and double extensions
    domainAge.ts       RDAP lookup (async, 4 s timeout, silent skip)
    score.ts           Σ severity×10, capped at 100 → SAFE/SUSPICIOUS/POSSESSED
    analyse.ts         Runs all detectors, deduplicates findings
  samples/
    safe.ts            Holiday note from a friend
    suspicious.ts      "Package held" SMS with urgency
    possessed.ts       Fake-bank email (lookalike domain, link mismatch, DMARC fail, .pdf.exe)
.kiro/
  specs/ghost-mail/    requirements.md, design.md, tasks.md
  steering/            security.md, structure.md, tech.md, product.md
  hooks/               test-on-save, security-review, sample-guard
.github/workflows/
  deploy.yml           Test → build → GitHub Pages on push to main
```

---

## License

MIT
