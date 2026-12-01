# Requirements: Ghost Mail

## Introduction
Ghost Mail is a browser-only scam checker with a resurrected 90s desktop interface. A ghost
helper, Boo, analyses a pasted email or text message and explains each red flag.

## Requirement 1: Input
**User story:** As a user, I want to paste a message or drop an `.eml` file, so that I can check it without installing anything.

#### Acceptance criteria
1. WHEN the user pastes text into the message box and clicks **Exorcise** THEN the system SHALL analyse the text.
2. WHEN the user drops or selects a `.eml` or `.txt` file THEN the system SHALL load its contents into the message box.
3. IF the input is larger than 200 KB THEN the system SHALL refuse it with a friendly message from Boo.
4. WHEN the user clicks a **sample** button THEN the system SHALL load one of three fictional sample messages (one safe, one suspicious, one possessed).

## Requirement 2: Parsing
**User story:** As the system, I need a structured view of the message so that detectors can inspect it.

#### Acceptance criteria
1. WHEN input contains RFC 5322 style headers THEN the system SHALL extract From (display name and address), Reply-To, Return-Path, Subject and Authentication-Results.
2. WHEN input has no headers (for example an SMS) THEN the system SHALL treat the whole input as the body.
3. The system SHALL extract every link: HTML anchors (visible text + href) and bare URLs in text.
4. The system SHALL extract attachment file names from `Content-Disposition` / `name=` parameters.
5. Parsing SHALL never throw on any input string.

## Requirement 3: Detectors
**User story:** As a user, I want specific, explained red flags so that I learn how to spot scams myself.

#### Acceptance criteria
1. **Lookalike domains:** WHEN a sender or link domain's confusable "skeleton" equals a well-known domain's skeleton but the domain is different (for example `paypa1.com`, `rnicrosoft.com`, Cyrillic `аpple.com`, punycode `xn--`) THEN the system SHALL report a severity 3 finding.
2. **Link mismatch:** WHEN a link's visible text shows a domain different from its real destination domain THEN the system SHALL report a severity 3 finding.
3. **Sender mismatch:** WHEN the From display name names a well-known brand but the address domain does not belong to it, OR the Reply-To domain differs from the From domain THEN the system SHALL report a finding.
4. **Authentication:** WHEN Authentication-Results contains `spf=fail`, `dkim=fail` or `dmarc=fail` THEN the system SHALL report a finding per failure.
5. **Language:** WHEN the body contains urgency, threat, credential-request, gift-card or prize phrases THEN the system SHALL report each category once, quoting the matched phrase as evidence.
6. **Attachments:** WHEN an attachment has a dangerous extension (`.exe .scr .js .vbs .bat .cmd .iso .html .htm .docm .xlsm`) or a double extension like `.pdf.exe` THEN the system SHALL report a severity 3 finding.
7. **Domain age:** WHEN RDAP reports a registration date less than 30 days ago for a sender or link domain THEN the system SHALL report a finding. IF the lookup fails or takes longer than 4 s THEN the system SHALL skip it silently.

## Requirement 4: Verdict
1. The system SHALL compute a score from finding severities and show **SAFE** (score 0–19), **SUSPICIOUS** (20–59) or **POSSESSED** (60+).
2. Adding a finding SHALL never lower the score (monotonic).
3. The same input SHALL always produce the same verdict (excluding domain age).

## Requirement 5: Experience
1. The interface SHALL look like a 90s desktop ("GhostOS 95"): beveled windows, title bars, a taskbar, pixel fonts, a spooky purple/green palette and subtle CRT glow.
2. WHILE analysing, the system SHALL show a retro progress window with Boo's scan messages.
3. Boo SHALL present the verdict in a speech bubble and list each finding with explanation, evidence and a "what to do" tip.
4. Message content SHALL be rendered as text only, never as HTML.
5. The app SHALL work on mobile screen widths (≥ 360 px) and be keyboard accessible.
6. The app SHALL state that the message never leaves the device.
