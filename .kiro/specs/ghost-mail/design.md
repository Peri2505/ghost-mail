# Design: Ghost Mail

## Architecture
Static single-page app (Vite + TypeScript). No backend.

```
input (paste / .eml / sample)
   │
   ▼
parse(raw) ──► Message { from, replyTo, returnPath, subject, authResults, body, links[], attachments[] }
   │
   ├─► lookalike(msg)     ─┐
   ├─► links(msg)          │
   ├─► sender(msg)         │  sync, pure
   ├─► auth(msg)           ├──► Finding[] ──► score(findings) ──► Verdict
   ├─► language(msg)       │
   ├─► attachments(msg)   ─┘
   └─► domainAge(msg) (async, optional, 4 s timeout)
                                              │
                                              ▼
                                   UI: Boo speech bubble + findings list
```

## Data types
```ts
type Severity = 1 | 2 | 3;
interface Finding { id: string; severity: Severity; title: string; explanation: string; tip: string; evidence: string; }
interface Link { text: string; href: string; domain: string | null; }
interface Message {
  fromName: string; fromAddress: string; fromDomain: string | null;
  replyToDomain: string | null; returnPathDomain: string | null;
  subject: string; authResults: string; body: string;
  links: Link[]; attachments: string[];
}
type Verdict = { label: 'SAFE' | 'SUSPICIOUS' | 'POSSESSED'; score: number };
```

## Lookalike algorithm
1. Lowercase; decode punycode labels (`xn--`) with `URL`'s hostname handling; a punycode label that decodes to mixed scripts is itself a finding.
2. Map confusables to a **skeleton**: `0→o 1→l l→l I→l 3→e 5→s rn→m vv→w` plus Cyrillic/Greek look-alikes (`а→a е→e о→o р→p с→c х→x ν→v`).
3. Compare the skeleton of the registrable part (e.g. `paypa1` from `paypa1.com`) against skeletons of a curated list of ~40 commonly impersonated domains (banks, shipping, big tech, gov). Match + different original = lookalike.

## Scoring
`score = Σ severity × 10`, capped at 100. Severity 3 = strong red flag, 2 = warning, 1 = hint.
Thresholds: SAFE < 20 ≤ SUSPICIOUS < 60 ≤ POSSESSED.

## Correctness properties (property-based tests with fast-check)
- **P1 Parser totality:** for any string, `parse` returns a Message and never throws.
- **P2 Lookalike detection:** for any domain in the known list and any non-empty set of confusable substitutions applied to it, `lookalike` reports a finding.
- **P3 No self-flag:** for any domain exactly in the known list, `lookalike` reports nothing.
- **P4 Score monotonicity:** for any findings list F and extra finding f, `score(F ∪ {f}) ≥ score(F)`.
- **P5 Determinism:** for any input, two runs of the sync pipeline produce identical findings.
- **P6 Double extension:** for any safe-looking base name and any dangerous extension, `name.pdf.<ext>` is flagged.
- **P7 Rendering safety:** for any string containing HTML, the rendered finding evidence's `textContent` equals the string and creates no elements.

## UI
- Desktop background with a dim CRT scanline overlay, a taskbar with a "Start 👻" button and clock.
- Main window "Ghost Mail – Exorcise your inbox": textarea, file drop zone, three sample buttons, **Exorcise** button.
- Progress window: retro progress bar with Boo lines ("Sniffing the sender…", "Checking for possessed links…").
- Result window: Boo SVG character (inline, original design) with speech bubble verdict colored green / amber / red-purple; findings as collapsible rows with severity skulls (1–3).
- Fonts: system monospace + a pixel display font via CSS (`"Press Start 2P"` fallback to monospace); no external requests except optional font.
