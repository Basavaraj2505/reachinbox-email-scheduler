import { isValidEmail, normalizeEmail } from './emailValidator';

export interface ParseResult {
  validEmails: string[];
  invalidEntries: string[];
  totalExtracted: number;
  duplicateCount: number;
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

  // Split by newlines, commas, semicolons, or tabs
  const rawTokens = input
    .split(/[\r\n,;\t]+/)
    .map((token) => token.trim().replace(/^["']|["']$/g, ''))
    .filter((token) => token.length > 0);

  const seen = new Set<string>();
  const validEmails: string[] = [];
  const invalidEntries: string[] = [];
  let duplicateCount = 0;

  for (const token of rawTokens) {
    // Ignore CSV headers like "email", "email address", "recipient"
    const lower = token.toLowerCase();
    if (lower === 'email' || lower === 'email address' || lower === 'recipient' || lower === 'emails') {
      continue;
    }

    if (isValidEmail(token)) {
      const normalized = normalizeEmail(token);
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
