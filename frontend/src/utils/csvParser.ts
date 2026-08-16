const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export interface ParseResult {
  validEmails: string[];
  invalidEntries: string[];
  totalExtracted: number;
  duplicateCount: number;
}

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 254 || trimmed.length < 3) return false;
  return EMAIL_REGEX.test(trimmed);
}

export function parseEmailList(input: string): ParseResult {
  if (!input || typeof input !== 'string') {
    return {
      validEmails: [],
      invalidEntries: [],
      totalExtracted: 0,
      duplicateCount: 0,
    };
  }

  const rawTokens = input
    .split(/[\r\n,;\t]+/)
    .map((token) => token.trim().replace(/^["']|["']$/g, ''))
    .filter((token) => token.length > 0);

  const seen = new Set<string>();
  const validEmails: string[] = [];
  const invalidEntries: string[] = [];
  let duplicateCount = 0;

  for (const token of rawTokens) {
    const lower = token.toLowerCase();
    if (
      lower === 'email' ||
      lower === 'email address' ||
      lower === 'recipient' ||
      lower === 'emails'
    ) {
      continue;
    }

    if (isValidEmail(token)) {
      const normalized = lower;
      if (seen.has(normalized)) {
        duplicateCount++;
      } else {
        seen.add(normalized);
        validEmails.push(normalized);
      }
    } else {
      invalidEntries.push(token);
    }
  }

  return {
    validEmails,
    invalidEntries,
    totalExtracted: validEmails.length + invalidEntries.length,
    duplicateCount,
  };
}
