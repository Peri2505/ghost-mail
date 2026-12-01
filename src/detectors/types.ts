export type Severity = 1 | 2 | 3;

export interface Finding {
  id: string;
  severity: Severity;
  title: string;
  explanation: string;
  tip: string;
  evidence: string;
}

export interface Link {
  text: string;
  href: string;
  domain: string | null;
}

export interface Message {
  fromName: string;
  fromAddress: string;
  fromDomain: string | null;
  replyToDomain: string | null;
  returnPathDomain: string | null;
  subject: string;
  authResults: string;
  body: string;
  links: Link[];
  attachments: string[];
}

export type Verdict = { label: 'SAFE' | 'SUSPICIOUS' | 'POSSESSED'; score: number };
