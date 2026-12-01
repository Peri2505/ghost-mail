---
inclusion: always
---
# Project structure

```
src/
  main.ts            UI wiring only (no detection logic here)
  ui/                retro window, Boo character, results rendering
  styles.css         GhostOS 95 look (beveled windows, CRT glow, spooky palette)
  detectors/         one pure function per detector, no DOM access
    parse.ts         parse raw email/text into a Message
    lookalike.ts     homoglyph / punycode / brand lookalike domains
    links.ts         link text vs real destination mismatch
    sender.ts        display name vs sender domain, Reply-To mismatch
    auth.ts          SPF / DKIM / DMARC from Authentication-Results
    language.ts      urgency, credentials, gift cards, threats
    attachments.ts   dangerous and double extensions
    domainAge.ts     RDAP lookup (the only async detector)
    score.ts         combine findings into a verdict
  samples/           fictional sample messages (no real brands' logos, fictional senders)
```

- Every detector returns `Finding[]`: `{ id, severity: 1|2|3, title, explanation, tip, evidence }`.
- Detectors are pure and deterministic (except `domainAge`), so they can be property-tested.
- Names: kebab-case files for UI, camelCase functions, PascalCase types.
