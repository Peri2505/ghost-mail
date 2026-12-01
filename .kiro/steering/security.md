---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.ts"]
---
# Secure coding rules (Ghost Mail analyses hostile input)

- Treat every pasted message as **attacker-controlled**.
- **Never** insert message content with `innerHTML`. Use `textContent` or DOM nodes only.
- Never follow, fetch or preview links found in a message. Only parse them as strings with `new URL()` inside try/catch.
- Do not use `eval`, `new Function` or dynamic imports of user data.
- Cap input size at 200 KB and regex work per detector so a crafted message cannot freeze the page (avoid catastrophic backtracking: no nested quantifiers on user input).
- Lowercase and punycode-decode domains before comparing.
- The RDAP call sends only the registrable domain, never the message.
