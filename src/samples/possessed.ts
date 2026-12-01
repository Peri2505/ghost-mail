export const possessedSample = `From: "Vaultline Bank Security" <security@vau1tline-bank.support>
Reply-To: collect@harvest-mails.ru
Return-Path: <bounce@vau1tline-bank.support>
To: customer@example.com
Subject: URGENT: Your account has been suspended – verify immediately
Date: Tue, 03 Dec 2024 09:15:00 +0000
Authentication-Results: mx.example.com;
  spf=fail (domain of vau1tline-bank.support does not designate 198.51.100.42 as permitted sender);
  dkim=fail (signature verification failed);
  dmarc=fail (p=REJECT)
Content-Type: multipart/mixed; boundary="boundary42"
MIME-Version: 1.0

--boundary42
Content-Type: text/plain; charset=utf-8

Dear Valued Customer,

Your Vaultline Bank account has been SUSPENDED due to suspicious activity. You must verify your account credentials within 24 hours or your account will be permanently closed.

Click the link below to verify your account now:
<a href="https://vau1tline-bank.support/verify">https://vaultlinebank.com/verify</a>

You will need to provide your account number, password, and PIN to restore access.

Failure to act immediately will result in legal action being taken against you.

— Vaultline Bank Security Team

--boundary42
Content-Type: application/octet-stream
Content-Disposition: attachment; filename="invoice.pdf.exe"
Content-Transfer-Encoding: base64

AAAAAAAAAA==

--boundary42--`;
