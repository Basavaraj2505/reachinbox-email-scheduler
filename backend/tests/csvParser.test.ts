import { parseEmailList } from '../src/utils/csvParser';
import { isValidEmail, normalizeEmail } from '../src/utils/emailValidator';

describe('CSV and Email Parsing Utilities', () => {
  describe('isValidEmail', () => {
    it('should return true for valid email addresses', () => {
      expect(isValidEmail('user@example.com')).toBe(true);
      expect(isValidEmail('first.last@company.co.uk')).toBe(true);
      expect(isValidEmail('user+tag@domain.org')).toBe(true);
    });

    it('should return false for invalid email addresses', () => {
      expect(isValidEmail('')).toBe(false);
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('@nodomain.com')).toBe(false);
      expect(isValidEmail('user@.com')).toBe(false);
      expect(isValidEmail('user@domain')).toBe(false);
    });
  });

  describe('normalizeEmail', () => {
    it('should trim and lowercase email strings', () => {
      expect(normalizeEmail('  USER@Domain.COM  ')).toBe('user@domain.com');
    });
  });

  describe('parseEmailList', () => {
    it('should correctly extract and deduplicate emails from comma-separated list', () => {
      const input = 'alice@example.com, bob@example.com, ALICE@example.com, charlie@example.com';
      const result = parseEmailList(input);

      expect(result.validEmails).toEqual([
        'alice@example.com',
        'bob@example.com',
        'charlie@example.com',
      ]);
      expect(result.duplicateCount).toBe(1);
      expect(result.invalidEntries).toEqual([]);
    });

    it('should parse multi-line CSV with headers and invalid emails', () => {
      const csv = `Email Address
alice@reachinbox.ai
not-an-email
bob@reachinbox.ai
alice@reachinbox.ai
carol@reachinbox.ai`;

      const result = parseEmailList(csv);
      expect(result.validEmails).toEqual([
        'alice@reachinbox.ai',
        'bob@reachinbox.ai',
        'carol@reachinbox.ai',
      ]);
      expect(result.invalidEntries).toEqual(['not-an-email']);
      expect(result.duplicateCount).toBe(1);
    });

    it('should handle semicolons and tab characters', () => {
      const input = 'dev1@reachinbox.ai;\tdev2@reachinbox.ai\r\ndev3@reachinbox.ai';
      const result = parseEmailList(input);
      expect(result.validEmails).toEqual([
        'dev1@reachinbox.ai',
        'dev2@reachinbox.ai',
        'dev3@reachinbox.ai',
      ]);
    });
  });
});
